# NoSQL DB 2.0 Python Client

A lightweight Python client for interacting with the NoSQL DB 2.0 API.

## Installation

```bash
pip install nosqldb-client
```

## Basic Usage

```python
from nosqldb_client import NoSQLClient

# Initialize the client
client = NoSQLClient(
    api_key="YOUR_API_KEY",
    api_url="http://localhost:3000"  # Or your API endpoint
)

# Check connection
try:
    status = client.status()
    print(f"Connected: {status}")
except Exception as e:
    print(f"Connection failed: {str(e)}")

# Get a collection reference
users = client.collection("users")

# Create a document
new_user = users.create({
    "name": "John Python",
    "email": "john@example.com",
    "is_active": True
})

print(f"Created user with ID: {new_user['id']}")

# Get a document by ID
user = users.get(new_user["id"])
print(f"Retrieved user: {user}")

# Query with filters
active_users = users.query(filter={"is_active": True})
print(f"Found {len(active_users)} active users")
```

## Features

- Full CRUD operations for database collections
- Authentication support
- Filter-based queries with sorting and pagination
- Batch operations
- Connection pool management
- Automatic error handling

## Documentation

For complete documentation, visit [the official documentation](https://example.com/docs).

## License

MIT
