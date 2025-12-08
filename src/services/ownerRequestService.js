import { API_BASE_URL } from '../config/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Owner Request Service
 * Handles owner registration requests
 */
class OwnerRequestService {
  constructor() {
    this.apiUrl = `${API_BASE_URL}/api/OwnerRequest`;
  }

  /**
   * Get authorization header with JWT token
   */
  async getAuthHeader() {
    const token = await AsyncStorage.getItem('authToken');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  }

  /**
   * Submit owner registration request
   * @param {Object} requestData - { reason: string, imageUri: string, fileName: string, fileType: string }
   * @returns {Promise<Object>}
   */
  async submitOwnerRequest(requestData) {
    try {
      console.log('📝 Submitting owner request...');
      
      const authHeader = await this.getAuthHeader();
      
      // Create FormData for file upload
      const formData = new FormData();
      formData.append('Reason', requestData.reason);
      
      // Add image file
      formData.append('Imageasset', {
        uri: requestData.imageUri,
        name: requestData.fileName,
        type: requestData.fileType,
      });

      console.log('📤 FormData prepared:', {
        reason: requestData.reason,
        imageFileName: requestData.fileName,
        imageType: requestData.fileType,
      });

      const response = await fetch(`${this.apiUrl}/request-owner`, {
        method: 'POST',
        headers: {
          ...authHeader,
          // Don't set Content-Type for FormData - fetch handles it
        },
        body: formData,
      });

      console.log('📥 Response status:', response.status);

      if (!response.ok) {
        let errorMessage = `HTTP error! status: ${response.status}`;
        try {
          const errorData = await response.json();
          console.error('❌ Error response:', errorData);
          errorMessage = errorData.message || errorData.Message || errorMessage;
        } catch (e) {
          const errorText = await response.text();
          console.error('❌ Error text:', errorText);
          if (errorText) errorMessage = errorText;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      console.log('✅ Owner request submitted successfully:', data);
      
      return data;
    } catch (error) {
      console.error('💥 Error submitting owner request:', error);
      throw error;
    }
  }

  /**
   * Get my owner request status (if any)
   * @returns {Promise<Object|null>}
   */
  async getMyOwnerRequest() {
    try {
      console.log('📡 Fetching my owner request...');
      
      const authHeader = await this.getAuthHeader();
      
      const response = await fetch(`${this.apiUrl}/my-request`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
      });

      if (response.status === 404) {
        // No request found - this is normal
        console.log('ℹ️ No owner request found');
        return null;
      }

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ Owner request data:', data);
      
      return data;
    } catch (error) {
      console.error('💥 Error fetching owner request:', error);
      throw error;
    }
  }
}

export default new OwnerRequestService();
