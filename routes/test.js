/**
 * Test routes to verify database functionality
 */

const express = require('express');
const { validateApiKey, optionalToken } = require('../middleware/auth');
const router = express.Router();

// Health check endpoint - public, no auth required
router.get('/health-check', (req, res) => {
  try {
    res.json({
      status: 'ok',
      message: 'Database service is healthy',
      timestamp: new Date().toISOString(),
      version: '2.0.0'
    });
  } catch (error) {
    res.status(500).json({ error: 'Health check failed' });
  }
});

// Test route to create a document with auto-generated ID
router.post('/create-test-document', validateApiKey, async (req, res) => {
  try {
    const { project } = req;
    const db = req.app.locals.db;
    
    if (!db || !db.data) {
      return res.status(500).json({ 
        error: 'Database not initialized',
        message: 'Please try again in a few moments'
      });
    }
    
    await db.read();
    
    // Initialize project database structure if needed
    if (!db.data.projectData) {
      db.data.projectData = {};
    }
    
    if (!db.data.projectData[project.id]) {
      db.data.projectData[project.id] = {
        collections: {}
      };
    }
    
    const projectDb = db.data.projectData[project.id];
    
    // Allow custom collection from request or use default
    const testCollection = req.query.collection || 'test_collection';
    if (!projectDb.collections[testCollection]) {
      projectDb.collections[testCollection] = {};
    }
    
    // Generate a test document with current timestamp or use provided body
    const testDocument = req.body && Object.keys(req.body).length > 0 ? 
      req.body : 
      {
        message: "Test document created successfully",
        timestamp: new Date().toISOString(),
        randomValue: Math.random().toString(36).substring(2, 15)
      };
    
    // Use UUID from database.js for consistency
    const { v4: uuidv4 } = require('uuid');
    const documentId = uuidv4();
    
    // Add metadata
    testDocument._meta = {
      id: documentId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: 'test-route'
    };
    
    // Store document
    projectDb.collections[testCollection][documentId] = testDocument;
    await db.write();
    
    // Return success with document details and both API formats
    res.status(201).json({
      message: 'Test document created successfully',
      documentId,
      id: documentId, // For new API format
      document: testDocument,
      data: testDocument, // For new API format
      paths: {
        legacyPath: `/db/${testCollection}/${documentId}`,
        newApiPath: `/api/database/${testCollection}/${documentId}`
      }
    });
  } catch (error) {
    console.error('Test document creation error:', error);
    res.status(500).json({
      error: 'Failed to create test document',
      details: process.env.NODE_ENV === 'production' ? undefined : error.message
    });
  }
});

// Test route to check database status
router.get('/status', validateApiKey, async (req, res) => {
  try {
    const { project } = req;
    const db = req.app.locals.db;
    
    if (!db || !db.data) {
      return res.status(500).json({ 
        error: 'Database not initialized',
        message: 'Database service is not ready'
      });
    }
    
    await db.read();
    
    // Get project database stats
    const projectDb = db.data.projectData?.[project.id];
    const collectionCount = projectDb ? Object.keys(projectDb.collections || {}).length : 0;
    
    let documentCount = 0;
    let totalStorageSize = 0;
    
    // Collection details
    const collections = {};
    
    // Calculate total documents and approximate storage size
    if (projectDb && projectDb.collections) {
      Object.entries(projectDb.collections).forEach(([collName, collection]) => {
        const collectionDocCount = Object.keys(collection).length;
        documentCount += collectionDocCount;
        
        // Estimate storage size based on JSON stringification
        const collectionSize = JSON.stringify(collection).length;
        totalStorageSize += collectionSize;
        
        // Add collection details
        collections[collName] = {
          documentCount: collectionDocCount,
          approximateSizeBytes: collectionSize,
          sampleIds: Object.keys(collection).slice(0, 5)
        };
      });
    }
    
    res.status(200).json({
      status: 'Database service operational',
      project: {
        id: project.id,
        name: project.name
      },
      stats: {
        collections: collectionCount,
        documents: documentCount,
        approximateStorageSizeBytes: totalStorageSize,
        approximateStorageSizeMB: (totalStorageSize / (1024 * 1024)).toFixed(2)
      },
      collections: req.query.details === 'true' ? collections : undefined,
      endpoints: {
        legacy: `/db/{collection}`,
        new: `/api/database/{collection}`
      }
    });
  } catch (error) {
    console.error('Database status check error:', error);
    res.status(500).json({
      error: 'Failed to check database status',
      details: process.env.NODE_ENV === 'production' ? undefined : error.message
    });
  }
});

