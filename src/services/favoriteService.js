import { API_BASE_URL } from '../config/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Favorite Service for Mobile App
 * Handles favorite posts management
 */
class FavoriteService {
  constructor() {
    // Note: Backend route is /api/FavoritePosts (with 's')
    this.apiUrl = `${API_BASE_URL}/api/FavoritePosts`;
  }

  async getAuthHeader() {
    const token = await AsyncStorage.getItem('authToken');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  }

  /**
   * Get all my favorite posts
   * Backend endpoint: GET /api/FavoritePost/me
   */
  async getMyFavorites() {
    try {
      const authHeader = await this.getAuthHeader();

      const response = await fetch(`${this.apiUrl}/me`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('💥 Error fetching favorites:', error);
      throw error;
    }
  }

  /**
   * Add post to favorites
   * Backend endpoint: POST /api/FavoritePost with body { PostId: guid }
   */
  async addFavorite(postId) {
    try {
      const authHeader = await this.getAuthHeader();

      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
        body: JSON.stringify({ PostId: postId }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to add favorite: ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ Added to favorites');
      return data;
    } catch (error) {
      console.error('💥 Error adding favorite:', error);
      throw error;
    }
  }

  /**
   * Remove post from favorites
   * Backend endpoint: DELETE /api/FavoritePost/{favoriteId}
   * Note: Need favorite ID, not post ID
   */
  async removeFavorite(favoriteId) {
    try {
      const authHeader = await this.getAuthHeader();

      const response = await fetch(`${this.apiUrl}/${favoriteId}`, {
        method: 'DELETE',
        headers: { ...authHeader },
      });

      if (!response.ok) {
        throw new Error(`Failed to remove favorite: ${response.status}`);
      }

      console.log('✅ Removed from favorites');
      return true;
    } catch (error) {
      console.error('💥 Error removing favorite:', error);
      throw error;
    }
  }

  /**
   * Check if post is favorited
   * Since backend doesn't have check endpoint, we get all favorites and check
   */
  async isFavorite(postId) {
    try {
      const favorites = await this.getMyFavorites();
      const isFav = favorites.some(fav => 
        (fav.postId || fav.PostId) === postId
      );
      return isFav;
    } catch (error) {
      console.error('💥 Error checking favorite:', error);
      return false;
    }
  }
}

export default new FavoriteService();
