import { API_BASE_URL } from '../config/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Rental Request Service for Mobile App
 * Handles rental request management (create, view)
 */
class RentalRequestService {
  constructor() {
    this.apiUrl = `${API_BASE_URL}/api/Contract`;
  }

  async getAuthHeader() {
    const token = await AsyncStorage.getItem('authToken');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  }

  /**
   * Normalize rental request response to handle both camelCase and PascalCase
   */
  normalizeRequest(request) {
    if (!request) return null;
    
    return {
      id: request.id || request.Id,
      roomId: request.roomId || request.RoomId,
      ownerId: request.ownerId || request.OwnerId,
      renterId: request.renterId || request.RenterId,
      checkinDate: request.checkinDate || request.CheckinDate,
      checkoutDate: request.checkoutDate || request.CheckoutDate,
      numberOfOccupants: request.numberOfOccupants || request.NumberOfOccupants,
      citizenIdNumber: request.citizenIdNumber || request.CitizenIdNumber,
      status: request.status || request.Status,
      createdAt: request.createdAt || request.CreatedAt,
      updatedAt: request.updatedAt || request.UpdatedAt,
      // Preserve any existing enriched data
      roomName: request.roomName || request.RoomName,
      boardingHouseName: request.boardingHouseName || request.BoardingHouseName,
      roomPrice: request.roomPrice || request.RoomPrice,
    };
  }

  /**
   * Create rental request
   * Backend: POST /api/Contract/{ownerId}/rental-request/{roomId}
   * Body: { CheckinDate, CheckoutDate, NumberOfOccupants, CitizenIdNumber (array) }
   */
  async createRentalRequest(ownerId, roomId, data) {
    try {
      console.log('📝 Creating rental request:', { ownerId, roomId, data });
      
      const authHeader = await this.getAuthHeader();

      // Backend expects PascalCase
      const requestBody = {
        CheckinDate: data.CheckinDate,
        CheckoutDate: data.CheckoutDate,
        NumberOfOccupants: data.NumberOfOccupants,
        CitizenIdNumber: data.CitizenIdNumber // Array of CCCD
      };

      console.log('📤 Request body:', requestBody);

      const response = await fetch(
        `${this.apiUrl}/${ownerId}/rental-request/${roomId}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...authHeader,
          },
          body: JSON.stringify(requestBody),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to create rental request: ${errorText}`);
      }

      const result = await response.json();
      console.log('✅ Rental request created:', result);
      
      return result;
    } catch (error) {
      console.error('❌ Error creating rental request:', error);
      throw error;
    }
  }

  /**
   * Get rental requests for current user
   * Backend: GET /api/Contract/rental-requests/user
   */
  async getMyRentalRequests() {
    try {
      console.log('📋 Fetching my rental requests...');
      
      const authHeader = await this.getAuthHeader();

      const response = await fetch(`${this.apiUrl}/rental-requests/user`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ Rental requests loaded:', data);
      
      // Handle OData response format
      let requests = [];
      if (data && data.value) {
        requests = data.value;
      } else if (Array.isArray(data)) {
        requests = data;
      }
      
      // Normalize all requests
      return requests.map(req => this.normalizeRequest(req));
    } catch (error) {
      console.error('❌ Error fetching rental requests:', error);
      throw error;
    }
  }

  /**
   * Get rental requests for owner (if needed)
   * Backend: GET /api/Contract/rental-requests/owner
   */
  async getOwnerRentalRequests() {
    try {
      console.log('📋 Fetching rental requests for owner...');
      
      const authHeader = await this.getAuthHeader();

      const response = await fetch(`${this.apiUrl}/rental-requests/owner`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ Owner rental requests loaded:', data);
      
      // Handle OData response format
      if (data && data.value) {
        return data.value;
      }
      
      return data || [];
    } catch (error) {
      console.error('❌ Error fetching owner rental requests:', error);
      throw error;
    }
  }
}

export default new RentalRequestService();
