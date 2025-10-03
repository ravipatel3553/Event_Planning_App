import api from './api';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const register = async (name, email, password) => {
  try {
    const response = await api.post('/auth/signup', { name, email, password });
    if (response.data.token) {
      await AsyncStorage.setItem('userToken', response.data.token);
    }
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : new Error('Registration failed');
  }
};

export const login = async (email, password) => {
  try {
    const response = await api.post('/auth/login', { email, password });
    if (response.data.token) {
      await AsyncStorage.setItem('userToken', response.data.token);
    }
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : new Error('Login failed');
  }
};

export const logout = async () => {
  await AsyncStorage.removeItem('userToken');
};

export const getMe = async () => {
  try {
    const response = await api.get('/auth/me');
    return response.data;
  } catch (error) {
    if (error.response && error.response.status === 401) {
      await logout();
    }
    throw error.response ? error.response.data : new Error('Failed to fetch user details');
  }
}; 