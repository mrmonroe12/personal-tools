const { getHoldings, refreshInvestments } = require('./plaid-client');
const { transformToSheetFormat } = require('./data-transformer');
const { validateRequest } = require('./auth-middleware');

/**
 * HTTP Cloud Function entry point
 * Handles requests from Google Apps Script to fetch Vanguard portfolio data
 */
exports.handleRequest = async (req, res) => {
  // Set CORS headers
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'POST');
  res.set('Access-Control-Allow-Headers', 'Content-Type, X-Auth-Token');

  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    res.status(204).send('');
    return;
  }

  // Only accept POST requests
  if (req.method !== 'POST') {
    res.status(405).json({
      success: false,
      data: null,
      error: 'Method not allowed. Use POST.'
    });
    return;
  }

  try {
    // Validate authentication
    validateRequest(req);

    // Get action from request body
    const { action } = req.body;

    if (!action) {
      throw new Error('Missing "action" parameter in request body');
    }

    // Handle different actions
    switch (action) {
      case 'get_holdings':
        const plaidResponse = await getHoldings();
        const transformedData = transformToSheetFormat(plaidResponse);

        res.status(200).json({
          success: true,
          data: {
            holdings: transformedData,
            last_updated: new Date().toISOString(),
            total_value: calculateTotalValue(transformedData)
          },
          error: null
        });
        break;

      case 'refresh_data':
        await refreshInvestments();
        res.status(200).json({
          success: true,
          data: { message: 'Refresh initiated. Data will update in a few minutes.' },
          error: null
        });
        break;

      default:
        throw new Error(`Unknown action: ${action}`);
    }

  } catch (error) {
    console.error('Error handling request:', error);

    // Determine appropriate status code
    let statusCode = 500;
    if (error.message === 'Unauthorized') {
      statusCode = 401;
    } else if (error.message.includes('Missing') || error.message.includes('Unknown')) {
      statusCode = 400;
    }

    res.status(statusCode).json({
      success: false,
      data: null,
      error: error.message
    });
  }
};

/**
 * Calculate total portfolio value from holdings
 */
function calculateTotalValue(holdings) {
  return holdings.reduce((sum, holding) => sum + (holding.totalValue || 0), 0);
}
