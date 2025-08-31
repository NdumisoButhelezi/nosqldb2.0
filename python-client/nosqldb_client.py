# NoSQL DB 2.0 Python Client
# A lightweight Python client for interacting with the NoSQL DB 2.0 API

import requests
import json
from typing import Dict, List, Any, Optional, Union
from datetime import datetime

class NoSQLClient:
    """
    NoSQL DB Client for Python applications
    """
    
    def __init__(
        self, 
        api_key: str, 
        api_url: str = "http://localhost:3000",
        use_secure_protocol: bool = True,
        timeout: int = 10
    ):
        """
        Initialize a new NoSQL DB client instance
        
        Args:
            api_key: Your API key for authentication
            api_url: Base URL for the API (default: http://localhost:3000)
            use_secure_protocol: Whether to force HTTPS (default: True)
            timeout: Request timeout in seconds (default: 10)
        
        Raises:
            ValueError: If API key is not provided
        """
        # Required options
        if not api_key:
            raise ValueError("API key is required")
        
        # Set configuration
        self.api_key = api_key
        self.api_url = api_url.rstrip('/')
        self.timeout = timeout
        self._auth_token = None
        
        # Fix API URL if needed
        if use_secure_protocol and self.api_url.startswith('http:') and 'localhost' not in self.api_url:
            self.api_url = self.api_url.replace('http:', 'https:')
    
    def set_auth_token(self, token: str) -> None:
        """
        Set the authentication token for user-level operations
        
        Args:
            token: JWT authentication token
        """
        self._auth_token = token
    
    def clear_auth_token(self) -> None:
        """Clear the authentication token"""
        self._auth_token = None
    
    def has_auth_token(self) -> bool:
        """
        Check if there's an active authentication token
        
        Returns:
            True if a token is set, False otherwise
        """
        return bool(self._auth_token)
    
    def collection(self, collection_name: str) -> 'CollectionRef':
        """
        Get a collection reference to perform operations on it
        
        Args:
            collection_name: Name of the collection
            
        Returns:
            Collection reference object
        """
        return CollectionRef(self, collection_name)
    
    def auth(self) -> 'AuthService':
        """
        Get auth service for user authentication operations
        
        Returns:
            Auth service instance
        """
        return AuthService(self)
    
    def status(self) -> Dict[str, Any]:
        """
        Check the status of the database connection
        
        Returns:
            Status information dictionary
        """
        return self._request('GET', '/test/status')
    
    def _request(
        self, 
        method: str, 
        path: str, 
        data: Optional[Dict[str, Any]] = None,
        params: Optional[Dict[str, Any]] = None
    ) -> Any:
        """
        Make an HTTP request to the API
        
        Args:
            method: HTTP method (GET, POST, PUT, PATCH, DELETE)
            path: API endpoint path
            data: Request body data
            params: Query parameters
            
        Returns:
            Response data
            
        Raises:
            requests.exceptions.RequestException: If the request fails
            ValueError: If the response is not valid JSON
        """
        # Prepare URL
        url = f"{self.api_url}{path}"
        
        # Prepare parameters - convert objects to JSON strings
        if params:
            for key, value in params.items():
                if isinstance(value, dict):
                    params[key] = json.dumps(value)
        
        # Prepare headers
        headers = {
            'Content-Type': 'application/json',
            'X-Project-Key': self.api_key
        }
        
        # Add auth token if available
        if self._auth_token:
            headers['Authorization'] = f"Bearer {self._auth_token}"
        
        try:
            # Make the request
            response = requests.request(
                method=method,
                url=url,
                headers=headers,
                json=data if data and method != 'GET' else None,
                params=params,
                timeout=self.timeout
            )
            
            # Handle response
            response.raise_for_status()
            
            # Return response data
            if response.headers.get('content-type', '').startswith('application/json'):
                return response.json()
            return response.text
        
        except requests.exceptions.RequestException as e:
            # Handle error responses with JSON data
            if hasattr(e, 'response') and e.response is not None:
                try:
                    error_data = e.response.json()
                    if 'message' in error_data:
                        e.args = (f"{error_data['message']} ({e.response.status_code})",) + e.args[1:]
                except (ValueError, json.JSONDecodeError):
                    pass
            raise


