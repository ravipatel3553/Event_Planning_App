import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { useAuth, AuthProvider } from '../contexts/AuthContext';
import { EventProvider } from '../contexts/EventContext';
import { View, ActivityIndicator, StyleSheet } from 'react-native';

// Screens
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import EventListScreen from '../screens/EventListScreen';
import EventDetailScreen from '../screens/EventDetailScreen';
import EventFormScreen from '../screens/EventFormScreen';
import GuestListScreen from '../screens/GuestListScreen';
import BudgetScreen from '../screens/BudgetScreen';
import InvitationScreen from '../screens/InvitationScreen';
import TasksScreen from '../screens/TasksScreen';

const Stack = createStackNavigator();

const AuthStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Register" component={RegisterScreen} />
  </Stack.Navigator>
);

const MainStack = () => (
  <EventProvider>
    <Stack.Navigator initialRouteName="EventList">
      <Stack.Screen 
          name="EventList" 
          component={EventListScreen} 
          options={{ title: 'My Events' }} 
      />
      <Stack.Screen 
          name="EventDetail" 
          component={EventDetailScreen} 
          options={{ title: 'Event Details' }} 
      />
       <Stack.Screen 
          name="EventForm" 
          component={EventFormScreen} 
          options={({ route }) => ({ 
              title: route.params?.eventId ? 'Edit Event' : 'Create Event' 
          })} 
      />
      <Stack.Screen 
          name="GuestList" 
          component={GuestListScreen} 
          options={{ title: 'Guest List' }}
      />
      <Stack.Screen 
          name="Budget" 
          component={BudgetScreen} 
          options={{ title: 'Budget Tracker' }}
      />
      <Stack.Screen 
          name="Invitation" 
          component={InvitationScreen} 
          options={{ title: 'Send Invitations' }}
      />
      <Stack.Screen 
          name="Tasks" 
          component={TasksScreen} 
          options={{ title: 'Tasks' }}
      />
    </Stack.Navigator>
  </EventProvider>
);

// TODO: Add Settings Stack/Screen later for things like Notifications

const AppNavigator = () => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    // Show a loading indicator while checking auth state
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {user ? <MainStack /> : <AuthStack />}
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    }
});

const App = () => (
  <AuthProvider>
    <AppNavigator />
  </AuthProvider>
);

export default App; 