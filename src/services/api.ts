import { Platform } from 'react-native';
import { AdminApi } from './client';

export const apiBaseUrl = (Platform.OS === 'android' ? process.env.EXPO_PUBLIC_ANDROID_API_BASE_URL : Platform.OS === 'ios' ? process.env.EXPO_PUBLIC_IOS_API_BASE_URL : undefined)
  || process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:5000/api';
export const api = new AdminApi(apiBaseUrl, fetch, Platform.OS !== 'web');
