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
import { useAuth } from '../contexts/AuthContext';
import contractService from '../services/contractService';
import otpService from '../services/otpService';
import imageService from '../services/imageService';
import roomService from '../services/roomService';
import ContractCard from '../components/contracts/ContractCard';
import SignatureModal from '../components/contracts/SignatureModal';
import CancelContractModal from '../components/contracts/CancelContractModal';
import ExtendContractModal from '../components/contracts/ExtendContractModal';
import UploadImagesModal from '../components/contracts/UploadImagesModal';
import ContractDetailModal from '../components/contracts/ContractDetailModal';
import CreateContractModal from '../components/contracts/CreateContractModal';

export default function ContractsScreen({ route, navigation }) {
  const { houseId, houseName } = route.params || {};
  const { user } = useAuth();
  
  // Redirect if no houseId provided
  React.useEffect(() => {
    if (!houseId) {
      Alert.alert(
        'Select Boarding House',
        'Please select a boarding house first to manage contracts.',
        [{ text: 'OK', onPress: () => navigation.navigate('MyBoardingHouses') }]
      );
    }
  }, [houseId]);

  const [contracts, setContracts] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Filter state
  const [selectedTab, setSelectedTab] = useState('all'); // 'all', 'active', 'pending'
  
  // Selected contract for actions
  const [selectedContract, setSelectedContract] = useState(null);
  
  // Modal states
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showExtendModal, setShowExtendModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (houseId) {
        loadContracts();
        loadRooms();
      }
    }, [houseId])
  );

  const loadContracts = async () => {
    try {
      setLoading(true);
      const data = await contractService.getContractsByHouse(houseId);
      console.log('📋 Contracts loaded:', data.length);
      if (data.length > 0) {
        console.log('📄 Sample contract:', JSON.stringify(data[0], null, 2));
      }
      setContracts(data);
    } catch (error) {
      console.error('Error loading contracts:', error);
      Alert.alert('Error', 'Unable to load contracts');
    } finally {
      setLoading(false);
    }
  };

  const loadRooms = async () => {
    try {
      console.log('📦 Loading rooms for house:', houseId);
      const roomsData = await roomService.getRoomsByHouse(houseId);
      console.log('✅ Rooms loaded:', roomsData.length);
      setRooms(roomsData);
    } catch (error) {
      console.error('Error loading rooms:', error);
      Alert.alert('Error', 'Unable to load rooms. Please try again.');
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

  const handleEdit = (contract) => {
    // TODO: Implement edit contract
    Alert.alert('Coming Soon', 'Edit contract will be implemented');
  };

  const handleCreateContract = async (contractData) => {
    try {
      await contractService.create(contractData);
      await loadContracts();
    } catch (error) {
      throw error;
    }
  };

  const handlePreviewPDF = (contract) => {
    // TODO: Implement PDF preview using react-native-pdf or WebView
    Alert.alert('Coming Soon', 'PDF preview will be implemented');
  };

  const handlePrintPDF = (contract) => {
    // TODO: Implement PDF generation and share
    Alert.alert('Coming Soon', 'PDF print/share will be implemented');
  };

  const handleSign = (contract) => {
    // Kiểm tra xem Owner đã ký chưa
    const ownerSignature = contract.ownerSignature || contract.OwnerSignature;
    if (ownerSignature) {
      Alert.alert('Thông báo', 'Bạn đã ký hợp đồng này rồi');
      return;
    }
    
    // Owner có thể ký trước hoặc sau Tenant
    setSelectedContract(contract);
    setShowSignatureModal(true);
  };

  const handleCancelPress = (contract) => {
    setSelectedContract(contract);
    setShowCancelModal(true);
  };

  const handleExtendPress = (contract) => {
    setSelectedContract(contract);
    setShowExtendModal(true);
  };

  const handleUploadPress = (contract) => {
    setSelectedContract(contract);
    setShowUploadModal(true);
  };

  const handleDelete = async (contract) => {
    Alert.alert(
      'Delete Contract',
      'Are you sure you want to delete this contract? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const contractId = contract?.id || contract?.Id;
              await contractService.delete(contractId);
              Alert.alert('Success', 'Contract deleted successfully');
              await loadContracts();
            } catch (error) {
              console.error('Error deleting contract:', error);
              Alert.alert('Error', error.message || 'Failed to delete contract');
            }
          },
        },
      ]
    );
  };

  // ===== Signature Modal Handlers =====

  const handleSendOtp = async (contract, email) => {
    const contractId = contract?.id || contract?.Id;
    return await otpService.sendContractOtp(contractId, email);
  };

  const handleVerifyOtp = async (contract, otpId, otpCode, signatureBase64) => {
    const contractId = contract?.id || contract?.Id;

    // Step 1: Verify OTP
    const verifyResult = await otpService.verifyContractOtp(otpId, otpCode);
    if (!verifyResult || !verifyResult.success) {
      throw new Error(verifyResult?.message || 'Mã OTP không đúng');
    }

    // Step 2: Use base64 data URL directly as signature
    // Backend accepts base64 data URL string directly
    console.log('✍️ Signing contract with base64 signature...');
    const signatureUrl = signatureBase64; // Use base64 data URL directly
    
    // Step 3: Sign contract with signature (base64 data URL)
    await contractService.signContract(contractId, signatureUrl);
  };

  const handleSignatureComplete = async () => {
    await loadContracts();
  };

  // ===== Cancel Modal Handlers =====

  const handleCancelSubmit = async (reason) => {
    try {
      const contractId = selectedContract?.id || selectedContract?.Id;
      await contractService.cancel(contractId, reason);
      Alert.alert('Success', 'Contract cancelled successfully');
      setShowCancelModal(false);
      await loadContracts();
    } catch (error) {
      console.error('Error cancelling contract:', error);
      throw error;
    }
  };

  // ===== Extend Modal Handlers =====

  const handleExtendSubmit = async (newEndDate, notes) => {
    try {
      const contractId = selectedContract?.id || selectedContract?.Id;
      await contractService.extend(contractId, newEndDate, notes);
      Alert.alert('Success', 'Contract extended successfully');
      setShowExtendModal(false);
      await loadContracts();
    } catch (error) {
      console.error('Error extending contract:', error);
      throw error;
    }
  };

  // ===== Upload Images Modal Handlers =====

  const handleUploadSubmit = async (images) => {
    try {
      const contractId = selectedContract?.id || selectedContract?.Id;
      await contractService.uploadImages(contractId, images);
      Alert.alert('Success', 'Images uploaded successfully');
      setShowUploadModal(false);
      await loadContracts();
    } catch (error) {
      console.error('Error uploading images:', error);
      throw error;
    }
  };

  // Filter contracts based on selected tab
  const getFilteredContracts = () => {
    if (selectedTab === 'all') {
      return contracts;
    } else if (selectedTab === 'active') {
      // Active = đã ký đầy đủ và đang trong thời hạn
      return contracts.filter(contract => {
        const ownerSigned = contract.ownerSignature || contract.OwnerSignature;
        const tenantSigned = contract.tenantSignature || contract.TenantSignature;
        const status = contract.status || contract.Status || 0;
        return ownerSigned && tenantSigned && status === 1; // Status 1 = Active
      });
    } else if (selectedTab === 'pending') {
      // Pending = chưa ký đủ hoặc chờ ký
      return contracts.filter(contract => {
        const ownerSigned = contract.ownerSignature || contract.OwnerSignature;
        const tenantSigned = contract.tenantSignature || contract.TenantSignature;
        return !ownerSigned || !tenantSigned;
      });
    }
    return contracts;
  };

  const filteredContracts = getFilteredContracts();

  const renderContractCard = ({ item }) => (
    <ContractCard
      contract={item}
      onView={() => handleView(item)}
      onEdit={() => handleEdit(item)}
      onSign={() => handleSign(item)}
      onCancel={() => handleCancelPress(item)}
      onExtend={() => handleExtendPress(item)}
      onUploadImages={() => handleUploadPress(item)}
      onDelete={() => handleDelete(item)}
      onPreviewPdf={() => handlePreviewPDF(item)}
      onPrintPdf={() => handlePrintPDF(item)}
    />
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#34C759" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{houseName}</Text>
        <Text style={styles.headerSubtitle}>{contracts.length} contracts</Text>
      </View>

      {/* Filter Tabs */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'all' && styles.tabActive]}
          onPress={() => setSelectedTab('all')}
        >
          <Text style={[styles.tabText, selectedTab === 'all' && styles.tabTextActive]}>
            Tổng hợp ({contracts.length})
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'active' && styles.tabActive]}
          onPress={() => setSelectedTab('active')}
        >
          <Text style={[styles.tabText, selectedTab === 'active' && styles.tabTextActive]}>
            Đang hiệu lực ({getFilteredContracts().length})
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'pending' && styles.tabActive]}
          onPress={() => setSelectedTab('pending')}
        >
          <Text style={[styles.tabText, selectedTab === 'pending' && styles.tabTextActive]}>
            Chờ ký ({contracts.filter(c => {
              const ownerSigned = c.ownerSignature || c.OwnerSignature;
              const tenantSigned = c.tenantSignature || c.TenantSignature;
              return !ownerSigned || !tenantSigned;
            }).length})
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredContracts}
        renderItem={renderContractCard}
        keyExtractor={(item) => (item.id || item.Id).toString()}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={80} color="#CCC" />
            <Text style={styles.emptyText}>No contracts yet</Text>
            <TouchableOpacity
              style={styles.createButton}
              onPress={() => setShowCreateModal(true)}
            >
              <Ionicons name="add-circle" size={20} color="#FFF" />
              <Text style={styles.createButtonText}>Create Contract</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {/* Floating Action Button */}
      {contracts.length > 0 && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => setShowCreateModal(true)}
        >
          <Ionicons name="add" size={32} color="#FFF" />
        </TouchableOpacity>
      )}

      {/* Contract Detail Modal */}
      <ContractDetailModal
        visible={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        contract={selectedContract}
      />

      {/* Create Contract Modal */}
      <CreateContractModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        rooms={rooms}
        onSubmit={handleCreateContract}
      />

      {/* Signature Modal */}
      <SignatureModal
        visible={showSignatureModal}
        onClose={() => setShowSignatureModal(false)}
        contract={selectedContract}
        userEmail={user?.email || user?.Email}
        onSignatureComplete={handleSignatureComplete}
        onSendOtp={handleSendOtp}
        onVerifyOtp={handleVerifyOtp}
      />

      {/* Cancel Contract Modal */}
      <CancelContractModal
        visible={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        contract={selectedContract}
        onSubmit={handleCancelSubmit}
      />

      {/* Extend Contract Modal */}
      <ExtendContractModal
        visible={showExtendModal}
        onClose={() => setShowExtendModal(false)}
        contract={selectedContract}
        onSubmit={handleExtendSubmit}
      />

      {/* Upload Images Modal */}
      <UploadImagesModal
        visible={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        contract={selectedContract}
        onSubmit={handleUploadSubmit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  header: {
    backgroundColor: '#FFF',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: '#34C759',
  },
  tabText: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
  },
  tabTextActive: {
    color: '#34C759',
    fontWeight: 'bold',
  },
  listContent: {
    padding: 15,
  },
  contractCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  contractHeader: {
    marginBottom: 12,
  },
  contractInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  roomName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '600',
  },
  contractDetails: {
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  price: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: 'bold',
    color: '#34C759',
  },
  detailText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666',
  },
  signatureStatus: {
    marginTop: 10,
    gap: 8,
  },
  signatureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  signatureText: {
    fontSize: 14,
    color: '#666',
  },
  signButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 15,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#34C759',
    gap: 8,
  },
  signButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  emptyText: {
    marginTop: 20,
    fontSize: 16,
    color: '#999',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  modalBody: {
    padding: 20,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  formGroup: {
    marginTop: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  required: {
    color: '#FF3B30',
  },
  input: {
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    color: '#333',
    backgroundColor: '#FFF',
  },
  signaturePreviewContainer: {
    marginBottom: 20,
  },
  signaturePreview: {
    width: '100%',
    height: 120,
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    backgroundColor: '#FFF',
  },
  otpInfo: {
    fontSize: 14,
    color: '#666',
    marginBottom: 15,
    textAlign: 'center',
  },
  otpInput: {
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    padding: 15,
    fontSize: 24,
    color: '#333',
    backgroundColor: '#FFF',
    textAlign: 'center',
    letterSpacing: 10,
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    gap: 10,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#DDD',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  continueButton: {
    flex: 2,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#34C759',
    gap: 8,
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  backButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#DDD',
    gap: 6,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  confirmButton: {
    flex: 2,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#34C759',
    gap: 8,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 25,
    gap: 8,
  },
  createButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
});
