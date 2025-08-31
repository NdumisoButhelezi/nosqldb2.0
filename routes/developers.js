/**
 * Developer routes
 * Handles developer account registration and management
 * This is the primary account that owns multiple projects
 */

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();

const JWT_SECRET = process.env.DEVELOPER_JWT_SECRET || 'developer-auth-secret-key';

// Register a new developer account
router.post('/register', async (req, res, next) => {
  try {
    const { email, password, name, company } = req.body;
    
    // Validate required fields
    if (!email || !password) {
      return res.status(400).json({ 
        error: 'Missing required fields',
        required: ['email', 'password']
      });
    }
    
    const db = req.app.locals.db;
    await db.read();
    
    // Initialize developers array if it doesn't exist
    db.data.developers = db.data.developers || [];
    
    // Check if developer already exists
    const existingDeveloper = db.data.developers.find(d => d.email === email);
    if (existingDeveloper) {
      return res.status(409).json({ 
        error: 'Developer account already exists with this email'
      });
    }
    
    // Hash password
    const hash = await bcrypt.hash(password, 10);
    
    // Create developer object
    const developerId = uuidv4();
    const developer = {
      id: developerId,
      email,
      password: hash,
      name: name || '',
      company: company || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      projectIds: []
    };
    
    // Add developer to database
    db.data.developers.push(developer);
    await db.write();
    
    // Generate JWT token
    const token = jwt.sign(
      { id: developerId, email }, 
      JWT_SECRET, 
      { expiresIn: '7d' }
    );
    
    // Return success with token
    res.status(201).json({
      message: 'Developer account created successfully',
      token,
      developer: {
        id: developerId,
        email,
        name: developer.name,
        company: developer.company
      }
    });
  } catch (error) {
    next(error);
  }
});

// Login developer
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    
    // Validate required fields
    if (!email || !password) {
      return res.status(400).json({ 
        error: 'Missing required fields',
        required: ['email', 'password'] 
      });
    }
    
    const db = req.app.locals.db;
    await db.read();
    
    // Ensure developers array exists
    db.data.developers = db.data.developers || [];
    
    // Find developer
    const developer = db.data.developers.find(d => d.email === email);
    
    // Check if developer exists
    if (!developer) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Verify password
    const isPasswordValid = await bcrypt.compare(password, developer.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Generate JWT token
    const token = jwt.sign(
      { id: developer.id, email }, 
      JWT_SECRET, 
      { expiresIn: '7d' }
    );
    
    // Return success with token
    res.json({
      message: 'Login successful',
      token,
      developer: {
        id: developer.id,
        email: developer.email,
        name: developer.name,
        company: developer.company
      }
    });
  } catch (error) {
    next(error);
  }
});

// Get developer profile
router.get('/profile', async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    if (!authHeader) {
      return res.status(401).json({ error: 'Authorization header is required' });
    }
    
    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Bearer token is required' });
    }
    
    try {
      // Verify token
      const decoded = jwt.verify(token, JWT_SECRET);
      
      const db = req.app.locals.db;
      await db.read();
      
      // Find developer
      const developer = db.data.developers.find(d => d.id === decoded.id);
      if (!developer) {
        return res.status(404).json({ error: 'Developer not found' });
      }
      
      // Get projects owned by developer
      const developerProjects = db.data.projects.filter(p => 
        developer.projectIds.includes(p.id)
      ).map(({ secretKey, ...projectWithoutSecret }) => projectWithoutSecret);
      
      // Return developer profile with projects
      const { password, ...developerWithoutPassword } = developer;
      res.json({
        developer: developerWithoutPassword,
        projects: developerProjects
      });
      
    } catch (err) {
      res.status(401).json({
        error: 'Invalid token',
        details: err.message
      });
    }
  } catch (error) {
    next(error);
  }
});

// Update developer profile
router.put('/profile', async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    if (!authHeader) {
      return res.status(401).json({ error: 'Authorization header is required' });
    }
    
    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Bearer token is required' });
    }
    
    try {
      // Verify token
      const decoded = jwt.verify(token, JWT_SECRET);
      
      const db = req.app.locals.db;
      await db.read();
      
      // Find developer index
      const developerIndex = db.data.developers.findIndex(d => d.id === decoded.id);
      if (developerIndex === -1) {
        return res.status(404).json({ error: 'Developer not found' });
      }
      
      const { name, company, currentPassword, newPassword } = req.body;
      
      // Update developer properties
      if (name) db.data.developers[developerIndex].name = name;
      if (company) db.data.developers[developerIndex].company = company;
      
      // Update password if provided
      if (newPassword && currentPassword) {
        // Verify current password
        const isPasswordValid = await bcrypt.compare(
          currentPassword, 
          db.data.developers[developerIndex].password
        );
        
        if (!isPasswordValid) {
          return res.status(401).json({ error: 'Current password is incorrect' });
        }
        
        // Hash new password
        const hash = await bcrypt.hash(newPassword, 10);
        db.data.developers[developerIndex].password = hash;
      }
      
      db.data.developers[developerIndex].updatedAt = new Date().toISOString();
      await db.write();
      
      // Return updated developer without password
      const { password, ...updatedDeveloper } = db.data.developers[developerIndex];
      res.json({ 
        message: 'Profile updated successfully',
        developer: updatedDeveloper
      });
    } catch (err) {
      res.status(401).json({
        error: 'Invalid token',
        details: err.message
      });
    }
  } catch (error) {
    next(error);
  }
});

module.exports = router;
