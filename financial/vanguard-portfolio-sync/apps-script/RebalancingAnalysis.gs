/**
 * Rebalancing Analysis
 *
 * Creates and manages a rebalancing analysis sheet that compares
 * current allocations vs target allocations and provides rebalancing guidance
 */

/**
 * Create or refresh the Rebalancing Analysis sheet
 */
function createRebalancingAnalysis() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // Get or create the sheet
  let sheet = ss.getSheetByName('Rebalancing Analysis');
  if (!sheet) {
    sheet = ss.insertSheet('Rebalancing Analysis');
  } else {
    sheet.clear();
  }

  // Set up the sheet
  setupRebalancingSheet(sheet);

  SpreadsheetApp.getUi().alert('Rebalancing Analysis sheet created!\n\nPlease:\n1. Set your target allocations in the blue sections\n2. Click "Refresh Analysis" to see recommendations');
}

/**
 * Refresh the rebalancing analysis calculations
 */
function refreshRebalancingAnalysis() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Rebalancing Analysis');

  if (!sheet) {
    SpreadsheetApp.getUi().alert('Please create the Rebalancing Analysis sheet first:\nPortfolio Sync → Create Rebalancing Analysis');
    return;
  }

  // Clear dynamic sections
  clearDynamicSections(sheet);

  // Populate with current data
  populateBrokerageAnalysis(sheet);
  populateIRAAnalysis(sheet);

  SpreadsheetApp.getUi().alert('Rebalancing Analysis refreshed!');
}

/**
 * Set up the initial structure of the rebalancing sheet
 */
