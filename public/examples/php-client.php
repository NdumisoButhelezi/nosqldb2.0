<?php

/**
 * Auth BaaS Client for PHP
 */
class AuthService {
    private $baseUrl;
    private $apiKey;
    private $token;
    
    /**
     * Create a new Auth BaaS client
     * 
     * @param string $baseUrl Base URL of the Auth BaaS server
     * @param string $apiKey Project API key
     */
    public function __construct($baseUrl, $apiKey) {
        $this->baseUrl = $baseUrl;
        $this->apiKey = $apiKey;
        $this->token = null;
        
        // Load token from session if available
        if (isset($_SESSION['auth_token'])) {
            $this->token = $_SESSION['auth_token'];
        }
    }
    
    /**
     * Make API request
     * 
     * @param string $endpoint API endpoint
     * @param string $method HTTP method (GET, POST, PUT, DELETE)
     * @param array $data Request data
     * @return array API response
     * @throws Exception If the request fails
     */
    private function request($endpoint, $method = 'GET', $data = null) {
        $url = $this->baseUrl . $endpoint;
        
        $headers = array(
            'Content-Type: application/json',
            'X-Project-Key: ' . $this->apiKey
        );
        
        if ($this->token) {
            $headers[] = 'Authorization: Bearer ' . $this->token;
        }
        
        $options = array(
            'http' => array(
                'header'  => implode("\r\n", $headers),
                'method'  => $method,
                'ignore_errors' => true
            )
        );
        
        if ($data !== null) {
            $options['http']['content'] = json_encode($data);
        }
        
        $context = stream_context_create($options);
        $result = file_get_contents($url, false, $context);
        
        if ($result === FALSE) {
            throw new Exception('API request failed');
        }
        
        $response = json_decode($result, true);
        
        // Check for errors
        $statusLine = $http_response_header[0];
        preg_match('{HTTP/\S*\s(\d{3})}', $statusLine, $match);
        $status = $match[1];
        
        if ($status >= 400) {
            throw new Exception($response['error'] ?? 'API request failed');
        }
        
        return $response;
    }
    
    /**
     * Register a new user
     * 
     * @param string $username Username
     * @param string $password Password
     * @param string $email Email address (optional)
     * @param array $userData Additional user data (optional)
     * @return array Registration result
     */
    public function register($username, $password, $email = '', $userData = array()) {
        $result = $this->request('/auth/register', 'POST', array(
            'username' => $username,
            'password' => $password,
            'email' => $email,
            'userData' => $userData
        ));
        
        if (isset($result['token'])) {
            $this->token = $result['token'];
            
            // Save token to session if available
            if (session_status() === PHP_SESSION_ACTIVE) {
                $_SESSION['auth_token'] = $this->token;
            }
        }
        
        return $result;
    }
    
    /**
     * Login with username and password
     * 
     * @param string $username Username
     * @param string $password Password
     * @return array Login result
     */
    public function login($username, $password) {
        $result = $this->request('/auth/login', 'POST', array(
            'username' => $username,
            'password' => $password
        ));
        
        if (isset($result['token'])) {
            $this->token = $result['token'];
            
            // Save token to session if available
            if (session_status() === PHP_SESSION_ACTIVE) {
                $_SESSION['auth_token'] = $this->token;
            }
        }
        
        return $result;
    }
    
    /**
     * Verify the current token
     * 
     * @return array Verification result
     */
    public function verify() {
        if (!$this->token) {
            return array(
                'valid' => false,
                'error' => 'No token available'
            );
        }
        
        return $this->request('/auth/verify');
    }
    
    /**
     * Refresh the current token
     * 
     * @return array Refresh result
     * @throws Exception If no token is available
     */
    public function refresh() {
        if (!$this->token) {
            throw new Exception('No token available');
        }
        
        $result = $this->request('/auth/refresh', 'POST');
        
        if (isset($result['token'])) {
            $this->token = $result['token'];
            
            // Save token to session if available
            if (session_status() === PHP_SESSION_ACTIVE) {
                $_SESSION['auth_token'] = $this->token;
            }
        }
        
        return $result;
    }
    
    /**
     * Get user profile
     * 
     * @param string $userId User ID
     * @return array User profile
     */
    public function getUser($userId) {
        return $this->request('/auth/users/' . $userId);
    }
    
    /**
     * Update user profile
     * 
     * @param string $userId User ID
     * @param array $updates User profile updates
     * @return array Update result
     */
    public function updateUser($userId, $updates) {
        return $this->request('/auth/users/' . $userId, 'PUT', $updates);
    }
    
    /**
     * Delete user
     * 
     * @param string $userId User ID
     * @return array Delete result
     */
    public function deleteUser($userId) {
        return $this->request('/auth/users/' . $userId, 'DELETE');
    }
    
    /**
     * Get project stats
     * 
     * @return array Project stats
     */
    public function getStats() {
        return $this->request('/project/stats');
    }
    
    /**
     * Log out the current user
     */
    public function logout() {
        $this->token = null;
        
        // Remove token from session if available
        if (session_status() === PHP_SESSION_ACTIVE) {
            unset($_SESSION['auth_token']);
        }
    }
}

// Example usage
/*
session_start();

$auth = new AuthService('http://localhost:3000', 'your-api-key');

try {
    // Register a new user
    $result = $auth->register('johndoe', 'password123', 'john@example.com');
    echo "Register: " . json_encode($result) . "\n";
    
    // Login
    $result = $auth->login('johndoe', 'password123');
    echo "Login: " . json_encode($result) . "\n";
    
    // Verify token
    $result = $auth->verify();
    echo "Verify: " . json_encode($result) . "\n";
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
*/
