/**
 * API Configuration for EZStay Mobile App
 * 
 * IMPORTANT: Update API_BASE_URL based on your environment:
 * 
 * 1. Android Emulator: Use http://10.0.2.2:7001
 * 2. iOS Simulator: Use http://localhost:7001
 * 3. Physical Device: Use your computer's IP address (e.g., http://192.168.1.100:7001)
 * 
 * To find your computer's IP:
 * - Windows: Run 'ipconfig' in CMD, look for IPv4 Address
 * - Mac/Linux: Run 'ifconfig' in Terminal, look for inet address
 */

import { Platform } from 'react-native';

// ====================================================================
// API Configuration - Auto-detect environment
// ====================================================================

// Priority:
// 1. Use .env if provided (for physical device)
// 2. Auto-detect for emulator/simulator
const getApiBaseUrl = () => {
  // If .env provides a URL, use it (useful for physical devices)
  if (process.env.EXPO_PUBLIC_API_BASE_URL) {
    return process.env.EXPO_PUBLIC_API_BASE_URL;
  }
  
  // Auto-detect based on platform (for emulators)
  // Using port 7001 - Docker API Gateway exposes 7001:8080
  if (Platform.OS === 'android') {
    // Android Emulator uses 10.0.2.2 to access host machine's localhost
    return 'http://10.0.2.2:7001';
  } else if (Platform.OS === 'ios') {
    // iOS Simulator can use localhost directly
    return 'http://localhost:7001';
  }
  
  // Default fallback
  return 'http://localhost:7001';
};

export const API_BASE_URL = getApiBaseUrl();

// Log for debugging
console.log('🌐 API Base URL:', API_BASE_URL);

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: `${API_BASE_URL}/api/Auth/login`,
    REGISTER: `${API_BASE_URL}/api/Auth/register`,
    VERIFY_EMAIL: `${API_BASE_URL}/api/Auth/verify-email`,
    RESEND_OTP: `${API_BASE_URL}/api/Auth/resend-otp`,
    FORGOT_PASSWORD: `${API_BASE_URL}/api/Auth/forgot-password`,
  },
  USER: {
    PROFILE: `${API_BASE_URL}/api/IdentityProfile/current`,
    UPDATE_PROFILE: `${API_BASE_URL}/api/IdentityProfile`,
  },
  BOARDING_HOUSE: {
    GET_ALL: `${API_BASE_URL}/api/BoardingHouses`,
    GET_BY_ID: (id) => `${API_BASE_URL}/api/BoardingHouses/${id}`,
    SEARCH: `${API_BASE_URL}/api/BoardingHouses/search`,
  },
};

export default {
  API_BASE_URL,
  API_ENDPOINTS,
};