function setupRebalancingSheet(sheet) {
  // Title
  sheet.getRange('A1').setValue('Portfolio Rebalancing Analysis').setFontSize(16).setFontWeight('bold');
  sheet.getRange('A2').setValue('Configure target allocations below, then click Portfolio Sync → Refresh Rebalancing Analysis').setFontStyle('italic');

  // ===== BROKERAGE SECTION =====
  let currentRow = 4;

  // Brokerage header
  sheet.getRange(currentRow, 1).setValue('BROKERAGE ACCOUNTS').setFontSize(14).setFontWeight('bold').setBackground('#4a86e8').setFontColor('#ffffff');
  sheet.getRange(currentRow, 1, 1, 11).merge().setHorizontalAlignment('center');
  currentRow += 2;

  // Target allocation config section
  sheet.getRange(currentRow, 1).setValue('Target Allocation Configuration').setFontWeight('bold').setBackground('#c9daf8');
  currentRow++;

  const targetHeaders = ['Asset/Ticker', 'Target %'];
  sheet.getRange(currentRow, 1, 1, targetHeaders.length).setValues([targetHeaders])
    .setFontWeight('bold').setBackground('#d9d9d9');
  currentRow++;

  // Add sample target allocation rows for brokerage
  const brokerageSampleTargets = [
    ['VOO', '40%'],
    ['VTI', '20%'],
    ['Fixed Income (All Bonds)', '25%'],
    ['Cash/VMFXX', '15%']
  ];

  sheet.getRange(currentRow, 1, brokerageSampleTargets.length, 2).setValues(brokerageSampleTargets).setBackground('#e8f0fe');
  const brokerageTargetStartRow = currentRow;
  const brokerageTargetEndRow = currentRow + 10; // Leave room for more
  currentRow += 12;

  // Current allocation analysis
  sheet.getRange(currentRow, 1).setValue('Current Allocation vs Target').setFontWeight('bold').setBackground('#c9daf8');
  currentRow++;

  const analysisHeaders = [
    'Asset/Ticker',
    'Current Value',
    'Current %',
    'Target %',
    'Diff $',
    'Diff %',
    'Current Price',
    'Shares Held',
    'Shares to Buy/Sell',
    'Action Amount'
  ];
  sheet.getRange(currentRow, 1, 1, analysisHeaders.length).setValues([analysisHeaders])
    .setFontWeight('bold').setBackground('#d9d9d9');
  const brokerageAnalysisStartRow = currentRow + 1;
  currentRow += 11; // Leave room for analysis

  // Future projection section for brokerage
  sheet.getRange(currentRow, 1).setValue('Future Projection - Brokerage').setFontWeight('bold').setBackground('#c9daf8');
  currentRow++;
  sheet.getRange(currentRow, 1).setValue('Expected Deposit:');
  sheet.getRange(currentRow, 2).setValue('$0').setNumberFormat('$#,##0');
  sheet.getRange(currentRow, 1, 1, 2).setBackground('#fff2cc');
  currentRow++;
  sheet.getRange(currentRow, 1).setValue('Expected Date:');
  sheet.getRange(currentRow, 2).setValue(new Date());
  sheet.getRange(currentRow, 1, 1, 2).setBackground('#fff2cc');
  currentRow += 2;

  const projectionHeaders = ['Asset/Ticker', 'Current Value', 'Current %', 'Projected Value', 'Projected %'];
  sheet.getRange(currentRow, 1, 1, projectionHeaders.length).setValues([projectionHeaders])
    .setFontWeight('bold').setBackground('#d9d9d9');
  const brokerageProjectionStartRow = currentRow + 1;
  currentRow += 11;

  // ===== IRA SECTION =====
  currentRow += 2;

  // IRA header
  sheet.getRange(currentRow, 1).setValue('IRA ACCOUNT').setFontSize(14).setFontWeight('bold').setBackground('#6aa84f').setFontColor('#ffffff');
  sheet.getRange(currentRow, 1, 1, 11).merge().setHorizontalAlignment('center');
  currentRow += 2;

  // Target allocation config section
  sheet.getRange(currentRow, 1).setValue('Target Allocation Configuration').setFontWeight('bold').setBackground('#d9ead3');
  currentRow++;

  sheet.getRange(currentRow, 1, 1, targetHeaders.length).setValues([targetHeaders])
    .setFontWeight('bold').setBackground('#d9d9d9');
  currentRow++;

  // Add sample target allocation rows for IRA
  const iraSampleTargets = [
    ['VOO', '60%'],
    ['VTI', '20%'],
    ['Fixed Income (All Bonds)', '20%']
  ];

  sheet.getRange(currentRow, 1, iraSampleTargets.length, 2).setValues(iraSampleTargets).setBackground('#d9ead3');
  const iraTargetStartRow = currentRow;
  const iraTargetEndRow = currentRow + 10; // Leave room for more
  currentRow += 12;

  // Current allocation analysis for IRA
  sheet.getRange(currentRow, 1).setValue('Current Allocation vs Target').setFontWeight('bold').setBackground('#d9ead3');
  currentRow++;

  sheet.getRange(currentRow, 1, 1, analysisHeaders.length).setValues([analysisHeaders])
    .setFontWeight('bold').setBackground('#d9d9d9');
  const iraAnalysisStartRow = currentRow + 1;
  currentRow += 11;

  // Future projection section for IRA
  sheet.getRange(currentRow, 1).setValue('Future Projection - IRA').setFontWeight('bold').setBackground('#d9ead3');
  currentRow++;
  sheet.getRange(currentRow, 1).setValue('Expected Deposit:');
  sheet.getRange(currentRow, 2).setValue('$0').setNumberFormat('$#,##0');
  sheet.getRange(currentRow, 1, 1, 2).setBackground('#fff2cc');
  currentRow++;
  sheet.getRange(currentRow, 1).setValue('Expected Date:');
  sheet.getRange(currentRow, 2).setValue(new Date());
  sheet.getRange(currentRow, 1, 1, 2).setBackground('#fff2cc');
  currentRow += 2;

  sheet.getRange(currentRow, 1, 1, projectionHeaders.length).setValues([projectionHeaders])
    .setFontWeight('bold').setBackground('#d9d9d9');
  const iraProjectionStartRow = currentRow + 1;

  // Format columns
  sheet.setColumnWidth(1, 200);
  sheet.setColumnWidth(2, 120);
  sheet.setColumnWidth(3, 100);
  sheet.setColumnWidth(4, 100);
  sheet.setColumnWidth(5, 100);
  sheet.setColumnWidth(6, 100);
  sheet.setColumnWidth(7, 100);
  sheet.setColumnWidth(8, 100);
  sheet.setColumnWidth(9, 120);
  sheet.setColumnWidth(10, 120);

  // Store named ranges for easy reference
  const namedRanges = {
    'BrokerageTargetStart': brokerageTargetStartRow,
    'BrokerageTargetEnd': brokerageTargetEndRow,
    'BrokerageAnalysisStart': brokerageAnalysisStartRow,
    'BrokerageProjectionStart': brokerageProjectionStartRow,
    'IRATargetStart': iraTargetStartRow,
    'IRATargetEnd': iraTargetEndRow,
    'IRAAnalysisStart': iraAnalysisStartRow,
    'IRAProjectionStart': iraProjectionStartRow
  };

  // Store in sheet properties
  const props = PropertiesService.getDocumentProperties();
  props.setProperty('RebalancingRanges', JSON.stringify(namedRanges));
}

