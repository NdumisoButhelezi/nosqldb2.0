import requests

class AuthService:
    """
    Python client for Auth BaaS
    """
    
    def __init__(self, base_url, api_key):
        """
        Initialize the Auth BaaS client
        
        Args:
            base_url (str): Base URL of the Auth BaaS server
            api_key (str): Project API key
        """
        self.base_url = base_url
        self.api_key = api_key
        self.token = None
    
    def register(self, username, password, email="", user_data=None):
        """
        Register a new user
        
        Args:
            username (str): Username
            password (str): Password
            email (str, optional): Email address
            user_data (dict, optional): Additional user data
            
        Returns:
            dict: Registration result
        """
        if user_data is None:
            user_data = {}
            
        response = requests.post(
            f"{self.base_url}/auth/register",
            headers={
                "Content-Type": "application/json",
                "X-Project-Key": self.api_key
            },
            json={
                "username": username,
                "password": password,
                "email": email,
                "userData": user_data
            }
        )
        
        data = response.json()
        
        if response.status_code == 201:
            self.token = data.get("token")
            
        return data
    
    def login(self, username, password):
        """
        Login with username and password
        
        Args:
            username (str): Username
            password (str): Password
            
        Returns:
            dict: Login result
        """
        response = requests.post(
            f"{self.base_url}/auth/login",
            headers={
                "Content-Type": "application/json",
                "X-Project-Key": self.api_key
            },
            json={
                "username": username,
                "password": password
            }
        )
        
        data = response.json()
        
        if response.status_code == 200:
            self.token = data.get("token")
            
        return data
    
    def verify(self):
        """
        Verify the current token
        
        Returns:
            dict: Verification result
        """
        if not self.token:
            return {"valid": False, "error": "No token available"}
            
        response = requests.get(
            f"{self.base_url}/auth/verify",
            headers={
                "X-Project-Key": self.api_key,
                "Authorization": f"Bearer {self.token}"
            }
        )
        
        return response.json()
    
    def refresh(self):
        """
        Refresh the current token
        
        Returns:
            dict: Refresh result
        """
        if not self.token:
            raise ValueError("No token available")
            
        response = requests.post(
            f"{self.base_url}/auth/refresh",
            headers={
                "X-Project-Key": self.api_key,
                "Authorization": f"Bearer {self.token}"
            }
        )
        
        data = response.json()
        
        if response.status_code == 200:
            self.token = data.get("token")
            
        return data
    
    def get_user(self, user_id):
        """
        Get user profile
        
        Args:
            user_id (str): User ID
            
        Returns:
            dict: User profile
        """
        response = requests.get(
            f"{self.base_url}/auth/users/{user_id}",
            headers={
                "X-Project-Key": self.api_key,
                "Authorization": f"Bearer {self.token}"
            }
        )
        
        return response.json()
    
    def update_user(self, user_id, updates):
        """
        Update user profile
        
        Args:
            user_id (str): User ID
            updates (dict): User profile updates
            
        Returns:
            dict: Update result
        """
        response = requests.put(
            f"{self.base_url}/auth/users/{user_id}",
            headers={
                "Content-Type": "application/json",
                "X-Project-Key": self.api_key,
                "Authorization": f"Bearer {self.token}"
            },
            json=updates
        )
        
        return response.json()
    
    def delete_user(self, user_id):
        """
        Delete user
        
        Args:
            user_id (str): User ID
            
        Returns:
            dict: Delete result
        """
        response = requests.delete(
            f"{self.base_url}/auth/users/{user_id}",
            headers={
                "X-Project-Key": self.api_key,
                "Authorization": f"Bearer {self.token}"
            }
        )
        
        return response.json()
    
    def get_stats(self):
        """
        Get project stats
        
        Returns:
            dict: Project stats
        """
        response = requests.get(
            f"{self.base_url}/project/stats",
            headers={
                "X-Project-Key": self.api_key
            }
        )
        
        return response.json()
    
    def logout(self):
        """
        Log out the current user
        """
        self.token = None


# Example usage
if __name__ == "__main__":
    auth = AuthService("http://localhost:3000", "your-api-key")
    
    # Register a new user
    result = auth.register("johndoe", "password123", "john@example.com")
    print(f"Register: {result}")
    
    # Login
    result = auth.login("johndoe", "password123")
    print(f"Login: {result}")
    
    # Verify token
    result = auth.verify()
    print(f"Verify: {result}")
