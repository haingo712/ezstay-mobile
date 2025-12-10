import React, { useState, useEffect, useCallback } from 'react';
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
  Linking,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useLanguage } from '../contexts/LanguageContext';
import paymentService from '../services/paymentService';

export default function PaymentHistoryScreen({ navigation }) {
  const { t, language } = useLanguage();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [qrUrl, setQrUrl] = useState('');

  useFocusEffect(
    useCallback(() => {
      fetchPayments();
    }, [])
  );

  const fetchPayments = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await paymentService.getPaymentHistory();
      setPayments(data);
    } catch (err) {
      console.error('Error fetching payments:', err);
      setError(language === 'vi' ? 'Không thể tải lịch sử thanh toán' : 'Failed to load payment history');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchPayments();
    setRefreshing(false);
  };

  const openPaymentDetail = (payment) => {
    setSelectedPayment(payment);
    setShowDetailModal(true);
  };

  const handleShowQR = (payment) => {
    // Generate QR for this payment (example: re-pay or view payment QR)
    const url = paymentService.generateVietQRUrl({
      bankCode: payment.gateway || payment.Gateway || 'MB',
      accountNumber: payment.accountNumber || payment.AccountNumber || '',
      amount: payment.transferAmount || payment.TransferAmount || 0,
      description: payment.content || payment.Content || '',
      accountName: ''
    });
    setQrUrl(url);
    setShowQRModal(true);
  };

  const handleOpenBankApp = async (payment) => {
    try {
      await paymentService.openBankingApp({
        bankCode: payment.gateway || payment.Gateway || 'MB',
        accountNumber: payment.accountNumber || payment.AccountNumber || '',
        amount: payment.transferAmount || payment.TransferAmount || 0,
        description: payment.content || payment.Content || '',
        accountName: ''
      });
    } catch (error) {
      Alert.alert(
        language === 'vi' ? 'Lỗi' : 'Error',
        language === 'vi' ? 'Không thể mở ứng dụng ngân hàng' : 'Cannot open banking app'
      );
    }
  };

  const renderPaymentCard = (payment) => {
    const transactionId = payment.transactionId || payment.TransactionId || 'N/A';
    const transactionDate = payment.transactionDate || payment.TransactionDate;
    const amount = payment.transferAmount || payment.TransferAmount || 0;
    const content = payment.content || payment.Content || '';
    const gateway = payment.gateway || payment.Gateway || 'Bank';
    const transferType = payment.transferType || payment.TransferType || 'out';
    const accountNumber = payment.accountNumber || payment.AccountNumber || '';

    const gatewayInfo = paymentService.getGatewayInfo(gateway);
    const transferStatus = paymentService.getTransferStatus(transferType, language);

    return (
      <TouchableOpacity
        key={transactionId}
        style={styles.paymentCard}
        onPress={() => openPaymentDetail(payment)}
        activeOpacity={0.7}
      >
        {/* Header */}
        <View style={styles.cardHeader}>
          <View style={[styles.bankBadge, { backgroundColor: gatewayInfo.color + '20' }]}>
            <Ionicons name={gatewayInfo.icon} size={20} color={gatewayInfo.color} />
            <Text style={[styles.bankName, { color: gatewayInfo.color }]}>
              {gatewayInfo.label}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: transferStatus.color + '15' }]}>
            <Ionicons name={transferStatus.icon} size={14} color={transferStatus.color} />
            <Text style={[styles.statusText, { color: transferStatus.color }]}>
              {transferStatus.text}
            </Text>
          </View>
        </View>

        {/* Amount - From user perspective: 'in' = paid out = minus, 'out' = received = plus */}
        <Text style={[styles.amount, { color: transferType === 'in' ? '#dc2626' : '#16a34a' }]}>
          {transferType === 'in' ? '-' : '+'}{paymentService.formatCurrency(amount)}
        </Text>

        {/* Content */}
        <Text style={styles.content} numberOfLines={2}>
          {content || (language === 'vi' ? 'Không có nội dung' : 'No content')}
        </Text>

        {/* Footer */}
        <View style={styles.cardFooter}>
          <View style={styles.footerItem}>
            <Ionicons name="calendar-outline" size={14} color="#6b7280" />
            <Text style={styles.footerText}>
              {paymentService.formatDate(transactionDate, language)}
            </Text>
          </View>
          <View style={styles.footerItem}>
            <Ionicons name="card-outline" size={14} color="#6b7280" />
            <Text style={styles.footerText}>
              {accountNumber ? `****${accountNumber.slice(-4)}` : 'N/A'}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderDetailModal = () => {
    if (!selectedPayment) return null;

    const transactionId = selectedPayment.transactionId || selectedPayment.TransactionId || 'N/A';
    const transactionDate = selectedPayment.transactionDate || selectedPayment.TransactionDate;
    const amount = selectedPayment.transferAmount || selectedPayment.TransferAmount || 0;
    const content = selectedPayment.content || selectedPayment.Content || '';
    const gateway = selectedPayment.gateway || selectedPayment.Gateway || 'Bank';
    const transferType = selectedPayment.transferType || selectedPayment.TransferType || 'out';
    const accountNumber = selectedPayment.accountNumber || selectedPayment.AccountNumber || '';
    const referenceNumber = selectedPayment.referenceNumber || selectedPayment.ReferenceNumber || '';

    const gatewayInfo = paymentService.getGatewayInfo(gateway);
    const transferStatus = paymentService.getTransferStatus(transferType, language);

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
                {language === 'vi' ? 'Chi tiết giao dịch' : 'Transaction Details'}
              </Text>
              <TouchableOpacity onPress={() => setShowDetailModal(false)}>
                <Ionicons name="close" size={24} color="#6b7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
              {/* Status Banner */}
              <View style={[styles.statusBanner, { backgroundColor: transferStatus.color + '15' }]}>
                <Ionicons name={transferStatus.icon} size={32} color={transferStatus.color} />
                <Text style={[styles.statusBannerText, { color: transferStatus.color }]}>
                  {transferStatus.text}
                </Text>
              </View>

              {/* Amount - From user perspective: 'in' = paid out = minus, 'out' = received = plus */}
              <Text style={[styles.modalAmount, { color: transferType === 'in' ? '#dc2626' : '#16a34a' }]}>
                {transferType === 'in' ? '-' : '+'}{paymentService.formatCurrency(amount)}
              </Text>

              {/* Details List */}
              <View style={styles.detailsList}>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>
                    {language === 'vi' ? 'Mã giao dịch' : 'Transaction ID'}
                  </Text>
                  <Text style={styles.detailValue}>{transactionId}</Text>
                </View>

                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>
                    {language === 'vi' ? 'Thời gian' : 'Date & Time'}
                  </Text>
                  <Text style={styles.detailValue}>
                    {paymentService.formatDate(transactionDate, language)}
                  </Text>
                </View>

                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>
                    {language === 'vi' ? 'Ngân hàng' : 'Bank'}
                  </Text>
                  <View style={styles.bankInfo}>
                    <View style={[styles.bankDot, { backgroundColor: gatewayInfo.color }]} />
                    <Text style={styles.detailValue}>{gatewayInfo.label}</Text>
                  </View>
                </View>

                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>
                    {language === 'vi' ? 'Số tài khoản' : 'Account Number'}
                  </Text>
                  <Text style={styles.detailValue}>{accountNumber || 'N/A'}</Text>
                </View>

                {referenceNumber && (
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>
                      {language === 'vi' ? 'Số tham chiếu' : 'Reference'}
                    </Text>
                    <Text style={styles.detailValue}>{referenceNumber}</Text>
                  </View>
                )}

                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>
                    {language === 'vi' ? 'Nội dung' : 'Content'}
                  </Text>
                  <Text style={styles.detailValueContent}>{content || 'N/A'}</Text>
                </View>
              </View>
            </ScrollView>

            {/* Actions */}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => handleShowQR(selectedPayment)}
              >
                <Ionicons name="qr-code-outline" size={20} color="#3b82f6" />
                <Text style={styles.actionButtonText}>
                  {language === 'vi' ? 'Xem QR' : 'View QR'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: '#16a34a15', borderColor: '#16a34a' }]}
                onPress={() => {
                  setShowDetailModal(false);
                  handleOpenBankApp(selectedPayment);
                }}
              >
                <Ionicons name="wallet-outline" size={20} color="#16a34a" />
                <Text style={[styles.actionButtonText, { color: '#16a34a' }]}>
                  {language === 'vi' ? 'Mở App Bank' : 'Open Bank App'}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.actionButton, styles.primaryButton]}
                onPress={() => {
                  setShowDetailModal(false);
                }}
              >
                <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
                <Text style={[styles.actionButtonText, styles.primaryButtonText]}>
                  {language === 'vi' ? 'Đóng' : 'Close'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  const renderQRModal = () => (
    <Modal
      visible={showQRModal}
      animationType="fade"
      transparent={true}
      onRequestClose={() => setShowQRModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.qrModalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {language === 'vi' ? 'Mã QR thanh toán' : 'Payment QR Code'}
            </Text>
            <TouchableOpacity onPress={() => setShowQRModal(false)}>
              <Ionicons name="close" size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>

          <View style={styles.qrContainer}>
            {qrUrl ? (
              <Image
                source={{ uri: qrUrl }}
                style={styles.qrImage}
                resizeMode="contain"
              />
            ) : (
              <ActivityIndicator size="large" color="#3b82f6" />
            )}
          </View>

          <Text style={styles.qrHint}>
            {language === 'vi' 
              ? 'Quét mã QR bằng ứng dụng ngân hàng để thanh toán'
              : 'Scan this QR code with your banking app to pay'}
          </Text>

          <TouchableOpacity
            style={[styles.actionButton, styles.primaryButton, { marginTop: 16, alignSelf: 'center', paddingHorizontal: 32 }]}
            onPress={() => setShowQRModal(false)}
          >
            <Text style={[styles.actionButtonText, styles.primaryButtonText]}>
              {language === 'vi' ? 'Đóng' : 'Close'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  if (loading && payments.length === 0) {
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
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {language === 'vi' ? 'Lịch sử thanh toán' : 'Payment History'}
        </Text>
        <TouchableOpacity 
          style={styles.refreshButton}
          onPress={onRefresh}
        >
          <Ionicons name="refresh-outline" size={24} color="#3b82f6" />
        </TouchableOpacity>
      </View>

      {/* Summary Card */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryItem}>
          <Ionicons name="receipt-outline" size={24} color="#3b82f6" />
          <Text style={styles.summaryValue}>{payments.length}</Text>
          <Text style={styles.summaryLabel}>
            {language === 'vi' ? 'Giao dịch' : 'Transactions'}
          </Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Ionicons name="arrow-up-circle-outline" size={24} color="#dc2626" />
          <Text style={styles.summaryValue}>
            {payments.filter(p => (p.transferType || p.TransferType) === 'in').length}
          </Text>
          <Text style={styles.summaryLabel}>
            {language === 'vi' ? 'Đã trả' : 'Paid'}
          </Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Ionicons name="arrow-down-circle-outline" size={24} color="#16a34a" />
          <Text style={styles.summaryValue}>
            {payments.filter(p => (p.transferType || p.TransferType) === 'out').length}
          </Text>
          <Text style={styles.summaryLabel}>
            {language === 'vi' ? 'Nhận' : 'Received'}
          </Text>
        </View>
      </View>

      {/* Payments List */}
      <ScrollView
        style={styles.paymentsList}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {error ? (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle-outline" size={48} color="#ef4444" />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={fetchPayments}>
              <Text style={styles.retryButtonText}>
                {language === 'vi' ? 'Thử lại' : 'Retry'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : payments.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="wallet-outline" size={64} color="#d1d5db" />
            <Text style={styles.emptyTitle}>
              {language === 'vi' ? 'Chưa có giao dịch' : 'No Transactions'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {language === 'vi' 
                ? 'Lịch sử thanh toán sẽ hiển thị ở đây'
                : 'Your payment history will appear here'}
            </Text>
          </View>
        ) : (
          <>
            {payments.map(payment => renderPaymentCard(payment))}
            <View style={{ height: 20 }} />
          </>
        )}
      </ScrollView>

      {/* Modals */}
      {renderDetailModal()}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingTop: 50,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  refreshButton: {
    padding: 8,
  },
  summaryCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginTop: 8,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  summaryDivider: {
    width: 1,
    backgroundColor: '#e5e7eb',
    marginHorizontal: 8,
  },
  paymentsList: {
    flex: 1,
    padding: 16,
  },
  paymentCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  bankBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
  },
  bankName: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '500',
    marginLeft: 4,
  },
  amount: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
  content: {
    fontSize: 14,
    color: '#4b5563',
    marginBottom: 12,
    lineHeight: 20,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    paddingTop: 12,
  },
  footerItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#6b7280',
    marginLeft: 4,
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
  emptySubtitle: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 8,
    textAlign: 'center',
  },
  errorContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    marginTop: 12,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#3b82f6',
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  modalContent: {
    padding: 16,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  statusBannerText: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  modalAmount: {
    fontSize: 32,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 24,
  },
  detailsList: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
  },
  detailItem: {
    marginBottom: 16,
  },
  detailLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 15,
    color: '#111827',
    fontWeight: '500',
  },
  detailValueContent: {
    fontSize: 14,
    color: '#4b5563',
    lineHeight: 20,
  },
  bankInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bankDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  modalActions: {
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3b82f6',
    marginLeft: 6,
  },
  primaryButton: {
    backgroundColor: '#3b82f6',
  },
  primaryButtonText: {
    color: '#fff',
  },
  // QR Modal
  qrModalContainer: {
    backgroundColor: '#fff',
    margin: 24,
    borderRadius: 24,
    padding: 16,
    alignSelf: 'center',
    width: '90%',
  },
  qrContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  qrImage: {
    width: 280,
    height: 280,
  },
  qrHint: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    paddingHorizontal: 16,
  },
});
