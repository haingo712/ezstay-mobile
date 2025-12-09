import * as signalR from '@microsoft/signalr';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config/constants';

class SignalRService {
  constructor() {
    this.connection = null;
    this.messageCallbacks = [];
    this.connectionStateCallbacks = [];
    this.isConnecting = false;
  }

  async getAuthToken() {
    try {
      const token = await AsyncStorage.getItem('authToken');
      return token;
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  }

  async startConnection() {
    if (this.connection && this.connection.state === signalR.HubConnectionState.Connected) {
      console.log('✅ SignalR already connected');
      return;
    }

    if (this.isConnecting) {
      console.log('⏳ SignalR connection already in progress');
      return;
    }

    try {
      this.isConnecting = true;
      console.log('🔌 Starting SignalR connection...');

      const token = await this.getAuthToken();
      if (!token) {
        throw new Error('No authentication token available');
      }

      // Build SignalR connection
      this.connection = new signalR.HubConnectionBuilder()
        .withUrl(`${API_BASE_URL}/chatHub`, {
          accessTokenFactory: () => token,
          transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.LongPolling,
        })
        .withAutomaticReconnect({
          nextRetryDelayInMilliseconds: (retryContext) => {
            // Exponential backoff: 0s, 2s, 10s, 30s, then 30s
            if (retryContext.previousRetryCount === 0) return 0;
            if (retryContext.previousRetryCount === 1) return 2000;
            if (retryContext.previousRetryCount === 2) return 10000;
            return 30000;
          },
        })
        .configureLogging(signalR.LogLevel.Information)
        .build();

      // Register event handlers
      this.connection.on('ReceiveMessage', (message) => {
        console.log('📨 Received message via SignalR:', message);
        this.notifyMessageCallbacks(message);
      });

      this.connection.onreconnecting((error) => {
        console.log('🔄 SignalR reconnecting...', error?.message);
        this.notifyConnectionState('reconnecting');
      });

      this.connection.onreconnected((connectionId) => {
        console.log('✅ SignalR reconnected:', connectionId);
        this.notifyConnectionState('connected');
      });

      this.connection.onclose((error) => {
        console.log('❌ SignalR connection closed:', error?.message);
        this.notifyConnectionState('disconnected');
        this.isConnecting = false;
      });

      // Start connection
      await this.connection.start();
      console.log('✅ SignalR connected successfully');
      this.notifyConnectionState('connected');
    } catch (error) {
      console.error('💥 Error starting SignalR connection:', error);
      this.notifyConnectionState('disconnected');
      throw error;
    } finally {
      this.isConnecting = false;
    }
  }

  async stopConnection() {
    if (this.connection) {
      try {
        console.log('🛑 Stopping SignalR connection...');
        await this.connection.stop();
        console.log('✅ SignalR connection stopped');
      } catch (error) {
        console.error('💥 Error stopping SignalR:', error);
      }
    }
  }

  async joinChatRoom(chatRoomId) {
    if (!this.connection || this.connection.state !== signalR.HubConnectionState.Connected) {
      console.warn('⚠️ SignalR not connected, attempting to connect...');
      await this.startConnection();
    }

    try {
      console.log(`🚪 Joining chat room ${chatRoomId}...`);
      await this.connection.invoke('JoinChatRoom', chatRoomId);
      console.log(`✅ Joined chat room ${chatRoomId}`);
    } catch (error) {
      console.error(`💥 Error joining chat room ${chatRoomId}:`, error);
      throw error;
    }
  }

  async leaveChatRoom(chatRoomId) {
    if (!this.connection || this.connection.state !== signalR.HubConnectionState.Connected) {
      return;
    }

    try {
      console.log(`🚪 Leaving chat room ${chatRoomId}...`);
      await this.connection.invoke('LeaveChatRoom', chatRoomId);
      console.log(`✅ Left chat room ${chatRoomId}`);
    } catch (error) {
      console.error(`💥 Error leaving chat room ${chatRoomId}:`, error);
    }
  }

  async sendMessage(chatRoomId, content) {
    if (!this.connection || this.connection.state !== signalR.HubConnectionState.Connected) {
      throw new Error('SignalR not connected');
    }

    try {
      console.log(`📤 Sending message via SignalR to room ${chatRoomId}...`);
      await this.connection.invoke('SendMessage', chatRoomId, content);
      console.log('✅ Message sent via SignalR');
    } catch (error) {
      console.error('💥 Error sending message via SignalR:', error);
      throw error;
    }
  }

  // Subscribe to new messages
  onMessage(callback) {
    this.messageCallbacks.push(callback);
    
    // Return unsubscribe function
    return () => {
      this.messageCallbacks = this.messageCallbacks.filter(cb => cb !== callback);
    };
  }

  // Subscribe to connection state changes
  onConnectionStateChange(callback) {
    this.connectionStateCallbacks.push(callback);
    
    // Return unsubscribe function
    return () => {
      this.connectionStateCallbacks = this.connectionStateCallbacks.filter(cb => cb !== callback);
    };
  }

  notifyMessageCallbacks(message) {
    this.messageCallbacks.forEach(callback => {
      try {
        callback(message);
      } catch (error) {
        console.error('Error in message callback:', error);
      }
    });
  }

  notifyConnectionState(state) {
    this.connectionStateCallbacks.forEach(callback => {
      try {
        callback(state);
      } catch (error) {
        console.error('Error in connection state callback:', error);
      }
    });
  }

  getConnectionState() {
    if (!this.connection) return 'disconnected';
    
    switch (this.connection.state) {
      case signalR.HubConnectionState.Connected:
        return 'connected';
      case signalR.HubConnectionState.Connecting:
      case signalR.HubConnectionState.Reconnecting:
        return 'connecting';
      case signalR.HubConnectionState.Disconnected:
      case signalR.HubConnectionState.Disconnecting:
      default:
        return 'disconnected';
    }
  }
}

// Export singleton instance
const signalRService = new SignalRService();
export default signalRService;
