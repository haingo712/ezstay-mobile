import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import contractService from '../services/contractService';
import otpService from '../services/otpService';
import imageService from '../services/imageService';
import UserContractCard from '../components/contracts/UserContractCard';
import SignatureModal from '../components/contracts/SignatureModal';
import ContractDetailModal from '../components/contracts/ContractDetailModal';
import { useAuth } from '../contexts/AuthContext';

/**
 * UserContractsScreen - Màn hình quản lý hợp đồng cho User (Người thuê)
 * Features:
 * - Xem danh sách hợp đồng của mình
 * - Xem chi tiết hợp đồng
 * - Ký hợp đồng với xác thực OTP
 */
export default function UserContractsScreen({ navigation }) {
  const { user } = useAuth();
  
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Selected contract for actions
  const [selectedContract, setSelectedContract] = useState(null);
  
  // Modal states
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showSignatureModal, setShowSignatureModal] = useState(false);

  // Load contracts when screen is focused
  useFocusEffect(
    useCallback(() => {
      loadContracts();
    }, [])
  );

  const loadContracts = async () => {
    try {
      setLoading(true);
      const data = await contractService.getMyContracts();
      console.log('📋 My contracts loaded:', data.length);
      if (data.length > 0) {
        console.log('📄 Sample contract:', JSON.stringify(data[0], null, 2));
      }
      setContracts(data);
    } catch (error) {
      console.error('Error loading contracts:', error);
      Alert.alert('Lỗi', 'Không thể tải danh sách hợp đồng');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadContracts();
    setRefreshing(false);
  };

  // ===== Action Handlers =====
  
  const handleView = (contract) => {
    setSelectedContract(contract);
    setShowDetailModal(true);
  };

  const handleSign = (contract) => {
    // Kiểm tra xem user đã ký chưa
    const tenantSignature = contract.tenantSignature || contract.TenantSignature;
    if (tenantSignature) {
      Alert.alert('Thông báo', 'Bạn đã ký hợp đồng này rồi');
      return;
    }
    
    setSelectedContract(contract);
    setShowSignatureModal(true);
  };

  // ===== Signature Modal Handlers =====

  const handleSendOtp = async (contract, email) => {
    const contractId = contract?.id || contract?.Id;
    console.log('📧 Sending OTP for contract:', contractId);
    console.log('📧 Email:', email);
    return await otpService.sendContractOtp(contractId, email);
  };

  const handleVerifyOtp = async (contract, otpId, otpCode, signatureBase64) => {
    const contractId = contract?.id || contract?.Id;
    console.log('🔐 Verifying OTP for contract:', contractId);

    // Step 1: Verify OTP
    const verifyResult = await otpService.verifyContractOtp(otpId, otpCode);
    console.log('✅ OTP verify result:', verifyResult);
    
    if (!verifyResult || !verifyResult.success) {
      throw new Error(verifyResult?.message || 'Mã OTP không đúng');
    }

    // Step 2: Upload signature image to get URL
    console.log('📤 Uploading signature image...');
    let signatureUrl;
    try {
      signatureUrl = await imageService.uploadSignatureFromBase64(signatureBase64);
      console.log('✅ Signature uploaded, URL:', signatureUrl);
    } catch (uploadError) {
      console.error('❌ Error uploading signature:', uploadError);
      throw new Error('Không thể tải lên chữ ký. Vui lòng thử lại!');
    }

    // Step 3: Sign contract with signature URL
    console.log('✍️ Signing contract with signature URL...');
    await contractService.signContract(contractId, signatureUrl);
    console.log('✅ Contract signed successfully');
  };

  const handleSignatureComplete = async () => {
    await loadContracts();
  };

  // ===== Render Functions =====

  const renderContractCard = ({ item }) => (
    <UserContractCard
      contract={item}
      onView={() => handleView(item)}
      onSign={() => handleSign(item)}
    />
  );

  const renderEmptyList = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="document-text-outline" size={80} color="#DDD" />
      <Text style={styles.emptyTitle}>Chưa có hợp đồng</Text>
      <Text style={styles.emptySubtitle}>
        Bạn chưa có hợp đồng thuê trọ nào.{'\n'}
        Hãy liên hệ chủ nhà để tạo hợp đồng.
      </Text>
    </View>
  );

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Đang tải hợp đồng...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header Stats */}
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{contracts.length}</Text>
          <Text style={styles.statLabel}>Tổng hợp đồng</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>
            {contracts.filter(c => {
              const status = c.contractStatus !== undefined ? c.contractStatus : c.ContractStatus;
              return status === 1;
            }).length}
          </Text>
          <Text style={styles.statLabel}>Đang hiệu lực</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>
            {contracts.filter(c => {
              const status = c.contractStatus !== undefined ? c.contractStatus : c.ContractStatus;
              const tenantSig = c.tenantSignature || c.TenantSignature;
              return status === 0 && !tenantSig;
            }).length}
          </Text>
          <Text style={styles.statLabel}>Chờ ký</Text>
        </View>
      </View>

      {/* Contract List */}
      <FlatList
        data={contracts}
        keyExtractor={(item) => (item.id || item.Id || Math.random()).toString()}
        renderItem={renderContractCard}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#007AFF']}
          />
        }
        ListEmptyComponent={renderEmptyList}
      />

      {/* Contract Detail Modal */}
      <ContractDetailModal
        visible={showDetailModal}
        contract={selectedContract}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedContract(null);
        }}
      />

      {/* Signature Modal */}
      <SignatureModal
        visible={showSignatureModal}
        contract={selectedContract}
        userEmail={user?.email || user?.Email || ''}
        onClose={() => {
          setShowSignatureModal(false);
          setSelectedContract(null);
        }}
        onSendOtp={handleSendOtp}
        onVerifyOtp={handleVerifyOtp}
        onSignatureComplete={handleSignatureComplete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    paddingVertical: 15,
    paddingHorizontal: 20,
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    backgroundColor: '#EEE',
    marginHorizontal: 10,
  },
  listContent: {
    padding: 15,
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 50,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 10,
    textAlign: 'center',
    lineHeight: 20,
  },
});
