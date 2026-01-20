# Deployment Guide

Quick reference for deploying and updating the Vanguard Portfolio Sync system.

## Prerequisites

- `gcloud` CLI configured with your project
- Node.js 20+ installed
- Project already set up (see SETUP.md)

---

## Deploy Cloud Function

### Quick Deploy

```bash
cd ~/vanguard-portfolio-sync/cloud-function
./deploy.sh
```

### Manual Deploy

```bash
cd ~/vanguard-portfolio-sync/cloud-function

gcloud functions deploy portfolio-sync \
  --gen2 \
  --runtime=nodejs20 \
  --region=us-central1 \
  --source=. \
  --entry-point=handleRequest \
  --trigger-http \
  --allow-unauthenticated \
  --set-secrets='PLAID_CLIENT_ID=plaid-client-id:latest,PLAID_SECRET=plaid-secret:latest,PLAID_ACCESS_TOKEN=plaid-access-token:latest,API_AUTH_TOKEN=api-auth-token:latest' \
  --timeout=60s \
  --memory=256MB
```

### Get Function URL

```bash
gcloud functions describe portfolio-sync \
  --gen2 \
  --region=us-central1 \
  --format="value(serviceConfig.uri)"
```

---

## Update Apps Script

### Via Web Editor

1. Open your Google Sheet
2. Go to **Extensions** → **Apps Script**
3. Edit the files you need to update
4. Click **Save**
5. Reload your Google Sheet to see changes

### Using clasp (CLI)

If you have `clasp` installed:

```bash
cd ~/vanguard-portfolio-sync/apps-script

# First time: login and clone
clasp login
clasp clone YOUR_SCRIPT_ID

# Update scripts
clasp push

# Deploy
clasp deploy
```

---

## Update Secrets

### Update Plaid Credentials

```bash
# Update client ID
echo -n "NEW_CLIENT_ID" | gcloud secrets versions add plaid-client-id --data-file=-

# Update secret
echo -n "NEW_SECRET" | gcloud secrets versions add plaid-secret --data-file=-

# Update access token
echo -n "NEW_ACCESS_TOKEN" | gcloud secrets versions add plaid-access-token --data-file=-
```

### Update Auth Token

```bash
# Generate new token
NEW_TOKEN=$(openssl rand -hex 32)
echo "New token: $NEW_TOKEN"

# Update in Secret Manager
echo -n "$NEW_TOKEN" | gcloud secrets versions add api-auth-token --data-file=-

# Update in Apps Script
# Go to your sheet → Extensions → Apps Script
# Run showSetupDialog() and enter new token
```

---

## Rollback Cloud Function

### List Revisions

```bash
gcloud functions describe portfolio-sync \
  --gen2 \
  --region=us-central1 \
  --format="value(serviceConfig.allTrafficOnLatestRevision)"
```

### Rollback to Previous Version

Cloud Functions Gen2 automatically keeps previous revisions. To rollback:

