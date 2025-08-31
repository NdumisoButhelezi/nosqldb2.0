/**
 * Developer authentication middleware
 * Validates developer JWT tokens
 */

const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.DEVELOPER_JWT_SECRET || 'developer-auth-secret-key';

// Middleware to verify developer token
exports.verifyDeveloperToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    if (!authHeader) {
      return res.status(401).json({ error: 'Authorization header is required' });
    }
    
    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Bearer token is required' });
    }
    
    jwt.verify(token, JWT_SECRET, async (err, decoded) => {
      if (err) {
        return res.status(401).json({ error: 'Invalid token', details: err.message });
      }
      
      // Check if developer exists
      const db = req.app.locals.db;
      await db.read();
      
      const developer = db.data.developers.find(d => d.id === decoded.id);
      if (!developer) {
        return res.status(401).json({ error: 'Developer not found' });
      }
      
      // Add developer to request
      req.developer = { 
        id: developer.id, 
        email: developer.email,
        name: developer.name
      };
      next();
    });
  } catch (error) {
    next(error);
  }
};

// Optional validation - if token exists, verify it, but don't require it
exports.optionalDeveloperToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    if (!authHeader) {
      return next();
    }
    
    const token = authHeader.split(' ')[1];
    if (!token) {
      return next();
    }
    
    jwt.verify(token, JWT_SECRET, async (err, decoded) => {
      if (err) {
        return next();
      }
      
      // Check if developer exists
      const db = req.app.locals.db;
      await db.read();
      
      const developer = db.data.developers.find(d => d.id === decoded.id);
      if (developer) {
        req.developer = { 
          id: developer.id, 
          email: developer.email,
          name: developer.name
        };
      }
      next();
    });
  } catch (error) {
    next(error);
  }
};
