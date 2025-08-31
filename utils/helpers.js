/**
 * Utility functions
 */

const crypto = require('crypto');

/**
 * Generate a cryptographically secure random string
 * @param {number} length - Length of the random string
 * @returns {string} Random string
 */
exports.generateRandomString = (length = 32) => {
  return crypto.randomBytes(length).toString('hex').slice(0, length);
};

/**
 * Generate an API key with a prefix for easier identification
 * @param {string} prefix - Prefix for the API key
 * @returns {string} API key
 */
exports.generateApiKey = (prefix = 'auth') => {
  const randomPart = crypto.randomBytes(16).toString('hex');
  return `${prefix}_${randomPart}`;
};

/**
 * Format date to ISO string
 * @param {Date} date - Date object
 * @returns {string} ISO string
 */
exports.formatDate = (date = new Date()) => {
  return date.toISOString();
};

/**
 * Calculate pagination values
 * @param {Object} options - Pagination options
 * @param {number} options.page - Page number
 * @param {number} options.limit - Items per page
 * @returns {Object} Pagination values
 */
exports.getPaginationValues = ({ page = 1, limit = 10 }) => {
  const offset = (page - 1) * limit;
  return {
    offset,
    limit: parseInt(limit),
    page: parseInt(page)
  };
};

/**
 * Create pagination metadata
 * @param {Object} options - Pagination options
 * @param {number} options.total - Total items
 * @param {number} options.limit - Items per page
 * @param {number} options.page - Current page
 * @returns {Object} Pagination metadata
 */
exports.createPaginationMeta = ({ total, limit, page }) => {
  const totalPages = Math.ceil(total / limit);
  const hasNext = page < totalPages;
  const hasPrev = page > 1;
  
  return {
    currentPage: page,
    totalPages,
    totalItems: total,
    itemsPerPage: limit,
    hasNext,
    hasPrev,
    nextPage: hasNext ? page + 1 : null,
    prevPage: hasPrev ? page - 1 : null
  };
};
