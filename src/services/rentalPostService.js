import { API_BASE_URL } from '../config/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Rental Post Service for Mobile App
 * Handles rental posts CRUD and search
 */
class RentalPostService {
  constructor() {
    this.apiUrl = `${API_BASE_URL}/api/RentalPosts`;
  }

  /**
   * Get authorization header with JWT token
   */
  async getAuthHeader() {
    const token = await AsyncStorage.getItem('authToken');
    console.log('🔑 Token retrieved:', token ? `${token.substring(0, 20)}...` : 'NULL');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  }

  /**
   * Normalize API response from PascalCase to camelCase
   * Backend DTO structure:
   * - RoomId: List<Guid>? (array of room IDs)
   * - ImageUrls: List<string>? (array of image URLs)
   * - RoomName, HouseName, AuthorName (additional fields)
   * - Room: RoomDto { Price, Area, ... } (nested)
   * - BoardingHouse: { Location: { FullAddress, ... } } (nested)
   */
  normalizePost(post) {
    if (!post) {
      console.warn('⚠️ normalizePost received null/undefined post');
      return null;
    }

    console.log('🔄 Normalizing post:', JSON.stringify(post, null, 2));

    // Parse imageUrls if it's a JSON string
    let imageUrls = post.imageUrls || post.ImageUrls || [];
    if (Array.isArray(imageUrls) && imageUrls.length > 0 && typeof imageUrls[0] === 'string') {
      try {
        const parsed = JSON.parse(imageUrls[0]);
        if (parsed.urls && Array.isArray(parsed.urls)) {
          imageUrls = parsed.urls;
        }
      } catch (e) {
        // Keep original if parsing fails
      }
    }

    // Extract Room data (for price and area)
    const room = post.room || post.Room || {};
    const boardingHouse = post.boardingHouse || post.BoardingHouse || {};
    const location = boardingHouse.location || boardingHouse.Location || {};

    // Get price - check multiple sources
    const price = post.price ?? post.Price ?? 
                  post.roomPrice ?? post.RoomPrice ?? 
                  room.price ?? room.Price ?? 
                  room.roomPrice ?? room.RoomPrice ?? 0;
    
    // Get area - check multiple sources
    const area = post.area ?? post.Area ?? 
                 post.roomArea ?? post.RoomArea ?? 
                 room.area ?? room.Area ?? 
                 room.roomArea ?? room.RoomArea ?? 0;

    // Get house name - check multiple sources
    const houseName = post.houseName ?? post.HouseName ?? 
                      post.boardingHouseName ?? post.BoardingHouseName ??
                      boardingHouse.houseName ?? boardingHouse.HouseName ??
                      boardingHouse.name ?? boardingHouse.Name ?? null;

    // Get address - check multiple sources
    const address = post.address ?? post.Address ??
                   post.fullAddress ?? post.FullAddress ??
                   location.fullAddress ?? location.FullAddress ?? 
                   location.address ?? location.Address ??
                   boardingHouse.address ?? boardingHouse.Address ?? null;

    // Get room name
    const roomName = post.roomName ?? post.RoomName ?? 
                     room.roomName ?? room.RoomName ?? 
                     room.name ?? room.Name ?? null;

    // Get contact phone
    const contactPhone = post.contactPhone ?? post.ContactPhone ?? 
                         post.phone ?? post.Phone ?? null;

    const normalized = {
      id: post.id || post.Id,
      roomId: post.roomId || post.RoomId || [], // Array of room IDs
      authorId: post.authorId || post.AuthorId,
      boardingHouseId: post.boardingHouseId || post.BoardingHouseId,
      authorName: post.authorName || post.AuthorName || 'Unknown',
      roomName: roomName,
      houseName: houseName,
      title: post.title || post.Title || 'Untitled',
      content: post.content || post.Content || '',
      description: post.content || post.Content || post.description || 'No description available',
      contactPhone: contactPhone,
      imageUrls: imageUrls,
      price: price,
      area: area,
      address: address,
      postStatus: post.postStatus !== undefined ? post.postStatus : (post.PostStatus !== undefined ? post.PostStatus : 0),
      isActive: post.isActive !== undefined ? post.isActive : post.IsActive,
      isApproved: post.isApproved !== undefined ? post.isApproved : post.IsApproved,
      createdAt: post.createdAt || post.CreatedAt || new Date().toISOString(),
      updatedAt: post.updatedAt || post.UpdatedAt || new Date().toISOString(),
      
      // Preserve nested objects for detail screens
      room: room,
      boardingHouse: boardingHouse,
      location: location,
    };

    console.log('✅ Normalized post:', JSON.stringify(normalized, null, 2));
    return normalized;
  }

