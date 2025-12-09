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
import { useLanguage } from '../contexts/LanguageContext';

/**
 * UserContractsScreen - Màn hình quản lý hợp đồng cho User (Người thuê)
 * Features:
 * - Xem danh sách hợp đồng của mình
 * - Xem chi tiết hợp đồng
 * - Ký hợp đồng với xác thực OTP
 */
export default function UserContractsScreen({ navigation }) {
  const { user } = useAuth();
  const { t } = useLanguage();
  
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Filter state
  const [selectedTab, setSelectedTab] = useState('all'); // 'all', 'active', 'pending'
  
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
      Alert.alert(t('common.error'), t('contracts.loadError'));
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
      Alert.alert(t('common.notification'), 'You have already signed this contract');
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

    // Step 2: Use base64 data URL directly as signature
    // Backend accepts base64 data URL string directly
    console.log('✍️ Signing contract with base64 signature...');
    const signatureUrl = signatureBase64; // Use base64 data URL directly
    
    // Step 3: Sign contract with signature (base64 data URL)
    await contractService.signContract(contractId, signatureUrl);
    console.log('✅ Contract signed successfully');
  };

  const handleSignatureComplete = async () => {
    await loadContracts();
  };

  // ===== Filter Functions =====

  const getFilteredContracts = () => {
    if (selectedTab === 'all') {
      return contracts;
    } else if (selectedTab === 'active') {
      // Active = đã ký đầy đủ và status = 1
      return contracts.filter(contract => {
        const status = contract.contractStatus !== undefined ? contract.contractStatus : contract.ContractStatus;
        const ownerSigned = contract.ownerSignature || contract.OwnerSignature;
        const tenantSigned = contract.tenantSignature || contract.TenantSignature;
        return status === 1 && ownerSigned && tenantSigned;
      });
    } else if (selectedTab === 'pending') {
      // Pending = chưa ký đủ (user chưa ký)
      return contracts.filter(contract => {
        const tenantSigned = contract.tenantSignature || contract.TenantSignature;
        return !tenantSigned;
      });
    }
    return contracts;
  };

  const filteredContracts = getFilteredContracts();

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
      <Text style={styles.emptyTitle}>{t('contracts.noContracts')}</Text>
      <Text style={styles.emptySubtitle}>
        {t('contracts.contactOwner')}
      </Text>
    </View>
  );

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>{t('common.loading')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Filter Tabs */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'all' && styles.tabActive]}
          onPress={() => setSelectedTab('all')}
        >
          <Text style={[styles.tabText, selectedTab === 'all' && styles.tabTextActive]}>
            {t('contracts.all')}
          </Text>
          <Text style={[styles.tabCount, selectedTab === 'all' && styles.tabCountActive]}>
            {contracts.length}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'active' && styles.tabActive]}
          onPress={() => setSelectedTab('active')}
        >
          <Text style={[styles.tabText, selectedTab === 'active' && styles.tabTextActive]}>
            {t('contracts.active')}
          </Text>
          <Text style={[styles.tabCount, selectedTab === 'active' && styles.tabCountActive]}>
            {contracts.filter(c => {
              const status = c.contractStatus !== undefined ? c.contractStatus : c.ContractStatus;
              const ownerSigned = c.ownerSignature || c.OwnerSignature;
              const tenantSigned = c.tenantSignature || c.TenantSignature;
              return status === 1 && ownerSigned && tenantSigned;
            }).length}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'pending' && styles.tabActive]}
          onPress={() => setSelectedTab('pending')}
        >
          <Text style={[styles.tabText, selectedTab === 'pending' && styles.tabTextActive]}>
            {t('contracts.pending')}
          </Text>
          <Text style={[styles.tabCount, selectedTab === 'pending' && styles.tabCountActive]}>
            {contracts.filter(c => {
              const tenantSig = c.tenantSignature || c.TenantSignature;
              return !tenantSig;
            }).length}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Contract List */}
      <FlatList
        data={filteredContracts}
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
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  tab: {
    flex: 1,
    paddingVertical: 15,
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: '#007AFF',
  },
  tabText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
    marginBottom: 4,
  },
  tabTextActive: {
    color: '#007AFF',
    fontWeight: 'bold',
  },
  tabCount: {
    fontSize: 18,
    color: '#999',
    fontWeight: 'bold',
  },
  tabCountActive: {
    color: '#007AFF',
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
