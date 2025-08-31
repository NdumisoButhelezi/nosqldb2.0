# NoSQL DB 2.0 CLI

Command line interface for interacting with NoSQL DB 2.0 API.

## Installation

```bash
# Install globally
npm install -g nosqldb-cli

# Or install locally
npm install nosqldb-cli
```

## Usage

```bash
# Show help
nosqldb --help

# Configure API settings
nosqldb config set apiKey YOUR_API_KEY
nosqldb config set apiUrl https://your-api-url.com

# Check database status
nosqldb status

# Collection operations
nosqldb collection list -n users
nosqldb collection get -n users -i document-id-123
nosqldb collection create -n users -d '{"name":"John","email":"john@example.com"}'
nosqldb collection update -n users -i document-id-123 -d '{"name":"John Updated"}'
nosqldb collection delete -n users -i document-id-123
nosqldb collection query -n users -f '{"isActive":true}'
```

## Configuration

Configuration is stored in `~/.nosqldb-config.json` and includes:

- `apiKey`: Your NoSQL DB 2.0 API key
- `apiUrl`: The base URL for your NoSQL DB 2.0 API

You can view your current configuration with:

```bash
nosqldb config list
```

## Commands

### Configuration

- `nosqldb config list` - Show current configuration
- `nosqldb config get <key>` - Get a specific configuration value
- `nosqldb config set <key> <value>` - Set a configuration value

### Database

- `nosqldb status` - Check database connection status

### Collections

- `nosqldb collection list -n <name>` - List all documents in a collection
- `nosqldb collection get -n <name> -i <id>` - Get a document by ID
- `nosqldb collection create -n <name> -d <data>` - Create a new document
- `nosqldb collection update -n <name> -i <id> -d <data>` - Update a document
- `nosqldb collection delete -n <name> -i <id>` - Delete a document
- `nosqldb collection query -n <name> -f <filter>` - Query documents with a filter

## License

MIT
