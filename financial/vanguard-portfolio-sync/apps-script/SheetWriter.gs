/**
 * Write portfolio data to Google Sheets
 */

/**
 * Write portfolio data to the sheet
 * @param {Object} portfolioData - Data from Cloud Function
 */
function writeDataToSheet(portfolioData) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName('Portfolio Holdings');

  // Create sheet if it doesn't exist
  if (!sheet) {
    Logger.log('Creating Portfolio Holdings sheet...');
    sheet = ss.insertSheet('Portfolio Holdings');
    setupSheetHeaders(sheet);
  }

  const holdings = portfolioData.holdings;
  Logger.log('Writing ' + holdings.length + ' holdings to sheet...');

  // Clear existing data (keep headers)
  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
  }

  // Prepare data rows
  const rows = holdings.map(holding => [
    holding.assetName,
    holding.ticker,
    holding.quantity,
    holding.price,
    holding.totalValue,
    holding.costBasis,
    holding.accountName,
    holding.assetType,
    new Date(holding.lastUpdated)
  ]);

  // Write data
  if (rows.length > 0) {
    sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
    formatSheet(sheet, rows.length);
  }

  // Update metadata sheet
  updateMetadata(portfolioData);

  Logger.log('Sheet updated successfully');
}

/**
 * Setup sheet headers
 * @param {Sheet} sheet - The sheet to setup
 */
function setupSheetHeaders(sheet) {
  const headers = [
    'Asset Name',
    'Ticker',
    'Quantity',
    'Price',
    'Total Value',
    'Cost Basis',
    'Account',
    'Type',
    'Last Updated'
  ];

  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);

  // Format headers
  const headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange.setFontWeight('bold');
  headerRange.setBackground('#4285f4');
  headerRange.setFontColor('#ffffff');
  headerRange.setHorizontalAlignment('center');

  // Set column widths
  sheet.setColumnWidth(1, 250); // Asset Name
  sheet.setColumnWidth(2, 80);  // Ticker
  sheet.setColumnWidth(3, 100); // Quantity
  sheet.setColumnWidth(4, 100); // Price
  sheet.setColumnWidth(5, 120); // Total Value
  sheet.setColumnWidth(6, 120); // Cost Basis
  sheet.setColumnWidth(7, 150); // Account
  sheet.setColumnWidth(8, 100); // Type
  sheet.setColumnWidth(9, 180); // Last Updated

  // Freeze header row
  sheet.setFrozenRows(1);

  Logger.log('Sheet headers configured');
}

/**
 * Format sheet with colors and number formatting
 * @param {Sheet} sheet - The sheet to format
 * @param {number} numRows - Number of data rows
 */
function formatSheet(sheet, numRows) {
  if (numRows === 0) return;

  // Format currency columns (Price, Total Value, Cost Basis)
  const currencyFormat = '$#,##0.00';
  sheet.getRange(2, 4, numRows, 1).setNumberFormat(currencyFormat); // Price
  sheet.getRange(2, 5, numRows, 1).setNumberFormat(currencyFormat); // Total Value
  sheet.getRange(2, 6, numRows, 1).setNumberFormat(currencyFormat); // Cost Basis

  // Format quantity column
  sheet.getRange(2, 3, numRows, 1).setNumberFormat('#,##0.####');

  // Format date column
  sheet.getRange(2, 9, numRows, 1).setNumberFormat('yyyy-mm-dd hh:mm:ss');

  // Apply alternating row colors
  for (let i = 2; i <= numRows + 1; i++) {
    const color = (i % 2 === 0) ? '#f3f3f3' : '#ffffff';
    sheet.getRange(i, 1, 1, 9).setBackground(color);
  }

  // Add borders
  const dataRange = sheet.getRange(1, 1, numRows + 1, 9);
  dataRange.setBorder(true, true, true, true, true, true);

  Logger.log('Sheet formatting applied');
}

/**
 * Update metadata sheet with sync information
 * @param {Object} portfolioData - Portfolio data from Cloud Function
 */
function updateMetadata(portfolioData) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let metaSheet = ss.getSheetByName('Metadata');

  if (!metaSheet) {
    Logger.log('Creating Metadata sheet...');
    metaSheet = ss.insertSheet('Metadata');
  }

  const metadata = [
    ['Last Sync Time', portfolioData.last_updated || new Date().toISOString()],
    ['Total Portfolio Value', portfolioData.total_value || 0],
    ['Number of Holdings', portfolioData.holdings.length]
  ];

  metaSheet.clear();
  metaSheet.getRange(1, 1, metadata.length, 2).setValues(metadata);

  // Format metadata sheet
  metaSheet.getRange(1, 1, metadata.length, 1).setFontWeight('bold');
  metaSheet.getRange('B2').setNumberFormat('$#,##0.00');
  metaSheet.setColumnWidth(1, 200);
  metaSheet.setColumnWidth(2, 250);

  Logger.log('Metadata updated');
}
