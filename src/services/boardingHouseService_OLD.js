import { API_BASE_URL } from '../config/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Boarding House Service for Mobile App
 * Handles boarding house management
 */
class BoardingHouseService {
  constructor() {
    this.apiUrl = `${API_BASE_URL}/api/BoardingHouses`; // Fixed: Backend uses "BoardingHouses" (plural)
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
   */
  async create(houseData) {
    try {
      const authHeader = await this.getAuthHeader();
      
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

      // Format codes with leading zeros to match backend API format
      // Province: 2 digits (e.g., "01", "24")
      // Commune: 5 digits (e.g., "00070", "07621")
      const provinceId = this.formatCode(provinceIdRaw, 2);
      const communeId = this.formatCode(communeIdRaw, 5);
      
      console.log('📝 Formatted codes:', {
        provinceId: `${provinceIdRaw} → ${provinceId}`,
        communeId: `${communeIdRaw} → ${communeId}`,
      });

      // Check if we have images - if yes, use FormData; if no, use JSON
      const hasImages = houseData.images && Array.isArray(houseData.images) && houseData.images.length > 0;
      
      let body;
      let headers = {
        ...authHeader,
        'Accept': 'application/json',
      };

      if (hasImages) {
        // Use FormData for multipart/form-data with images
        const formData = new FormData();
        
        formData.append('HouseName', houseName);
        
        if (houseData.description && houseData.description.trim()) {
          formData.append('Description', houseData.description.trim());
        }
        
        formData.append('Location.ProvinceId', provinceId);
        formData.append('Location.CommuneId', communeId);
        formData.append('Location.AddressDetail', addressDetail);

        // Add image files
        for (let i = 0; i < houseData.images.length; i++) {
          const imageUri = houseData.images[i];
          const uriParts = imageUri.split('/');
          const fileName = uriParts[uriParts.length - 1];
          
          let fileType = 'image/jpeg';
          if (fileName.toLowerCase().endsWith('.png')) fileType = 'image/png';
          else if (fileName.toLowerCase().endsWith('.jpg') || fileName.toLowerCase().endsWith('.jpeg')) fileType = 'image/jpeg';
          else if (fileName.toLowerCase().endsWith('.webp')) fileType = 'image/webp';
          
          formData.append('Files', {
            uri: imageUri,
            type: fileType,
            name: fileName,
          });
        }

        body = formData;
        // Don't set Content-Type for FormData - let fetch set it with boundary
        
        console.log('� Using FormData with images');
      } else {
        // Use JSON for cleaner request without images
        const jsonBody = {
          HouseName: houseName,
          Description: houseData.description?.trim() || '',
          Location: {
            ProvinceId: provinceId,
            CommuneId: communeId,
            AddressDetail: addressDetail,
          }
        };
        
        body = JSON.stringify(jsonBody);
        headers['Content-Type'] = 'application/json';
        
        console.log('📤 Using JSON (no images):', jsonBody);
      }

      console.log('📤 Creating boarding house...');
      console.log('📤 Request URL:', this.apiUrl);
      console.log('📤 Request headers:', headers);
      console.log('📤 Request body type:', hasImages ? 'FormData' : 'JSON');
      
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: headers,
        body: body,
      });

      const responseText = await response.text();
      console.log('📥 Response status:', response.status);
      console.log('📥 Response text:', responseText);

      if (!response.ok) {
        console.error('❌ Create error response:', responseText);
        let errorMessage = responseText;
        try {
          const errorJson = JSON.parse(responseText);
          errorMessage = errorJson.message || errorJson.title || responseText;
        } catch (e) {
          // Not JSON, use text as is
        }
        throw new Error(`Failed to create boarding house: ${errorMessage}`);
      }

      const data = JSON.parse(responseText);
      console.log('✅ Boarding house created:', data);
      return this.normalizeHouse(data.data || data.Data || data);
    } catch (error) {
      console.error('💥 Error creating boarding house:', error);
      throw error;
    }
  }

  /**
   * Update boarding house (Owner only)
   */
  async update(id, houseData) {
    try {
      const authHeader = await this.getAuthHeader();
      
      // Create FormData for multipart/form-data
      const formData = new FormData();
      
      formData.append('HouseName', houseData.name);
      formData.append('Description', houseData.description || '');
      
      // Location nested object
      formData.append('Location.ProvinceId', houseData.provinceId || '');
      formData.append('Location.CommuneId', houseData.communeId || '');
      formData.append('Location.AddressDetail', houseData.address || '');
      
      // Add image files if provided
      if (houseData.images && Array.isArray(houseData.images)) {
        houseData.images.forEach((imageUri, index) => {
          // Only add if it's a local URI (not a URL from server)
          if (imageUri.startsWith('file://') || imageUri.startsWith('content://')) {
            const filename = imageUri.split('/').pop();
            const match = /\.(\w+)$/.exec(filename);
            const type = match ? `image/${match[1]}` : 'image/jpeg';
            
            formData.append('Files', {
              uri: imageUri,
              type: type,
              name: filename || `image_${index}.jpg`,
            });
          }
        });
      }

      console.log('📤 Updating boarding house with FormData...');

      const response = await fetch(`${this.apiUrl}/${id}`, {
        method: 'PUT',
        headers: {
          ...authHeader,
          // Don't set Content-Type for FormData
        },
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Update error response:', errorText);
        throw new Error(`Failed to update boarding house: ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ Boarding house updated:', data);
      return this.normalizeHouse(data.data || data.Data || data);
    } catch (error) {
      console.error('💥 Error updating boarding house:', error);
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