/**
 * Clear dynamic sections that will be repopulated
 */
function clearDynamicSections(sheet) {
  const props = PropertiesService.getDocumentProperties();
  const ranges = JSON.parse(props.getProperty('RebalancingRanges') || '{}');

  if (!ranges.BrokerageAnalysisStart) return;

  // Clear brokerage analysis (10 rows)
  sheet.getRange(ranges.BrokerageAnalysisStart, 1, 10, 10).clearContent();

  // Clear brokerage projection (10 rows)
  sheet.getRange(ranges.BrokerageProjectionStart, 1, 10, 5).clearContent();

  // Clear IRA analysis (10 rows)
  sheet.getRange(ranges.IRAAnalysisStart, 1, 10, 10).clearContent();

  // Clear IRA projection (10 rows)
  sheet.getRange(ranges.IRAProjectionStart, 1, 10, 5).clearContent();
}

/**
 * Populate brokerage account analysis
 */
function populateBrokerageAnalysis(sheet) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const holdingsSheet = ss.getSheetByName('Portfolio Holdings');

  if (!holdingsSheet) {
    throw new Error('Portfolio Holdings sheet not found. Please sync portfolio first.');
  }

  // Get all holdings data
  const holdings = getHoldingsData(holdingsSheet);

  // Filter for brokerage accounts (not IRA/retirement)
  const brokerageHoldings = holdings.filter(h =>
    !h.account.toLowerCase().includes('ira') &&
    !h.account.toLowerCase().includes('retirement') &&
    !h.account.toLowerCase().includes('401k')
  );

  // Get target allocations
  const props = PropertiesService.getDocumentProperties();
  const ranges = JSON.parse(props.getProperty('RebalancingRanges'));
  const brokerageTargets = getTargetAllocations(sheet, ranges.BrokerageTargetStart, ranges.BrokerageTargetEnd);

  // Group holdings by ticker (and lump fixed income together)
  const grouped = groupHoldings(brokerageHoldings);

  // Calculate total portfolio value
  const totalValue = Object.values(grouped).reduce((sum, g) => sum + g.value, 0);

  // Populate analysis
  const analysisData = [];
  const projectionData = [];

  // Get expected deposit for projection
  const depositCell = findCellByValue(sheet, 'Expected Deposit:');
  const expectedDeposit = depositCell ? sheet.getRange(depositCell.row, depositCell.col + 1).getValue() : 0;
  const futureTotal = totalValue + (typeof expectedDeposit === 'number' ? expectedDeposit : 0);

  Object.keys(grouped).forEach(ticker => {
    const holding = grouped[ticker];
    const currentValue = holding.value;
    const currentPct = totalValue > 0 ? currentValue / totalValue : 0;
    const targetPct = brokerageTargets[ticker] || 0;
    const targetValue = totalValue * targetPct;
    const diffDollar = currentValue - targetValue;
    const diffPct = targetPct > 0 ? (currentPct - targetPct) / targetPct : 0;

    // Calculate shares to buy/sell
    const currentPrice = holding.price || 0;
    const sharesToBuySell = currentPrice > 0 ? -diffDollar / currentPrice : 0;
    const actionAmount = -diffDollar;

    analysisData.push([
      ticker,
      currentValue,
      currentPct,
      targetPct,
      diffDollar,
      diffPct,
      currentPrice,
      holding.quantity,
      sharesToBuySell,
      actionAmount
    ]);

    // Future projection (follows current allocation)
    const projectedValue = currentValue + (expectedDeposit * currentPct);
    const projectedPct = futureTotal > 0 ? projectedValue / futureTotal : 0;

    projectionData.push([
      ticker,
      currentValue,
      currentPct,
      projectedValue,
      projectedPct
    ]);
  });

  // Write analysis data
  if (analysisData.length > 0) {
    sheet.getRange(ranges.BrokerageAnalysisStart, 1, analysisData.length, 10).setValues(analysisData);

    // Format
    sheet.getRange(ranges.BrokerageAnalysisStart, 2, analysisData.length, 1).setNumberFormat('$#,##0.00');
    sheet.getRange(ranges.BrokerageAnalysisStart, 3, analysisData.length, 1).setNumberFormat('0.0%');
    sheet.getRange(ranges.BrokerageAnalysisStart, 4, analysisData.length, 1).setNumberFormat('0.0%');
    sheet.getRange(ranges.BrokerageAnalysisStart, 5, analysisData.length, 1).setNumberFormat('$#,##0.00');
    sheet.getRange(ranges.BrokerageAnalysisStart, 6, analysisData.length, 1).setNumberFormat('0.0%');
    sheet.getRange(ranges.BrokerageAnalysisStart, 7, analysisData.length, 1).setNumberFormat('$#,##0.00');
    sheet.getRange(ranges.BrokerageAnalysisStart, 8, analysisData.length, 1).setNumberFormat('#,##0.000');
    sheet.getRange(ranges.BrokerageAnalysisStart, 9, analysisData.length, 1).setNumberFormat('#,##0.000');
    sheet.getRange(ranges.BrokerageAnalysisStart, 10, analysisData.length, 1).setNumberFormat('$#,##0.00');

    // Conditional formatting for differences
    const diffRange = sheet.getRange(ranges.BrokerageAnalysisStart, 5, analysisData.length, 1);
    applyConditionalFormatting(diffRange);
  }

  // Write projection data
  if (projectionData.length > 0) {
    sheet.getRange(ranges.BrokerageProjectionStart, 1, projectionData.length, 5).setValues(projectionData);

    // Format
    sheet.getRange(ranges.BrokerageProjectionStart, 2, projectionData.length, 1).setNumberFormat('$#,##0.00');
    sheet.getRange(ranges.BrokerageProjectionStart, 3, projectionData.length, 1).setNumberFormat('0.0%');
    sheet.getRange(ranges.BrokerageProjectionStart, 4, projectionData.length, 1).setNumberFormat('$#,##0.00');
    sheet.getRange(ranges.BrokerageProjectionStart, 5, projectionData.length, 1).setNumberFormat('0.0%');
  }
}

