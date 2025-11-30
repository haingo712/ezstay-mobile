/**
 * Location Service
 * Handles loading provinces and wards data from JSON file
 */

// Import the full Vietnam provinces data
import PROVINCES_DATA from '../data/vietnam-provinces.json';

console.log('Vietnam provinces data loaded:', PROVINCES_DATA ? PROVINCES_DATA.length : 0, 'provinces');

/**
 * Get all provinces
 */
export const getProvinces = async () => {
  try {
    if (!PROVINCES_DATA || PROVINCES_DATA.length === 0) {
      console.warn('No provinces data available');
      return [];
    }
    const result = PROVINCES_DATA.map(p => ({
      code: String(p.code).padStart(2, '0'), // ⚠️ Ensure 2 digits with leading zero
      name: p.name,
    }));
    console.log('getProvinces returning:', result.length, 'provinces');
    return result;
  } catch (error) {
    console.error('Error getting provinces:', error);
    return [];
  }
};

/**
 * Get wards for a specific province
 */
export const getWardsByProvinceId = async (provinceId) => {
  try {
    // ⚠️ Normalize provinceId to 2 digits for comparison
    const normalizedProvinceId = String(provinceId).padStart(2, '0');
    const province = PROVINCES_DATA.find(p => String(p.code).padStart(2, '0') === normalizedProvinceId);
    if (!province || !province.wards) {
      console.warn(`No wards found for province ${provinceId}`);
      return [];
    }
    
    const result = province.wards.map(w => ({
      code: String(w.code).padStart(5, '0'), // ⚠️ Ensure 5 digits with leading zeros
      name: w.name,
    }));
    console.log(`getWardsByProvinceId(${provinceId}) returning:`, result.length, 'wards');
    return result;
  } catch (error) {
    console.error('Error getting wards:', error);
    return [];
  }
};

/**
 * Get province by ID
 */
export const getProvinceById = async (provinceId) => {
  try {
    const normalizedProvinceId = String(provinceId).padStart(2, '0');
    const province = PROVINCES_DATA.find(p => String(p.code).padStart(2, '0') === normalizedProvinceId);
    return province ? { code: String(province.code).padStart(2, '0'), name: province.name } : null;
  } catch (error) {
    console.error('Error getting province by id:', error);
    return null;
  }
};

/**
 * Get ward by ID
 */
export const getWardById = async (provinceId, wardId) => {
  try {
    const normalizedProvinceId = String(provinceId).padStart(2, '0');
    const province = PROVINCES_DATA.find(p => String(p.code).padStart(2, '0') === normalizedProvinceId);
    if (!province || !province.wards) return null;
    
    const normalizedWardId = String(wardId).padStart(5, '0');
    const ward = province.wards.find(w => String(w.code).padStart(5, '0') === normalizedWardId);
    return ward ? { code: String(ward.code).padStart(5, '0'), name: ward.name } : null;
  } catch (error) {
    console.error('Error getting ward by id:', error);
    return null;
  }
};

export default {
  getProvinces,
  getWardsByProvinceId,
  getProvinceById,
  getWardById,
};
