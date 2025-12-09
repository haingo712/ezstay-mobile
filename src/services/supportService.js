import { API_BASE_URL } from '../config/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Support Service
 * Handles support requests
 */
class SupportService {
  constructor() {
    this.apiUrl = `${API_BASE_URL}/api/Support`;
  }

  /**
   * Get authorization header with JWT token
   */
  async getAuthHeader() {
    const token = await AsyncStorage.getItem('authToken');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  }

  /**
   * Create support request
   * @param {Object} supportData - { subject, description, email }
   * @returns {Promise<Object>}
   */
  async createSupportRequest(supportData) {
    try {
      console.log('📝 Creating support request...', supportData);
      
      const authHeader = await this.getAuthHeader();
      
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
        body: JSON.stringify({
          Subject: supportData.subject,
          Description: supportData.description,
          Email: supportData.email,
        }),
      });

      console.log('📥 Response status:', response.status);

      if (!response.ok) {
        let errorMessage = `HTTP error! status: ${response.status}`;
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch (e) {
          // Ignore parse error
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      console.log('✅ Support request created:', data);
      
      return data;
    } catch (error) {
      console.error('💥 Error creating support request:', error);
      throw error;
    }
  }
}

export default new SupportService();
