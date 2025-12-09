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
      
      // Add image file with proper format for React Native
      const uriParts = requestData.imageUri.split('.');
      const fileExtension = uriParts[uriParts.length - 1].toLowerCase();
      
      // Map file extension to proper MIME type
      const mimeTypes = {
        'jpg': 'image/jpeg',
        'jpeg': 'image/jpeg',
        'png': 'image/png',
        'gif': 'image/gif',
        'webp': 'image/webp',
      };
      
      const mimeType = requestData.fileType || mimeTypes[fileExtension] || 'image/jpeg';
      
      formData.append('Imageasset', {
        uri: requestData.imageUri,
        name: requestData.fileName || `owner_request_${Date.now()}.${fileExtension}`,
        type: mimeType,
      });

      console.log('📤 FormData prepared:', {
        reason: requestData.reason,
        imageUri: requestData.imageUri,
        imageFileName: requestData.fileName,
        imageType: requestData.fileType,
      });

      console.log('🌐 Sending request to:', `${this.apiUrl}/request-owner`);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

      let response;
      try {
        response = await fetch(`${this.apiUrl}/request-owner`, {
          method: 'POST',
          headers: {
            ...authHeader,
            // Don't set Content-Type for FormData - fetch handles it
          },
          body: formData,
          signal: controller.signal,
        });
        
        clearTimeout(timeoutId);
      } catch (fetchError) {
        clearTimeout(timeoutId);
        if (fetchError.name === 'AbortError') {
          throw new Error('Request timeout - Server không phản hồi sau 30 giây');
        }
        console.error('❌ Network error:', fetchError);
        throw new Error('Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.');
      }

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
   * Get all owner requests (Staff only - Pending requests)
   * @returns {Promise<Array>}
   */
  async getAllRequests() {
    try {
      console.log('📡 Fetching all owner requests...');
      
      const authHeader = await this.getAuthHeader();
      
      const response = await fetch(this.apiUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ Owner requests:', data);
      
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error('💥 Error fetching owner requests:', error);
      throw error;
    }
  }

  /**
   * Approve owner request (Staff only)
   * @param {string} requestId - Request ID
   * @returns {Promise<Object>}
   */
  async approveRequest(requestId) {
    try {
      console.log('✅ Approving request:', requestId);
      
      const authHeader = await this.getAuthHeader();
      
      const response = await fetch(`${this.apiUrl}/approve/${requestId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
      });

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
      console.log('✅ Request approved:', data);
      
      return data;
    } catch (error) {
      console.error('💥 Error approving request:', error);
      throw error;
    }
  }

  /**
   * Reject owner request (Staff only)
   * @param {string} requestId - Request ID
   * @param {string} rejectionReason - Rejection reason
   * @returns {Promise<Object>}
   */
  async rejectRequest(requestId, rejectionReason) {
    try {
      console.log('❌ Rejecting request:', requestId);
      
      const authHeader = await this.getAuthHeader();
      
      const response = await fetch(`${this.apiUrl}/reject/${requestId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
        body: JSON.stringify({ RejectionReason: rejectionReason }),
      });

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
      console.log('✅ Request rejected:', data);
      
      return data;
    } catch (error) {
      console.error('💥 Error rejecting request:', error);
      throw error;
    }
  }
}

export default new OwnerRequestService();
