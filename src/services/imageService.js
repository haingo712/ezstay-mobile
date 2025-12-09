import { API_BASE_URL } from '../config/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';

/**
 * Image Service for uploading images to Filebase
 * Note: ImageAPI runs on separate port (7080 HTTPS or 5032 HTTP), not through gateway
 */
class ImageService {
  constructor() {
    // ImageAPI can run on:
    // - Port 7080 (HTTPS) for production
    // - Port 5032 (HTTP) for development
    
    const baseUrl = API_BASE_URL || 'http://192.168.102.44:7001';
    const host = baseUrl.split(':')[1].replace('//', ''); // Extract IP/hostname
    
    // Try HTTP port 5032 first (development mode)
    // If that fails, the upload method will try HTTPS 7080
    this.apiUrl = `http://${host}:5032/api/Images`;
    this.apiUrlHttps = `https://${host}:7080/api/Images`;
    
    console.log('🖼️ ImageService initialized');
    console.log('🖼️ Primary URL (HTTP):', this.apiUrl);
    console.log('🖼️ Fallback URL (HTTPS):', this.apiUrlHttps);
  }

  async getAuthHeader() {
    const token = await AsyncStorage.getItem('authToken');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  }

  /**
   * Upload single image
   * @param {Object} imageFile - { uri, name, type }
   * @returns {Promise<string>} - Image URL
   */
  async uploadSingle(imageFile) {
    try {
      console.log('📤 Uploading single image:', imageFile.name);
      console.log('📤 Image file:', JSON.stringify(imageFile, null, 2));
      
      const authHeader = await this.getAuthHeader();
      console.log('🔑 Auth header:', authHeader ? 'Present' : 'Missing');
      
      const formData = new FormData();
      
      formData.append('File', {
        uri: imageFile.uri,
        name: imageFile.name || 'image.jpg',
        type: imageFile.type || 'image/jpeg',
      });

      console.log('📡 Sending request to:', `${this.apiUrl}/upload`);
      const response = await fetch(`${this.apiUrl}/upload`, {
        method: 'POST',
        headers: {
          ...authHeader,
          // Don't set Content-Type, let fetch handle it for FormData
        },
        body: formData,
      });

      console.log('📥 Response status:', response.status);

      if (!response.ok) {
        let errorText = '';
        try {
          errorText = await response.text();
          console.error('❌ Error response:', errorText);
        } catch (e) {
          console.error('❌ Could not read error:', e);
        }
        
        throw new Error(`Upload failed: ${errorText || response.statusText}`);
      }

      const data = await response.json();
      console.log('✅ Response data:', JSON.stringify(data, null, 2));
      
      const url = data.url || data.Url;
      console.log('✅ Image uploaded:', url);
      
      return url;
    } catch (error) {
      console.error('💥 Error uploading image:', error);
      console.error('💥 Error message:', error.message);
      throw error;
    }
  }

  /**
   * Upload multiple images with auto-retry on different ports
   * @param {Array} imageFiles - Array of { uri, name, type }
   * @returns {Promise<Array<string>>} - Array of image URLs
   */
  async uploadMultiple(imageFiles) {
    // Try HTTP port first, then HTTPS if it fails
    const urls = [
      `${this.apiUrl}/upload-multiple`,
      `${this.apiUrlHttps}/upload-multiple`,
    ];
    
    let lastError = null;
    
    for (let i = 0; i < urls.length; i++) {
      const uploadUrl = urls[i];
      
      try {
        console.log(`📤 Attempt ${i + 1}/${urls.length}: Uploading multiple images to:`, uploadUrl);
        console.log('📤 Image files count:', imageFiles.length);
        
        const authHeader = await this.getAuthHeader();
        console.log('🔑 Auth header:', authHeader ? 'Present' : 'Missing');
        
        const formData = new FormData();
        
        imageFiles.forEach((file, index) => {
          console.log(`📎 Adding file ${index + 1}:`, {
            uri: file.uri.substring(0, 50) + '...',
            name: file.name,
            type: file.type,
          });
          
          formData.append('Files', {
            uri: file.uri,
            name: file.name || `image${index}.jpg`,
            type: file.type || 'image/jpeg',
          });
        });

        console.log('📡 Sending request...');
        const response = await fetch(uploadUrl, {
          method: 'POST',
          headers: {
            ...authHeader,
            // Don't set Content-Type, let fetch handle it for FormData
          },
          body: formData,
        });

        console.log('📥 Response status:', response.status);

        if (!response.ok) {
          let errorText = '';
          try {
            errorText = await response.text();
            console.error('❌ Error response text:', errorText);
          } catch (e) {
            console.error('❌ Could not read error text:', e);
          }
          
          const errorMessage = errorText || `HTTP ${response.status}: ${response.statusText}`;
          throw new Error(`Upload failed: ${errorMessage}`);
        }

        const responseText = await response.text();
        console.log('📥 Response text:', responseText);
        
        const data = JSON.parse(responseText);
        console.log('✅ Parsed response:', JSON.stringify(data, null, 2));
        
        const imageUrls = data.urls || data.Urls || [];
        console.log('✅ Images uploaded successfully:', imageUrls.length, 'URLs');
        
        return imageUrls;
        
      } catch (error) {
        console.error(`💥 Attempt ${i + 1} failed:`, error.message);
        lastError = error;
        
        // If it's a network error and we have more URLs to try, continue
        if (i < urls.length - 1 && error.message.includes('Network request failed')) {
          console.log('⚠️ Trying next URL...');
          continue;
        }
        
        // If it's not a network error or no more URLs, throw immediately
        if (!error.message.includes('Network request failed')) {
          throw error;
        }
      }
    }
    
    // If all attempts failed, throw the last error
    console.error('💥 All upload attempts failed');
    throw lastError || new Error('Upload failed: Unable to connect to ImageAPI');
  }

