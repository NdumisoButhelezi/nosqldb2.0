/**
 * Project routes
 * Handles project registration and management
 */

const express = require('express');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();
const { validateApiKey } = require('../middleware/auth');
const { verifyDeveloperToken } = require('../middleware/developerAuth');

// Register a new project
router.post('/register-project', verifyDeveloperToken, async (req, res, next) => {
  try {
    const { projectName, description } = req.body;
    const { id: developerId } = req.developer;
    
    // Validate required fields
    if (!projectName) {
      return res.status(400).json({ 
        error: 'Missing required fields',
        required: ['projectName']
      });
    }
    
    const db = req.app.locals.db;
    await db.read();
    
    // Generate unique IDs and keys
    const id = uuidv4();
    const apiKey = uuidv4();
    const secretKey = uuidv4();
    
    // Find developer in database
    const developerIndex = db.data.developers.findIndex(d => d.id === developerId);
    if (developerIndex === -1) {
      return res.status(404).json({ error: 'Developer account not found' });
    }
    
    // Create project object
    const project = { 
      id, 
      projectName,
      developerId,
      ownerEmail: req.developer.email,
      description: description || '', 
      apiKey, 
      secretKey,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      settings: {
        tokenExpiry: '24h',
        passwordMinLength: 8
      }
    };
    
    // Add project to database
    db.data.projects.push(project);
    
    // Link project to developer
    db.data.developers[developerIndex].projectIds = 
      [...(db.data.developers[developerIndex].projectIds || []), id];
      
    await db.write();
    
    // Return success with project details
    res.status(201).json({
      message: "Project registered successfully",
      project: {
        id,
        projectName,
        apiKey,
        secretKey
      }
    });
  } catch (error) {
    next(error);
  }
});

// Get project details (requires API key)
router.get('/project', validateApiKey, async (req, res) => {
  // Project is already validated and attached to req object
  const { project } = req;
  
  // Remove sensitive data
  const { secretKey, ...projectDetails } = project;
  
  res.json({ project: projectDetails });
});

// Update project settings
router.put('/project', validateApiKey, async (req, res, next) => {
  try {
    const { project } = req;
    const { projectName, description, settings } = req.body;
    
    const db = req.app.locals.db;
    await db.read();
    
    // Find project index
    const projectIndex = db.data.projects.findIndex(p => p.id === project.id);
    if (projectIndex === -1) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Update project properties
    if (projectName) db.data.projects[projectIndex].projectName = projectName;
    if (description) db.data.projects[projectIndex].description = description;
    if (settings) {
      db.data.projects[projectIndex].settings = {
        ...db.data.projects[projectIndex].settings,
        ...settings
      };
    }
    
    db.data.projects[projectIndex].updatedAt = new Date().toISOString();
    await db.write();
    
    // Return updated project
    const { secretKey, ...updatedProject } = db.data.projects[projectIndex];
    res.json({ 
      message: 'Project updated successfully',
      project: updatedProject
    });
  } catch (error) {
    next(error);
  }
});

// Rotate project API key
router.post('/project/rotate-api-key', validateApiKey, async (req, res, next) => {
  try {
    const { project } = req;
    const db = req.app.locals.db;
    await db.read();
    
    // Find project index
    const projectIndex = db.data.projects.findIndex(p => p.id === project.id);
    if (projectIndex === -1) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Generate new API key
    const newApiKey = uuidv4();
    db.data.projects[projectIndex].apiKey = newApiKey;
    db.data.projects[projectIndex].updatedAt = new Date().toISOString();
    await db.write();
    
    res.json({
      message: 'API key rotated successfully',
      apiKey: newApiKey
    });
  } catch (error) {
    next(error);
  }
});

// Rotate project secret key
router.post('/project/rotate-secret-key', validateApiKey, async (req, res, next) => {
  try {
    const { project } = req;
    const db = req.app.locals.db;
    await db.read();
    
    // Find project index
    const projectIndex = db.data.projects.findIndex(p => p.id === project.id);
    if (projectIndex === -1) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Generate new secret key
    const newSecretKey = uuidv4();
    db.data.projects[projectIndex].secretKey = newSecretKey;
    db.data.projects[projectIndex].updatedAt = new Date().toISOString();
    await db.write();
    
    res.json({
      message: 'Secret key rotated successfully',
      secretKey: newSecretKey
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
