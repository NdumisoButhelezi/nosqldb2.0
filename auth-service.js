/**
 * Auth BaaS - Authentication Backend as a Service
 * Main server file
 */

// Load environment variables
require('dotenv').config();

// Import dependencies
const express = require('express');
const cors = require('cors');
const { join } = require('path');
const fs = require('fs');

// We'll import lowdb dynamically since it's an ESM module
let Low, JSONFile;

// Import routes
const projectRoutes = require('./routes/projects');
const authRoutes = require('./routes/auth');
const statsRoutes = require('./routes/stats');
const developerRoutes = require('./routes/developers');
const databaseRoutes = require('./routes/database');
const testRoutes = require('./routes/test');
const apiRoutes = require('./routes/api');
const fixHelperRoutes = require('./routes/fix-helper');

// Create Express app
const app = express();

// Initialize db in an async IIFE
(async () => {
  try {
    // Import lowdb and JSONFileSync dynamically as they're ESM modules
    const { Low: LowModule } = await import('lowdb');
    const { JSONFileSync: JSONFileSyncModule } = await import('lowdb/node');
    
    Low = LowModule;
    JSONFile = JSONFileSyncModule;
    
    // Configure database
    const dbFile = join(__dirname, 'db.json');
    
    // Create db directory if it doesn't exist
    const dbDir = join(__dirname);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
    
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
    db.data.projectData = db.data.projectData || {};
    
    // Update database only if necessary
    if (!db.data.developers) {
      db.data.developers = [];
      await db.write();
    }
    
    // Make db available for routes
    app.locals.db = db;
    
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Database initialization error:', error);
    console.log('Continuing without database writes...');
    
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
  }
})();

// db is now set in the async IIFE above

// Middleware
app.use(cors());
// Increase JSON payload limit for file uploads (50MB)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.static(join(__dirname, 'public')));

// API documentation
app.get('/', (req, res) => {
  res.send(`
    <h1>Auth BaaS API</h1>
    <p>Welcome to the Authentication Backend as a Service API.</p>
    <p>View documentation at <a href="/docs">/docs</a></p>
    <p>Developer dashboard at <a href="/dashboard">/dashboard</a></p>
    <p>Test client at <a href="/test-client.html">/test-client.html</a></p>
    <p><strong>Database Client</strong> at <a href="/db-client.html">/db-client.html</a></p>
    <p><strong>Debug client</strong> at <a href="/debug-client.html">/debug-client.html</a></p>
    <p><strong>Simple test page</strong> at <a href="/simple-test.html">/simple-test.html</a></p>
    <p><strong>Diagnostic tool</strong> at <a href="/diagnostic.html">/diagnostic.html</a></p>
    <p><strong>Client Connection Fix</strong> at <a href="/client-fix.html">/client-fix.html</a></p>
    
    <div style="margin-top: 20px; padding: 15px; border: 1px solid #ddd; border-radius: 5px; background-color: #f9f9f9;">
      <h2>Client Libraries & Tools</h2>
      <p>Use our client libraries to interact with your database from your applications:</p>
      
      <h3>Documentation & Examples</h3>
      <ul>
        <li><a href="/code-snippets.html">Code Snippets & Examples</a></li>
        <li><a href="/client-test.html">Simple Client Library Test Page</a></li>
      </ul>
      
      <h3>Web Clients</h3>
      <ul>
        <li><a href="/db-client-standalone.html"><strong>Standalone Database Client</strong></a> - Complete database management tool</li>
      </ul>
      
      <h3>Libraries</h3>
      <ul>
        <li><a href="/js/nosql-db-client.js">JavaScript Client Library</a> - Import directly or use in Node.js</li>
        <li>Python Client Library - Available in <code>/python-client</code> directory</li>
        <li>Command Line Interface - Available in <code>/cli</code> directory</li>
      </ul>
      
      <h3>Example Applications</h3>
      <ul>
        <li>Node.js Example: <code>/examples/nodejs-example.js</code></li>
        <li>Python Example: <code>/examples/python-example.js</code></li>
      </ul>
      
      <p>For complete API documentation, visit our <a href="/docs">API Documentation</a>.</p>
    </div>
  `);
});

app.get('/docs', (req, res) => {
  res.sendFile(join(__dirname, 'docs', 'api.html'));
});

app.get('/dashboard', (req, res) => {
  res.sendFile(join(__dirname, 'public', 'dashboard', 'index.html'));
});

app.get('/test-client', (req, res) => {
  res.redirect('/test-client.html');
});

// Routes
app.use('/', projectRoutes);
app.use('/auth', authRoutes);
app.use('/project', statsRoutes);
app.use('/developers', developerRoutes);
app.use('/db', databaseRoutes);
app.use('/test', testRoutes);
app.use('/api', apiRoutes);
app.use('/api', fixHelperRoutes);

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Server error',
    message: process.env.NODE_ENV === 'production' ? 'An unexpected error occurred' : err.message
  });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Auth BaaS running on port ${PORT}`);
  console.log(`Documentation available at http://localhost:${PORT}/docs`);
});

module.exports = app; // For testing purposes
