import React, { useEffect, useCallback } from 'react';
import { View, StyleSheet, ActivityIndicator, FlatList } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Text, Card, Button } from 'react-native-elements';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { useEvents } from '../contexts/EventContext';

const EventListScreen = () => {
  const { events, isLoading, error, fetchEvents } = useEvents();
  const navigation = useNavigation();
  const { user } = useAuth();

  useFocusEffect(
    useCallback(() => {
      if (user) {
        (async () => {
          try {
            const cached = await AsyncStorage.getItem('events_cache');
            if (cached) {
              // EventContext owns state; skip direct set here. We just preload UI by showing cached via fetchEvents soon.
            }
          } catch {}
          await fetchEvents();
          try {
            // After fetching, cache events list from context
            await AsyncStorage.setItem('events_cache', JSON.stringify({ events }));
          } catch {}
        })();
      }
    }, [fetchEvents, user])
  );

  const EventCard = React.memo(({ item }) => {
    const when = item.dateTime ? new Date(item.dateTime).toLocaleString() : 'No date';
    const where = item.location?.address || 'No location specified';
    return (
      <Card containerStyle={styles.cardContainer}>
        <Card.Title style={styles.cardTitle}>{item.name}</Card.Title>
        <Card.Divider />
        <Text style={styles.cardText}>{when}</Text>
        <Text style={styles.cardText}>{where}</Text>
        <Button
          title="View Details"
          type="clear"
          onPress={() => navigation.navigate('EventTopTabs', { eventId: item._id, eventName: item.name })}
          accessibilityLabel={`View details for event ${item.name}`}
          accessibilityRole="button"
          buttonStyle={{ minHeight: 44 }}
        />
      </Card>
    );
  });

  const keyExtractor = (item) => item._id.toString();
  const getItemLayout = (_data, index) => ({ length: 140, offset: 140 * index, index });

  return (
    <View style={styles.container}>
      {isLoading ? (
        <View style={styles.centeredMessage}><ActivityIndicator size="large" color="#007bff" /></View>
      ) : error ? (
        <View style={styles.centeredMessage}>
            <Text style={styles.errorText}>{error}</Text>
            <Button title="Retry" onPress={fetchEvents} icon={<MaterialIcons name="refresh" size={20} color="#ffffff" />} buttonStyle={styles.retryButton} accessibilityLabel="Retry loading events" />
        </View>
      ) : (
        <FlatList
          data={events}
          renderItem={({ item }) => <EventCard item={item} />}
          keyExtractor={keyExtractor}
          initialNumToRender={6}
          getItemLayout={getItemLayout}
          contentContainerStyle={{ paddingBottom: 80 }}
          ListEmptyComponent={<Text style={styles.centeredMessage}>No events found. Create one!</Text>}
        />
      )}
      <Button 
        title="Create New Event" 
        onPress={() => navigation.navigate('EventForm')}
        icon={<MaterialIcons name="add-circle-outline" size={22} color="#ffffff" />} 
        buttonStyle={styles.createButton} 
        accessibilityLabel="Create New Event"
        accessibilityRole="button"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  cardContainer: {
      borderRadius: 8,
      marginBottom: 10,
  },
  cardTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: '#343a40',
  },
  cardText: {
      marginBottom: 5,
      color: '#495057',
  },
  errorText: {
    color: 'red',
    textAlign: 'center',
    marginBottom: 10,
  },
  centeredMessage: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
      textAlign: 'center',
  },
  createButton: {
      backgroundColor: '#007bff',
      margin: 15, 
      borderRadius: 12,
      paddingVertical: 14,
  },
  retryButton: {
      backgroundColor: '#6c757d',
      marginTop: 10,
      borderRadius: 12,
      paddingVertical: 12,
  },
});

export default EventListScreen; 