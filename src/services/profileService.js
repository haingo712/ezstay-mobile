import axios from 'axios';
import { API_BASE_URL } from '../config/constants';
import authService from './authService';

/**
 * Profile Service
 * Handles user profile operations
 */

/**
 * Create user profile (first time)
 * @param {Object} profileData - Profile data including images
 */
export const createProfile = async (profileData) => {
  try {
    const token = await authService.getToken();
    console.log('🔑 Token for createProfile:', token ? `${token.substring(0, 20)}...` : 'NULL');
    
    if (!token) {
      console.error('❌ No auth token found');
      throw new Error('No authentication token');
    }
    
    // Create FormData matching backend UserDTO exactly
    const formData = new FormData();
    
    // Add text fields (backend uses PascalCase)
    // ⚠️ ONLY append if value exists (not undefined, not null, not empty string)
    if (profileData.gender !== undefined && profileData.gender !== null && profileData.gender !== '') {
      formData.append('Gender', String(profileData.gender));
    }
    if (profileData.bio && profileData.bio.trim()) {
      formData.append('Bio', profileData.bio.trim());
    }
    if (profileData.dateOfBirth) {
      formData.append('DateOfBirth', profileData.dateOfBirth);
    }
    if (profileData.detailAddress && profileData.detailAddress.trim()) {
      formData.append('DetailAddress', profileData.detailAddress.trim());
    }
    if (profileData.provinceId) {
      formData.append('ProvinceId', String(profileData.provinceId));
    }
    if (profileData.wardId) {
      formData.append('WardId', String(profileData.wardId));
    }
    
    // Citizen ID fields
    if (profileData.temporaryResidence && profileData.temporaryResidence.trim()) {
      formData.append('TemporaryResidence', profileData.temporaryResidence.trim());
    }
    if (profileData.citizenIdNumber && profileData.citizenIdNumber.trim()) {
      formData.append('CitizenIdNumber', profileData.citizenIdNumber.trim());
    }
    if (profileData.citizenIdIssuedDate) {
      formData.append('CitizenIdIssuedDate', profileData.citizenIdIssuedDate);
    }
    if (profileData.citizenIdIssuedPlace && profileData.citizenIdIssuedPlace.trim()) {
      formData.append('CitizenIdIssuedPlace', profileData.citizenIdIssuedPlace.trim());
    }
    
    // Log only fields that will actually be sent
    const fieldsToSend = {};
    if (profileData.gender !== undefined && profileData.gender !== null && profileData.gender !== '') fieldsToSend.Gender = profileData.gender;
    if (profileData.bio && profileData.bio.trim()) fieldsToSend.Bio = profileData.bio;
    if (profileData.dateOfBirth) fieldsToSend.DateOfBirth = profileData.dateOfBirth;
    if (profileData.detailAddress && profileData.detailAddress.trim()) fieldsToSend.DetailAddress = profileData.detailAddress;
    if (profileData.provinceId) fieldsToSend.ProvinceId = profileData.provinceId;
    if (profileData.wardId) fieldsToSend.WardId = profileData.wardId;
    if (profileData.temporaryResidence && profileData.temporaryResidence.trim()) fieldsToSend.TemporaryResidence = profileData.temporaryResidence;
    if (profileData.citizenIdNumber && profileData.citizenIdNumber.trim()) fieldsToSend.CitizenIdNumber = profileData.citizenIdNumber;
    if (profileData.citizenIdIssuedDate) fieldsToSend.CitizenIdIssuedDate = profileData.citizenIdIssuedDate;
    if (profileData.citizenIdIssuedPlace && profileData.citizenIdIssuedPlace.trim()) fieldsToSend.CitizenIdIssuedPlace = profileData.citizenIdIssuedPlace;
    
    console.log('📋 FormData fields being sent:', fieldsToSend);
    
    // Add image files matching backend IFormFile names
    if (profileData.avatarUri && profileData.avatarUri.startsWith('file://')) {
      const filename = profileData.avatarUri.split('/').pop();
      const match = /\.(\w+)$/.exec(filename);
      const fileType = match ? match[1].toLowerCase() : 'jpg';
      
      formData.append('Avatar', {
        uri: profileData.avatarUri,
        name: filename || `avatar.${fileType}`,
        type: fileType === 'png' ? 'image/png' : 'image/jpeg',
      });
      console.log('📸 Avatar added');
    }
    
    if (profileData.frontImageUri && profileData.frontImageUri.startsWith('file://')) {
      const filename = profileData.frontImageUri.split('/').pop();
      const match = /\.(\w+)$/.exec(filename);
      const fileType = match ? match[1].toLowerCase() : 'jpg';
      
      formData.append('FrontImageUrl', {
        uri: profileData.frontImageUri,
        name: filename || `front.${fileType}`,
        type: fileType === 'png' ? 'image/png' : 'image/jpeg',
      });
      console.log('📸 FrontImageUrl added');
    }
    
    if (profileData.backImageUri && profileData.backImageUri.startsWith('file://')) {
      const filename = profileData.backImageUri.split('/').pop();
      const match = /\.(\w+)$/.exec(filename);
      const fileType = match ? match[1].toLowerCase() : 'jpg';
      
      formData.append('BackImageUrl', {
        uri: profileData.backImageUri,
        name: filename || `back.${fileType}`,
        type: fileType === 'png' ? 'image/png' : 'image/jpeg',
      });
      console.log('📸 BackImageUrl added');
    }
    
    console.log('📤 FormData prepared for create-profile');
    console.log('Creating profile with FormData...');
    console.log('🌐 API URL:', `${API_BASE_URL}/api/Profile/create-profile`);
    console.log('🔑 Has token:', !!token);
    
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/Profile/create-profile`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
          },
          transformRequest: (data, headers) => {
            // Let axios handle FormData properly
            return data;
          },
          timeout: 60000, // 60 seconds timeout for large images
        }
      );
      
      console.log('✅ Create profile success:', response.data);
      return { success: true, data: response.data };
    } catch (axiosError) {
      console.error('❌ Axios error details:');
      console.error('  - Message:', axiosError.message);
      console.error('  - Code:', axiosError.code);
      console.error('  - Request URL:', axiosError.config?.url);
      console.error('  - Request method:', axiosError.config?.method);
      console.error('  - Response status:', axiosError.response?.status);
      console.error('  - Response data:', axiosError.response?.data);
      throw axiosError;
    }
  } catch (error) {
    console.error('Error creating profile:', error.response?.data || error.message);
    return { 
      success: false, 
      message: error.response?.data?.message || error.response?.data || error.message || 'Failed to create profile' 
    };
  }
};

/**
 * Get user profile
 */
export const getProfile = async () => {
  try {
    const token = await authService.getToken();
    console.log('🔑 Token for getProfile:', token ? `${token.substring(0, 20)}...` : 'NULL');
    
    if (!token) {
      console.error('❌ No auth token found');
      throw new Error('No authentication token');
    }
    
    console.log('🌐 Calling:', `${API_BASE_URL}/api/Profile/profile`);
    console.log('📋 Headers:', { Authorization: `Bearer ${token.substring(0, 30)}...` });
    
    const response = await axios.get(`${API_BASE_URL}/api/Profile/profile`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      timeout: 10000, // 10 second timeout
    });
    console.log('✅ Profile fetched:', response.data);
    console.log('✅ Profile exists:', !!response.data);
    
    // Normalize backend response to match mobile app format
    const profileData = response.data;
    const normalized = {
      id: profileData.Id || profileData.id,
      userId: profileData.UserId || profileData.userId,
      fullName: profileData.FullName || profileData.fullName || '',
      phone: profileData.Phone || profileData.phone || '',
      email: profileData.Email || profileData.email || '',
      gender: profileData.Gender || profileData.gender,
      bio: profileData.Bio || profileData.bio || '',
      dateOfBirth: profileData.DateOfBirth || profileData.dateOfBirth,
      avatar: profileData.Avatar || profileData.avatar || '',
      avatarUrl: profileData.Avatar || profileData.avatar || '',
      
      // Location fields - backend uses different naming
      provinceId: profileData.ProvinceCode || profileData.provinceCode || profileData.ProvinceId || profileData.provinceId || '',
      provinceName: profileData.ProvinceName || profileData.provinceName || '',
      wardId: profileData.CommuneCode || profileData.communeCode || profileData.WardId || profileData.wardId || '',
      wardName: profileData.WardName || profileData.wardName || '',
      address: profileData.DetailAddress || profileData.detailAddress || '',
      
      // Citizen ID fields (may not be in UserProfileResponse, but in User model)
      temporaryResidence: profileData.TemporaryResidence || profileData.temporaryResidence || '',
      citizenIdNumber: profileData.CitizenIdNumber || profileData.citizenIdNumber || '',
      citizenIdIssuedDate: profileData.CitizenIdIssuedDate || profileData.citizenIdIssuedDate || '',
      citizenIdIssuedPlace: profileData.CitizenIdIssuedPlace || profileData.citizenIdIssuedPlace || '',
      frontImageUrl: profileData.FrontImageUrl || profileData.frontImageUrl || '',
      backImageUrl: profileData.BackImageUrl || profileData.backImageUrl || '',
      notes: profileData.Notes || profileData.notes || '',
    };
    
    console.log('📋 Normalized profile data:', {
      fullName: normalized.fullName,
      phone: normalized.phone,
      provinceId: normalized.provinceId,
      wardId: normalized.wardId,
    });
    
    return normalized;
  } catch (error) {
    console.error('Error getting profile:', error);
    console.error('Response status:', error.response?.status);
    console.error('Response data:', error.response?.data);
    
    if (error.response?.status === 404) {
      return null; // Profile doesn't exist yet
    }
    if (error.response?.status === 401) {
      console.error('❌ 401 Unauthorized - Token may be expired or invalid');
    }
    throw error;
  }
};

/**
 * Update user profile
 * @param {Object} profileData - Profile data to update
 */
export const updateProfile = async (profileData) => {
  try {
    const token = await authService.getToken();
    console.log('🔑 Token for updateProfile:', token ? `${token.substring(0, 20)}...` : 'NULL');
    
    if (!token) {
      console.error('❌ No auth token found');
      throw new Error('No authentication token');
    }
    
    // Create FormData matching backend UpdateUserDTO exactly
    const formData = new FormData();
    
    // Add text fields (backend uses PascalCase) - FullName is ONLY in update
    if (profileData.fullName) formData.append('FullName', profileData.fullName);
    if (profileData.gender) formData.append('Gender', profileData.gender);
    if (profileData.bio) formData.append('Bio', profileData.bio);
    if (profileData.dateOfBirth) formData.append('DateOfBirth', profileData.dateOfBirth);
    if (profileData.detailAddress) formData.append('DetailAddress', profileData.detailAddress);
    if (profileData.provinceId) formData.append('ProvinceId', profileData.provinceId);
    if (profileData.wardId) formData.append('WardId', profileData.wardId);
    
    // Citizen ID fields
    if (profileData.temporaryResidence) formData.append('TemporaryResidence', profileData.temporaryResidence);
    if (profileData.citizenIdNumber) formData.append('CitizenIdNumber', profileData.citizenIdNumber);
    if (profileData.citizenIdIssuedDate) formData.append('CitizenIdIssuedDate', profileData.citizenIdIssuedDate);
    if (profileData.citizenIdIssuedPlace) formData.append('CitizenIdIssuedPlace', profileData.citizenIdIssuedPlace);
    
    console.log('📋 Update FormData text fields:', {
      FullName: profileData.fullName || 'null',
      Gender: profileData.gender || 'null',
      ProvinceId: profileData.provinceId || 'null',
      WardId: profileData.wardId || 'null',
    });
    
    // Add image files if they are local URIs matching backend IFormFile names
    if (profileData.avatarUrl && profileData.avatarUrl.startsWith('file://')) {
      const filename = profileData.avatarUrl.split('/').pop();
      const match = /\.(\w+)$/.exec(filename);
      const fileType = match ? match[1].toLowerCase() : 'jpg';
      
      formData.append('Avatar', {
        uri: profileData.avatarUrl,
        name: filename || `avatar.${fileType}`,
        type: fileType === 'png' ? 'image/png' : 'image/jpeg',
      });
      console.log('📸 Avatar added for update');
    }
    
    if (profileData.frontImageUrl && profileData.frontImageUrl.startsWith('file://')) {
      const filename = profileData.frontImageUrl.split('/').pop();
      const match = /\.(\w+)$/.exec(filename);
      const fileType = match ? match[1].toLowerCase() : 'jpg';
      
      formData.append('FrontImageUrl', {
        uri: profileData.frontImageUrl,
        name: filename || `front.${fileType}`,
        type: fileType === 'png' ? 'image/png' : 'image/jpeg',
      });
      console.log('📸 FrontImageUrl added for update');
    }
    
    if (profileData.backImageUrl && profileData.backImageUrl.startsWith('file://')) {
      const filename = profileData.backImageUrl.split('/').pop();
      const match = /\.(\w+)$/.exec(filename);
      const fileType = match ? match[1].toLowerCase() : 'jpg';
      
      formData.append('BackImageUrl', {
        uri: profileData.backImageUrl,
        name: filename || `back.${fileType}`,
        type: fileType === 'png' ? 'image/png' : 'image/jpeg',
      });
      console.log('📸 BackImageUrl added for update');
    }
    
    const response = await axios.put(
      `${API_BASE_URL}/api/Profile/update-profile`,
      formData,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
        transformRequest: (data, headers) => {
          // Let axios handle FormData properly
          return data;
        },
        timeout: 60000, // 60 seconds timeout
      }
    );
    
    return { success: true, data: response.data };
  } catch (error) {
    console.error('Error updating profile:', error.response?.data || error);
    return { 
      success: false, 
      message: error.response?.data?.message || 'Failed to update profile' 
    };
  }
};

export default {
  createProfile,
  getProfile,
  updateProfile,
};
