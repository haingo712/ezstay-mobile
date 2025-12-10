import { API_BASE_URL } from '../config/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Room Service for Mobile App
 */
class RoomService {
  constructor() {
    this.apiUrl = `${API_BASE_URL}/api/Rooms`; // Fixed: Backend uses "Rooms" not "Room"
  }

  async getAuthHeader() {
    const token = await AsyncStorage.getItem('authToken');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  }

  normalizeRoom(room) {
    if (!room) return null;

    // Backend RoomResponse structure:
    // - HouseId (not BoardingHouseId)
    // - RoomName (not RoomNumber)
    // - Images (array of image URLs)
    // - RoomStatus can be:
    //   * Number: 0=Available, 1=Occupied, 2=Maintenance
    //   * String: "Available", "Occupied", "Maintenance"
    
    const rawStatus = room.roomStatus !== undefined ? room.roomStatus : room.RoomStatus;
    
    // Convert to number format for consistency
    let roomStatus = 0; // Default to Available
    let isAvailable = false;
    
    if (typeof rawStatus === 'number') {
      // Numeric status: 0 = Available, 1 = Occupied, 2 = Maintenance
      roomStatus = rawStatus;
      isAvailable = rawStatus === 0;
    } else if (typeof rawStatus === 'string') {
      // String status: "Available", "Occupied", "Maintenance"
      const statusLower = rawStatus.toLowerCase();
      if (statusLower === 'available' || rawStatus === '0') {
        roomStatus = 0;
        isAvailable = true;
      } else if (statusLower === 'occupied' || rawStatus === '1') {
        roomStatus = 1;
        isAvailable = false;
      } else if (statusLower === 'maintenance' || rawStatus === '2') {
        roomStatus = 2;
        isAvailable = false;
      }
    }
    
    console.log(`🔍 normalizeRoom: ${room.roomName || room.RoomName} - rawStatus=${rawStatus} (${typeof rawStatus}) -> roomStatus=${roomStatus} -> isAvailable=${isAvailable}`);
    
    // Handle images - backend returns array of URLs in "ImageUrl" field
    // Backend RoomResponse has: List<string> ImageUrl
    const images = room.imageUrl || room.ImageUrl || room.images || room.Images || room.image || room.Image || [];
    const imagesArray = Array.isArray(images) ? images : (images ? [images] : []);
    
    console.log(`🖼️ Room images:`, imagesArray.length, 'images -', imagesArray.slice(0, 2));
    
    return {
      id: room.id || room.Id,
      houseId: room.houseId || room.HouseId,
      boardingHouseId: room.houseId || room.HouseId, // Alias for compatibility
      roomName: room.roomName || room.RoomName || '',
      name: room.roomName || room.RoomName || '', // Alias
      roomNumber: room.roomName || room.RoomName || '', // Alias for compatibility
      images: imagesArray,
      image: imagesArray[0] || '', // First image for backward compatibility
      price: room.price || room.Price || 0,
      area: room.area || room.Area || 0,
      roomStatus: roomStatus,
      status: roomStatus, // Alias
      isAvailable: isAvailable,
      createdAt: room.createdAt || room.CreatedAt,
      updatedAt: room.updatedAt || room.UpdatedAt,
    };
  }
  async getRoomsByHouse(houseId) {
    try {
      const authHeader = await this.getAuthHeader();

      
      const response = await fetch(`${this.apiUrl}/house/${houseId}`, {
        method: 'GET',
        headers: { 
          'Content-Type': 'application/json',
          ...authHeader,
        },
      });

      console.log('📥 Response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Error response:', errorText);
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ Rooms data received:', data);
      console.log('📊 First room raw data:', data.value?.[0] || data[0]);
      
      // OData returns { @odata.context, value: [...] }
      const rooms = data.value || data;
      const normalized = rooms.map(room => this.normalizeRoom(room));
      console.log('📊 First normalized room:', normalized[0]);
      return normalized;
    } catch (error) {
      console.error('💥 Error fetching rooms:', error);
      throw error;
    }
  }