class CollectionRef:
    """Reference to a database collection"""
    
    def __init__(self, client: NoSQLClient, collection_name: str):
        """
        Creates a reference to a collection
        
        Args:
            client: Client instance
            collection_name: Name of the collection
        """
        self.client = client
        self.collection_name = collection_name
        self.base_path = f"/api/database/{collection_name}"
    
    def create(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Create a new document in the collection
        
        Args:
            data: Document data
            
        Returns:
            Created document with ID
        """
        return self.client._request('POST', self.base_path, data)
    
    def get(self, doc_id: str) -> Optional[Dict[str, Any]]:
        """
        Get a document by ID
        
        Args:
            doc_id: Document ID
            
        Returns:
            Document data or None if not found
        """
        try:
            return self.client._request('GET', f"{self.base_path}/{doc_id}")
        except requests.exceptions.HTTPError as e:
            if e.response.status_code == 404:
                return None
            raise
    
    def get_all(self) -> List[Dict[str, Any]]:
        """
        Get all documents in the collection
        
        Returns:
            List of document data
        """
        return self.client._request('GET', self.base_path)
    
    def update(self, doc_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Update an entire document (replace)
        
        Args:
            doc_id: Document ID
            data: New document data
            
        Returns:
            Updated document
        """
        return self.client._request('PUT', f"{self.base_path}/{doc_id}", data)
    
    def patch(self, doc_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Partially update a document (patch)
        
        Args:
            doc_id: Document ID
            data: Fields to update
            
        Returns:
            Updated document
        """
        return self.client._request('PATCH', f"{self.base_path}/{doc_id}", data)
    
    def delete(self, doc_id: str) -> Dict[str, bool]:
        """
        Delete a document
        
        Args:
            doc_id: Document ID
            
        Returns:
            Deletion result {'deleted': True/False}
        """
        return self.client._request('DELETE', f"{self.base_path}/{doc_id}")
    
    def delete_where(self, filter_data: Dict[str, Any]) -> Dict[str, int]:
        """
        Delete multiple documents matching criteria
        
        Args:
            filter_data: Filter criteria
            
        Returns:
            Result with count of deleted documents {'count': int}
        """
        return self.client._request('POST', f"{self.base_path}/deleteWhere", {"filter": filter_data})
    
    def query(
        self, 
        filter: Optional[Dict[str, Any]] = None,
        order_by: Optional[str] = None,
        limit: Optional[int] = None,
        offset: Optional[int] = None
    ) -> List[Dict[str, Any]]:
        """
        Query documents with filters, sorting, and pagination
        
        Args:
            filter: Filter criteria
            order_by: Field to sort by (format: "field:asc|desc")
            limit: Maximum number of results
            offset: Number of results to skip
            
        Returns:
            List of documents matching the query
        """
        params = {}
        if filter:
            params['filter'] = filter
        if order_by:
            params['orderBy'] = order_by
        if limit is not None:
            params['limit'] = limit
        if offset is not None:
            params['offset'] = offset
        
        return self.client._request('GET', f"{self.base_path}/query", params=params)
    
    def count(self, filter: Optional[Dict[str, Any]] = None) -> int:
        """
        Count documents matching criteria
        
        Args:
            filter: Filter criteria
            
        Returns:
            Document count
        """
        params = {'filter': filter} if filter else {}
        result = self.client._request('GET', f"{self.base_path}/count", params=params)
        return result['count']


class AuthService:
    """Service for handling user authentication"""
    
    def __init__(self, client: NoSQLClient):
        """
        Creates an authentication service
        
        Args:
            client: Client instance
        """
        self.client = client
        self.base_path = '/auth'
    
    def register(self, user_data: Dict[str, str]) -> Dict[str, Any]:
        """
        Register a new user
        
        Args:
            user_data: User registration data with email, password, and optional username
            
        Returns:
            Registration result
        """
        return self.client._request('POST', f"{self.base_path}/register", user_data)
    
    def login(self, credentials: Dict[str, str]) -> Dict[str, Any]:
        """
        Login a user
        
        Args:
            credentials: User login credentials with email and password
            
        Returns:
            Login result with token and user data
        """
        result = self.client._request('POST', f"{self.base_path}/login", credentials)
        if 'token' in result:
            self.client.set_auth_token(result['token'])
        return result
    
    def logout(self) -> Dict[str, bool]:
        """
        Log out the current user
        
        Returns:
            Logout result {'success': True}
        """
        self.client.clear_auth_token()
        return {'success': True}
    
    def get_current_user(self) -> Optional[Dict[str, Any]]:
        """
        Get the current authenticated user
        
        Returns:
            User data or None if not authenticated
        """
        if not self.client.has_auth_token():
            return None
        
        try:
            return self.client._request('GET', f"{self.base_path}/me")
        except requests.exceptions.HTTPError as e:
            if e.response.status_code == 401:
                self.client.clear_auth_token()
                return None
            raise
    
    def reset_password(self, email: str) -> Dict[str, bool]:
        """
        Reset a user's password
        
        Args:
            email: User's email
            
        Returns:
            Reset request result {'success': True}
        """
        return self.client._request('POST', f"{self.base_path}/reset-password", {'email': email})
    
    def update_profile(self, user_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Update a user's profile
        
        Args:
            user_data: User profile data to update
            
        Returns:
            Updated user profile
        """
        return self.client._request('PATCH', f"{self.base_path}/profile", user_data)
    
    def change_password(self, passwords: Dict[str, str]) -> Dict[str, bool]:
        """
        Change a user's password
        
        Args:
            passwords: Password change data with currentPassword and newPassword
            
        Returns:
            Password change result {'success': True}
        """
        return self.client._request('POST', f"{self.base_path}/change-password", passwords)
