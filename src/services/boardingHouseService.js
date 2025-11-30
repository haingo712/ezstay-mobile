import { API_BASE_URL } from '../config/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Alert } from 'react-native';

/**
 * Boarding House Service for Mobile App
 * Handles boarding house management
 */
class BoardingHouseService {
  constructor() {
    this.apiUrl = `${API_BASE_URL}/api/BoardingHouses`; // Fixed: Backend uses "BoardingHouses" (plural)
    
    // TEMPORARY: For debugging 405 error, try direct API bypass gateway
    // this.apiUrl = 'https://localhost:7186/api/BoardingHouses'; // Direct to BoardingHouseAPI
  }

  async getAuthHeader() {
    const token = await AsyncStorage.getItem('authToken');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  }

  normalizeHouse(house) {
    if (!house) return null;

    // Extract location data
    const location = house.location || house.Location || {};
    
    return {
      id: house.id || house.Id,
      ownerId: house.ownerId || house.OwnerId,
      name: house.houseName || house.HouseName || house.name || house.Name,
      houseName: house.houseName || house.HouseName,
      description: house.description || house.Description,
      imageUrls: house.imageUrls || house.ImageUrls || [],
      createdAt: house.createdAt || house.CreatedAt,
      updatedAt: house.updatedAt || house.UpdatedAt,
      
      // Location fields (nested)
      location: {
        id: location.id || location.Id,
        provinceId: location.provinceId || location.ProvinceId,
        provinceName: location.provinceName || location.ProvinceName,
        communeId: location.communeId || location.CommuneId,
        communeName: location.communeName || location.CommuneName,
        addressDetail: location.addressDetail || location.AddressDetail,
        fullAddress: location.fullAddress || location.FullAddress,
      },
      
      // Flat fields for backward compatibility
      address: location.fullAddress || location.FullAddress || '',
      addressDetail: location.addressDetail || location.AddressDetail || '',
      district: location.communeName || location.CommuneName || '',
      ward: location.communeId || location.CommuneId || '',
      city: location.provinceName || location.ProvinceName || '',
      
      // Stats (may not be in all responses)
      numberOfRooms: house.numberOfRooms || house.NumberOfRooms || 0,
      averageRating: house.averageRating || house.AverageRating || 0,
      totalReviews: house.totalReviews || house.TotalReviews || 0,
    };
  }

