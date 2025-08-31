/**
 * API routes - Provides the /api prefix for backward compatibility
 * with the original client library which expects an /api/database endpoint
 */

const express = require('express');
const router = express.Router();
const { validateApiKey, verifyToken, optionalToken } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

// Health check endpoint
router.get('/health-check', async (req, res) => {
  try {
    res.json({
      status: 'ok',
      message: 'Service is operational',
      timestamp: new Date().toISOString(),
      version: '2.0.0'
    });
  } catch (error) {
    res.status(500).json({ error: 'Health check failed' });
  }
});

// API key validation endpoint
router.get('/validate-key', validateApiKey, async (req, res) => {
  try {
    const { project } = req;
    res.json({
      valid: true,
      projectId: project.id,
      projectName: project.name
    });
  } catch (error) {
    res.status(500).json({ error: 'Validation failed' });
  }
});

// Database status endpoint
router.get('/database/status', validateApiKey, async (req, res) => {
  try {
    const { project } = req;
    const db = req.app.locals.db;
    
    // Check if database is initialized for this project
    await db.read();
    const isInitialized = db.data && 
                          db.data.projectData && 
                          db.data.projectData[project.id];
    
    res.json({
      status: isInitialized ? 'initialized' : 'not_initialized',
      projectId: project.id,
      projectName: project.name,
      collections: isInitialized ? 
        Object.keys(db.data.projectData[project.id].collections || {}) : []
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Database status check failed',
      details: error.message
    });
  }
});

// Initialize database structure if needed (same as in database.js)
const initProjectDatabase = (db, projectId) => {
  // Ensure database structure for this project exists
  if (!db.data.projectData) {
    db.data.projectData = {};
  }
  
  if (!db.data.projectData[projectId]) {
    db.data.projectData[projectId] = {
      collections: {}
    };
  }
  
  return db.data.projectData[projectId];
};

// Create document endpoint (POST /api/database/:collection)
router.post('/database/:collection', validateApiKey, optionalToken, async (req, res) => {
  try {
    const { project, user } = req;
    const { collection } = req.params;
    const data = req.body;
    
    if (!data || typeof data !== 'object') {
      return res.status(400).json({ error: 'Data must be a valid JSON object' });
    }
    
    // Validate collection name
    if (!collection || !/^[a-zA-Z0-9_-]+$/.test(collection)) {
      return res.status(400).json({ 
        error: 'Invalid collection name. Use only letters, numbers, underscores, and hyphens.'
      });
    }
    
    const db = req.app.locals.db;
    await db.read();
    
    // Initialize project database if needed
    const projectDb = initProjectDatabase(db, project.id);
    
    // Ensure collection exists
    if (!projectDb.collections[collection]) {
      projectDb.collections[collection] = {};
    }
    
    // Generate a UUID v4 for guaranteed uniqueness
    const documentId = uuidv4();
    console.log(`Generated document ID: ${documentId}`);
    
    // Add metadata to document
    const document = {
      ...data,
      _meta: {
        id: documentId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: user ? user.userId : 'anonymous'
      }
    };
    
    try {
      // Store document
      projectDb.collections[collection][documentId] = document;
      await db.write();
      
      // Return success response with id structure that client expects
      res.status(201).json({
        id: documentId,
        data: document
      });
    } catch (dbError) {
      console.error('Error writing to database:', dbError);
      res.status(500).json({
        error: 'Failed to save document',
        details: dbError.message
      });
    }
  } catch (error) {
    console.error('Document creation error:', error);
    res.status(500).json({
      error: 'Server error',
      details: error.message
    });
  }
});

// Get document by ID endpoint (GET /api/database/:collection/:documentId)
router.get('/database/:collection/:documentId', validateApiKey, optionalToken, async (req, res) => {
  try {
    const { project } = req;
    const { collection, documentId } = req.params;
    
    const db = req.app.locals.db;
    await db.read();
    
    // Check if project has database initialized
    if (!db.data.projectData || !db.data.projectData[project.id] || 
        !db.data.projectData[project.id].collections || 
        !db.data.projectData[project.id].collections[collection]) {
      return res.status(404).json({ error: 'Collection not found' });
    }
    
    // Get document
    const document = db.data.projectData[project.id].collections[collection][documentId];
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }
    
    // Return document directly (no nested 'document' property)
    res.json(document);
  } catch (error) {
    console.error('Error fetching document:', error);
    res.status(500).json({
      error: 'Server error',
      details: error.message
    });
  }
});

