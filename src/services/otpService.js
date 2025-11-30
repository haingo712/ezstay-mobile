import { API_BASE_URL } from '../config/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * OTP Service for Mobile App
 */
class OtpService {
  constructor() {
    this.apiUrl = `${API_BASE_URL}/api/Mail`;
  }

  async getAuthHeader() {
    const token = await AsyncStorage.getItem('authToken');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  }

  /**
   * Send OTP for contract signing
   * Backend: POST /api/Mail/send-otp/{contractId}?email={email}
   * Returns: { success: boolean, message: string, otpId: guid }
   */
  async sendContractOtp(contractId, email) {
    try {
      const authHeader = await this.getAuthHeader();
      console.log('📧 Sending OTP to:', email);
      console.log('📝 Contract ID:', contractId);

      const response = await fetch(
        `${this.apiUrl}/send-otp/${contractId}?email=${encodeURIComponent(email)}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...authHeader,
          },
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to send OTP: ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ OTP sent, response:', data);
      return data;
    } catch (error) {
      console.error('Error sending OTP:', error);
      throw error;
    }
  }

  /**
   * Verify OTP code
   * Backend: PUT /api/Mail/verify-otp/{otpId}
   * Body: { Otp: "123456" }
   * Returns: { success: boolean, message: string }
   */
  async verifyContractOtp(otpId, otpCode) {
    try {
      const authHeader = await this.getAuthHeader();
      console.log('🔑 Verifying OTP:', otpCode);
      console.log('🆔 OTP ID:', otpId);

      const response = await fetch(`${this.apiUrl}/verify-otp/${otpId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
        body: JSON.stringify({ Otp: otpCode }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to verify OTP: ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ OTP verified:', data);
      return data;
    } catch (error) {
      console.error('Error verifying OTP:', error);
      throw error;
    }
  }
}

export default new OtpService();
