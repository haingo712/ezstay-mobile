import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../contexts/LanguageContext';
import contractService from '../../services/contractService';

/**
 * ContractDetailModal - View full contract details
 * Fetches contract data from API GET /api/Contract/{id}
 * 
 * Backend ContractResponse fields:
 * - id, roomId, createdAt, updatedAt, canceledAt
 * - checkinDate, checkoutDate, roomPrice, depositAmount
 * - contractStatus, reason, numberOfOccupants, notes
 * - identityProfiles[] (tenant info with citizenId, phone, address, etc.)
 * - electricityReading, waterReading (utility readings)
 * - ownerSignature, ownerSignedAt, tenantSignature, tenantSignedAt
 * - serviceInfors[] (services with name and price)
 */
export default function ContractDetailModal({ visible, onClose, contract, contractId }) {
  const { t } = useLanguage();
  const [contractData, setContractData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch contract details when modal opens
  useEffect(() => {
    if (visible && (contractId || contract?.id)) {
      fetchContractDetails();
    }
  }, [visible, contractId, contract?.id]);

  const fetchContractDetails = async () => {
    const id = contractId || contract?.id;
    if (!id) return;

    setLoading(true);
    setError(null);
    
    try {
      console.log('📡 Fetching contract details for ID:', id);
      const data = await contractService.getById(id);
      console.log('✅ Contract data received:', data);
      
      // Log identity profiles and CCCD images for debugging
      if (data.identityProfiles || data.IdentityProfiles) {
        const profiles = data.identityProfiles || data.IdentityProfiles;
        console.log('👥 Identity Profiles count:', profiles.length);
        profiles.forEach((profile, idx) => {
          console.log(`Profile ${idx} full object:`, profile);
          console.log(`Profile ${idx} CCCD check:`, {
            name: profile.fullName || profile.FullName,
            citizenIdFront: profile.citizenIdFront,
            CitizenIdFront: profile.CitizenIdFront,
            citizenIdBack: profile.citizenIdBack,
            CitizenIdBack: profile.CitizenIdBack,
            // Check all possible field name variations
            allKeys: Object.keys(profile).filter(key => key.toLowerCase().includes('citizen')),
          });
        });
      }
      
      setContractData(data);
    } catch (err) {
      console.error('❌ Error fetching contract:', err);
      setError(err.message || 'Failed to load contract details');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'N/A';
    return date.toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'N/A';
    return date.toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price || 0);
  };

  const getStatusColor = (status) => {
    // Handle both string and numeric status
    switch (status) {
      case 0:
      case 'Pending':
      case 'pending':
        return '#FF9500';
      case 1:
      case 'Active':
      case 'active':
        return '#34C759';
      case 2:
      case 'Expired':
      case 'expired':
        return '#FF3B30';
      case 3:
      case 'Cancelled':
      case 'cancelled':
        return '#999';
      default:
        return '#999';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 0:
      case 'Pending':
      case 'pending':
        return t('contracts.status.pending');
      case 1:
      case 'Active':
      case 'active':
        return t('contracts.status.active');
      case 2:
      case 'Expired':
      case 'expired':
        return t('contracts.status.expired');
      case 3:
      case 'Cancelled':
      case 'cancelled':
        return t('contracts.status.cancelled');
      default:
        return status || t('contracts.status.unknown');
    }
  };

  const getGenderText = (gender) => {
    // Handle both numeric and string values
    if (gender === 0 || gender === '0' || gender === 'male' || gender === 'Male') {
      return t('profile.male');
    } else if (gender === 1 || gender === '1' || gender === 'female' || gender === 'Female') {
      return t('profile.female');
    } else if (gender === 2 || gender === '2' || gender === 'other' || gender === 'Other') {
      return t('profile.other');
    }
    return gender || '';
  };

  // Use fetched data or fallback to passed contract
  const data = contractData || contract;
  
  if (!visible) return null;

  // Loading state
  if (loading) {
    return (
      <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.header}>
              <Text style={styles.title}>{t('contracts.detail.title')}</Text>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={28} color="#333" />
              </TouchableOpacity>
            </View>
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
              <Text style={styles.loadingText}>{t('common.loading')}</Text>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  // Error state
  if (error) {
    return (
      <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.header}>
              <Text style={styles.title}>{t('contracts.detail.title')}</Text>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={28} color="#333" />
              </TouchableOpacity>
            </View>
            <View style={styles.errorContainer}>
              <Ionicons name="alert-circle" size={60} color="#FF3B30" />
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.retryButton} onPress={fetchContractDetails}>
                <Text style={styles.retryButtonText}>{t('owner.rentalPosts.retry')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  if (!data) return null;

  // Extract data with fallback for both camelCase and PascalCase
  const checkinDate = data.checkinDate || data.CheckinDate;
  const checkoutDate = data.checkoutDate || data.CheckoutDate;
  const depositAmount = data.depositAmount || data.DepositAmount || 0;
  const roomPrice = data.roomPrice || data.RoomPrice || 0;
  const status = data.contractStatus !== undefined ? data.contractStatus : data.ContractStatus;
  const numberOfOccupants = data.numberOfOccupants || data.NumberOfOccupants || 0;
  const notes = data.notes || data.Notes;
  const reason = data.reason || data.Reason;
  const createdAt = data.createdAt || data.CreatedAt;
  const updatedAt = data.updatedAt || data.UpdatedAt;
  const canceledAt = data.canceledAt || data.CanceledAt;
  
  // Identity Profiles (tenants info)
  const identityProfiles = data.identityProfiles || data.IdentityProfiles || [];
  
  // Utility Readings
  const electricityReading = data.electricityReading || data.ElectricityReading;
  const waterReading = data.waterReading || data.WaterReading;
  
  // Services
  const serviceInfors = data.serviceInfors || data.ServiceInfors || [];
  
  // Signatures (moved to end)
  const ownerSignature = data.ownerSignature || data.OwnerSignature;
  const tenantSignature = data.tenantSignature || data.TenantSignature;
  const ownerSignedAt = data.ownerSignedAt || data.OwnerSignedAt;
  const tenantSignedAt = data.tenantSignedAt || data.TenantSignedAt;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>{t('contracts.detail.title')}</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={28} color="#333" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Status Badge */}
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(status) }]}>
              <Text style={styles.statusText}>{getStatusText(status)}</Text>
            </View>

            {/* Basic Contract Information */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                <Ionicons name="document-text-outline" size={18} color="#007AFF" /> {t('contracts.detail.contractInfo')}
              </Text>
              
              <View style={styles.infoRow}>
                <Text style={styles.label}>{t('profile.dateOfBirth')}:</Text>
                <Text style={styles.value}>{formatDate(checkinDate)}</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.label}>{t('contracts.detail.dateRange')}:</Text>
                <Text style={styles.value}>{formatDate(checkoutDate)}</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.label}>{t('contracts.monthlyRent')}:</Text>
                <Text style={[styles.value, styles.priceText]}>{formatPrice(roomPrice)}/{t('common.month')}</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.label}>{t('contracts.deposit')}:</Text>
                <Text style={[styles.value, styles.priceText]}>{formatPrice(depositAmount)}</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.label}>{t('contracts.detail.occupants')}:</Text>
                <Text style={styles.value}>{numberOfOccupants} {t('contracts.detail.people')}</Text>
              </View>

              {notes && (
                <View style={styles.notesBox}>
                  <Text style={styles.notesLabel}>{t('contracts.notes')}:</Text>
                  <Text style={styles.notesText}>{notes}</Text>
                </View>
              )}

              {reason && (
                <View style={[styles.notesBox, styles.reasonBox]}>
                  <Text style={styles.notesLabel}>{t('contracts.detail.reason')}:</Text>
                  <Text style={[styles.notesText, styles.errorText]}>{reason}</Text>
                </View>
              )}
            </View>

            {/* Tenant Information (Identity Profiles) */}
            {identityProfiles.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  <Ionicons name="people-outline" size={18} color="#007AFF" /> {t('contracts.tenantInfo')} ({identityProfiles.length})
                </Text>
                
                {identityProfiles.map((profile, index) => (
                  <View key={index} style={styles.profileCard}>
                    <View style={styles.profileHeader}>
                      {(profile.avatar || profile.Avatar) ? (
                        <Image 
                          source={{ uri: profile.avatar || profile.Avatar }} 
                          style={styles.profileAvatar}
                        />
                      ) : (
                        <View style={styles.profileAvatarPlaceholder}>
                          <Ionicons name="person" size={24} color="#999" />
                        </View>
                      )}
                      <View style={styles.profileHeaderInfo}>
                        <Text style={styles.profileName}>
                          {profile.fullName || profile.FullName || 'N/A'}
                        </Text>
                        <Text style={styles.profileGender}>
                          {getGenderText(profile.gender || profile.Gender)}
                        </Text>
                      </View>
                    </View>
                    
                    <View style={styles.profileDetails}>
                      <View style={styles.profileRow}>
                        <Ionicons name="card-outline" size={16} color="#666" />
                        <Text style={styles.profileLabel}>{t('profile.citizenId')}:</Text>
                        <Text style={styles.profileValue}>
                          {profile.citizenIdNumber || profile.CitizenIdNumber || 'N/A'}
                        </Text>
                      </View>
                      
                      <View style={styles.profileRow}>
                        <Ionicons name="calendar-outline" size={16} color="#666" />
                        <Text style={styles.profileLabel}>{t('profile.citizenIdIssuedDate')}:</Text>
                        <Text style={styles.profileValue}>
                          {formatDate(profile.citizenIdIssuedDate || profile.CitizenIdIssuedDate)}
                        </Text>
                      </View>
                      
                      <View style={styles.profileRow}>
                        <Ionicons name="location-outline" size={16} color="#666" />
                        <Text style={styles.profileLabel}>{t('profile.citizenIdIssuedPlace')}:</Text>
                        <Text style={styles.profileValue}>
                          {profile.citizenIdIssuedPlace || profile.CitizenIdIssuedPlace || 'N/A'}
                        </Text>
                      </View>
                      
                      <View style={styles.profileRow}>
                        <Ionicons name="call-outline" size={16} color="#666" />
                        <Text style={styles.profileLabel}>{t('profile.phone')}:</Text>
                        <Text style={styles.profileValue}>
                          {profile.phoneNumber || profile.PhoneNumber || profile.phone || profile.Phone || 'N/A'}
                        </Text>
                      </View>
                      
                      <View style={styles.profileRow}>
                        <Ionicons name="mail-outline" size={16} color="#666" />
                        <Text style={styles.profileLabel}>Email:</Text>
                        <Text style={styles.profileValue}>
                          {profile.email || profile.Email || 'N/A'}
                        </Text>
                      </View>
                      
                      {(profile.address || profile.Address) && (
                        <View style={styles.profileRow}>
                          <Ionicons name="home-outline" size={16} color="#666" />
                          <Text style={styles.profileLabel}>{t('profile.address')}:</Text>
                          <Text style={styles.profileValue}>
                            {profile.address || profile.Address}
                          </Text>
                        </View>
                      )}
                      
                      {(profile.temporaryResidence || profile.TemporaryResidence) && (
                        <View style={styles.profileRow}>
                          <Ionicons name="navigate-outline" size={16} color="#666" />
                          <Text style={styles.profileLabel}>{t('profile.temporaryResidence')}:</Text>
                          <Text style={styles.profileValue}>
                            {profile.temporaryResidence || profile.TemporaryResidence}
                          </Text>
                        </View>
                      )}
                    </View>
                    
                    {/* Citizen ID Images */}
                    {((profile.citizenIdFront || profile.CitizenIdFront) || (profile.citizenIdBack || profile.CitizenIdBack)) && (
                      <View style={styles.idImagesContainer}>
                        <Text style={styles.idImagesTitle}>
                          <Ionicons name="card-outline" size={16} color="#007AFF" /> {t('profile.citizenIdImages')}
                        </Text>
                        
                        <View style={styles.idImagesRow}>
                          {(profile.citizenIdFront || profile.CitizenIdFront) && (
                            <View style={styles.idImageBox}>
                              <Text style={styles.idImageLabel}>{t('profile.citizenIdFront')}</Text>
                              <Image 
                                source={{ uri: profile.citizenIdFront || profile.CitizenIdFront }} 
                                style={styles.idImage}
                                resizeMode="cover"
                              />
                            </View>
                          )}
                          
                          {(profile.citizenIdBack || profile.CitizenIdBack) && (
                            <View style={styles.idImageBox}>
                              <Text style={styles.idImageLabel}>{t('profile.citizenIdBack')}</Text>
                              <Image 
                                source={{ uri: profile.citizenIdBack || profile.CitizenIdBack }} 
                                style={styles.idImage}
                                resizeMode="cover"
                              />
                            </View>
                          )}
                        </View>
                      </View>
                    )}
                  </View>
                ))}
              </View>
            )}

            {/* Services */}
            {serviceInfors.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  <Ionicons name="construct-outline" size={18} color="#007AFF" /> {t('contracts.services')}
                </Text>
                
                {serviceInfors.map((service, index) => (
                  <View key={index} style={styles.serviceRow}>
                    <Text style={styles.serviceName}>
                      {service.serviceName || service.ServiceName}
                    </Text>
                    <Text style={styles.servicePrice}>
                      {formatPrice(service.price || service.Price)}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {/* Utility Readings */}
            {(electricityReading || waterReading) && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  <Ionicons name="speedometer-outline" size={18} color="#007AFF" /> {t('contracts.detail.utilityInfo')}
                </Text>
                
                {electricityReading && (
                  <View style={styles.utilityCard}>
                    <View style={styles.utilityIcon}>
                      <Ionicons name="flash" size={24} color="#FFB800" />
                    </View>
                    <View style={styles.utilityInfo}>
                      <Text style={styles.utilityLabel}>{t('contracts.electricityReading')}</Text>
                      <View style={styles.utilityDetails}>
                        <Text style={styles.utilityValue}>
                          {t('contracts.detail.utilityInfo')}: {electricityReading.previousIndex || electricityReading.PreviousIndex || 0} → {electricityReading.currentIndex || electricityReading.CurrentIndex || 0} kWh
                        </Text>
                        <Text style={styles.utilityPrice}>
                          {t('owner.rentalPosts.pricePerUnit')}: {formatPrice(electricityReading.price || electricityReading.Price)}/kWh
                        </Text>
                      </View>
                    </View>
                  </View>
                )}

                {waterReading && (
                  <View style={styles.utilityCard}>
                    <View style={styles.utilityIcon}>
                      <Ionicons name="water" size={24} color="#007AFF" />
                    </View>
                    <View style={styles.utilityInfo}>
                      <Text style={styles.utilityLabel}>{t('contracts.waterReading')}</Text>
                      <View style={styles.utilityDetails}>
                        <Text style={styles.utilityValue}>
                          {t('contracts.detail.utilityInfo')}: {waterReading.previousIndex || waterReading.PreviousIndex || 0} → {waterReading.currentIndex || waterReading.CurrentIndex || 0} m³
                        </Text>
                        <Text style={styles.utilityPrice}>
                          {t('owner.rentalPosts.pricePerUnit')}: {formatPrice(waterReading.price || waterReading.Price)}/m³
                        </Text>
                      </View>
                    </View>
                  </View>
                )}
              </View>
            )}

            {/* Timeline */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                <Ionicons name="time-outline" size={18} color="#007AFF" /> {t('owner.rentalPosts.history')}
              </Text>
              
              <View style={styles.infoRow}>
                <Text style={styles.label}>{t('contracts.detail.createdAt')}:</Text>
                <Text style={styles.value}>{formatDateTime(createdAt)}</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.label}>{t('contracts.detail.updatedAt')}:</Text>
                <Text style={styles.value}>{formatDateTime(updatedAt)}</Text>
              </View>

              {canceledAt && new Date(canceledAt).getFullYear() > 1 && (
                <View style={styles.infoRow}>
                  <Text style={styles.label}>{t('contracts.detail.cancelledAt')}:</Text>
                  <Text style={[styles.value, styles.errorText]}>{formatDateTime(canceledAt)}</Text>
                </View>
              )}
            </View>

            {/* Signatures - AT THE END */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                <Ionicons name="pencil-outline" size={18} color="#007AFF" /> {t('contracts.signatures')}
              </Text>
              
              <View style={styles.signatureContainer}>
                {/* Owner Signature */}
                <View style={styles.signatureBox}>
                  <Text style={styles.signatureLabel}>{t('contracts.ownerSignature')}</Text>
                  {ownerSignature ? (
                    <>
                      <Image 
                        source={{ uri: ownerSignature }} 
                        style={styles.signatureImage}
                        resizeMode="contain"
                      />
                      <Text style={styles.signatureDate}>
                        {t('contracts.signedAt')}: {formatDateTime(ownerSignedAt)}
                      </Text>
                    </>
                  ) : (
                    <View style={styles.noSignature}>
                      <Ionicons name="close-circle-outline" size={40} color="#DDD" />
                      <Text style={styles.noSignatureText}>{t('contracts.notSigned')}</Text>
                    </View>
                  )}
                </View>

                {/* Tenant Signature */}
                <View style={styles.signatureBox}>
                  <Text style={styles.signatureLabel}>{t('contracts.tenantSignature')}</Text>
                  {tenantSignature ? (
                    <>
                      <Image 
                        source={{ uri: tenantSignature }} 
                        style={styles.signatureImage}
                        resizeMode="contain"
                      />
                      <Text style={styles.signatureDate}>
                        {t('contracts.signedAt')}: {formatDateTime(tenantSignedAt)}
                      </Text>
                    </>
                  ) : (
                    <View style={styles.noSignature}>
                      <Ionicons name="close-circle-outline" size={40} color="#DDD" />
                      <Text style={styles.noSignatureText}>{t('contracts.notSigned')}</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>

            {/* Bottom padding */}
            <View style={{ height: 20 }} />
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Text style={styles.closeButtonText}>{t('common.close')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '95%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  content: {
    padding: 20,
  },
  loadingContainer: {
    padding: 60,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    padding: 60,
    alignItems: 'center',
  },
  errorText: {
    color: '#FF3B30',
  },
  retryButton: {
    marginTop: 20,
    paddingHorizontal: 30,
    paddingVertical: 12,
    backgroundColor: '#007AFF',
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 20,
  },
  statusText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  section: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  label: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  value: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
    flex: 1,
    textAlign: 'right',
  },
  priceText: {
    color: '#34C759',
    fontWeight: '600',
  },
  notesBox: {
    backgroundColor: '#F9F9F9',
    padding: 12,
    borderRadius: 8,
    marginTop: 10,
  },
  reasonBox: {
    backgroundColor: '#FFF5F5',
    borderColor: '#FF3B30',
    borderWidth: 1,
  },
  notesLabel: {
    fontSize: 13,
    color: '#666',
    marginBottom: 5,
  },
  notesText: {
    fontSize: 14,
    color: '#333',
  },
  // Profile Card Styles
  profileCard: {
    backgroundColor: '#F9F9F9',
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  profileAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  profileAvatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#E5E5E5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  profileHeaderInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  profileGender: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  profileDetails: {
    gap: 8,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  profileLabel: {
    fontSize: 13,
    color: '#666',
    width: 70,
  },
  profileValue: {
    fontSize: 13,
    color: '#333',
    flex: 1,
  },
  // Service Styles
  serviceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  serviceName: {
    fontSize: 14,
    color: '#333',
  },
  servicePrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
  },
  // Utility Styles
  utilityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9F9F9',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  utilityIcon: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  utilityInfo: {
    flex: 1,
  },
  utilityLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  utilityDetails: {
    gap: 2,
  },
  utilityValue: {
    fontSize: 13,
    color: '#666',
  },
  utilityPrice: {
    fontSize: 13,
    color: '#34C759',
    fontWeight: '500',
  },
  // Signature Styles
  signatureContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  signatureBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 10,
    padding: 12,
    backgroundColor: '#FAFAFA',
  },
  signatureLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  signatureImage: {
    width: '100%',
    height: 100,
    borderWidth: 1,
    borderColor: '#EEE',
    borderRadius: 5,
    backgroundColor: '#FFF',
  },
  // ID Images Styles
  idImagesContainer: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#EEE',
  },
  idImagesTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
    marginBottom: 10,
  },
  idImagesRow: {
    flexDirection: 'row',
    gap: 10,
  },
  idImageBox: {
    flex: 1,
  },
  idImageLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
    textAlign: 'center',
  },
  idImage: {
    width: '100%',
    height: 120,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#DDD',
    backgroundColor: '#F5F5F5',
  },
  signatureDate: {
    fontSize: 11,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  noSignature: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  noSignatureText: {
    fontSize: 12,
    color: '#999',
    marginTop: 5,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#EEE',
  },
  closeButton: {
    backgroundColor: '#F5F5F5',
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
});
