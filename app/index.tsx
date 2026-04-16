import { useEffect } from 'react';
import { router } from 'expo-router';
import { View, ActivityIndicator, Image, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';

export default function Index() {
  useEffect(() => {
    checkLoginStatus();
  }, []);

  const checkLoginStatus = async () => {
    try {
      // Small delay for splash screen effect
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const token = await AsyncStorage.getItem('userToken');
      if (token) {
        router.replace('/(tabs)');
      } else {
        router.replace('/(auth)/login');
      }
    } catch (error) {
      console.error('Error checking login status:', error);
      router.replace('/(auth)/login');
    }
  };

  return (
    <LinearGradient
      colors={['#FF6B6B', '#FF8E8E', '#FFB6B6']}
      style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
    >
      <View style={{ alignItems: 'center' }}>
        <Text style={{ fontSize: 80, marginBottom: 20 }}>💕</Text>
        <Text style={{ fontSize: 32, fontWeight: 'bold', color: '#fff', marginBottom: 10 }}>
          SoulMate
        </Text>
        <Text style={{ fontSize: 16, color: 'rgba(255,255,255,0.9)', marginBottom: 30 }}>
          Find Your Perfect Match
        </Text>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    </LinearGradient>
  );
}