#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const https = require('https');
const { program } = require('commander');
const package = require('../package.json');

// Define CLI version from package
program.version(package.version);

// Get config
let config = {};
const configPath = path.join(process.env.HOME || process.env.USERPROFILE, '.nosqldb-config.json');

try {
  if (fs.existsSync(configPath)) {
    config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  }
} catch (err) {
  console.error(`Error reading config: ${err.message}`);
}

// Save config
function saveConfig() {
  try {
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
  } catch (err) {
    console.error(`Error saving config: ${err.message}`);
  }
}

// HTTP request helper
async function makeRequest(method, path, data = null) {
  if (!config.apiKey) {
    throw new Error('API key not configured. Use "nosqldb config set apiKey YOUR_API_KEY" to set it.');
  }
  
  if (!config.apiUrl) {
    throw new Error('API URL not configured. Use "nosqldb config set apiUrl YOUR_API_URL" to set it.');
  }

  const url = new URL(path, config.apiUrl);
  
  return new Promise((resolve, reject) => {
    const options = {
      method,
      headers: {
        'X-Project-Key': config.apiKey,
        'Content-Type': 'application/json',
      }
    };
    
    const req = https.request(url, options, (res) => {
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        try {
          const data = JSON.parse(responseData);
          if (res.statusCode >= 400) {
            reject(new Error(`Request failed with status ${res.statusCode}: ${data.message || 'Unknown error'}`));
          } else {
            resolve(data);
          }
        } catch (err) {
          reject(new Error(`Invalid JSON response: ${responseData}`));
        }
      });
    });
    
    req.on('error', (err) => {
      reject(err);
    });
    
    if (data) {
      req.write(JSON.stringify(data));
    }
    
    req.end();
  });
}

// Config commands
program
  .command('config')
  .description('Manage configuration')
  .option('list', 'List current configuration')
  .option('set <key> <value>', 'Set config value')
  .option('get <key>', 'Get config value')
  .action((cmd) => {
    if (cmd.list) {
      console.log('Current configuration:');
      console.log(JSON.stringify(config, null, 2));
    } else if (cmd.set) {
      config[cmd.set[0]] = cmd.set[1];
      saveConfig();
      console.log(`Config ${cmd.set[0]} set to ${cmd.set[1]}`);
    } else if (cmd.get) {
      console.log(`${cmd.get}: ${config[cmd.get] || '(not set)'}`);
    }
  });

// Collection commands
program
  .command('collection <action>')
  .description('Manage collections')
  .option('-n, --name <name>', 'Collection name')
  .option('-d, --data <data>', 'JSON data')
  .option('-i, --id <id>', 'Document ID')
  .option('-f, --filter <filter>', 'Filter JSON')
  .action(async (action, options) => {
    try {
      if (!options.name) {
        console.error('Collection name is required');
        return;
      }
      
      const basePath = `/api/database/${options.name}`;
      
      switch (action) {
        case 'list':
          const docs = await makeRequest('GET', basePath);
          console.log(JSON.stringify(docs, null, 2));
          break;
          
        case 'get':
          if (!options.id) {
            console.error('Document ID is required');
            return;
          }
          const doc = await makeRequest('GET', `${basePath}/${options.id}`);
          console.log(JSON.stringify(doc, null, 2));
          break;
          
        case 'create':
          if (!options.data) {
            console.error('Data is required');
            return;
          }
          try {
            const data = JSON.parse(options.data);
            const created = await makeRequest('POST', basePath, data);
            console.log(JSON.stringify(created, null, 2));
          } catch (err) {
            console.error(`Invalid JSON data: ${err.message}`);
          }
          break;
          
        case 'update':
          if (!options.id || !options.data) {
            console.error('Document ID and data are required');
            return;
          }
          try {
            const updateData = JSON.parse(options.data);
            const updated = await makeRequest('PATCH', `${basePath}/${options.id}`, updateData);
            console.log(JSON.stringify(updated, null, 2));
          } catch (err) {
            console.error(`Invalid JSON data: ${err.message}`);
          }
          break;
          
        case 'delete':
          if (!options.id) {
            console.error('Document ID is required');
            return;
          }
          const deleted = await makeRequest('DELETE', `${basePath}/${options.id}`);
          console.log(JSON.stringify(deleted, null, 2));
          break;
          
        case 'query':
          try {
            const filter = options.filter ? JSON.parse(options.filter) : {};
            const query = await makeRequest('GET', `${basePath}/query?filter=${encodeURIComponent(JSON.stringify(filter))}`);
            console.log(JSON.stringify(query, null, 2));
          } catch (err) {
            console.error(`Error in query: ${err.message}`);
          }
          break;
          
        default:
          console.error(`Unknown action: ${action}`);
      }
    } catch (err) {
      console.error(`Error: ${err.message}`);
    }
  });

// Status command
program
  .command('status')
  .description('Check database connection status')
  .action(async () => {
    try {
      const status = await makeRequest('GET', '/test/status');
      console.log('Database status:');
      console.log(JSON.stringify(status, null, 2));
    } catch (err) {
      console.error(`Error checking status: ${err.message}`);
    }
  });

program.parse(process.argv);

// Show help if no args
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
