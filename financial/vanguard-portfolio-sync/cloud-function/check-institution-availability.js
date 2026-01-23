const { Configuration, PlaidApi, PlaidEnvironments } = require('plaid');

const configuration = new Configuration({
  basePath: PlaidEnvironments.production,
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
      'PLAID-SECRET': process.env.PLAID_SECRET,
    },
  },
});

const client = new PlaidApi(configuration);

async function checkVanguard() {
  try {
    console.log('Checking Vanguard availability in production...\n');

    // Search for Vanguard
    const response = await client.institutionsSearch({
      query: 'vanguard',
      products: ['investments'],
      country_codes: ['US'],
    });

    if (response.data.institutions.length === 0) {
      console.log('❌ No Vanguard institution found in production');
      console.log('This might mean:');
      console.log('  - Vanguard requires full production access');
      console.log('  - Vanguard is not available with your current Plaid plan');
      console.log('  - Vanguard uses OAuth (though typically it doesn\'t)');
    } else {
      console.log('✅ Found Vanguard institutions:\n');
      response.data.institutions.forEach(inst => {
        console.log(`Name: ${inst.name}`);
        console.log(`ID: ${inst.institution_id}`);
        console.log(`Products: ${inst.products.join(', ')}`);
        console.log(`OAuth: ${inst.oauth || 'false'}`);
        console.log(`Status: ${inst.status ? JSON.stringify(inst.status) : 'Available'}`);
        console.log('---');
      });
    }

    // Also search for other investment brokerages
    console.log('\n\nSearching for other available investment institutions...\n');
    const othersResponse = await client.institutionsSearch({
      query: 'brokerage',
      products: ['investments'],
      country_codes: ['US'],
    });

    if (othersResponse.data.institutions.length > 0) {
      console.log('Available institutions with investments:');
      othersResponse.data.institutions.slice(0, 10).forEach(inst => {
        console.log(`  - ${inst.name} (ID: ${inst.institution_id}, OAuth: ${inst.oauth || 'false'})`);
      });
    }

  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

checkVanguard();