// Query documents endpoint (GET /api/database/:collection)
router.get('/database/:collection', validateApiKey, optionalToken, async (req, res) => {
  try {
    const { project } = req;
    const { collection } = req.params;
    const { limit = 100, offset = 0, orderBy, filter } = req.query;
    
    const db = req.app.locals.db;
    await db.read();
    
    // Check if project has database initialized
    if (!db.data.projectData || !db.data.projectData[project.id] || 
        !db.data.projectData[project.id].collections || 
        !db.data.projectData[project.id].collections[collection]) {
      return res.json({ documents: [] });
    }
    
    // Get collection data
    let documents = Object.values(db.data.projectData[project.id].collections[collection] || {});
    
    // Apply filters if provided
    if (filter) {
      try {
        const filters = JSON.parse(filter);
        documents = documents.filter(doc => {
          return Object.entries(filters).every(([key, value]) => {
            // Handle nested paths with dot notation
            const paths = key.split('.');
            let current = doc;
            
            for (let i = 0; i < paths.length - 1; i++) {
              if (current[paths[i]] === undefined) return false;
              current = current[paths[i]];
            }
            
            const lastPath = paths[paths.length - 1];
            return current[lastPath] === value;
          });
        });
      } catch (error) {
        return res.status(400).json({ 
          error: 'Invalid filter format. Must be a valid JSON object.' 
        });
      }
    }
    
    // Apply ordering if provided
    if (orderBy) {
      const [field, direction] = orderBy.split(':');
      const desc = direction === 'desc';
      
      documents.sort((a, b) => {
        // Handle nested paths with dot notation
        const paths = field.split('.');
        let valueA = a;
        let valueB = b;
        
        for (const path of paths) {
          if (valueA === undefined || valueB === undefined) break;
          valueA = valueA[path];
          valueB = valueB[path];
        }
        
        // Handle different data types
        if (valueA === valueB) return 0;
        if (valueA === undefined) return desc ? 1 : -1;
        if (valueB === undefined) return desc ? -1 : 1;
        
        // Sort based on data type and direction
        if (typeof valueA === 'string' && typeof valueB === 'string') {
          return desc ? valueB.localeCompare(valueA) : valueA.localeCompare(valueB);
        }
        
        return desc ? valueB - valueA : valueA - valueB;
      });
    }
    
    // Apply pagination
    const paginatedDocuments = documents.slice(Number(offset), Number(offset) + Number(limit));
    
    // Return documents array directly in the documents property
    res.json({
      documents: paginatedDocuments,
      total: documents.length,
      limit: Number(limit),
      offset: Number(offset)
    });
  } catch (error) {
    console.error('Error querying documents:', error);
    res.status(500).json({
      error: 'Server error',
      details: error.message
    });
  }
});