  /**
   * Get room by ID with amenities
   * Backend: GET /api/Rooms/{id}/WithAmenities
   * Returns: { Room: RoomResponse, Amenities: AmenityResponse[] }
   */
  async getById(id) {
    try {
      const authHeader = await this.getAuthHeader();
      console.log('🔍 Fetching room by ID:', id);
      
      const response = await fetch(`${this.apiUrl}/${id}/WithAmenities`, {
        method: 'GET',
        headers: { 
          'Content-Type': 'application/json',
          ...authHeader,
        },
      });

      if (!response.ok) {
        console.error('❌ Room fetch failed:', response.status);
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('📥 Raw room API response:', JSON.stringify(data, null, 2));
      
      // Backend returns { Room: {...}, Amenities: [...] } or { room: {...}, amenities: [...] }
      const rawRoom = data.room || data.Room || data;
      console.log('📥 Raw room object:', JSON.stringify(rawRoom, null, 2));
      
      const normalizedRoom = this.normalizeRoom(rawRoom);
      console.log('✅ Normalized room:', JSON.stringify(normalizedRoom, null, 2));
      
      return {
        room: normalizedRoom,
        amenities: (data.amenities || data.Amenities || []).map(a => ({
          id: a.id || a.Id,
          name: a.name || a.Name,
          description: a.description || a.Description,
          icon: a.icon || a.Icon,
        })),
      };
    } catch (error) {
      console.error('💥 Error fetching room:', error);
      throw error;
    }
  }

  /**
   * Create new room (Owner only)
   * Backend: POST /api/Rooms/House/{houseId}
   * Note: Uses FormData with multiple file uploads (REQUIRED)
   */
  async create(houseId, roomData) {
    try {
      const authHeader = await this.getAuthHeader();

      const formData = new FormData();
      formData.append('RoomName', roomData.roomNumber);
      formData.append('Price', roomData.price.toString());
      formData.append('Area', roomData.area.toString());
      
      // Upload multiple images - REQUIRED by backend
      if (!roomData.images || roomData.images.length === 0) {
        throw new Error('At least one image is required');
      }

      console.log('📤 Adding images to FormData:', roomData.images.length);
      roomData.images.forEach((image, index) => {
        const fileName = image.name || `room_${Date.now()}_${index}.jpg`;
        console.log(`  📷 Image ${index + 1}:`, fileName, image.uri.substring(0, 50));
        
        formData.append('ImageUrl', {
          uri: image.uri,
          type: image.type || 'image/jpeg',
          name: fileName,
        });
      });

      console.log('📤 Creating room with FormData:', {
        houseId,
        RoomName: roomData.roomNumber,
        Price: roomData.price,
        Area: roomData.area,
        imageCount: roomData.images.length,
      });

      const response = await fetch(`${this.apiUrl}/House/${houseId}`, {
        method: 'POST',
        headers: {
          ...authHeader,
          // Don't set Content-Type for FormData - fetch does it automatically
        },
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Create room error:', errorText);
        throw new Error(`Failed to create room: ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ Room created:', data);
      return data; // Returns result object with IsSuccess, Data
    } catch (error) {
      console.error('💥 Error creating room:', error);
      throw error;
    }
  }

  /**
   * Update room (Owner only)
   * Backend: PUT /api/Rooms/{id}
   * Note: Uses FormData with multiple file uploads (ALL fields REQUIRED including images)
   */
  async update(id, roomData) {
    try {
      const authHeader = await this.getAuthHeader();

      const formData = new FormData();
      formData.append('RoomName', roomData.roomNumber);
      formData.append('Price', roomData.price.toString());
      formData.append('Area', roomData.area.toString());
      formData.append('RoomStatus', (roomData.roomStatus !== undefined ? roomData.roomStatus : 0).toString());
      
      // Upload multiple images - REQUIRED by backend
      if (!roomData.images || roomData.images.length === 0) {
        throw new Error('At least one image is required');
      }

      // Filter and append images
      const newImages = roomData.images.filter(img => img.isNew || !img.uri.startsWith('http'));
      
      console.log('📤 Updating room - Total images:', roomData.images.length, 'New images:', newImages.length);
      
      if (newImages.length > 0) {
        // Upload new images
        newImages.forEach((image, index) => {
          const fileName = image.name || `room_${Date.now()}_${index}.jpg`;
          console.log(`  📷 New image ${index + 1}:`, fileName);
          
          formData.append('ImageUrl', {
            uri: image.uri,
            type: image.type || 'image/jpeg',
            name: fileName,
          });
        });
      } else {
        // No new images - backend requires ImageUrl field but will fail
        // User should be warned before reaching this point
        throw new Error('At least one new image is required. Backend will replace all images.');
      }

      console.log('📤 Updating room with FormData:', {
        id,
        RoomName: roomData.roomNumber,
        Price: roomData.price,
        Area: roomData.area,
        RoomStatus: roomData.roomStatus,
        newImageCount: newImages.length,
      });

      const response = await fetch(`${this.apiUrl}/${id}`, {
        method: 'PUT',
        headers: {
          ...authHeader,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Update room error:', errorText);
        throw new Error(`Failed to update room: ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ Room updated:', data);
      return data; // Returns result object with IsSuccess
    } catch (error) {
      console.error('💥 Error updating room:', error);
      throw error;
    }
  }

  /**
   * Update room status (Owner only)
   * Backend: PUT /api/Rooms/{id}/RoomStatus/{roomStatus}
   * roomStatus: Available = 0, Occupied = 1, Maintenance = 2
   */
  async updateStatus(id, status) {
    try {
      const authHeader = await this.getAuthHeader();

      const response = await fetch(`${this.apiUrl}/${id}/RoomStatus/${status}`, {
        method: 'PUT',
        headers: { ...authHeader },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to update status: ${errorText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('💥 Error updating room status:', error);
      throw error;
    }
  }

  /**
   * Delete room (Owner only)
   * Backend: DELETE /api/Rooms/{id}
   */
  async delete(id) {
    try {
      const authHeader = await this.getAuthHeader();

      const response = await fetch(`${this.apiUrl}/${id}`, {
        method: 'DELETE',
        headers: { ...authHeader },
      });

      if (!response.ok) {
        throw new Error(`Failed to delete room: ${response.status}`);
      }

      return true;
    } catch (error) {
      console.error('💥 Error deleting room:', error);
      throw error;
    }
  }
}

export default new RoomService();
