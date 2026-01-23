const { Configuration, PlaidApi, PlaidEnvironments } = require('plaid');

// Initialize Plaid client
let plaidClient = null;

/**
 * Get or initialize Plaid client
 * Credentials are loaded from environment variables (Secret Manager)
 */
function getPlaidClient() {
  if (!plaidClient) {
    const configuration = new Configuration({
      basePath: PlaidEnvironments.production, // Using production - real Vanguard data
      baseOptions: {
        headers: {
          'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
          'PLAID-SECRET': process.env.PLAID_SECRET,
        },
      },
    });

    plaidClient = new PlaidApi(configuration);
    console.log('Plaid client initialized');
  }

  return plaidClient;
}

/**
 * Fetch investment holdings from Plaid
 * Calls /investments/holdings/get endpoint
 *
 * @param {string[]} accountIds - Optional array of account IDs to filter
 * @returns {Promise<Object>} Plaid holdings response with accounts, holdings, and securities
 */
async function getHoldings(accountIds = null) {
  try {
    const accessToken = process.env.PLAID_ACCESS_TOKEN;

    if (!accessToken) {
      throw new Error('PLAID_ACCESS_TOKEN not configured');
    }

    const client = getPlaidClient();

    const request = {
      access_token: accessToken,
    };

    // Add optional account filter
    if (accountIds && accountIds.length > 0) {
      request.options = {
        account_ids: accountIds,
      };
    }

    console.log('Fetching holdings from Plaid...');
    const response = await client.investmentsHoldingsGet(request);

    console.log(`Successfully fetched ${response.data.holdings.length} holdings`);
    return response.data;

  } catch (error) {
    return handlePlaidError(error);
  }
}

/**
 * Refresh investment data from Plaid
 * Calls /investments/refresh endpoint to trigger data update
 *
 * @returns {Promise<Object>} Plaid refresh response
 */
async function refreshInvestments() {
  try {
    const accessToken = process.env.PLAID_ACCESS_TOKEN;

    if (!accessToken) {
      throw new Error('PLAID_ACCESS_TOKEN not configured');
    }

    const client = getPlaidClient();

    console.log('Requesting Plaid data refresh...');
    const response = await client.investmentsRefresh({
      access_token: accessToken,
    });

    console.log('Plaid refresh initiated successfully');
    return response.data;

  } catch (error) {
    return handlePlaidError(error);
  }
}

/**
 * Handle Plaid API errors with user-friendly messages
 *
 * @param {Error} error - Plaid API error
 * @throws {Error} Formatted error with user-friendly message
 */
function handlePlaidError(error) {
  console.error('Plaid API error:', error);

  // Extract error details from Plaid response
  if (error.response?.data) {
    const plaidError = error.response.data;
    const errorCode = plaidError.error_code;
    const errorMessage = plaidError.error_message;

    console.error(`Plaid error code: ${errorCode}, message: ${errorMessage}`);

    // Map common Plaid errors to user-friendly messages
    const errorMap = {
      'INVALID_ACCESS_TOKEN': 'Your Vanguard connection has expired. Please re-link your account.',
      'ITEM_LOGIN_REQUIRED': 'Please log in to Vanguard to refresh your connection.',
      'INSUFFICIENT_CREDENTIALS': 'Invalid Plaid credentials. Please check your API keys.',
      'RATE_LIMIT_EXCEEDED': 'Too many requests. Please try again in a few minutes.',
      'PRODUCT_NOT_READY': 'Investment data is still being prepared. Please try again in a few minutes.',
    };

    const userMessage = errorMap[errorCode] || `Plaid error: ${errorMessage}`;
    throw new Error(userMessage);
  }

  // Generic error handling
  throw new Error(`Failed to fetch portfolio data: ${error.message}`);
}

module.exports = {
  getHoldings,
  refreshInvestments,
};