1. Go to [Cloud Console](https://console.cloud.google.com/functions)
2. Click on `portfolio-sync`
3. Go to **Revisions** tab
4. Select the previous working revision
5. Click **Route Traffic**

---

## View Logs

### Cloud Function Logs

```bash
# Recent logs
gcloud functions logs read portfolio-sync \
  --region=us-central1 \
  --limit=50

# Follow logs in real-time
gcloud functions logs read portfolio-sync \
  --region=us-central1 \
  --follow
```

### Apps Script Logs

1. Open Apps Script editor
2. Click **Executions** (clock icon) in left sidebar
3. Click on any execution to view logs

---

## Testing After Deployment

### Test Cloud Function

```bash
FUNCTION_URL=$(gcloud functions describe portfolio-sync \
  --gen2 \
  --region=us-central1 \
  --format="value(serviceConfig.uri)")

AUTH_TOKEN="YOUR_AUTH_TOKEN"

curl -X POST $FUNCTION_URL \
  -H "Content-Type: application/json" \
  -H "X-Auth-Token: $AUTH_TOKEN" \
  -d '{"action": "get_holdings"}' | jq
```

### Test Apps Script

1. Open your Google Sheet
2. Click **Portfolio Sync** → **Test Connection**
3. Click **Portfolio Sync** → **Refresh Portfolio**
4. Verify data appears correctly

---

## Monitoring

### Set Up Alerts

```bash
# Alert on function errors
gcloud alpha monitoring policies create \
  --notification-channels=YOUR_CHANNEL_ID \
  --display-name="Portfolio Sync Errors" \
  --condition-display-name="Error rate > 1" \
  --condition-threshold-value=1 \
  --condition-threshold-duration=60s
```

### Check Metrics

```bash
# View function metrics
gcloud functions describe portfolio-sync \
  --gen2 \
  --region=us-central1
```

View detailed metrics in [Cloud Console](https://console.cloud.google.com/functions).

---

## Cost Monitoring

### View Current Costs

```bash
# View current month billing
gcloud billing accounts describe YOUR_BILLING_ACCOUNT
```

### Expected Costs

- **Cloud Functions**: Free tier covers 2M invocations/month
  - Daily sync: ~30 invocations/month = $0
  - Manual syncs: Likely within free tier

- **Secret Manager**: First 6 secrets free
  - We use 4 secrets = $0

- **Cloud Build**: 120 build-minutes/day free
  - 1 deployment ~1 minute = $0

**Expected total**: $0/month (within free tier)

---

## Production Checklist

Before going to production with real Vanguard data:

- [ ] Switch Plaid from Sandbox to Production
- [ ] Update `plaid-client.js`: Change `PlaidEnvironments.sandbox` to `PlaidEnvironments.production`
- [ ] Link real Vanguard account via Plaid Link
- [ ] Update access token in Secret Manager
- [ ] Test with production credentials
- [ ] Verify data accuracy against Vanguard website
- [ ] Enable daily auto-sync
- [ ] Set up monitoring and alerts
- [ ] Document any custom modifications

---

## Backup and Recovery

### Backup Sheet Data

Google Sheets automatically saves versions, but you can also:

```
File → Download → Microsoft Excel (.xlsx)
```

Or use Google Takeout: https://takeout.google.com

### Backup Apps Script

Download your scripts:

```bash
# Using clasp
clasp pull
```

Or manually copy each file from the Apps Script editor.

### Backup Cloud Function

Your code is already in `~/vanguard-portfolio-sync/cloud-function/`.

Additionally, Cloud Functions keeps deployment history in Cloud Storage.

---

## Troubleshooting Deployments

### Cloud Function Won't Deploy

```bash
# Check quota
gcloud compute project-info describe --project=vanguard-portfolio-sync

# Check service account permissions
gcloud projects get-iam-policy vanguard-portfolio-sync
```

### Secrets Not Accessible

```bash
# Verify secret exists
gcloud secrets describe plaid-client-id

# Check IAM permissions
gcloud secrets get-iam-policy plaid-client-id

# Re-grant permissions if needed
SERVICE_ACCOUNT="vanguard-portfolio-sync@appspot.gserviceaccount.com"
gcloud secrets add-iam-policy-binding plaid-client-id \
  --member="serviceAccount:$SERVICE_ACCOUNT" \
  --role="roles/secretmanager.secretAccessor"
```

### Apps Script Authorization Issues

1. Clear authorization: **Project Settings** → **Remove all triggers**
2. Re-run `setupScriptProperties()`
3. Re-authorize when prompted
4. Recreate triggers with `createTriggers()`

---

## Uninstall

### Delete Cloud Function

```bash
gcloud functions delete portfolio-sync \
  --region=us-central1 \
  --gen2
```

### Delete Secrets

```bash
gcloud secrets delete plaid-client-id
gcloud secrets delete plaid-secret
gcloud secrets delete plaid-access-token
gcloud secrets delete api-auth-token
```

### Delete GCP Project

```bash
gcloud projects delete vanguard-portfolio-sync
```

### Remove Apps Script

1. Open Apps Script editor
2. **Project Settings** → **Remove all triggers**
3. Delete the Apps Script project

### Delete Google Sheet

Move to trash in Google Drive.

---

## CI/CD Integration (Advanced)

For automated deployments:

### GitHub Actions Example

```yaml
name: Deploy Cloud Function

on:
  push:
    branches: [main]
    paths:
      - 'cloud-function/**'

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - uses: google-github-actions/setup-gcloud@v1
        with:
          service_account_key: ${{ secrets.GCP_SA_KEY }}
          project_id: vanguard-portfolio-sync

      - name: Deploy function
        run: |
          cd cloud-function
          ./deploy.sh
```

Store your service account key in GitHub Secrets as `GCP_SA_KEY`.

---

## Additional Resources

- [Cloud Functions Deployment](https://cloud.google.com/functions/docs/deploying)
- [Secret Manager Best Practices](https://cloud.google.com/secret-manager/docs/best-practices)
- [Apps Script Deployment](https://developers.google.com/apps-script/concepts/deployments)
