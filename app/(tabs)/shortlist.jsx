import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Alert, ActivityIndicator, RefreshControl, Dimensions, ScrollView } from 'react-native';
import { useState, useEffect, useCallback } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

const { width, height } = Dimensions.get('window');

export default function ShortlistScreen() {
  const [shortlist, setShortlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [removingId, setRemovingId] = useState(null);
  const [selectedFilter, setSelectedFilter] = useState('all');

  const API_URL = 'https://sadhibalabackend.onrender.com/api';

  useFocusEffect(
    useCallback(() => {
      fetchShortlist();
    }, [])
  );

  const fetchShortlist = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('userToken');
      
      if (!token) {
        Alert.alert('Error', 'Please login again');
        return;
      }
      
      const response = await axios.get(`${API_URL}/auth/shortlist`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setShortlist(response.data.shortlist || []);
      }
    } catch (error) {
      console.error('Error fetching shortlist:', error);
      Alert.alert('Error', 'Failed to load shortlist');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchShortlist();
    setRefreshing(false);
  }, []);

  const handleRemove = async (userId) => {
    Alert.alert(
      'Remove from Shortlist',
      'Are you sure you want to remove this profile from your shortlist?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              setRemovingId(userId);
              const token = await AsyncStorage.getItem('userToken');
              
              const response = await axios.post(`${API_URL}/auth/shortlist`, 
                { targetUserId: userId },
                { headers: { Authorization: `Bearer ${token}` } }
              );
              
              if (response.data.success) {
                setShortlist(prev => prev.filter(item => item._id !== userId));
                Alert.alert('Removed', 'Profile removed from shortlist');
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to remove from shortlist');
            } finally {
              setRemovingId(null);
            }
          },
        },
      ]
    );
  };

  const handleConnect = async (userId) => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      
      const response = await axios.post(`${API_URL}/auth/send-interest`, 
        { targetUserId: userId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        Alert.alert('Success', 'Interest sent successfully!');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to send interest');
    }
  };

  const getInitials = (name) => {
    return name?.charAt(0).toUpperCase() || '?';
  };

  const filterOptions = [
    { id: 'all', label: 'All', icon: 'heart-outline', color: '#FF6B6B' },
    { id: 'recent', label: 'Recent', icon: 'time-outline', color: '#4ECDC4' },
    { id: 'nearby', label: 'Nearby', icon: 'location-outline', color: '#45B7D1' },
  ];

  const filteredShortlist = shortlist.filter(item => {
    if (selectedFilter === 'all') return true;
    if (selectedFilter === 'recent') {
      const days = (new Date() - new Date(item.shortlistedAt)) / (1000 * 60 * 60 * 24);
      return days <= 7;
    }
    return true;
  });

  const renderItem = ({ item, index }) => (
    <TouchableOpacity 
      style={styles.profileCard}
      activeOpacity={0.9}
      onPress={() => Alert.alert('View Profile', `Viewing ${item.name}'s profile`)}
    >
      <LinearGradient
        colors={['#ffffff', '#fefefe']}
        style={styles.cardGradient}
      >
        <View style={styles.cardContent}>
          <View style={styles.imageSection}>
            <Image 
              source={{ uri: item.profilePicture || 'https://randomuser.me/api/portraits/women/1.jpg' }} 
              style={styles.profileImage}
            />
            {item.isPremium && (
              <View style={styles.premiumBadge}>
                <Ionicons name="star" size={10} color="#FFD700" />
              </View>
            )}
          </View>
          
          <View style={styles.infoSection}>
            <View style={styles.nameRow}>
              <Text style={styles.profileName}>{item.name || 'Unknown'}</Text>
              <Text style={styles.profileAge}>{item.age || '?'} yrs</Text>
            </View>
            
            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={12} color="#FF6B6B" />
              <Text style={styles.profileLocation}>{item.location || item.address?.city || 'Unknown'}</Text>
            </View>
            
            <View style={styles.occupationRow}>
              <Ionicons name="briefcase-outline" size={12} color="#FF6B6B" />
              <Text style={styles.profileOccupation}>{item.occupation || 'Not specified'}</Text>
            </View>
            
            <View style={styles.dateRow}>
              <Ionicons name="calendar-outline" size={10} color="#999" />
              <Text style={styles.shortlistedDate}>
                Added {new Date(item.shortlistedAt).toLocaleDateString()}
              </Text>
            </View>
          </View>
          
          <View style={styles.actionSection}>
            <TouchableOpacity 
              style={styles.connectBtn}
              onPress={() => handleConnect(item._id)}
            >
              <LinearGradient
                colors={['#FF6B6B', '#FF8E8E']}
                style={styles.connectGradient}
              >
                <Ionicons name="chatbubble-outline" size={18} color="#fff" />
              </LinearGradient>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.removeBtn}
              onPress={() => handleRemove(item._id)}
              disabled={removingId === item._id}
            >
              {removingId === item._id ? (
                <ActivityIndicator size="small" color="#FF4444" />
              ) : (
                <Ionicons name="trash-outline" size={20} color="#FF4444" />
              )}
            </TouchableOpacity>
          </View>
        </View>
        
        <LinearGradient
          colors={['transparent', '#FF6B6B05']}
          style={styles.compatibilityBar}
        >
          <View style={styles.compatibilityFill} />
        </LinearGradient>
      </LinearGradient>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient colors={['#FF6B6B', '#FF8E8E']} style={styles.loadingGradient}>
          <View style={styles.loadingAnimation}>
            <Text style={styles.loadingEmoji}>💕</Text>
            <View style={styles.loadingDots}>
              <View style={[styles.loadingDot, styles.dot1]} />
              <View style={[styles.loadingDot, styles.dot2]} />
              <View style={[styles.loadingDot, styles.dot3]} />
            </View>
          </View>
          <Text style={styles.loadingText}>Loading your shortlist...</Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#FF6B6B', '#FF8E8E']} style={styles.header}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.headerTitle}>Shortlist</Text>
            <Text style={styles.headerSubtitle}>
              {shortlist.length} {shortlist.length === 1 ? 'profile' : 'profiles'} you've liked
            </Text>
          </View>
          <TouchableOpacity style={styles.sortBtn}>
            <Ionicons name="options-outline" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Filter Tabs */}
      <View style={styles.filterWrapper}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          contentContainerStyle={styles.filterContent}
        >
          {filterOptions.map((filter) => (
            <TouchableOpacity
              key={filter.id}
              style={[
                styles.filterTab, 
                selectedFilter === filter.id && styles.filterTabActive
              ]}
              onPress={() => setSelectedFilter(filter.id)}
            >
              <Ionicons 
                name={filter.icon} 
                size={14} 
                color={selectedFilter === filter.id ? filter.color : '#999'} 
              />
              <Text style={[
                styles.filterText, 
                selectedFilter === filter.id && { color: filter.color, fontWeight: '600' }
              ]}>
                {filter.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {filteredShortlist.length === 0 ? (
        <View style={styles.emptyContainer}>
          <LinearGradient colors={['#FF6B6B15', '#FF8E8E15']} style={styles.emptyIcon}>
            <Text style={styles.emptyEmoji}>💔</Text>
          </LinearGradient>
          <Text style={styles.emptyTitle}>No Shortlisted Profiles</Text>
          <Text style={styles.emptySubtext}>
            Start exploring and tap the heart icon on profiles you like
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
      ) : (
        <FlatList
          data={filteredShortlist}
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
        />
      )}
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
  loadingAnimation: {
    alignItems: 'center',
    marginBottom: 15,
  },
  loadingEmoji: {
    fontSize: 50,
    marginBottom: 10,
  },
  loadingDots: {
    flexDirection: 'row',
    gap: 8,
  },
  loadingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
  },
  dot1: { opacity: 1 },
  dot2: { opacity: 0.6 },
  dot3: { opacity: 0.3 },
  loadingText: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '500',
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 4,
  },
  sortBtn: {
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 25,
  },
  filterWrapper: {
    marginTop: 15,
    marginBottom: 5,
  },
  filterContent: {
    paddingHorizontal: 20,
    gap: 10,
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderRadius: 25,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  filterTabActive: {
    backgroundColor: '#FF6B6B10',
  },
  filterText: {
    fontSize: 13,
    color: '#999',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 15,
    paddingBottom: 30,
  },
  profileCard: {
    marginBottom: 12,
    borderRadius: 20,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  cardGradient: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  cardContent: {
    flexDirection: 'row',
    padding: 12,
  },
  imageSection: {
    position: 'relative',
    marginRight: 12,
  },
  profileImage: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#FF6B6B20',
  },
  premiumBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#FFD700',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  infoSection: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 6,
  },
  profileName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginRight: 8,
  },
  profileAge: {
    fontSize: 13,
    color: '#999',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 4,
  },
  profileLocation: {
    fontSize: 12,
    color: '#666',
  },
  occupationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 4,
  },
  profileOccupation: {
    fontSize: 12,
    color: '#666',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  shortlistedDate: {
    fontSize: 10,
    color: '#999',
  },
  actionSection: {
    justifyContent: 'center',
    gap: 10,
  },
  connectBtn: {
    borderRadius: 25,
    overflow: 'hidden',
  },
  connectGradient: {
    width: 38,
    height: 38,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeBtn: {
    padding: 8,
    backgroundColor: '#FF444410',
    borderRadius: 25,
    alignItems: 'center',
  },
  compatibilityBar: {
    height: 3,
    width: '100%',
  },
  compatibilityFill: {
    width: '70%',
    height: '100%',
    backgroundColor: '#FF6B6B',
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: height * 0.2,
    paddingHorizontal: 40,
  },
  emptyIcon: {
    width: 90,
    height: 90,
    borderRadius: 45,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyEmoji: {
    fontSize: 45,
  },
  emptyTitle: {
    fontSize: 20,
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