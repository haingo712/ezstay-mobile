import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import favoriteService from '../services/favoriteService';
import rentalPostService from '../services/rentalPostService';

export default function FavoritesScreen({ navigation }) {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadFavorites();
    }, [])
  );

  const loadFavorites = async () => {
    try {
      setLoading(true);
      
      const favoritesData = await favoriteService.getMyFavorites();
      
      // Load full post details for each favorite and keep favoriteId
      // Handle case where post may have been deleted
      const postsPromises = favoritesData.map(async (fav) => {
        const postId = fav.postId || fav.PostId;
        const favoriteId = fav.id || fav.Id; // Keep the favorite record ID
        try {
          const post = await rentalPostService.getPostById(postId);
          if (post) {
            return { ...post, favoriteId }; // Attach favoriteId to post object
          }
          // Post was deleted, return placeholder to allow removal
          return {
            id: postId,
            favoriteId,
            title: '[Bài đăng đã bị xóa]',
            isDeleted: true,
            imageUrls: [],
            address: 'N/A',
            price: 0,
            area: 0,
          };
        } catch (error) {
          console.warn(`Post ${postId} not found, may have been deleted`);
          // Return placeholder for deleted post
          return {
            id: postId,
            favoriteId,
            title: '[Bài đăng đã bị xóa]',
            isDeleted: true,
            imageUrls: [],
            address: 'N/A',
            price: 0,
            area: 0,
          };
        }
      });
      
      const posts = await Promise.all(postsPromises);
      setFavorites(posts.filter(p => p !== null));
    } catch (error) {
      console.error('Error loading favorites:', error);
      Alert.alert('Error', 'Unable to load favorites');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadFavorites();
    setRefreshing(false);
  };

  const handleRemoveFavorite = async (favoriteId, postId) => {
    Alert.alert(
      'Confirm',
      'Are you sure you want to remove this from favorites?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              // Use favoriteId (not postId) to remove from backend
              await favoriteService.removeFavorite(favoriteId);
              setFavorites(favorites.filter(post => post.id !== postId));
              Alert.alert('Success', 'Removed from favorites');
            } catch (error) {
              Alert.alert('Error', 'Unable to remove from favorites');
            }
          },
        },
      ]
    );
  };

  const handlePostPress = (post) => {
    // Don't navigate if post was deleted
    if (post.isDeleted) {
      Alert.alert('Thông báo', 'Bài đăng này đã bị xóa. Bạn có thể xóa khỏi danh sách yêu thích.');
      return;
    }
    navigation.navigate('RentalPostDetail', { postId: post.id });
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  const renderPostCard = ({ item }) => {
    // Handle deleted posts
    if (item.isDeleted) {
      return (
        <View style={[styles.postCard, { backgroundColor: '#f5f5f5', opacity: 0.7 }]}>
          <View style={[styles.postImage, { backgroundColor: '#ddd', justifyContent: 'center', alignItems: 'center' }]}>
            <Ionicons name="trash-outline" size={40} color="#999" />
          </View>
          
          <View style={styles.postInfo}>
            <Text style={[styles.postTitle, { color: '#999' }]} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={{ color: '#999', fontSize: 12, marginTop: 5 }}>
              Bài đăng này đã bị xóa
            </Text>
          </View>

          <TouchableOpacity
            style={styles.removeButton}
            onPress={() => handleRemoveFavorite(item.favoriteId, item.id)}
          >
            <Ionicons name="close-circle" size={24} color="#FF3B30" />
          </TouchableOpacity>
        </View>
      );
    }

    const imageUrl = item.imageUrls && item.imageUrls.length > 0
      ? item.imageUrls[0]
      : 'https://via.placeholder.com/150x150?text=No+Image';

    return (
      <TouchableOpacity
        style={styles.postCard}
        onPress={() => handlePostPress(item)}
        activeOpacity={0.7}
      >
        <Image
          source={{ uri: imageUrl }}
          style={styles.postImage}
          resizeMode="cover"
        />
        
        <View style={styles.postInfo}>
          <Text style={styles.postTitle} numberOfLines={2}>
            {item.title}
          </Text>
          
          <View style={styles.detailRow}>
            <Ionicons name="location-outline" size={14} color="#666" />
            <Text style={styles.detailText} numberOfLines={1}>
              {item.address || 'No address'}
            </Text>
          </View>
          
          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatPrice(item.price)}</Text>
            <Text style={styles.area}>{item.area}m²</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.removeButton}
          onPress={() => handleRemoveFavorite(item.favoriteId, item.id)}
        >
          <Ionicons name="heart" size={24} color="#FF0000" />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={favorites}
        renderItem={renderPostCard}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="heart-outline" size={80} color="#CCC" />
            <Text style={styles.emptyText}>No favorite posts yet</Text>
            <TouchableOpacity
              style={styles.browseButton}
              onPress={() => navigation.navigate('SearchTab')}
            >
              <Text style={styles.browseButtonText}>Explore Now</Text>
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
  listContent: {
    padding: 15,
  },
  postCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    marginBottom: 15,
    flexDirection: 'row',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  postImage: {
    width: 120,
    height: 120,
    backgroundColor: '#EEE',
  },
  postInfo: {
    flex: 1,
    padding: 12,
    justifyContent: 'space-between',
  },
  postTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailText: {
    marginLeft: 5,
    fontSize: 13,
    color: '#666',
    flex: 1,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  price: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  area: {
    fontSize: 12,
    color: '#666',
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 5,
  },
  removeButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 20,
    padding: 6,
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
  browseButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
  },
  browseButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