  /**
   * Normalize detailed rental post data from backend DetailedRentalPostDTO
   * This method handles the comprehensive DTO with all property details
   * @param {Object} post - Raw post data from API
   * @returns {Object} Normalized post
   */
  normalizeDetailedPost(post) {
    if (!post) return null;

    // Handle image URLs (can be array or semicolon-separated string)
    let imageUrls = [];
    if (Array.isArray(post.imageUrls || post.ImageUrls)) {
      imageUrls = post.imageUrls || post.ImageUrls;
    } else if (typeof (post.imageUrls || post.ImageUrls) === 'string') {
      imageUrls = (post.imageUrls || post.ImageUrls).split(';').filter(url => url.trim());
    }

    return {
      id: post.id || post.Id,
      roomId: post.roomId || post.RoomId || [],
      authorId: post.authorId || post.AuthorId,
      boardingHouseId: post.boardingHouseId || post.BoardingHouseId,
      authorName: post.authorName || post.AuthorName || 'Unknown',
      contactPhone: post.contactPhone || post.ContactPhone || 'N/A',
      roomName: post.roomName || post.RoomName || 'N/A',
      houseName: post.houseName || post.HouseName || 'N/A',
      title: post.title || post.Title,
      content: post.content || post.Content,
      description: post.description || post.Description || post.content || post.Content,
      imageUrls: imageUrls,
      price: post.price || post.Price || 0,
      area: post.area || post.Area || 0,
      address: post.address || post.Address || 'N/A',
      district: post.district || post.District || '',
      city: post.city || post.City || '',
      ward: post.ward || post.Ward || '',
      postStatus: post.postStatus || post.PostStatus || 'Unknown',
      isActive: post.isActive !== undefined ? post.isActive : post.IsActive,
      isAvailable: post.isAvailable !== undefined ? post.isAvailable : post.IsAvailable,
      isApproved: post.isApproved !== undefined ? post.isApproved : post.IsApproved,
      approvedAt: post.approvedAt || post.ApprovedAt,
      rejectedAt: post.rejectedAt || post.RejectedAt,
      createdAt: post.createdAt || post.CreatedAt,
      updatedAt: post.updatedAt || post.UpdatedAt,
      
      // Full address for display
      fullAddress: `${post.address || post.Address || ''}, ${post.ward || post.Ward || ''}, ${post.district || post.District || ''}, ${post.city || post.City || ''}`.replace(/^[,\s]+|[,\s]+$/g, ''),
    };
  }

  /**
   * Get all rental posts
   * Note: Backend returns basic post data without nested Room/House info
   * We need to call additional APIs if we need price/area details
   * @returns {Promise<Array>}
   */
  async getAllPosts() {
    try {
      console.log('📡 Fetching all rental posts...');
      
      // Try to get auth token (will be null if not logged in)
      const authHeader = await this.getAuthHeader();
      console.log('📋 Auth header:', authHeader);
      console.log('🌐 Request URL:', this.apiUrl);
      
      const response = await fetch(this.apiUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader, // Include token if available
        },
      });

      console.log('📥 Response status:', response.status);
      
      if (!response.ok) {
        let errorMessage = `HTTP error! status: ${response.status}`;
        try {
          const errorData = await response.json();
          console.error('❌ Error response:', errorData);
          errorMessage = errorData.message || errorData.Message || errorMessage;
        } catch (e) {
          try {
            const errorText = await response.text();
            console.error('❌ Error text:', errorText);
            if (errorText) errorMessage += ` - ${errorText}`;
          } catch (e2) {
            // Ignore
          }
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      console.log(`✅ Fetched response:`, JSON.stringify(data, null, 2).substring(0, 500) + '...');
      
      // Check if response is wrapped in ApiResponse
      const posts = data.data || data.Data || data;
      
      if (!Array.isArray(posts)) {
        console.warn('⚠️ Response is not an array:', data);
        return [];
      }
      
      console.log(`✅ Processing ${posts.length} posts`);
      const normalizedPosts = posts.map(post => this.normalizePost(post)).filter(p => p !== null);
      console.log(`✅ Successfully normalized ${normalizedPosts.length} posts`);
      
      return normalizedPosts;
    } catch (error) {
      console.error('💥 Error fetching posts:', error);
      console.error('💥 Error message:', error.message);
      throw error;
    }
  }

