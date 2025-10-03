import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Define your backend API base URL
// IMPORTANT: Replace with your actual IP/domain if testing on a physical device
// Use 10.0.2.2 for Android emulator, localhost for iOS simulator
const BASE_URL = 'http://10.0.2.2:4000/api';

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('userToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api; 