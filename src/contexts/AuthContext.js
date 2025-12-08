import React, { createContext, useState, useContext, useEffect } from 'react';
import authService from '../services/authService';

export const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Check authentication status on app load
  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const authenticated = await authService.isAuthenticated();
      setIsAuthenticated(authenticated);

      if (authenticated) {
        // Try to get cached user info first
        const cachedUser = await authService.getCachedUserInfo();
        if (cachedUser) {
          console.log('✅ [AuthContext] Loaded cached user:', cachedUser);
          console.log('✅ [AuthContext] Cached user role:', cachedUser.role);
          setUser(cachedUser);
        } else {
          // Fetch fresh user info from backend
          const userInfo = await authService.getUserInfo();
          console.log('✅ [AuthContext] Fetched fresh user:', userInfo);
          console.log('✅ [AuthContext] Fresh user role:', userInfo.role);
          setUser(userInfo);
        }
      }
    } catch (error) {
      console.error('Error checking auth status:', error);
    } finally {
      setLoading(false);
    }
  };

  const login = async (credentials) => {
    try {
      const response = await authService.login(credentials);
      
      if (response.success) {
        console.log('✅ [AuthContext] Login successful, user:', response.user);
        console.log('✅ [AuthContext] User role:', response.user?.role);
        setUser(response.user);
        setIsAuthenticated(true);
        return { success: true, message: response.message };
      } else {
        return { success: false, message: response.message };
      }
    } catch (error) {
      console.error('Login error in context:', error);
      return { success: false, message: 'An error occurred during login' };
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
      setUser(null);
      setIsAuthenticated(false);
    } catch (error) {
      console.error('Logout error in context:', error);
    }
  };

  const register = async (userData) => {
    try {
      const response = await authService.register(userData);
      return response;
    } catch (error) {
      console.error('Register error in context:', error);
      return { success: false, message: 'An error occurred during registration' };
    }
  };

  const updateUser = async (updatedUserData) => {
    try {
      // Update user in state
      setUser((prevUser) => ({
        ...prevUser,
        ...updatedUserData,
      }));
      
      // Update cached user info
      await authService.cacheUserInfo({
        ...user,
        ...updatedUserData,
      });
      
      return { success: true };
    } catch (error) {
      console.error('Update user error in context:', error);
      return { success: false, message: 'An error occurred updating user data' };
    }
  };

  // Login with token (for face login, social login, etc.)
  const loginWithToken = async (token, userData = null) => {
    try {
      console.log('🔐 [AuthContext] Login with token...');
      
      // Save token using authService
      await authService.saveToken(token);
      
      // If user data is provided, use it
      if (userData) {
        console.log('✅ [AuthContext] Using provided user data:', userData);
        setUser(userData);
        await authService.cacheUserInfo(userData);
      } else {
        // Fetch user info from backend
        const userInfo = await authService.getUserInfo();
        console.log('✅ [AuthContext] Fetched user info:', userInfo);
        setUser(userInfo);
      }
      
      setIsAuthenticated(true);
      return true;
    } catch (error) {
      console.error('❌ [AuthContext] Login with token error:', error);
      return false;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated,
        login,
        loginWithToken,
        logout,
        register,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
