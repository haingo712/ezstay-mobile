import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config/constants';

// TODO: Install SignalR for real-time messaging
// npm install @microsoft/signalr

class ChatService {
  constructor() {
    this.baseURL = `${API_BASE_URL}/api/Chat`;
    // this.hubConnection = null; // Will be initialized with SignalR
  }

  // Get auth token for requests
  async getAuthToken() {
    try {
      const token = await AsyncStorage.getItem('authToken');
      return token;
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  }

  // Get all conversations for current user
  // Backend uses different endpoints for User and Owner roles
  async getConversations(role = 'User') {
    try {
      // Determine endpoint based on role
      const endpoint = role === 'Owner' 
        ? `${this.baseURL}/chat-room/owner` 
        : `${this.baseURL}/chat-room/user`;
      
      console.log('📡 Fetching conversations...');
      console.log('📍 API URL:', endpoint);
      console.log('👤 Role:', role);
      
      const token = await this.getAuthToken();
      console.log('🔑 Token:', token ? `${token.substring(0, 50)}...` : 'NULL');
      
      if (!token) {
        console.error('❌ No auth token available for chat');
        throw new Error('No authentication token');
      }
      
      const response = await axios.get(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      console.log('📦 Raw API Response:', JSON.stringify(response.data, null, 2));
      console.log(`✅ Fetched ${response.data.length || 0} conversations`);
      
      // Handle both array and wrapped response
      const data = response.data.data || response.data.Data || response.data;
      
      if (!Array.isArray(data)) {
        console.warn('⚠️ API response is not an array:', data);
        return [];
      }
      
      console.log('📋 Parsed data:', JSON.stringify(data, null, 2));
      return data;
    } catch (error) {
      console.error('💥 Error getting conversations:', error.message);
      console.error('💥 Error status:', error.response?.status);
      console.error('💥 Error details:', error.response?.data);
      
      if (error.response?.status === 403) {
        console.error('🚫 403 Forbidden - Check if role in token matches [User, Owner]');
        console.error('🔍 Make sure you are logged in with correct account');
      }
      
      if (error.response?.status === 404) {
        console.log('📭 No conversations found - returning empty array');
        return [];
      }
      
      throw error;
    }
  }

  // Get messages for a specific conversation
  // Backend: GET /api/Chat/messages/{chatRoomId}
  async getMessages(chatRoomId, page = 1, pageSize = 50) {
    try {
      console.log(`📡 Fetching messages for chat ${chatRoomId}...`);
      
      const token = await this.getAuthToken();
      const response = await axios.get(
        `${this.baseURL}/messages/${chatRoomId}`,
        {
          params: { page, pageSize },
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      
      console.log(`✅ Fetched ${response.data.length || 0} messages`);
      
      // Handle response format
      const data = response.data.data || response.data.Data || response.data;
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error('💥 Error getting messages:', error.message);
      throw error;
    }
  }

  // Send a message (via HTTP, before SignalR integration)
  // Backend: POST /api/Chat/message/{chatRoomId}
  // Body: FormData with Content field
  async sendMessage(chatRoomId, content) {
    try {
      console.log(`📤 Sending message to chat ${chatRoomId}...`);
      
      const token = await this.getAuthToken();
      
      // Try with camelCase first (newer backend)
      const formData = new FormData();
      formData.append('content', content);
      
      console.log('📤 Sending FormData:', { content });
      
      const response = await axios.post(
        `${this.baseURL}/message/${chatRoomId}`,
        formData,
        {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      
      console.log('✅ Message sent successfully');
      console.log('📦 Response:', response.data);
      
      // Handle ApiResponse wrapper
      return response.data?.data || response.data?.Data || response.data;
    } catch (error) {
      console.error('💥 Error sending message:', error.message);
      console.error('💥 Error response:', error.response?.data);
      throw error;
    }
  }

  // Create new conversation with a user
  // Backend: POST /api/Chat/{ownerId}
  async createConversation(postId, ownerId = null, initialMessage = null) {
    try {
      console.log(`📝 Creating conversation for post ${postId}...`);
      console.log(`👤 OwnerId: ${ownerId}`);
      
      const token = await this.getAuthToken();
      
      if (!token) {
        throw new Error('Bạn cần đăng nhập để chat');
      }
      
      if (!ownerId) {
        throw new Error('Thiếu thông tin chủ nhà');
      }
      
      // Backend expects: POST /api/Chat/{ownerId}
      const url = `${this.baseURL}/${ownerId}`;
      
      console.log(`📡 API URL: ${url}`);
      console.log(`🔑 Token: ${token.substring(0, 30)}...`);
      
      const response = await axios.post(
        url,
        initialMessage ? { Content: initialMessage } : {},
        {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
        }
      );
      
      console.log('✅ Conversation created');
      console.log('📦 Response status:', response.status);
      console.log('📦 Response data:', JSON.stringify(response.data, null, 2));
      
      // Handle ApiResponse wrapper: { data: {...}, success: true, message: "ok" }
      const conversationData = response.data?.data || response.data?.Data || response.data;
      console.log('📦 Extracted conversation:', JSON.stringify(conversationData, null, 2));
      
      return conversationData;
    } catch (error) {
      console.error('💥 Error creating conversation:', error.message);
      console.error('💥 Error status:', error.response?.status);
      console.error('💥 Error response:', JSON.stringify(error.response?.data, null, 2));
      
      // Rethrow with more context
      if (error.response?.status === 500) {
        throw new Error('Lỗi server. Vui lòng thử lại sau.');
      } else if (error.response?.status === 401) {
        throw new Error('Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.');
      } else if (error.response?.status === 403) {
        throw new Error('Bạn không có quyền thực hiện thao tác này.');
      }
      
      throw error;
    }
  }

  // Mark conversation as read
  async markAsRead(conversationId) {
    try {
      const token = await this.getAuthToken();
      await axios.put(
        `${this.baseURL}/conversations/${conversationId}/read`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
    } catch (error) {
      console.error('Error marking as read:', error);
      throw error;
    }
  }

  // Get unread message count
  async getUnreadCount() {
    try {
      const token = await this.getAuthToken();
      const response = await axios.get(`${this.baseURL}/unread-count`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data.count || 0;
    } catch (error) {
      console.error('Error getting unread count:', error);
      return 0;
    }
  }

  // TODO: SignalR Integration Methods
  // =====================================

  /*
  async initializeSignalR() {
    try {
      const token = await this.getAuthToken();
      const { HubConnectionBuilder, LogLevel } = require('@microsoft/signalr');
      
      this.hubConnection = new HubConnectionBuilder()
        .withUrl(`${API_BASE_URL}/chatHub`, {
          accessTokenFactory: () => token,
        })
        .withAutomaticReconnect()
        .configureLogging(LogLevel.Information)
        .build();

      // Set up event listeners
      this.hubConnection.on('ReceiveMessage', (message) => {
        console.log('New message received:', message);
        // Handle incoming message (update state, show notification, etc.)
      });

      this.hubConnection.on('UserConnected', (userId) => {
        console.log('User connected:', userId);
      });

      this.hubConnection.on('UserDisconnected', (userId) => {
        console.log('User disconnected:', userId);
      });

      await this.hubConnection.start();
      console.log('SignalR Connected');
    } catch (error) {
      console.error('Error initializing SignalR:', error);
    }
  }

  async sendMessageViaSignalR(conversationId, content) {
    try {
      if (!this.hubConnection) {
        throw new Error('SignalR not initialized');
      }

      await this.hubConnection.invoke('SendMessage', conversationId, content);
    } catch (error) {
      console.error('Error sending message via SignalR:', error);
      throw error;
    }
  }

  async disconnectSignalR() {
    try {
      if (this.hubConnection) {
        await this.hubConnection.stop();
        console.log('SignalR Disconnected');
      }
    } catch (error) {
      console.error('Error disconnecting SignalR:', error);
    }
  }

  onMessageReceived(callback) {
    if (this.hubConnection) {
      this.hubConnection.on('ReceiveMessage', callback);
    }
  }

  onUserStatusChanged(callback) {
    if (this.hubConnection) {
      this.hubConnection.on('UserConnected', (userId) => callback(userId, true));
      this.hubConnection.on('UserDisconnected', (userId) => callback(userId, false));
    }
  }
  */
}

export default new ChatService();
