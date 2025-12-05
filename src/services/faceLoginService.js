import { API_BASE_URL } from '../config/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Face Login Service for Mobile App
 * Handles face recognition authentication using backend API
 * Backend connects to Python Face Recognition API (DeepFace)
 */
class FaceLoginService {
  constructor() {
    this.apiUrl = `${API_BASE_URL}/api/FaceLogin`;
  }

  async getAuthHeader() {
    const token = await AsyncStorage.getItem('authToken');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  }

  /**
   * Login with face image
   * Backend: POST /api/FaceLogin/login
   * Body: { faceImage: "base64 string" }
   * Returns: { success, token, user, message }
   */
  async loginWithFace(imageBase64) {
    try {
      console.log('🔍 Attempting face login...');
      console.log('📸 Image length:', imageBase64?.length);

      const response = await fetch(`${this.apiUrl}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          faceImage: imageBase64
        }),
      });

      console.log('📥 Response status:', response.status);

      const data = await response.json();
      console.log('📦 Response data:', JSON.stringify(data, null, 2));

      if (!response.ok) {
        throw new Error(data.message || 'Face login failed');
      }

      return data;
    } catch (error) {
      console.error('❌ Face login error:', error);
      throw error;
    }
  }

  /**
   * Register face for current authenticated user
   * Backend: POST /api/FaceLogin/register-face
   * Body: { faceImage: "base64 string", label?: "string" }
   * Returns: { success, message, faceId }
   */
  async registerFace(imageBase64, label = null) {
    try {
      console.log('📸 Registering face...');
      
      const authHeader = await this.getAuthHeader();
      if (!authHeader.Authorization) {
        throw new Error('Bạn cần đăng nhập để đăng ký khuôn mặt');
      }

      const payload = { faceImage: imageBase64 };
      if (label) {
        payload.label = label;
      }

      const response = await fetch(`${this.apiUrl}/register-face`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
        body: JSON.stringify(payload),
      });

      console.log('📥 Response status:', response.status);

      const data = await response.json();
      console.log('📦 Response data:', JSON.stringify(data, null, 2));

      if (!response.ok) {
        throw new Error(data.message || 'Face registration failed');
      }

      return data;
    } catch (error) {
      console.error('❌ Face registration error:', error);
      throw error;
    }
  }

  /**
   * Verify face for current authenticated user
   * Backend: POST /api/FaceLogin/verify-face
   * Body: { faceImage: "base64 string" }
   * Returns: { success, isMatch, similarity, message }
   */
  async verifyFace(imageBase64) {
    try {
      console.log('🔍 Verifying face...');
      
      const authHeader = await this.getAuthHeader();
      if (!authHeader.Authorization) {
        throw new Error('Bạn cần đăng nhập để xác thực khuôn mặt');
      }

      const response = await fetch(`${this.apiUrl}/verify-face`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
        body: JSON.stringify({
          faceImage: imageBase64
        }),
      });

      console.log('📥 Response status:', response.status);

      const data = await response.json();
      console.log('📦 Response data:', JSON.stringify(data, null, 2));

      if (!response.ok) {
        throw new Error(data.message || 'Face verification failed');
      }

      return data;
    } catch (error) {
      console.error('❌ Face verification error:', error);
      throw error;
    }
  }

  /**
   * Get all registered faces for current user
   * Backend: GET /api/FaceLogin/my-faces
   * Returns: { success, faces: [{ id, label, createdAt }] }
   */
  async getMyFaces() {
    try {
      console.log('📋 Getting registered faces...');
      
      const authHeader = await this.getAuthHeader();
      if (!authHeader.Authorization) {
        throw new Error('Bạn cần đăng nhập để xem khuôn mặt đã đăng ký');
      }

      const response = await fetch(`${this.apiUrl}/my-faces`, {
        method: 'GET',
        headers: {
          ...authHeader,
        },
      });

      console.log('📥 Response status:', response.status);

      const data = await response.json();
      console.log('📦 Response data:', JSON.stringify(data, null, 2));

      if (!response.ok) {
        throw new Error(data.message || 'Failed to get faces');
      }

      return data;
    } catch (error) {
      console.error('❌ Get faces error:', error);
      throw error;
    }
  }

  /**
   * Delete a registered face
   * Backend: DELETE /api/FaceLogin/delete-face/{faceId}
   * Returns: { success, message }
   */
  async deleteFace(faceId) {
    try {
      console.log('🗑️ Deleting face:', faceId);
      
      const authHeader = await this.getAuthHeader();
      if (!authHeader.Authorization) {
        throw new Error('Bạn cần đăng nhập để xóa khuôn mặt');
      }

      const response = await fetch(`${this.apiUrl}/delete-face/${faceId}`, {
        method: 'DELETE',
        headers: {
          ...authHeader,
        },
      });

      console.log('📥 Response status:', response.status);

      const data = await response.json();
      console.log('📦 Response data:', JSON.stringify(data, null, 2));

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete face');
      }

      return data;
    } catch (error) {
      console.error('❌ Delete face error:', error);
      throw error;
    }
  }

  /**
   * Utility: Convert image URI to base64
   * For React Native camera/image picker results
   */
  async imageUriToBase64(uri) {
    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64data = reader.result;
          resolve(base64data);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error('❌ Error converting image to base64:', error);
      throw error;
    }
  }
}

export default new FaceLoginService();
