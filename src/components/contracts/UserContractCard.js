import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../contexts/LanguageContext';

/**
 * UserContractCard - Contract card for User (Tenant) role
 * Simplified version with only View and Sign actions
 */
export default function UserContractCard({ contract, onView, onSign }) {
  const { t } = useLanguage();
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price || 0);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 0: // Pending
        return '#FF9500';
      case 1: // Active
        return '#34C759';
      case 2: // Expired
        return '#FF3B30';
      case 3: // Cancelled
        return '#999';
      default:
        return '#999';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 0:
        return t('contracts.status.pending');
      case 1:
        return t('contracts.status.active');
      case 2:
        return t('contracts.status.expired');
      case 3:
        return t('contracts.status.cancelled');
      default:
        return t('contracts.status.unknown');
    }
  };

  // Map API field names (backend uses PascalCase)
  const hasOwnerSignature = contract.ownerSignature || contract.OwnerSignature;
  const hasTenantSignature = contract.tenantSignature || contract.TenantSignature;
  const contractStatus = contract.contractStatus !== undefined ? contract.contractStatus : contract.ContractStatus;
  
  const startDate = contract.checkinDate || contract.CheckinDate || contract.startDate || contract.StartDate;
  const endDate = contract.checkoutDate || contract.CheckoutDate || contract.endDate || contract.EndDate;
  const deposit = contract.depositAmount || contract.DepositAmount || contract.deposit || contract.Deposit || 0;
  const roomPrice = contract.roomPrice || contract.RoomPrice || 0;
  
  // Room/House info
  const roomName = contract.roomDetails?.roomName || contract.RoomDetails?.RoomName || 
                   `${t('contracts.detail.roomInfo')} ${contract.roomId || contract.RoomId || 'N/A'}`;
  const houseName = contract.houseDetails?.houseName || contract.HouseDetails?.HouseName ||
                    contract.boardingHouseName || contract.BoardingHouseName || '';

  // Check if user can sign (contract pending and user hasn't signed yet)
  const canSign = !hasTenantSignature;

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleSection}>
          <Text style={styles.roomName} numberOfLines={1}>{roomName}</Text>
          {houseName ? (
            <Text style={styles.houseName} numberOfLines={1}>{houseName}</Text>
          ) : null}
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(contractStatus) }]}>
          <Text style={styles.statusText}>{getStatusText(contractStatus)}</Text>
        </View>
      </View>

      {/* Contract Details */}
      <View style={styles.details}>
        {/* Date Range */}
        <View style={styles.detailRow}>
          <Ionicons name="calendar-outline" size={16} color="#666" />
          <Text style={styles.detailText}>
            {formatDate(startDate)} - {formatDate(endDate)}
          </Text>
        </View>

        {/* Deposit */}
        <View style={styles.detailRow}>
          <Ionicons name="wallet-outline" size={16} color="#FF9500" />
          <Text style={styles.detailLabel}>{t('contracts.deposit')}:</Text>
          <Text style={styles.priceText}>{formatPrice(deposit)}</Text>
        </View>

        {/* Monthly Rent */}
        <View style={styles.detailRow}>
          <Ionicons name="cash-outline" size={16} color="#34C759" />
          <Text style={styles.detailLabel}>{t('contracts.monthlyRent')}:</Text>
          <Text style={styles.priceText}>{formatPrice(roomPrice)}/{t('common.month')}</Text>
        </View>

        {/* Signature Status */}
        <View style={styles.signatureContainer}>
          <Text style={styles.signatureTitle}>{t('contracts.signatureStatus.title')}:</Text>
          <View style={styles.signatureStatus}>
            <View style={styles.signatureItem}>
              <Ionicons
                name={hasOwnerSignature ? "checkmark-circle" : "ellipse-outline"}
                size={18}
                color={hasOwnerSignature ? "#34C759" : "#CCC"}
              />
              <Text style={[
                styles.signatureLabel,
                hasOwnerSignature && styles.signatureComplete
              ]}>{t('contracts.signatureStatus.ownerSigned')}</Text>
            </View>

            <View style={styles.signatureItem}>
              <Ionicons
                name={hasTenantSignature ? "checkmark-circle" : "ellipse-outline"}
                size={18}
                color={hasTenantSignature ? "#34C759" : "#CCC"}
              />
              <Text style={[
                styles.signatureLabel,
                hasTenantSignature && styles.signatureComplete
              ]}>{t('contracts.signatureStatus.tenantSigned')}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <TouchableOpacity 
          style={styles.viewButton} 
          onPress={() => onView(contract)}
        >
          <Ionicons name="eye-outline" size={18} color="#007AFF" />
          <Text style={styles.viewButtonText}>{t('contracts.viewDetail')}</Text>
        </TouchableOpacity>

        {canSign && (
          <TouchableOpacity 
            style={styles.signButton} 
            onPress={() => onSign(contract)}
          >
            <Ionicons name="create-outline" size={18} color="#FFF" />
            <Text style={styles.signButtonText}>{t('contracts.signContract')}</Text>
          </TouchableOpacity>
        )}

        {hasTenantSignature && (
          <View style={styles.signedBadge}>
            <Ionicons name="checkmark-circle" size={18} color="#34C759" />
            <Text style={styles.signedText}>{t('contracts.signatureStatus.tenantSigned')}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  titleSection: {
    flex: 1,
    marginRight: 10,
  },
  roomName: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#333',
  },
  houseName: {
    fontSize: 13,
    color: '#666',
    marginTop: 3,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '600',
  },
  details: {
    padding: 15,
    paddingTop: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  detailText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666',
  },
  detailLabel: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666',
  },
  priceText: {
    marginLeft: 5,
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  signatureContainer: {
    marginTop: 5,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  signatureTitle: {
    fontSize: 13,
    color: '#666',
    marginBottom: 8,
  },
  signatureStatus: {
    flexDirection: 'row',
    gap: 20,
  },
  signatureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  signatureLabel: {
    fontSize: 13,
    color: '#999',
  },
  signatureComplete: {
    color: '#34C759',
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    paddingTop: 0,
    gap: 10,
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F0F8FF',
    gap: 6,
  },
  viewButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#007AFF',
  },
  signButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#FF9500',
    gap: 6,
  },
  signButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFF',
  },
  signedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#E8F5E9',
    gap: 6,
  },
  signedText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#34C759',
  },
});
