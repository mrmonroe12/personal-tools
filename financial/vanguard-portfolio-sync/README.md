# Vanguard Portfolio Sync to Google Sheets

Automatically sync your Vanguard investment portfolio to Google Sheets using Plaid API, Google Cloud Functions, and Apps Script.

## Features

- **Automated Daily Sync**: Portfolio updates automatically at 2 AM every day
- **Manual Refresh**: Click a button to sync on-demand
- **Comprehensive Data**: Track asset names, tickers, quantities, prices, total values, and cost basis
- **Beautiful Formatting**: Professional spreadsheet with colors, currency formatting, and frozen headers
- **Secure**: Credentials stored in Google Cloud Secret Manager
- **Cost-Effective**: Runs entirely within free tiers (~$0/month)

## Architecture

```
┌─────────────────┐
│  Google Sheets  │  ← User Interface
│  + Apps Script  │
└────────┬────────┘
         │ HTTPS POST
         ↓
┌─────────────────┐
│ Cloud Function  │  ← Secure Backend
│    (Node.js)    │
└────────┬────────┘
         │ API Call
         ↓
┌─────────────────┐
│   Plaid API     │  ← Investment Data
│   (Vanguard)    │
└─────────────────┘
```

## Quick Start

### Prerequisites

- Google account
- Google Cloud Platform account
- Plaid account (free tier available)
- Vanguard account
- `gcloud` CLI installed
- Node.js 20+

### Setup Steps

1. **Clone or Download This Project**
   ```bash
   cd ~/vanguard-portfolio-sync
   ```

2. **Set Up Plaid**
   - Sign up at https://dashboard.plaid.com
   - Get your API credentials
   - Link your Vanguard account
   - Save your access token

3. **Deploy Cloud Function**
   ```bash
   cd cloud-function
   # Store secrets in GCP Secret Manager (see docs/SETUP.md)
   ./deploy.sh
   ```

4. **Configure Google Sheets**
   - Create a new Google Sheet
   - Open Extensions → Apps Script
   - Copy all `.gs` files from `apps-script/` folder
   - Update `Config.gs` with your Cloud Function URL and auth token
   - Run `setupScriptProperties()`

5. **First Sync**
   - Reload your Google Sheet
   - Click "Portfolio Sync" → "Refresh Portfolio"
   - Enable daily auto-sync from the menu

**See [docs/SETUP.md](docs/SETUP.md) for detailed instructions.**

## Project Structure

```
vanguard-portfolio-sync/
├── cloud-function/          # Google Cloud Function (Node.js)
│   ├── src/
│   │   ├── index.js        # Main entry point
│   │   ├── plaid-client.js # Plaid API wrapper
│   │   ├── data-transformer.js
│   │   └── auth-middleware.js
│   ├── package.json
│   └── deploy.sh           # Deployment script
├── apps-script/            # Google Apps Script
│   ├── Code.gs             # Main utilities
│   ├── Menu.gs             # Custom menu
│   ├── CloudFunctionClient.gs
│   ├── SheetWriter.gs
│   ├── Config.gs
│   └── Triggers.gs
├── docs/
│   ├── SETUP.md            # Detailed setup guide
│   └── DEPLOYMENT.md       # Deployment reference
└── README.md               # This file
```

## Data Synced

The system syncs the following data for each holding:

| Column | Description |
|--------|-------------|
| Asset Name | Full name (e.g., "Vanguard Total Stock Market ETF") |
| Ticker | Symbol (e.g., "VTI") |
| Quantity | Number of shares/units |
| Price | Current price per share |
| Total Value | Quantity × Price |
| Cost Basis | Original purchase price |
| Account | Account name |
| Type | ETF, Stock, Bond, Mutual Fund, etc. |
| Last Updated | Timestamp of last sync |

## Usage

### Manual Sync

1. Open your Google Sheet
2. Click **Portfolio Sync** → **📊 Refresh Portfolio**
3. Wait 10-30 seconds for data to load

### Force Plaid Refresh

If you want to fetch the absolute latest data from Vanguard:

1. Click **Portfolio Sync** → **🔄 Force Refresh (Plaid)**
2. Wait 2-5 minutes
3. Then click **📊 Refresh Portfolio**

### Enable/Disable Auto-Sync

- **Enable**: Portfolio Sync → ⏰ Enable Daily Auto-Sync
- **Disable**: Portfolio Sync → 🛑 Disable Daily Auto-Sync

Default schedule: Every day at 2:00 AM

## Security

### Credentials Storage

- **Plaid Credentials**: Stored in Google Cloud Secret Manager (encrypted)
- **Auth Token**: Stored in Secret Manager + Apps Script Properties
- **Never in Code**: No credentials are committed to version control

### Authentication Flow

