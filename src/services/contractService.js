import { API_BASE_URL } from '../config/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Contract Service for Mobile App
 */
class ContractService {
  constructor() {
    this.apiUrl = `${API_BASE_URL}/api/Contract`;
  }

  async getAuthHeader() {
    const token = await AsyncStorage.getItem('authToken');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  }

  /**
   * Get contracts for current user (Tenant/User role)
   * Backend: GET /api/Contract/my-contract
   */
  async getMyContracts() {
    try {
      const authHeader = await this.getAuthHeader();
      const url = `${this.apiUrl}/my-contract`;
      
      console.log('📡 Fetching my contracts from:', url);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
      });

      console.log('📥 Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ API Error:', errorText);
        throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ Received my contracts:', data.value?.length || data.length || 0);
      
      return data.value || data;
    } catch (error) {
      console.error('Error fetching my contracts:', error);
      throw error;
    }
  }

  /**
   * Create new contract
   * Backend: POST /api/Contract
   */
  async create(data) {
    try {
      const authHeader = await this.getAuthHeader();
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to create contract: ${errorText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error creating contract:', error);
      throw error;
    }
  }

  /**
   * Get contracts by boarding house ID (Owner only)
   * Backend: GET /api/Contract/all/owner
   * Note: Filter by houseId on client-side since backend doesn't have HouseId in ContractResponse
   */
  async getContractsByHouse(houseId) {
    try {
      const authHeader = await this.getAuthHeader();
      const url = `${this.apiUrl}/all/owner`;
      
      console.log('📡 Fetching contracts from:', url);
      console.log('🔑 Auth header:', authHeader.Authorization ? 'Present' : 'Missing');
      
      // First, get all contracts for the owner
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
      });

      console.log('📥 Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ API Error:', errorText);
        throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ Received contracts:', data.value?.length || data.length || 0);
      
      const allContracts = data.value || data;
      
      // If no houseId provided, return all contracts
      if (!houseId) {
        return allContracts;
      }
      
      // Filter contracts by houseId
      // We need to get room details for each contract to check which house it belongs to
      // For now, just return all contracts (will implement house filtering when we have room data)
      console.log('⚠️ Warning: Client-side filtering by houseId not yet implemented');
      console.log('Returning all contracts for owner');
      
      return allContracts;
    } catch (error) {
      console.error('Error fetching contracts:', error);
      throw error;
    }
  }

  /**
   * Get contract by ID
   * Backend: GET /api/Contract/{id}
   */
  async getById(id) {
    try {
      const authHeader = await this.getAuthHeader();
      const response = await fetch(`${this.apiUrl}/${id}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching contract:', error);
      throw error;
    }
  }

  /**
   * Update contract
   * Backend: PUT /api/Contract/{id}
   */
  async update(id, data) {
    try {
      const authHeader = await this.getAuthHeader();
      const response = await fetch(`${this.apiUrl}/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to update contract: ${errorText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error updating contract:', error);
      throw error;
    }
  }

  /**
   * Delete contract
   * Backend: DELETE /api/Contract/{id}
   */
  async delete(id) {
    try {
      const authHeader = await this.getAuthHeader();
      const response = await fetch(`${this.apiUrl}/${id}`, {
        method: 'DELETE',
        headers: {
          ...authHeader,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to delete contract: ${response.status}`);
      }

      return true;
    } catch (error) {
      console.error('Error deleting contract:', error);
      throw error;
    }
  }

  /**
   * Cancel contract
   * Backend: PUT /api/Contract/{id}/cancelcontract
   */
  async cancel(id, reason) {
    try {
      const authHeader = await this.getAuthHeader();
      const response = await fetch(
        `${this.apiUrl}/${id}/cancelcontract`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...authHeader,
          },
          body: JSON.stringify(reason),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to cancel contract: ${errorText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error canceling contract:', error);
      throw error;
    }
  }

  /**
   * Extend contract
   * Backend: PUT /api/Contract/{id}/extendcontract
   */
  async extend(id, data) {
    try {
      const authHeader = await this.getAuthHeader();
      const response = await fetch(
        `${this.apiUrl}/${id}/extendcontract`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...authHeader,
          },
          body: JSON.stringify(data),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to extend contract: ${errorText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error extending contract:', error);
      throw error;
    }
  }

  /**
   * Upload contract images
   * Backend: PUT /api/Contract/{id}/upload-image
   */
  async uploadImages(contractId, images) {
    try {
      const authHeader = await this.getAuthHeader();

      const formData = new FormData();
      images.forEach((image, index) => {
        formData.append('ImageUrls', {
          uri: image.uri,
          type: image.type || 'image/jpeg',
          name: image.name || `contract_${Date.now()}_${index}.jpg`,
        });
      });

      const response = await fetch(
        `${this.apiUrl}/${contractId}/upload-image`,
        {
          method: 'PUT',
          headers: {
            ...authHeader,
          },
          body: formData,
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to upload images: ${errorText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error uploading contract images:', error);
      throw error;
    }
  }

  /**
   * Sign contract with signature URL (Owner)
   * Backend: PUT /api/Contract/{id}/sign-contract/owner
   * Body: raw JSON string (not an object)
   * C# signature: [FromBody] string ownerSignature
   */
  async signContract(contractId, signatureUrl) {
    try {
      const authHeader = await this.getAuthHeader();
      console.log('✍️ Signing contract as Owner:', contractId);
      console.log('🖼️ Signature URL length:', signatureUrl?.length);

      const response = await fetch(
        `${this.apiUrl}/${contractId}/sign-contract/owner`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...authHeader,
          },
          // Backend expects raw string in body, NOT an object
          body: JSON.stringify(signatureUrl),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Sign contract error:', errorText);
        throw new Error(`Failed to sign contract: ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ Contract signed successfully');
      return data;
    } catch (error) {
      console.error('Error signing contract:', error);
      throw error;
    }
  }
}

export default new ContractService();
