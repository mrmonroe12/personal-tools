# Quick Start Guide

Get your Vanguard portfolio syncing to Google Sheets in under 30 minutes.

## Prerequisites Checklist

Before starting, make sure you have:

- [ ] Google account
- [ ] Google Cloud account (can create during setup)
- [ ] Plaid account - Sign up at https://dashboard.plaid.com (free)
- [ ] Vanguard account
- [ ] `gcloud` CLI installed - https://cloud.google.com/sdk/docs/install
- [ ] Node.js 20+ installed - https://nodejs.org

## Step 1: Get Plaid Credentials (5 minutes)

1. Go to https://dashboard.plaid.com and sign up
2. Navigate to **Team Settings** → **Keys**
3. Copy your **Client ID** and **Sandbox Secret**
4. Save these - you'll need them in Step 3

### Link Your Vanguard Account

For sandbox testing, use:
- Institution: Vanguard
- Username: `user_good`
- Password: `pass_good`

For production, you'll need to:
1. Create a Plaid Link integration (see Plaid docs)
2. Exchange public token for access token
3. Use that access token in production

**For now, just note your client_id and secret - we'll handle the access token in sandbox mode.**

## Step 2: Set Up Google Cloud (10 minutes)

### 2.1 Run GCP Setup Script

```bash
cd ~/vanguard-portfolio-sync/scripts
./setup-gcp.sh
```

This script will:
- Create (or use existing) GCP project
- Enable required APIs
- Link billing account

Follow the prompts and answer the questions.

### 2.2 Store Secrets

```bash
./setup-secrets.sh
```

You'll be prompted for:
- Plaid Client ID
- Plaid Secret
- Plaid Access Token (use sandbox token for testing)

The script will:
- Generate a secure auth token
- Store everything in Secret Manager
- Display your auth token (SAVE THIS!)

**⚠️ IMPORTANT: Save the auth token shown - you'll need it for Apps Script!**

## Step 3: Deploy Cloud Function (5 minutes)

```bash
cd ~/vanguard-portfolio-sync/cloud-function
./deploy.sh
```

Wait for deployment to complete (2-5 minutes).

At the end, you'll see your Cloud Function URL:
```
URL: https://us-central1-PROJECT-ID.cloudfunctions.net/portfolio-sync
```

**Save this URL - you need it for Apps Script!**

### Test the Function

```bash
# Replace with your actual values
FUNCTION_URL="https://us-central1-YOUR-PROJECT.cloudfunctions.net/portfolio-sync"
AUTH_TOKEN="your_auth_token_from_step_2"

curl -X POST $FUNCTION_URL \
  -H "Content-Type: application/json" \
  -H "X-Auth-Token: $AUTH_TOKEN" \
  -d '{"action": "get_holdings"}'
```

You should see JSON with your portfolio data.

## Step 4: Set Up Google Sheets (10 minutes)

### 4.1 Create Sheet

1. Go to https://sheets.google.com
2. Click **+ Blank** to create new spreadsheet
3. Name it "My Vanguard Portfolio"

### 4.2 Add Apps Script

1. Click **Extensions** → **Apps Script**
2. Delete default code in `Code.gs`

### 4.3 Add Script Files

Click the **+** icon next to Files to add each file:

1. **Code.gs**
   - Copy from `~/vanguard-portfolio-sync/apps-script/Code.gs`
   - Paste into Apps Script editor

2. **Menu.gs**
   - Click + to add new file
   - Name it `Menu`
   - Copy from `apps-script/Menu.gs`

3. **CloudFunctionClient.gs**
   - Add new file `CloudFunctionClient`
   - Copy from `apps-script/CloudFunctionClient.gs`

4. **SheetWriter.gs**
   - Add new file `SheetWriter`
   - Copy from `apps-script/SheetWriter.gs`

5. **Config.gs**
   - Add new file `Config`
   - Copy from `apps-script/Config.gs`

6. **Triggers.gs**
   - Add new file `Triggers`
   - Copy from `apps-script/Triggers.gs`

### 4.4 Update Manifest

