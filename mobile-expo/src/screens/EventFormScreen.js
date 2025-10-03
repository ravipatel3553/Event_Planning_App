import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  Button,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Platform,
  TouchableOpacity,
  Switch,
  Image,
  Modal,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as eventService from '../services/eventService';
import DateTimePicker from '@react-native-community/datetimepicker'; // For date/time pickers
import { Picker } from '@react-native-picker/picker'; // Import Picker
import { Formik } from 'formik'; // Import Formik
import * as Yup from 'yup'; // Import Yup
import * as Calendar from 'expo-calendar';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import api from '../services/api';
import * as Location from 'expo-location';
import { useEvents } from '../contexts/EventContext';
import MapView, { Marker } from 'react-native-maps';

// Local helper to format a Date object as HH:MM for display
const formatTime = (date) => {
  if (!date) return '';
  const d = date instanceof Date ? date : new Date(date);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
};

// Consider using a Picker library for dropdowns (e.g., @react-native-picker/picker)
// For simplicity here, we'll use TextInputs for category/privacy/recurring

// Validation Schema using Yup
const EventSchema = Yup.object().shape({
  name: Yup.string().required('Event name is required'),
  date: Yup.date().required('Date is required').nullable(),
  startTime: Yup.date().required('Start time is required').nullable(),
  endTime: Yup.date()
    .nullable()
    .when(
        'startTime',
        (startTime, schema) => startTime && schema.min(startTime, 'End time must be after start time')
    ),
  location: Yup.string(),
  description: Yup.string(),
  hostNames: Yup.string(), // Keep as string for input, validation can be added
  category: Yup.string(),
  privacy: Yup.string(),
  recurring: Yup.string(),
});

const EventFormScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const eventId = route.params?.eventId; // Check if eventId is passed for editing
  const isEditMode = Boolean(eventId);
  const { upsertEvent } = useEvents();

  // State remains for UI control (pickers) and initial data loading
  const [initialValues, setInitialValues] = useState({
    name: '',
    date: new Date(),
    startTime: new Date(),
    endTime: null,
    location: '',
    description: '',
    hostNames: '',
    category: 'Other',
    privacy: 'Private',
    recurring: 'None',
    coverImageUrl: '',
    syncCalendar: true,
    latitude: null,
    longitude: null,
    createRecurrence: false,
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(isEditMode); // Loading state for initial fetch
  const [fetchError, setFetchError] = useState(null); // Error state for initial fetch
  const [mapOpen, setMapOpen] = useState(false);

  // Constants for Picker items
  const categories = ['Birthday', 'Wedding', 'Conference', 'Party', 'Meeting', 'Other'];
  const privacyOptions = ['Private', 'Public'];
  const recurringOptions = ['None', 'Weekly', 'Monthly', 'Annually'];

  // Effect to fetch event data when in edit mode
  useEffect(() => {
    if (isEditMode && eventId) { // Ensure eventId is present
      const fetchEventData = async () => {
        setIsLoadingData(true);
        setFetchError(null);
        try {
          const response = await eventService.getEventById(eventId);
          const event = response?.event || response?.data?.event;
          if (event) {
            const dt = event.dateTime ? new Date(event.dateTime) : new Date();
            // Fallback: split times from dateTime for form controls
            const startTimeDate = dt;
            const endTimeDate = event.endTime ? new Date(event.endTime) : null;

            setInitialValues({
              name: event.name || '',
              date: dt,
              startTime: startTimeDate,
              endTime: endTimeDate,
              location: event.location?.address || '',
              description: event.description || '',
              hostNames: Array.isArray(event.hostNames) ? event.hostNames.join(', ') : '',
              category: event.category || 'Other',
              privacy: event.privacy || 'Private',
              recurring: event.recurring || 'None',
              coverImageUrl: event.coverImageUrl || '',
              syncCalendar: event.syncCalendar || true,
              latitude: event.location?.latitude ?? null,
              longitude: event.location?.longitude ?? null,
              createRecurrence: false,
            });
          } else {
            setFetchError('Failed to fetch event data');
          }
        } catch (err) {
          setFetchError(err.message || 'An error occurred fetching event data.');
        } finally {
          setIsLoadingData(false);
        }
      };
      fetchEventData();
    }
  }, [eventId, isEditMode]);

  // Handle form submission (Create or Update) using Formik's onSubmit
  const handleFormSubmit = async (values, { setSubmitting, setStatus }) => {
    setStatus(null); // Clear previous submission errors

    // Prepare data payload for API aligned to backend schema
    const dateOnly = values.date instanceof Date ? values.date : new Date(values.date);
    const start = values.startTime instanceof Date ? values.startTime : new Date(values.startTime);
    const composedDateTime = new Date(
      dateOnly.getFullYear(),
      dateOnly.getMonth(),
      dateOnly.getDate(),
      start.getHours(),
      start.getMinutes(),
      0,
      0
    );

    let composedEnd = null;
    if (values.endTime) {
      const end = values.endTime instanceof Date ? values.endTime : new Date(values.endTime);
      composedEnd = new Date(
        dateOnly.getFullYear(),
        dateOnly.getMonth(),
        dateOnly.getDate(),
        end.getHours(),
        end.getMinutes(),
        0,
        0
      );
    }

    const eventData = {
      name: values.name,
      dateTime: composedDateTime.toISOString(),
      endTime: composedEnd ? composedEnd.toISOString() : undefined,
      location: { address: values.location, latitude: values.latitude ?? undefined, longitude: values.longitude ?? undefined },
      description: values.description,
      category: values.category,
      privacy: values.privacy,
      recurring: values.recurring,
      hostNames: values.hostNames
        ? values.hostNames.split(',').map((s) => s.trim()).filter(Boolean)
        : [],
      coverImageUrl: values.coverImageUrl || undefined,
      syncCalendar: values.syncCalendar,
    };

    try {
      let response;
      if (isEditMode) {
        response = await eventService.updateEvent(eventId, eventData);
      } else {
        response = await eventService.createEvent(eventData);
      }

      const createdOrUpdated = response?.event || response?.data?.event;
      if (createdOrUpdated) {
        // Optimistically update EventContext list
        try { upsertEvent(createdOrUpdated); } catch {}
        if (!isEditMode && values.createRecurrence && values.recurring && values.recurring !== 'None') {
          const future = computeNextOccurrences(composedDateTime, values.recurring, 2);
          await duplicateFutureOccurrences(eventData, future);
        }
        Alert.alert('Success', `Event ${isEditMode ? 'updated' : 'created'} successfully`);
        navigation.goBack();
        if (createdOrUpdated && values.syncCalendar) {
          try {
            const { status } = await Calendar.requestCalendarPermissionsAsync();
            if (status === 'granted') {
              const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
              const defaultCal = calendars.find((c) => c.allowsModifications) || calendars[0];
              const start = composedDateTime;
              const end = composedEnd || new Date(start.getTime() + 60 * 60 * 1000);
              await Calendar.createEventAsync(defaultCal.id, {
                title: values.name,
                startDate: start,
                endDate: end,
                location: values.location,
                notes: values.description,
              });
            }
          } catch {}
        }
      } else {
        setStatus(response?.message || `Failed to ${isEditMode ? 'update' : 'create'} event`);
      }
    } catch (err) {
      setStatus(err.message || `An error occurred while ${isEditMode ? 'updating' : 'creating'} the event.`);
    } finally {
      setSubmitting(false); // Ensure submitting state is reset
    }
  };

  const pickCoverImage = async (setFieldValue) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission required', 'Media library access is needed.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });
    if (result.canceled || !result.assets || !result.assets[0]) return;
    const asset = result.assets[0];
    // Basic type/size validation
    if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
      Alert.alert('Too large', 'Please choose an image under 5MB.');
      return;
    }
    try {
      // Compress/resize before upload
      const manip = await ImageManipulator.manipulateAsync(asset.uri, [{ resize: { width: 1200 } }], { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG });
      const form = new FormData();
      // @ts-ignore
      form.append('file', { uri: manip.uri, name: 'cover.jpg', type: 'image/jpeg' });
      const res = await api.post('/media/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      const url = res.data?.url;
      if (url) setFieldValue('coverImageUrl', url);
    } catch (e) {
      Alert.alert('Upload failed', e.message || 'Could not upload image');
    }
  };

  const removeCoverImage = (setFieldValue) => {
    setFieldValue('coverImageUrl', '');
  };

  const computeNextOccurrences = (startDate, recurring, count = 2) => {
    const results = [];
    let base = new Date(startDate);
    for (let i = 1; i <= count; i++) {
      const d = new Date(base);
      if (recurring === 'Weekly') d.setDate(d.getDate() + 7 * i);
      else if (recurring === 'Monthly') d.setMonth(d.getMonth() + i);
      else if (recurring === 'Annually') d.setFullYear(d.getFullYear() + i);
      else break;
      results.push(d);
    }
    return results;
  };

  const duplicateFutureOccurrences = async (baseEventPayload, occurrences) => {
    for (const dt of occurrences) {
      const payload = { ...baseEventPayload, dateTime: dt.toISOString() };
      if (baseEventPayload.endTime) {
        const start0 = new Date(baseEventPayload.dateTime);
        const end0 = new Date(baseEventPayload.endTime);
        const deltaMs = end0.getTime() - start0.getTime();
        const endNew = new Date(dt.getTime() + deltaMs);
        payload.endTime = endNew.toISOString();
      }
      try { await eventService.createEvent(payload); } catch {}
    }
  };

  const geocodeAddress = async (address, setFieldValue) => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const results = await Location.geocodeAsync(address);
      if (results && results[0]) {
        setFieldValue('latitude', results[0].latitude);
        setFieldValue('longitude', results[0].longitude);
        Alert.alert('Location set', 'Coordinates added from address');
      }
    } catch {}
  };

  // Loading state for initial data fetch
  if (isLoadingData) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#0000ff" /></View>;
  }

  // Show error if loading failed in edit mode
  if (isEditMode && fetchError) {
      return (
          <View style={styles.centered}>
              <Text style={styles.errorText}>{fetchError}</Text>
              <Button title="Go Back" onPress={() => navigation.goBack()} />
          </View>
      );
  }

  return (
    <Formik
      initialValues={initialValues}
      validationSchema={EventSchema}
      onSubmit={handleFormSubmit}
      enableReinitialize // Important for edit mode: reinitializes form when initialValues change
    >
      {({ handleChange, handleBlur, handleSubmit, values, errors, touched, isSubmitting, setFieldValue, status, submitCount }) => (
        <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>{isEditMode ? 'Edit Event' : 'Create Event'}</Text>

          {/* Event Name */}
          <Text style={styles.label}>Event Name *</Text>
          <TextInput
            style={[styles.input, touched.name && errors.name ? styles.inputError : null]}
            value={values.name}
            onChangeText={handleChange('name')}
            onBlur={handleBlur('name')}
            placeholder="e.g., Team Building Workshop"
          />
          {(touched.name || submitCount > 0) && errors.name && <Text style={styles.errorTextInline}>{errors.name}</Text>}

          {/* Date Picker */}
          <Text style={styles.label}>Date *</Text>
          <TouchableOpacity onPress={() => setShowDatePicker(true)} style={[styles.dateDisplay, touched.date && errors.date ? styles.inputError : null]}>
              <Text>{values.date.toLocaleDateString()}</Text>
          </TouchableOpacity>
          {touched.date && errors.date && <Text style={styles.errorTextInline}>{errors.date}</Text>}
          {showDatePicker && (
              <DateTimePicker
                value={values.date}
                mode="date"
                onChange={(event, selectedDate) => {
                    setShowDatePicker(Platform.OS === 'ios');
                    if (selectedDate) {
                        setFieldValue('date', selectedDate);
                    }
                }}
              />
          )}

          {/* Start Time Picker */}
          <Text style={styles.label}>Start Time *</Text>
          <TouchableOpacity onPress={() => setShowStartTimePicker(true)} style={[styles.dateDisplay, touched.startTime && errors.startTime ? styles.inputError : null]}>
              <Text>{formatTime(values.startTime) || 'Select Start Time'}</Text>
          </TouchableOpacity>
          {touched.startTime && errors.startTime && <Text style={styles.errorTextInline}>{errors.startTime}</Text>}
          {showStartTimePicker && (
            <DateTimePicker
              value={values.startTime}
              mode="time"
              is24Hour={true}
              display="default"
              onChange={(event, selectedTime) => {
                  setShowStartTimePicker(Platform.OS === 'ios');
                  if (selectedTime) {
                    setFieldValue('startTime', selectedTime);
                  }
              }}
            />
          )}

          {/* End Time Picker */}
          <Text style={styles.label}>End Time</Text>
          <TouchableOpacity onPress={() => setShowEndTimePicker(true)} style={[styles.dateDisplay, touched.endTime && errors.endTime ? styles.inputError : null]}>
              <Text>{formatTime(values.endTime) || 'Select End Time (Optional)'}</Text>
          </TouchableOpacity>
          {touched.endTime && errors.endTime && <Text style={styles.errorTextInline}>{errors.endTime}</Text>}
          {showEndTimePicker && (
            <DateTimePicker
              value={values.endTime || new Date()} // Picker needs a valid date
              mode="time"
              is24Hour={true}
              display="default"
              onChange={(event, selectedTime) => {
                  setShowEndTimePicker(Platform.OS === 'ios');
                  // Allow clearing end time by setting it back to null if necessary? Or handle in validation/logic
                  setFieldValue('endTime', selectedTime || null);
              }}
            />
          )}

          {/* Location */}
          <Text style={styles.label}>Location</Text>
          <TextInput
            style={styles.input}
            value={values.location}
            onChangeText={handleChange('location')}
            onBlur={handleBlur('location')}
            placeholder="e.g., Conference Room A / Online"
          />
          {touched.location && errors.location && <Text style={styles.errorTextInline}>{errors.location}</Text>}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
            <Button title="Geocode" onPress={() => geocodeAddress(values.location, setFieldValue)} />
          </View>
          {values.latitude && values.longitude ? (
            <View style={{ height: 150, marginBottom: 8 }}>
              <MapView style={{ flex:1 }} pointerEvents="none" initialRegion={{ latitude: values.latitude, longitude: values.longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }}>
                <Marker coordinate={{ latitude: values.latitude, longitude: values.longitude }} />
              </MapView>
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
            <Button title="Pick on map" onPress={() => setMapOpen(true)} />
          </View>

          <Modal visible={mapOpen} transparent={false} onRequestClose={() => setMapOpen(false)}>
            <View style={{ flex:1 }}>
              <MapView style={{ flex:1 }} initialRegion={{ latitude: values.latitude || 37.78825, longitude: values.longitude || -122.4324, latitudeDelta: 0.01, longitudeDelta: 0.01 }} onPress={(e) => { const { latitude, longitude } = e.nativeEvent.coordinate; setFieldValue('latitude', latitude); setFieldValue('longitude', longitude); }}>
                {values.latitude && values.longitude ? <Marker coordinate={{ latitude: values.latitude, longitude: values.longitude }} /> : null}
              </MapView>
              <View style={{ padding: 10 }}>
                <Button title="Done" onPress={() => setMapOpen(false)} />
              </View>
            </View>
          </Modal>


          {/* Description */}
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={values.description}
            onChangeText={handleChange('description')}
            onBlur={handleBlur('description')}
            placeholder="Event details, agenda, notes..."
            multiline
            numberOfLines={4}
          />
          {touched.description && errors.description && <Text style={styles.errorTextInline}>{errors.description}</Text>}


          {/* Cover Image URL */}
          <Text style={styles.label}>Cover Image URL</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
            <Button title="Pick Image" onPress={() => pickCoverImage(setFieldValue)} accessibilityLabel="Pick cover image" />
            {values.coverImageUrl ? (
              <Button title="Remove Image" color="#a00" onPress={() => removeCoverImage(setFieldValue)} accessibilityLabel="Remove cover image" />
            ) : null}
          </View>
          <TextInput
            style={styles.input}
            value={values.coverImageUrl}
            onChangeText={handleChange('coverImageUrl')}
            onBlur={handleBlur('coverImageUrl')}
            placeholder="https://example.com/image.jpg"
            autoCapitalize="none"
          />

          {/* Host Names */}
          <Text style={styles.label}>Host Names (comma-separated)</Text>
          <TextInput
            style={styles.input}
            value={values.hostNames}
            onChangeText={handleChange('hostNames')}
            onBlur={handleBlur('hostNames')}
            placeholder="e.g., Jane Doe, John Smith"
          />
          {touched.hostNames && errors.hostNames && <Text style={styles.errorTextInline}>{errors.hostNames}</Text>}


          {/* Category Picker */}
          <Text style={styles.label}>Category</Text>
          <View style={[styles.pickerContainer, touched.category && errors.category ? styles.inputError : null]}>
              <Picker
                  selectedValue={values.category}
                  onValueChange={(itemValue) => setFieldValue('category', itemValue)}
                  style={styles.picker}
                  mode="dropdown">
                  {categories.map(cat => <Picker.Item key={cat} label={cat} value={cat} />)}
              </Picker>
          </View>
          {touched.category && errors.category && <Text style={styles.errorTextInline}>{errors.category}</Text>}

          {/* Privacy Picker */}
          <Text style={styles.label}>Privacy</Text>
          <View style={[styles.pickerContainer, touched.privacy && errors.privacy ? styles.inputError : null]}>
              <Picker
                  selectedValue={values.privacy}
                  onValueChange={(itemValue) => setFieldValue('privacy', itemValue)}
                  style={styles.picker}
                  mode="dropdown">
                  {privacyOptions.map(opt => <Picker.Item key={opt} label={opt} value={opt} />)}
              </Picker>
          </View>
           {touched.privacy && errors.privacy && <Text style={styles.errorTextInline}>{errors.privacy}</Text>}


          {/* Recurring Picker */}
          <Text style={styles.label}>Recurring</Text>
          <View style={[styles.pickerContainer, touched.recurring && errors.recurring ? styles.inputError : null]}>
              <Picker
                  selectedValue={values.recurring}
                  onValueChange={(itemValue) => setFieldValue('recurring', itemValue)}
                  style={styles.picker}
                  mode="dropdown">
                  {recurringOptions.map(opt => <Picker.Item key={opt} label={opt} value={opt} />)}
              </Picker>
          </View>
          {touched.recurring && errors.recurring && <Text style={styles.errorTextInline}>{errors.recurring}</Text>}

          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
            <Text style={{ marginRight: 10 }}>Sync to device calendar</Text>
            <Switch value={values.syncCalendar} onValueChange={(v) => setFieldValue('syncCalendar', v)} />
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
            <Text style={{ marginRight: 10 }}>Create future occurrences</Text>
            <Switch value={values.createRecurrence} onValueChange={(v) => setFieldValue('createRecurrence', v)} />
          </View>

          {values.recurring !== 'None' && (
            <View style={{ marginTop: 8 }}>
              <Text style={{ fontWeight:'600' }}>Upcoming (preview):</Text>
              {computeNextOccurrences(values.startTime, values.recurring, 2).map((d, idx) => (
                <Text key={idx}>{d.toLocaleString()}</Text>
              ))}
            </View>
          )}

          {/* General Submission Error */}
          {status && <Text style={styles.errorText}>{status}</Text>}

          {/* Submit Button */}
          <View style={styles.buttonContainer}>
            <Button
                title={isSubmitting ? 'Saving...' : (isEditMode ? 'Update Event' : 'Create Event')}
                onPress={handleSubmit}
                accessibilityLabel="Submit Event Button"
                testID="submitEventButton"
                disabled={isSubmitting}
            />
            {isSubmitting && <ActivityIndicator size="small" color="#0000ff" style={styles.activityIndicator} />}
          </View>
        </ScrollView>
      )}
    </Formik>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 15,
    backgroundColor: '#f8f9fa', // Light background for the form area
  },
  centered: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
      backgroundColor: '#f8f9fa',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: '#343a40', // Darker title
  },
  label: {
    fontSize: 16,
    marginBottom: 5,
    fontWeight: '500',
    color: '#495057', // Slightly muted label color
  },
  input: {
    height: 45, // Slightly taller inputs
    borderColor: '#ced4da', // Lighter border
    borderWidth: 1,
    marginBottom: 5, // Reduced margin, error text will add space
    paddingHorizontal: 10,
    borderRadius: 5,
    backgroundColor: 'white',
    fontSize: 16,
  },
  inputError: {
    borderColor: 'red', // Highlight error fields
  },
  textArea: {
      height: 100,
      textAlignVertical: 'top',
  },
  dateDisplay: {
      height: 45, // Match input height
      borderColor: '#ced4da',
      borderWidth: 1,
      marginBottom: 5, // Reduced margin
      paddingHorizontal: 10,
      borderRadius: 5,
      justifyContent: 'center',
      backgroundColor: 'white',
  },
  errorText: { // For general submission errors
    color: 'red',
    marginTop: 10, // Add margin top instead of bottom for inputs
    marginBottom: 10,
    textAlign: 'center',
    fontSize: 14,
  },
  errorTextInline: { // For inline field errors
    color: 'red',
    marginBottom: 15, // Space below the error message
    fontSize: 12,
    marginLeft: 2, // Slight indent
  },
  pickerContainer: {
    borderColor: '#ced4da',
    borderWidth: 1,
    borderRadius: 5,
    marginBottom: 5, // Reduced margin
    backgroundColor: 'white',
    height: 50, // Adjust height as needed
    justifyContent: 'center',
  },
  picker: {
      height: 50,
  },
  buttonContainer: { // Style button container for activity indicator placement
    marginTop: 20, // Add space above the button
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center', // Center button if needed, or adjust as per design
    position: 'relative', // Needed for absolute positioning of indicator
    paddingBottom: 20, // Add padding at the bottom of the scroll view
  },
  activityIndicator: {
    marginLeft: 10, // Space between button text and indicator
    // position: 'absolute', // Alternative: position indicator absolutely
    // right: 10,
  },
});

export default EventFormScreen; 