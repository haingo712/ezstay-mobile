import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function ContractCard({ contract, onView, onEdit, onDelete, onCancel, onExtend, onUploadImages, onSign, onPreviewPdf, onPrintPdf }) {
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 0: // Pending
        return '#FF9500';
      case 1: // Active
        return '#34C759';
      case 2: // Cancelled
        return '#999';
      case 3: // Expired
        return '#FF3B30';
      case 4: // CancelledByOwner
        return '#8E8E93';
      default:
        return '#999';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 0:
        return 'Pending';
      case 1:
        return 'Active';
      case 2:
        return 'Cancelled';
      case 3:
        return 'Expired';
      case 4:
        return 'Cancelled by Owner';
      default:
        return 'Unknown';
    }
  };

  const hasOwnerSignature = contract.ownerSignature || contract.OwnerSignature;
  const hasTenantSignature = contract.tenantSignature || contract.TenantSignature;
  const contractStatus = contract.contractStatus !== undefined ? contract.contractStatus : contract.ContractStatus;
  
  // Map API field names (backend uses PascalCase)
  const startDate = contract.checkinDate || contract.CheckinDate || contract.startDate || contract.StartDate;
  const endDate = contract.checkoutDate || contract.CheckoutDate || contract.endDate || contract.EndDate;
  const deposit = contract.depositAmount || contract.DepositAmount || contract.deposit || contract.Deposit || 0;
  const roomPrice = contract.roomPrice || contract.RoomPrice || 0;
  
  // Room name - might not be available in ContractResponse
  const roomName = contract.roomDetails?.roomName || contract.RoomDetails?.RoomName || `Room ID: ${contract.roomId || contract.RoomId || 'Unknown'}`;

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.roomName}>{roomName}</Text>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(contractStatus) }]}>
            <Text style={styles.statusText}>{getStatusText(contractStatus)}</Text>
          </View>
        </View>
      </View>

      {/* Details */}
      <View style={styles.details}>
        <View style={styles.detailRow}>
          <Ionicons name="calendar-outline" size={16} color="#666" />
          <Text style={styles.detailText}>
            {formatDate(startDate)} - {formatDate(endDate)}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="cash-outline" size={16} color="#FF9500" />
          <Text style={styles.price}>Deposit: {formatPrice(deposit)}</Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="home-outline" size={16} color="#34C759" />
          <Text style={styles.price}>Rent: {formatPrice(roomPrice)}</Text>
        </View>

        {/* Signature Status */}
        <View style={styles.signatureStatus}>
          <View style={styles.signatureRow}>
            <Ionicons
              name={hasOwnerSignature ? "checkmark-circle" : "ellipse-outline"}
              size={18}
              color={hasOwnerSignature ? "#34C759" : "#DDD"}
            />
            <Text style={styles.signatureText}>Owner</Text>
          </View>

          <View style={styles.signatureRow}>
            <Ionicons
              name={hasTenantSignature ? "checkmark-circle" : "ellipse-outline"}
              size={18}
              color={hasTenantSignature ? "#34C759" : "#DDD"}
            />
            <Text style={styles.signatureText}>Tenant</Text>
          </View>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actions}>
        {/* View button - always visible */}
        <TouchableOpacity style={styles.actionBtn} onPress={() => onView(contract)}>
          <Ionicons name="eye-outline" size={20} color="#007AFF" />
          <Text style={styles.actionText}>View</Text>
        </TouchableOpacity>

        {/* PDF Preview - available for CancelledByOwner(4), Expired(3), Active(1) */}
        {(contractStatus === 4 || contractStatus === 3 || contractStatus === 1) && onPreviewPdf && (
          <TouchableOpacity style={styles.actionBtn} onPress={() => onPreviewPdf(contract)}>
            <Ionicons name="document-outline" size={20} color="#5856D6" />
            <Text style={styles.actionText}>PDF</Text>
          </TouchableOpacity>
        )}

        {/* Print PDF - available for CancelledByOwner(4), Expired(3), Active(1) */}
        {(contractStatus === 4 || contractStatus === 3 || contractStatus === 1) && onPrintPdf && (
          <TouchableOpacity style={styles.actionBtn} onPress={() => onPrintPdf(contract)}>
            <Ionicons name="print-outline" size={20} color="#34C759" />
            <Text style={styles.actionText}>Print</Text>
          </TouchableOpacity>
        )}

        {/* Edit - only for Pending (status 0) */}
        {contractStatus === 0 && (
          <TouchableOpacity style={styles.actionBtn} onPress={() => onEdit(contract)}>
            <Ionicons name="create-outline" size={20} color="#34C759" />
            <Text style={styles.actionText}>Edit</Text>
          </TouchableOpacity>
        )}

        {/* Sign button - if Owner hasn't signed yet and contract is not cancelled/expired */}
        {!hasOwnerSignature && contractStatus !== 2 && contractStatus !== 3 && contractStatus !== 4 && (
          <TouchableOpacity style={styles.actionBtn} onPress={() => onSign(contract)}>
            <Ionicons name="document-text-outline" size={20} color="#FF9500" />
            <Text style={styles.actionText}>Sign</Text>
          </TouchableOpacity>
        )}

        {/* Extend - for Active(1) and Expired(3) */}
        {(contractStatus === 1 || contractStatus === 3) && (
          <TouchableOpacity style={styles.actionBtn} onPress={() => onExtend(contract)}>
            <Ionicons name="time-outline" size={20} color="#5856D6" />
            <Text style={styles.actionText}>Extend</Text>
          </TouchableOpacity>
        )}

        {/* Cancel - only for Pending(0) or Active(1) */}
        {(contractStatus === 0 || contractStatus === 1) && (
          <TouchableOpacity style={styles.actionBtn} onPress={() => onCancel(contract)}>
            <Ionicons name="close-circle-outline" size={20} color="#FF3B30" />
            <Text style={styles.actionText}>Cancel</Text>
          </TouchableOpacity>
        )}

        {/* Images - available for Pending(0), Active(1) */}
        {(contractStatus === 0 || contractStatus === 1) && (
          <TouchableOpacity style={styles.actionBtn} onPress={() => onUploadImages(contract)}>
            <Ionicons name="image-outline" size={20} color="#666" />
            <Text style={styles.actionText}>Images</Text>
          </TouchableOpacity>
        )}

        {/* Delete - only for Pending (status 0) */}
        {contractStatus === 0 && (
          <TouchableOpacity style={styles.actionBtn} onPress={() => onDelete(contract)}>
            <Ionicons name="trash-outline" size={20} color="#FF3B30" />
            <Text style={styles.actionText}>Delete</Text>
          </TouchableOpacity>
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
    padding: 15,
    paddingBottom: 10,
  },
  titleRow: {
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
  details: {
    paddingHorizontal: 15,
    paddingBottom: 10,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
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
    flexDirection: 'row',
    marginTop: 10,
    gap: 15,
  },
  signatureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  signatureText: {
    fontSize: 13,
    color: '#666',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 10,
    paddingTop: 5,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    gap: 8,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#F5F5F5',
    gap: 4,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
  },
});
