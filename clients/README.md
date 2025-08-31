# Auth BaaS Client Libraries

This folder contains client libraries for the Auth BaaS service.

## JavaScript Client

The `authbaas-js.js` file provides a comprehensive client library for JavaScript applications. It supports both browser and Node.js environments.

### Installation

#### Browser

```html
<script src="authbaas-js.js"></script>
```

#### Node.js

```javascript
const AuthBaaSClient = require('./authbaas-js.js');
```

### Usage

```javascript
// Initialize the client
const client = new AuthBaaSClient('http://localhost:3000', 'your-api-key');

// Authentication
async function authenticate() {
  try {
    // Register a new user
    const registerResult = await client.register('username', 'password', 'email@example.com');
    console.log('Registered:', registerResult);
    
    // Or login an existing user
    const loginResult = await client.login('username', 'password');
    console.log('Logged in:', loginResult);
    
    // Verify token
    const verifyResult = await client.verify();
    console.log('Verified:', verifyResult);
  } catch (error) {
    console.error('Auth error:', error);
  }
}

// Database operations
async function databaseOperations() {
  try {
    // Create a document with auto-generated ID
    const newDoc = await client.collection('products').add({
      name: 'Product Name',
      price: 29.99,
      inStock: true
    });
    console.log('Created document:', newDoc);
    
    // Create/update a document with specific ID
    const doc = await client.collection('products').doc('product1').set({
      name: 'Updated Product',
      price: 39.99
    });
    console.log('Updated document:', doc);
    
    // Get a document
    const product = await client.collection('products').doc('product1').get();
    console.log('Retrieved document:', product);
    
    // Query documents
    const products = await client.collection('products').query(
      { inStock: true },  // where
      'price:asc',        // orderBy
      20,                 // limit
      0                   // offset
    );
    console.log('Query results:', products);
    
    // Delete a document
    const deleteResult = await client.collection('products').doc('product1').delete();
    console.log('Deleted document:', deleteResult);
  } catch (error) {
    console.error('Database error:', error);
  }
}

// File storage operations
async function fileOperations(fileInput) {
  try {
    // Upload a file
    const file = fileInput.files[0];
    const uploadResult = await client.storage('images').upload(file);
    console.log('Uploaded file:', uploadResult);
    
    // Get file data
    const fileData = await client.storage('images').file(uploadResult.fileId).get();
    console.log('Retrieved file:', fileData);
    
    // Get downloadable URL
    const downloadUrl = await client.storage('images').file(uploadResult.fileId).getDownloadURL();
    console.log('Download URL:', downloadUrl);
    
    // Delete a file
    const deleteResult = await client.storage('images').file(uploadResult.fileId).delete();
    console.log('Deleted file:', deleteResult);
  } catch (error) {
    console.error('File storage error:', error);
  }
}
```

### API Reference

#### Auth Methods

- `register(username, password, email = '', userData = {})`: Register a new user
- `login(username, password)`: Login a user
- `verify()`: Verify the current token
- `refreshToken()`: Refresh the current token
- `setToken(token)`: Manually set the authentication token
- `getToken()`: Get the current authentication token

#### Database Methods

- `collection(collectionName)`: Get a reference to a collection
- `collection(collectionName).add(data)`: Add a document with auto-generated ID
- `collection(collectionName).doc(documentId).set(data)`: Create or update a document
- `collection(collectionName).doc(documentId).get()`: Get a document
- `collection(collectionName).doc(documentId).delete()`: Delete a document
- `collection(collectionName).get(limit, offset)`: Get all documents in a collection
- `collection(collectionName).query(filters, orderBy, limit, offset)`: Query documents with filters

#### Storage Methods

- `storage(collectionName)`: Get a reference to a storage collection
- `storage(collectionName).upload(file, filename, fileId = null)`: Upload a file
- `storage(collectionName).file(fileId).get()`: Get file data
- `storage(collectionName).file(fileId).getDownloadURL()`: Get a downloadable URL for the file
- `storage(collectionName).file(fileId).delete()`: Delete a file
