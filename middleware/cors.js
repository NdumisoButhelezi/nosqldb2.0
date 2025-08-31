/**
 * CORS middleware with project-specific settings
 */

const cors = require('cors');

// Allow project-specific CORS configuration
exports.projectCors = (req, res, next) => {
  // Get project from request (set by validateApiKey middleware)
  const project = req.project;
  
  // Default CORS settings
  const corsOptions = {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Project-Key']
  };
  
  // If project has specific CORS settings, use those
  if (project && project.corsSettings) {
    corsOptions.origin = project.corsSettings.origin || corsOptions.origin;
    corsOptions.methods = project.corsSettings.methods || corsOptions.methods;
    corsOptions.allowedHeaders = project.corsSettings.allowedHeaders || corsOptions.allowedHeaders;
  }
  
  // Apply CORS middleware with project settings
  cors(corsOptions)(req, res, next);
};
