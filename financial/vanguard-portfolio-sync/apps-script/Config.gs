/**
 * Configuration management for Portfolio Sync
 */

/**
 * Setup script properties
 * Run this function ONCE to configure your Cloud Function URL and auth token
 *
 * IMPORTANT: Update these values before running!
 */
function setupScriptProperties() {
  const props = PropertiesService.getScriptProperties();

  // TODO: Replace these with your actual values
  const CLOUD_FUNCTION_URL = 'https://YOUR_REGION-YOUR_PROJECT.cloudfunctions.net/portfolio-sync';
  const AUTH_TOKEN = 'YOUR_AUTH_TOKEN_HERE';

  // Validate values
  if (CLOUD_FUNCTION_URL.includes('YOUR_REGION') || CLOUD_FUNCTION_URL.includes('YOUR_PROJECT')) {
    throw new Error('Please update CLOUD_FUNCTION_URL with your actual Cloud Function URL before running this function');
  }

  if (AUTH_TOKEN === 'YOUR_AUTH_TOKEN_HERE') {
    throw new Error('Please update AUTH_TOKEN with your actual authentication token before running this function');
  }

  // Save properties
  props.setProperty('CLOUD_FUNCTION_URL', CLOUD_FUNCTION_URL);
  props.setProperty('AUTH_TOKEN', AUTH_TOKEN);

  Logger.log('Script properties configured successfully!');
  Logger.log('Cloud Function URL: ' + CLOUD_FUNCTION_URL);
  Logger.log('Auth Token: ***' + AUTH_TOKEN.substring(AUTH_TOKEN.length - 4));

  // Show success message
  const ui = SpreadsheetApp.getUi();
  ui.alert(
    'Configuration Complete',
    'Script properties have been set successfully!\\n\\nYou can now use "Refresh Portfolio" from the menu.',
    ui.ButtonSet.OK
  );
}

/**
 * View current configuration (without showing sensitive data)
 */
function viewConfiguration() {
  const props = PropertiesService.getScriptProperties();
  const cloudFunctionUrl = props.getProperty('CLOUD_FUNCTION_URL');
  const authToken = props.getProperty('AUTH_TOKEN');

  const message =
    'Cloud Function URL: ' + (cloudFunctionUrl || 'NOT SET') +
    '\\n\\nAuth Token: ' + (authToken ? '***' + authToken.substring(authToken.length - 4) : 'NOT SET');

  const ui = SpreadsheetApp.getUi();
  ui.alert('Current Configuration', message, ui.ButtonSet.OK);

  Logger.log('Configuration viewed');
}

/**
 * Clear all script properties
 * Use with caution - this will remove your configuration
 */
function clearConfiguration() {
  const ui = SpreadsheetApp.getUi();
  const result = ui.alert(
    'Confirm Clear Configuration',
    'Are you sure you want to clear all configuration? You will need to set it up again.',
    ui.ButtonSet.YES_NO
  );

  if (result === ui.Button.YES) {
    const props = PropertiesService.getScriptProperties();
    props.deleteAllProperties();

    ui.alert('Configuration Cleared', 'All script properties have been removed.', ui.ButtonSet.OK);
    Logger.log('Configuration cleared');
  }
}
