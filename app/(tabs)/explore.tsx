import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Image, ImageBackground, Dimensions, Animated, PanResponder } from 'react-native';
import { useState, useEffect, useRef, useCallback } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

const { width, height } = Dimensions.get('window');
const CARD_WIDTH = width - 40;
const SWIPE_THRESHOLD = 120;

export default function ExploreScreen() {
  const [profiles, setProfiles] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [sendingInterest, setSendingInterest] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedFilters, setSelectedFilters] = useState({
    ageRange: [21, 35],
    distance: 50,
    religion: 'all',
  });
  
  const pan = useRef(new Animated.ValueXY()).current;
  const [cardAnimation] = useState(new Animated.Value(1));
  const [likeAnimation] = useState(new Animated.Value(0));
  const [nopeAnimation] = useState(new Animated.Value(0));

  const API_URL = 'https://sadhibalabackend.onrender.com/api';

  useFocusEffect(
    useCallback(() => {
      fetchProfiles();
      resetCardPosition();
    }, [])
  );

  const fetchProfiles = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('userToken');
      
      const response = await axios.get(`${API_URL}/auth/explore`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setProfiles(response.data.profiles);
        setCurrentIndex(0);
        resetCardPosition();
      }
    } catch (error) {
      console.error('Error fetching profiles:', error);
      Alert.alert('Error', 'Failed to load profiles');
    } finally {
      setLoading(false);
    }
  };

  const resetCardPosition = () => {
    pan.setValue({ x: 0, y: 0 });
    cardAnimation.setValue(1);
    likeAnimation.setValue(0);
    nopeAnimation.setValue(0);
  };

  const handleSwipe = (direction) => {
    Animated.timing(pan, {
      toValue: { x: direction === 'right' ? width : -width, y: 0 },
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      if (direction === 'right') {
        handleConnect(profiles[currentIndex]._id);
      }
      nextProfile();
    });
  };

  const nextProfile = () => {
    resetCardPosition();
    if (currentIndex + 1 < profiles.length) {
      setCurrentIndex(currentIndex + 1);
    } else {
      Alert.alert('No More Profiles', 'Check back later for new matches!');
    }
  };

  const handleConnect = async (profileId) => {
    try {
      setSendingInterest(true);
      const token = await AsyncStorage.getItem('userToken');
      
      const response = await axios.post(`${API_URL}/auth/send-interest`, 
        { targetUserId: profileId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        Alert.alert(
          'Interest Sent! 💕',
          'Your interest has been sent successfully!',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error sending interest:', error);
    } finally {
      setSendingInterest(false);
    }
  };

  const handleShortlist = async (profileId) => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      
      const response = await axios.post(`${API_URL}/auth/shortlist`, 
        { targetUserId: profileId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        Alert.alert('Success', response.data.isShortlisted ? 'Added to shortlist ❤️' : 'Removed from shortlist');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update shortlist');
    }
  };

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderMove: (_, gesture) => {
      pan.setValue({ x: gesture.dx, y: gesture.dy });
      
      const opacity = Math.min(Math.abs(gesture.dx) / SWIPE_THRESHOLD, 1);
      if (gesture.dx > 0) {
        likeAnimation.setValue(opacity);
        nopeAnimation.setValue(0);
      } else if (gesture.dx < 0) {
        nopeAnimation.setValue(opacity);
        likeAnimation.setValue(0);
      }
    },
    onPanResponderRelease: (_, gesture) => {
      if (gesture.dx > SWIPE_THRESHOLD) {
        handleSwipe('right');
      } else if (gesture.dx < -SWIPE_THRESHOLD) {
        handleSwipe('left');
      } else {
        resetCardPosition();
      }
    },
  });

  const getCardStyle = () => {
    const rotate = pan.x.interpolate({
      inputRange: [-width, 0, width],
      outputRange: ['-15deg', '0deg', '15deg'],
      extrapolate: 'clamp',
    });
    
    return {
      transform: [...pan.getTranslateTransform(), { rotate }],
    };
  };

  const getLikeStyle = () => {
    const opacity = likeAnimation.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 1],
    });
    
    return {
      opacity,
      transform: [{ scale: likeAnimation }],
    };
  };

  const getNopeStyle = () => {
    const opacity = nopeAnimation.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 1],
    });
    
    return {
      opacity,
      transform: [{ scale: nopeAnimation }],
    };
  };

  if (loading) {
    return (
      <LinearGradient colors={['#FF6B6B', '#FF8E8E']} style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#fff" />
        <Text style={styles.loadingText}>Finding your matches...</Text>
      </LinearGradient>
    );
  }

  if (profiles.length === 0 || currentIndex >= profiles.length) {
    return (
      <LinearGradient colors={['#fff', '#f8f9fa']} style={styles.emptyContainer}>
        <Text style={styles.emptyEmoji}>💕</Text>
        <Text style={styles.emptyTitle}>No More Profiles</Text>
        <Text style={styles.emptySubtext}>Check back later for new matches</Text>
        <TouchableOpacity style={styles.refreshBtn} onPress={fetchProfiles}>
          <LinearGradient colors={['#FF6B6B', '#FF8E8E']} style={styles.refreshGradient}>
            <Text style={styles.refreshText}>Refresh</Text>
          </LinearGradient>
        </TouchableOpacity>
      </LinearGradient>
    );
  }

  const currentProfile = profiles[currentIndex];

  return (
    <LinearGradient colors={['#fff', '#f8f9fa']} style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setShowFilters(true)} style={styles.filterBtn}>
          <Ionicons name="options-outline" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Discover</Text>
        <TouchableOpacity onPress={fetchProfiles} style={styles.refreshHeaderBtn}>
          <Ionicons name="refresh-outline" size={24} color="#333" />
        </TouchableOpacity>
      </View>

      {/* Card Stack */}
      <View style={styles.cardContainer}>
        <Animated.View
          {...panResponder.panHandlers}
          style={[styles.card, getCardStyle()]}
        >
          <ImageBackground
            source={{ uri: currentProfile.profilePicture || 'https://images.unsplash.com/photo-1490730141103-6cac27aaab94' }}
            style={styles.cardImage}
            imageStyle={styles.cardImageStyle}
          >
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.7)']}
              style={styles.cardOverlay}
            >
              <Animated.View style={[styles.likeBadge, getLikeStyle()]}>
                <Text style={styles.likeText}>LIKE</Text>
              </Animated.View>
              <Animated.View style={[styles.nopeBadge, getNopeStyle()]}>
                <Text style={styles.nopeText}>NOPE</Text>
              </Animated.View>
              
              <View style={styles.cardInfo}>
                <Text style={styles.cardName}>
                  {currentProfile.name}, <Text style={styles.cardAge}>{currentProfile.age}</Text>
                </Text>
                <View style={styles.cardDetails}>
                  <Ionicons name="location-outline" size={14} color="#fff" />
                  <Text style={styles.cardLocation}>{currentProfile.address?.city || 'Unknown'}, {currentProfile.address?.state || 'Unknown'}</Text>
                </View>
                <View style={styles.cardDetails}>
                  <Ionicons name="briefcase-outline" size={14} color="#fff" />
                  <Text style={styles.cardOccupation}>{currentProfile.occupation || 'Not specified'}</Text>
                </View>
                <View style={styles.compatibilityBadge}>
                  <Text style={styles.compatibilityText}>{currentProfile.compatibility || 85}% Match</Text>
                </View>
              </View>
            </LinearGradient>
          </ImageBackground>
        </Animated.View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionContainer}>
        <TouchableOpacity 
          style={[styles.actionBtn, styles.nopeBtn]} 
          onPress={() => handleSwipe('left')}
        >
          <Ionicons name="close" size={32} color="#FF4444" />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.actionBtn, styles.shortlistBtn]} 
          onPress={() => handleShortlist(currentProfile._id)}
        >
          <Ionicons name="heart" size={28} color="#FF6B6B" />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.actionBtn, styles.likeBtn]} 
          onPress={() => handleSwipe('right')}
          disabled={sendingInterest}
        >
          {sendingInterest ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="checkmark" size={32} color="#4CAF50" />
          )}
        </TouchableOpacity>
      </View>

      {/* Filters Modal */}
      {showFilters && (
        <View style={styles.filterModal}>
          <TouchableOpacity style={styles.filterOverlay} onPress={() => setShowFilters(false)} />
          <View style={styles.filterPanel}>
            <Text style={styles.filterTitle}>Filters</Text>
            {/* Add filter options here */}
            <TouchableOpacity style={styles.applyFilterBtn} onPress={() => setShowFilters(false)}>
              <Text style={styles.applyFilterText}>Apply Filters</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </LinearGradient>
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
  },
  loadingText: {
    marginTop: 15,
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyEmoji: {
    fontSize: 80,
    marginBottom: 20,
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
  },
  refreshBtn: {
    marginTop: 25,
    borderRadius: 25,
    overflow: 'hidden',
  },
  refreshGradient: {
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
  },
  refreshText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 15,
  },
  filterBtn: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  refreshHeaderBtn: {
    padding: 8,
  },
  cardContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  card: {
    width: CARD_WIDTH,
    height: height * 0.65,
    borderRadius: 20,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 10,
  },
  cardImage: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
    overflow: 'hidden',
  },
  cardImageStyle: {
    borderRadius: 20,
  },
  cardOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  likeBadge: {
    position: 'absolute',
    top: 30,
    right: 20,
    backgroundColor: '#4CAF50',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 25,
    transform: [{ rotate: '15deg' }],
  },
  likeText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  nopeBadge: {
    position: 'absolute',
    top: 30,
    left: 20,
    backgroundColor: '#FF4444',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 25,
    transform: [{ rotate: '-15deg' }],
  },
  nopeText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  cardInfo: {
    marginTop: 20,
  },
  cardName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  cardAge: {
    fontSize: 24,
    fontWeight: 'normal',
  },
  cardDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 6,
  },
  cardLocation: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
  },
  cardOccupation: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
  },
  compatibilityBadge: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginTop: 12,
  },
  compatibilityText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
  },
  actionContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 25,
    gap: 20,
  },
  actionBtn: {
    width: 65,
    height: 65,
    borderRadius: 32.5,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  nopeBtn: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#FF4444',
  },
  shortlistBtn: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#FF6B6B',
    width: 55,
    height: 55,
    borderRadius: 27.5,
  },
  likeBtn: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#4CAF50',
  },
  filterModal: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  filterOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  filterPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    padding: 20,
    paddingBottom: 40,
  },
  filterTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  applyFilterBtn: {
    backgroundColor: '#FF6B6B',
    paddingVertical: 14,
    borderRadius: 25,
    alignItems: 'center',
    marginTop: 20,
  },
  applyFilterText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});