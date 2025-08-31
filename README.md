# Authentication Backend-as-a-Service (Auth BaaS)

A complete authentication solution that developers can integrate into their applications.

## 🚀 Features

- **Multi-tenant Architecture**: Each project gets isolated user management
- **Developer Accounts**: Complete developer registration and project ownership
- **Dashboard Interface**: Manage projects, users, and settings through a web UI
- **JWT Token Security**: Secure authentication with project-specific signing keys
- **RESTful API**: Simple integration with any programming language
- **User Management**: Complete CRUD operations for user accounts
- **Project Analytics**: Track user registrations and login statistics
- **Database Service**: Firestore-like document database with auto-generated IDs
- **File Storage**: Store and retrieve files with metadata
- **Cross-platform**: Works with web, mobile, and desktop applications

## 📖 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Start the Server (Local Development)

```bash
npm run dev
```

This will start the server on http://localhost:3000.

### 3. Register as a Developer

Visit the dashboard at http://localhost:3000/dashboard and create a developer account.

### 4. Create Your First Project

After logging in to the dashboard, click on "Create New Project" to set up your first authentication project.

Response:
```json
{
  "message": "Project registered successfully",
  "project": {
    "id": "123",
    "projectName": "My App",
    "apiKey": "your-unique-api-key",
    "secretKey": "your-secret-key"
  }
}
```

### 4. Use Your API Key

Include your project API key in all requests:
```
X-Project-Key: your-unique-api-key
```

## 🔗 API Endpoints

See the [API Documentation](./docs/api.html) for detailed information on all available endpoints.

### Test Client

We've added a new test client interface at `/test-client.html` to easily test the database functionality:

1. Open [http://localhost:3000/test-client.html](http://localhost:3000/test-client.html)
2. Enter your project API key
3. Use the UI to create test documents with auto-generated IDs

### Recent Database Improvements

1. **Fixed Middleware Validation Issues**
   - Added robust database initialization checking
   - Improved error handling in API key validation

2. **Enhanced Document Storage**
   - Increased JSON payload size limits (now 50MB)
   - Implemented automatic UUID generation for document IDs
   - Added collision detection and resolution

3. **Added Testing Routes**
   - Created dedicated test endpoints to verify system functionality
   - Added database status endpoint to check health and statistics

### Authentication

#### Register User
```http
POST /auth/register
X-Project-Key: your-api-key
Content-Type: application/json

{
  "username": "johndoe",
  "password": "securepassword",
  "email": "john@example.com",
  "userData": {
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

#### Login User
```http
POST /auth/login
X-Project-Key: your-api-key
Content-Type: application/json

{
  "username": "johndoe",
  "password": "securepassword"
}
```

#### Verify Token
```http
GET /auth/verify
X-Project-Key: your-api-key
Authorization: Bearer jwt-token
```

### Database Service

#### Create Document (Auto-generated ID)
```http
POST /db/users
X-Project-Key: your-api-key
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "age": 30
}
```

#### Create Test Document
```http
POST /test/create-test-document
X-Project-Key: your-api-key
```

#### Check Database Status
```http
GET /test/status
X-Project-Key: your-api-key
```

## 💻 Client Libraries

### JavaScript/TypeScript
```javascript
const auth = new AuthService('http://localhost:3000', 'your-api-key');

// Register
const result = await auth.register('username', 'password', 'email@example.com');

// Login
const result = await auth.login('username', 'password');

// Verify
const result = await auth.verify();
```

See the [examples](./examples) directory for more information.

## 🛡️ Security Features

- **Password Hashing**: bcrypt with salt rounds
- **JWT Tokens**: Signed with project-specific secret keys
- **CORS Support**: Configurable cross-origin requests
- **Project Isolation**: Complete data separation between projects
- **Token Expiration**: Configurable token lifetime (default: 24 hours)

## 🚀 Deployment

### Netlify Functions
```bash
# Install the Netlify CLI
npm install netlify-cli -g

# Login to Netlify
netlify login

# Deploy
netlify deploy --prod
```

### Local Testing

1. Start the server:
```bash
npm run dev
```

2. Open the example client:
```
http://localhost:3000/examples/
```

## 📈 Database

Auth BaaS uses [Lowdb](https://github.com/typicode/lowdb) for data storage, which is a simple JSON database perfect for prototyping and small projects.

The database structure is as follows:
```
{
  "developers": [...],  // Developer accounts that own projects
  "projects": [...],    // Authentication projects
  "users": [...],       // End users for each project
  "stats": [...]        // Usage statistics
}
```

For production use with high traffic, consider migrating to a more robust database like MongoDB or PostgreSQL.

## 🤝 Support

For questions or issues, please open an issue on GitHub.

## 📝 License

MIT
