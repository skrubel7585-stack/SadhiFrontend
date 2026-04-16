import { View, Text, StyleSheet, TextInput, FlatList, TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator, Alert, Keyboard } from 'react-native';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocalSearchParams, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import io from 'socket.io-client';

const API_URL = 'https://sadhibalabackend.onrender.com';
let socket;

export default function ChatDetailScreen() {
  const { id, name } = useLocalSearchParams();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [userId, setUserId] = useState(null);
  const [userName, setUserName] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const [isOnline, setIsOnline] = useState(false);
  const [lastActive, setLastActive] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const flatListRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  
  // Track processed message IDs to prevent duplicates
  const processedMessages = useRef(new Set());
  // Track pending messages
  const pendingMessages = useRef(new Map());

  useEffect(() => {
    init();
    
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (socket) {
        socket.off('new-message');
        socket.off('user-typing');
        socket.off('message-sent');
        socket.off('message-error');
        socket.off('user-status-change');
        socket.off('messages-read');
        socket.disconnect();
      }
    };
  }, []);

  const init = async () => {
    try {
      const userData = await AsyncStorage.getItem('userData');
      if (!userData) {
        Alert.alert('Error', 'User not found. Please login again.');
        router.replace('/login');
        return;
      }
      
      const user = JSON.parse(userData);
      setUserId(user._id);
      setUserName(user.name);

      await initSocket(user._id);
      await fetchMessages();
      await markMessagesAsRead();
      
    } catch (error) {
      console.error('Init error:', error);
      Alert.alert('Error', 'Failed to initialize chat');
    } finally {
      setLoading(false);
    }
  };

  const initSocket = (userId) => {
    if (socket && socket.connected) {
      socket.disconnect();
    }
    
    socket = io(API_URL, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      timeout: 10000
    });
    
    socket.on('connect', () => {
      console.log('Socket connected');
      setSocketConnected(true);
      socket.emit('user-connected', userId);
    });

    socket.on('disconnect', () => {
      console.log('Socket disconnected');
      setSocketConnected(false);
    });

    socket.on('connect_error', (error) => {
      console.log('Socket connection error:', error);
      setSocketConnected(false);
    });

    // Handle new incoming messages
    socket.on('new-message', (message) => {
      console.log('New message received:', message);
      
      if (message.sender?._id === id || message.receiver?._id === id) {
        if (!processedMessages.current.has(message._id)) {
          processedMessages.current.add(message._id);
          
          setMessages(prev => {
            const exists = prev.some(m => m._id === message._id);
            if (exists) return prev;
            return [...prev, message];
          });
          
          setTimeout(scrollToBottom, 100);
          
          if (message.sender?._id === id) {
            markMessagesAsRead();
          }
        }
      }
    });

    // Handle message sent confirmation
    socket.on('message-sent', (data) => {
      console.log('Message sent confirmation:', data);
      
      if (data.tempId) {
        pendingMessages.current.delete(data.tempId);
      }
      
      setMessages(prev => 
        prev.map(msg => {
          if (msg._id === data.tempId) {
            return { 
              ...data, 
              _id: data._id, 
              isTemp: false, 
              isSending: false 
            };
          }
          return msg;
        })
      );
      
      processedMessages.current.add(data._id);
      setSending(false);
    });

    // Handle message error
    socket.on('message-error', (data) => {
      console.log('Message error:', data);
      
      if (data.tempId) {
        pendingMessages.current.delete(data.tempId);
        setMessages(prev => prev.filter(msg => msg._id !== data.tempId));
        Alert.alert('Error', data.error || 'Failed to send message');
      }
      setSending(false);
    });

    // Handle typing indicator
    socket.on('user-typing', (data) => {
      if (data.senderId === id) {
        setOtherUserTyping(data.isTyping);
        
        // Auto-hide typing indicator after 3 seconds
        if (data.isTyping) {
          if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
          typingTimeoutRef.current = setTimeout(() => {
            setOtherUserTyping(false);
          }, 3000);
        }
      }
    });

    // Handle user status change
    socket.on('user-status-change', (data) => {
      if (data.userId === id) {
        setIsOnline(data.status === 'online');
        if (data.lastActive) {
          setLastActive(data.lastActive);
        }
      }
    });

    // Handle messages marked as read
    socket.on('messages-read', (data) => {
      if (data.senderId === id || data.receiverId === id) {
        setMessages(prev => 
          prev.map(msg => 
            msg.sender?._id === id && msg.receiver?._id === userId
              ? { ...msg, isRead: true, readAt: new Date() }
              : msg
          )
        );
      }
    });
  };

  const fetchMessages = async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      if (!token) return;
      
      const response = await axios.get(`${API_URL}/api/chat/messages/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        const fetchedMessages = response.data.messages || [];
        fetchedMessages.forEach(msg => processedMessages.current.add(msg._id));
        setMessages(fetchedMessages);
        setTimeout(scrollToBottom, 200);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const markMessagesAsRead = async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      if (!token) return;
      
      await axios.put(`${API_URL}/api/chat/mark-read/${id}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setMessages(prev => 
        prev.map(msg => 
          msg.sender?._id === id && !msg.isRead
            ? { ...msg, isRead: true, readAt: new Date() }
            : msg
        )
      );
      
      if (socket && socketConnected) {
        socket.emit('mark-read', {
          senderId: id,
          receiverId: userId
        });
      }
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  };

  const sendMessage = () => {
    if (!newMessage.trim() || sending) return;

    const messageText = newMessage.trim();
    const tempId = `temp_${Date.now()}_${Math.random()}`;
    
    const messageKey = `${userId}_${id}_${messageText}`;
    if (pendingMessages.current.has(messageKey)) {
      console.log('Duplicate message prevented');
      return;
    }
    
    pendingMessages.current.set(messageKey, tempId);
    setSending(true);
    setNewMessage('');

    // Add temp message to UI
    const tempMessage = {
      _id: tempId,
      message: messageText,
      sender: { _id: userId, name: userName },
      receiver: { _id: id, name: name },
      createdAt: new Date(),
      isTemp: true,
      isSending: true,
    };
    
    setMessages(prev => [...prev, tempMessage]);
    setTimeout(scrollToBottom, 100);

    // Send via socket only
    if (socket && socketConnected) {
      socket.emit('send-message', {
        senderId: userId,
        receiverId: id,
        message: messageText,
        tempId: tempId,
      });
      
      // Timeout to remove pending message
      setTimeout(() => {
        if (pendingMessages.current.has(messageKey)) {
          pendingMessages.current.delete(messageKey);
          setMessages(prev => prev.filter(msg => msg._id !== tempId));
          if (sending) {
            setSending(false);
            Alert.alert('Error', 'Message sending timeout');
          }
        }
      }, 10000);
    } else {
      setMessages(prev => prev.filter(msg => msg._id !== tempId));
      setSending(false);
      Alert.alert('Error', 'Not connected to chat server');
    }
  };

  const handleTyping = (text) => {
    setNewMessage(text);
    
    if (!isTyping && text.length > 0) {
      setIsTyping(true);
      if (socket && socketConnected) {
        socket.emit('typing', { 
          senderId: userId, 
          receiverId: id, 
          isTyping: true,
          userName: userName
        });
      }
    } else if (isTyping && text.length === 0) {
      setIsTyping(false);
      if (socket && socketConnected) {
        socket.emit('typing', { 
          senderId: userId, 
          receiverId: id, 
          isTyping: false 
        });
      }
    }
  };

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, []);

  const formatTime = (date) => {
    if (!date) return '';
    const d = new Date(date);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    
    if (isToday) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  const formatLastActive = (lastActive) => {
    if (!lastActive) return 'Offline';
    const date = new Date(lastActive);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 1) return 'Active now';
    if (minutes < 60) return `Active ${minutes}m ago`;
    if (minutes < 1440) return `Active ${Math.floor(minutes / 60)}h ago`;
    return `Active ${Math.floor(minutes / 1440)}d ago`;
  };

  const renderMessage = ({ item }) => {
    const isSent = item.sender?._id === userId || item.sender === userId;
    const isSending = item.isSending;
    const isRead = item.isRead;
    
    return (
      <View style={[styles.messageContainer, isSent ? styles.sentContainer : styles.receivedContainer]}>
        {!isSent && (
          <View style={styles.senderAvatar}>
            <Text style={styles.avatarEmoji}>👤</Text>
          </View>
        )}
        <View style={[styles.messageBubble, isSent ? styles.sentBubble : styles.receivedBubble]}>
          {!isSent && (
            <Text style={styles.senderName}>{item.sender?.name || 'User'}</Text>
          )}
          <Text style={[styles.messageText, isSent ? styles.sentText : styles.receivedText]}>
            {item.message}
          </Text>
          <View style={styles.messageFooter}>
            <Text style={[styles.messageTime, isSent && styles.sentTime]}>
              {formatTime(item.createdAt)}
            </Text>
            {isSent && !item.isTemp && (
              <Ionicons 
                name={isRead ? 'checkmark-done-circle' : 'checkmark-circle'} 
                size={14} 
                color={isRead ? '#4CAF50' : 'rgba(255,255,255,0.7)'} 
                style={{ marginLeft: 4 }}
              />
            )}
            {isSending && (
              <ActivityIndicator size="small" color="#fff" style={{ marginLeft: 4 }} />
            )}
          </View>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <LinearGradient colors={['#fff', '#f8f9fa']} style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF6B6B" />
        <Text style={styles.loadingText}>Loading messages...</Text>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#fff', '#f8f9fa']} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        
        <View style={styles.headerInfo}>
          <View style={styles.profileContainer}>
            <View style={styles.headerAvatar}>
              <Text style={styles.headerAvatarEmoji}>👤</Text>
            </View>
            <View>
              <Text style={styles.headerName}>{name || 'User'}</Text>
              <View style={styles.statusContainer}>
                <View style={[styles.statusDot, isOnline && styles.statusOnline]} />
                <Text style={styles.statusText}>
                  {isOnline ? 'Online' : formatLastActive(lastActive)}
                </Text>
              </View>
            </View>
          </View>
          {otherUserTyping && (
            <View style={styles.typingContainer}>
              <Text style={styles.typingIndicator}>typing...</Text>
            </View>
          )}
        </View>
        
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.callButton}>
            <Ionicons name="call-outline" size={22} color="#FF6B6B" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.videoButton}>
            <Ionicons name="videocam-outline" size={22} color="#FF6B6B" />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item._id?.toString() || Math.random().toString()}
        renderItem={renderMessage}
        contentContainerStyle={styles.messagesList}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={scrollToBottom}
        initialNumToRender={20}
        maxToRenderPerBatch={10}
        windowSize={10}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <View style={styles.inputContainer}>
          <TouchableOpacity style={styles.attachButton}>
            <Ionicons name="add-circle-outline" size={28} color="#FF6B6B" />
          </TouchableOpacity>
          
          <TextInput
            ref={inputRef}
            style={styles.input}
            placeholder="Type a message..."
            placeholderTextColor="#999"
            value={newMessage}
            onChangeText={handleTyping}
            multiline
            maxLength={500}
            returnKeyType="send"
            onSubmitEditing={sendMessage}
          />
          
          <TouchableOpacity 
            style={[styles.sendButton, (!newMessage.trim() || sending) && styles.sendButtonDisabled]}
            onPress={sendMessage}
            disabled={!newMessage.trim() || sending}
            activeOpacity={0.7}
          >
            <LinearGradient
              colors={['#FF6B6B', '#FF8E8E']}
              style={styles.sendGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              {sending ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons name="send" size={20} color="#fff" />
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, color: '#666', fontSize: 14 },
  
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingTop: Platform.OS === 'ios' ? 55 : 45,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    zIndex: 10,
  },
  backButton: { padding: 5 },
  headerInfo: { flex: 1, alignItems: 'center' },
  profileContainer: { flexDirection: 'row', alignItems: 'center' },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FF6B6B20',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  headerAvatarEmoji: { fontSize: 20 },
  headerName: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  statusContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#ccc', marginRight: 4 },
  statusOnline: { backgroundColor: '#4CAF50' },
  statusText: { fontSize: 10, color: '#999' },
  typingContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  typingIndicator: { fontSize: 11, color: '#FF6B6B', fontStyle: 'italic' },
  headerActions: { flexDirection: 'row', gap: 12 },
  callButton: { padding: 8, backgroundColor: '#FF6B6B10', borderRadius: 25 },
  videoButton: { padding: 8, backgroundColor: '#FF6B6B10', borderRadius: 25 },
  
  messagesList: { padding: 15, paddingBottom: 10 },
  messageContainer: { marginBottom: 15, flexDirection: 'row', alignItems: 'flex-end' },
  sentContainer: { justifyContent: 'flex-end' },
  receivedContainer: { justifyContent: 'flex-start' },
  
  senderAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FF6B6B20',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  avatarEmoji: { fontSize: 16 },
  senderName: { fontSize: 11, color: '#999', marginBottom: 2 },
  
  messageBubble: { maxWidth: '75%', padding: 10, borderRadius: 18 },
  sentBubble: { backgroundColor: '#FF6B6B', borderBottomRightRadius: 4 },
  receivedBubble: { backgroundColor: '#fff', borderBottomLeftRadius: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  
  messageText: { fontSize: 15, lineHeight: 20 },
  sentText: { color: '#fff' },
  receivedText: { color: '#333' },
  
  messageFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 4 },
  messageTime: { fontSize: 10, color: 'rgba(255,255,255,0.7)' },
  sentTime: { color: 'rgba(255,255,255,0.7)' },
  
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  attachButton: { marginRight: 8, padding: 6 },
  input: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    borderRadius: 25,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    maxHeight: 100,
    fontSize: 15,
  },
  sendButton: { 
    marginLeft: 8, 
    borderRadius: 25, 
    overflow: 'hidden',
    shadowColor: '#FF6B6B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  sendButtonDisabled: { opacity: 0.5, shadowOpacity: 0 },
  sendGradient: { width: 42, height: 42, justifyContent: 'center', alignItems: 'center' },
});