import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, Button, StyleSheet, ActivityIndicator, Alert, ScrollView, Linking, Platform, Image } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import * as eventService from '../services/eventService';
import { MaterialIcons } from '@expo/vector-icons';
import * as Calendar from 'expo-calendar';
import api from '../services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEvents } from '../contexts/EventContext';
import MapView, { Marker } from 'react-native-maps';

const EventDetailScreen = () => {
  const [event, setEvent] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState(null);
  const navigation = useNavigation();
  const route = useRoute();
  const { eventId } = route.params;
  const [rsvpSummary, setRsvpSummary] = useState({ Invited: 0, Attending: 0, Declined: 0, Maybe: 0 });
  const { removeEvent } = useEvents();

  const fetchEventDetails = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await eventService.getEventById(eventId);
      const ev = response.event;
      setEvent(ev);
      try {
        await AsyncStorage.setItem(`event_detail_${eventId}` , JSON.stringify(ev));
      } catch {}
      const sum = await api.get(`/guests/summary/${eventId}`);
      setRsvpSummary(sum.data?.summary || rsvpSummary);
    } catch (err) {
      setError(err.message || 'An error occurred while fetching event details.');
      try {
        const cached = await AsyncStorage.getItem(`event_detail_${eventId}`);
        if (cached) setEvent(JSON.parse(cached)); else setEvent(null);
      } catch { setEvent(null); }
    } finally {
      setIsLoading(false);
    }
  }, [eventId]);

  useFocusEffect(
    React.useCallback(() => {
      fetchEventDetails();
    }, [fetchEventDetails])
  );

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
                          // Optimistically remove from list
                          try { removeEvent(eventId); } catch {}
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

  const addToCalendar = async () => {
    try {
      if (!event?.dateTime) return;
      const { status } = await Calendar.requestCalendarPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Calendar permission is required.');
        return;
      }
      const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
      const defaultCal = calendars.find((c) => c.allowsModifications) || calendars[0];
      const start = new Date(event.dateTime);
      const end = event.endTime ? new Date(event.endTime) : new Date(start.getTime() + 60 * 60 * 1000);
      await Calendar.createEventAsync(defaultCal.id, {
        title: event.name,
        startDate: start,
        endDate: end,
        location: event.location?.address || '',
        notes: event.description || '',
      });
      Alert.alert('Added', 'Event added to your calendar.');
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to add to calendar');
    }
  };

  const openInMaps = async () => {
    try {
      const addr = event?.location?.address || '';
      if (!addr) {
        Alert.alert('No address', 'This event has no location address.');
        return;
      }
      const query = encodeURIComponent(addr);
      const url = Platform.select({
        ios: `http://maps.apple.com/?q=${query}`,
        android: `geo:0,0?q=${query}`,
        default: `https://www.google.com/maps/search/?api=1&query=${query}`,
      });
      if (url && (await Linking.canOpenURL(url))) {
        await Linking.openURL(url);
      } else {
        await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`);
      }
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to open maps');
    }
  };

  const duplicate = async () => {
    try {
      const res = await eventService.duplicateEvent(event._id);
      Alert.alert('Duplicated', 'A copy of this event was created.');
      navigation.navigate('EventDetail', { eventId: res.event._id });
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to duplicate event');
    }
  };

  if (isLoading) {
    return <View style={styles.centered} testID="loadingIndicator"><ActivityIndicator size="large" color="#007bff" /></View>;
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
      {event.coverImageUrl ? (
        <Image source={{ uri: event.coverImageUrl }} style={{ width: '100%', height: 200, borderRadius: 8, marginBottom: 12 }} resizeMode="cover" />
      ) : null}
      <Text style={styles.title}>{event.name}</Text>
      <View style={styles.detailItem}>
        <Text style={styles.label}>When:</Text>
        <Text style={styles.value}>{when}</Text>
      </View>
      <View style={styles.detailItem}>
        <Text style={styles.label}>Where:</Text>
        <Text style={styles.value}>{where}</Text>
      </View>
      {event.location?.latitude != null && event.location?.longitude != null ? (
        <View style={{ height: 160, marginBottom: 10 }}>
          <MapView
            style={{ flex: 1 }}
            testID="MapView"
            pointerEvents="none"
            initialRegion={{
              latitude: event.location.latitude,
              longitude: event.location.longitude,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            }}
          >
            <Marker coordinate={{ latitude: event.location.latitude, longitude: event.location.longitude }} />
          </MapView>
        </View>
      ) : null}
      <View style={styles.detailItem}>
        <Text style={styles.label}>Description:</Text>
        <Text style={styles.value}>{event.description || 'No description'}</Text>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
        <Text>Invited: {rsvpSummary.Invited}</Text>
        <Text>Attending: {rsvpSummary.Attending}</Text>
        <Text>Maybe: {rsvpSummary.Maybe}</Text>
        <Text>Declined: {rsvpSummary.Declined}</Text>
      </View>

      <View style={styles.actionsBlock}>
        <View style={styles.actionRow}>
          <MaterialIcons name="mail-outline" size={20} color="#007bff" />
          <View style={{ width: 8 }} />
          <Button 
              title="Send Invitations" 
              onPress={() => navigation.navigate('Invitation', { eventId: event._id, eventName: event.name })}
              accessibilityLabel="Send Invitations Button"
           />
        </View>
        <View style={styles.actionRow}>
          <MaterialIcons name="event-available" size={20} color="#007bff" />
          <View style={{ width: 8 }} />
          <Button 
              title="Add to Calendar" 
              onPress={addToCalendar}
              accessibilityLabel="Add to Calendar Button"
           />
        </View>
        <View style={styles.actionRow}>
          <MaterialIcons name="map" size={20} color="#007bff" />
          <View style={{ width: 8 }} />
          <Button 
              title="Open in Maps" 
              onPress={openInMaps}
              accessibilityLabel="Open in Maps Button"
           />
        </View>
      </View>

      <View style={styles.buttonContainer}>
        <Button 
          title="Edit Event" 
          onPress={() => navigation.navigate('EventForm', { eventId: event._id })}
          accessibilityLabel="Edit Event Button"
        />
        <Button 
          title="Duplicate" 
          onPress={duplicate}
          accessibilityLabel="Duplicate Event Button"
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
    backgroundColor: '#f8f9fa'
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
    textAlign: 'center'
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
  actionsBlock: {
    marginTop: 10,
    marginBottom: 10,
    gap: 10
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  buttonContainer: {
    marginTop: 20,
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 10,
  },
  errorText: {
    color: 'red',
    textAlign: 'center',
    marginTop: 10,
  },
});

export default EventDetailScreen; 