# Setup Guide - Vanguard Portfolio Sync

This guide will walk you through setting up the complete system to sync your Vanguard portfolio to Google Sheets.

## Prerequisites

- Google account
- Google Cloud Platform account
- Plaid account with API keys
- Vanguard account
- `gcloud` CLI installed ([Install guide](https://cloud.google.com/sdk/docs/install))
- Node.js 20+ installed (for local testing)

---

## Part 1: Plaid Setup

### 1.1 Create Plaid Account

1. Go to https://dashboard.plaid.com/signup
2. Sign up for a free account
3. Complete email verification

### 1.2 Get API Credentials

1. Log in to Plaid Dashboard
2. Navigate to **Team Settings** → **Keys**
3. Copy your **client_id** and **sandbox secret**
4. For production, you'll need to request Production access

### 1.3 Link Vanguard Account

You'll need to create a Plaid Link flow to connect your Vanguard account. For now, note that you'll need:

- Plaid Link token (obtained via API)
- Public token exchange to get access token

**For testing**, you can use Plaid Sandbox credentials:
- Institution: Vanguard (search in Plaid Link)
- Username: `user_good`
- Password: `pass_good`

Save your **access_token** - you'll need it later.

---

## Part 2: Google Cloud Setup

### 2.1 Create GCP Project

```bash
# Create a new project
gcloud projects create vanguard-portfolio-sync --name="Vanguard Portfolio Sync"

# Set as active project
gcloud config set project vanguard-portfolio-sync

# Link billing account (required for Cloud Functions)
# List billing accounts
gcloud billing accounts list

# Link billing to project
gcloud billing projects link vanguard-portfolio-sync \
  --billing-account=YOUR_BILLING_ACCOUNT_ID
```

### 2.2 Enable Required APIs

```bash
gcloud services enable cloudfunctions.googleapis.com
gcloud services enable secretmanager.googleapis.com
gcloud services enable cloudbuild.googleapis.com
```

### 2.3 Store Secrets in Secret Manager

Generate a secure auth token:

```bash
# Generate random auth token
AUTH_TOKEN=$(openssl rand -hex 32)
echo "Save this token: $AUTH_TOKEN"
```

Create secrets:

```bash
# Store Plaid client ID
echo -n "YOUR_PLAID_CLIENT_ID" | gcloud secrets create plaid-client-id --data-file=-

# Store Plaid secret
echo -n "YOUR_PLAID_SECRET" | gcloud secrets create plaid-secret --data-file=-

# Store Plaid access token (from step 1.3)
echo -n "access-sandbox-xxxxx" | gcloud secrets create plaid-access-token --data-file=-

# Store API auth token
echo -n "$AUTH_TOKEN" | gcloud secrets create api-auth-token --data-file=-
```

Verify secrets were created:

```bash
gcloud secrets list
```

### 2.4 Grant Permissions

Get your Cloud Functions service account:

```bash
PROJECT_ID=$(gcloud config get-value project)
SERVICE_ACCOUNT="${PROJECT_ID}@appspot.gserviceaccount.com"
echo "Service Account: $SERVICE_ACCOUNT"
```

Grant secret access:

```bash
for SECRET in plaid-client-id plaid-secret plaid-access-token api-auth-token; do
  gcloud secrets add-iam-policy-binding $SECRET \
    --member="serviceAccount:$SERVICE_ACCOUNT" \
    --role="roles/secretmanager.secretAccessor"
done
```

---

## Part 3: Deploy Cloud Function

### 3.1 Navigate to Project

```bash
cd ~/vanguard-portfolio-sync/cloud-function
```

### 3.2 Install Dependencies (for local testing)

```bash
npm install
```

### 3.3 Test Locally (Optional)

Create a test `.env` file:

```bash
cp .env.example .env
# Edit .env with your actual values
```

Start local server:

```bash
npm start
```

Test in another terminal:

```bash
curl -X POST http://localhost:8080 \
  -H "Content-Type: application/json" \
  -H "X-Auth-Token: YOUR_AUTH_TOKEN" \
  -d '{"action": "get_holdings"}'
```

### 3.4 Deploy to GCP

Set your project ID in the deploy script:

```bash
export GCP_PROJECT_ID="vanguard-portfolio-sync"
```

Deploy:

```bash
./deploy.sh
```

The script will output your Cloud Function URL. **Save this URL** - you'll need it for Apps Script.

Example URL:
```
https://us-central1-vanguard-portfolio-sync.cloudfunctions.net/portfolio-sync
```

### 3.5 Test Deployed Function

```bash
FUNCTION_URL="YOUR_FUNCTION_URL"
AUTH_TOKEN="YOUR_AUTH_TOKEN"

curl -X POST $FUNCTION_URL \
  -H "Content-Type: application/json" \
  -H "X-Auth-Token: $AUTH_TOKEN" \
  -d '{"action": "get_holdings"}'
```

You should receive a JSON response with your portfolio holdings.

---

## Part 4: Google Sheets Setup

### 4.1 Create Google Sheet

1. Go to https://sheets.google.com
2. Click **Blank** to create a new spreadsheet
3. Name it "My Vanguard Portfolio" (or any name you prefer)

### 4.2 Open Apps Script Editor

1. In your Google Sheet, click **Extensions** → **Apps Script**
2. Delete the default `Code.gs` content

### 4.3 Add Script Files

Create each file by clicking the **+** icon next to "Files":

1. **Code.gs** - Copy content from `apps-script/Code.gs`
2. **Menu.gs** - Copy content from `apps-script/Menu.gs`
3. **CloudFunctionClient.gs** - Copy content from `apps-script/CloudFunctionClient.gs`
4. **SheetWriter.gs** - Copy content from `apps-script/SheetWriter.gs`
5. **Config.gs** - Copy content from `apps-script/Config.gs`
6. **Triggers.gs** - Copy content from `apps-script/Triggers.gs`

### 4.4 Update Manifest

1. Click the **⚙️ (gear icon)** next to Project Settings
2. Check "Show appsscript.json manifest file"
3. Click **appsscript.json** in the file list
4. Replace content with content from `apps-script/appsscript.json`

### 4.5 Configure Script Properties

1. Open **Config.gs**
2. Update the values in `setupScriptProperties()`:
   ```javascript
   const CLOUD_FUNCTION_URL = 'https://YOUR_ACTUAL_URL.cloudfunctions.net/portfolio-sync';
   const AUTH_TOKEN = 'YOUR_ACTUAL_AUTH_TOKEN';
   ```
3. Save the file (Ctrl+S or Cmd+S)
4. Run `setupScriptProperties` function:
   - Select `setupScriptProperties` from dropdown
   - Click **Run**
   - Authorize the script when prompted

### 4.6 Test the Setup

1. Return to your Google Sheet
2. Reload the page (you should see "Portfolio Sync" menu)
3. Click **Portfolio Sync** → **Test Connection**
4. You should see "Configuration is valid! Ready to sync."

---

## Part 5: First Sync

### 5.1 Manual Sync

1. Click **Portfolio Sync** → **📊 Refresh Portfolio**
2. Wait for the sync to complete (10-30 seconds)
3. You should see two new sheets:
   - **Portfolio Holdings** - Your investment data
   - **Metadata** - Sync information

### 5.2 Enable Daily Auto-Sync

1. Click **Portfolio Sync** → **⏰ Enable Daily Auto-Sync**
2. Confirm the prompt
3. Your portfolio will now sync automatically every day at 2:00 AM

---

## Part 6: Verify Everything Works

### Checklist

- ✅ Cloud Function deployed successfully
- ✅ Secrets stored in Secret Manager
- ✅ Apps Script configured with correct URL and token
- ✅ Manual sync populates "Portfolio Holdings" sheet
- ✅ Data is formatted correctly (currency, colors, frozen header)
- ✅ "Metadata" sheet shows last sync time and total value
- ✅ Daily trigger is enabled (optional)

---

## Troubleshooting

### "Configuration missing" error

- Make sure you ran `setupScriptProperties()` in Config.gs
- Verify the function completed without errors

### "Unauthorized" error

- Check that AUTH_TOKEN matches in both:
  - Secret Manager (gcloud secrets)
  - Apps Script (Script Properties)
- Regenerate token if needed and update both locations

### "Failed to fetch portfolio data"

- Verify Cloud Function URL is correct
- Test Cloud Function directly with curl
- Check Cloud Function logs: `gcloud functions logs read portfolio-sync --region=us-central1`

### No data returned

- Check Plaid access token is valid
- Re-link Vanguard account in Plaid
- Use "Force Refresh (Plaid)" from menu
- Check for Plaid errors in Cloud Function logs

### Trigger not firing

- Run `listTriggers()` in Triggers.gs to verify trigger exists
- Check Apps Script Executions log (clock icon in Apps Script editor)
- Recreate trigger: run `createTriggers()` again

---

## Next Steps

- Set up email notifications for failures (add to Code.gs)
- Create dashboard sheet with charts
- Add historical data tracking
- Set up mobile notifications

---

## Support

For issues:
1. Check Cloud Function logs
2. Check Apps Script execution logs
3. Review Plaid Dashboard for API errors
4. Verify all secrets and configuration values

Common resources:
- [Plaid Investments API Docs](https://plaid.com/docs/api/products/investments/)
- [Google Cloud Functions Docs](https://cloud.google.com/functions/docs)
- [Apps Script Reference](https://developers.google.com/apps-script/reference)