// Get collection structure
router.get('/collection/:collection', validateApiKey, async (req, res) => {
  try {
    const { project } = req;
    const { collection } = req.params;
    const db = req.app.locals.db;
    
    if (!db || !db.data) {
      return res.status(500).json({ 
        error: 'Database not initialized'
      });
    }
    
    await db.read();
    
    // Check if collection exists
    const projectDb = db.data.projectData?.[project.id];
    if (!projectDb || !projectDb.collections || !projectDb.collections[collection]) {
      return res.status(404).json({ 
        error: 'Collection not found',
        collectionName: collection
      });
    }
    
    const collectionData = projectDb.collections[collection];
    const documentIds = Object.keys(collectionData);
    
    // Get sample documents
    const sampleSize = Math.min(5, documentIds.length);
    const sampleDocumentIds = documentIds.slice(0, sampleSize);
    
    const sampleDocuments = {};
    sampleDocumentIds.forEach(id => {
      sampleDocuments[id] = collectionData[id];
    });
    
    // Return collection information
    res.json({
      collection,
      documentCount: documentIds.length,
      sampleDocumentIds,
      sampleDocuments: req.query.includeSamples === 'true' ? sampleDocuments : undefined,
      structure: req.query.includeStructure === 'true' ? 
        analyzeStructure(collectionData) : undefined
    });
  } catch (error) {
    console.error('Collection check error:', error);
    res.status(500).json({
      error: 'Failed to get collection information',
      details: process.env.NODE_ENV === 'production' ? undefined : error.message
    });
  }
});

// Analyze document structure for a collection
function analyzeStructure(collectionData) {
  if (!collectionData || typeof collectionData !== 'object') {
    return { type: 'unknown' };
  }
  
  // Get up to 10 documents to analyze
  const documents = Object.values(collectionData).slice(0, 10);
  if (documents.length === 0) {
    return { type: 'empty' };
  }
  
  // Analyze first document to get field structure
  const firstDoc = documents[0];
  const fields = {};
  
  // Extract field types
  Object.entries(firstDoc).forEach(([key, value]) => {
    if (key === '_meta') return; // Skip metadata
    
    fields[key] = {
      type: typeof value,
      isArray: Array.isArray(value),
      nullable: false,
      sampleValue: Array.isArray(value) ? 
        (value.length > 0 ? value[0] : null) : 
        value
    };
  });
  
  // Check all documents for consistency and nullable fields
  documents.slice(1).forEach(doc => {
    Object.keys(fields).forEach(key => {
      if (doc[key] === undefined || doc[key] === null) {
        fields[key].nullable = true;
      } else if (typeof doc[key] !== fields[key].type && !fields[key].multiType) {
        // Handle inconsistent types
        fields[key].multiType = true;
        fields[key].types = [
          fields[key].type, 
          typeof doc[key]
        ];
      }
    });
    
    // Check for fields not in first document
    Object.keys(doc).forEach(key => {
      if (key === '_meta') return; // Skip metadata
      
      if (!fields[key]) {
        fields[key] = {
          type: typeof doc[key],
          isArray: Array.isArray(doc[key]),
          nullable: false,
          sampleValue: Array.isArray(doc[key]) ? 
            (doc[key].length > 0 ? doc[key][0] : null) : 
            doc[key],
          notInAllDocuments: true
        };
      }
    });
  });
  
  return {
    documentCount: documents.length,
    fields
  };
}

module.exports = router;
