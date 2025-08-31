/**
 * Auth BaaS JavaScript Client SDK (Improved Version)
 * Enhanced with better error handling and debugging
 */

class AuthBaaSClientEnhanced {
  /**
   * Initialize the client with API URL and project key
   * @param {string} baseUrl - The base URL of the Auth BaaS API
   * @param {string} apiKey - The project API key
   * @param {boolean} debug - Enable debug mode
   */
  constructor(baseUrl, apiKey, debug = false) {
    this.baseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    this.apiKey = apiKey;
    this.token = null;
    this.debug = debug;
  }

  /**
   * Set authentication token
   * @param {string} token - JWT token
   */
  setToken(token) {
    this.token = token;
  }

  /**
   * Get authentication token
   * @returns {string|null} Current JWT token
   */
  getToken() {
    return this.token;
  }

  /**
   * Log debug messages
   * @param {...any} args - Arguments to log
   * @private
   */
  _log(...args) {
    if (this.debug) {
      console.log('[AuthBaaS Client]', ...args);
    }
  }

  /**
   * Make an API request
   * @param {string} endpoint - API endpoint
   * @param {string} method - HTTP method
   * @param {object} body - Request body
   * @returns {Promise<object>} Response data
   * @private
   */
  async _request(endpoint, method = 'GET', body = null) {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      'X-Project-Key': this.apiKey
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const options = {
      method,
      headers,
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    this._log(`Making ${method} request to ${url}`, body ? 'with payload:' : '', body || '');
    
    try {
      const response = await fetch(url, options);
      const data = await response.json();
      
      this._log('Response status:', response.status);
      this._log('Response data:', data);
      
      if (!response.ok) {
        const error = new Error(data.error || 'API request failed');
        error.statusCode = response.status;
        error.responseData = data;
        throw error;
      }
      
      return data;
    } catch (error) {
      if (error.responseData) {
        this._log('API Error:', error.message, error.responseData);
      } else {
        this._log('Network/Parsing Error:', error);
      }
      throw error;
    }
  }

  /**
   * Register a new user
   * @param {string} username - Username
   * @param {string} password - Password
   * @param {string} email - Email address
   * @param {object} userData - Additional user data
   * @returns {Promise<object>} Registration response with token
   */
  async register(username, password, email = '', userData = {}) {
    const data = await this._request('/auth/register', 'POST', {
      username,
      password,
      email,
      userData
    });
    this.token = data.token;
    return data;
  }

  /**
   * Login a user
   * @param {string} username - Username
   * @param {string} password - Password
   * @returns {Promise<object>} Login response with token
   */
  async login(username, password) {
    const data = await this._request('/auth/login', 'POST', {
      username,
      password
    });
    this.token = data.token;
    return data;
  }

  /**
   * Verify current token
   * @returns {Promise<object>} Verification response
   */
  async verify() {
    if (!this.token) {
      throw new Error('No token set. User must login first.');
    }
    return await this._request('/auth/verify', 'GET');
  }

  /**
   * Test API connectivity and basic functionality
   * @returns {Promise<object>} Test results
   */
  async testConnection() {
    try {
      // First try accessing the test status endpoint
      try {
        const statusResult = await this._request('/test/status', 'GET');
        return {
          success: true,
          message: 'Connected successfully',
          status: statusResult
        };
      } catch (statusError) {
        // If test status fails, try a basic endpoint
        this._log('Test status endpoint failed, trying root endpoint');
        const rootResult = await fetch(this.baseUrl);
        if (rootResult.ok) {
          return {
            success: true,
            message: 'Connected to server, but test endpoints not available',
            statusCode: rootResult.status
          };
        } else {
          throw new Error(`Server returned status ${rootResult.status}`);
        }
      }
    } catch (error) {
      return {
        success: false,
        message: 'Connection failed',
        error: error.message
      };
    }
  }

  /**
   * Create a test document
   * @returns {Promise<object>} Created test document
   */
  async createTestDocument() {
    return await this._request('/test/create-test-document', 'POST');
  }

  /**
   * Create a collection reference
   * @param {string} collectionName - Name of the collection
   * @returns {CollectionReferenceEnhanced} Collection reference
   */
  collection(collectionName) {
    return new CollectionReferenceEnhanced(this, collectionName);
  }

  /**
   * Create a storage reference
   * @param {string} collectionName - Name of the storage collection
   * @returns {StorageReferenceEnhanced} Storage reference
   */
  storage(collectionName) {
    return new StorageReferenceEnhanced(this, collectionName);
  }
}

/**
 * Enhanced Collection Reference
 */
class CollectionReferenceEnhanced {
  constructor(client, collectionName) {
    this.client = client;
    this.collectionName = collectionName;
  }

