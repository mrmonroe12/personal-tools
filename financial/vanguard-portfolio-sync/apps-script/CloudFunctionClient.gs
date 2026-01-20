/**
 * HTTP client for calling Google Cloud Function
 */

/**
 * Fetch portfolio data from Cloud Function
 * @returns {Object} Portfolio data with holdings array
 */
function fetchPortfolioData() {
  const config = getConfig();

  const options = {
    'method': 'post',
    'contentType': 'application/json',
    'headers': {
      'X-Auth-Token': config.authToken
    },
    'payload': JSON.stringify({
      'action': 'get_holdings'
    }),
    'muteHttpExceptions': true
  };

  try {
    Logger.log('Calling Cloud Function: ' + config.cloudFunctionUrl);

    const response = UrlFetchApp.fetch(config.cloudFunctionUrl, options);
    const statusCode = response.getResponseCode();
    const responseText = response.getContentText();

    Logger.log('Response status code: ' + statusCode);

    if (statusCode !== 200) {
      let errorMessage = 'API returned status ' + statusCode;

      // Try to parse error message from response
      try {
        const errorData = JSON.parse(responseText);
        if (errorData.error) {
          errorMessage = errorData.error;
        }
      } catch (e) {
        // Response wasn't JSON, use status code message
        errorMessage += ': ' + responseText;
      }

      throw new Error(errorMessage);
    }

    const responseData = JSON.parse(responseText);

    if (!responseData.success) {
      throw new Error(responseData.error || 'Unknown error from API');
    }

    Logger.log('Successfully fetched ' + responseData.data.holdings.length + ' holdings');
    return responseData.data;

  } catch (error) {
    Logger.log('Error fetching portfolio data: ' + error.toString());
    throw new Error('Failed to fetch portfolio data: ' + error.message);
  }
}

/**
 * Force refresh data from Plaid
 * This triggers Plaid to fetch fresh data from Vanguard
 */
function forceRefreshPlaid() {
  const config = getConfig();

  const options = {
    'method': 'post',
    'contentType': 'application/json',
    'headers': {
      'X-Auth-Token': config.authToken
    },
    'payload': JSON.stringify({
      'action': 'refresh_data'
    }),
    'muteHttpExceptions': true
  };

  try {
    Logger.log('Requesting Plaid data refresh...');

    const response = UrlFetchApp.fetch(config.cloudFunctionUrl, options);
    const statusCode = response.getResponseCode();

    if (statusCode !== 200) {
      const responseText = response.getContentText();
      throw new Error('Refresh request failed: ' + responseText);
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    ss.toast(
      'Refresh requested from Plaid. Data will update in 2-5 minutes. Use "Refresh Portfolio" to fetch the latest data.',
      'Plaid Refresh Initiated',
      10
    );

    Logger.log('Plaid refresh requested successfully');

  } catch (error) {
    Logger.log('Error requesting Plaid refresh: ' + error.toString());

    const ui = SpreadsheetApp.getUi();
    ui.alert(
      'Refresh Failed',
      'Failed to request data refresh from Plaid: ' + error.message,
      ui.ButtonSet.OK
    );
  }
}
