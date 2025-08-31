#!/usr/bin/env python3
"""
NoSQL DB 2.0 - Python Example

This script demonstrates how to use the NoSQL DB Python client.
Make sure to install the client first:
- Add the python-client folder to your Python path
- Or install it with pip: pip install -e ./python-client

Run with: python python-example.py
"""

import sys
import json
from datetime import datetime
import os
import time

# Add the parent directory to sys.path so we can import the client
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

try:
    from python_client.nosqldb_client import NoSQLClient
except ImportError:
    try:
        # Try the alternative path structure
        sys.path.append(os.path.join(os.path.dirname(__file__), '../python-client'))
        from nosqldb_client import NoSQLClient
    except ImportError:
        print("Error: Could not import NoSQLClient.")
        print("Make sure to add the python-client directory to your Python path.")
        sys.exit(1)

# Configuration
API_KEY = "868e5ef6-bcd5-477c-92ce-e9b75003b2c8"  # Replace with your API key
API_URL = "http://localhost:3000"
COLLECTION_NAME = "python_examples"


def pretty_print(data):
    """Print data in a readable format"""
    if isinstance(data, (dict, list)):
        print(json.dumps(data, indent=2))
    else:
        print(data)


def main():
    """Main function to demonstrate NoSQL DB client usage"""
    print("NoSQL DB 2.0 - Python Example")
    print("-----------------------------")
    
    try:
        # Initialize the client
        client = NoSQLClient(
            api_key=API_KEY,
            api_url=API_URL
        )
        
        print("Initialized client")
        
        # Check database status
        print("\n1. Checking database status...")
        status = client.status()
        print("Status:")
        pretty_print(status)
        
        # Get collection reference
        collection = client.collection(COLLECTION_NAME)
        
        # Create a document
        print("\n2. Creating a document...")
        new_document = {
            "title": "Python Example Document",
            "description": "This document was created from a Python script",
            "items": ["Item 1", "Item 2", "Item 3"],
            "metadata": {
                "created_by": "python-example.py",
                "automated": True,
                "timestamp": datetime.now().isoformat()
            },
            "tags": ["example", "python", "demo"],
            "number": 42
        }
        
        created_doc = collection.create(new_document)
        print("Created document:")
        pretty_print(created_doc)
        document_id = created_doc["id"]
        
        # Retrieve the document
        print("\n3. Retrieving the document...")
        retrieved_doc = collection.get(document_id)
        print("Retrieved document:")
        pretty_print(retrieved_doc)
        
        # Update the document
        print("\n4. Updating the document...")
        updates = {
            "updated": True,
            "metadata": {
                "last_modified": datetime.now().isoformat()
            },
            "number": 100,
            "tags": ["example", "python", "demo", "updated"]
        }
        
        updated_doc = collection.patch(document_id, updates)
        print("Updated document:")
        pretty_print(updated_doc)
        
        # Short delay to ensure updates are processed
        time.sleep(1)
        
        # Query documents
        print("\n5. Querying documents...")
        query_filter = {"tags": "python"}
        query_results = collection.query(
            filter=query_filter,
            order_by="metadata.timestamp:desc",
            limit=5
        )
        print(f"Query found {len(query_results)} documents")
        if query_results:
            print("First document:")
            pretty_print(query_results[0])
        
        # Count documents
        print("\n6. Counting documents...")
        count = collection.count({"tags": "python"})
        print(f"Count result: {count} documents")
        
        # Delete the document
        print("\n7. Deleting the document...")
        delete_result = collection.delete(document_id)
        print("Delete result:")
        pretty_print(delete_result)
        
        # Verify deletion
        check_doc = collection.get(document_id)
        print("Document after deletion:", "Found (unexpected)" if check_doc else "Not found (as expected)")
        
        print("\nAll operations completed successfully!")
        
    except Exception as e:
        print(f"Error: {str(e)}")


if __name__ == "__main__":
    main()
