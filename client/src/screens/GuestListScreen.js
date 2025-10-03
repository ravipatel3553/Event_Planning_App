import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  Button,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  ScrollView,
} from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import * as guestService from '../services/guestService';
import { Picker } from '@react-native-picker/picker';
import { Formik } from 'formik';
import * as Yup from 'yup';

const GuestSchema = Yup.object().shape({
  name: Yup.string().required('Name is required'),
  email: Yup.string().email('Invalid email format'),
  phone: Yup.string(),
  rsvpStatus: Yup.string().required('RSVP status is required'),
});

const GuestListScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { eventId, eventName } = route.params;

  const [guests, setGuests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingGuest, setEditingGuest] = useState(null);
  const formikRef = useRef();

  const rsvpOptions = ['Invited', 'Attending', 'Maybe', 'Declined'];

  const fetchGuests = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await guestService.getGuests(eventId);
      setGuests(data.guests || data || []);
    } catch (err) {
      setError(err.message || 'An error occurred while fetching guests.');
      setGuests([]);
    } finally {
      setIsLoading(false);
    }
  }, [eventId]);

  useFocusEffect(fetchGuests);

  const openAddModal = () => {
    setEditingGuest(null);
    formikRef.current?.resetForm();
    setIsModalVisible(true);
  };

  const openEditModal = (guest) => {
    setEditingGuest(guest);
    formikRef.current?.setValues({
      name: guest.name,
      email: guest.email || '',
      phone: guest.phone || '',
      rsvpStatus: guest.rsvpStatus || 'Invited',
    });
    setIsModalVisible(true);
  };

  const handleSaveGuest = async (values, { setSubmitting, setStatus }) => {
    setStatus(null);
    try {
      const guestData = {
        name: values.name,
        email: values.email,
        phone: values.phone,
        rsvpStatus: values.rsvpStatus,
      };
      if (editingGuest && editingGuest._id) {
        await guestService.updateGuest(eventId, editingGuest._id, guestData);
      } else {
        await guestService.addGuest(eventId, guestData);
      }
      setIsModalVisible(false);
      fetchGuests();
    } catch (err) {
      setStatus(err.message || 'An error occurred while saving the guest.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteGuest = (guestId) => {
    Alert.alert(
      'Confirm Delete',
      'Are you sure you want to remove this guest?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          onPress: async () => {
            try {
              await guestService.deleteGuest(eventId, guestId);
              fetchGuests();
            } catch (err) {
              Alert.alert('Error', err.message || 'An error occurred.');
            }
          },
          style: 'destructive',
        },
      ]
    );
  };

  const renderGuestItem = ({ item }) => (
    <View style={styles.guestItem}>
      <View style={styles.guestInfo}>
        <Text style={styles.guestName}>{item.name}</Text>
        <Text>{item.email || 'No email'}</Text>
        <Text>RSVP: {item.rsvpStatus}</Text>
      </View>
      <View style={styles.guestActions}>
          <Button title="Edit" onPress={() => openEditModal(item)} />
          <TouchableOpacity onPress={() => handleDeleteGuest(item._id)} style={styles.deleteButton}>
              <Text style={styles.deleteButtonText}>X</Text>
          </TouchableOpacity>
      </View>
    </View>
  );

  const initialGuestValues = { 
      name: '', 
      email: '', 
      phone: '', 
      rsvpStatus: 'Invited' 
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Guest List for {eventName}</Text>
      
      {isLoading ? (
        <ActivityIndicator size="large" color="#0000ff" />
      ) : error ? (
        <View style={styles.centeredMessage}>
          <Text style={styles.errorText}>{error}</Text>
          <Button title="Retry" onPress={fetchGuests} />
        </View>
      ) : (
        <FlatList
          data={guests}
          renderItem={renderGuestItem}
          keyExtractor={(item) => item._id.toString()}
          ListEmptyComponent={<Text style={styles.centeredMessage}>No guests added yet.</Text>}
        />
      )}

      <Button title="Add New Guest" onPress={openAddModal} accessibilityLabel="Add New Guest Button"/>

      <Modal
        animationType="slide"
        transparent={true}
        visible={isModalVisible}
        onRequestClose={() => setIsModalVisible(false)}>
        <View style={styles.modalCenteredView}>
          <Formik
            innerRef={formikRef}
            initialValues={initialGuestValues}
            validationSchema={GuestSchema}
            onSubmit={handleSaveGuest}
            enableReinitialize={false}
          >
            {({ handleChange, handleBlur, handleSubmit, values, errors, touched, isSubmitting, setFieldValue, status }) => (
              <ScrollView contentContainerStyle={styles.modalScrollViewContainer}>
                <View style={styles.modalView}>
                  <Text style={styles.modalTitle}>{editingGuest ? 'Edit Guest' : 'Add Guest'}</Text>
                  
                  <Text style={styles.label}>Name *</Text>
                  <TextInput 
                      style={[styles.input, touched.name && errors.name ? styles.inputError : null]}
                      placeholder="Name *" 
                      value={values.name}
                      onChangeText={handleChange('name')}
                      onBlur={handleBlur('name')}
                      accessibilityLabel="Guest Name Input"
                  />
                  {touched.name && errors.name && <Text style={styles.errorTextInline}>{errors.name}</Text>}

                  <Text style={styles.label}>Email</Text>
                  <TextInput 
                      style={[styles.input, touched.email && errors.email ? styles.inputError : null]}
                      placeholder="Email" 
                      value={values.email}
                      onChangeText={handleChange('email')}
                      onBlur={handleBlur('email')}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      accessibilityLabel="Guest Email Input"
                  />
                  {touched.email && errors.email && <Text style={styles.errorTextInline}>{errors.email}</Text>}

                  <Text style={styles.label}>Phone</Text>
                  <TextInput 
                      style={styles.input}
                      placeholder="Phone"
                      value={values.phone}
                      onChangeText={handleChange('phone')}
                      onBlur={handleBlur('phone')}
                      keyboardType="phone-pad"
                      accessibilityLabel="Guest Phone Input"
                  />

                  <Text style={styles.label}>RSVP Status *</Text>
                  <View style={[styles.pickerContainer, touched.rsvpStatus && errors.rsvpStatus ? styles.inputError : null]}>
                      <Picker
                          selectedValue={values.rsvpStatus}
                          onValueChange={(itemValue) => setFieldValue('rsvpStatus', itemValue)}
                          style={styles.picker}
                          accessibilityLabel="Guest RSVP Status Picker"
                          >
                          {rsvpOptions.map(opt => <Picker.Item key={opt} label={opt} value={opt} />)}
                      </Picker>
                  </View>
                  {touched.rsvpStatus && errors.rsvpStatus && <Text style={styles.errorTextInline}>{errors.rsvpStatus}</Text>}
                  
                  {status && <Text style={styles.errorText}>{status}</Text>}

                  <View style={styles.modalButtons}>
                    <Button 
                      title="Cancel" 
                      onPress={() => setIsModalVisible(false)} 
                      color="gray" 
                      disabled={isSubmitting} 
                      accessibilityLabel="Cancel Add/Edit Guest Button" 
                    />
                    <View style={styles.modalButtonWithLoading}>
                        <Button 
                            title={isSubmitting ? 'Saving...' : (editingGuest ? 'Save Changes' : 'Add Guest')} 
                            onPress={handleSubmit} 
                            disabled={isSubmitting} 
                            accessibilityLabel={editingGuest ? 'Save Guest Changes Button' : 'Add Guest Button'}
                        />
                        {isSubmitting && <ActivityIndicator size="small" color="#0000ff" style={styles.activityIndicator} />}
                    </View>
                  </View>
                </View>
              </ScrollView>
            )}
          </Formik>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 10,
  },
  title: {
      fontSize: 20,
      fontWeight: 'bold',
      marginBottom: 15,
      textAlign: 'center',
  },
  guestItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
    padding: 15,
    marginBottom: 10,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#eee',
  },
  guestInfo: {
      flex: 1,
      marginRight: 10,
  },
  guestName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  guestActions: {
      flexDirection: 'row',
      alignItems: 'center',
  },
  deleteButton: {
      marginLeft: 10,
      padding: 5,
  },
  deleteButtonText: {
      color: 'red',
      fontSize: 18,
      fontWeight: 'bold',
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
  modalCenteredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalView: {
    margin: 20,
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 35,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    width: '90%',
  },
  modalTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      marginBottom: 15,
  },
  input: {
    height: 40,
    borderColor: 'gray',
    borderWidth: 1,
    marginBottom: 12,
    paddingHorizontal: 10,
    borderRadius: 5,
    width: '100%',
  },
  modalButtons: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginTop: 20,
      width: '100%',
  },
  label: {
      fontSize: 14,
      marginBottom: 5,
      fontWeight: '500',
      alignSelf: 'flex-start',
  },
  pickerContainer: {
    borderColor: 'gray',
    borderWidth: 1,
    borderRadius: 5,
    marginBottom: 12,
    backgroundColor: 'white',
    width: '100%', 
    height: 50, 
    justifyContent: 'center',
  },
  picker: {
      height: 50,
  },
  inputError: {
    borderColor: 'red',
  },
  errorTextInline: {
    color: 'red',
    marginBottom: 10,
    fontSize: 12,
    marginLeft: 2,
  },
  modalScrollViewContainer: {
      flexGrow: 1,
      justifyContent: 'center',
      width: '100%',
  },
  modalButtonWithLoading: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center', 
  },
  activityIndicator: {
    marginLeft: 10, 
  },
});

export default GuestListScreen; 