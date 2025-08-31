# Auth BaaS Test Client

This is a simple client application to test your Auth BaaS (Authentication Backend-as-a-Service) implementation.

## How to Use

### Local Testing

1. Start your Auth BaaS server by running `npm run dev` in your main project directory.
2. Open the `index.html` file in this directory using a web browser.
3. Configure the API URL (default: `http://localhost:3000`) and your project API key.
4. Test the following features:
   - User Registration
   - User Login
   - Profile Viewing
   - Token Refresh
   - Logout

### Netlify Deployment Testing

If you've deployed your Auth BaaS to Netlify, you can still use this client:

1. Just update the API URL to your Netlify deployment URL (e.g., `https://your-auth-baas.netlify.app`)
2. Make sure to use the same API key as shown in your dashboard.

## Features

- Register new users with username, email, password, and additional profile data
- Login with username and password
- View user profile information
- Refresh JWT tokens
- View raw API responses
- Persistent configuration and token storage

## Technical Details

This client uses:

- Bootstrap 5.3.0 for styling
- Fetch API for making requests to your Auth BaaS
- LocalStorage for saving configuration and tokens between sessions
- No server-side code, everything runs in the browser

## Troubleshooting

If you encounter issues:

1. Check that your Auth BaaS server is running
2. Verify your API key is correct
3. Check the API URL (should end without a trailing slash)
4. Look at the API Response panel for detailed error messages
5. Check the browser console for any JavaScript errors

### Common Issues

1. **"Email: Not provided"** - This happens if you register without providing an email or if the server isn't returning email data. The code has been updated to properly display emails.

2. **"Failed to load users"** - This may happen if your API key doesn't have permission to list users or if there's a server issue.

3. **CORS errors** - If testing from a different domain, you might need to enable CORS on your Auth BaaS server.
