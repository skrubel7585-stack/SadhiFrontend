import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Alert, ActivityIndicator, RefreshControl, Dimensions } from 'react-native';
import { useState, useEffect, useCallback } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

export default function MatchesScreen() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState('matches');

  const API_URL = 'https://sadhibalabackend.onrender.com/api';

  useFocusEffect(
    useCallback(() => {
      fetchMatches();
    }, [])
  );

  const fetchMatches = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('userToken');
      
      if (!token) {
        Alert.alert('Error', 'Please login again');
        return;
      }
      
      const response = await axios.get(`${API_URL}/auth/matches`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setMatches(response.data.matches || []);
      }
    } catch (error) {
      console.error('Error fetching matches:', error);
      Alert.alert('Error', 'Failed to load matches');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchMatches();
    setRefreshing(false);
  }, []);

  const handleViewProfile = (profileId) => {
    router.push({
      pathname: '/(tabs)/profile/[id]',
      params: { id: profileId }
    });
  };

  const handleChat = (profileId, profileName) => {
    router.push({
      pathname: '/(tabs)/chat/[id]',
      params: { id: profileId, name: profileName }
    });
  };

  const getInitials = (name) => {
    return name?.charAt(0).toUpperCase() || '?';
  };

  const formatDate = (date) => {
    if (!date) return '';
    const now = new Date();
    const matchDate = new Date(date);
    const diff = now - matchDate;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return matchDate.toLocaleDateString();
  };

  const renderItem = ({ item, index }) => (
    <TouchableOpacity 
      style={[styles.matchCard, { animationDelay: `${index * 100}ms` }]}
      onPress={() => handleViewProfile(item._id)}
      activeOpacity={0.9}
    >
      <LinearGradient
        colors={['#fff', '#fff']}
        style={styles.cardGradient}
      >
        <View style={styles.cardHeader}>
          <View style={styles.avatarContainer}>
            <LinearGradient
              colors={['#FF6B6B', '#FF8E8E']}
              style={styles.avatarBorder}
            >
              <View style={styles.avatar}>
                {item.profilePicture ? (
                  <Image source={{ uri: item.profilePicture }} style={styles.avatarImage} />
                ) : (
                  <Text style={styles.avatarInitial}>{getInitials(item.name)}</Text>
                )}
              </View>
            </LinearGradient>
            {item.isPremium && (
              <View style={styles.premiumBadge}>
                <Ionicons name="diamond" size={12} color="#FFD700" />
              </View>
            )}
            <View style={[styles.onlineDot, item.isOnline && styles.onlineActive]} />
          </View>
          
          <View style={styles.matchInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.matchName}>{item.name}</Text>
              <Text style={styles.matchAge}>{item.age} yrs</Text>
            </View>
            <View style={styles.detailsRow}>
              <Ionicons name="location-outline" size={12} color="#999" />
              <Text style={styles.matchLocation}>{item.address?.city || 'Unknown'}</Text>
            </View>
            <View style={styles.detailsRow}>
              <Ionicons name="briefcase-outline" size={12} color="#999" />
              <Text style={styles.matchOccupation}>{item.occupation || 'Not specified'}</Text>
            </View>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <View style={styles.compatibilitySection}>
            <LinearGradient
              colors={['#4CAF5020', '#4CAF5010']}
              style={styles.compatibilityBadge}
            >
              <Text style={styles.compatibilityText}>{item.compatibility || 85}% Match</Text>
            </LinearGradient>
            <Text style={styles.matchDate}>Matched {formatDate(item.matchedAt)}</Text>
          </View>
          
          <View style={styles.actionButtons}>
            <TouchableOpacity 
              style={styles.chatButton}
              onPress={() => handleChat(item._id, item.name)}
            >
              <LinearGradient
                colors={['#FF6B6B20', '#FF8E8E20']}
                style={styles.chatGradient}
              >
                <Ionicons name="chatbubble-outline" size={20} color="#FF6B6B" />
              </LinearGradient>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.viewButton}
              onPress={() => handleViewProfile(item._id)}
            >
              <LinearGradient
                colors={['#FF6B6B', '#FF8E8E']}
                style={styles.viewGradient}
              >
                <Text style={styles.viewText}>View Profile</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient colors={['#FF6B6B', '#FF8E8E']} style={styles.loadingGradient}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Finding your matches...</Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#FF6B6B', '#FF8E8E']} style={styles.header}>
        <Text style={styles.headerTitle}>Your Matches</Text>
        <Text style={styles.headerSubtitle}>
          {matches.length} {matches.length === 1 ? 'person' : 'people'} found your vibe
        </Text>
      </LinearGradient>

      <FlatList
        data={matches}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#FF6B6B']}
            tintColor="#FF6B6B"
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <LinearGradient colors={['#FF6B6B20', '#FF8E8E20']} style={styles.emptyIcon}>
              <Text style={styles.emptyEmoji}>💕</Text>
            </LinearGradient>
            <Text style={styles.emptyTitle}>No Matches Yet</Text>
            <Text style={styles.emptySubtext}>
              Start exploring profiles and send interests to find your perfect match
            </Text>
            <TouchableOpacity 
              style={styles.exploreButton}
              onPress={() => router.push('/(tabs)/explore')}
            >
              <LinearGradient
                colors={['#FF6B6B', '#FF8E8E']}
                style={styles.exploreGradient}
              >
                <Text style={styles.exploreText}>Explore Now</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingGradient: {
    padding: 40,
    borderRadius: 30,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 15,
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  header: {
    paddingTop: 55,
    paddingBottom: 25,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 4,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 30,
  },
  matchCard: {
    marginBottom: 16,
    borderRadius: 20,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  cardGradient: {
    borderRadius: 20,
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 15,
  },
  avatarBorder: {
    width: 70,
    height: 70,
    borderRadius: 35,
    padding: 2,
  },
  avatar: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#FF6B6B20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarImage: {
    width: 66,
    height: 66,
    borderRadius: 33,
  },
  avatarInitial: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FF6B6B',
  },
  premiumBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#FFD700',
    borderRadius: 12,
    width: 22,
    height: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
    zIndex: 1,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#ccc',
    borderWidth: 2,
    borderColor: '#fff',
  },
  onlineActive: {
    backgroundColor: '#4CAF50',
  },
  matchInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 6,
  },
  matchName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginRight: 8,
  },
  matchAge: {
    fontSize: 14,
    color: '#999',
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 4,
  },
  matchLocation: {
    fontSize: 12,
    color: '#999',
  },
  matchOccupation: {
    fontSize: 12,
    color: '#999',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  compatibilitySection: {
    flex: 1,
  },
  compatibilityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  compatibilityText: {
    fontSize: 11,
    color: '#4CAF50',
    fontWeight: '600',
  },
  matchDate: {
    fontSize: 10,
    color: '#ccc',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  chatButton: {
    borderRadius: 25,
    overflow: 'hidden',
  },
  chatGradient: {
    width: 42,
    height: 42,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 25,
  },
  viewButton: {
    borderRadius: 25,
    overflow: 'hidden',
  },
  viewGradient: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 25,
  },
  viewText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: height * 0.15,
    paddingHorizontal: 40,
  },
  emptyIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyEmoji: {
    fontSize: 50,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    lineHeight: 20,
  },
  exploreButton: {
    marginTop: 25,
    borderRadius: 25,
    overflow: 'hidden',
  },
  exploreGradient: {
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
  },
  exploreText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});