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
import { useLanguage } from '../contexts/LanguageContext';
import chatService from '../services/chatService';

export default function ChatListScreen({ navigation }) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      loadChats();
      
      // No auto-refresh - only on focus
      return () => {
        // Cleanup
      };
    }, [])
  );

  const loadChats = async () => {
    try {
      setLoading(true);
      console.log('💬 Loading chat list...');
      console.log('👤 Current user:', user);
      
      // Determine user role: Owner (roleId=2) or User (roleId=1)
      const userRole = user?.roleId === 2 || user?.role === 2 || user?.role === 'Owner' ? 'Owner' : 'User';
      console.log('👤 User role:', userRole);
      
      const conversations = await chatService.getConversations(userRole);
      console.log(`✅ Loaded ${conversations.length} conversations`);
      console.log('Raw conversations data:', JSON.stringify(conversations, null, 2));
      
      // Transform data to ensure consistent format
      const transformedChats = conversations.map((conv) => {
        console.log('Processing conversation:', JSON.stringify(conv, null, 2));
        
        // Backend returns: { id, ownerId, userId, user: {fullName, email, phone}, owner: {fullName, email, phone} }
        let otherUserName = t('chat.unknownUser');
        let otherUserId = null;
        
        const currentUserId = user?.userId || user?.id;
        const isOwner = userRole === 'Owner';
        
        console.log(`Current user ID: ${currentUserId}, isOwner: ${isOwner}`);
        console.log(`Conv user:`, conv.user);
        console.log(`Conv owner:`, conv.owner);
        
        if (isOwner) {
          // Current user is owner, show tenant's (user) info
          otherUserName = conv.user?.fullName || conv.user?.FullName || t('chat.tenant');
          otherUserId = conv.userId || conv.UserId;
        } else {
          // Current user is tenant (user), show owner's info
          otherUserName = conv.owner?.fullName || conv.owner?.FullName || t('chat.owner');
          otherUserId = conv.ownerId || conv.OwnerId;
        }
        
        console.log(`Other user: ${otherUserName} (ID: ${otherUserId})`);
        
        // Get last message - ChatRoomResponse doesn't have lastMessage by default
        let lastMessageText = t('chat.startConversation');
        let lastMessageTime = conv.createdAt || conv.CreatedAt;
        
        if (conv.lastMessage?.content) {
          lastMessageText = conv.lastMessage.content;
          lastMessageTime = conv.lastMessage.sentAt;
        } else if (conv.lastMessage?.Content) {
          lastMessageText = conv.lastMessage.Content;
          lastMessageTime = conv.lastMessage.SentAt;
        }
        
        // Get avatar if available
        let avatarUrl = null;
        if (isOwner && conv.user) {
          avatarUrl = conv.user.avatar || conv.user.Avatar;
        } else if (!isOwner && conv.owner) {
          avatarUrl = conv.owner.avatar || conv.owner.Avatar;
        }
        
        return {
          id: conv.id || conv.Id,
          name: otherUserName,
          lastMessage: lastMessageText,
          time: formatTime(lastMessageTime),
          unread: conv.unreadCount || conv.UnreadCount || 0,
          avatar: avatarUrl,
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

    if (diffMins < 1) return t('chat.justNow');
    if (diffMins < 60) return `${diffMins}${t('chat.minutesAgo')}`;
    if (diffHours < 24) return `${diffHours}${t('chat.hoursAgo')}`;
    if (diffDays === 1) return t('chat.yesterday');
    if (diffDays < 7) return `${diffDays}${t('chat.daysAgo')}`;
    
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
    const displayName = item.name || t('chat.unknownUser');
    const displayMessage = item.lastMessage || t('chat.noMessages');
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
        <Text style={styles.loadingText}>{t('chat.loadingChats')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {chats.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="chatbubbles-outline" size={80} color="#d1d5db" />
          <Text style={styles.emptyTitle}>{t('chat.noMessagesYet')}</Text>
          <Text style={styles.emptyText}>
            {t('chat.startChatting')}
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
