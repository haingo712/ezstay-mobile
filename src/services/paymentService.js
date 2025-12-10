import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking, Alert, Platform } from 'react-native';

const PAYMENT_API_BASE = 'https://payment-api-r4zy.onrender.com';

class PaymentService {
  /**
   * Get payment history for current user
   * @returns {Promise<Array>} List of payment transactions
   */
  async getPaymentHistory() {
    try {
      console.log('📜 Fetching payment history...');
      const token = await AsyncStorage.getItem('authToken');
      
      const response = await fetch(`${PAYMENT_API_BASE}/api/Payment/history/user`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Payment history fetched:', data);
        
        // API returns { isSuccess, data, message }
        const payments = data.data || data || [];
        
        // Sort by latest first
        payments.sort((a, b) => 
          new Date(b.transactionDate || b.TransactionDate) - 
          new Date(a.transactionDate || a.TransactionDate)
        );
        
        return payments;
      } else {
        console.error('❌ Failed to fetch payment history:', response.status);
        throw new Error('Failed to load payment history');
      }
    } catch (error) {
      console.error('❌ Error fetching payment history:', error);
      throw error;
    }
  }

  /**
   * Get payment details by transaction ID
   * @param {string} transactionId 
   * @returns {Promise<Object>} Payment details
   */
  async getPaymentDetail(transactionId) {
    try {
      const token = await AsyncStorage.getItem('authToken');
      
      const response = await fetch(`${PAYMENT_API_BASE}/api/Payment/${transactionId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        return await response.json();
      } else {
        throw new Error('Failed to load payment details');
      }
    } catch (error) {
      console.error('Error fetching payment detail:', error);
      throw error;
    }
  }

  /**
   * Format currency to VND
   * @param {number} amount 
   * @returns {string} Formatted currency string
   */
  formatCurrency(amount) {
    if (!amount && amount !== 0) return '0 ₫';
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(amount);
  }

  /**
   * Format date to locale string
   * @param {string} dateString 
   * @param {string} language - 'vi' or 'en'
   * @returns {string} Formatted date string
   */
  formatDate(dateString, language = 'vi') {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  /**
   * Get bank/gateway info
   * @param {string} gateway 
   * @returns {Object} { label, color }
   */
  getGatewayInfo(gateway) {
    const gateways = {
      'MB': { label: 'MB Bank', color: '#1e40af', icon: 'business' },
      'VCB': { label: 'Vietcombank', color: '#16a34a', icon: 'business' },
      'TCB': { label: 'Techcombank', color: '#dc2626', icon: 'business' },
      'ACB': { label: 'ACB', color: '#1d4ed8', icon: 'business' },
      'TPB': { label: 'TPBank', color: '#7c3aed', icon: 'business' },
      'BIDV': { label: 'BIDV', color: '#0066b3', icon: 'business' },
      'VPB': { label: 'VPBank', color: '#00a651', icon: 'business' },
      'SePay': { label: 'SePay', color: '#4f46e5', icon: 'card' }
    };
    return gateways[gateway] || { label: gateway || 'Bank', color: '#6b7280', icon: 'business' };
  }

  /**
   * Generate VietQR deep link for payment
   * This opens the banking app with pre-filled payment info
   * 
   * @param {Object} params - Payment parameters
   * @param {string} params.bankCode - Bank code (MB, VCB, TCB, BIDV, VPB, ACB, TPB, etc.)
   * @param {string} params.accountNumber - Bank account number
   * @param {number} params.amount - Amount in VND
   * @param {string} params.description - Payment description/content
   * @param {string} params.accountName - Account holder name (optional)
   * @returns {string} VietQR URL
   */
  generateVietQRUrl(params) {
    const { bankCode = 'MB', accountNumber, amount, description, accountName } = params;
    
    // VietQR URL format
    // https://img.vietqr.io/image/{BANK_ID}-{ACCOUNT_NO}-{TEMPLATE}.png?amount={AMOUNT}&addInfo={INFO}&accountName={NAME}
    
    // Bank BIN codes for VietQR
    const bankBins = {
      'MB': '970422',
      'VCB': '970436',
      'TCB': '970407',
      'ACB': '970416',
      'TPB': '970423',
      'BIDV': '970418',
      'VPB': '970432',
      'AGRI': '970405',
      'SCB': '970429',
      'SHB': '970443',
      'MSB': '970426',
      'STB': '970403'
    };
    
    const bankBin = bankBins[bankCode.toUpperCase()] || bankCode;
    const encodedDescription = encodeURIComponent(description || '');
    const encodedName = encodeURIComponent(accountName || '');
    
    // Generate QR image URL
    const qrUrl = `https://img.vietqr.io/image/${bankBin}-${accountNumber}-compact2.png?amount=${amount}&addInfo=${encodedDescription}&accountName=${encodedName}`;
    
    return qrUrl;
  }

  /**
   * Open banking app with payment info using deep link
   * This attempts to open popular banking apps in Vietnam
   * 
   * @param {Object} params - Payment parameters
   * @param {string} params.bankCode - Bank code
   * @param {string} params.accountNumber - Bank account number
   * @param {number} params.amount - Amount in VND
   * @param {string} params.description - Payment description
   * @param {string} params.accountName - Account holder name
   */
  async openBankingApp(params) {
    const { bankCode = 'MB', accountNumber, amount, description, accountName } = params;
    
    // Bank app deep links / URL schemes
    const bankApps = {
      'MB': {
        android: `mbmobile://transfer?amount=${amount}&description=${encodeURIComponent(description)}&accountNo=${accountNumber}`,
        ios: `mbmobile://`,
        fallback: 'https://www.mbbank.com.vn'
      },
      'VCB': {
        android: `vietcombank://`,
        ios: `vietcombank://`,
        fallback: 'https://www.vietcombank.com.vn'
      },
      'TCB': {
        android: `techcombank://`,
        ios: `techcombank://`,
        fallback: 'https://www.techcombank.com.vn'
      },
      'BIDV': {
        android: `bidv://`,
        ios: `bidv://`,
        fallback: 'https://www.bidv.com.vn'
      },
      'ACB': {
        android: `acb://`,
        ios: `acb://`,
        fallback: 'https://www.acb.com.vn'
      },
      'TPB': {
        android: `tpbank://`,
        ios: `tpbank://`,
        fallback: 'https://www.tpb.vn'
      },
      'VPB': {
        android: `vpbank://`,
        ios: `vpbank://`,
        fallback: 'https://www.vpbank.com.vn'
      }
    };

    const bankApp = bankApps[bankCode.toUpperCase()];
    if (!bankApp) {
      // Default: Open VietQR page in browser
      const qrUrl = this.generateVietQRUrl(params);
      await Linking.openURL(qrUrl);
      return;
    }

    const deepLink = Platform.OS === 'ios' ? bankApp.ios : bankApp.android;
    
    try {
      const canOpen = await Linking.canOpenURL(deepLink);
      if (canOpen) {
        await Linking.openURL(deepLink);
      } else {
        // App not installed, open fallback URL or show QR
        Alert.alert(
          'App not installed',
          `${this.getGatewayInfo(bankCode).label} app is not installed. Would you like to view the QR code instead?`,
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'View QR', 
              onPress: () => Linking.openURL(this.generateVietQRUrl(params))
            }
          ]
        );
      }
    } catch (error) {
      console.error('Error opening banking app:', error);
      // Fallback to QR
      await Linking.openURL(this.generateVietQRUrl(params));
    }
  }

