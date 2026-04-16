import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert, Modal, RefreshControl, FlatList, Dimensions, StatusBar } from 'react-native';
import { useState, useEffect, useCallback } from 'react';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';

const { width, height } = Dimensions.get('window');

export default function HomeScreen() {
  const [menuVisible, setMenuVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userData, setUserData] = useState(null);
  const [stats, setStats] = useState({
    profileViews: 0,
    interests: 0,
    matches: 0,
    profileScore: 0
  });
  const [recommendedMatches, setRecommendedMatches] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);

  const API_URL = 'https://sadhibalabackend.onrender.com/api';

  const fetchDashboardData = async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      if (!token) {
        router.replace('/(auth)/login');
        return;
      }

      const [userRes, matchesRes, activitiesRes, statsRes] = await Promise.all([
        axios.get(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API_URL}/auth/matches`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API_URL}/auth/activities`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API_URL}/auth/stats`, { headers: { Authorization: `Bearer ${token}` } })
      ]);

      if (userRes.data.success) setUserData(userRes.data.user);
      if (matchesRes.data.success) setRecommendedMatches(matchesRes.data.matches);
      if (activitiesRes.data.success) setRecentActivities(activitiesRes.data.activities);
      if (statsRes.data.success) setStats(statsRes.data.stats);
    } catch (error) {
      console.error('Dashboard error:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: async () => {
        await AsyncStorage.removeItem('userToken');
        await AsyncStorage.removeItem('userData');
        router.replace('/(auth)/login');
      }},
    ]);
  };

  const handleConnect = async (userId) => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      await axios.post(`${API_URL}/auth/send-interest`, 
        { targetUserId: userId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      Alert.alert('Success', 'Interest sent successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to send interest');
    }
  };

  const menuItems = [
    { icon: 'person-outline', label: 'My Profile', route: '/(tabs)/profile', color: '#FF6B6B' },
    { icon: 'heart-outline', label: 'Shortlist', route: '/(tabs)/shortlist', color: '#FF6B6B' },
    { icon: 'chatbubble-outline', label: 'Messages', route: '/(tabs)/chat', color: '#4ECDC4' },
    { icon: 'people-outline', label: 'Matches', route: '/(tabs)/matches', color: '#45B7D1' },
    { icon: 'settings-outline', label: 'Settings', route: '/(tabs)/settings', color: '#666' },
    { icon: 'log-out-outline', label: 'Logout', action: 'logout', color: '#FF4444' },
  ];

  const handleMenuItem = (item) => {
    setMenuVisible(false);
    if (item.action === 'logout') handleLogout();
    else if (item.route) router.push(item.route);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient colors={['#FF6B6B', '#FF8E8E']} style={styles.loadingGradient}>
          <Text style={styles.loadingEmoji}>💕</Text>
          <Text style={styles.loadingText}>Finding your perfect match...</Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#FF6B6B" />
      
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#FF6B6B']} tintColor="#FF6B6B" />}
      >
        {/* Profile Header */}
        <LinearGradient colors={['#FF6B6B', '#FF8E8E']} style={styles.profileHeader}>
          <View style={styles.headerTop}>
            <TouchableOpacity onPress={() => setMenuVisible(true)} style={styles.menuBtn}>
              <Ionicons name="menu-outline" size={24} color="#fff" />
            </TouchableOpacity>
            <View style={styles.headerRight}>
              <TouchableOpacity style={styles.notifyBtn}>
                <Ionicons name="notifications-outline" size={22} color="#fff" />
                <View style={styles.notifyBadge} />
              </TouchableOpacity>
            </View>
          </View>
          
          <View style={styles.profileInfo}>
            <View style={styles.avatarWrapper}>
              <LinearGradient colors={['#fff', '#f0f0f0']} style={styles.avatarBorder}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarEmoji}>👤</Text>
                </View>
              </LinearGradient>
              <TouchableOpacity style={styles.editAvatar}>
                <Ionicons name="camera" size={12} color="#fff" />
              </TouchableOpacity>
            </View>
            <Text style={styles.userName}>{userData?.name || 'Guest'}</Text>
            <Text style={styles.userLocation}>
              <Ionicons name="location-outline" size={12} color="rgba(255,255,255,0.8)" />
              {' '}{userData?.address?.city || 'Unknown'}, {userData?.address?.state || 'India'}
            </Text>
          </View>
        </LinearGradient>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.profileViews}</Text>
            <Text style={styles.statLabel}>Views</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.interests}</Text>
            <Text style={styles.statLabel}>Interests</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.matches}</Text>
            <Text style={styles.statLabel}>Matches</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.profileScore}%</Text>
            <Text style={styles.statLabel}>Score</Text>
          </View>
        </View>

        {/* Premium Card */}
        <LinearGradient colors={['#667eea', '#764ba2']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.premiumCard}>
          <View style={styles.premiumContent}>
            <Text style={styles.premiumTitle}>✨ Premium Access</Text>
            <Text style={styles.premiumDesc}>Get unlimited matches & priority</Text>
            <TouchableOpacity style={styles.premiumBtn}>
              <Text style={styles.premiumBtnText}>Upgrade →</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.premiumIcon}>
            <Text style={styles.premiumEmoji}>💎</Text>
          </View>
        </LinearGradient>

        {/* Section Header */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>✨ Recommended Matches</Text>
            <Text style={styles.sectionSubtitle}>Based on your preferences</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/(tabs)/matches')}>
            <Text style={styles.seeAll}>See All →</Text>
          </TouchableOpacity>
        </View>

        {/* Matches Grid - 2 per row */}
        <View style={styles.matchesGrid}>
          {recommendedMatches.slice(0, 6).map((match) => (
            <TouchableOpacity key={match._id} style={styles.matchGridCard} onPress={() => router.push(`/(tabs)/profile/${match._id}`)}>
              <View style={styles.matchGridAvatar}>
                <Text style={styles.matchGridEmoji}>👤</Text>
                <LinearGradient colors={['#FF6B6B', '#FF8E8E']} style={styles.matchGridBadge}>
                  <Text style={styles.matchGridBadgeText}>{match.compatibility || 85}%</Text>
                </LinearGradient>
              </View>
              <Text style={styles.matchGridName}>{match.name}</Text>
              <Text style={styles.matchGridDetails}>{match.age} yrs • {match.address?.city || 'Unknown'}</Text>
              <TouchableOpacity style={styles.matchGridBtn} onPress={() => handleConnect(match._id)}>
                <Text style={styles.matchGridBtnText}>Connect</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        </View>

        {/* Activity Section */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>📋 Recent Activity</Text>
            <Text style={styles.sectionSubtitle}>What's happening around you</Text>
          </View>
        </View>

        <View style={styles.activityList}>
          {recentActivities.slice(0, 3).map((item, idx) => (
            <View key={idx} style={styles.activityCard}>
              <LinearGradient colors={['#FF6B6B20', '#FF8E8E20']} style={styles.activityIcon}>
                <Ionicons name={item.icon || 'heart-circle-outline'} size={22} color="#FF6B6B" />
              </LinearGradient>
              <View style={styles.activityInfo}>
                <Text style={styles.activityText}>{item.text}</Text>
                <Text style={styles.activityTime}>{item.time}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#ccc" />
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Menu Modal */}
      <Modal visible={menuVisible} transparent animationType="fade" onRequestClose={() => setMenuVisible(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setMenuVisible(false)}>
          <View style={styles.menuContainer}>
            <View style={styles.menuProfileSection}>
              <View style={styles.menuAvatar}>
                <Text style={styles.menuAvatarEmoji}>👤</Text>
              </View>
              <View>
                <Text style={styles.menuUserName}>{userData?.name || 'Guest'}</Text>
                <Text style={styles.menuUserEmail}>{userData?.email || 'user@example.com'}</Text>
              </View>
            </View>
            <View style={styles.menuDivider} />
            {menuItems.map((item, index) => (
              <TouchableOpacity key={index} style={styles.menuItem} onPress={() => handleMenuItem(item)}>
                <View style={[styles.menuIcon, { backgroundColor: `${item.color}15` }]}>
                  <Ionicons name={item.icon} size={20} color={item.color} />
                </View>
                <Text style={styles.menuLabel}>{item.label}</Text>
                <Ionicons name="chevron-forward" size={16} color="#ccc" />
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  loadingGradient: { padding: 40, borderRadius: 30, alignItems: 'center' },
  loadingEmoji: { fontSize: 50, marginBottom: 15 },
  loadingText: { fontSize: 16, color: '#fff', fontWeight: '600' },
  
  profileHeader: { paddingTop: 50, paddingBottom: 30, borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20 },
  menuBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 25 },
  headerRight: { flexDirection: 'row', gap: 12 },
  notifyBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 25, position: 'relative' },
  notifyBadge: { position: 'absolute', top: 6, right: 6, width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF4444' },
  
  profileInfo: { alignItems: 'center', marginTop: 10 },
  avatarWrapper: { position: 'relative', marginBottom: 12 },
  avatarBorder: { width: 90, height: 90, borderRadius: 45, padding: 3 },
  avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: 'rgba(255,255,255,0.3)', justifyContent: 'center', alignItems: 'center' },
  avatarEmoji: { fontSize: 42 },
  editAvatar: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#FF6B6B', width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#fff' },
  userName: { fontSize: 20, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  userLocation: { fontSize: 12, color: 'rgba(255,255,255,0.8)' },
  
  statsRow: { flexDirection: 'row', backgroundColor: '#fff', marginHorizontal: 20, marginTop: -20, paddingVertical: 18, borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 5 },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: 'bold', color: '#FF6B6B' },
  statLabel: { fontSize: 11, color: '#999', marginTop: 4 },
  statDivider: { width: 1, height: 30, backgroundColor: '#f0f0f0' },
  
  premiumCard: { marginHorizontal: 20, marginTop: 20, padding: 18, borderRadius: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  premiumContent: { flex: 1 },
  premiumTitle: { fontSize: 16, fontWeight: 'bold', color: '#fff' },
  premiumDesc: { fontSize: 11, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  premiumBtn: { marginTop: 10, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, alignSelf: 'flex-start' },
  premiumBtnText: { fontSize: 11, color: '#fff', fontWeight: '600' },
  premiumIcon: { width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  premiumEmoji: { fontSize: 28 },
  
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginTop: 25, marginBottom: 15 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  sectionSubtitle: { fontSize: 12, color: '#999', marginTop: 2 },
  seeAll: { fontSize: 12, color: '#FF6B6B', fontWeight: '600' },
  
  matchesGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 15, gap: 12 },
  matchGridCard: { width: (width - 54) / 2, backgroundColor: '#fff', borderRadius: 18, padding: 14, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 6, elevation: 3 },
  matchGridAvatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#FF6B6B20', justifyContent: 'center', alignItems: 'center', position: 'relative', marginBottom: 10 },
  matchGridEmoji: { fontSize: 38 },
  matchGridBadge: { position: 'absolute', bottom: -5, right: -5, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  matchGridBadgeText: { fontSize: 10, color: '#fff', fontWeight: 'bold' },
  matchGridName: { fontSize: 15, fontWeight: 'bold', color: '#333' },
  matchGridDetails: { fontSize: 11, color: '#999', marginTop: 2, marginBottom: 10 },
  matchGridBtn: { backgroundColor: '#FF6B6B', paddingHorizontal: 20, paddingVertical: 6, borderRadius: 20 },
  matchGridBtnText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  
  activityList: { paddingHorizontal: 20, marginBottom: 30 },
  activityCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 14, borderRadius: 16, marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  activityIcon: { width: 45, height: 45, borderRadius: 23, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  activityInfo: { flex: 1 },
  activityText: { fontSize: 13, color: '#333' },
  activityTime: { fontSize: 11, color: '#999', marginTop: 2 },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-start' },
  menuContainer: { backgroundColor: '#fff', marginTop: 60, marginHorizontal: 20, borderRadius: 25, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 12, elevation: 5 },
  menuProfileSection: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 15 },
  menuAvatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#FF6B6B20', justifyContent: 'center', alignItems: 'center' },
  menuAvatarEmoji: { fontSize: 24 },
  menuUserName: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  menuUserEmail: { fontSize: 12, color: '#999', marginTop: 2 },
  menuDivider: { height: 1, backgroundColor: '#f0f0f0', marginBottom: 10 },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  menuIcon: { width: 38, height: 38, borderRadius: 19, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  menuLabel: { flex: 1, fontSize: 15, color: '#333' },
});

const getTimeOfDay = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Morning';
  if (hour < 17) return 'Afternoon';
  return 'Evening';
};