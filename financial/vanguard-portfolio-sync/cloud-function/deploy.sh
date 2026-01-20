#!/bin/bash

# Deployment script for Google Cloud Function
# This script deploys the portfolio-sync function to GCP

set -e  # Exit on error

# Configuration
PROJECT_ID="${GCP_PROJECT_ID:-vanguard-portfolio-sync}"
FUNCTION_NAME="portfolio-sync"
REGION="us-central1"
RUNTIME="nodejs20"
ENTRY_POINT="handleRequest"
TIMEOUT="60s"
MEMORY="256MB"

echo "🚀 Deploying Cloud Function: $FUNCTION_NAME"
echo "Project: $PROJECT_ID"
echo "Region: $REGION"
echo ""

# Set the active project
echo "Setting active project..."
gcloud config set project "$PROJECT_ID"

# Deploy the function
echo "Deploying function..."
gcloud functions deploy "$FUNCTION_NAME" \
  --gen2 \
  --runtime="$RUNTIME" \
  --region="$REGION" \
  --source=. \
  --entry-point="$ENTRY_POINT" \
  --trigger-http \
  --allow-unauthenticated \
  --set-secrets="PLAID_CLIENT_ID=plaid-client-id:latest,PLAID_SECRET=plaid-secret:latest,PLAID_ACCESS_TOKEN=plaid-access-token:latest,API_AUTH_TOKEN=api-auth-token:latest" \
  --timeout="$TIMEOUT" \
  --memory="$MEMORY"

echo ""
echo "✅ Deployment complete!"
echo ""

# Get the function URL
echo "📋 Function details:"
FUNCTION_URL=$(gcloud functions describe "$FUNCTION_NAME" --gen2 --region="$REGION" --format="value(serviceConfig.uri)")
echo "URL: $FUNCTION_URL"
echo ""
echo "Add this URL to your Google Apps Script Config.gs file."
