/**
 * Authentication middleware
 * Validates JWT tokens and API keys
 */

const jwt = require('jsonwebtoken');

// Validate project API key
exports.validateApiKey = async (req, res, next) => {
  try {
    const apiKey = req.headers['x-project-key'];
    if (!apiKey) {
      return res.status(401).json({ error: 'API key is required' });
    }
    
    const db = req.app.locals.db;
    if (!db || !db.data) {
      return res.status(500).json({ error: 'Database not initialized' });
    }
    
    // Ensure db is read
    await db.read();
    
    // Make sure projects array exists
    if (!db.data.projects) {
      db.data.projects = [];
      await db.write();
    }
    
    const project = db.data.projects.find(p => p.apiKey === apiKey);
    if (!project) {
      return res.status(401).json({ error: 'Invalid API key' });
    }
    
    // Add project to request object
    req.project = project;
    next();
  } catch (error) {
    next(error);
  }
};

// Verify JWT token
exports.verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    if (!authHeader) {
      return res.status(401).json({ error: 'Authorization header is required' });
    }
    
    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Bearer token is required' });
    }
    
    // Get project from previous middleware
    const { project } = req;
    if (!project) {
      return res.status(500).json({ error: 'Project not found' });
    }
    
    // Verify token with project's secret key
    jwt.verify(token, project.secretKey, (err, decoded) => {
      if (err) {
        return res.status(401).json({ error: 'Invalid token', details: err.message });
      }
      
      // Check if project ID in token matches
      if (decoded.projectId !== project.id) {
        return res.status(401).json({ error: 'Token was issued for a different project' });
      }
      
      // Add decoded token to request
      req.user = decoded;
      next();
    });
  } catch (error) {
    next(error);
  }
};

// Optional validation - if token exists, verify it, but don't require it
exports.optionalToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    if (!authHeader) {
      return next();
    }
    
    const token = authHeader.split(' ')[1];
    if (!token) {
      return next();
    }
    
    const { project } = req;
    if (!project) {
      return res.status(500).json({ error: 'Project not found' });
    }
    
    jwt.verify(token, project.secretKey, (err, decoded) => {
      if (!err && decoded.projectId === project.id) {
        req.user = decoded;
      }
      next();
    });
  } catch (error) {
    next(error);
  }
};