  doc(documentId) {
    return new DocumentReferenceEnhanced(this.client, this.collectionName, documentId);
  }

  async add(data) {
    try {
      this.client._log(`Adding new document to collection "${this.collectionName}"`, data);
      // Force no document ID for auto-generation
      const result = await this.client._request(`/db/${this.collectionName}`, 'POST', data);
      this.client._log('Document created successfully with ID:', result.documentId);
      return result;
    } catch (error) {
      this.client._log('Error adding document:', error);
      throw error;
    }
  }

  async get(limit = 100, offset = 0) {
    return await this.client._request(
      `/db/${this.collectionName}?limit=${limit}&offset=${offset}`, 
      'GET'
    );
  }

  async query(filters, orderBy = null, limit = 100, offset = 0) {
    let queryParams = `limit=${limit}&offset=${offset}`;
    
    if (filters) {
      queryParams += `&where=${encodeURIComponent(JSON.stringify(filters))}`;
    }
    
    if (orderBy) {
      queryParams += `&orderBy=${encodeURIComponent(orderBy)}`;
    }
    
    return await this.client._request(
      `/db/${this.collectionName}?${queryParams}`, 
      'GET'
    );
  }

  async delete() {
    return await this.client._request(`/db/${this.collectionName}`, 'DELETE');
  }
}

/**
 * Enhanced Document Reference
 */
class DocumentReferenceEnhanced {
  constructor(client, collectionName, documentId) {
    this.client = client;
    this.collectionName = collectionName;
    this.documentId = documentId;
  }

  async get() {
    return await this.client._request(
      `/db/${this.collectionName}/${this.documentId}`, 
      'GET'
    );
  }

  async set(data) {
    return await this.client._request(
      `/db/${this.collectionName}/${this.documentId}`, 
      'POST', 
      data
    );
  }

  async delete() {
    return await this.client._request(
      `/db/${this.collectionName}/${this.documentId}`, 
      'DELETE'
    );
  }
}

/**
 * Enhanced Storage Reference
 */
class StorageReferenceEnhanced {
  constructor(client, collectionName) {
    this.client = client;
    this.collectionName = collectionName;
  }

  file(fileId) {
    return new FileReferenceEnhanced(this.client, this.collectionName, fileId);
  }

  async upload(file, filename, fileId = null) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          // Get base64 data
          const base64data = reader.result.split(',')[1];
          
          // Upload to API
          const endpoint = `/db/storage/${this.collectionName}${fileId ? `/${fileId}` : ''}`;
          const result = await this.client._request(
            endpoint,
            'POST',
            {
              filename: filename || file.name,
              contentType: file.type,
              data: base64data
            }
          );
          resolve(result);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = () => reject(new Error('Error reading file'));
      reader.readAsDataURL(file);
    });
  }
}

/**
 * Enhanced File Reference
 */
class FileReferenceEnhanced {
  constructor(client, collectionName, fileId) {
    this.client = client;
    this.collectionName = collectionName;
    this.fileId = fileId;
  }

  async get() {
    return await this.client._request(
      `/db/storage/${this.collectionName}/${this.fileId}`, 
      'GET'
    );
  }

  async getDownloadURL() {
    const file = await this.get();
    return `data:${file.contentType};base64,${file.data}`;
  }

  async delete() {
    return await this.client._request(
      `/db/storage/${this.collectionName}/${this.fileId}`, 
      'DELETE'
    );
  }
}

// Export for browser and Node.js environments
if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
  module.exports = AuthBaaSClientEnhanced;
} else {
  window.AuthBaaSClientEnhanced = AuthBaaSClientEnhanced;
}
