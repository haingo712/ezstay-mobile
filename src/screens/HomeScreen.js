import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import rentalPostService from '../services/rentalPostService';

const { width } = Dimensions.get('window');

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilterModal, setShowFilterModal] = useState(false);
  
  // Data states
  const [allPosts, setAllPosts] = useState([]);
  const [filteredPosts, setFilteredPosts] = useState([]);
  
  // Filter states
  const [filters, setFilters] = useState({
    minPrice: '',
    maxPrice: '',
    minArea: '',
    maxArea: '',
    location: '',
  });

  useEffect(() => {
    loadHomeData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [searchQuery, allPosts, filters]);

  const loadHomeData = async () => {
    try {
      setLoading(true);
      console.log('🏠 Loading home screen data...');
      
      // Load all posts
      const posts = await rentalPostService.getAllPosts().catch(err => {
        console.error('❌ Failed to load posts:', err.message);
        return [];
      });

      console.log(`✅ Loaded ${posts.length} posts`);
      
      setAllPosts(posts);
      setFilteredPosts(posts);
    } catch (error) {
      console.error('💥 Error loading home data:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let results = [...allPosts];

    // Search by name or address
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      results = results.filter(post => 
        post.title?.toLowerCase().includes(query) ||
        post.address?.toLowerCase().includes(query) ||
        post.houseName?.toLowerCase().includes(query)
      );
    }

    // Price filter
    if (filters.minPrice) {
      results = results.filter(post => post.price >= parseInt(filters.minPrice));
    }
    if (filters.maxPrice) {
      results = results.filter(post => post.price <= parseInt(filters.maxPrice));
    }

    // Area filter
    if (filters.minArea) {
      results = results.filter(post => post.area >= parseInt(filters.minArea));
    }
    if (filters.maxArea) {
      results = results.filter(post => post.area <= parseInt(filters.maxArea));
    }

    // Location filter
    if (filters.location.trim()) {
      const location = filters.location.toLowerCase();
      results = results.filter(post =>
        post.address?.toLowerCase().includes(location)
      );
    }

    setFilteredPosts(results);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadHomeData();
    setRefreshing(false);
  };

  const handleSearch = () => {
    // Search is applied automatically via useEffect
    console.log('🔍 Searching:', searchQuery);
  };

  const clearFilters = () => {
    setFilters({
      minPrice: '',
      maxPrice: '',
      minArea: '',
      maxArea: '',
      location: '',
    });
    setSearchQuery('');
    setShowFilterModal(false);
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  const renderFeaturedPost = ({ item }) => {
    const imageUrl = item.imageUrls && item.imageUrls.length > 0
      ? item.imageUrls[0]
      : 'https://via.placeholder.com/300x200?text=No+Image';

    return (
      <TouchableOpacity
        style={styles.postCard}
        onPress={() => navigation.navigate('RentalPostDetail', { postId: item.id })}
      >
        <Image source={{ uri: imageUrl }} style={styles.postImage} />
        <View style={styles.postContent}>
          <Text style={styles.postTitle} numberOfLines={2}>{item.title}</Text>
          <View style={styles.postMeta}>
            <Ionicons name="location-outline" size={14} color="#6b7280" />
            <Text style={styles.postAddress} numberOfLines={1}>{item.address || 'N/A'}</Text>
          </View>
          <View style={styles.postFooter}>
            <Text style={styles.postPrice}>{formatPrice(item.price)}</Text>
            <View style={styles.postArea}>
              <Text style={styles.postAreaText}>{item.area}m²</Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      {/* Hero Section */}
      <View style={styles.hero}>
        <View style={styles.heroContent}>
          <Text style={styles.greeting}>Welcome back!</Text>
          <Text style={styles.userName}>{user?.fullName || 'User'}</Text>
          <Text style={styles.subtitle}>Find your perfect room today</Text>
        </View>
      </View>

      {/* Quick Search */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={20} color="#9ca3af" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name or address..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color="#9ca3af" />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity style={styles.filterButton} onPress={() => setShowFilterModal(true)}>
          <Ionicons name="options" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Filter Results Info */}
      {(searchQuery || Object.values(filters).some(f => f)) && (
        <View style={styles.filterInfo}>
          <Text style={styles.filterInfoText}>
            {filteredPosts.length} result{filteredPosts.length !== 1 ? 's' : ''} found
          </Text>
          <TouchableOpacity onPress={clearFilters}>
            <Text style={styles.clearFiltersText}>Clear All</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Featured Posts */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {searchQuery || Object.values(filters).some(f => f) ? '🔍 Search Results' : '📋 Latest Listings'}
          </Text>
          <Text style={styles.postCount}>{filteredPosts.length} posts</Text>
        </View>
        {filteredPosts.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="search-outline" size={60} color="#d1d5db" />
            <Text style={styles.emptyText}>
              {searchQuery || Object.values(filters).some(f => f) 
                ? 'No posts match your search'
                : 'No listings available'}
            </Text>
          </View>
        ) : (
          <View style={styles.postsGrid}>
            {filteredPosts.map((post) => (
              <View key={post.id} style={styles.postCardWrapper}>
                {renderFeaturedPost({ item: post })}
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => setShowFilterModal(true)}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#dbeafe' }]}>
              <Ionicons name="filter" size={24} color="#2563eb" />
            </View>
            <Text style={styles.actionText}>Filter</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => navigation.navigate('ChatTab')}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#dcfce7' }]}>
              <Ionicons name="chatbubbles" size={24} color="#16a34a" />
            </View>
            <Text style={styles.actionText}>Messages</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => navigation.navigate('FavoritesTab')}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#fef3c7' }]}>
              <Ionicons name="heart" size={24} color="#eab308" />
            </View>
            <Text style={styles.actionText}>Favorites</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => navigation.navigate('ProfileTab')}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#fce7f3' }]}>
              <Ionicons name="person" size={24} color="#db2777" />
            </View>
            <Text style={styles.actionText}>Profile</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Spacer */}
      <View style={{ height: 40 }} />

      {/* Filter Modal */}
      <Modal
        visible={showFilterModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowFilterModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Posts</Text>
              <TouchableOpacity onPress={() => setShowFilterModal(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {/* Price Range */}
              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>Price Range (VND)</Text>
                <View style={styles.rangeInputs}>
                  <TextInput
                    style={styles.rangeInput}
                    placeholder="Min"
                    keyboardType="numeric"
                    value={filters.minPrice}
                    onChangeText={(text) => setFilters(prev => ({ ...prev, minPrice: text }))}
                  />
                  <Text style={styles.rangeSeparator}>—</Text>
                  <TextInput
                    style={styles.rangeInput}
                    placeholder="Max"
                    keyboardType="numeric"
                    value={filters.maxPrice}
                    onChangeText={(text) => setFilters(prev => ({ ...prev, maxPrice: text }))}
                  />
                </View>
              </View>

              {/* Area Range */}
              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>Area (m²)</Text>
                <View style={styles.rangeInputs}>
                  <TextInput
                    style={styles.rangeInput}
                    placeholder="Min"
                    keyboardType="numeric"
                    value={filters.minArea}
                    onChangeText={(text) => setFilters(prev => ({ ...prev, minArea: text }))}
                  />
                  <Text style={styles.rangeSeparator}>—</Text>
                  <TextInput
                    style={styles.rangeInput}
                    placeholder="Max"
                    keyboardType="numeric"
                    value={filters.maxArea}
                    onChangeText={(text) => setFilters(prev => ({ ...prev, maxArea: text }))}
                  />
                </View>
              </View>

              {/* Location */}
              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>Location</Text>
                <TextInput
                  style={styles.filterInput}
                  placeholder="Enter location (city, district...)"
                  value={filters.location}
                  onChangeText={(text) => setFilters(prev => ({ ...prev, location: text }))}
                />
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.modalButton, styles.clearButton]}
                onPress={clearFilters}
              >
                <Text style={styles.clearButtonText}>Clear All</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.applyButton]}
                onPress={() => setShowFilterModal(false)}
              >
                <Text style={styles.applyButtonText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6b7280',
  },
  
  // Hero Section
  hero: {
    backgroundColor: '#2563eb',
    paddingTop: 60,
    paddingBottom: 30,
    paddingHorizontal: 20,
  },
  heroContent: {
    alignItems: 'flex-start',
  },
  greeting: {
    fontSize: 14,
    color: '#bfdbfe',
    marginBottom: 4,
  },
  userName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#dbeafe',
  },

  // Search Section
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginTop: -20,
    marginBottom: 20,
    gap: 12,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    height: 50,
    fontSize: 16,
    color: '#1f2937',
  },
  filterButton: {
    backgroundColor: '#2563eb',
    width: 50,
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  filterInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  filterInfoText: {
    fontSize: 14,
    color: '#1f2937',
    fontWeight: '600',
  },
  clearFiltersText: {
    fontSize: 14,
    color: '#2563eb',
    fontWeight: '600',
  },

  // Stats Section - REMOVED
  // Section
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  postCount: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '600',
  },
  seeAll: {
    fontSize: 14,
    color: '#2563eb',
    fontWeight: '600',
  },

  // Featured Posts
  postsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 15,
    gap: 12,
  },
  postCardWrapper: {
    width: (width - 52) / 2, // 2 columns with padding
  },
  postCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  postImage: {
    width: '100%',
    height: 120,
    backgroundColor: '#e5e7eb',
  },
  postContent: {
    padding: 12,
  },
  postTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 8,
    height: 36, // 2 lines max
  },
  postMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  postAddress: {
    fontSize: 12,
    color: '#6b7280',
    marginLeft: 4,
    flex: 1,
  },
  postFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  postPrice: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2563eb',
  },
  postArea: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  postAreaText: {
    fontSize: 12,
    color: '#6b7280',
  },

  // Quick Actions
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    gap: 12,
  },
  actionCard: {
    width: (width - 52) / 4,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionText: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptyText: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 12,
  },

  // Filter Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  modalBody: {
    padding: 20,
  },
  filterGroup: {
    marginBottom: 24,
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  filterInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#1f2937',
  },
  rangeInputs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rangeInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#1f2937',
  },
  rangeSeparator: {
    fontSize: 18,
    color: '#6b7280',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  clearButton: {
    backgroundColor: '#f3f4f6',
  },
  clearButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
  },
  applyButton: {
    backgroundColor: '#2563eb',
  },
  applyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