/**
 * Populate IRA account analysis
 */
function populateIRAAnalysis(sheet) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const holdingsSheet = ss.getSheetByName('Portfolio Holdings');

  if (!holdingsSheet) {
    throw new Error('Portfolio Holdings sheet not found. Please sync portfolio first.');
  }

  // Get all holdings data
  const holdings = getHoldingsData(holdingsSheet);

  // Filter for IRA accounts
  const iraHoldings = holdings.filter(h =>
    h.account.toLowerCase().includes('ira') ||
    h.account.toLowerCase().includes('retirement') ||
    h.account.toLowerCase().includes('401k')
  );

  // Get target allocations
  const props = PropertiesService.getDocumentProperties();
  const ranges = JSON.parse(props.getProperty('RebalancingRanges'));
  const iraTargets = getTargetAllocations(sheet, ranges.IRATargetStart, ranges.IRATargetEnd);

  // Group holdings
  const grouped = groupHoldings(iraHoldings);

  // Calculate total portfolio value
  const totalValue = Object.values(grouped).reduce((sum, g) => sum + g.value, 0);

  // Populate analysis (same logic as brokerage)
  const analysisData = [];
  const projectionData = [];

  // Get expected deposit for projection
  const depositCell = findCellByValue(sheet, 'Future Projection - IRA');
  const expectedDeposit = depositCell ? sheet.getRange(depositCell.row + 1, 2).getValue() : 0;
  const futureTotal = totalValue + (typeof expectedDeposit === 'number' ? expectedDeposit : 0);

  Object.keys(grouped).forEach(ticker => {
    const holding = grouped[ticker];
    const currentValue = holding.value;
    const currentPct = totalValue > 0 ? currentValue / totalValue : 0;
    const targetPct = iraTargets[ticker] || 0;
    const targetValue = totalValue * targetPct;
    const diffDollar = currentValue - targetValue;
    const diffPct = targetPct > 0 ? (currentPct - targetPct) / targetPct : 0;

    const currentPrice = holding.price || 0;
    const sharesToBuySell = currentPrice > 0 ? -diffDollar / currentPrice : 0;
    const actionAmount = -diffDollar;

    analysisData.push([
      ticker,
      currentValue,
      currentPct,
      targetPct,
      diffDollar,
      diffPct,
      currentPrice,
      holding.quantity,
      sharesToBuySell,
      actionAmount
    ]);

    // Future projection
    const projectedValue = currentValue + (expectedDeposit * currentPct);
    const projectedPct = futureTotal > 0 ? projectedValue / futureTotal : 0;

    projectionData.push([
      ticker,
      currentValue,
      currentPct,
      projectedValue,
      projectedPct
    ]);
  });

  // Write and format data (same as brokerage)
  if (analysisData.length > 0) {
    sheet.getRange(ranges.IRAAnalysisStart, 1, analysisData.length, 10).setValues(analysisData);

    sheet.getRange(ranges.IRAAnalysisStart, 2, analysisData.length, 1).setNumberFormat('$#,##0.00');
    sheet.getRange(ranges.IRAAnalysisStart, 3, analysisData.length, 1).setNumberFormat('0.0%');
    sheet.getRange(ranges.IRAAnalysisStart, 4, analysisData.length, 1).setNumberFormat('0.0%');
    sheet.getRange(ranges.IRAAnalysisStart, 5, analysisData.length, 1).setNumberFormat('$#,##0.00');
    sheet.getRange(ranges.IRAAnalysisStart, 6, analysisData.length, 1).setNumberFormat('0.0%');
    sheet.getRange(ranges.IRAAnalysisStart, 7, analysisData.length, 1).setNumberFormat('$#,##0.00');
    sheet.getRange(ranges.IRAAnalysisStart, 8, analysisData.length, 1).setNumberFormat('#,##0.000');
    sheet.getRange(ranges.IRAAnalysisStart, 9, analysisData.length, 1).setNumberFormat('#,##0.000');
    sheet.getRange(ranges.IRAAnalysisStart, 10, analysisData.length, 1).setNumberFormat('$#,##0.00');

    const diffRange = sheet.getRange(ranges.IRAAnalysisStart, 5, analysisData.length, 1);
    applyConditionalFormatting(diffRange);
  }

  if (projectionData.length > 0) {
    sheet.getRange(ranges.IRAProjectionStart, 1, projectionData.length, 5).setValues(projectionData);

    sheet.getRange(ranges.IRAProjectionStart, 2, projectionData.length, 1).setNumberFormat('$#,##0.00');
    sheet.getRange(ranges.IRAProjectionStart, 3, projectionData.length, 1).setNumberFormat('0.0%');
    sheet.getRange(ranges.IRAProjectionStart, 4, projectionData.length, 1).setNumberFormat('$#,##0.00');
    sheet.getRange(ranges.IRAProjectionStart, 5, projectionData.length, 1).setNumberFormat('0.0%');
  }
}

