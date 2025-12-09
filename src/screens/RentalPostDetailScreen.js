import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AuthContext } from '../contexts/AuthContext';
import rentalPostService from '../services/rentalPostService';
import favoriteService from '../services/favoriteService';
import reviewService from '../services/reviewService';
import chatService from '../services/chatService';

const { width } = Dimensions.get('window');

export default function RentalPostDetailScreen({ route, navigation }) {
  const { postId } = route.params;
  const { user } = useContext(AuthContext);
  const [post, setPost] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteId, setFavoriteId] = useState(null); // Track favorite ID for deletion
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  useEffect(() => {
    loadPostDetail();
  }, [postId]);

  const loadPostDetail = async () => {
    try {
      setLoading(true);
      
      console.log('📡 Loading post detail for ID:', postId);
      console.log('🔍 Post ID type:', typeof postId);
      
      if (!postId) {
        throw new Error('Post ID is missing or invalid');
      }
      
      let postData = null;
      
      try {
        // Try to get post by ID first
        postData = await rentalPostService.getPostById(postId);
        console.log('📦 Post loaded via getById:', JSON.stringify(postData, null, 2));
      } catch (getByIdError) {
        console.warn('⚠️ getPostById failed, trying fallback to getAllPosts:', getByIdError.message);
        
        // Fallback: Get all posts and find the one we need
        try {
          const allPosts = await rentalPostService.getAllPosts();
          console.log(`📦 Loaded ${allPosts.length} posts, searching for ID: ${postId}`);
          
          postData = allPosts.find(p => p.id === postId || p.id === String(postId));
          
          if (!postData) {
            console.error('❌ Post not found in getAllPosts');
            throw getByIdError; // Throw original error
          }
          
          console.log('✅ Found post via getAllPosts fallback');
        } catch (fallbackError) {
          console.error('❌ Fallback also failed:', fallbackError);
          throw getByIdError; // Throw original error
        }
      }
      
      if (!postData) {
        throw new Error('Post data is null or undefined');
      }
      
      setPost(postData);
      
      // Check if post is favorited
      try {
        const favoriteStatus = await favoriteService.checkFavorite(postId);
        setIsFavorite(favoriteStatus.isFavorite);
        setFavoriteId(favoriteStatus.favoriteId);
      } catch (favError) {
        console.warn('⚠️ Could not load favorite status:', favError);
      }

      // Load reviews if boarding house ID exists
      if (postData.boardingHouseId) {
        try {
          console.log('📡 Loading reviews for house:', postData.boardingHouseId);
          const reviewsData = await reviewService.getReviewsByHouse(postData.boardingHouseId);
          console.log('✅ Reviews loaded:', reviewsData);
          setReviews(Array.isArray(reviewsData) ? reviewsData.slice(0, 3) : []); // Show only first 3
        } catch (reviewError) {
          console.warn('⚠️ Could not load reviews:', reviewError);
          setReviews([]); // Set empty array if reviews fail to load
        }
      }
    } catch (error) {
      console.error('❌ Error loading post detail:', error);
      console.error('❌ Error message:', error.message);
      console.error('❌ Error stack:', error.stack);
      
      let errorMsg = 'Unable to load post details.\n\n';
      
      if (error.message.includes('500')) {
        errorMsg += '⚠️ Server Error (500): The backend service encountered an error.\n\n';
        errorMsg += 'Possible causes:\n';
        errorMsg += '• Database connection issue\n';
        errorMsg += '• Missing or invalid post data\n';
        errorMsg += '• External service (Room/House/Account API) is down\n';
        errorMsg += '• AutoMapper configuration error\n\n';
        errorMsg += 'Please check:\n';
        errorMsg += `• Post ID: ${postId}\n`;
        errorMsg += '• Backend logs for detailed error\n';
        errorMsg += '• All microservices are running';
      } else {
        errorMsg += error.message || 'Unknown error';
      }
      
      Alert.alert(
        'Error Loading Post', 
        errorMsg,
        [
          { text: 'Go Back', onPress: () => navigation.goBack() },
          { text: 'Retry', onPress: loadPostDetail }
        ]
      );
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavorite = async () => {
    try {
      if (isFavorite) {
        // Remove from favorites using favoriteId
        if (!favoriteId) {
          throw new Error('Favorite ID not found');
        }
        await favoriteService.removeFavorite(favoriteId);
        setIsFavorite(false);
        setFavoriteId(null);
        Alert.alert('Thành công', 'Đã xóa khỏi yêu thích');
      } else {
        // Add to favorites
        const result = await favoriteService.addFavorite(postId);
        const newFavoriteId = result?.id || result?.Id || result?.data?.id || result?.data?.Id;
        setIsFavorite(true);
        setFavoriteId(newFavoriteId);
        Alert.alert('Thành công', 'Đã thêm vào yêu thích');
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
      Alert.alert('Lỗi', error.message || 'Không thể cập nhật trạng thái yêu thích');
    }
  };

  const handleSendRequest = () => {
    navigation.navigate('SendRentalRequest', { postId, post });
  };

  const handleChatWithOwner = async () => {
    // Check for authorId with both camelCase and PascalCase
    const ownerId = post?.authorId || post?.AuthorId;
    
    if (!ownerId) {
      console.error('❌ Missing authorId in post:', JSON.stringify(post, null, 2));
      Alert.alert('Lỗi', 'Không tìm thấy thông tin chủ nhà. Vui lòng thử lại.');
      return;
    }

    try {
      console.log('💬 Creating conversation for post:', postId);
      console.log('📝 Post data:', {
        id: post.id || post.Id,
        authorId: ownerId,
        title: post.title || post.Title
      });
      
      // Validate postId
      if (!postId) {
        throw new Error('Post ID is missing');
      }
      
      // Create or get existing conversation (passing ownerId)
      const conversation = await chatService.createConversation(postId, ownerId);
      console.log('✅ Conversation response:', JSON.stringify(conversation, null, 2));
      
      // Backend returns ChatRoomResponse: { id, ownerId, userId, ... }
      // The 'id' field IS the chatRoomId
      let chatRoomId = conversation.id || conversation.Id || 
                       conversation.chatRoomId || conversation.ChatRoomId ||
                       conversation.data?.id || conversation.data?.Id ||
                       conversation.data?.chatRoomId || conversation.data?.ChatRoomId;
      
      console.log('🔑 Extracted chatRoomId:', chatRoomId);
      
      if (!chatRoomId) {
        console.error('❌ Full conversation object:', conversation);
        throw new Error('No chatRoomId in response. Response: ' + JSON.stringify(conversation));
      }
      
      navigation.navigate('ChatDetail', {
        chatId: chatRoomId,
        recipientName: post.authorName || post.AuthorName || 'Chủ nhà',
        recipientAvatar: null,
      });
      
    } catch (error) {
      console.error('❌ Error starting chat:', error);
      console.error('❌ Error response:', error.response?.data);
      console.error('❌ Error status:', error.response?.status);
      
      let errorMessage = 'Unable to start chat.\n\n';
      
      if (error.response?.status === 500) {
        errorMessage += '⚠️ Server Error (500)\n\n';
        errorMessage += 'Possible causes:\n';
        errorMessage += '• Post might not exist in database\n';
        errorMessage += '• Backend service error\n';
        errorMessage += '• Database connection issue\n\n';
        errorMessage += `Post ID: ${postId}\n`;
        errorMessage += `Error: ${error.response?.data?.message || error.response?.data || 'Unknown error'}`;
      } else if (error.response?.status === 401) {
        errorMessage += '⚠️ Authentication Error\n\n';
        errorMessage += 'Please try logging out and logging in again.';
      } else if (error.response?.status === 404) {
        errorMessage += '⚠️ Post Not Found\n\n';
        errorMessage += 'This post might have been deleted.';
      } else {
        errorMessage += error.response?.data?.message || error.message || 'Unknown error';
      }
      
      Alert.alert(
        'Chat Error', 
        errorMessage,
        [
          { text: 'OK' }
        ]
      );
    }
  };

  const handleViewAllReviews = () => {
    if (post?.boardingHouseId) {
      navigation.navigate('BoardingHouseDetail', { houseId: post.boardingHouseId });
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('vi-VN');
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (!post) {
    return (
      <View style={styles.centerContainer}>
        <Text>Post not found</Text>
      </View>
    );
  }

  const images = post.imageUrls && post.imageUrls.length > 0
    ? post.imageUrls
    : ['https://via.placeholder.com/400x300?text=No+Image'];

  // Extract data from nested objects
  const price = post.room?.price || post.price || 0;
  const area = post.room?.area || post.area || 0;
  const address = post.boardingHouse?.location?.fullAddress || post.address || 'No address available';
  const provinceName = post.boardingHouse?.location?.provinceName || '';
  const districtName = post.boardingHouse?.location?.districtName || '';
  const communeName = post.boardingHouse?.location?.communeName || '';
  const viewCount = post.viewCount || 0;

  return (
    <ScrollView style={styles.container}>
      {/* Image Gallery */}
      <View style={styles.imageContainer}>
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={(event) => {
            const index = Math.round(event.nativeEvent.contentOffset.x / width);
            setCurrentImageIndex(index);
          }}
          scrollEventThrottle={16}
        >
          {images.map((uri, index) => (
            <Image
              key={index}
              source={{ uri }}
              style={styles.image}
              resizeMode="cover"
            />
          ))}
        </ScrollView>
        
        {/* Image Counter */}
        <View style={styles.imageCounter}>
          <Text style={styles.imageCounterText}>
            {currentImageIndex + 1} / {images.length}
          </Text>
        </View>

        {/* View Count Badge */}
        <View style={styles.viewCountBadge}>
          <Ionicons name="eye-outline" size={14} color="#FFF" />
          <Text style={styles.viewCountText}>{viewCount} views</Text>
        </View>

        {/* Favorite Button */}
        <TouchableOpacity
          style={styles.favoriteButton}
          onPress={handleToggleFavorite}
        >
          <Ionicons
            name={isFavorite ? 'heart' : 'heart-outline'}
            size={28}
            color={isFavorite ? '#FF0000' : '#FFF'}
          />
        </TouchableOpacity>
      </View>

      {/* Post Info */}
      <View style={styles.infoContainer}>
        <Text style={styles.title}>{post.title}</Text>
        
        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatPrice(price)}/month</Text>
          <View style={styles.statusBadge}>
            {post.postStatus === 0 ? (
              <>
                <Ionicons name="checkmark-circle" size={16} color="#34C759" />
                <Text style={[styles.statusText, { color: '#34C759' }]}>Available</Text>
              </>
            ) : post.postStatus === 1 ? (
              <>
                <Ionicons name="time" size={16} color="#FF9500" />
                <Text style={[styles.statusText, { color: '#FF9500' }]}>Pending</Text>
              </>
            ) : post.postStatus === 2 ? (
              <>
                <Ionicons name="close-circle" size={16} color="#FF3B30" />
                <Text style={[styles.statusText, { color: '#FF3B30' }]}>Rejected</Text>
              </>
            ) : (
              <>
                <Ionicons name="pause-circle" size={16} color="#8E8E93" />
                <Text style={[styles.statusText, { color: '#8E8E93' }]}>Inactive</Text>
              </>
            )}
          </View>
        </View>

        {/* Room Details Grid */}
        <View style={styles.detailsGrid}>
          <View style={styles.detailCard}>
            <Ionicons name="resize" size={20} color="#007AFF" />
            <Text style={styles.detailLabel}>Area</Text>
            <Text style={styles.detailValue}>{area}m²</Text>
          </View>
          
          <View style={styles.detailCard}>
            <Ionicons name="bed" size={20} color="#007AFF" />
            <Text style={styles.detailLabel}>Room</Text>
            <Text style={styles.detailValue}>{post.room?.roomName || post.roomName || 'N/A'}</Text>
          </View>
          
          <View style={styles.detailCard}>
            <Ionicons name="eye" size={20} color="#007AFF" />
            <Text style={styles.detailLabel}>Views</Text>
            <Text style={styles.detailValue}>{viewCount}</Text>
          </View>
        </View>

        {/* Address */}
        <View style={styles.infoRow}>
          <Ionicons name="location" size={20} color="#007AFF" />
          <Text style={styles.infoText}>{address}</Text>
        </View>

        {/* House Name */}
        {post.houseName && post.houseName !== 'N/A' && (
          <View style={styles.infoRow}>
            <Ionicons name="home" size={20} color="#007AFF" />
            <Text style={styles.infoText}>{post.houseName}</Text>
          </View>
        )}

        {/* Author */}
        <View style={styles.infoRow}>
          <Ionicons name="person" size={20} color="#007AFF" />
          <Text style={styles.infoText}>Posted by: {post.authorName || 'Unknown'}</Text>
        </View>

        {/* Contact Phone */}
        {post.contactPhone && (
          <View style={styles.infoRow}>
            <Ionicons name="call" size={20} color="#007AFF" />
            <Text style={styles.infoText}>{post.contactPhone}</Text>
          </View>
        )}

        {/* Posted Date */}
        <View style={styles.infoRow}>
          <Ionicons name="calendar" size={20} color="#007AFF" />
          <Text style={styles.infoText}>Posted: {post.createdAt ? formatDate(post.createdAt) : 'N/A'}</Text>
        </View>
      </View>

      {/* Description */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Description</Text>
        <Text style={styles.description}>{post.description || post.content || 'No description available'}</Text>
      </View>

      {/* Reviews Section */}
      {reviews.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Reviews</Text>
            <View style={styles.ratingContainer}>
              <Ionicons name="star" size={20} color="#FFD700" />
              <Text style={styles.averageRating}>
                {(reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)}
              </Text>
              <Text style={styles.reviewCount}>({reviews.length})</Text>
            </View>
          </View>
          
          {reviews.map((review) => (
            <View key={review.id} style={styles.reviewCard}>
              <View style={styles.reviewHeader}>
                <View style={styles.reviewerInfo}>
                  <View style={styles.avatar}>
                    <Ionicons name="person" size={20} color="#FFF" />
                  </View>
                  <Text style={styles.reviewerName}>{review.userName}</Text>
                </View>
                <View style={styles.ratingRow}>
                  {[...Array(5)].map((_, i) => (
                    <Ionicons
                      key={i}
                      name={i < review.rating ? 'star' : 'star-outline'}
                      size={16}
                      color="#FFD700"
                    />
                  ))}
                </View>
              </View>
              <Text style={styles.reviewComment}>{review.content || review.comment}</Text>
              <Text style={styles.reviewDate}>{formatDate(review.createdAt)}</Text>
            </View>
          ))}
          
          <TouchableOpacity style={styles.viewAllButton} onPress={handleViewAllReviews}>
            <Text style={styles.viewAllButtonText}>View All Reviews</Text>
            <Ionicons name="arrow-forward" size={16} color="#007AFF" />
          </TouchableOpacity>
        </View>
      )}

      {/* Action Buttons - Only show if user is not the owner */}
      {user && post && user.id !== post.authorId && (
        <View style={styles.actionContainer}>
          <TouchableOpacity
            style={[styles.button, styles.chatButton]}
            onPress={handleChatWithOwner}
          >
            <Ionicons name="chatbubbles" size={20} color="#FFF" />
            <Text style={styles.buttonText}>Chat</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.requestButton]}
            onPress={handleSendRequest}
          >
            <Ionicons name="paper-plane" size={20} color="#FFF" />
            <Text style={styles.buttonText}>Request</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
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
  },
  imageContainer: {
    width: width,
    height: 300,
    position: 'relative',
  },
  image: {
    width: width,
    height: 300,
  },
  imageCounter: {
    position: 'absolute',
    bottom: 15,
    right: 15,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  imageCounterText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  viewCountBadge: {
    position: 'absolute',
    bottom: 15,
    left: 15,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  viewCountText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  favoriteButton: {
    position: 'absolute',
    top: 15,
    right: 15,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 25,
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoContainer: {
    backgroundColor: '#FFF',
    padding: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  price: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  detailsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  detailCard: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 8,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 4,
  },
  areaTag: {
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  areaText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoText: {
    marginLeft: 10,
    fontSize: 16,
    color: '#666',
    flex: 1,
  },
  section: {
    backgroundColor: '#FFF',
    padding: 20,
    marginTop: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  averageRating: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 4,
  },
  reviewCount: {
    fontSize: 14,
    color: '#666',
  },
  viewAllText: {
    fontSize: 14,
    color: '#007AFF',
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    color: '#666',
  },
  reviewCard: {
    backgroundColor: '#F9F9F9',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  reviewerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  reviewerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  ratingRow: {
    flexDirection: 'row',
  },
  reviewComment: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 8,
  },
  reviewDate: {
    fontSize: 12,
    color: '#999',
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  viewAllButtonText: {
    fontSize: 15,
    color: '#007AFF',
    fontWeight: '600',
  },
  actionContainer: {
    flexDirection: 'row',
    padding: 15,
    backgroundColor: '#FFF',
    marginTop: 10,
    gap: 10,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 15,
    borderRadius: 10,
    gap: 8,
  },
  chatButton: {
    backgroundColor: '#FF9500',
  },
  contactButton: {
    backgroundColor: '#34C759',
  },
  requestButton: {
    backgroundColor: '#007AFF',
  },
  buttonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
