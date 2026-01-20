/**
 * Main entry point and utility functions for Portfolio Sync
 */

/**
 * Main function to sync portfolio data
 * Called by menu item or time-based trigger
 */
function syncPortfolioData() {
  try {
    Logger.log('Starting portfolio sync...');

    // Show loading message
    const ui = SpreadsheetApp.getUi();
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    ss.toast('Fetching portfolio data from Vanguard...', 'Syncing', -1);

    // Fetch data from Cloud Function
    const portfolioData = fetchPortfolioData();

    if (!portfolioData || !portfolioData.holdings) {
      throw new Error('No portfolio data received');
    }

    // Write data to sheet
    writeDataToSheet(portfolioData);

    // Show success message
    const numHoldings = portfolioData.holdings.length;
    const totalValue = portfolioData.total_value;
    const formattedValue = Utilities.formatString('$%,.2f', totalValue);

    ss.toast(
      `Successfully synced ${numHoldings} holdings. Total value: ${formattedValue}`,
      'Sync Complete',
      5
    );

    Logger.log('Portfolio sync completed successfully');

  } catch (error) {
    Logger.log('Sync error: ' + error.toString());
    showErrorMessage(error);
    throw error;  // Re-throw for trigger execution logs
  }
}

/**
 * Show error message to user
 */
function showErrorMessage(error) {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // Dismiss loading toast
  ss.toast('Sync failed', 'Error', 3);

  // Show detailed error dialog
  ui.alert(
    'Portfolio Sync Error',
    'Failed to sync portfolio data:\\n\\n' + error.toString() +
    '\\n\\nCheck the execution log for details (Extensions > Apps Script > Executions).',
    ui.ButtonSet.OK
  );
}

/**
 * Get configuration from Script Properties
 */
function getConfig() {
  const props = PropertiesService.getScriptProperties();
  const cloudFunctionUrl = props.getProperty('CLOUD_FUNCTION_URL');
  const authToken = props.getProperty('AUTH_TOKEN');

  if (!cloudFunctionUrl || !authToken) {
    throw new Error('Configuration missing. Please run setupScriptProperties() first.');
  }

  return {
    cloudFunctionUrl: cloudFunctionUrl,
    authToken: authToken
  };
}

/**
 * Test function to verify setup
 */
function testConnection() {
  try {
    const config = getConfig();
    Logger.log('Configuration loaded successfully');
    Logger.log('Cloud Function URL present: ' + (config.cloudFunctionUrl ? 'Yes' : 'No'));
    Logger.log('Auth Token present: ' + (config.authToken ? 'Yes' : 'No'));

    const ui = SpreadsheetApp.getUi();
    ui.alert('Configuration Test', 'Configuration is valid! Ready to sync.', ui.ButtonSet.OK);

  } catch (error) {
    const ui = SpreadsheetApp.getUi();
    ui.alert('Configuration Test Failed', error.toString(), ui.ButtonSet.OK);
  }
}