/**
 * Get holdings data from Portfolio Holdings sheet
 */
function getHoldingsData(sheet) {
  const data = sheet.getDataRange().getValues();
  const headers = data[0];

  // Find column indices
  const tickerCol = headers.indexOf('Ticker');
  const nameCol = headers.indexOf('Asset Name');
  const quantityCol = headers.indexOf('Quantity');
  const priceCol = headers.indexOf('Price');
  const valueCol = headers.indexOf('Total Value');
  const accountCol = headers.indexOf('Account');
  const typeCol = headers.indexOf('Type');

  const holdings = [];

  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (!row[tickerCol]) continue; // Skip empty rows

    holdings.push({
      ticker: row[tickerCol],
      name: row[nameCol],
      quantity: row[quantityCol] || 0,
      price: row[priceCol] || 0,
      value: row[valueCol] || 0,
      account: row[accountCol] || '',
      type: row[typeCol] || ''
    });
  }

  return holdings;
}

/**
 * Get target allocations from config section
 */
function getTargetAllocations(sheet, startRow, endRow) {
  const data = sheet.getRange(startRow, 1, endRow - startRow + 1, 2).getValues();
  const targets = {};

  data.forEach(row => {
    const ticker = row[0];
    const targetStr = row[1];

    if (!ticker || !targetStr) return;

    // Parse percentage
    let targetPct = 0;
    if (typeof targetStr === 'string') {
      targetPct = parseFloat(targetStr.replace('%', '')) / 100;
    } else if (typeof targetStr === 'number') {
      targetPct = targetStr;
    }

    targets[ticker] = targetPct;
  });

  return targets;
}

