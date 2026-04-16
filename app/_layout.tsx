import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { useRouter, useSegments } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function RootLayout() {
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    checkAuthState();
  }, []);

  const checkAuthState = async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      const inAuthGroup = segments[0] === '(auth)';

      if (!token && !inAuthGroup) {
        // Not logged in, redirect to login
        router.replace('/(auth)/login');
      } else if (token && inAuthGroup) {
        // Logged in but in auth screen, redirect to tabs
        router.replace('/(tabs)');
      }
    } catch (error) {
      console.error('Auth check error:', error);
    }
  };

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="index" />
    </Stack>
  );
}