1. Click the ⚙️ gear icon (Project Settings)
2. Check "Show appsscript.json manifest file"
3. Click `appsscript.json` in file list
4. Replace content with `apps-script/appsscript.json`

### 4.5 Configure

1. Open `Config.gs` in Apps Script editor
2. Find the `setupScriptProperties()` function
3. Update these lines with YOUR values:
   ```javascript
   const CLOUD_FUNCTION_URL = 'https://us-central1-YOUR-PROJECT.cloudfunctions.net/portfolio-sync';
   const AUTH_TOKEN = 'your_auth_token_here';
   ```
4. Save (Ctrl+S / Cmd+S)
5. Select `setupScriptProperties` from dropdown
6. Click **Run**
7. Authorize when prompted (click "Review Permissions", choose your account, click "Advanced", "Go to... (unsafe)", "Allow")

You should see "Configuration Complete" alert.

## Step 5: First Sync! (2 minutes)

1. Close and reopen your Google Sheet
2. You should see "Portfolio Sync" menu
3. Click **Portfolio Sync** → **Test Connection**
   - Should show "Configuration is valid!"
4. Click **Portfolio Sync** → **📊 Refresh Portfolio**
5. Wait 10-30 seconds...
6. 🎉 You should see:
   - "Portfolio Holdings" sheet with your data
   - "Metadata" sheet with sync info

## Step 6: Enable Auto-Sync (1 minute)

1. Click **Portfolio Sync** → **⏰ Enable Daily Auto-Sync**
2. Confirm the prompt
3. Your portfolio will now update automatically at 2 AM every day!

## Verification Checklist

✅ Cloud Function deployed successfully
✅ Test curl returns portfolio data
✅ Apps Script configured with URL and token
✅ "Portfolio Holdings" sheet populated
✅ Data formatted correctly (currency, colors)
✅ "Metadata" sheet shows sync time
✅ Daily trigger enabled (optional)

## Troubleshooting

### "Configuration missing" Error

Run `setupScriptProperties()` again in Apps Script.

### "Unauthorized" Error

Double-check:
- Auth token matches in Secret Manager and Apps Script
- Cloud Function URL is correct in Config.gs

Test Cloud Function directly with curl (see Step 3).

### No Data Appears

1. Check Cloud Function logs:
   ```bash
   gcloud functions logs read portfolio-sync --region=us-central1 --limit=20
   ```
2. Check Apps Script logs:
   - Apps Script Editor → Executions (clock icon)
3. Verify Plaid credentials are correct

### "ITEM_LOGIN_REQUIRED" Error

Your Plaid access token expired or Vanguard connection needs refresh:
1. Click **Portfolio Sync** → **🔄 Force Refresh (Plaid)**
2. Wait 2-5 minutes
3. Try refresh again

## Next Steps

### For Production Use

1. Switch to Plaid Production environment:
   - Update `plaid-client.js`: Change `PlaidEnvironments.sandbox` to `PlaidEnvironments.production`
   - Get production credentials from Plaid
   - Link your real Vanguard account
   - Update secrets in Secret Manager
   - Redeploy Cloud Function

2. Verify data accuracy against Vanguard website

### Customization Ideas

- Add charts and visualizations
- Track historical data
- Set up email notifications
- Add performance calculations
- Create a dashboard sheet

## Getting Help

See detailed documentation:
- [SETUP.md](docs/SETUP.md) - Complete setup guide
- [DEPLOYMENT.md](docs/DEPLOYMENT.md) - Deployment reference
- [README.md](README.md) - Full project documentation

## Summary of What You Built

```
Your Google Sheet
       ↓ (Button click or daily trigger)
Apps Script sends HTTPS request
       ↓ (With auth token)
Cloud Function validates & calls Plaid
       ↓ (With your Vanguard credentials)
Plaid fetches your portfolio
       ↓ (Investment data)
Cloud Function transforms data
       ↓ (JSON response)
Apps Script writes to sheet
       ↓ (Formatted data)
Beautiful portfolio spreadsheet! 📊
```

**Congratulations! Your portfolio is now syncing automatically!** 🎉