/**
 * Group holdings by ticker, lumping fixed income together
 */
function groupHoldings(holdings) {
  const grouped = {};

  const fixedIncomeTypes = ['bond', 'fixed income', 'treasury'];
  const fixedIncomeTickers = ['BND', 'VGIT', 'VGSH', 'VGLT', 'AGG', 'TLT'];

  holdings.forEach(h => {
    let key = h.ticker;

    // Check if this is fixed income
    const isFixedIncome =
      fixedIncomeTypes.some(type => h.type.toLowerCase().includes(type)) ||
      fixedIncomeTickers.includes(h.ticker);

    if (isFixedIncome) {
      key = 'Fixed Income (All Bonds)';
    }

    if (!grouped[key]) {
      grouped[key] = {
        ticker: key,
        value: 0,
        quantity: 0,
        price: h.price
      };
    }

    grouped[key].value += h.value;
    grouped[key].quantity += h.quantity;
  });

  return grouped;
}

/**
 * Apply conditional formatting for positive/negative differences
 */
function applyConditionalFormatting(range) {
  // Green for negative (under target, need to buy)
  const negativeRule = SpreadsheetApp.newConditionalFormatRule()
    .whenNumberLessThan(0)
    .setBackground('#d9ead3')
    .setRanges([range])
    .build();

  // Red for positive (over target, need to sell)
  const positiveRule = SpreadsheetApp.newConditionalFormatRule()
    .whenNumberGreaterThan(0)
    .setBackground('#f4cccc')
    .setRanges([range])
    .build();

  const sheet = range.getSheet();
  const rules = sheet.getConditionalFormatRules();
  rules.push(negativeRule);
  rules.push(positiveRule);
  sheet.setConditionalFormatRules(rules);
}

/**
 * Find a cell by its value
 */
function findCellByValue(sheet, searchText) {
  const data = sheet.getDataRange().getValues();

  for (let i = 0; i < data.length; i++) {
    for (let j = 0; j < data[i].length; j++) {
      if (data[i][j] === searchText) {
        return { row: i + 1, col: j + 1 };
      }
    }
  }

  return null;
}