  /**
   * Get image picker result and format for upload
   * @param {Object} pickerResult - Result from expo-image-picker
   * @returns {Object} - Formatted image file
   */
  formatImageForUpload(pickerResult) {
    if (!pickerResult || pickerResult.canceled) {
      return null;
    }

    const asset = pickerResult.assets[0];
    const uri = asset.uri;
    const fileName = uri.split('/').pop();
    const fileType = asset.type === 'image' 
      ? `image/${fileName.split('.').pop()}`
      : 'image/jpeg';

    return {
      uri,
      name: fileName,
      type: fileType,
    };
  }

  /**
   * Format multiple images from picker
   * @param {Object} pickerResult - Result from expo-image-picker
   * @returns {Array} - Array of formatted image files
   */
  formatMultipleImagesForUpload(pickerResult) {
    if (!pickerResult || pickerResult.canceled || !pickerResult.assets) {
      return [];
    }

    return pickerResult.assets.map((asset, index) => {
      const uri = asset.uri;
      const fileName = uri.split('/').pop() || `image${index}.jpg`;
      const fileType = asset.type === 'image' 
        ? `image/${fileName.split('.').pop()}`
        : 'image/jpeg';

      return {
        uri,
        name: fileName,
        type: fileType,
      };
    });
  }

  /**
   * Upload signature from base64 data URL (used by signature canvas)
   * @param {string} base64Data - Base64 data URL (e.g., "data:image/png;base64,...")
   * @returns {Promise<string>} - URL of uploaded signature image
   */
  async uploadSignatureFromBase64(base64Data) {
    let fileUri = null;
    
    try {
      console.log('🖌️ Uploading signature from base64...');
      console.log('📝 Base64 length:', base64Data?.length);
      
      const authHeader = await this.getAuthHeader();
      
      // Extract base64 string (remove data URI prefix if present)
      const base64String = base64Data.includes('base64,') 
        ? base64Data.split('base64,')[1] 
        : base64Data;
      
      // Create a blob-like object for React Native
      const fileName = `signature_${Date.now()}.png`;
      
      // Use FileSystem to save and upload
      fileUri = `${FileSystem.cacheDirectory}${fileName}`;
      
      console.log('💾 Writing signature to temporary file:', fileUri);
      
      // Write base64 to file (use 'base64' as encoding string)
      await FileSystem.writeAsStringAsync(fileUri, base64String, {
        encoding: 'base64',
      });
      
      console.log('✅ File written successfully');
      
      // Try multiple endpoints with timeout
      const endpoints = [
        `${this.apiUrl}/upload`, // Port 5032
        `${this.apiUrlHttps}/upload`, // Port 7080 HTTPS
      ];
      
      let uploadResult = null;
      let lastError = null;
      
      for (const endpoint of endpoints) {
        try {
          console.log('📡 Trying to upload signature to:', endpoint);
          
          uploadResult = await Promise.race([
            FileSystem.uploadAsync(endpoint, fileUri, {
              httpMethod: 'POST',
              uploadType: FileSystem.FileSystemUploadType.MULTIPART,
              fieldName: 'File',
              headers: {
                ...authHeader,
              },
            }),
            new Promise((_, reject) => 
              setTimeout(() => reject(new Error('Upload timeout')), 10000)
            ),
          ]);
          
          console.log('✅ Upload successful to:', endpoint);
          break; // Success, exit loop
        } catch (error) {
          console.warn(`⚠️ Failed to upload to ${endpoint}:`, error.message);
          lastError = error;
          uploadResult = null;
        }
      }
      
      if (!uploadResult) {
        throw lastError || new Error('All upload endpoints failed');
      }

      console.log('📥 Response status:', response.status);

      if (!response.ok) {
        let errorText = '';
        try {
          errorText = await response.text();
          console.error('❌ Error response:', errorText);
        } catch (e) {
          console.error('❌ Could not read error:', e);
        }
        throw new Error(`Upload signature failed: ${errorText || response.statusText}`);
      }

      console.log('📥 Upload result status:', uploadResult.status);
      console.log('📥 Upload result body:', uploadResult.body);

      if (uploadResult.status !== 200) {
        throw new Error(`Upload failed with status ${uploadResult.status}: ${uploadResult.body}`);
      }

      const data = JSON.parse(uploadResult.body);
      console.log('✅ Response data:', JSON.stringify(data, null, 2));
      
      const url = data.url || data.Url;
      console.log('✅ Signature uploaded:', url);
      
      // Clean up temporary file
      try {
        await FileSystem.deleteAsync(fileUri, { idempotent: true });
        console.log('🗑️ Cleaned up temporary file');
      } catch (cleanupError) {
        console.warn('⚠️ Could not delete temporary file:', cleanupError);
      }
      
      return url;
    } catch (error) {
      console.error('💥 Error uploading signature:', error);
      
      // Clean up temporary file on error too
      if (fileUri) {
        try {
          await FileSystem.deleteAsync(fileUri, { idempotent: true });
        } catch (cleanupError) {
          // Ignore cleanup errors
        }
      }
      
      throw error;
    }
  }
}

export default new ImageService();
