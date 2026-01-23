/**
 * Custom menu for Portfolio Sync
 */

/**
 * Create custom menu when spreadsheet opens
 * This is a simple trigger that runs automatically
 */
function onOpen(e) {
  const ui = SpreadsheetApp.getUi();

  ui.createMenu('Portfolio Sync')
    .addItem('📊 Refresh Portfolio', 'syncPortfolioData')
    .addItem('🔄 Force Refresh (Plaid)', 'forceRefreshPlaid')
    .addSeparator()
    .addItem('🔧 Test Connection', 'testConnection')
    .addItem('⚙️ Setup Configuration', 'showSetupDialog')
    .addItem('📋 View Last Sync Info', 'showLastSyncInfo')
    .addSeparator()
    .addItem('⚖️ Create Rebalancing Analysis', 'createRebalancingAnalysis')
    .addItem('🔄 Refresh Rebalancing Analysis', 'refreshRebalancingAnalysis')
    .addSeparator()
    .addItem('⏰ Enable Daily Auto-Sync', 'enableDailySync')
    .addItem('🛑 Disable Daily Auto-Sync', 'disableDailySync')
    .addToUi();

  Logger.log('Portfolio Sync menu created');
}

/**
 * Show setup dialog for configuration
 */
function showSetupDialog() {
  const ui = SpreadsheetApp.getUi();

  const props = PropertiesService.getScriptProperties();
  const currentUrl = props.getProperty('CLOUD_FUNCTION_URL') || '';
  const currentToken = props.getProperty('AUTH_TOKEN') || '';

  const urlResult = ui.prompt(
    'Setup Configuration - Step 1 of 2',
    'Enter your Google Cloud Function URL:' +
    (currentUrl ? '\\n\\nCurrent: ' + currentUrl : ''),
    ui.ButtonSet.OK_CANCEL
  );

  if (urlResult.getSelectedButton() !== ui.Button.OK) {
    return;
  }

  const url = urlResult.getResponseText().trim();
  if (!url || !url.startsWith('https://')) {
    ui.alert('Invalid URL', 'Please enter a valid HTTPS URL', ui.ButtonSet.OK);
    return;
  }

  const tokenResult = ui.prompt(
    'Setup Configuration - Step 2 of 2',
    'Enter your API authentication token:' +
    (currentToken ? '\\n\\n(A token is already set)' : ''),
    ui.ButtonSet.OK_CANCEL
  );

  if (tokenResult.getSelectedButton() !== ui.Button.OK) {
    return;
  }

  const token = tokenResult.getResponseText().trim();
  if (!token || token.length < 16) {
    ui.alert('Invalid Token', 'Please enter a valid authentication token (at least 16 characters)', ui.ButtonSet.OK);
    return;
  }

  // Save configuration
  props.setProperty('CLOUD_FUNCTION_URL', url);
  props.setProperty('AUTH_TOKEN', token);

  ui.alert(
    'Configuration Saved',
    'Your configuration has been saved successfully!\\n\\nYou can now use "Refresh Portfolio" to sync your data.',
    ui.ButtonSet.OK
  );

  Logger.log('Configuration updated successfully');
}

/**
 * Show information about the last sync
 */
function showLastSyncInfo() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const metaSheet = ss.getSheetByName('Metadata');

  if (!metaSheet) {
    ui.alert('No Sync Data', 'Portfolio has not been synced yet.', ui.ButtonSet.OK);
    return;
  }

  const lastSyncTime = metaSheet.getRange('B1').getValue();
  const totalValue = metaSheet.getRange('B2').getValue();
  const numHoldings = metaSheet.getRange('B3').getValue();

  const message =
    'Last Sync: ' + lastSyncTime +
    '\\nTotal Portfolio Value: ' + Utilities.formatString('$%,.2f', totalValue) +
    '\\nNumber of Holdings: ' + numHoldings;

  ui.alert('Last Sync Information', message, ui.ButtonSet.OK);
}

/**
 * Enable daily auto-sync trigger
 */
function enableDailySync() {
  createTriggers();

  const ui = SpreadsheetApp.getUi();
  ui.alert(
    'Daily Auto-Sync Enabled',
    'Your portfolio will automatically sync every day at 2:00 AM.\\n\\nYou can still manually refresh anytime using the menu.',
    ui.ButtonSet.OK
  );
}

/**
 * Disable daily auto-sync trigger
 */
function disableDailySync() {
  deleteTriggers();

  const ui = SpreadsheetApp.getUi();
  ui.alert(
    'Daily Auto-Sync Disabled',
    'Automatic daily syncing has been disabled.\\n\\nYou can still manually refresh using the menu.',
    ui.ButtonSet.OK
  );
}
