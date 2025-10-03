import React, { useEffect, useCallback } from 'react';
import { View, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { Text, Card, Button, Icon } from 'react-native-elements';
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
            fetchEvents();
        }
      return () => {};
    }, [fetchEvents, user])
  );

  const renderEventCards = () => {
    if (!events || events.length === 0) {
      return <Text style={styles.centeredMessage}>No events found. Create one!</Text>;
    }
    return events.map((item) => {
      const when = item.dateTime ? new Date(item.dateTime).toLocaleString() : 'No date';
      const where = item.location?.address || 'No location specified';
      return (
        <Card key={item._id} containerStyle={styles.cardContainer}>
          <Card.Title style={styles.cardTitle}>{item.name}</Card.Title>
          <Card.Divider />
          <Text style={styles.cardText}>{when}</Text>
          <Text style={styles.cardText}>{where}</Text>
          <Button
            title="View Details"
            type="clear"
            onPress={() => navigation.navigate('EventDetail', { eventId: item._id })}
            accessibilityLabel={`View details for event ${item.name}`}
          />
        </Card>
      );
    });
  };

  return (
    <View style={styles.container}>
      {isLoading ? (
        <View style={styles.centeredMessage}><ActivityIndicator size="large" color="#007bff" /></View>
      ) : error ? (
        <View style={styles.centeredMessage}>
            <Text style={styles.errorText}>{error}</Text>
            <Button title="Retry" onPress={fetchEvents} icon={<Icon name='refresh' color='#ffffff' />} buttonStyle={styles.retryButton} />
        </View>
      ) : (
          <ScrollView>
              {renderEventCards()}
          </ScrollView>
      )}
      <Button 
        title="Create New Event" 
        onPress={() => navigation.navigate('EventForm')}
        icon={<Icon name='add' color='#ffffff' />}
        buttonStyle={styles.createButton} 
        accessibilityLabel="Create New Event Button"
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
  },
  retryButton: {
      backgroundColor: '#6c757d',
      marginTop: 10,
  },
});

export default EventListScreen; 