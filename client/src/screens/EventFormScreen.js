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
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as eventService from '../services/eventService';
import DateTimePicker from '@react-native-community/datetimepicker'; // For date/time pickers
import { Picker } from '@react-native-picker/picker'; // Import Picker
import { Formik } from 'formik'; // Import Formik
import * as Yup from 'yup'; // Import Yup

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
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(isEditMode); // Loading state for initial fetch
  const [fetchError, setFetchError] = useState(null); // Error state for initial fetch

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
          if (response.success) {
            const event = response.data;
            const dt = event.dateTime ? new Date(event.dateTime) : new Date();
            // Fallback: split times from dateTime for form controls
            const startTimeDate = dt;
            const endTimeDate = null;

            setInitialValues({
              name: event.name,
              date: dt,
              startTime: startTimeDate,
              endTime: endTimeDate,
              location: event.location?.address || '',
              description: event.description || '',
              hostNames: '',
              category: 'Other',
              privacy: 'Private',
              recurring: 'None',
            });
          } else {
            setFetchError(response.message || 'Failed to fetch event data');
          }
        } catch (err) {
          console.error('Fetch Event for Edit Error:', err);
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

    const eventData = {
      name: values.name,
      dateTime: composedDateTime.toISOString(),
      location: { address: values.location },
      description: values.description,
    };

    try {
      let response;
      if (isEditMode) {
        response = await eventService.updateEvent(eventId, eventData);
      } else {
        response = await eventService.createEvent(eventData);
      }

      if (response.success) {
        Alert.alert('Success', `Event ${isEditMode ? 'updated' : 'created'} successfully`);
        navigation.goBack();
      } else {
        setStatus(response.message || `Failed to ${isEditMode ? 'update' : 'create'} event`);
      }
    } catch (err) {
      console.error('Save Event Error:', err);
      setStatus(err.message || `An error occurred while ${isEditMode ? 'updating' : 'creating'} the event.`);
    } finally {
      setSubmitting(false); // Ensure submitting state is reset
    }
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
      {({ handleChange, handleBlur, handleSubmit, values, errors, touched, isSubmitting, setFieldValue, status }) => (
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
          {touched.name && errors.name && <Text style={styles.errorTextInline}>{errors.name}</Text>}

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
                  style={styles.picker}>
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
                  style={styles.picker}>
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
                  style={styles.picker}>
                  {recurringOptions.map(opt => <Picker.Item key={opt} label={opt} value={opt} />)}
              </Picker>
          </View>
          {touched.recurring && errors.recurring && <Text style={styles.errorTextInline}>{errors.recurring}</Text>}


          {/* General Submission Error */}
          {status && <Text style={styles.errorText}>{status}</Text>}

          {/* Submit Button */}
          <View style={styles.buttonContainer}>
            <Button
                title={isSubmitting ? 'Saving...' : (isEditMode ? 'Update Event' : 'Create Event')}
                onPress={handleSubmit}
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