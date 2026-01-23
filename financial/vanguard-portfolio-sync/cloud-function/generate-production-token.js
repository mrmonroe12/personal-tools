const { Configuration, PlaidApi, PlaidEnvironments } = require('plaid');
const http = require('http');
const url = require('url');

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

async function createLinkToken() {
  try {
    const response = await client.linkTokenCreate({
      user: {
        client_user_id: 'user-' + Date.now(),
      },
      client_name: 'Vanguard Portfolio Sync',
      products: ['investments'],
      country_codes: ['US'],
      language: 'en',
    });

    return response.data.link_token;
  } catch (error) {
    console.error('Error creating link token:', error.response?.data || error.message);
    throw error;
  }
}

async function exchangePublicToken(publicToken) {
  try {
    const response = await client.itemPublicTokenExchange({
      public_token: publicToken,
    });

    return response.data.access_token;
  } catch (error) {
    console.error('Error exchanging token:', error.response?.data || error.message);
    throw error;
  }
}

async function startServer() {
  const linkToken = await createLinkToken();

  const server = http.createServer(async (req, res) => {
    const queryObject = url.parse(req.url, true).query;

    if (req.url === '/') {
      // Serve the Plaid Link page
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Link Vanguard Account</title>
          <script src="https://cdn.plaid.com/link/v2/stable/link-initialize.js"></script>
        </head>
        <body>
          <h1>Connect Your Vanguard Account</h1>
          <button id="link-button">Connect Vanguard</button>

          <script>
            const linkHandler = Plaid.create({
              token: '${linkToken}',
              onSuccess: (public_token, metadata) => {
                fetch('/exchange?public_token=' + public_token)
                  .then(response => response.json())
                  .then(data => {
                    document.body.innerHTML = '<h1>Success!</h1><p>Access Token:</p><pre>' + data.access_token + '</pre><p>Copy this token and update your GCP secret!</p>';
                  });
              },
              onExit: (err, metadata) => {
                if (err) {
                  console.error('Error:', err);
                }
              },
            });

            document.getElementById('link-button').onclick = function() {
              linkHandler.open();
            };
          </script>
        </body>
        </html>
      `);
    } else if (req.url.startsWith('/exchange')) {
      const publicToken = queryObject.public_token;
      const accessToken = await exchangePublicToken(publicToken);

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ access_token: accessToken }));

      console.log('\n✅ Production Access Token Generated:');
      console.log(accessToken);
      console.log('\nUpdate your secret with:');
      console.log(`echo -n "${accessToken}" | gcloud secrets versions add plaid-access-token --data-file=-`);
    }
  });

  server.listen(3000, () => {
    console.log('\n🚀 Server running at http://localhost:3000');
    console.log('Open this URL in your browser to connect your Vanguard account');
    console.log('\nMake sure you have your Vanguard login credentials ready!\n');
  });
}

startServer().catch(console.error);