  /**
   * Get rental post by ID
   * @param {string} id - Post ID
   * @returns {Promise<Object>}
   */
  async getPostById(id) {
    try {
      console.log('📡 Fetching post ${id}...');
      console.log('🔍 Post ID:', id);
      console.log('🔍 Post ID type:', typeof id);
      console.log('🌐 Full URL:', `${this.apiUrl}/${id}`);
      
      // Try to get auth token (will be null if not logged in)
      const authHeader = await this.getAuthHeader();
      console.log('📋 Request headers:', JSON.stringify({ 'Content-Type': 'application/json', ...authHeader }));
      
      const response = await fetch(`${this.apiUrl}/${id}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader, // Include token if available
        },
      });

      console.log('📥 Response status:', response.status);
      console.log('📥 Response headers:', JSON.stringify([...response.headers.entries()]));

      if (!response.ok) {
        // Try to get error details from response
        let errorMessage = `HTTP error! status: ${response.status}`;
        let errorDetails = null;
        
        // Clone response to read body multiple times if needed
        const responseClone = response.clone();
        
        try {
          const errorText = await response.text();
          console.error('❌ Raw error response:', errorText);
          
          // Try to parse as JSON
          try {
            errorDetails = JSON.parse(errorText);
            console.error('❌ Parsed error response:', JSON.stringify(errorDetails, null, 2));
            errorMessage = errorDetails.message || errorDetails.Message || 
                          errorDetails.title || errorDetails.Title ||
                          errorDetails.error || errorDetails.Error || errorMessage;
          } catch (jsonError) {
            // Not JSON, use text as is
            if (errorText && errorText.length > 0) {
              errorMessage = errorText.substring(0, 200); // Limit length
            }
          }
        } catch (e) {
          console.error('❌ Could not read error response:', e);
        }
        
        throw new Error(errorMessage);
      }

      const responseData = await response.json();
      console.log('✅ Post response:', JSON.stringify(responseData, null, 2));
      
      // Check if response is wrapped (ApiResponse<RentalpostDTO>)
      const data = responseData.data || responseData.Data || responseData;
      
      return this.normalizePost(data);
    } catch (error) {
      console.error('💥 Error fetching post:', error);
      throw error;
    }
  }

  /**
   * Search rental posts with filters
   * Note: Backend doesn't have /search endpoint, so we filter on client side
   * @param {Object} filters - { location, minPrice, maxPrice, minArea, maxArea }
   * @returns {Promise<Array>}
   */
  async searchPosts(filters = {}) {
    try {
      console.log('🔍 Searching posts with filters:', filters);
      
      // Get all posts first
      const allPosts = await this.getAllPosts();
      
      // Filter on client side
      let filtered = allPosts;
      
      if (filters.location) {
        const searchTerm = filters.location.toLowerCase();
        filtered = filtered.filter(post => 
          (post.address && post.address.toLowerCase().includes(searchTerm)) ||
          (post.houseName && post.houseName.toLowerCase().includes(searchTerm))
        );
      }
      
      if (filters.minPrice) {
        filtered = filtered.filter(post => post.price >= filters.minPrice);
      }
      
      if (filters.maxPrice) {
        filtered = filtered.filter(post => post.price <= filters.maxPrice);
      }
      
      if (filters.minArea) {
        filtered = filtered.filter(post => post.area >= filters.minArea);
      }
      
      if (filters.maxArea) {
        filtered = filtered.filter(post => post.area <= filters.maxArea);
      }
      
      console.log(`✅ Found ${filtered.length} posts after filtering`);
      return filtered;
    } catch (error) {
      console.error('💥 Error searching posts:', error);
      throw error;
    }
  }

  /**
   * Create new rental post (Owner only)
   * Sends files directly with the post (backend will upload to Filebase)
   * @param {Object} postData - Post data with images
   * @returns {Promise<Object>}
   */
  async createPost(postData) {
    try {
      console.log('📝 Creating new post...');
      
      const authHeader = await this.getAuthHeader();
      
      // Use FormData to send files
      const formData = new FormData();
      
      // Backend expects camelCase field names (changed from PascalCase)
      formData.append('boardingHouseId', postData.boardingHouseId);
      formData.append('title', postData.title);
      formData.append('content', postData.content || postData.description);
      
      // Backend expects roomId as array, or isAllRooms=true if no rooms
      const roomIdArray = Array.isArray(postData.roomId) 
        ? postData.roomId 
        : (postData.roomId ? [postData.roomId] : []);
      
      formData.append('isAllRooms', roomIdArray.length === 0 ? 'true' : 'false');
      
      // Add each roomId separately (lowercase!)
      if (roomIdArray.length > 0) {
        roomIdArray.forEach(id => {
          formData.append('roomId', id);
        });
      }
      
      // Add image files if provided
      if (postData.images && Array.isArray(postData.images) && postData.images.length > 0) {
        console.log(`📎 Adding ${postData.images.length} image files...`);
        
        postData.images.forEach((asset, index) => {
          const uri = asset.uri;
          const fileName = uri.split('/').pop() || `image${index}.jpg`;
          const fileType = asset.type === 'image' 
            ? `image/${fileName.split('.').pop()}` 
            : 'image/jpeg';
          
          console.log(`� Image ${index + 1}:`, { uri: uri.substring(0, 50) + '...', fileName, fileType });
          
          formData.append('images', {
            uri: uri,
            name: fileName,
            type: fileType,
          });
        });
      }
      
      console.log('📤 Sending FormData to backend...');
      
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          ...authHeader,
          // Don't set Content-Type for FormData - fetch handles it
        },
        body: formData,
      });

      console.log('📥 Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Create post error:', errorText);
        throw new Error(`Failed to create post: ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ Post created successfully:', data);
      
      // Check if response is wrapped
      const result = data.data || data.Data || data;
      return this.normalizePost(result);
    } catch (error) {
      console.error('💥 Error creating post:', error);
      throw error;
    }
  }

  /**
   * Update rental post (Owner only)
   * @param {string} id - Post ID
   * @param {Object} postData - Updated post data
   * @returns {Promise<Object>}
   */
  async updatePost(id, postData) {
    try {
      console.log(`📝 Updating post ${id}...`);
      
      const authHeader = await this.getAuthHeader();
      
      const response = await fetch(`${this.apiUrl}/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
        body: JSON.stringify({
          title: postData.title,
          content: postData.content || postData.description,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to update post: ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ Post updated successfully');
      
      return this.normalizePost(data);
    } catch (error) {
      console.error('💥 Error updating post:', error);
      throw error;
    }
  }

  /**
   * Delete rental post (Owner only)
   * @param {string} id - Post ID
   * @returns {Promise<boolean>}
   */
  async deletePost(id) {
    try {
      console.log(` Deleting post ${id}...`);
      
      const authHeader = await this.getAuthHeader();
      
      const response = await fetch(`${this.apiUrl}/${id}`, {
        method: 'DELETE',
        headers: {
          ...authHeader,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to delete post: ${response.status}`);
      }

      console.log('✅ Post deleted successfully');
      return true;
    } catch (error) {
      console.error('💥 Error deleting post:', error);
      throw error;
    }
  }

