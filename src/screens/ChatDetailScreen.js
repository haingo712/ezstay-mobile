import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  Alert,
  AppState,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import chatService from '../services/chatService';

// Polling interval for realtime-like experience (3 seconds)
const POLLING_INTERVAL = 3000;

export default function ChatDetailScreen({ route, navigation }) {
  const { chatId, recipientName, recipientAvatar } = route.params;
  const { user } = useAuth();
  const flatListRef = useRef(null);
  const pollingRef = useRef(null);
  const appStateRef = useRef(AppState.currentState);

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [isPolling, setIsPolling] = useState(false);

  useEffect(() => {
    const displayName = recipientName || 'User';
    
    // Set navigation header with recipient info
    navigation.setOptions({
      headerTitle: () => (
        <View style={styles.headerTitleContainer}>
          <View style={styles.headerAvatar}>
            {recipientAvatar ? (
              <Image source={{ uri: recipientAvatar }} style={styles.headerAvatarImage} />
            ) : (
              <Text style={styles.headerAvatarText}>
                {displayName.charAt(0).toUpperCase()}
              </Text>
            )}
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.headerName} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={styles.headerStatus}>Active now</Text>
          </View>
        </View>
      ),
    });

    // Initial load
    loadMessages();
    
    // Start polling for realtime messages
    startPolling();

    // Handle app state changes (pause polling when app is in background)
    const appStateSubscription = AppState.addEventListener('change', handleAppStateChange);

    // Cleanup on unmount
    return () => {
      stopPolling();
      appStateSubscription?.remove();
    };
  }, [chatId, recipientName, recipientAvatar]);

  // Handle app state changes
  const handleAppStateChange = (nextAppState) => {
    if (appStateRef.current.match(/inactive|background/) && nextAppState === 'active') {
      // App came to foreground - resume polling and refresh messages
      console.log('📱 App came to foreground - refreshing messages');
      loadMessages();
      startPolling();
    } else if (nextAppState.match(/inactive|background/)) {
      // App went to background - pause polling
      console.log('📱 App went to background - pausing polling');
      stopPolling();
    }
    appStateRef.current = nextAppState;
  };

  // Start polling for new messages
  const startPolling = useCallback(() => {
    if (pollingRef.current) return; // Already polling
    
    console.log('🔄 Starting message polling...');
    pollingRef.current = setInterval(async () => {
      if (!isPolling) {
        setIsPolling(true);
        await pollMessages();
        setIsPolling(false);
      }
    }, POLLING_INTERVAL);
  }, [chatId, isPolling]);

  // Stop polling
  const stopPolling = useCallback(() => {
    if (pollingRef.current) {
      console.log('⏹️ Stopping message polling');
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  }, []);

  // Poll for new messages (silent, no loading indicator)
  const pollMessages = async () => {
    try {
      const messagesData = await chatService.getMessages(chatId);
      
      // Transform messages
      const transformedMessages = messagesData.map(msg => ({
        id: msg.id || msg.messageId,
        senderId: msg.senderId || msg.userId,
        senderName: msg.senderName || msg.userName || 'User',
        content: msg.content || msg.message || msg.text || '',
        timestamp: msg.timestamp || msg.createdAt || msg.sentAt || new Date().toISOString(),
        isRead: msg.isRead || false,
      }));
      
      // Only update if there are new messages
      if (transformedMessages.length !== messages.length) {
        console.log(`📨 New messages detected: ${transformedMessages.length} (was ${messages.length})`);
        setMessages(transformedMessages);
        
        // Scroll to bottom for new messages
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }
    } catch (error) {
      // Silent fail for polling - don't interrupt user
      console.log('⚠️ Polling error (silent):', error.message);
    }
  };

  const loadMessages = async () => {
    try {
      setLoading(true);
      console.log(`💬 Loading messages for chat ${chatId}...`);
      
      const messagesData = await chatService.getMessages(chatId);
      console.log(`✅ Loaded ${messagesData.length} messages`);
      console.log('Messages data:', JSON.stringify(messagesData, null, 2));
      
      // Transform messages to ensure consistent format
      const transformedMessages = messagesData.map(msg => ({
        id: msg.id || msg.messageId,
        senderId: msg.senderId || msg.userId,
        senderName: msg.senderName || msg.userName || 'User',
        content: msg.content || msg.message || msg.text || '',
        timestamp: msg.timestamp || msg.createdAt || msg.sentAt || new Date().toISOString(),
        isRead: msg.isRead || false,
      }));
      
      setMessages(transformedMessages);
      
      // Scroll to bottom
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: false });
      }, 100);
    } catch (error) {
      console.error('💥 Error loading messages:', error);
      Alert.alert('Error', 'Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!inputText.trim()) return;

    const messageContent = inputText.trim();
    setInputText(''); // Clear input immediately
    
    // Optimistic update - add message immediately to UI
    const optimisticMessage = {
      id: `temp-${Date.now()}`,
      senderId: user?.userId,
      senderName: user?.fullName || 'Me',
      content: messageContent,
      timestamp: new Date().toISOString(),
      isRead: false,
      isPending: true, // Mark as pending
    };
    
    setMessages(prev => [...prev, optimisticMessage]);
    
    // Scroll to bottom immediately
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 50);
    
    try {
      setSending(true);
      console.log('📤 Sending message via HTTP...');
      
      await chatService.sendMessage(chatId, messageContent);
      
      // Reload messages to get the confirmed message with real ID
      await loadMessages();
    } catch (error) {
      console.error('💥 Error sending message:', error);
      Alert.alert('Error', 'Failed to send message');
      
      // Remove optimistic message on error
      setMessages(prev => prev.filter(m => m.id !== optimisticMessage.id));
      setInputText(messageContent); // Restore input on error
    } finally {
      setSending(false);
    }
  };

  const formatTime = (timestamp) => {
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
    if (diffDays < 7) return `${diffDays} days ago`;
    
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderMessage = ({ item, index }) => {
    const isMyMessage = item.senderId === user?.userId;
    const showAvatar = index === 0 || messages[index - 1].senderId !== item.senderId;
    const showTime = index === messages.length - 1 || 
                     messages[index + 1].senderId !== item.senderId ||
                     (new Date(messages[index + 1].timestamp) - new Date(item.timestamp)) > 300000; // 5 min
    const isPending = item.isPending; // For optimistic updates

    return (
      <View
        style={[
          styles.messageRow,
          isMyMessage ? styles.myMessageRow : styles.theirMessageRow,
          isPending && styles.pendingMessageRow,
        ]}
      >
        {!isMyMessage && (
          showAvatar ? (
            <View style={styles.messageAvatar}>
              {recipientAvatar ? (
                <Image source={{ uri: recipientAvatar }} style={styles.messageAvatarImage} />
              ) : (
                <Text style={styles.messageAvatarText}>
                  {recipientName?.charAt(0).toUpperCase() || 'U'}
                </Text>
              )}
            </View>
          ) : (
            <View style={styles.messageAvatarPlaceholder} />
          )
        )}

        <View style={styles.messageBubbleContainer}>
          <View
            style={[
              styles.messageBubble,
              isMyMessage ? styles.myMessageBubble : styles.theirMessageBubble,
              isPending && styles.pendingMessageBubble,
            ]}
          >
            <Text
              style={[
                styles.messageText,
                isMyMessage ? styles.myMessageText : styles.theirMessageText,
              ]}
            >
              {item.content || '(No content)'}
            </Text>
          </View>
          <View style={[styles.messageMetaContainer, isMyMessage ? styles.myMessageMeta : styles.theirMessageMeta]}>
            {showTime && (
              <Text
                style={[
                  styles.messageTime,
                  isMyMessage ? styles.myMessageTime : styles.theirMessageTime,
                ]}
              >
                {formatTime(item.timestamp)}
              </Text>
            )}
            {isPending && (
              <Text style={styles.pendingIndicator}>Sending...</Text>
            )}
          </View>
        </View>

        {isMyMessage && (
          showAvatar ? (
            <View style={[styles.messageAvatar, styles.myAvatar]}>
              <Text style={styles.messageAvatarText}>
                {user?.fullName?.charAt(0).toUpperCase() || 'M'}
              </Text>
            </View>
          ) : (
            <View style={styles.messageAvatarPlaceholder} />
          )
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.messagesList}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          onLayout={() => flatListRef.current?.scrollToEnd({ animated: false })}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="chatbubbles-outline" size={64} color="#d1d5db" />
              <Text style={styles.emptyText}>No messages yet</Text>
              <Text style={styles.emptySubtext}>Start the conversation!</Text>
            </View>
          }
        />

      {/* Input Area */}
      <View style={styles.inputContainer}>
        <View style={styles.inputWrapper}>
          <TouchableOpacity style={styles.attachButton}>
            <Ionicons name="happy-outline" size={24} color="#6b7280" />
          </TouchableOpacity>

          <TextInput
            style={styles.input}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Nhập tin nhắn..."
            placeholderTextColor="#9ca3af"
            multiline
            maxLength={500}
          />
          
          <TouchableOpacity style={styles.attachButton}>
            <Ionicons name="attach-outline" size={24} color="#6b7280" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.sendButton, (!inputText.trim() || sending) && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={sending || !inputText.trim()}
          activeOpacity={0.7}
        >
          {sending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons
              name="send"
              size={22}
              color="#fff"
            />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
  },

  // Header
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  headerAvatarImage: {
    width: '100%',
    height: '100%',
  },
  headerAvatarText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  headerInfo: {
    flex: 1,
  },
  headerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  headerStatus: {
    fontSize: 12,
    color: '#10b981',
    marginTop: 2,
  },

  // Messages List
  messagesList: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    paddingBottom: 20, // Extra padding at bottom to prevent tab bar overlap
    flexGrow: 1,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 4,
    alignItems: 'flex-end',
  },
  myMessageRow: {
    justifyContent: 'flex-end',
  },
  theirMessageRow: {
    justifyContent: 'flex-start',
  },
  messageAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#6b7280',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 4,
    overflow: 'hidden',
  },
  messageAvatarImage: {
    width: '100%',
    height: '100%',
  },
  myAvatar: {
    backgroundColor: '#3b82f6',
  },
  messageAvatarText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  messageAvatarPlaceholder: {
    width: 32,
    marginHorizontal: 4,
  },
  messageBubbleContainer: {
    maxWidth: '75%',
  },
  messageBubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  myMessageBubble: {
    backgroundColor: '#3b82f6',
    borderBottomRightRadius: 4,
  },
  theirMessageBubble: {
    backgroundColor: '#fff',
    borderBottomLeftRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  // Pending message styles (optimistic update)
  pendingMessageRow: {
    opacity: 0.7,
  },
  pendingMessageBubble: {
    backgroundColor: '#93c5fd', // Lighter blue for pending
  },
  messageMetaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  myMessageMeta: {
    justifyContent: 'flex-end',
  },
  theirMessageMeta: {
    justifyContent: 'flex-start',
  },
  pendingIndicator: {
    fontSize: 10,
    color: '#9ca3af',
    fontStyle: 'italic',
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20,
  },
  myMessageText: {
    color: '#fff',
  },
  theirMessageText: {
    color: '#111827',
  },
  messageTime: {
    fontSize: 11,
    marginTop: 4,
    marginHorizontal: 4,
  },
  myMessageTime: {
    color: '#6b7280',
    textAlign: 'right',
  },
  theirMessageTime: {
    color: '#9ca3af',
    textAlign: 'left',
  },

  // Empty State
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 80,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6b7280',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 8,
  },

  // Input Area
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    gap: 10,
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 24,
    paddingHorizontal: 4,
    paddingVertical: 4,
    minHeight: 44,
  },
  attachButton: {
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    backgroundColor: 'transparent',
    paddingHorizontal: 8,
    paddingVertical: 8,
    fontSize: 15,
    color: '#111827',
    maxHeight: 100,
    minHeight: 20,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  sendButtonDisabled: {
    backgroundColor: '#d1d5db',
    shadowOpacity: 0,
    elevation: 0,
  },
});
