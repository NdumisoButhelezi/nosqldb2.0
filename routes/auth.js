/**
 * Authentication routes
 * Handles user registration, login, token verification
 */

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();
const { validateApiKey, verifyToken } = require('../middleware/auth');

// Register a new user
router.post('/register', validateApiKey, async (req, res, next) => {
  try {
    const { project } = req;
    const { username, password, email, userData } = req.body;
    
    // Validate required fields
    if (!username || !password) {
      return res.status(400).json({ 
        error: 'Missing required fields',
        required: ['username', 'password'] 
      });
    }
    
    // Check password length based on project settings
    const minLength = project.settings?.passwordMinLength || 8;
    if (password.length < minLength) {
      return res.status(400).json({ 
        error: `Password must be at least ${minLength} characters long` 
      });
    }
    
    const db = req.app.locals.db;
    await db.read();
    
    // Check if user already exists
    const existingUser = db.data.users.find(u => 
      u.projectId === project.id && 
      (u.username === username || (email && u.email === email))
    );
    
    if (existingUser) {
      return res.status(409).json({ 
        error: 'User already exists',
        field: existingUser.username === username ? 'username' : 'email'
      });
    }
    
    // Hash password
    const hash = await bcrypt.hash(password, 10);
    
    // Create user object
    const userId = uuidv4();
    const user = {
      userId,
      projectId: project.id,
      username,
      email: email || null,
      password: hash,
      userData: userData || {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    // Add user to database
    db.data.users.push(user);
    
    // Track registration stat
    db.data.stats.push({
      projectId: project.id,
      type: 'register',
      userId,
      timestamp: new Date().toISOString()
    });
    
    await db.write();
    
    // Generate JWT token
    const tokenExpiry = project.settings?.tokenExpiry || '24h';
    const token = jwt.sign(
      { userId, projectId: project.id, username }, 
      project.secretKey, 
      { expiresIn: tokenExpiry }
    );
    
    // Return success with token
    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        userId,
        username,
        email: user.email
      }
    });
  } catch (error) {
    next(error);
  }
});

// Login user
router.post('/login', validateApiKey, async (req, res, next) => {
  try {
    const { project } = req;
    const { username, password } = req.body;
    
    // Validate required fields
    if (!username || !password) {
      return res.status(400).json({ 
        error: 'Missing required fields',
        required: ['username', 'password'] 
      });
    }
    
    const db = req.app.locals.db;
    await db.read();
    
    // Find user
    const user = db.data.users.find(u => 
      u.projectId === project.id && u.username === username
    );
    
    // Check if user exists
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Track login stat
    db.data.stats.push({
      projectId: project.id,
      type: 'login',
      userId: user.userId,
      timestamp: new Date().toISOString()
    });
    
    await db.write();
    
    // Generate JWT token
    const tokenExpiry = project.settings?.tokenExpiry || '24h';
    const token = jwt.sign(
      { userId: user.userId, projectId: project.id, username: user.username }, 
      project.secretKey, 
      { expiresIn: tokenExpiry }
    );
    
    // Return success with token
    res.json({
      message: 'Login successful',
      token,
      user: {
        userId: user.userId,
        username: user.username,
        email: user.email
      }
    });
  } catch (error) {
    next(error);
  }
});

// Verify token
router.get('/verify', validateApiKey, async (req, res, next) => {
  try {
    const { project } = req;
    const authHeader = req.headers['authorization'];
    
    if (!authHeader) {
      return res.status(401).json({ 
        valid: false,
        error: 'No token provided' 
      });
    }
    
    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({ 
        valid: false,
        error: 'Bearer token is required' 
      });
    }
    
    try {
      // Verify token
      const decoded = jwt.verify(token, project.secretKey);
      
      // Check if project ID in token matches
      if (decoded.projectId !== project.id) {
        return res.status(401).json({ 
          valid: false,
          error: 'Token was issued for a different project' 
        });
      }
      
      // Get complete user data from the database including email
      const db = req.app.locals.db;
      await db.read();
      
      const user = db.data.users.find(u => 
        u.projectId === project.id && u.userId === decoded.userId
      );
      
      res.json({
        valid: true,
        user: {
          userId: decoded.userId,
          username: decoded.username,
          projectId: decoded.projectId,
          email: user ? user.email : null
        }
      });
    } catch (err) {
      res.status(401).json({
        valid: false,
        error: 'Invalid token',
        details: err.message
      });
    }
  } catch (error) {
    next(error);
  }
});

