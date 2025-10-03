import React from 'react';
import { View, Text, Button, StyleSheet, ActivityIndicator } from 'react-native';
import { useAuth } from '../contexts/AuthContext';

const HomeScreen = () => {
  const { user, logout, isLoading } = useAuth();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome!</Text>
      {user ? (
        <Text style={styles.userInfo}>Logged in as: {user.name} ({user.email})</Text>
      ) : (
        <Text>Loading user data...</Text> // Should typically not be seen if AuthProvider handles loading
      )}
      {isLoading ? (
          <ActivityIndicator size="large" color="#0000ff" />
      ) : (
          <Button title="Logout" onPress={logout} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  userInfo: {
      fontSize: 16,
      marginBottom: 20,
      textAlign: 'center',
  }
});

export default HomeScreen; 