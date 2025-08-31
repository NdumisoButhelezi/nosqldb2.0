// Copy the auth-client.js content here
/**
 * Auth BaaS Client Library
 * JavaScript/TypeScript client for Auth BaaS
 */

class AuthService {
  /**
   * Create a new Auth BaaS client
   * @param {string} baseUrl - Base URL of the Auth BaaS server
   * @param {string} apiKey - Project API key
   */
  constructor(baseUrl, apiKey) {
    this.baseUrl = baseUrl;
    this.apiKey = apiKey;
    this.token = null;
    
    // Load token from localStorage if available
    if (typeof window !== 'undefined' && window.localStorage) {
      this.token = localStorage.getItem('auth_token');
    }
  }
  
  /**
   * Make API request
   * @private
   * @param {string} endpoint - API endpoint
   * @param {Object} options - Fetch options
   * @returns {Promise<Object>} API response
   */
  async _request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      'X-Project-Key': this.apiKey,
      ...options.headers
    };
    
    if (this.token && !headers['Authorization']) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    
    const response = await fetch(url, {
      ...options,
      headers
    });
    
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
   * @param {Object} userData - Additional user data
   * @returns {Promise<Object>} Registration result
   */
  async register(username, password, email = '', userData = {}) {
    const result = await this._request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username,
        password,
        email,
        userData
      })
    });
    
    if (result.token) {
      this.token = result.token;
      
      // Save token to localStorage if available
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem('auth_token', this.token);
      }
    }
    
    return result;
  }
  
  /**
   * Login with username and password
   * @param {string} username - Username
   * @param {string} password - Password
   * @returns {Promise<Object>} Login result
   */
  async login(username, password) {
    const result = await this._request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        username,
        password
      })
    });
    
    if (result.token) {
      this.token = result.token;
      
      // Save token to localStorage if available
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem('auth_token', this.token);
      }
    }
    
    return result;
  }
  
  /**
   * Verify the current token
   * @returns {Promise<Object>} Verification result
   */
  async verify() {
    if (!this.token) {
      return { valid: false, error: 'No token available' };
    }
    
    return await this._request('/auth/verify');
  }
  
  /**
   * Refresh the current token
   * @returns {Promise<Object>} Refresh result
   */
  async refresh() {
    if (!this.token) {
      throw new Error('No token available');
    }
    
    const result = await this._request('/auth/refresh', {
      method: 'POST'
    });
    
    if (result.token) {
      this.token = result.token;
      
      // Save token to localStorage if available
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem('auth_token', this.token);
      }
    }
    
    return result;
  }
  
  /**
   * Get user profile
   * @param {string} userId - User ID
   * @returns {Promise<Object>} User profile
   */
  async getUser(userId) {
    return await this._request(`/auth/users/${userId}`);
  }
  
  /**
   * Update user profile
   * @param {string} userId - User ID
   * @param {Object} updates - User profile updates
   * @returns {Promise<Object>} Update result
   */
  async updateUser(userId, updates) {
    return await this._request(`/auth/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }
  
  /**
   * Delete user
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Delete result
   */
  async deleteUser(userId) {
    return await this._request(`/auth/users/${userId}`, {
      method: 'DELETE'
    });
  }
  
  /**
   * Get project stats
   * @returns {Promise<Object>} Project stats
   */
  async getStats() {
    return await this._request('/project/stats');
  }
  
  /**
   * Log out the current user
   */
  logout() {
    this.token = null;
    
    // Remove token from localStorage if available
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.removeItem('auth_token');
    }
  }
}

// Export for different environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AuthService;
} else if (typeof window !== 'undefined') {
  window.AuthService = AuthService;
}