// Refresh token
router.post('/refresh', validateApiKey, verifyToken, async (req, res, next) => {
  try {
    const { project, user } = req;
    
    // Generate new token
    const tokenExpiry = project.settings?.tokenExpiry || '24h';
    const token = jwt.sign(
      { userId: user.userId, projectId: user.projectId, username: user.username }, 
      project.secretKey, 
      { expiresIn: tokenExpiry }
    );
    
    res.json({
      message: 'Token refreshed',
      token
    });
  } catch (error) {
    next(error);
  }
});

// Get all users (for project owner)
router.get('/users', validateApiKey, async (req, res, next) => {
  try {
    const { project } = req;
    const db = req.app.locals.db;
    await db.read();
    
    // Find all users for this project
    const users = db.data.users
      .filter(u => u.projectId === project.id)
      .map(({ password, ...userWithoutPassword }) => userWithoutPassword);
    
    res.json({ users });
  } catch (error) {
    next(error);
  }
});

// Get user by ID
router.get('/users/:userId', validateApiKey, verifyToken, async (req, res, next) => {
  try {
    const { project } = req;
    const { userId } = req.params;
    
    const db = req.app.locals.db;
    await db.read();
    
    // Find user
    const user = db.data.users.find(u => 
      u.projectId === project.id && u.userId === userId
    );
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Remove password before sending
    const { password, ...userWithoutPassword } = user;
    
    res.json({ user: userWithoutPassword });
  } catch (error) {
    next(error);
  }
});

// Update user
router.put('/users/:userId', validateApiKey, verifyToken, async (req, res, next) => {
  try {
    const { project, user: tokenUser } = req;
    const { userId } = req.params;
    
    // Check permissions (must be updating own account or be project owner)
    if (tokenUser.userId !== userId) {
      return res.status(403).json({ error: 'Permission denied' });
    }
    
    const { email, userData, currentPassword, newPassword } = req.body;
    
    const db = req.app.locals.db;
    await db.read();
    
    // Find user index
    const userIndex = db.data.users.findIndex(u => 
      u.projectId === project.id && u.userId === userId
    );
    
    if (userIndex === -1) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Update user properties
    if (email) db.data.users[userIndex].email = email;
    if (userData) {
      db.data.users[userIndex].userData = {
        ...db.data.users[userIndex].userData,
        ...userData
      };
    }
    
    // Update password if provided
    if (newPassword && currentPassword) {
      // Verify current password
      const isPasswordValid = await bcrypt.compare(
        currentPassword, 
        db.data.users[userIndex].password
      );
      
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Current password is incorrect' });
      }
      
      // Check password length
      const minLength = project.settings?.passwordMinLength || 8;
      if (newPassword.length < minLength) {
        return res.status(400).json({ 
          error: `Password must be at least ${minLength} characters long` 
        });
      }
      
      // Hash new password
      const hash = await bcrypt.hash(newPassword, 10);
      db.data.users[userIndex].password = hash;
    }
    
    db.data.users[userIndex].updatedAt = new Date().toISOString();
    await db.write();
    
    // Return updated user without password
    const { password, ...updatedUser } = db.data.users[userIndex];
    res.json({ 
      message: 'User updated successfully',
      user: updatedUser
    });
  } catch (error) {
    next(error);
  }
});

// Delete user
router.delete('/users/:userId', validateApiKey, verifyToken, async (req, res, next) => {
  try {
    const { project, user: tokenUser } = req;
    const { userId } = req.params;
    
    // Check permissions (must be deleting own account or be project owner)
    if (tokenUser.userId !== userId) {
      return res.status(403).json({ error: 'Permission denied' });
    }
    
    const db = req.app.locals.db;
    await db.read();
    
    // Find user index
    const userIndex = db.data.users.findIndex(u => 
      u.projectId === project.id && u.userId === userId
    );
    
    if (userIndex === -1) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Remove user
    db.data.users.splice(userIndex, 1);
    await db.write();
    
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
