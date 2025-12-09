import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import rentalPostService from '../services/rentalPostService';
import boardingHouseService from '../services/boardingHouseService';

export default function SearchRoomsScreen({ navigation }) {
  const [posts, setPosts] = useState([]);
  const [topRankedHouses, setTopRankedHouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    minPrice: '',
    maxPrice: '',
    location: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load rental posts and top ranked houses in parallel
      const [postsData, topHousesData] = await Promise.all([
        rentalPostService.getAllPosts(),
        boardingHouseService.getTopRanked(5),
      ]);

      setPosts(postsData);
      setTopRankedHouses(topHousesData);
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'Failed to load data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleSearch = async () => {
    try {
      setLoading(true);

      const searchFilters = {
        location: searchQuery || filters.location,
        minPrice: filters.minPrice ? parseFloat(filters.minPrice) : undefined,
        maxPrice: filters.maxPrice ? parseFloat(filters.maxPrice) : undefined,
      };

      const results = await rentalPostService.searchPosts(searchFilters);
      setPosts(results);
    } catch (error) {
      console.error('Search error:', error);
      Alert.alert('Error', 'Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePostPress = (post) => {
    navigation.navigate('RentalPostDetail', { postId: post.id });
  };

  const handleHousePress = (house) => {
    navigation.navigate('BoardingHouseDetail', { houseId: house.id });
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  const renderPostCard = ({ item }) => {
    const imageUrl = item.imageUrls && item.imageUrls.length > 0
      ? item.imageUrls[0]
      : 'https://via.placeholder.com/300x200?text=No+Image';
    
    // Get data from nested objects
    const price = item.room?.price || item.price || 0;
    const area = item.room?.area || item.area || 0;
    const address = item.boardingHouse?.location?.fullAddress || item.address || 'No address';
    const authorName = item.authorName || 'Unknown';
    const contactPhone = item.contactPhone || '';
    const viewCount = item.viewCount || 0;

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
        {/* View count badge */}
        <View style={styles.viewCountBadge}>
          <Ionicons name="eye-outline" size={12} color="#FFF" />
          <Text style={styles.viewCountText}>{viewCount}</Text>
        </View>
        <View style={styles.postInfo}>
          <Text style={styles.postTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <View style={styles.postDetails}>
            <View style={styles.detailRow}>
              <Ionicons name="location-outline" size={16} color="#666" />
              <Text style={styles.detailText} numberOfLines={1}>
                {address}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Ionicons name="home-outline" size={16} color="#666" />
              <Text style={styles.detailText}>
                {item.houseName || 'Boarding House'}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Ionicons name="person-outline" size={16} color="#666" />
              <Text style={styles.detailText} numberOfLines={1}>
                {authorName} {contactPhone ? `• ${contactPhone}` : ''}
              </Text>
            </View>
            <View style={styles.priceRow}>
              <Text style={styles.price}>{formatPrice(price)}</Text>
              <Text style={styles.area}>{area}m²</Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderTopHouseCard = ({ item }) => (
    <TouchableOpacity
      style={styles.topHouseCard}
      onPress={() => handleHousePress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.topHouseInfo}>
        <Text style={styles.topHouseName} numberOfLines={1}>
          {item.name}
        </Text>
        <View style={styles.ratingRow}>
          <Ionicons name="star" size={16} color="#FFD700" />
          <Text style={styles.ratingText}>
            {item.averageRating.toFixed(1)} ({item.totalReviews} reviews)
          </Text>
        </View>
        <Text style={styles.topHouseAddress} numberOfLines={1}>
          {item.address}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search-outline" size={20} color="#999" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by location..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={handleSearch}
        />
        <TouchableOpacity onPress={handleSearch}>
          <Ionicons name="send-outline" size={20} color="#007AFF" />
        </TouchableOpacity>
      </View>

      {/* Filter Options */}
      <View style={styles.filterContainer}>
        <TextInput
          style={styles.filterInput}
          placeholder="Min Price"
          keyboardType="numeric"
          value={filters.minPrice}
          onChangeText={(value) => setFilters({ ...filters, minPrice: value })}
        />
        <TextInput
          style={styles.filterInput}
          placeholder="Max Price"
          keyboardType="numeric"
          value={filters.maxPrice}
          onChangeText={(value) => setFilters({ ...filters, maxPrice: value })}
        />
      </View>

      {/* Top Ranked Houses */}
      {topRankedHouses.length > 0 && (
        <View style={styles.topRankedSection}>
          <Text style={styles.sectionTitle}>🏆 Top Rated Boarding Houses</Text>
          <FlatList
            data={topRankedHouses}
            renderItem={renderTopHouseCard}
            keyExtractor={(item) => item.id.toString()}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.topRankedList}
          />
        </View>
      )}

      {/* Recent Posts Title */}
      <Text style={styles.sectionTitle}>📋 Latest Listings</Text>
    </View>
  );

  if (loading && posts.length === 0) {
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
        data={posts}
        renderItem={renderPostCard}
        keyExtractor={(item) => item.id.toString()}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={80} color="#CCC" />
            <Text style={styles.emptyText}>No listings found</Text>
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
  headerContainer: {
    backgroundColor: '#FFF',
    paddingBottom: 10,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F0F0',
    borderRadius: 10,
    margin: 15,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    gap: 10,
    marginBottom: 10,
  },
  filterInput: {
    flex: 1,
    backgroundColor: '#F0F0F0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  topRankedSection: {
    marginTop: 10,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginHorizontal: 15,
    marginBottom: 10,
    color: '#333',
  },
  topRankedList: {
    paddingHorizontal: 10,
  },
  topHouseCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 15,
    marginHorizontal: 5,
    width: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  topHouseInfo: {
    flex: 1,
  },
  topHouseName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  ratingText: {
    marginLeft: 5,
    fontSize: 14,
    color: '#666',
  },
  topHouseAddress: {
    fontSize: 12,
    color: '#999',
  },
  listContent: {
    paddingBottom: 20,
  },
  postCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    marginHorizontal: 15,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  postImage: {
    width: '100%',
    height: 200,
    backgroundColor: '#EEE',
  },
  postInfo: {
    padding: 15,
  },
  postTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  postDetails: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#EEE',
  },
  price: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  area: {
    fontSize: 14,
    color: '#666',
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 5,
  },
  viewCountBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewCountText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    marginTop: 20,
    fontSize: 16,
    color: '#999',
  },
});
