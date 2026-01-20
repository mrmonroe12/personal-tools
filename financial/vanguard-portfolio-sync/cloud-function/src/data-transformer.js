/**
 * Transform Plaid investment holdings response to Google Sheets format
 */

/**
 * Transform Plaid response to Sheet-friendly format
 *
 * @param {Object} plaidResponse - Response from Plaid /investments/holdings/get
 * @param {Array} plaidResponse.accounts - Array of account objects
 * @param {Array} plaidResponse.holdings - Array of holding objects
 * @param {Array} plaidResponse.securities - Array of security objects
 * @returns {Array} Array of holdings formatted for Google Sheets
 */
function transformToSheetFormat(plaidResponse) {
  const { holdings, securities, accounts } = plaidResponse;

  // Create lookup maps for efficient access
  const securitiesMap = new Map(
    securities.map(sec => [sec.security_id, sec])
  );

  const accountsMap = new Map(
    accounts.map(acc => [acc.account_id, acc])
  );

  // Transform each holding
  const transformedHoldings = holdings.map(holding => {
    const security = securitiesMap.get(holding.security_id);
    const account = accountsMap.get(holding.account_id);

    return {
      assetName: security?.name || 'Unknown Security',
      ticker: security?.ticker_symbol || 'N/A',
      quantity: holding.quantity || 0,
      price: holding.institution_price || security?.close_price || 0,
      totalValue: holding.institution_value || 0,
      costBasis: holding.cost_basis || 0,
      accountName: account?.name || 'Unknown Account',
      assetType: formatAssetType(security?.type),
      lastUpdated: new Date().toISOString(),
    };
  });

  // Sort by total value descending
  transformedHoldings.sort((a, b) => b.totalValue - a.totalValue);

  console.log(`Transformed ${transformedHoldings.length} holdings for Google Sheets`);
  return transformedHoldings;
}

/**
 * Format asset type to be more readable
 *
 * @param {string} type - Plaid security type
 * @returns {string} Formatted asset type
 */
function formatAssetType(type) {
  if (!type) return 'Unknown';

  const typeMap = {
    'etf': 'ETF',
    'stock': 'Stock',
    'equity': 'Stock',
    'bond': 'Bond',
    'mutual fund': 'Mutual Fund',
    'derivative': 'Derivative',
    'cash': 'Cash',
    'cryptocurrency': 'Cryptocurrency',
    'other': 'Other',
  };

  return typeMap[type.toLowerCase()] || type;
}

module.exports = {
  transformToSheetFormat,
};
