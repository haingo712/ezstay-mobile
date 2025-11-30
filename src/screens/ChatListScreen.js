import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import chatService from '../services/chatService';

export default function ChatListScreen({ navigation }) {
  const { user } = useAuth();
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      loadChats();
    }, [])
  );

  const loadChats = async () => {
    try {
      setLoading(true);
      console.log('💬 Loading chat list...');
      console.log('👤 Current user:', user);
      
      const conversations = await chatService.getConversations();
      console.log(`✅ Loaded ${conversations.length} conversations`);
      console.log('Raw conversations data:', JSON.stringify(conversations, null, 2));
      
      // Transform data to ensure consistent format
      const transformedChats = conversations.map((conv) => {
        console.log('Processing conversation:', conv);
        
        // Determine who the other person is based on current user's role
        // If current user is the Tenant (User), show Owner's name
        // If current user is the Owner, show Tenant's (User) name
        let otherUserName = 'Unknown User';
        let otherUserAvatar = null;
        let otherUserId = null;
        
        const currentUserId = user?.userId || user?.id;
        const isCurrentUserTenant = currentUserId === conv.tenantId || currentUserId === conv.TenantId;
        const isCurrentUserOwner = currentUserId === conv.ownerId || currentUserId === conv.OwnerId;
        
        console.log(`Current user ID: ${currentUserId}, Is Tenant: ${isCurrentUserTenant}, Is Owner: ${isCurrentUserOwner}`);
        
        if (isCurrentUserTenant) {
          // Current user is tenant, show owner's info
          if (conv.owner?.fullName) {
            otherUserName = conv.owner.fullName;
            otherUserId = conv.ownerId;
          } else if (conv.Owner?.fullName) {
            otherUserName = conv.Owner.fullName;
            otherUserId = conv.OwnerId;
          }
        } else if (isCurrentUserOwner) {
          // Current user is owner, show tenant's info
          if (conv.user?.fullName) {
            otherUserName = conv.user.fullName;
            otherUserId = conv.tenantId;
          } else if (conv.User?.fullName) {
            otherUserName = conv.User.fullName;
            otherUserId = conv.TenantId;
          }
        } else {
          // Fallback: try to determine from data
          if (conv.owner?.fullName) {
            otherUserName = conv.owner.fullName;
            otherUserId = conv.ownerId;
          } else if (conv.Owner?.fullName) {
            otherUserName = conv.Owner.fullName;
            otherUserId = conv.OwnerId;
          } else if (conv.user?.fullName) {
            otherUserName = conv.user.fullName;
            otherUserId = conv.tenantId;
          } else if (conv.User?.fullName) {
            otherUserName = conv.User.fullName;
            otherUserId = conv.TenantId;
          }
        }
        
        console.log(`Other user: ${otherUserName} (ID: ${otherUserId})`);
        
        // Get last message
        let lastMessageText = 'Start a conversation';
        let lastMessageTime = conv.createdAt;
        
        if (conv.lastMessage?.content) {
          lastMessageText = conv.lastMessage.content;
          lastMessageTime = conv.lastMessage.sentAt || conv.lastMessage.SentAt;
        } else if (conv.LastMessage?.content) {
          lastMessageText = conv.LastMessage.content;
          lastMessageTime = conv.LastMessage.sentAt || conv.LastMessage.SentAt;
        } else if (conv.LastMessage?.Content) {
          lastMessageText = conv.LastMessage.Content;
          lastMessageTime = conv.LastMessage.SentAt || conv.LastMessage.sentAt;
        } else if (conv.rentalPost?.title) {
          lastMessageText = `About: ${conv.rentalPost.title}`;
        } else if (conv.RentalPost?.title) {
          lastMessageText = `About: ${conv.RentalPost.title}`;
        }
        
        return {
          id: conv.id,
          name: otherUserName,
          lastMessage: lastMessageText,
          time: formatTime(lastMessageTime || conv.lastMessageAt || conv.LastMessageAt || conv.createdAt),
          unread: conv.unreadCount || 0,
          avatar: otherUserAvatar,
          postTitle: conv.rentalPost?.title || conv.RentalPost?.title,
          otherUserId: otherUserId,
        };
      });
      
      console.log('Transformed chats:', transformedChats);
      setChats(transformedChats);
    } catch (error) {
      console.error('💥 Error loading chats:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric'
    });
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadChats();
    setRefreshing(false);
  };

  const renderChatItem = ({ item }) => {
    const displayName = item.name || 'Unknown User';
    const displayMessage = item.lastMessage || 'No messages yet';
    const avatarLetter = displayName.charAt(0).toUpperCase() || 'U';
    
    return (
      <TouchableOpacity
        style={styles.chatItem}
        onPress={() => navigation.navigate('ChatDetail', { 
          chatId: item.id,
          recipientName: displayName,
          recipientAvatar: item.avatar 
        })}
      >
        <View style={styles.avatar}>
          {item.avatar ? (
            <Image source={{ uri: item.avatar }} style={styles.avatarImage} />
          ) : (
            <Text style={styles.avatarText}>{avatarLetter}</Text>
          )}
        </View>
        <View style={styles.chatContent}>
          <View style={styles.chatHeader}>
            <Text style={styles.chatName} numberOfLines={1}>
              {displayName}
            </Text>
            {item.time && <Text style={styles.chatTime}>{item.time}</Text>}
          </View>
          <Text style={styles.chatMessage} numberOfLines={2}>
            {displayMessage}
          </Text>
        </View>
        {item.unread > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{item.unread}</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Loading chats...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {chats.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="chatbubbles-outline" size={80} color="#d1d5db" />
          <Text style={styles.emptyTitle}>No Messages Yet</Text>
          <Text style={styles.emptyText}>
            Start chatting with property owners when you inquire about their listings
          </Text>
        </View>
      ) : (
        <FlatList
          data={chats}
          renderItem={renderChatItem}
          keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6b7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingTop: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginTop: 20,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  listContent: {
    paddingVertical: 4,
  },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 1,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
  },
  chatContent: {
    flex: 1,
    justifyContent: 'center',
    paddingRight: 8,
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  chatName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginRight: 8,
  },
  chatTime: {
    fontSize: 12,
    color: '#9ca3af',
    flexShrink: 0,
  },
  chatMessage: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
  },
  badge: {
    backgroundColor: '#ef4444',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    marginLeft: 8,
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
});
