import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, Button, StyleSheet, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import * as eventService from '../services/eventService';

const EventDetailScreen = () => {
  const [event, setEvent] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState(null);
  const navigation = useNavigation();
  const route = useRoute();
  const { eventId } = route.params;

  const fetchEventDetails = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await eventService.getEventById(eventId);
      setEvent(response.event);
    } catch (err) {
      setError(err.message || 'An error occurred while fetching event details.');
      setEvent(null);
    } finally {
      setIsLoading(false);
    }
  }, [eventId]);

  useFocusEffect(fetchEventDetails);

  const handleDelete = async () => {
      Alert.alert(
          'Confirm Delete',
          'Are you sure you want to delete this event?',
          [
              { text: 'Cancel', style: 'cancel' },
              {
                  text: 'Delete',
                  onPress: async () => {
                      setIsDeleting(true);
                      setError(null);
                      try {
                          await eventService.deleteEvent(eventId);
                          Alert.alert('Success', 'Event deleted successfully');
                          navigation.goBack();
                      } catch (err) {
                          setError(err.message || 'An error occurred during deletion.');
                      } finally {
                          setIsDeleting(false);
                      }
                  },
                  style: 'destructive',
              },
          ]
      );
  };

  if (isLoading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#0000ff" /></View>;
  }

  if (error) {
    return (
        <View style={styles.centered}>
            <Text style={styles.errorText}>{error}</Text>
            <Button title="Retry" onPress={fetchEventDetails} />
            <Button title="Go Back" onPress={() => navigation.goBack()} />
        </View>
    );
  }

  if (!event) {
    return <View style={styles.centered}><Text>Event not found.</Text></View>;
  }

  const when = event.dateTime ? new Date(event.dateTime).toLocaleString() : 'No date';
  const where = event.location?.address || 'Not specified';

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{event.name}</Text>
      <View style={styles.detailItem}>
        <Text style={styles.label}>When:</Text>
        <Text style={styles.value}>{when}</Text>
      </View>
      <View style={styles.detailItem}>
        <Text style={styles.label}>Where:</Text>
        <Text style={styles.value}>{where}</Text>
      </View>
      <View style={styles.detailItem}>
        <Text style={styles.label}>Description:</Text>
        <Text style={styles.value}>{event.description || 'No description'}</Text>
      </View>

      <View style={styles.guestListButtonContainer}>
          <Button 
              title="Manage Guest List" 
              onPress={() => navigation.navigate('GuestList', { eventId: event._id, eventName: event.name })}
              accessibilityLabel="Manage Guest List Button"
           />
      </View>

      <View style={styles.guestListButtonContainer}>
          <Button 
              title="Manage Budget" 
              onPress={() => navigation.navigate('Budget', { eventId: event._id, eventName: event.name })}
              accessibilityLabel="Manage Budget Button"
           />
      </View>

      <View style={styles.guestListButtonContainer}>
          <Button 
              title="Send Invitations" 
              onPress={() => navigation.navigate('Invitation', { eventId: event._id, eventName: event.name })}
              accessibilityLabel="Send Invitations Button"
           />
      </View>

      <View style={styles.guestListButtonContainer}>
          <Button 
              title="Manage Tasks" 
              onPress={() => navigation.navigate('Tasks', { eventId: event._id, eventName: event.name })}
              accessibilityLabel="Manage Tasks Button"
           />
      </View>

      <View style={styles.buttonContainer}>
        <Button 
          title="Edit Event" 
          onPress={() => navigation.navigate('EventForm', { eventId: event._id })}
          accessibilityLabel="Edit Event Button"
        />
        <Button 
          title={isDeleting ? 'Deleting...' : 'Delete Event'} 
          onPress={handleDelete} 
          color="red"
          disabled={isDeleting}
          accessibilityLabel="Delete Event Button"
        />
      </View>
      {isDeleting && error && <Text style={styles.errorText}>{error}</Text>}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 15,
  },
  centered: {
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
  detailItem: {
      flexDirection: 'row',
      marginBottom: 10,
  },
  label: {
      fontWeight: 'bold',
      marginRight: 5,
      minWidth: 80,
  },
  value: {
      flex: 1,
  },
  buttonContainer: {
    marginTop: 20,
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 10,
  },
  guestListButtonContainer: {
      marginTop: 15,
      marginBottom: 15,
  },
  errorText: {
    color: 'red',
    textAlign: 'center',
    marginTop: 10,
  },
});

export default EventDetailScreen; 