1. Apps Script sends request with auth token in header
2. Cloud Function validates token against Secret Manager
3. If valid, Cloud Function fetches data from Plaid
4. Data is transformed and returned to Apps Script
5. Apps Script writes to Google Sheets

### Best Practices

- ✅ Use strong random auth tokens (`openssl rand -hex 32`)
- ✅ Rotate tokens periodically
- ✅ Review Apps Script execution logs regularly
- ✅ Enable 2FA on Google and Plaid accounts
- ✅ Monitor Cloud Function logs for suspicious activity

See [docs/SETUP.md](docs/SETUP.md) for detailed security configuration.

## Cost

Running entirely within free tiers:

| Service | Usage | Cost |
|---------|-------|------|
| Google Cloud Functions | ~30 invocations/month | $0 (2M free) |
| GCP Secret Manager | 4 secrets | $0 (6 free) |
| Cloud Build | ~1 build/deployment | $0 (120 min/day free) |
| Plaid API | 1 account (Development) | $0 (100 Items free) |
| Plaid API | 1 account (Production) | ~$0.10/month |
| Google Apps Script | Standard usage | $0 (free) |
| Google Sheets | 1 spreadsheet | $0 (free) |

**Total: ~$0.10/month** (essentially free)

## Monitoring

### View Logs

**Cloud Function logs:**
```bash
gcloud functions logs read portfolio-sync --region=us-central1 --limit=50
```

**Apps Script logs:**
1. Open Apps Script editor
2. Click **Executions** (clock icon)
3. Click any execution to view details

### Check Status

In your Google Sheet:
- **Portfolio Sync** → **📋 View Last Sync Info**
- Check "Metadata" sheet for last sync time and total value

## Troubleshooting

### "Unauthorized" Error

- Verify auth token matches in Secret Manager and Script Properties
- Regenerate token if needed

### "Failed to fetch portfolio data"

- Test Cloud Function directly with curl
- Check Cloud Function logs for errors
- Verify Plaid credentials are correct

### No Data or Stale Data

- Click "Force Refresh (Plaid)" to trigger Plaid update
- Verify Plaid access token is valid
- Re-link Vanguard account if needed

### Trigger Not Firing

- Run `listTriggers()` in Apps Script to verify
- Recreate trigger: run `createTriggers()`

See [docs/SETUP.md](docs/SETUP.md) for detailed troubleshooting.

## Development

### Local Testing

```bash
cd cloud-function
npm install
npm start

# In another terminal
curl -X POST http://localhost:8080 \
  -H "X-Auth-Token: test-token" \
  -d '{"action": "get_holdings"}'
```

### Modify Data Transformation

Edit `cloud-function/src/data-transformer.js` to customize how Plaid data is formatted for your sheet.

### Add Custom Columns

1. Update `data-transformer.js` to include new fields
2. Update `SheetWriter.gs` to add new columns
3. Redeploy Cloud Function
4. Refresh your sheet

## Limitations

- **Plaid Limitations**: Some institutions may have delayed data or limited history
- **Vanguard-Specific**: This is configured for Vanguard, but can be adapted for other brokerages
- **Read-Only**: This system only reads data, it cannot execute trades
- **Daily Updates**: Free Plaid tier may have rate limits

## Customization Ideas

- 📊 Add charts and visualizations
- 📈 Track historical data over time
- 💰 Calculate gains/losses and performance metrics
- 📧 Email reports on large portfolio changes
- 🔔 Slack/Discord notifications
- 📱 Mobile app integration
- 🎯 Rebalancing recommendations
- 📄 Tax reporting (capital gains tracking)

## Contributing

This is a personal project template. Feel free to:
- Fork and customize for your needs
- Report issues if you find bugs
- Submit pull requests with improvements
- Share your customizations

## License

MIT License - Feel free to use and modify as needed.

## Disclaimer

This project is provided as-is for educational and personal use.

- **Not Financial Advice**: This tool is for tracking purposes only
- **Security**: You are responsible for securing your credentials
- **Data Accuracy**: Always verify important financial data with official sources
- **Terms of Service**: Ensure your usage complies with Plaid, Google Cloud, and Vanguard terms of service

## Resources

- [Plaid Investments API Documentation](https://plaid.com/docs/api/products/investments/)
- [Google Cloud Functions Documentation](https://cloud.google.com/functions/docs)
- [Google Apps Script Reference](https://developers.google.com/apps-script/reference)
- [Plaid Dashboard](https://dashboard.plaid.com)
- [Google Cloud Console](https://console.cloud.google.com)

## Support

For detailed setup and troubleshooting, see:
- [docs/SETUP.md](docs/SETUP.md) - Complete setup guide
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) - Deployment reference

---

**Built with ❤️ to help track investments easily**
