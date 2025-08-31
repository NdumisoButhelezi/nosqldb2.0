# Client Connection Troubleshooting Guide

This guide provides solutions for common connection issues with the NoSQL DB 2.0 client libraries.

## Quick Fix Steps

If you're experiencing connection issues with the client library in your browser, follow these steps:

1. **Access the Client Fix Tool**: Go to [http://localhost:3000/client-fix.html](http://localhost:3000/client-fix.html)
2. **Apply the Fix**: Click on "Apply Fix" to update the client library
3. **Test the Connection**: Click on "Test Fixed Client" to verify the fix worked
4. **Reload Your Client Page**: Refresh your client page (like client-test.html or db-client-standalone.html)

## Common Issues & Solutions

### 1. "Cannot read properties of undefined (reading 'NoSQLClient')"

**Cause**: The client library isn't properly exposing the `NoSQLClient` class to the global scope.

**Solution**:
- Use the Client Fix Tool as described above
- If that doesn't work, directly initialize the client using one of these methods:

```javascript
// Method 1: Using the global NoSQLClient directly
const client = new NoSQLClient({
  apiKey: "your-api-key",
  apiUrl: "http://localhost:3000"
});

// Method 2: Using the NoSQLDB namespace
const client = new NoSQLDB.NoSQLClient({
  apiKey: "your-api-key",
  apiUrl: "http://localhost:3000"
});
```

### 2. API Key Authentication Issues

**Cause**: Invalid API key or API key not being sent correctly.

**Solution**:
- Verify your API key is valid
- Check that the API key is being set correctly in the client options
- Inspect browser console for any HTTP 401 errors
- Try using the built-in test endpoint to check authentication:

```javascript
client.status()
  .then(response => console.log('Connection successful:', response))
  .catch(err => console.error('Connection failed:', err));
```

### 3. CORS Issues

**Cause**: Cross-Origin Resource Sharing restrictions when accessing from a different domain.

**Solution**:
- If testing locally, make sure to access the client from http://localhost:3000
- If accessing from another domain, check that CORS is properly configured on the server
- For development, consider using a CORS browser extension

### 4. Network/Firewall Issues

**Cause**: Network connectivity problems or firewall restrictions.

**Solution**:
- Check if the server is running (http://localhost:3000/test/status should be accessible)
- Verify there are no firewall rules blocking the connection
- Check if the server URL is correct in the client configuration

### 5. Browser Console Errors

If you're seeing errors in the browser console, check for:

- **Script Loading Errors**: Ensure the path to the client library is correct
- **Syntax Errors**: Look for any JS errors that might prevent the client from initializing
- **CORS Errors**: Check for messages about Cross-Origin Resource Sharing issues

## Advanced Diagnostics

### Using the Diagnostic Tool

The diagnostic tool helps identify issues with the client library:

1. Go to [http://localhost:3000/client-diagnostic.html](http://localhost:3000/client-diagnostic.html)
2. Click "Run Diagnostic" to see detailed information about the client library status
3. Check the results to identify specific issues

### Manual Inspection

To manually check if the client library is available in the browser console:

1. Open your browser's developer tools (F12 or Ctrl+Shift+I)
2. Go to the Console tab
3. Type `window.inspectNoSQLClient()` to view the client objects
4. Check if `NoSQLClient` and `NoSQLDB` are defined

## Server-Side Issues

If the client connection problems persist, check the server:

1. Verify the server is running on the correct port
2. Check server logs for any errors or warnings
3. Restart the server if needed: 
   ```
   cd path/to/nosqldb2.0
   node auth-service.js
   ```
4. Ensure the `/js/nosql-db-client.js` file is being served correctly

## Getting Help

If you're still experiencing issues after trying the solutions above:

1. Check the full documentation at [http://localhost:3000/docs](http://localhost:3000/docs)
2. Look for common errors in the [DEPLOYMENT_AND_ROADMAP.md](DEPLOYMENT_AND_ROADMAP.md) file
3. Contact support with the following information:
   - Client library version (check the version property: `NoSQLDB.version`)
   - Browser and version
   - Server version and environment
   - Specific error messages
   - Steps to reproduce the issue
