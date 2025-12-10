import React, { useState, useEffect, useCallback } from 'react';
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
import { useLanguage } from '../contexts/LanguageContext';
import rentalRequestService from '../services/rentalRequestService';
import roomService from '../services/roomService';
import boardingHouseService from '../services/boardingHouseService';

export default function MyRentalRequestsScreen({ navigation }) {
  const { t } = useLanguage();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadRequests();
    }, [])
  );

  const loadRequests = async () => {
    try {
      setLoading(true);
      console.log('📋 Loading rental requests...');
      
      const data = await rentalRequestService.getMyRentalRequests();
      console.log('📋 Rental requests loaded:', data);

      // Enrich with room info and boarding house info
      const enrichedRequests = await Promise.all(
        data.map(async (request) => {
          try {
            // Handle both camelCase and PascalCase from API
            const roomId = request.roomId || request.RoomId;
            console.log('🔍 Processing request:', JSON.stringify(request, null, 2));
            console.log('🔍 RoomId found:', roomId);
            
            if (roomId) {
              // getById returns { room: {...}, amenities: [...] }
              const roomData = await roomService.getById(roomId);
              console.log('🏠 Room data for request:', JSON.stringify(roomData, null, 2));
              
              // Extract room from response - handle multiple response formats
              const room = roomData?.room || roomData?.Room || roomData;
              console.log('🏠 Extracted room:', JSON.stringify(room, null, 2));
              
              const roomName = room?.roomName || room?.RoomName || room?.name || room?.Name || null;
              const roomPrice = room?.price || room?.Price || 0;
              const houseId = room?.houseId || room?.HouseId || room?.boardingHouseId || room?.BoardingHouseId;
              
              console.log('🏠 Room info - Name:', roomName, 'HouseId:', houseId);
              
              // Fetch boarding house info to get the name
              let boardingHouseName = null;
              if (houseId) {
                try {
                  const houseData = await boardingHouseService.getById(houseId);
                  console.log('🏘️ Boarding house data:', JSON.stringify(houseData, null, 2));
                  boardingHouseName = houseData?.name || houseData?.houseName || houseData?.HouseName || houseData?.Name || null;
                  console.log('🏘️ Boarding house name:', boardingHouseName);
                } catch (houseError) {
                  console.warn('⚠️ Error fetching boarding house info:', houseError);
                }
              }
              
              return {
                ...request,
                roomName: roomName || request.roomName,
                roomPrice,
                boardingHouseName: boardingHouseName || request.boardingHouseName,
              };
            }
            return request;
          } catch (error) {
            console.warn('⚠️ Error fetching room info:', error);
            return request;
          }
        })
      );

      setRequests(enrichedRequests);
    } catch (error) {
      console.error('❌ Error loading requests:', error);
      Alert.alert(t('common.error'), t('myRentalRequests.loadError'));
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadRequests();
    setRefreshing(false);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  const formatPrice = (price) => {
    if (!price) return 'N/A';
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  const getTimeAgo = (dateString) => {
    if (!dateString) return '';
    const now = new Date();
    const date = new Date(dateString);
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));

    if (diffInHours < 1) return t('myRentalRequests.justNow');
    if (diffInHours < 24) return `${diffInHours} ${t('myRentalRequests.hoursAgo')}`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays} ${t('myRentalRequests.daysAgo')}`;
  };

  const renderRequest = ({ item }) => (
    <View style={styles.requestCard}>
      <View style={styles.cardHeader}>
        <View style={styles.iconContainer}>
          <Ionicons name="home" size={24} color="#007AFF" />
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.roomName} numberOfLines={1}>
            {item.roomName || t('myRentalRequests.loadingRoom') || 'Loading...'}
          </Text>
          <Text style={styles.houseName} numberOfLines={1}>
            {item.boardingHouseName || t('myRentalRequests.loadingHouse') || 'Loading...'}
          </Text>
        </View>
        <View style={styles.statusBadge}>
          <Ionicons name="time" size={16} color="#FF9500" />
          <Text style={styles.statusText}>{t('myRentalRequests.pending')}</Text>
        </View>
      </View>

      <View style={styles.cardBody}>
        <View style={styles.infoRow}>
          <Ionicons name="calendar" size={16} color="#666" />
          <Text style={styles.infoLabel}>{t('myRentalRequests.checkIn')}:</Text>
          <Text style={styles.infoValue}>{formatDate(item.checkinDate)}</Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="calendar" size={16} color="#666" />
          <Text style={styles.infoLabel}>{t('myRentalRequests.checkOut')}:</Text>
          <Text style={styles.infoValue}>{formatDate(item.checkoutDate)}</Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="people" size={16} color="#666" />
          <Text style={styles.infoLabel}>{t('myRentalRequests.occupants')}:</Text>
          <Text style={styles.infoValue}>{item.numberOfOccupants || 1} {t('myRentalRequests.people')}</Text>
        </View>

        {item.roomPrice > 0 && (
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>{t('myRentalRequests.monthlyRent')}:</Text>
            <Text style={styles.priceValue}>{formatPrice(item.roomPrice)}/{t('common.month')}</Text>
          </View>
        )}
      </View>

      <View style={styles.cardFooter}>
        <Text style={styles.requestId}>{t('myRentalRequests.requestId')}: {item.id?.substring(0, 8)}...</Text>
        <Text style={styles.timeAgo}>{getTimeAgo(item.createdAt)}</Text>
      </View>
    </View>
  );

  if (loading && !refreshing) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>{t('common.loading')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Stats Header */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Ionicons name="document-text" size={24} color="#007AFF" />
          <Text style={styles.statValue}>{requests.length}</Text>
          <Text style={styles.statLabel}>{t('myRentalRequests.totalRequests')}</Text>
        </View>

        <View style={styles.statCard}>
          <Ionicons name="time" size={24} color="#FF9500" />
          <Text style={styles.statValue}>{requests.length}</Text>
          <Text style={styles.statLabel}>{t('myRentalRequests.pending')}</Text>
        </View>
      </View>

      <FlatList
        data={requests}
        renderItem={renderRequest}
        keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={64} color="#CCC" />
            <Text style={styles.emptyTitle}>{t('myRentalRequests.noRequests')}</Text>
            <Text style={styles.emptyText}>
              {t('myRentalRequests.noRequestsDesc')}
            </Text>
            <TouchableOpacity
              style={styles.browseButton}
              onPress={() => navigation.navigate('HomeTab')}
            >
              <Text style={styles.browseButtonText}>{t('myRentalRequests.browseRooms')}</Text>
            </TouchableOpacity>
          </View>
        }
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
  statsContainer: {
    flexDirection: 'row',
    padding: 15,
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFF',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  listContent: {
    padding: 15,
    paddingTop: 0,
  },
  requestCard: {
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
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EBF5FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  roomName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  houseName: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FF9500',
  },
  cardBody: {
    marginBottom: 15,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
  },
  infoValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  priceLabel: {
    fontSize: 14,
    color: '#666',
  },
  priceValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  requestId: {
    fontSize: 12,
    color: '#999',
  },
  timeAgo: {
    fontSize: 12,
    color: '#999',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 30,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 10,
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  browseButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  browseButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
