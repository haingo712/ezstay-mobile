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
   * Send OTP for contract signing with timeout and retry
   * Backend: POST /api/Mail/send-otp/{contractId}?email={email}
   * Returns: { success: boolean, message: string, otpId: guid }
   */
  async sendContractOtp(contractId, email, retries = 2) {
    const authHeader = await this.getAuthHeader();
    console.log('📧 Sending OTP to:', email);
    console.log('📝 Contract ID:', contractId);

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        console.log(`🔄 Attempt ${attempt}/${retries}...`);

        // Add timeout to fetch request
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

        const response = await fetch(
          `${this.apiUrl}/send-otp/${contractId}?email=${encodeURIComponent(email)}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...authHeader,
            },
            signal: controller.signal,
          }
        );

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`HTTP ${response.status}: ${errorText}`);
        }

        const data = await response.json();
        console.log('✅ OTP sent successfully:', data);
        return data;
      } catch (error) {
        console.error(`❌ Attempt ${attempt} failed:`, error.message);

        // If this is the last attempt, throw the error
        if (attempt === retries) {
          if (error.name === 'AbortError') {
            throw new Error('Yêu cầu gửi OTP quá lâu. Vui lòng kiểm tra kết nối mạng và thử lại.');
          }
          if (error.message.includes('MongoDB') || error.message.includes('EndOfStreamException')) {
            throw new Error('Lỗi kết nối server. Vui lòng thử lại sau vài giây.');
          }
          throw new Error(`Không thể gửi OTP: ${error.message}`);
        }

        // Wait before retry (exponential backoff)
        const waitTime = Math.min(1000 * Math.pow(2, attempt - 1), 5000);
        console.log(`⏳ Waiting ${waitTime}ms before retry...`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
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
