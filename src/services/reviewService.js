import { API_BASE_URL } from '../config/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Review Service for Mobile App
 */
class ReviewService {
  constructor() {
    this.apiUrl = `${API_BASE_URL}/api/Review`;
  }

  async getAuthHeader() {
    const token = await AsyncStorage.getItem('authToken');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  }

  normalizeReview(review) {
    if (!review) return null;

    return {
      id: review.id || review.Id,
      boardingHouseId: review.boardingHouseId || review.BoardingHouseId,
      userId: review.userId || review.UserId,
      userName: review.userName || review.UserName || 'Anonymous',
      rating: review.rating || review.Rating || 0,
      comment: review.comment || review.Comment,
      createdAt: review.createdAt || review.CreatedAt,
      updatedAt: review.updatedAt || review.UpdatedAt,
    };
  }

  /**
   * Get reviews for boarding house using OData filtering
   * Backend: GET /api/Review with EnableQuery
   * Use: /api/Review?$filter=BoardingHouseId eq 'guid'&$orderby=CreatedDate desc
   */
  async getReviewsByHouse(houseId) {
    try {
      console.log('📡 Fetching reviews for house:', houseId);
      
      // Get auth header (may be needed for some endpoints)
      const authHeader = await this.getAuthHeader();
      
      // Simple approach: Get all reviews and filter client-side
      // This is more reliable than OData filtering
      const url = this.apiUrl;
      console.log('🌐 Review URL:', url);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: { 
          'Content-Type': 'application/json',
          ...authHeader, // Include auth token if available
        },
      });

      console.log('📥 Review response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Review error:', errorText);
        
        // If 401 or 400, might not be logged in or OData issue - return empty array
        if (response.status === 401 || response.status === 400) {
          console.warn('⚠️ Cannot fetch reviews (auth or query issue)');
          return [];
        }
        
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ Reviews data:', data);
      
      // OData returns { @odata.context, value: [...] } or direct array
      let reviews = data.value || data.data || data.Data || data;
      
      // Filter by boardingHouseId client-side
      if (Array.isArray(reviews)) {
        reviews = reviews.filter(review => {
          const reviewHouseId = review.boardingHouseId || review.BoardingHouseId;
          return reviewHouseId === houseId;
        });
        console.log(`✅ Found ${reviews.length} reviews for house ${houseId}`);
      } else {
        console.warn('⚠️ Reviews is not an array:', reviews);
        reviews = [];
      }
      
      return reviews.map(review => this.normalizeReview(review));
    } catch (error) {
      console.error('💥 Error fetching reviews:', error);
      
      // Return empty array instead of throwing to prevent UI crash
      if (error.message?.includes('401') || error.message?.includes('400')) {
        return [];
      }
      
      throw error;
    }
  }

  /**
   * Get rating summary from BoardingHouse API
   * Backend: GET /api/BoardingHouses/{id}/rating-feedback
   */
  async getRatingSummary(houseId) {
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/BoardingHouses/${houseId}/rating-feedback`,
        {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        }
      );

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const data = await response.json();
      return {
        averageRating: data.averageRating || data.AverageRating || 0,
        totalReviews: data.totalReviews || data.TotalReviews || 0,
        ratingDistribution: data.ratingDistribution || data.RatingDistribution || {},
      };
    } catch (error) {
      console.error('💥 Error fetching rating summary:', error);
      throw error;
    }
  }

  /**
   * Create new review (User only)
   * Backend: POST /api/Review/{contractId}
   * Note: Reviews require a contractId, not just boardingHouseId
   */
  async createReview(contractId, reviewData) {
    try {
      const authHeader = await this.getAuthHeader();

      const response = await fetch(`${this.apiUrl}/${contractId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
        body: JSON.stringify({
          Rating: reviewData.rating,
          Comment: reviewData.comment,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to create review: ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ Review created');
      return this.normalizeReview(data);
    } catch (error) {
      console.error('💥 Error creating review:', error);
      throw error;
    }
  }

  /**
   * Update review (User only)
   */
  async updateReview(id, reviewData) {
    try {
      const authHeader = await this.getAuthHeader();

      const response = await fetch(`${this.apiUrl}/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
        body: JSON.stringify({
          Rating: reviewData.rating,
          Comment: reviewData.comment,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to update review: ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ Review updated');
      return this.normalizeReview(data);
    } catch (error) {
      console.error('💥 Error updating review:', error);
      throw error;
    }
  }

  /**
   * Delete review (User only)
   */
  async deleteReview(id) {
    try {
      const authHeader = await this.getAuthHeader();

      const response = await fetch(`${this.apiUrl}/${id}`, {
        method: 'DELETE',
        headers: { ...authHeader },
      });

      if (!response.ok) {
        throw new Error(`Failed to delete review: ${response.status}`);
      }

      console.log('✅ Review deleted');
      return true;
    } catch (error) {
      console.error('💥 Error deleting review:', error);
      throw error;
    }
  }
}

export default new ReviewService();
