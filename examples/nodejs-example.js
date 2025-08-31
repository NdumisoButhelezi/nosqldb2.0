/**
 * NoSQL DB 2.0 - Node.js Example
 * 
 * This script demonstrates how to use the NoSQL DB client in a Node.js application.
 * Run with: node nodejs-example.js
 */

// Import the client library
const { NoSQLClient } = require('./public/js/nosql-db-client');

// Configuration
const API_KEY = '868e5ef6-bcd5-477c-92ce-e9b75003b2c8'; // Replace with your API key
const API_URL = 'http://localhost:3000';
const COLLECTION_NAME = 'nodejs_examples';

// Create async main function to use await
async function main() {
    console.log('NoSQL DB 2.0 - Node.js Example');
    console.log('-------------------------------');
    
    try {
        // Initialize the client
        const client = new NoSQLClient({
            apiKey: API_KEY,
            apiUrl: API_URL
        });
        
        console.log('Initialized client');
        
        // Check database status
        console.log('\n1. Checking database status...');
        const status = await client.status();
        console.log('Status:', status);
        
        // Get collection reference
        const collection = client.collection(COLLECTION_NAME);
        
        // Create a document
        console.log('\n2. Creating a document...');
        const newDocument = {
            title: 'Node.js Example Document',
            description: 'This document was created from a Node.js script',
            items: ['Item 1', 'Item 2', 'Item 3'],
            metadata: {
                createdBy: 'nodejs-example.js',
                automated: true,
                timestamp: new Date().toISOString()
            },
            tags: ['example', 'nodejs', 'demo']
        };
        
        const createdDoc = await collection.create(newDocument);
        console.log('Created document:', createdDoc);
        const documentId = createdDoc.id;
        
        // Retrieve the document
        console.log('\n3. Retrieving the document...');
        const retrievedDoc = await collection.get(documentId);
        console.log('Retrieved document:', retrievedDoc);
        
        // Update the document
        console.log('\n4. Updating the document...');
        const updates = {
            updated: true,
            'metadata.lastModified': new Date().toISOString(),
            tags: [...retrievedDoc.tags, 'updated']
        };
        
        const updatedDoc = await collection.patch(documentId, updates);
        console.log('Updated document:', updatedDoc);
        
        // Query documents
        console.log('\n5. Querying documents...');
        const queryResults = await collection.query({
            filter: { 'metadata.automated': true },
            orderBy: 'metadata.timestamp:desc',
            limit: 5
        });
        console.log('Query found', queryResults.length, 'documents');
        console.log('First document:', queryResults[0] || 'No results');
        
        // Delete the document
        console.log('\n6. Deleting the document...');
        const deleteResult = await collection.delete(documentId);
        console.log('Delete result:', deleteResult);
        
        // Verify deletion
        const checkDoc = await collection.get(documentId);
        console.log('Document after deletion:', checkDoc || 'Not found (as expected)');
        
        console.log('\nAll operations completed successfully!');
        
    } catch (error) {
        console.error('Error:', error.message);
        if (error.stack) {
            console.error('Stack:', error.stack);
        }
    }
}

// Run the main function
main().catch(console.error);
