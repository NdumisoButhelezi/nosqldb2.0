/**
 * Auth BaaS JavaScript Client SDK
 * Provides easy-to-use methods for interacting with Auth BaaS API
 */

class AuthBaaSClient {
  /**
   * Initialize the client with API URL and project key
   * @param {string} baseUrl - The base URL of the Auth BaaS API
   * @param {string} apiKey - The project API key
   */
  constructor(baseUrl, apiKey) {
    this.baseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    this.apiKey = apiKey;
    this.token = null;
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

    const response = await fetch(url, options);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'API request failed');
    }

    return data;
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
   * Refresh token
   * @returns {Promise<object>} Refresh response with new token
   */
  async refreshToken() {
    if (!this.token) {
      throw new Error('No token set. User must login first.');
    }
    const data = await this._request('/auth/refresh', 'POST');
    this.token = data.token;
    return data;
  }

  /**
   * Get user profile
   * @param {string} userId - User ID
   * @returns {Promise<object>} User profile data
   */
  async getUser(userId) {
    return await this._request(`/auth/users/${userId}`, 'GET');
  }

  /**
   * Update user profile
   * @param {string} userId - User ID
   * @param {object} updates - User profile updates
   * @returns {Promise<object>} Updated user data
   */
  async updateUser(userId, updates) {
    return await this._request(`/auth/users/${userId}`, 'PUT', updates);
  }

  /**
   * Create a collection reference
   * @param {string} collectionName - Name of the collection
   * @returns {CollectionReference} Collection reference
   */
  collection(collectionName) {
    return new CollectionReference(this, collectionName);
  }

  /**
   * Create a storage reference
   * @param {string} collectionName - Name of the storage collection
   * @returns {StorageReference} Storage reference
   */
  storage(collectionName) {
    return new StorageReference(this, collectionName);
  }
}

/**
 * Collection Reference
 * Provides methods for working with a specific collection
 */
class CollectionReference {
  /**
   * Initialize the collection reference
   * @param {AuthBaaSClient} client - Auth BaaS client
   * @param {string} collectionName - Collection name
   */
  constructor(client, collectionName) {
    this.client = client;
    this.collectionName = collectionName;
  }

  /**
   * Create a document reference
   * @param {string} documentId - Document ID
   * @returns {DocumentReference} Document reference
   */
  doc(documentId) {
    return new DocumentReference(this.client, this.collectionName, documentId);
  }

  /**
   * Add a new document with auto-generated ID
   * @param {object} data - Document data
   * @returns {Promise<object>} Created document
   */
  async add(data) {
    return await this.client._request(`/db/${this.collectionName}`, 'POST', data);
  }

  /**
   * Get all documents in the collection
   * @param {number} limit - Maximum number of documents to return
   * @param {number} offset - Number of documents to skip
   * @returns {Promise<object>} Query results
   */
  async get(limit = 100, offset = 0) {
    return await this.client._request(
      `/db/${this.collectionName}?limit=${limit}&offset=${offset}`, 
      'GET'
    );
  }

  /**
   * Query documents with filters
   * @param {object} filters - Query filters
   * @param {string} orderBy - Field to order by (with optional direction, e.g. 'name:asc')
   * @param {number} limit - Maximum number of documents to return
   * @param {number} offset - Number of documents to skip
   * @returns {Promise<object>} Query results
   */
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

  /**
   * Delete the entire collection
   * @returns {Promise<object>} Deletion result
   */
  async delete() {
    return await this.client._request(`/db/${this.collectionName}`, 'DELETE');
  }
}

/**
 * Document Reference
 * Provides methods for working with a specific document
 */
class DocumentReference {
  /**
   * Initialize the document reference
   * @param {AuthBaaSClient} client - Auth BaaS client
   * @param {string} collectionName - Collection name
   * @param {string} documentId - Document ID
   */
  constructor(client, collectionName, documentId) {
    this.client = client;
    this.collectionName = collectionName;
    this.documentId = documentId;
  }

  /**
   * Get the document
   * @returns {Promise<object>} Document data
   */
  async get() {
    return await this.client._request(
      `/db/${this.collectionName}/${this.documentId}`, 
      'GET'
    );
  }

  /**
   * Set or update the document
   * @param {object} data - Document data
   * @returns {Promise<object>} Updated document
   */
  async set(data) {
    return await this.client._request(
      `/db/${this.collectionName}/${this.documentId}`, 
      'POST', 
      data
    );
  }

  /**
   * Delete the document
   * @returns {Promise<object>} Deletion result
   */
  async delete() {
    return await this.client._request(
      `/db/${this.collectionName}/${this.documentId}`, 
      'DELETE'
    );
  }
}

/**
 * Storage Reference
 * Provides methods for working with file storage
 */
class StorageReference {
  /**
   * Initialize the storage reference
   * @param {AuthBaaSClient} client - Auth BaaS client
   * @param {string} collectionName - Storage collection name
   */
  constructor(client, collectionName) {
    this.client = client;
    this.collectionName = collectionName;
  }

  /**
   * Create a file reference
   * @param {string} fileId - File ID
   * @returns {FileReference} File reference
   */
  file(fileId) {
    return new FileReference(this.client, this.collectionName, fileId);
  }

  /**
   * Upload a file
   * @param {File|Blob} file - File object or Blob
   * @param {string} filename - File name
   * @param {string} fileId - Optional file ID
   * @returns {Promise<object>} Upload result
   */
  async upload(file, filename, fileId = null) {
    // Read the file as base64
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          // Get base64 data
          const base64data = reader.result.split(',')[1];
          
          // Upload to API
          const result = await this.client._request(
            `/db/storage/${this.collectionName}/${fileId || ''}`, 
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
 * File Reference
 * Provides methods for working with a specific file
 */
class FileReference {
  /**
   * Initialize the file reference
   * @param {AuthBaaSClient} client - Auth BaaS client
   * @param {string} collectionName - Storage collection name
   * @param {string} fileId - File ID
   */
  constructor(client, collectionName, fileId) {
    this.client = client;
    this.collectionName = collectionName;
    this.fileId = fileId;
  }

  /**
   * Get the file data
   * @returns {Promise<object>} File data
   */
  async get() {
    return await this.client._request(
      `/db/storage/${this.collectionName}/${this.fileId}`, 
      'GET'
    );
  }

  /**
   * Get downloadable URL for the file
   * @returns {Promise<string>} Data URL for the file
   */
  async getDownloadURL() {
    const file = await this.get();
    return `data:${file.contentType};base64,${file.data}`;
  }

  /**
   * Delete the file
   * @returns {Promise<object>} Deletion result
   */
  async delete() {
    return await this.client._request(
      `/db/storage/${this.collectionName}/${this.fileId}`, 
      'DELETE'
    );
  }
}

// Export for browser and Node.js environments
if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
  module.exports = AuthBaaSClient;
} else {
  window.AuthBaaSClient = AuthBaaSClient;
}
