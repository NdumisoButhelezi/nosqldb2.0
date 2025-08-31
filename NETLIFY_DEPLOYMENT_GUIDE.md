# Deploying Auth BaaS to Netlify

This guide will walk you through deploying your Auth BaaS service to Netlify.

## Prerequisites

- A GitHub account
- A Netlify account (free tier is fine)
- Your Auth BaaS repository pushed to GitHub

## Deployment Steps

### 1. Prepare Your Repository

Make sure your repository includes:

- A `netlify.toml` file (already included in your project)
- The `netlify/functions/api.js` serverless function (already included in your project)

### 2. Connect to Netlify

1. Log in to [Netlify](https://app.netlify.com/)
2. Click "New site from Git"
3. Choose GitHub as your Git provider
4. Authorize Netlify to access your GitHub repositories
5. Select your Auth BaaS repository

### 3. Configure Build Settings

In the Netlify deployment settings:

- Build command: `npm install`
- Publish directory: `public`

### 4. Environment Variables

Add any necessary environment variables in the Netlify site settings under "Build & deploy" > "Environment":

- `JWT_SECRET` - A secret key for signing JWT tokens (generate a strong random string)

### 5. Deploy

Click "Deploy site" and wait for the build to complete.

### 6. Test Your Deployment

1. Once deployed, Netlify will provide you with a URL (e.g., `https://your-auth-baas.netlify.app`)
2. Use this URL as the API base URL in your test client
3. Make sure to use the correct API key from your dashboard

## Using Your Deployed Auth BaaS

When integrating with your own applications:

1. Use the Netlify URL as your API base
2. Include your project's API key in request headers as `X-Project-Key`
3. Follow the API documentation for specific endpoints

## Troubleshooting

If you encounter issues:

1. Check Netlify's function logs in the Netlify dashboard
2. Verify your environment variables are set correctly
3. Make sure your API key is valid and active
