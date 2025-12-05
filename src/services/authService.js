import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Authentication Service for EZStay Mobile App
 * Handles login, logout, token management
 */
class AuthService {
  constructor() {
    // Use dynamic API URL from constants
    // In development: http://10.0.47.162:7001
    // In production: https://api.ezstay.com
    const { API_BASE_URL } = require('../config/constants');
    this.apiUrl = `${API_BASE_URL}/api/Auth`;
  }

  /**
   * Login user with email/phone and password
   * @param {Object} credentials - { email, password }
   * @returns {Promise<Object>} - { success, message, token, user }
   */
  async login(credentials) {
    try {
      console.log('🔑 Logging in user:', credentials.email);
      console.log('🌐 API URL:', this.apiUrl);
      console.log('📡 Full URL:', `${this.apiUrl}/login`);
      console.log('📤 Request body:', JSON.stringify({
        Email: credentials.email,
        Password: credentials.password,
      }));

      const response = await fetch(`${this.apiUrl}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          Email: credentials.email, // Can be email or phone number
          Password: credentials.password,
        }),
      });

      console.log('✅ Response received:', response.status, response.statusText);
      const data = await response.json();
      console.log('📥 Login response:', data);

      // Check both PascalCase (C#) and camelCase naming conventions
      const success = data.Success || data.success;
      const token = data.Token || data.token;
      const message = data.Message || data.message;

      if (response.ok && (success || token)) {
        // Store auth token in AsyncStorage
        if (token) {
          console.log('💾 Storing auth token...');
          await AsyncStorage.setItem('authToken', token);
          await AsyncStorage.setItem('userEmail', credentials.email);
        }

        // Get user info after login
        const user = await this.getUserInfo();
        console.log('✅ Login successful, user info:', user);

        return {
          success: true,
          message: message || 'Login successful!',
          token: token,
          user: user,
        };
      } else {
        console.log('❌ Login failed:', message);
        return {
          success: false,
          message: message || 'Login failed. Please check your credentials.',
        };
      }
    } catch (error) {
      console.error('💥 Login error:', error);
      console.error('💥 Error name:', error.name);
      console.error('💥 Error message:', error.message);
      console.error('💥 Error stack:', error.stack);
      
      // More detailed error info
      if (error.message.includes('Network request failed')) {
        console.error('🔴 Network Error Details:');
        console.error('   - Cannot reach backend server');
        console.error('   - Check if backend is running on port 7001');
        console.error('   - Trying URL:', this.apiUrl);
        console.error('   - For Android Emulator, backend must listen on 0.0.0.0:7001');
      }
      
      return {
        success: false,
        message: 'Network error. Please check your connection and ensure backend is running.',
      };
    }
  }

  /**
   * Register new user
   * @param {Object} userData - { fullName, email, phone, password }
   * @returns {Promise<Object>} - { success, message }
   */
  async register(userData) {
    try {
      console.log('🚀 Registering user:', userData.email);

      const response = await fetch(`${this.apiUrl}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          FullName: userData.fullName,
          Email: userData.email,
          Phone: userData.phone,
          Password: userData.password,
        }),
      });

      const data = await response.json();
      console.log('📥 Registration response:', data);

      if (response.ok) {
        return {
          success: data.success || true,
          message: data.message || 'Registration successful! Please check your email for OTP.',
        };
      } else {
        return {
          success: false,
          message: data.message || 'Registration failed. Please try again.',
        };
      }
    } catch (error) {
      console.error('💥 Registration error:', error);
      return {
        success: false,
        message: 'Network error. Please try again.',
      };
    }
  }

  /**
   * Get current user information from backend
   * @returns {Promise<Object|null>} User object or null
   */
  async getUserInfo() {
    try {
      const token = await AsyncStorage.getItem('authToken');
      
      if (!token) {
        console.log('⚠️ No token found');
        return null;
      }
      // So we MUST decode JWT first to get the role
      const tokenPayload = this.decodeJWT(token);
      if (!tokenPayload) {
        console.log('❌ Failed to decode JWT token');
        return null;
      }

      console.log('🔍 Decoded JWT payload:', tokenPayload);

      // Extract role from JWT (backend uses Microsoft claim format)
      const roleFromJWT = tokenPayload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role']
                    || tokenPayload.role;
      const userIdFromJWT = tokenPayload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] 
                    || tokenPayload.nameid 
                    || tokenPayload.sub;

      console.log('🔍 Role from JWT:', roleFromJWT);
      console.log('🔍 UserId from JWT:', userIdFromJWT);

      const { API_BASE_URL } = require('../config/constants');
      
      // Try AccountAPI to get additional profile info (but it doesn't have role!)
      try {
        const response = await fetch(`${API_BASE_URL}/api/Profile/Profile`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          console.log('👤 User profile fetched from AccountAPI:', data);

          // Combine profile data with role from JWT
          const userInfo = {
            userId: data.userId || data.UserId || userIdFromJWT,
            fullName: data.fullName || data.FullName,
            email: data.email || data.Email,
            phoneNumber: data.phoneNumber || data.PhoneNumber || data.phone || data.Phone,
            address: data.address || data.Address,
            role: (roleFromJWT || '').trim(), // ✅ Use role from JWT, NOT from profile API
            avatarUrl: data.avatarUrl || data.AvatarUrl || data.avatar || data.Avatar,
          };

          console.log('👤 Final userInfo (with role from JWT):', userInfo);
          console.log('👤 Final role value:', userInfo.role);

          await AsyncStorage.setItem('userInfo', JSON.stringify(userInfo));
          // Only store if values exist (avoid storing undefined)
          if (userInfo.role) await AsyncStorage.setItem('userRole', userInfo.role);
          if (userInfo.userId) await AsyncStorage.setItem('userId', userInfo.userId);

          return userInfo;
        }
      } catch (profileError) {
        console.log('⚠️ Failed to fetch profile from AccountAPI:', profileError.message);
      }
      
      // Fallback: Use JWT data only
      console.log('📋 Using JWT data only (no profile API)');
      
      const userInfo = {
        userId: userIdFromJWT,
        fullName: tokenPayload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name']
                || tokenPayload.unique_name 
                || tokenPayload.name,
        email: tokenPayload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress']
                || tokenPayload.email,
        role: (roleFromJWT || '').trim(),
      };
      
      console.log('👤 User info from JWT only:', userInfo);
      console.log('👤 Final role from JWT:', userInfo.role);
      
      // Only store if values exist (avoid storing undefined)
      if (userInfo.userId) await AsyncStorage.setItem('userId', userInfo.userId);
      if (userInfo.role) await AsyncStorage.setItem('userRole', userInfo.role);
      await AsyncStorage.setItem('userInfo', JSON.stringify(userInfo));
      
      return userInfo;
        
    } catch (error) {
      console.error('💥 Error fetching user info:', error);
      
      // Last resort: try to decode token
      try {
        const token = await AsyncStorage.getItem('authToken');
        if (token) {
          const tokenPayload = this.decodeJWT(token);
          if (tokenPayload) {
            console.log('🔍 Decoded JWT payload (fallback):', tokenPayload);
            
            const rawRole = tokenPayload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role']
                      || tokenPayload.role;
            console.log('🔍 Raw role from JWT (fallback):', rawRole);
            
            const userInfo = {
              userId: tokenPayload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] 
                      || tokenPayload.nameid 
                      || tokenPayload.sub,
              fullName: tokenPayload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name']
                      || tokenPayload.unique_name 
                      || tokenPayload.name,
              email: tokenPayload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress']
                      || tokenPayload.email,
              role: (rawRole || '').trim(),
            };
            
            console.log('👤 User info from JWT (fallback):', userInfo);
            console.log('👤 Final role from JWT (fallback):', userInfo.role);
            return userInfo;
          }
        }
      } catch (decodeError) {
        console.error('💥 Error decoding token:', decodeError);
      }
      
      return null;
    }
  }

  /**
   * Decode JWT token to extract payload
   * @param {string} token - JWT token
   * @returns {Object|null} Decoded payload or null
   */
  decodeJWT(token) {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        console.error('Invalid JWT format');
        return null;
      }

      // Decode base64 payload
      const payload = parts[1];
      const decoded = atob(payload);
      return JSON.parse(decoded);
    } catch (error) {
      console.error('Error decoding JWT:', error);
      return null;
    }
  }

  /**
   * Logout user - clear all stored data
   */
  async logout() {
    try {
      console.log('🚪 Logging out...');
      
      // Clear all auth-related data
      await AsyncStorage.multiRemove([
        'authToken',
        'userEmail',
        'userInfo',
        'userRole',
        'userId',
      ]);
      
      console.log('✅ Logout successful');
    } catch (error) {
      console.error('💥 Logout error:', error);
    }
  }

  /**
   * Check if user is authenticated
   * @returns {Promise<boolean>}
   */
  async isAuthenticated() {
    try {
      const token = await AsyncStorage.getItem('authToken');
      return !!token;
    } catch (error) {
      console.error('Error checking auth status:', error);
      return false;
    }
  }

  /**
   * Get stored auth token
   * @returns {Promise<string|null>}
   */
  async getToken() {
    try {
      return await AsyncStorage.getItem('authToken');
    } catch (error) {
      console.error('Error getting token:', error);
      return null;
    }
  }

  /**
   * Save auth token to storage
   * @param {string} token - JWT token to save
   * @returns {Promise<void>}
   */
  async saveToken(token) {
    try {
      console.log('💾 Saving auth token...');
      await AsyncStorage.setItem('authToken', token);
      console.log('✅ Token saved successfully');
    } catch (error) {
      console.error('Error saving token:', error);
      throw error;
    }
  }

  /**
   * Get cached user info from local storage
   * @returns {Promise<Object|null>}
   */
  async getCachedUserInfo() {
    try {
      const userInfoString = await AsyncStorage.getItem('userInfo');
      return userInfoString ? JSON.parse(userInfoString) : null;
    } catch (error) {
      console.error('Error getting cached user info:', error);
      return null;
    }
  }

  /**
   * Cache user info to local storage
   * @param {Object} userInfo - User data to cache
   * @returns {Promise<void>}
   */
  async cacheUserInfo(userInfo) {
    try {
      await AsyncStorage.setItem('userInfo', JSON.stringify(userInfo));
      console.log('User info cached successfully');
    } catch (error) {
      console.error('Error caching user info:', error);
    }
  }
}

export default new AuthService();
