/**
 * Database routes
 * Provides Firestore-like CRUD operations for project data
 */

const express = require('express');
const { validateApiKey, verifyToken, optionalToken } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();

// Initialize database structure if needed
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

// Create/Update document
router.post('/:collection/:documentId?', validateApiKey, optionalToken, async (req, res, next) => {
  try {
    const { project, user } = req;
    const { collection } = req.params;
    let { documentId } = req.params;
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
    
    // Generate ID if not provided or validate the provided ID
    if (!documentId) {
      // Generate a UUID v4 (random UUID) for guaranteed uniqueness
      documentId = uuidv4();
      console.log(`Generated document ID: ${documentId}`);
    } else if (!/^[a-zA-Z0-9_-]+$/.test(documentId)) {
      return res.status(400).json({ 
        error: 'Invalid document ID. Use only letters, numbers, underscores, and hyphens.'
      });
    }
    
    // Ensure document ID is unique within collection by adding random suffix if needed
    if (projectDb.collections[collection] && projectDb.collections[collection][documentId] && !req.params.documentId) {
      const originalId = documentId;
      documentId = `${documentId}_${Math.random().toString(36).substring(2, 10)}`;
      console.log(`Document ID collision detected. Changed from ${originalId} to ${documentId}`);
    }
    
    // Add metadata to document
    const document = {
      ...data,
      _meta: {
        id: documentId,
        createdAt: projectDb.collections[collection][documentId] 
          ? projectDb.collections[collection][documentId]._meta.createdAt
          : new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: projectDb.collections[collection][documentId] 
          ? projectDb.collections[collection][documentId]._meta.createdBy
          : (user ? user.userId : 'anonymous')
      }
    };
    
    try {
      // Store document
      projectDb.collections[collection][documentId] = document;
      await db.write();
      
      // Return success response
      res.status(201).json({
        message: 'Document saved successfully',
        documentId,
        document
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

// Get document
router.get('/:collection/:documentId', validateApiKey, optionalToken, async (req, res, next) => {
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
    
    res.json({ document });
  } catch (error) {
    next(error);
  }
});

// Query collection (with optional filters)
router.get('/:collection', validateApiKey, optionalToken, async (req, res, next) => {
  try {
    const { project } = req;
    const { collection } = req.params;
    const { limit = 100, offset = 0, orderBy, where } = req.query;
    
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
    
    // Apply where filters if provided
    if (where) {
      try {
        const filters = JSON.parse(where);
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
          error: 'Invalid where filter format. Must be a valid JSON object.' 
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
    
    res.json({
      documents: paginatedDocuments,
      total: documents.length,
      limit: Number(limit),
      offset: Number(offset)
    });
  } catch (error) {
    next(error);
  }
});

// Delete document
router.delete('/:collection/:documentId', validateApiKey, optionalToken, async (req, res, next) => {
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
    
    res.json({ message: 'Document deleted successfully' });
  } catch (error) {
    next(error);
  }
});

// Delete entire collection
router.delete('/:collection', validateApiKey, optionalToken, async (req, res, next) => {
  try {
    const { project } = req;
    const { collection } = req.params;
    
    const db = req.app.locals.db;
    await db.read();
    
    // Check if project has database initialized
    if (!db.data.projectData || !db.data.projectData[project.id] || 
        !db.data.projectData[project.id].collections || 
        !db.data.projectData[project.id].collections[collection]) {
      return res.status(404).json({ error: 'Collection not found' });
    }
    
    // Delete collection
    delete db.data.projectData[project.id].collections[collection];
    await db.write();
    
    res.json({ message: 'Collection deleted successfully' });
  } catch (error) {
    next(error);
  }
});

// File storage for base64 encoded files
router.post('/storage/:collection/:documentId', validateApiKey, optionalToken, async (req, res, next) => {
  try {
    const { project } = req;
    const { collection, documentId } = req.params;
    const { filename, contentType, data } = req.body;
    
    if (!filename || !contentType || !data) {
      return res.status(400).json({ 
        error: 'Missing required fields',
        required: ['filename', 'contentType', 'data']
      });
    }
    
    if (typeof data !== 'string') {
      return res.status(400).json({ error: 'File data must be base64 encoded string' });
    }
    
    const db = req.app.locals.db;
    await db.read();
    
    // Initialize project database if needed
    const projectDb = initProjectDatabase(db, project.id);
    
    // Ensure storage collection exists
    if (!projectDb.fileStorage) {
      projectDb.fileStorage = {};
    }
    
    if (!projectDb.fileStorage[collection]) {
      projectDb.fileStorage[collection] = {};
    }
    
    // Generate file ID if not provided
    const fileId = documentId || uuidv4();
    
    // Store file metadata and data
    projectDb.fileStorage[collection][fileId] = {
      id: fileId,
      filename,
      contentType,
      data, // Base64 encoded file data
      size: Math.ceil(data.length * 3/4), // Approximate size in bytes
      uploadedAt: new Date().toISOString(),
      uploadedBy: (req.user ? req.user.userId : 'anonymous')
    };
    
    await db.write();
    
    res.status(201).json({
      message: 'File uploaded successfully',
      fileId,
      filename,
      contentType,
      size: projectDb.fileStorage[collection][fileId].size
    });
  } catch (error) {
    next(error);
  }
});

// Get file
router.get('/storage/:collection/:fileId', validateApiKey, optionalToken, async (req, res, next) => {
  try {
    const { project } = req;
    const { collection, fileId } = req.params;
    
    const db = req.app.locals.db;
    await db.read();
    
    // Check if project has storage initialized
    if (!db.data.projectData || !db.data.projectData[project.id] || 
        !db.data.projectData[project.id].fileStorage || 
        !db.data.projectData[project.id].fileStorage[collection] ||
        !db.data.projectData[project.id].fileStorage[collection][fileId]) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    // Get file
    const file = db.data.projectData[project.id].fileStorage[collection][fileId];
    
    // Return file data
    res.json({
      id: file.id,
      filename: file.filename,
      contentType: file.contentType,
      data: file.data,
      size: file.size,
      uploadedAt: file.uploadedAt
    });
  } catch (error) {
    next(error);
  }
});

// Delete file
router.delete('/storage/:collection/:fileId', validateApiKey, optionalToken, async (req, res, next) => {
  try {
    const { project } = req;
    const { collection, fileId } = req.params;
    
    const db = req.app.locals.db;
    await db.read();
    
    // Check if project has storage initialized
    if (!db.data.projectData || !db.data.projectData[project.id] || 
        !db.data.projectData[project.id].fileStorage || 
        !db.data.projectData[project.id].fileStorage[collection] ||
        !db.data.projectData[project.id].fileStorage[collection][fileId]) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    // Delete file
    delete db.data.projectData[project.id].fileStorage[collection][fileId];
    await db.write();
    
    res.json({ message: 'File deleted successfully' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