  /**
   * Create payment link with VietQR and open in browser
   * This is the simplest approach - works with all banks
   * 
   * @param {Object} params - Payment parameters
   */
  async payWithQR(params) {
    try {
      const qrUrl = this.generateVietQRUrl(params);
      console.log('🔗 Opening VietQR payment:', qrUrl);
      
      const canOpen = await Linking.canOpenURL(qrUrl);
      if (canOpen) {
        await Linking.openURL(qrUrl);
      } else {
        throw new Error('Cannot open payment link');
      }
    } catch (error) {
      console.error('Error opening payment QR:', error);
      throw error;
    }
  }

  /**
   * Get transfer status text
   * From user perspective: 'in' = money goes INTO system = user PAID = minus
   * From user perspective: 'out' = money goes OUT of system = user RECEIVED = plus
   * @param {string} transferType - 'in' or 'out'
   * @param {string} language - 'vi' or 'en'
   * @returns {Object} { text, color, icon }
   */
  getTransferStatus(transferType, language = 'vi') {
    // From user's perspective: 'in' means they paid (money left their account)
    if (transferType === 'in') {
      return {
        text: language === 'vi' ? 'Đã thanh toán' : 'Paid',
        color: '#dc2626',
        icon: 'arrow-up-circle'
      };
    } else {
      return {
        text: language === 'vi' ? 'Nhận tiền' : 'Received',
        color: '#16a34a',
        icon: 'arrow-down-circle'
      };
    }
  }
}

export default new PaymentService();
