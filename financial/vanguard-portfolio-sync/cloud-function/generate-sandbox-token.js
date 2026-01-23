const { Configuration, PlaidApi, PlaidEnvironments } = require('plaid');

  const configuration = new Configuration({
    basePath: PlaidEnvironments.sandbox,
    baseOptions: {
      headers: {
        'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
        'PLAID-SECRET': process.env.PLAID_SECRET,
      },
    },
  });

  const client = new PlaidApi(configuration);

  async function createSandboxToken() {
    try {
      // Use "First Platypus Bank" - a reliable sandbox institution with investments
      const createResponse = await client.sandboxPublicTokenCreate({
        institution_id: 'ins_109508',  // First Platypus Bank (supports investments)
        initial_products: ['investments'],
      });

      const publicToken = createResponse.data.public_token;
      console.log('Public Token:', publicToken);

      // Exchange for access token
      const exchangeResponse = await client.itemPublicTokenExchange({
        public_token: publicToken,
      });

      const accessToken = exchangeResponse.data.access_token;
      console.log('\n✅ Access Token Generated:');
      console.log(accessToken);
      console.log('\nUse this token to update your secret!');

    } catch (error) {
      console.error('Error:', error.response?.data || error.message);
    }
  }

  createSandboxToken();
