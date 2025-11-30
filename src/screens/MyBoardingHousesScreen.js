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
  Image,
  ScrollView,
  Dimensions,
} from 'react-native';

const { width } = Dimensions.get('window');
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import boardingHouseService from '../services/boardingHouseService';

export default function MyBoardingHousesScreen({ navigation }) {
  const [houses, setHouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [imageIndices, setImageIndices] = useState({});

  useFocusEffect(
    useCallback(() => {
      loadHouses();
    }, [])
  );

  const loadHouses = async () => {
    try {
      setLoading(true);
      const data = await boardingHouseService.getMyHouses();
      setHouses(data);
    } catch (error) {
      console.error('Error loading houses:', error);
      Alert.alert('Error', 'Unable to load boarding houses');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadHouses();
    setRefreshing(false);
  };

  const handleDeleteHouse = (house) => {
    Alert.alert(
      'Confirm Delete',
      `Are you sure you want to delete "${house.name}"? All rooms and posts will be deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await boardingHouseService.delete(house.id);
              Alert.alert('Success', 'Boarding house deleted');
              loadHouses();
            } catch (error) {
              Alert.alert('Error', 'Unable to delete boarding house');
            }
          },
        },
      ]
    );
  };

  const renderHouseCard = ({ item }) => {
    const images = item.imageUrls && item.imageUrls.length > 0
      ? item.imageUrls
      : [];
    const currentImageIndex = imageIndices[item.id] || 0;

    return (
      <View style={styles.houseCard}>
        {/* House Image Gallery */}
        {images.length > 0 ? (
          <TouchableOpacity 
            style={styles.imageContainer}
            onPress={() => navigation.navigate('BoardingHouseDetail', { house: item })}
            activeOpacity={0.9}
          >
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onScroll={(event) => {
                const cardWidth = width - 30; // Account for padding
                const index = Math.round(event.nativeEvent.contentOffset.x / cardWidth);
                setImageIndices(prev => ({ ...prev, [item.id]: index }));
              }}
              scrollEventThrottle={16}
            >
              {images.map((uri, index) => (
                <Image 
                  key={index}
                  source={{ uri }} 
                  style={[styles.houseImage, { width: width - 30 }]}
                  resizeMode="cover"
                />
              ))}
            </ScrollView>
            
            {/* Image Counter */}
            {images.length > 1 && (
              <View style={styles.imageCounter}>
                <Text style={styles.imageCounterText}>
                  {currentImageIndex + 1} / {images.length}
                </Text>
              </View>
            )}
            
            {/* Tap to view indicator */}
            <View style={styles.viewIndicator}>
              <Ionicons name="eye-outline" size={16} color="#FFF" />
              <Text style={styles.viewIndicatorText}>Tap to view details</Text>
            </View>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity 
            style={styles.placeholderImage}
            onPress={() => navigation.navigate('BoardingHouseDetail', { house: item })}
          >
            <Ionicons name="image-outline" size={48} color="#CCC" />
            <Text style={styles.placeholderText}>No image</Text>
            <Text style={styles.placeholderSubtext}>Tap to add images</Text>
          </TouchableOpacity>
        )}
      
      <View style={styles.cardHeader}>
        <View style={styles.houseTitleContainer}>
          <Ionicons name="business" size={24} color="#FF9500" />
          <Text style={styles.houseName} numberOfLines={1}>
            {item.name}
          </Text>
        </View>
        <View style={styles.ratingContainer}>
          <Ionicons name="star" size={16} color="#FFD700" />
          <Text style={styles.ratingText}>
            {item.averageRating ? item.averageRating.toFixed(1) : '0.0'}
          </Text>
        </View>
      </View>

      <View style={styles.cardBody}>
        <View style={styles.infoRow}>
          <Ionicons name="location" size={16} color="#666" />
          <Text style={styles.infoText} numberOfLines={2}>
            {[item.address, item.ward, item.city].filter(Boolean).join(', ')}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Ionicons name="home" size={18} color="#007AFF" />
            <Text style={styles.statText}>{item.numberOfRooms || 0} rooms</Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="chatbubbles" size={18} color="#34C759" />
            <Text style={styles.statText}>{item.totalReviews || 0} reviews</Text>
          </View>
        </View>
      </View>

      <View style={styles.cardFooter}>
        <TouchableOpacity
          style={[styles.actionButton, styles.editButton]}
          onPress={() => navigation.navigate('EditBoardingHouse', { house: item })}
        >
          <Ionicons name="create-outline" size={18} color="#007AFF" />
          <Text style={styles.editButtonText}>Edit</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.roomsButton]}
          onPress={() => navigation.navigate('ManageRooms', { houseId: item.id, houseName: item.name })}
        >
          <Ionicons name="grid-outline" size={18} color="#34C759" />
          <Text style={styles.roomsButtonText}>Rooms</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.contractsButton]}
          onPress={() => navigation.navigate('Contracts', { houseId: item.id, houseName: item.name })}
        >
          <Ionicons name="document-text-outline" size={18} color="#FF9500" />
          <Text style={styles.contractsButtonText}>Contracts</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => handleDeleteHouse(item)}
        >
          <Ionicons name="trash-outline" size={18} color="#FF3B30" />
          <Text style={styles.deleteButtonText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#FF9500" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={houses}
        renderItem={renderHouseCard}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="business-outline" size={80} color="#CCC" />
            <Text style={styles.emptyText}>No boarding houses yet</Text>
            <TouchableOpacity
              style={styles.createButton}
              onPress={() => navigation.navigate('CreateBoardingHouse')}
            >
              <Ionicons name="add-circle" size={20} color="#FFF" />
              <Text style={styles.createButtonText}>Create New House</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {houses.length > 0 && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate('CreateBoardingHouse')}
        >
          <Ionicons name="add" size={28} color="#FFF" />
        </TouchableOpacity>
      )}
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
  listContent: {
    padding: 15,
  },
  houseCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    marginBottom: 15,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  imageContainer: {
    width: '100%',
    height: 200,
    position: 'relative',
  },
  houseImage: {
    height: 200,
    backgroundColor: '#F0F0F0',
  },
  imageCounter: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  imageCounterText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  viewIndicator: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 5,
  },
  viewIndicatorText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '600',
  },
  placeholderImage: {
    width: '100%',
    height: 200,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    marginTop: 8,
    fontSize: 14,
    color: '#999',
  },
  placeholderSubtext: {
    marginTop: 4,
    fontSize: 12,
    color: '#BBB',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  houseTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  houseName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 10,
    flex: 1,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF9E6',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
  },
  ratingText: {
    marginLeft: 5,
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  cardBody: {
    padding: 15,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  infoText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 20,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statText: {
    marginLeft: 5,
    fontSize: 14,
    color: '#666',
  },
  cardFooter: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 5,
  },
  editButton: {
    borderRightWidth: 1,
    borderRightColor: '#F0F0F0',
  },
  editButtonText: {
    color: '#007AFF',
    fontSize: 14,
    fontWeight: '600',
  },
  roomsButton: {
    borderRightWidth: 1,
    borderRightColor: '#F0F0F0',
  },
  roomsButtonText: {
    color: '#34C759',
    fontSize: 14,
    fontWeight: '600',
  },
  contractsButton: {
    borderRightWidth: 1,
    borderRightColor: '#F0F0F0',
  },
  contractsButtonText: {
    color: '#FF9500',
    fontSize: 14,
    fontWeight: '600',
  },
  deleteButton: {},
  deleteButtonText: {
    color: '#FF3B30',
    fontSize: 14,
    fontWeight: '600',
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
    marginBottom: 30,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF9500',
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
    backgroundColor: '#FF9500',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
});
