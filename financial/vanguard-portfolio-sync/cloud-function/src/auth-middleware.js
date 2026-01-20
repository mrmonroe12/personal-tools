/**
 * Authentication middleware for validating incoming requests
 */

/**
 * Validate request authentication
 * Checks for auth token in header or body and compares with environment variable
 *
 * @param {Object} req - Express request object
 * @throws {Error} If authentication fails
 */
function validateRequest(req) {
  // Extract auth token from header or body
  const authToken = req.headers['x-auth-token'] || req.body?.auth_token;

  // Get expected token from environment variable
  const expectedToken = process.env.API_AUTH_TOKEN;

  // Validate token exists
  if (!authToken) {
    console.error('Authentication failed: No auth token provided');
    throw new Error('Unauthorized');
  }

  if (!expectedToken) {
    console.error('Authentication failed: API_AUTH_TOKEN not configured');
    throw new Error('Unauthorized');
  }

  // Compare tokens (constant-time comparison to prevent timing attacks)
  if (!constantTimeCompare(authToken, expectedToken)) {
    console.error('Authentication failed: Invalid auth token');
    throw new Error('Unauthorized');
  }

  console.log('Request authenticated successfully');
  return true;
}

/**
 * Constant-time string comparison to prevent timing attacks
 *
 * @param {string} a - First string
 * @param {string} b - Second string
 * @returns {boolean} True if strings match
 */
function constantTimeCompare(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') {
    return false;
  }

  if (a.length !== b.length) {
    return false;
  }

  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return result === 0;
}

module.exports = {
  validateRequest
};
