#!/bin/bash

# Script to set up secrets in Google Cloud Secret Manager
# This must be run after creating your GCP project and enabling Secret Manager API

set -e  # Exit on error

echo "🔐 Vanguard Portfolio Sync - Secret Setup"
echo "=========================================="
echo ""

# Check if gcloud is installed
if ! command -v gcloud &> /dev/null; then
    echo "❌ Error: gcloud CLI is not installed"
    echo "Install from: https://cloud.google.com/sdk/docs/install"
    exit 1
fi

# Get current project
PROJECT_ID=$(gcloud config get-value project)
echo "Current project: $PROJECT_ID"
echo ""

# Prompt for values
echo "Please enter your credentials. These will be stored securely in Secret Manager."
echo ""

read -p "Plaid Client ID: " PLAID_CLIENT_ID
read -p "Plaid Secret: " PLAID_SECRET
read -p "Plaid Access Token: " PLAID_ACCESS_TOKEN

echo ""
echo "Generating secure authentication token..."
AUTH_TOKEN=$(openssl rand -hex 32)
echo "Auth Token (SAVE THIS!): $AUTH_TOKEN"
echo ""
echo "⚠️  IMPORTANT: Save this auth token! You'll need it for Apps Script configuration."
echo ""

read -p "Press Enter to continue and create secrets..."

# Create secrets
echo ""
echo "Creating secrets in Secret Manager..."

echo -n "$PLAID_CLIENT_ID" | gcloud secrets create plaid-client-id \
  --data-file=- \
  --replication-policy="automatic" \
  2>/dev/null || echo "Secret plaid-client-id already exists, updating..." && \
  echo -n "$PLAID_CLIENT_ID" | gcloud secrets versions add plaid-client-id --data-file=-

echo -n "$PLAID_SECRET" | gcloud secrets create plaid-secret \
  --data-file=- \
  --replication-policy="automatic" \
  2>/dev/null || echo "Secret plaid-secret already exists, updating..." && \
  echo -n "$PLAID_SECRET" | gcloud secrets versions add plaid-secret --data-file=-

echo -n "$PLAID_ACCESS_TOKEN" | gcloud secrets create plaid-access-token \
  --data-file=- \
  --replication-policy="automatic" \
  2>/dev/null || echo "Secret plaid-access-token already exists, updating..." && \
  echo -n "$PLAID_ACCESS_TOKEN" | gcloud secrets versions add plaid-access-token --data-file=-

echo -n "$AUTH_TOKEN" | gcloud secrets create api-auth-token \
  --data-file=- \
  --replication-policy="automatic" \
  2>/dev/null || echo "Secret api-auth-token already exists, updating..." && \
  echo -n "$AUTH_TOKEN" | gcloud secrets versions add api-auth-token --data-file=-

echo ""
echo "✅ Secrets created successfully!"
echo ""

# Grant permissions to Cloud Functions service account
echo "Granting permissions to Cloud Functions service account..."
SERVICE_ACCOUNT="${PROJECT_ID}@appspot.gserviceaccount.com"

for SECRET in plaid-client-id plaid-secret plaid-access-token api-auth-token; do
  gcloud secrets add-iam-policy-binding $SECRET \
    --member="serviceAccount:$SERVICE_ACCOUNT" \
    --role="roles/secretmanager.secretAccessor" \
    --quiet
done

echo ""
echo "✅ Permissions granted!"
echo ""
echo "=========================================="
echo "Setup Complete!"
echo "=========================================="
echo ""
echo "📝 Next Steps:"
echo "1. Save your auth token: $AUTH_TOKEN"
echo "2. Deploy Cloud Function: cd ../cloud-function && ./deploy.sh"
echo "3. Configure Apps Script with the Cloud Function URL and auth token"
echo ""
