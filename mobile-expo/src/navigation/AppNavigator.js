import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { useAuth, AuthProvider } from '../contexts/AuthContext';
import { EventProvider } from '../contexts/EventContext';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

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
import ProfileScreen from '../screens/ProfileScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();
const TopTabs = createMaterialTopTabNavigator();

const AuthStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Register" component={RegisterScreen} />
  </Stack.Navigator>
);

const EventTopTabs = ({ route }) => {
  const { eventId, eventName } = route.params;
  return (
    <TopTabs.Navigator>
      <TopTabs.Screen name="Overview" component={EventDetailScreen} initialParams={{ eventId, eventName }} />
      <TopTabs.Screen name="Guests" component={GuestListScreen} initialParams={{ eventId, eventName }} />
      <TopTabs.Screen name="Budget" component={BudgetScreen} initialParams={{ eventId, eventName }} />
      <TopTabs.Screen name="Tasks" component={TasksScreen} initialParams={{ eventId, eventName }} />
    </TopTabs.Navigator>
  );
};

const EventsStack = () => (
  <EventProvider>
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#007bff' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '600' },
      }}
    >
      <Stack.Screen name="EventList" component={EventListScreen} options={{ title: 'My Events' }} />
      <Stack.Screen name="EventTopTabs" component={EventTopTabs} options={({ route }) => ({ title: route.params?.eventName || 'Event' })} />
      <Stack.Screen name="EventForm" component={EventFormScreen} options={({ route }) => ({ title: route.params?.eventId ? 'Edit Event' : 'Create Event' })} />
      <Stack.Screen name="Invitation" component={InvitationScreen} options={{ title: 'Send Invitations' }} />
    </Stack.Navigator>
  </EventProvider>
);

const MainTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: '#007bff',
      tabBarInactiveTintColor: '#8a8a8a',
      tabBarStyle: { height: 60, paddingBottom: 8, paddingTop: 8 },
      tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      tabBarIcon: ({ color, size }) => {
        const iconName = route.name === 'Events' ? 'event' : 'account-circle';
        return <MaterialIcons name={iconName} size={size} color={color} />;
      },
    })}
  >
    <Tab.Screen name="Events" component={EventsStack} />
    <Tab.Screen name="Profile" component={ProfileScreen} />
  </Tab.Navigator>
);

const AppNavigator = () => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007bff" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {user ? <MainTabs /> : <AuthStack />}
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f8f9fa'
    }
});

const App = () => (
  <AuthProvider>
    <AppNavigator />
  </AuthProvider>
);

export default App; 