// Query documents with more advanced options (POST /api/database/:collection/query)
router.get('/database/:collection/query', validateApiKey, optionalToken, async (req, res) => {
  try {
    const { project } = req;
    const { collection } = req.params;
    const { limit = 100, offset = 0, orderBy, filter } = req.query;
    
    const db = req.app.locals.db;
    await db.read();
    
    // Check if project has database initialized
    if (!db.data.projectData || !db.data.projectData[project.id] || 
        !db.data.projectData[project.id].collections || 
        !db.data.projectData[project.id].collections[collection]) {
      return res.json({ documents: [] });
    }
    
    // Get collection data
    let documents = Object.values(db.data.projectData[project.id].collections[collection] || {});
    
    // Apply filters if provided
    if (filter) {
      try {
        const filters = JSON.parse(filter);
        documents = documents.filter(doc => {
          return Object.entries(filters).every(([key, value]) => {
            // Handle nested paths with dot notation
            const paths = key.split('.');
            let current = doc;
            
            for (let i = 0; i < paths.length - 1; i++) {
              if (current[paths[i]] === undefined) return false;
              current = current[paths[i]];
            }
            
            const lastPath = paths[paths.length - 1];
            return current[lastPath] === value;
          });
        });
      } catch (error) {
        return res.status(400).json({ 
          error: 'Invalid filter format. Must be a valid JSON object.' 
        });
      }
    }
    
    // Apply ordering if provided
    if (orderBy) {
      const [field, direction] = orderBy.split(':');
      const desc = direction === 'desc';
      
      documents.sort((a, b) => {
        // Handle nested paths with dot notation
        const paths = field.split('.');
        let valueA = a;
        let valueB = b;
        
        for (const path of paths) {
          if (valueA === undefined || valueB === undefined) break;
          valueA = valueA[path];
          valueB = valueB[path];
        }
        
        // Handle different data types
        if (valueA === valueB) return 0;
        if (valueA === undefined) return desc ? 1 : -1;
        if (valueB === undefined) return desc ? -1 : 1;
        
        // Sort based on data type and direction
        if (typeof valueA === 'string' && typeof valueB === 'string') {
          return desc ? valueB.localeCompare(valueA) : valueA.localeCompare(valueB);
        }
        
        return desc ? valueB - valueA : valueA - valueB;
      });
    }
    
    // Apply pagination
    const paginatedDocuments = documents.slice(Number(offset), Number(offset) + Number(limit));
    
    // Return documents array directly in the documents property
    res.json({
      documents: paginatedDocuments,
      total: documents.length,
      limit: Number(limit),
      offset: Number(offset)
    });
  } catch (error) {
    console.error('Error querying documents:', error);
    res.status(500).json({
      error: 'Server error',
      details: error.message
    });
  }
});

// Update document endpoint (PATCH /api/database/:collection/:documentId)
router.patch('/database/:collection/:documentId', validateApiKey, optionalToken, async (req, res) => {
  try {
    const { project, user } = req;
    const { collection, documentId } = req.params;
    const data = req.body;
    
    if (!data || typeof data !== 'object') {
      return res.status(400).json({ error: 'Data must be a valid JSON object' });
    }
    
    const db = req.app.locals.db;
    await db.read();
    
    // Check if project has database initialized
    if (!db.data.projectData || !db.data.projectData[project.id] || 
        !db.data.projectData[project.id].collections || 
        !db.data.projectData[project.id].collections[collection]) {
      return res.status(404).json({ error: 'Collection not found' });
    }
    
    // Get document
    const document = db.data.projectData[project.id].collections[collection][documentId];
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }
    
    // Update document (merge data)
    const updatedDocument = {
      ...document,
      ...data,
      _meta: {
        ...document._meta,
        updatedAt: new Date().toISOString(),
        updatedBy: user ? user.userId : 'anonymous'
      }
    };
    
    // Save document
    db.data.projectData[project.id].collections[collection][documentId] = updatedDocument;
    await db.write();
    
    // Return updated document
    res.json(updatedDocument);
  } catch (error) {
    console.error('Error updating document:', error);
    res.status(500).json({
      error: 'Server error',
      details: error.message
    });
  }
});

// Delete document endpoint (DELETE /api/database/:collection/:documentId)
router.delete('/database/:collection/:documentId', validateApiKey, optionalToken, async (req, res) => {
  try {
    const { project } = req;
    const { collection, documentId } = req.params;
    
    const db = req.app.locals.db;
    await db.read();
    
    // Check if project has database initialized
    if (!db.data.projectData || !db.data.projectData[project.id] || 
        !db.data.projectData[project.id].collections || 
        !db.data.projectData[project.id].collections[collection]) {
      return res.status(404).json({ error: 'Collection not found' });
    }
    
    // Check if document exists
    if (!db.data.projectData[project.id].collections[collection][documentId]) {
      return res.status(404).json({ error: 'Document not found' });
    }
    
    // Delete document
    delete db.data.projectData[project.id].collections[collection][documentId];
    await db.write();
    
    res.json({ 
      deleted: true,
      id: documentId
    });
  } catch (error) {
    console.error('Error deleting document:', error);
    res.status(500).json({
      error: 'Server error',
      details: error.message
    });
  }
});

module.exports = router;
