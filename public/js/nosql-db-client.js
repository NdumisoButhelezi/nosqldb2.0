/**
 * NoSQL DB 2.0 JavaScript Client
 * A lightweight JavaScript client for interacting with the NoSQL DB 2.0 API
 * 
 * @version 1.0.1
 */

(function(root, factory) {
    if (typeof define === 'function' && define.amd) {
        // AMD module
        define([], factory);
    } else if (typeof module === 'object' && module.exports) {
        // Node/CommonJS
        module.exports = factory();
    } else {
        // Browser global - make all exports available at the global level
        var exports = factory();
        root.NoSQLDB = exports;
        root.NoSQLClient = exports.NoSQLClient;
    }
})(typeof self !== 'undefined' ? self : this, function() {
    'use strict';

    /**
     * NoSQL DB Client for JavaScript applications
     */
    class NoSQLClient {
        /**
         * Creates a new NoSQL DB client instance
         * 
         * @param {Object} options Configuration options
         * @param {string} options.apiKey Your API key for authentication
         * @param {string} options.apiUrl Base URL for the API (default: http://localhost:3000)
         * @param {boolean} options.useSecureProtocol Whether to force HTTPS (default: true)
         * @param {number} options.timeout Request timeout in milliseconds (default: 10000)
         */
        constructor(options = {}) {
            // Required options
            if (!options.apiKey) {
                throw new Error('API key is required');
            }

            // Set configuration
            this.config = {
                apiKey: options.apiKey,
                apiUrl: options.apiUrl || 'http://localhost:3000',
                useSecureProtocol: options.useSecureProtocol !== false,
                timeout: options.timeout || 10000,
                version: 'v1'
            };

            // Fix API URL if needed
            if (this.config.useSecureProtocol && this.config.apiUrl.startsWith('http:') && !this.config.apiUrl.includes('localhost')) {
                this.config.apiUrl = this.config.apiUrl.replace('http:', 'https:');
            }

            // Remove trailing slash if present
            this.config.apiUrl = this.config.apiUrl.replace(/\/$/, '');

            this._authToken = null;
        }

        /**
         * Set the authentication token for user-level operations
         * 
         * @param {string} token JWT authentication token
         */
        setAuthToken(token) {
            this._authToken = token;
        }

        /**
         * Clear the authentication token
         */
        clearAuthToken() {
            this._authToken = null;
        }

        /**
         * Check if there's an active authentication token
         * 
         * @returns {boolean} True if a token is set
         */
        hasAuthToken() {
            return !!this._authToken;
        }

        /**
         * Get a collection reference to perform operations on it
         * 
         * @param {string} collectionName Name of the collection
         * @returns {CollectionRef} Collection reference object
         */
        collection(collectionName) {
            return new CollectionRef(this, collectionName);
        }

        /**
         * Get auth service for user authentication operations
         * 
         * @returns {AuthService} Auth service instance
         */
        auth() {
            return new AuthService(this);
        }

        /**
         * Check the status of the database connection
         * 
         * @returns {Promise<Object>} Promise resolving to status information
         */
        status() {
            return this._request('GET', '/test/status');
        }

        /**
         * Make an HTTP request to the API
         * 
         * @param {string} method HTTP method (GET, POST, PUT, PATCH, DELETE)
         * @param {string} path API endpoint path
         * @param {Object} [data] Request body data
         * @param {Object} [params] Query parameters
         * @returns {Promise<any>} Promise resolving to the response data
         * @private
         */
        async _request(method, path, data, params) {
            // Prepare URL
            const url = new URL(`${this.config.apiUrl}${path}`);
            
            // Add query parameters if needed
            if (params) {
                Object.keys(params).forEach(key => {
                    // Handle objects by converting to JSON
                    const value = typeof params[key] === 'object' 
                        ? JSON.stringify(params[key]) 
                        : params[key];
                    
                    if (value !== undefined) {
                        url.searchParams.append(key, value);
                    }
                });
            }

            // Prepare request options
            const options = {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'X-Project-Key': this.config.apiKey
                }
            };

            // Add auth token if available
            if (this._authToken) {
                options.headers['Authorization'] = `Bearer ${this._authToken}`;
            }

            // Add request body for non-GET requests
            if (data && method !== 'GET') {
                options.body = JSON.stringify(data);
            }

            try {
                // Create AbortController for timeout
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);
                options.signal = controller.signal;

                // Make fetch request
                const response = await fetch(url.toString(), options);
                clearTimeout(timeoutId);

                // Parse response body
                let responseData;
                const contentType = response.headers.get('content-type') || '';
                if (contentType.includes('application/json')) {
                    responseData = await response.json();
                } else {
                    responseData = await response.text();
                }

                // Handle error responses
                if (!response.ok) {
                    const error = new Error(responseData.message || 'Request failed');
                    error.status = response.status;
                    error.data = responseData;
                    throw error;
                }

                return responseData;
            } catch (error) {
                if (error.name === 'AbortError') {
                    throw new Error(`Request timed out after ${this.config.timeout}ms`);
                }
                throw error;
            }
        }
    }

    /**
     * Reference to a database collection
     */
    class CollectionRef {
        /**
         * Creates a reference to a collection
         * 
         * @param {NoSQLClient} client Client instance
         * @param {string} collectionName Name of the collection
         */
        constructor(client, collectionName) {
            this.client = client;
            this.collectionName = collectionName;
            this.basePath = `/api/database/${collectionName}`;
        }

        /**
         * Create a new document in the collection
         * 
         * @param {Object} data Document data
         * @returns {Promise<Object>} Created document with ID
         */
        create(data) {
            return this.client._request('POST', this.basePath, data);
        }

        /**
         * Get a document by ID
         * 
         * @param {string} id Document ID
         * @returns {Promise<Object|null>} Document data or null if not found
         */
        get(id) {
            return this.client._request('GET', `${this.basePath}/${id}`)
                .catch(err => {
                    if (err.status === 404) return null;
                    throw err;
                });
        }

        /**
         * Get all documents in the collection
         * 
         * @returns {Promise<Array<Object>>} Array of documents
         */
        getAll() {
            return this.client._request('GET', this.basePath);
        }

        /**
         * Update an entire document (replace)
         * 
         * @param {string} id Document ID
         * @param {Object} data New document data
         * @returns {Promise<Object>} Updated document
         */
        update(id, data) {
            return this.client._request('PUT', `${this.basePath}/${id}`, data);
        }

        /**
         * Partially update a document (patch)
         * 
         * @param {string} id Document ID
         * @param {Object} data Fields to update
         * @returns {Promise<Object>} Updated document
         */
        patch(id, data) {
            return this.client._request('PATCH', `${this.basePath}/${id}`, data);
        }

        /**
         * Delete a document
         * 
         * @param {string} id Document ID
         * @returns {Promise<{deleted: boolean}>} Deletion result
         */
        delete(id) {
            return this.client._request('DELETE', `${this.basePath}/${id}`);
        }

        /**
         * Delete multiple documents matching criteria
         * 
         * @param {Object} filter Filter criteria
         * @returns {Promise<{count: number}>} Result with count of deleted documents
         */
        deleteWhere(filter) {
            return this.client._request('POST', `${this.basePath}/deleteWhere`, { filter });
        }

        /**
         * Query documents with filters, sorting, and pagination
         * 
         * @param {Object} options Query options
         * @param {Object} [options.filter] Filter criteria
         * @param {string} [options.orderBy] Field to sort by (format: "field:asc|desc")
         * @param {number} [options.limit] Maximum number of results
         * @param {number} [options.offset] Number of results to skip
         * @returns {Promise<Array<Object>>} Query results
         */
        query(options = {}) {
            return this.client._request('GET', `${this.basePath}/query`, null, options);
        }

        /**
         * Count documents matching criteria
         * 
         * @param {Object} [filter] Filter criteria
         * @returns {Promise<number>} Document count
         */
        count(filter = {}) {
            return this.client._request('GET', `${this.basePath}/count`, null, { filter })
                .then(result => result.count);
        }
    }

    /**
     * Service for handling user authentication
     */
    class AuthService {
        /**
         * Creates an authentication service
         * 
         * @param {NoSQLClient} client Client instance
         */
        constructor(client) {
            this.client = client;
            this.basePath = '/auth';
        }

        /**
         * Register a new user
         * 
         * @param {Object} userData User registration data
         * @param {string} userData.email User's email
         * @param {string} userData.password User's password
         * @param {string} [userData.username] User's username
         * @returns {Promise<Object>} Registration result
         */
        register(userData) {
            return this.client._request('POST', `${this.basePath}/register`, userData);
        }

        /**
         * Login a user
         * 
         * @param {Object} credentials User login credentials
         * @param {string} credentials.email User's email
         * @param {string} credentials.password User's password
         * @returns {Promise<{token: string, user: Object}>} Login result with token
         */
        login(credentials) {
            return this.client._request('POST', `${this.basePath}/login`, credentials)
                .then(result => {
                    if (result.token) {
                        this.client.setAuthToken(result.token);
                    }
                    return result;
                });
        }

        /**
         * Log out the current user
         * 
         * @returns {Promise<{success: boolean}>} Logout result
         */
        logout() {
            this.client.clearAuthToken();
            return Promise.resolve({ success: true });
        }

        /**
         * Get the current authenticated user
         * 
         * @returns {Promise<Object|null>} User data or null if not authenticated
         */
        getCurrentUser() {
            if (!this.client.hasAuthToken()) {
                return Promise.resolve(null);
            }
            return this.client._request('GET', `${this.basePath}/me`)
                .catch(err => {
                    if (err.status === 401) {
                        this.client.clearAuthToken();
                        return null;
                    }
                    throw err;
                });
        }

        /**
         * Reset a user's password
         * 
         * @param {string} email User's email
         * @returns {Promise<{success: boolean}>} Reset request result
         */
        resetPassword(email) {
            return this.client._request('POST', `${this.basePath}/reset-password`, { email });
        }

        /**
         * Update a user's profile
         * 
         * @param {Object} userData User profile data to update
         * @returns {Promise<Object>} Updated user profile
         */
        updateProfile(userData) {
            return this.client._request('PATCH', `${this.basePath}/profile`, userData);
        }

        /**
         * Change a user's password
         * 
         * @param {Object} passwords Password change data
         * @param {string} passwords.currentPassword Current password
         * @param {string} passwords.newPassword New password
         * @returns {Promise<{success: boolean}>} Password change result
         */
        changePassword(passwords) {
            return this.client._request('POST', `${this.basePath}/change-password`, passwords);
        }
    }

    // Export the client classes
    var exports = {
        NoSQLClient: NoSQLClient,
        version: '1.0.1'
    };

    // Attach classes to exports for better discoverability
    exports.CollectionRef = CollectionRef;
    exports.AuthService = AuthService;

    return exports;
});

// Add console message to confirm the script loaded
console.log('NoSQL DB Client loaded successfully (v1.0.1)');