  /**
   * Get all boarding houses
   */
  async getAll() {
    try {
      console.log('📡 Fetching all boarding houses...');
      
      const response = await fetch(this.apiUrl, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const data = await response.json();
      console.log(`✅ Fetched ${Array.isArray(data) ? data.length : 0} boarding houses`);
      
      // Handle both array response and wrapped response
      const houses = Array.isArray(data) ? data : (data.data || data.Data || []);
      
      return houses.map(house => this.normalizeHouse(house));
    } catch (error) {
      console.error('💥 Error fetching boarding houses:', error);
      throw error;
    }
  }

  /**
   * Get boarding house by ID
   */
  async getById(id) {
    try {
      const response = await fetch(`${this.apiUrl}/${id}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const data = await response.json();
      return this.normalizeHouse(data);
    } catch (error) {
      console.error('💥 Error fetching boarding house:', error);
      throw error;
    }
  }

  /**
   * Get top ranked boarding houses
   * Backend endpoint: /api/BoardingHouses/rank?type=Rating&order=desc&limit=10
   * Response: Array of { BoardingHouse: {...}, Rank: number }
   */
  async getTopRanked(limit = 10) {
    try {
      console.log(`📡 Fetching top ${limit} ranked boarding houses...`);
      
      const response = await fetch(`${this.apiUrl}/rank?type=Rating&order=desc&limit=${limit}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const data = await response.json();
      console.log(`✅ Fetched ${Array.isArray(data) ? data.length : 0} top houses`);
      
      // Backend returns array of { BoardingHouse: {...}, Rank: number }
      const houses = Array.isArray(data) ? data : (data.data || data.Data || []);
      
      return houses.map(item => {
        const house = item.boardingHouse || item.BoardingHouse || item;
        const normalized = this.normalizeHouse(house);
        // Add rank info
        normalized.rank = item.rank || item.Rank || 0;
        return normalized;
      });
    } catch (error) {
      console.error('💥 Error fetching top ranked houses:', error);
      // Return empty array on error instead of throwing
      return [];
    }
  }

  /**
   * Format province/commune code with leading zeros
   * Backend expects format like "01" for province 1, "00070" for ward 70
   */
  formatCode(code, length) {
    return String(code).padStart(length, '0');
  }

  /**
   * Create new boarding house (Owner only)
   * Uses FormData with nested Location object
   */
  async create(houseData) {
    try {
      // Validate required fields
      const provinceIdRaw = String(houseData.provinceId || '').trim();
      const communeIdRaw = String(houseData.communeId || '').trim();
      const addressDetail = String(houseData.address || '').trim();
      const houseName = String(houseData.name || '').trim();
      
      if (!houseName) {
        throw new Error('House name is required');
      }
      if (!provinceIdRaw || !communeIdRaw || !addressDetail) {
        throw new Error('Province, Commune, and Address are required');
      }

      // Format codes: Province (2 digits), Commune (5 digits)
      const provinceId = this.formatCode(provinceIdRaw, 2);
      const communeId = this.formatCode(communeIdRaw, 5);
      
      console.log('📝 Creating house with data:', {
        houseName: houseName,
        description: houseData.description?.trim() || '(none)',
        provinceId: `${provinceIdRaw} → ${provinceId}`,
        communeId: `${communeIdRaw} → ${communeId}`,
        addressDetail: addressDetail,
      });

      // Get auth token
      const token = await AsyncStorage.getItem('authToken');
      if (!token) {
        throw new Error('Authentication token not found');
      }
      
      // Create FormData with nested Location object using dot notation
      const formData = new FormData();
      formData.append('HouseName', houseName);
      formData.append('Description', houseData.description?.trim() || '');
      
      // Nested Location object with dot notation
      formData.append('Location.ProvinceId', provinceId);
      formData.append('Location.CommuneId', communeId);
      formData.append('Location.AddressDetail', addressDetail);

      // Add images if provided
      if (houseData.images && houseData.images.length > 0) {
        houseData.images.forEach((uri, index) => {
          const filename = uri.split('/').pop();
          const match = /\.(\w+)$/.exec(filename);
          const type = match ? `image/${match[1]}` : 'image/jpeg';
          
          formData.append('Files', {
            uri: uri,
            type: type,
            name: filename || `image_${index}.jpg`,
          });
        });
      }

      console.log('📤 Sending FormData to backend...');

      const response = await axios.post(
        this.apiUrl,
        formData,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
            'Accept': 'application/json',
          },
          transformRequest: (data, headers) => {
            // Let axios handle FormData properly - don't transform it
            return data;
          },
        }
      );

      console.log('✅ Boarding house created successfully:', response.data);
      const newHouse = this.normalizeHouse(response.data.data || response.data.Data || response.data);

      return newHouse;
      
    } catch (error) {
      console.error('💥 Error creating boarding house:', error);
      
      if (error.response) {
        console.error('❌ Server response:', error.response.data);
        const errorMessage = error.response.data?.message || 
                           error.response.data?.Message ||
                           JSON.stringify(error.response.data);
        throw new Error(errorMessage);
      }
      
      throw error;
    }
  }

  /**
   * Upload images to an existing boarding house
   */
  async uploadImages(houseId, imageUris) {
    try {
      const token = await AsyncStorage.getItem('authToken');
      if (!token) {
        throw new Error('Authentication token not found');
      }

      const formData = new FormData();
      
      imageUris.forEach((uri, index) => {
        const filename = uri.split('/').pop();
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : 'image/jpeg';
        
        formData.append('files', {
          uri: uri,
          type: type,
          name: filename || `image_${index}.jpg`,
        });
      });

      const response = await axios.post(
        `${this.apiUrl}/${houseId}/upload-images`,
        formData,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
            'Accept': 'application/json',
          },
        }
      );