  /**
   * Get posts by author (My Posts for Owner)
   * Note: Backend /owner endpoint returns basic data without Room/BoardingHouse details
   * So we fetch full details for each post
   * @returns {Promise<Array>}
   */
  async getMyPosts() {
    try {
      console.log('📡 Fetching my posts...');
      
      const authHeader = await this.getAuthHeader();
      
      const response = await fetch(`${this.apiUrl}/owner`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const responseData = await response.json();
      console.log('📦 My posts response:', JSON.stringify(responseData, null, 2).substring(0, 500) + '...');
      
      // Check if response is wrapped in ApiResponse
      const posts = responseData.data || responseData.Data || responseData;
      
      if (!Array.isArray(posts)) {
        console.warn('⚠️ Response is not an array:', responseData);
        return [];
      }
      
      console.log(`✅ Fetched ${posts.length} my posts, now fetching details...`);
      
      // Fetch full details for each post (backend /owner doesn't include Room/BoardingHouse info)
      const detailedPosts = await Promise.all(
        posts.map(async (post) => {
          try {
            const postId = post.id || post.Id;
            // Fetch full post details (includes Room, BoardingHouse, price, area, address)
            const detailResponse = await fetch(`${this.apiUrl}/${postId}?incrementView=false`, {
              method: 'GET',
              headers: {
                'Content-Type': 'application/json',
                ...authHeader,
              },
            });
            
            if (detailResponse.ok) {
              const detailData = await detailResponse.json();
              const fullPost = detailData.data || detailData.Data || detailData;
              return this.normalizePost(fullPost);
            } else {
              // If detail fetch fails, return basic normalized post
              console.warn(`⚠️ Could not fetch details for post ${postId}`);
              return this.normalizePost(post);
            }
          } catch (err) {
            console.warn(`⚠️ Error fetching post detail:`, err);
            return this.normalizePost(post);
          }
        })
      );
      
      console.log(`✅ Fetched details for ${detailedPosts.length} posts`);
      return detailedPosts.filter(p => p !== null);
    } catch (error) {
      console.error('💥 Error fetching my posts:', error);
      throw error;
    }
  }
}

export default new RentalPostService();
