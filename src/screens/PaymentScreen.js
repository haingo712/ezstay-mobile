import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Modal,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useLanguage } from '../contexts/LanguageContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking } from 'react-native';
import { API_BASE_URL } from '../config/constants';

const PAYMENT_API_BASE = 'https://payment-api-r4zy.onrender.com';
const UTILITY_BILL_API_BASE = 'https://bill-half.onrender.com';

// Retry fetch with exponential backoff for Render cold start
const fetchWithRetry = async (url, options, maxRetries = 3) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(url, {
        ...options,
        timeout: 30000, // 30 seconds timeout
      });
      
      // If server is waking up, it might return 502/503
      if (response.status === 502 || response.status === 503) {
        console.log(`⏳ Server waking up... Retry ${i + 1}/${maxRetries}`);
        await new Promise(resolve => setTimeout(resolve, (i + 1) * 2000)); // Wait 2s, 4s, 6s
        continue;
      }
      
      return response;
    } catch (error) {
      console.log(`❌ Fetch error, retry ${i + 1}/${maxRetries}:`, error.message);
      if (i === maxRetries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, (i + 1) * 2000));
    }
  }
};

export default function PaymentScreen({ navigation }) {
  const { language } = useLanguage();
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [selectedBill, setSelectedBill] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  
  // New states for bank accounts and QR
  const [bankAccounts, setBankAccounts] = useState([]);
  const [loadingBankAccounts, setLoadingBankAccounts] = useState(false);
  const [selectedBankAccount, setSelectedBankAccount] = useState(null);
  const [showQRModal, setShowQRModal] = useState(false);
  const [qrData, setQrData] = useState(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const pollingRef = useRef(null);

  useFocusEffect(
    useCallback(() => {
      fetchBills();
    }, [])
  );

  const fetchBills = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = await AsyncStorage.getItem('authToken');
      
      // Use direct UtilityBillAPI URL with retry for cold start
      const url = `${UTILITY_BILL_API_BASE}/api/UtilityBills/tenant?$orderby=CreatedAt desc`;
      console.log('📜 Fetching bills from:', url);
      console.log('🔑 Token:', token ? token.substring(0, 20) + '...' : 'Missing');

      const response = await fetchWithRetry(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      console.log('📜 Response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('📜 Bills API response:', data);
        // API returns { value: [...] } or direct array
        const billList = data.value || data || [];
        console.log('📜 Bills count:', Array.isArray(billList) ? billList.length : 0);
        setBills(Array.isArray(billList) ? billList : []);
      } else {
        const errorText = await response.text();
        console.log('❌ Error response:', response.status, errorText);
        // If 404 or no bills, just show empty
        if (response.status === 404) {
          setBills([]);
        } else {
          throw new Error(`Failed to load bills: ${response.status}`);
        }
      }
    } catch (err) {
      console.error('Error fetching bills:', err);
      setError(language === 'vi' ? 'Không thể tải danh sách hóa đơn' : 'Failed to load bills');
      setBills([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchBills();
    setRefreshing(false);
  };

  const formatCurrency = (amount) => {
    if (!amount && amount !== 0) return '0 ₫';
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(amount);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString(language === 'vi' ? 'vi-VN' : 'en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  };

  const getBillStatus = (bill) => {
    const status = bill.status || bill.Status || 'Unknown';
    const statusMap = {
      'Pending': { text: language === 'vi' ? 'Chờ thanh toán' : 'Pending', color: '#f59e0b', icon: 'time-outline' },
      'Paid': { text: language === 'vi' ? 'Đã thanh toán' : 'Paid', color: '#16a34a', icon: 'checkmark-circle' },
      'Overdue': { text: language === 'vi' ? 'Quá hạn' : 'Overdue', color: '#dc2626', icon: 'alert-circle' },
      'Cancelled': { text: language === 'vi' ? 'Đã hủy' : 'Cancelled', color: '#6b7280', icon: 'close-circle' },
    };
    return statusMap[status] || { text: status, color: '#6b7280', icon: 'help-circle' };
  };

  const getBillType = (bill) => {
    const type = bill.billType || bill.BillType || 'Monthly';
    const typeMap = {
      'Monthly': { text: language === 'vi' ? 'Hàng tháng' : 'Monthly', icon: 'calendar-outline' },
      'Deposit': { text: language === 'vi' ? 'Tiền cọc' : 'Deposit', icon: 'wallet-outline' },
      'Utility': { text: language === 'vi' ? 'Tiện ích' : 'Utility', icon: 'flash-outline' },
    };
    return typeMap[type] || { text: type, icon: 'document-outline' };
  };

  const openBillDetail = (bill) => {
    setSelectedBill(bill);
    setShowDetailModal(true);
  };

  const openPaymentOptions = async (bill) => {
    setSelectedBill(bill);
    setSelectedBankAccount(null);
    setQrData(null);
    setPaymentSuccess(false);
    setBankAccounts([]);
    
    // Load owner's bank accounts
    await loadOwnerBankAccounts(bill);
    setShowPaymentModal(true);
  };

  // Load bank accounts from owner
  const loadOwnerBankAccounts = async (bill) => {
    try {
      setLoadingBankAccounts(true);
      const token = await AsyncStorage.getItem('authToken');
      let ownerId = bill.ownerId || bill.OwnerId;
      
      // If ownerId not in bill, try to fetch bill details
      if (!ownerId) {
        console.log('⚠️ No ownerId in bill, fetching bill details...');
        const billId = bill.id || bill.Id || bill.billId || bill.BillId;
        
        try {
          const detailResponse = await fetchWithRetry(`${UTILITY_BILL_API_BASE}/api/UtilityBills/${billId}`, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            }
          });
          
          if (detailResponse.ok) {
            const detailData = await detailResponse.json();
            console.log('📜 Bill details:', detailData);
            ownerId = detailData.ownerId || detailData.OwnerId;
          }
        } catch (err) {
          console.error('Error fetching bill details:', err);
        }
      }
      
      if (!ownerId) {
        console.log('⚠️ No ownerId found in bill');
        setBankAccounts([]);
        return;
      }

      console.log('🏦 Loading bank accounts for owner:', ownerId);
      const url = `${PAYMENT_API_BASE}/api/Bank/bank-account/owner/${ownerId}/active`;
      
      const response = await fetchWithRetry(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });

      console.log('🏦 Bank accounts response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('🏦 Bank accounts:', data);
        // API returns array directly or { data: [...] } or { value: [...] }
        const accounts = data.value || data.data || data || [];
        setBankAccounts(Array.isArray(accounts) ? accounts : []);
        
        // Auto-select first account
        if (accounts.length > 0) {
          setSelectedBankAccount(accounts[0]);
        }
      } else {
        console.log('❌ Failed to load bank accounts:', response.status);
        setBankAccounts([]);
      }
    } catch (error) {
      console.error('Error loading bank accounts:', error);
      setBankAccounts([]);
    } finally {
      setLoadingBankAccounts(false);
    }
  };

  // Generate QR code from Payment API
  const handlePayment = async () => {
    if (!selectedBill || !selectedBankAccount) {
      Alert.alert(
        language === 'vi' ? 'Lỗi' : 'Error',
        language === 'vi' ? 'Vui lòng chọn tài khoản ngân hàng' : 'Please select a bank account'
      );
      return;
    }

    try {
      setProcessingPayment(true);
      const token = await AsyncStorage.getItem('authToken');
      
      const billId = selectedBill.id || selectedBill.Id || selectedBill.billId || selectedBill.BillId;
      const amount = selectedBill.totalAmount || selectedBill.TotalAmount || 0;
      const bankAccountId = selectedBankAccount.id || selectedBankAccount.Id;
      
      // Remove dashes from billId for description
      const description = String(billId).replace(/-/g, '');
      
      console.log('💳 Generating QR for bank account:', bankAccountId);
      console.log('💳 Amount:', amount, 'Description:', description);
      
      const url = `${PAYMENT_API_BASE}/api/Bank/bank-account/${bankAccountId}/qr?amount=${amount}&description=${description}`;
      
      const response = await fetchWithRetry(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });

      console.log('💳 QR response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('💳 QR data:', data);
        
        // Get QR code URL from response
        const qrCodeUrl = data.qrCodeUrl || data.qrDataURL || data.imageQR || data.qrCode || data.data?.qrCodeUrl;
        
        if (qrCodeUrl) {
          setQrData({
            billId: billId,
            amount: amount,
            bankName: selectedBankAccount.bankName || selectedBankAccount.BankName || 'Bank',
            accountNumber: selectedBankAccount.accountNumber || selectedBankAccount.AccountNumber,
            accountName: selectedBankAccount.accountHolderName || selectedBankAccount.accountName || selectedBankAccount.AccountName || 'N/A',
            transactionContent: description,
            qrCodeUrl: qrCodeUrl
          });
          
          setShowPaymentModal(false);
          setShowQRModal(true);
          
          // Start polling for payment status
          startPaymentPolling(billId);
        } else {
          throw new Error('No QR code URL in response');
        }
      } else {
        const errorText = await response.text();
        console.log('❌ QR generation failed:', errorText);
        throw new Error('Failed to generate QR code');
      }
    } catch (error) {
      console.error('Payment error:', error);
      Alert.alert(
        language === 'vi' ? 'Lỗi' : 'Error',
        language === 'vi' ? 'Không thể tạo mã QR thanh toán. Vui lòng thử lại.' : 'Cannot generate payment QR. Please try again.'
      );
    } finally {
      setProcessingPayment(false);
    }
  };

  // Start polling for payment status
  const startPaymentPolling = (billId) => {
    console.log('🔄 Starting payment status polling for bill:', billId);
    
    // Clear any existing polling
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
    }
    
    pollingRef.current = setInterval(async () => {
      try {
        console.log('🔍 Checking bill payment status...');
        const token = await AsyncStorage.getItem('authToken');
        
        const response = await fetch(`${UTILITY_BILL_API_BASE}/api/UtilityBills/${billId}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          }
        });

        if (response.ok) {
          const updatedBill = await response.json();
          console.log('💳 Bill status:', updatedBill.status || updatedBill.Status);
          
          const status = updatedBill.status || updatedBill.Status;
          
          if (status === 'Paid') {
            console.log('✅ Payment confirmed!');
            clearInterval(pollingRef.current);
            pollingRef.current = null;
            
            setPaymentSuccess(true);
            
            // Refresh bills list
            fetchBills();
            
            // Show success alert
            
          }
        }
      } catch (err) {
        console.error('Error checking payment status:', err);
      }
    }, 3000); // Check every 3 seconds

    // Stop polling after 10 minutes
    setTimeout(() => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
        console.log('⏱️ Polling timeout - stopped after 10 minutes');
      }
    }, 600000);
  };

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, []);

  const renderBillCard = (bill) => {
    const billId = bill.id || bill.Id || bill.billId || bill.BillId;
    const amount = bill.totalAmount || bill.TotalAmount || 0;
    const status = getBillStatus(bill);
    const type = getBillType(bill);
    const roomName = bill.roomName || bill.RoomName || bill.room?.name || 'N/A';
    const houseName = bill.boardingHouseName || bill.BoardingHouseName || bill.boardingHouse?.name || '';
    const dueDate = bill.dueDate || bill.DueDate;
    const isPending = (bill.status || bill.Status) === 'Pending';

    return (
      <TouchableOpacity
        key={billId}
        style={styles.billCard}
        onPress={() => openBillDetail(bill)}
        activeOpacity={0.7}
      >
        {/* Header */}
        <View style={styles.cardHeader}>
          <View style={styles.typeContainer}>
            <Ionicons name={type.icon} size={18} color="#3b82f6" />
            <Text style={styles.typeText}>{type.text}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: status.color + '15' }]}>
            <Ionicons name={status.icon} size={14} color={status.color} />
            <Text style={[styles.statusText, { color: status.color }]}>
              {status.text}
            </Text>
          </View>
        </View>

        {/* Room Info */}
        <View style={styles.roomInfo}>
          <Ionicons name="home-outline" size={16} color="#6b7280" />
          <Text style={styles.roomText} numberOfLines={1}>
            {roomName}{houseName ? ` - ${houseName}` : ''}
          </Text>
        </View>

        {/* Amount */}
        <Text style={styles.amount}>{formatCurrency(amount)}</Text>

        {/* Footer */}
        <View style={styles.cardFooter}>
          <View style={styles.footerItem}>
            <Ionicons name="calendar-outline" size={14} color="#6b7280" />
            <Text style={styles.footerText}>
              {language === 'vi' ? 'Hạn: ' : 'Due: '}{formatDate(dueDate)}
            </Text>
          </View>
          
          {isPending && (
            <TouchableOpacity 
              style={styles.payButton}
              onPress={(e) => {
                e.stopPropagation();
                openPaymentOptions(bill);
              }}
            >
              <Ionicons name="card-outline" size={16} color="#fff" />
              <Text style={styles.payButtonText}>
                {language === 'vi' ? 'Thanh toán' : 'Pay Now'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderDetailModal = () => {
    if (!selectedBill) return null;

    const billId = selectedBill.id || selectedBill.Id || selectedBill.billId || selectedBill.BillId;
    const amount = selectedBill.totalAmount || selectedBill.TotalAmount || 0;
    const status = getBillStatus(selectedBill);
    const type = getBillType(selectedBill);
    const roomName = selectedBill.roomName || selectedBill.RoomName || 'N/A';
    const houseName = selectedBill.boardingHouseName || selectedBill.BoardingHouseName || '';
    const dueDate = selectedBill.dueDate || selectedBill.DueDate;
    const createdAt = selectedBill.createdAt || selectedBill.CreatedAt;
    const electricityUsage = selectedBill.electricityUsage || selectedBill.ElectricityUsage || 0;
    const waterUsage = selectedBill.waterUsage || selectedBill.WaterUsage || 0;
    const electricityPrice = selectedBill.electricityPrice || selectedBill.ElectricityPrice || 0;
    const waterPrice = selectedBill.waterPrice || selectedBill.WaterPrice || 0;
    const rentAmount = selectedBill.rentAmount || selectedBill.RentAmount || 0;
    const isPending = (selectedBill.status || selectedBill.Status) === 'Pending';

    return (
      <Modal
        visible={showDetailModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowDetailModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {language === 'vi' ? 'Chi tiết hóa đơn' : 'Bill Details'}
              </Text>
              <TouchableOpacity onPress={() => setShowDetailModal(false)}>
                <Ionicons name="close" size={24} color="#6b7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
              {/* Status Banner */}
              <View style={[styles.statusBanner, { backgroundColor: status.color + '15' }]}>
                <Ionicons name={status.icon} size={32} color={status.color} />
                <Text style={[styles.statusBannerText, { color: status.color }]}>
                  {status.text}
                </Text>
              </View>

              {/* Amount */}
              <Text style={styles.modalAmount}>{formatCurrency(amount)}</Text>

              {/* Details */}
              <View style={styles.detailsList}>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>
                    {language === 'vi' ? 'Mã hóa đơn' : 'Bill ID'}
                  </Text>
                  <Text style={styles.detailValue}>{billId}</Text>
                </View>

                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>
                    {language === 'vi' ? 'Loại' : 'Type'}
                  </Text>
                  <Text style={styles.detailValue}>{type.text}</Text>
                </View>

                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>
                    {language === 'vi' ? 'Phòng' : 'Room'}
                  </Text>
                  <Text style={styles.detailValue}>{roomName}</Text>
                </View>

                {houseName && (
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>
                      {language === 'vi' ? 'Nhà trọ' : 'House'}
                    </Text>
                    <Text style={styles.detailValue}>{houseName}</Text>
                  </View>
                )}

                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>
                    {language === 'vi' ? 'Ngày tạo' : 'Created'}
                  </Text>
                  <Text style={styles.detailValue}>{formatDate(createdAt)}</Text>
                </View>

                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>
                    {language === 'vi' ? 'Hạn thanh toán' : 'Due Date'}
                  </Text>
                  <Text style={styles.detailValue}>{formatDate(dueDate)}</Text>
                </View>

                {/* Cost breakdown */}
                <View style={styles.breakdownSection}>
                  <Text style={styles.breakdownTitle}>
                    {language === 'vi' ? 'Chi tiết chi phí' : 'Cost Breakdown'}
                  </Text>
                  
                  {rentAmount > 0 && (
                    <View style={styles.breakdownItem}>
                      <Text style={styles.breakdownLabel}>
                        {language === 'vi' ? 'Tiền phòng' : 'Rent'}
                      </Text>
                      <Text style={styles.breakdownValue}>{formatCurrency(rentAmount)}</Text>
                    </View>
                  )}

                  {electricityUsage > 0 && (
                    <View style={styles.breakdownItem}>
                      <Text style={styles.breakdownLabel}>
                        {language === 'vi' ? `Điện (${electricityUsage} kWh)` : `Electricity (${electricityUsage} kWh)`}
                      </Text>
                      <Text style={styles.breakdownValue}>{formatCurrency(electricityUsage * electricityPrice)}</Text>
                    </View>
                  )}

                  {waterUsage > 0 && (
                    <View style={styles.breakdownItem}>
                      <Text style={styles.breakdownLabel}>
                        {language === 'vi' ? `Nước (${waterUsage} m³)` : `Water (${waterUsage} m³)`}
                      </Text>
                      <Text style={styles.breakdownValue}>{formatCurrency(waterUsage * waterPrice)}</Text>
                    </View>
                  )}
                </View>
              </View>
            </ScrollView>

            {/* Actions */}
            {isPending && (
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.actionButton, styles.primaryButton]}
                  onPress={() => {
                    setShowDetailModal(false);
                    openPaymentOptions(selectedBill);
                  }}
                >
                  <Ionicons name="card-outline" size={20} color="#fff" />
                  <Text style={[styles.actionButtonText, styles.primaryButtonText]}>
                    {language === 'vi' ? 'Thanh toán ngay' : 'Pay Now'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    );
  };

  const renderPaymentModal = () => {
    if (!selectedBill) return null;

    const amount = selectedBill.totalAmount || selectedBill.TotalAmount || 0;
    const billId = selectedBill.id || selectedBill.Id || selectedBill.billId || selectedBill.BillId;

    return (
      <Modal
        visible={showPaymentModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowPaymentModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.paymentModalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {language === 'vi' ? 'Thanh toán hóa đơn' : 'Pay Bill'}
              </Text>
              <TouchableOpacity onPress={() => setShowPaymentModal(false)}>
                <Ionicons name="close" size={24} color="#6b7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.paymentOptions}>
              {/* Amount Summary */}
              <View style={styles.paymentSummary}>
                <Text style={styles.paymentLabel}>
                  {language === 'vi' ? 'Số tiền thanh toán' : 'Payment Amount'}
                </Text>
                <Text style={styles.paymentAmount}>{formatCurrency(amount)}</Text>
                <Text style={styles.paymentBillId}>
                  {language === 'vi' ? 'Mã HĐ: ' : 'Bill ID: '}{String(billId).substring(0, 8)}...
                </Text>
              </View>

              {/* Bank Account Selection */}
              <Text style={styles.sectionTitle}>
                {language === 'vi' ? 'Chọn tài khoản ngân hàng' : 'Select Bank Account'}
              </Text>
              
              {loadingBankAccounts ? (
                <View style={styles.loadingBanksContainer}>
                  <ActivityIndicator size="small" color="#3b82f6" />
                  <Text style={styles.loadingBanksText}>
                    {language === 'vi' ? 'Đang tải...' : 'Loading...'}
                  </Text>
                </View>
              ) : bankAccounts.length === 0 ? (
                <View style={styles.noBanksContainer}>
                  <Ionicons name="card-outline" size={48} color="#9ca3af" />
                  <Text style={styles.noBanksText}>
                    {language === 'vi' 
                      ? 'Chủ trọ chưa thiết lập tài khoản ngân hàng'
                      : 'Owner has not set up bank account'}
                  </Text>
                  <Text style={styles.noBanksSubtext}>
                    {language === 'vi' 
                      ? 'Vui lòng liên hệ chủ trọ để thanh toán'
                      : 'Please contact owner for payment'}
                  </Text>
                </View>
              ) : (
                <View style={styles.bankAccountsList}>
                  {bankAccounts.map((account, index) => {
                    const accountId = account.id || account.Id;
                    const isSelected = selectedBankAccount?.id === accountId || selectedBankAccount?.Id === accountId;
                    
                    return (
                      <TouchableOpacity
                        key={accountId || index}
                        style={[
                          styles.bankAccountItem,
                          isSelected && styles.bankAccountItemSelected
                        ]}
                        onPress={() => setSelectedBankAccount(account)}
                      >
                        <View style={styles.bankAccountContent}>
                          <View style={[
                            styles.bankAccountIcon,
                            isSelected && styles.bankAccountIconSelected
                          ]}>
                            <Ionicons 
                              name="card" 
                              size={24} 
                              color={isSelected ? '#fff' : '#3b82f6'} 
                            />
                          </View>
                          <View style={styles.bankAccountInfo}>
                            <Text style={[
                              styles.bankAccountName,
                              isSelected && styles.bankAccountNameSelected
                            ]}>
                              {account.bankName || account.BankName || 'Bank'}
                            </Text>
                            <Text style={styles.bankAccountNumber}>
                              {account.accountNumber || account.AccountNumber}
                            </Text>
                            <Text style={styles.bankAccountHolder}>
                              {account.accountHolderName || account.accountName || account.AccountName || ''}
                            </Text>
                          </View>
                        </View>
                        {isSelected && (
                          <View style={styles.selectedCheck}>
                            <Ionicons name="checkmark-circle" size={24} color="#10b981" />
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              {/* Payment Button */}
              {bankAccounts.length > 0 && (
                <TouchableOpacity
                  style={[
                    styles.payNowButton,
                    (!selectedBankAccount || processingPayment) && styles.payNowButtonDisabled
                  ]}
                  onPress={handlePayment}
                  disabled={!selectedBankAccount || processingPayment}
                >
                  {processingPayment ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <>
                      <Ionicons name="qr-code-outline" size={20} color="#fff" />
                      <Text style={styles.payNowButtonText}>
                        {language === 'vi' ? 'Tạo mã QR thanh toán' : 'Generate Payment QR'}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              )}

              {/* Security Note */}
              <View style={styles.securityNote}>
                <Ionicons name="shield-checkmark-outline" size={16} color="#6b7280" />
                <Text style={styles.securityNoteText}>
                  {language === 'vi' 
                    ? 'Thanh toán an toàn qua mã QR VietQR'
                    : 'Secure payment via VietQR code'}
                </Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  // QR Code Modal
  const renderQRModal = () => {
    if (!qrData) return null;

    return (
      <Modal
        visible={showQRModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => {
          if (pollingRef.current) {
            clearInterval(pollingRef.current);
            pollingRef.current = null;
          }
          setShowQRModal(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.qrModalContainer}>
            {paymentSuccess ? (
              // Success View
              <View style={styles.successContainer}>
                <View style={styles.successIcon}>
                  <Ionicons name="checkmark-circle" size={80} color="#10b981" />
                </View>
                <Text style={styles.successTitle}>
                  {language === 'vi' ? 'Thanh toán thành công!' : 'Payment Successful!'}
                </Text>
                <Text style={styles.successAmount}>{formatCurrency(qrData.amount)}</Text>
                <TouchableOpacity
                  style={styles.successButton}
                  onPress={() => {
                    setShowQRModal(false);
                    setPaymentSuccess(false);
                  }}
                >
                  <Text style={styles.successButtonText}>
                    {language === 'vi' ? 'Đóng' : 'Close'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              // QR Code View
              <>
                <View style={styles.qrHeader}>
                  <Text style={styles.qrTitle}>
                    {language === 'vi' ? 'Quét mã QR để thanh toán' : 'Scan QR Code to Pay'}
                  </Text>
                  <TouchableOpacity 
                    onPress={() => {
                      if (pollingRef.current) {
                        clearInterval(pollingRef.current);
                        pollingRef.current = null;
                      }
                      setShowQRModal(false);
                    }}
                  >
                    <Ionicons name="close" size={24} color="#6b7280" />
                  </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={styles.qrContent}>
                  {/* QR Code Image */}
                  <View style={styles.qrImageContainer}>
                    <Image
                      source={{ uri: qrData.qrCodeUrl }}
                      style={styles.qrImage}
                      resizeMode="contain"
                    />
                  </View>

                  {/* Amount */}
                  <View style={styles.qrAmountContainer}>
                    <Text style={styles.qrAmountLabel}>
                      {language === 'vi' ? 'Số tiền' : 'Amount'}
                    </Text>
                    <Text style={styles.qrAmount}>{formatCurrency(qrData.amount)}</Text>
                  </View>

                  {/* Bank Details */}
                  <View style={styles.qrDetails}>
                    <View style={styles.qrDetailItem}>
                      <Text style={styles.qrDetailLabel}>
                        {language === 'vi' ? 'Ngân hàng' : 'Bank'}
                      </Text>
                      <Text style={styles.qrDetailValue}>{qrData.bankName}</Text>
                    </View>
                    <View style={styles.qrDetailItem}>
                      <Text style={styles.qrDetailLabel}>
                        {language === 'vi' ? 'Số tài khoản' : 'Account Number'}
                      </Text>
                      <Text style={styles.qrDetailValue}>{qrData.accountNumber}</Text>
                    </View>
                    <View style={styles.qrDetailItem}>
                      <Text style={styles.qrDetailLabel}>
                        {language === 'vi' ? 'Chủ tài khoản' : 'Account Name'}
                      </Text>
                      <Text style={styles.qrDetailValue}>{qrData.accountName}</Text>
                    </View>
                    <View style={[styles.qrDetailItem, styles.qrReferenceItem]}>
                      <Text style={styles.qrReferenceLabel}>
                        {language === 'vi' ? 'Nội dung CK' : 'Reference'}
                      </Text>
                      <Text style={styles.qrReferenceValue}>{qrData.transactionContent}</Text>
                    </View>
                  </View>

                  {/* Instructions */}
                  <View style={styles.qrInstructions}>
                    <Text style={styles.qrInstructionsTitle}>
                      {language === 'vi' ? 'Hướng dẫn' : 'Instructions'}
                    </Text>
                    <Text style={styles.qrInstructionsText}>
                      {language === 'vi' 
                        ? '1. Mở ứng dụng ngân hàng\n2. Chọn quét mã QR\n3. Quét mã QR ở trên\n4. Xác nhận thanh toán'
                        : '1. Open banking app\n2. Select QR scan\n3. Scan the QR above\n4. Confirm payment'}
                    </Text>
                  </View>

                  
                </ScrollView>

                {/* Back Button */}
                <View style={styles.qrActions}>
                  <TouchableOpacity
                    style={styles.qrBackButton}
                    onPress={() => {
                      if (pollingRef.current) {
                        clearInterval(pollingRef.current);
                        pollingRef.current = null;
                      }
                      setShowQRModal(false);
                    }}
                  >
                    <Text style={styles.qrBackButtonText}>
                      {language === 'vi' ? 'Quay lại' : 'Back'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    );
  };

  // Stats calculation
  const pendingBills = bills.filter(b => (b.status || b.Status) === 'Pending');
  const paidBills = bills.filter(b => (b.status || b.Status) === 'Paid');
  const totalPending = pendingBills.reduce((sum, b) => sum + (b.totalAmount || b.TotalAmount || 0), 0);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingText}>
          {language === 'vi' ? 'Đang tải...' : 'Loading...'}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Summary Card */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryMain}>
          <Text style={styles.summaryLabel}>
            {language === 'vi' ? 'Cần thanh toán' : 'To Pay'}
          </Text>
          <Text style={styles.summaryAmount}>{formatCurrency(totalPending)}</Text>
        </View>
        <View style={styles.summaryStats}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{pendingBills.length}</Text>
            <Text style={styles.statLabel}>
              {language === 'vi' ? 'Chờ TT' : 'Pending'}
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{paidBills.length}</Text>
            <Text style={styles.statLabel}>
              {language === 'vi' ? 'Đã TT' : 'Paid'}
            </Text>
          </View>
        </View>
      </View>

      {/* Quick Actions */}
      <TouchableOpacity 
        style={styles.historyButton}
        onPress={() => navigation.navigate('PaymentHistory')}
      >
        <Ionicons name="time-outline" size={20} color="#3b82f6" />
        <Text style={styles.historyButtonText}>
          {language === 'vi' ? 'Xem lịch sử thanh toán' : 'View Payment History'}
        </Text>
        <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
      </TouchableOpacity>

      {/* Bills List */}
      <ScrollView
        style={styles.billsList}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {error ? (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle-outline" size={48} color="#dc2626" />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={fetchBills}>
              <Text style={styles.retryText}>
                {language === 'vi' ? 'Thử lại' : 'Retry'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : bills.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="receipt-outline" size={64} color="#d1d5db" />
            <Text style={styles.emptyTitle}>
              {language === 'vi' ? 'Chưa có hóa đơn' : 'No Bills'}
            </Text>
            <Text style={styles.emptyDesc}>
              {language === 'vi' 
                ? 'Các hóa đơn tiền phòng sẽ hiển thị ở đây'
                : 'Your room bills will appear here'}
            </Text>
          </View>
        ) : (
          <>
            {/* Pending Bills Section */}
            {pendingBills.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionHeader}>
                  {language === 'vi' ? '⏳ Chờ thanh toán' : '⏳ Pending Payment'}
                </Text>
                {pendingBills.map(bill => renderBillCard(bill))}
              </View>
            )}

            {/* Paid Bills Section */}
            {paidBills.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionHeader}>
                  {language === 'vi' ? '✅ Đã thanh toán' : '✅ Paid'}
                </Text>
                {paidBills.map(bill => renderBillCard(bill))}
              </View>
            )}
          </>
        )}
        
        {/* Bottom spacing */}
        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Modals */}
      {renderDetailModal()}
      {renderPaymentModal()}
      {renderQRModal()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6b7280',
  },
  summaryCard: {
    backgroundColor: '#3b82f6',
    margin: 16,
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  summaryMain: {
    flex: 1,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#bfdbfe',
    marginBottom: 4,
  },
  summaryAmount: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
  },
  summaryStats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  statItem: {
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  statLabel: {
    fontSize: 12,
    color: '#bfdbfe',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  historyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 14,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  historyButtonText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: '#3b82f6',
    marginLeft: 10,
  },
  billsList: {
    flex: 1,
    paddingHorizontal: 16,
  },
  section: {
    marginBottom: 16,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
    marginTop: 8,
  },
  billCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  typeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  typeText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#3b82f6',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  roomInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  roomText: {
    fontSize: 14,
    color: '#6b7280',
    flex: 1,
  },
  amount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  footerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerText: {
    fontSize: 13,
    color: '#6b7280',
  },
  payButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3b82f6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  payButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
  },
  paymentModalContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  modalContent: {
    padding: 20,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
  },
  statusBannerText: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalAmount: {
    fontSize: 32,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 24,
  },
  detailsList: {
    gap: 12,
  },
  detailItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  detailLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  breakdownSection: {
    marginTop: 16,
    padding: 16,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
  },
  breakdownTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  breakdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  breakdownLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  breakdownValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  modalActions: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  primaryButton: {
    backgroundColor: '#3b82f6',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  primaryButtonText: {
    color: '#fff',
  },
  // Payment Modal
  paymentOptions: {
    padding: 20,
  },
  paymentSummary: {
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 24,
  },
  paymentLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  paymentAmount: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginVertical: 4,
  },
  paymentBillId: {
    fontSize: 13,
    color: '#9ca3af',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
    marginTop: 8,
  },
  bankGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  bankItem: {
    width: '30%',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  bankIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  bankName: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
    textAlign: 'center',
  },
  otherPaymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 12,
  },
  paymentOptionIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  paymentOptionInfo: {
    flex: 1,
  },
  paymentOptionName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  paymentOptionDesc: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Error & Empty states
  errorContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  errorText: {
    fontSize: 16,
    color: '#dc2626',
    marginTop: 12,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: '#3b82f6',
    borderRadius: 8,
  },
  retryText: {
    color: '#fff',
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
  },
  emptyDesc: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 8,
    textAlign: 'center',
  },
  // Bank Accounts Styles
  loadingBanksContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  loadingBanksText: {
    fontSize: 14,
    color: '#6b7280',
  },
  noBanksContainer: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    marginBottom: 16,
  },
  noBanksText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#374151',
    marginTop: 12,
    textAlign: 'center',
  },
  noBanksSubtext: {
    fontSize: 13,
    color: '#9ca3af',
    marginTop: 4,
    textAlign: 'center',
  },
  bankAccountsList: {
    gap: 12,
    marginBottom: 20,
  },
  bankAccountItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e5e7eb',
  },
  bankAccountItemSelected: {
    borderColor: '#3b82f6',
    backgroundColor: '#eff6ff',
  },
  bankAccountContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  bankAccountIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  bankAccountIconSelected: {
    backgroundColor: '#3b82f6',
  },
  bankAccountInfo: {
    flex: 1,
  },
  bankAccountName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  bankAccountNameSelected: {
    color: '#1d4ed8',
  },
  bankAccountNumber: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
    fontFamily: 'monospace',
  },
  bankAccountHolder: {
    fontSize: 13,
    color: '#9ca3af',
    marginTop: 2,
  },
  selectedCheck: {
    marginLeft: 8,
  },
  payNowButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: '#10b981',
    borderRadius: 12,
    gap: 8,
    marginTop: 8,
  },
  payNowButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  payNowButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 16,
  },
  securityNoteText: {
    fontSize: 12,
    color: '#6b7280',
  },
  // QR Modal Styles
  qrModalContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '95%',
    flex: 1,
  },
  qrHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  qrTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  qrContent: {
    padding: 20,
    alignItems: 'center',
  },
  qrImageContainer: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginBottom: 20,
  },
  qrImage: {
    width: 250,
    height: 250,
  },
  qrAmountContainer: {
    backgroundColor: '#10b981',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
    width: '100%',
  },
  qrAmountLabel: {
    fontSize: 12,
    color: '#d1fae5',
    marginBottom: 4,
  },
  qrAmount: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
  },
  qrDetails: {
    width: '100%',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  qrDetailItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  qrDetailLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  qrDetailValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  qrReferenceItem: {
    backgroundColor: '#fef3c7',
    marginTop: 8,
    padding: 12,
    borderRadius: 8,
    borderBottomWidth: 0,
  },
  qrReferenceLabel: {
    fontSize: 14,
    color: '#92400e',
    fontWeight: '500',
  },
  qrReferenceValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#92400e',
    fontFamily: 'monospace',
  },
  qrInstructions: {
    width: '100%',
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  qrInstructionsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1d4ed8',
    marginBottom: 8,
  },
  qrInstructionsText: {
    fontSize: 13,
    color: '#1e40af',
    lineHeight: 22,
  },
  pollingStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: '#ecfdf5',
    borderRadius: 8,
    width: '100%',
  },
  pollingText: {
    fontSize: 13,
    color: '#059669',
  },
  qrActions: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  qrBackButton: {
    padding: 14,
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    alignItems: 'center',
  },
  qrBackButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
  },
  // Success Styles
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  successIcon: {
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#10b981',
    marginBottom: 12,
  },
  successAmount: {
    fontSize: 32,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 32,
  },
  successButton: {
    paddingHorizontal: 48,
    paddingVertical: 14,
    backgroundColor: '#10b981',
    borderRadius: 12,
  },
  successButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