      return response.data;
    } catch (error) {
      console.error('💥 Error uploading images:', error);
      throw error;
    }
  }

  /**
   * Update boarding house (Owner only)
   * IMPORTANT: Backend expects FormData with nested Location object, same as create!
   * CRITICAL: Backend REQUIRES at least empty Files field, otherwise it crashes with null!
   */
  async update(id, houseData) {
    try {
      // Validate required fields
      const provinceIdRaw = String(houseData.provinceId || '').trim();
      const communeIdRaw = String(houseData.communeId || '').trim();
      const addressDetail = String(houseData.address || '').trim();
      const houseName = String(houseData.name || '').trim();
      
      if (!houseName) {
        throw new Error('House name is required');
      }
      if (!provinceIdRaw || !communeIdRaw || !addressDetail) {
        throw new Error('Province, Commune, and Address are required');
      }

      // Format codes: Province (2 digits), Commune (5 digits)
      const provinceId = this.formatCode(provinceIdRaw, 2);
      const communeId = this.formatCode(communeIdRaw, 5);
      
      // ⚠️ Backend yêu cầu PHẢI GỬI ÍT NHẤT 1 FILE khi update
      // Nếu không có file mới → không thể update (backend sẽ xóa hết ảnh cũ)
      // Giải pháp tạm thời: Bắt buộc user phải thêm ít nhất 1 ảnh mới khi update
      
      const newLocalImages = [];
      if (houseData.images && Array.isArray(houseData.images)) {
        const filtered = houseData.images.filter(uri => 
          uri.startsWith('file://') || uri.startsWith('content://')
        );
        newLocalImages.push(...filtered);
      }
      
      // ⚠️ CRITICAL: Backend sẽ XÓA HẾT ẢNH CŨ nếu không gửi Files
      // Validate: Phải có ít nhất 1 ảnh mới
      if (newLocalImages.length === 0) {
        throw new Error('Backend requires at least one new image when updating. Please add a new image or keep the existing boarding house as is.');
      }
      
      console.log('📝 Updating house with data:', {
        id: id,
        houseName: houseName,
        description: houseData.description?.trim() || '(none)',
        provinceId: `${provinceIdRaw} → ${provinceId}`,
        communeId: `${communeIdRaw} → ${communeId}`,
        addressDetail: addressDetail,
        totalImages: houseData.images?.length || 0,
        newImages: newLocalImages.length,
      });

      // Get auth token
      const token = await AsyncStorage.getItem('authToken');
      if (!token) {
        throw new Error('Authentication token not found');
      }
      
      // ✅ Create FormData with nested Location object using dot notation (SAME AS CREATE!)
      const formData = new FormData();
      formData.append('HouseName', houseName);
      formData.append('Description', houseData.description?.trim() || '');
      
      // Nested Location object with dot notation
      formData.append('Location.ProvinceId', provinceId);
      formData.append('Location.CommuneId', communeId);
      formData.append('Location.AddressDetail', addressDetail);
      
      console.log('📋 FormData structure:', {
        HouseName: houseName,
        Description: houseData.description?.trim() || '',
        'Location.ProvinceId': provinceId,
        'Location.CommuneId': communeId,
        'Location.AddressDetail': addressDetail,
        NewFiles: newLocalImages.length,
      });
      
      // ✅ Add new images as Files
      console.log(`📸 Uploading ${newLocalImages.length} new images...`);
      newLocalImages.forEach((uri, index) => {
        const filename = uri.split('/').pop();
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : 'image/jpeg';
        
        formData.append('Files', {
          uri: uri,
          type: type,
          name: filename || `image_${index}.jpg`,
        });
      });

      console.log('📤 Updating boarding house with FormData...');
      console.log('📋 FormData keys:', Object.keys(formData));
      
      // Log what we're sending for debugging
      console.log('📋 Sending update request to:', `${this.apiUrl}/${id}`);

      const response = await axios.put(
        `${this.apiUrl}/${id}`,
        formData,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
            'Accept': 'application/json',
          },
          transformRequest: (data, headers) => {
            // Let axios handle FormData properly - don't transform it
            return data;
          },
          timeout: 30000, // 30 second timeout
        }
      );

      console.log('✅ Boarding house updated successfully:', response.data);
      console.log('✅ Response status:', response.status);
      
      return this.normalizeHouse(response.data.data || response.data.Data || response.data);
    } catch (error) {
      console.error('💥 Error updating boarding house:', error);
      if (error.response) {
        console.error('❌ Server error:', error.response.data);
        console.error('❌ Error details:', JSON.stringify(error.response.data, null, 2));
        const errorMessage = error.response.data?.message || 
                           error.response.data?.Message ||
                           JSON.stringify(error.response.data);
        throw new Error(errorMessage);
      }
      throw error;
    }
  }

  /**
   * Delete boarding house (Owner only)
   */
  async delete(id) {
    try {
      const authHeader = await this.getAuthHeader();

      const response = await fetch(`${this.apiUrl}/${id}`, {
        method: 'DELETE',
        headers: { ...authHeader },
      });

      if (!response.ok) {
        throw new Error(`Failed to delete boarding house: ${response.status}`);
      }

      return true;
    } catch (error) {
      console.error('💥 Error deleting boarding house:', error);
      throw error;
    }
  }

  /**
   * Get my boarding houses (Owner only)
   */
  async getMyHouses() {
    try {
      const authHeader = await this.getAuthHeader();

      const response = await fetch(`${this.apiUrl}/owner`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const data = await response.json();
      return data.map(house => this.normalizeHouse(house));
    } catch (error) {
      console.error('💥 Error fetching my houses:', error);
      throw error;
    }
  }
}

export default new BoardingHouseService();
