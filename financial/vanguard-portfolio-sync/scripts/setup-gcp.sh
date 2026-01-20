#!/bin/bash

# Script to set up Google Cloud Platform project
# Run this first before deploying anything

set -e  # Exit on error

echo "☁️  Vanguard Portfolio Sync - GCP Setup"
echo "========================================"
echo ""

# Check if gcloud is installed
if ! command -v gcloud &> /dev/null; then
    echo "❌ Error: gcloud CLI is not installed"
    echo "Install from: https://cloud.google.com/sdk/docs/install"
    exit 1
fi

# Get project ID
read -p "Enter your GCP Project ID (or press Enter to use 'vanguard-portfolio-sync'): " PROJECT_ID
PROJECT_ID=${PROJECT_ID:-vanguard-portfolio-sync}

echo ""
echo "Using project ID: $PROJECT_ID"
echo ""

# Check if project exists
if gcloud projects describe "$PROJECT_ID" &>/dev/null; then
    echo "✓ Project '$PROJECT_ID' already exists"
else
    echo "Creating new project: $PROJECT_ID"
    read -p "Enter project name (display name): " PROJECT_NAME
    PROJECT_NAME=${PROJECT_NAME:-Vanguard Portfolio Sync}

    gcloud projects create "$PROJECT_ID" --name="$PROJECT_NAME"
    echo "✓ Project created"
fi

echo ""
echo "Setting active project..."
gcloud config set project "$PROJECT_ID"

echo ""
echo "Checking billing status..."
BILLING_ENABLED=$(gcloud beta billing projects describe "$PROJECT_ID" --format="value(billingEnabled)" 2>/dev/null || echo "false")

if [ "$BILLING_ENABLED" != "True" ]; then
    echo "⚠️  Billing is not enabled for this project"
    echo ""
    echo "Available billing accounts:"
    gcloud billing accounts list
    echo ""
    read -p "Enter billing account ID to link: " BILLING_ACCOUNT

    if [ -n "$BILLING_ACCOUNT" ]; then
        gcloud billing projects link "$PROJECT_ID" --billing-account="$BILLING_ACCOUNT"
        echo "✓ Billing linked"
    else
        echo "⚠️  Warning: Billing not linked. You'll need to link it manually."
    fi
else
    echo "✓ Billing already enabled"
fi

echo ""
echo "Enabling required APIs..."
echo "This may take a few minutes..."

gcloud services enable cloudfunctions.googleapis.com
echo "✓ Cloud Functions API enabled"

gcloud services enable secretmanager.googleapis.com
echo "✓ Secret Manager API enabled"

gcloud services enable cloudbuild.googleapis.com
echo "✓ Cloud Build API enabled"

echo ""
echo "✅ GCP setup complete!"
echo ""
echo "========================================"
echo "Next Steps:"
echo "========================================"
echo "1. Set up secrets: ./setup-secrets.sh"
echo "2. Deploy Cloud Function: cd ../cloud-function && ./deploy.sh"
echo ""
