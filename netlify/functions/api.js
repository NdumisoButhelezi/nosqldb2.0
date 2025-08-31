const express = require('express');
const serverless = require('serverless-http');
const cors = require('cors');
const { join } = require('path');
const fs = require('fs');

// We'll import lowdb dynamically since it's an ESM module
let Low, JSONFile;

// Import routes
const projectRoutes = require('../../routes/projects');
const authRoutes = require('../../routes/auth');
const statsRoutes = require('../../routes/stats');
const developerRoutes = require('../../routes/developers');

// Create Express app
const app = express();
const router = express.Router();

// Ensure the .netlify/functions/api directory exists for the database
const functionsDir = join(__dirname, '..');
const dbDir = join(functionsDir, 'data');

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Initialize db in an async IIFE
(async () => {
  try {
    // Import lowdb and JSONFileSync dynamically as they're ESM modules
    const { Low: LowModule } = await import('lowdb');
    const { JSONFileSync: JSONFileSyncModule } = await import('lowdb/node');
    
    Low = LowModule;
    JSONFile = JSONFileSyncModule;
    
    // Configure database
    const dbFile = join(dbDir, 'db.json');
    
    // Check if db.json exists, if not create it with initial data
    if (!fs.existsSync(dbFile)) {
      const initialData = JSON.stringify({ 
        projects: [], 
        users: [], 
        stats: [], 
        developers: [] 
      }, null, 2);
      fs.writeFileSync(dbFile, initialData);
    }
    
    const adapter = new JSONFile(dbFile);
    const db = new Low(adapter);

    // Initialize db
    await db.read();
    
    // Ensure all required collections exist
    db.data ||= {};
    db.data.projects = db.data.projects || [];
    db.data.users = db.data.users || [];
    db.data.stats = db.data.stats || [];
    db.data.developers = db.data.developers || [];
    
    // Make db available for routes
    app.locals.db = db;
    
    console.log('Netlify functions database initialized successfully');
  } catch (error) {
    console.error('Netlify functions database initialization error:', error);
    
    // Create in-memory database as fallback
    const { Low: LowModule } = await import('lowdb');
    const { Memory } = await import('lowdb/node');
    
    const adapter = new Memory();
    const db = new LowModule(adapter);
    
    db.data = { 
      projects: [], 
      users: [], 
      stats: [], 
      developers: [] 
    };
    
    app.locals.db = db;
    console.log('Using in-memory database as fallback');
  }
})();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(join(__dirname, '../../public')));

// API documentation
router.get('/', (req, res) => {
  res.json({
    message: 'Auth BaaS API',
    documentation: '/docs',
    dashboard: '/dashboard',
    version: '1.0.0'
  });
});

router.get('/docs', (req, res) => {
  res.redirect('/.netlify/functions/api/docs');
});

router.get('/dashboard', (req, res) => {
  res.redirect('/.netlify/functions/api/dashboard');
});

// Routes
router.use('/', projectRoutes);
router.use('/auth', authRoutes);
router.use('/project', statsRoutes);
router.use('/developers', developerRoutes);

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Server error',
    message: process.env.NODE_ENV === 'production' ? 'An unexpected error occurred' : err.message
  });
});

// Apply routes to the app under /api
app.use('/.netlify/functions/api', router);

// Export handler for serverless
exports.handler = serverless(app);
