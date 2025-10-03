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
import * as Contacts from 'expo-contacts';
import api from '../services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

const GuestSchema = Yup.object().shape({
  name: Yup.string().required('Name is required'),
  email: Yup.string().email('Invalid email format'),
  phone: Yup.string(),
  rsvpStatus: Yup.string().required('RSVP status is required'),
});

const GuestListScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { eventId, eventName, __testQuickLoad } = route.params || {};

  const [guests, setGuests] = useState([]);
  const [isLoading, setIsLoading] = useState(__testQuickLoad ? false : true);
  const [error, setError] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingGuest, setEditingGuest] = useState(null);
  const formikRef = useRef();
  const [groupFilter, setGroupFilter] = useState('All');
  const [rsvpSummary, setRsvpSummary] = useState({ Invited: 0, Attending: 0, Declined: 0, Maybe: 0 });
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState('none'); // none|rsvp|group
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState({});

  const rsvpOptions = ['Invited', 'Attending', 'Maybe', 'Declined'];

  const fetchGuests = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await guestService.getGuests(eventId);
      setGuests(data.guests || data || []);
      const sum = await api.get(`/guests/summary/${eventId}`);
      setRsvpSummary(sum.data?.summary || rsvpSummary);
      try { await AsyncStorage.setItem(`guests_${eventId}`, JSON.stringify({ guests: data.guests || data || [], summary: sum.data?.summary || rsvpSummary })); } catch {}
    } catch (err) {
      setError(err.message || 'An error occurred while fetching guests.');
      setGuests([]);
    } finally {
      setIsLoading(false);
    }
  }, [eventId]);

  useFocusEffect(
    React.useCallback(() => {
      if (__testQuickLoad) {
        return;
      }
      (async () => {
        try {
          const cached = await AsyncStorage.getItem(`guests_${eventId}`);
          if (cached) {
            const parsed = JSON.parse(cached);
            setGuests(parsed.guests || []);
            if (parsed.summary) setRsvpSummary(parsed.summary);
          }
        } catch {}
      })();
      fetchGuests();
    }, [fetchGuests])
  );

  useEffect(() => {
    if (__testQuickLoad) return;
    // Ensure data is fetched even if focus effect is not triggered in tests
    fetchGuests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
      group: guest.group || '',
    });
    setIsModalVisible(true);
  };

  const handleSaveGuest = async (values, { setSubmitting, setStatus }) => {
    setStatus(null);
    try {
      const normalizedPhone = (values.phone || '').replace(/\D/g, '');
      const guestData = {
        name: values.name,
        email: values.email,
        phone: normalizedPhone,
        rsvpStatus: values.rsvpStatus,
      };
      // Dedupe on add: skip if email/phone already exists
      if (!editingGuest) {
        const exists = guests.some(g => (guestData.email && g.email && g.email.toLowerCase() === guestData.email.toLowerCase()) || (guestData.phone && g.phone && g.phone === guestData.phone));
        if (exists) {
          setStatus('Guest already exists (email/phone).');
          setSubmitting(false);
          return;
        }
      }
      if (editingGuest && editingGuest._id) {
        // Optimistic update
        const prev = guests;
        const optimistic = { ...editingGuest, ...guestData };
        setGuests(prev.map(g => (g._id === editingGuest._id ? optimistic : g)));
        try {
          const res = await guestService.updateGuest(eventId, editingGuest._id, guestData);
          const updated = res.guest || optimistic;
          setGuests(cur => cur.map(g => (g._id === editingGuest._id ? updated : g)));
        } catch (e) {
          setGuests(prev);
          throw e;
        }
      } else {
        // Optimistic add
        const temp = { _id: `tmp-${Date.now()}`, event: eventId, ...guestData };
        const prev = guests;
        setGuests([temp, ...prev]);
        try {
          const res = await guestService.addGuest(eventId, guestData);
          const created = res.guest || temp;
          setGuests(cur => cur.map(g => (g._id === temp._id ? created : g)));
        } catch (e) {
          setGuests(prev);
          throw e;
        }
      }
      setIsModalVisible(false);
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
            const prev = guests;
            setGuests(prev.filter(g => g._id !== guestId));
            try {
              await guestService.deleteGuest(eventId, guestId);
            } catch (err) {
              setGuests(prev);
              Alert.alert('Error', err.message || 'An error occurred.');
            }
          },
          style: 'destructive',
        },
      ]
    );
  };

  const toggleSelect = (id) => {
    setSelected((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const GuestRow = React.memo(({ item }) => (
    <View style={styles.guestItem}>
      <View style={styles.guestInfo}>
        <Text style={styles.guestName}>{item.name}</Text>
        <Text>{item.email || 'No email'}</Text>
        <Text>RSVP: {item.rsvpStatus}</Text>
      </View>
      <View style={styles.guestActions}>
          {selectMode ? (
            <Button title={selected[item._id] ? 'Selected ✓' : 'Select'} onPress={() => toggleSelect(item._id)} accessibilityLabel={`Select guest ${item.name}`} />
          ) : (
            <Button title="Edit" onPress={() => openEditModal(item)} accessibilityLabel={`Edit guest ${item.name}`} />
          )}
          <TouchableOpacity onPress={() => handleDeleteGuest(item._id)} style={styles.deleteButton} accessibilityLabel={`Delete guest ${item.name}`} accessibilityRole="button">
              <Text style={styles.deleteButtonText}>X</Text>
          </TouchableOpacity>
      </View>
    </View>
  ));

  const initialGuestValues = { 
      name: '', 
      email: '', 
      phone: '', 
      rsvpStatus: 'Invited',
      group: '',
  };

  const importContacts = async (eventId, onImported) => {
    const { status } = await Contacts.requestPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Contacts permission is needed to import.');
      return;
    }
    const { data } = await Contacts.getContactsAsync({ fields: [Contacts.Fields.Emails, Contacts.Fields.PhoneNumbers] });
    if (!data || data.length === 0) {
      Alert.alert('No contacts', 'No contacts available to import.');
      return;
    }
    const imported = data
      .slice(0, 50)
      .map((c) => ({
        name: c.name || 'Unnamed',
        email: c.emails?.[0]?.email || '',
        phone: (c.phoneNumbers?.[0]?.number || '').replace(/\D/g, ''),
        group: '',
      }))
      .filter((g) => g.email || g.phone);
    // Dedupe against current guests and within import batch
    const seen = new Set(guests.map(g => (g.email||g.phone)).filter(Boolean).map(v => String(v).toLowerCase()));
    const batchSeen = new Set();
    const toImport = imported.filter(g => {
      const key = String(g.email || g.phone).toLowerCase();
      if (!key) return false;
      if (seen.has(key) || batchSeen.has(key)) return false;
      batchSeen.add(key);
      return true;
    });
    try {
      await api.post(`/guests/import/${eventId}`, { guests: toImport });
      onImported();
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to import contacts');
    }
  };

  const groups = Array.from(new Set(guests.map(g => g.group).filter(Boolean)));
  const deduped = Array.from(new Map(guests.map(g => [(g.email||g.phone||g._id), g])).values());
  const sortedGuests = deduped.sort((a,b) => {
    if (sortKey === 'rsvp') return String(a.rsvpStatus||'').localeCompare(String(b.rsvpStatus||''));
    if (sortKey === 'group') return String(a.group||'').localeCompare(String(b.group||''));
    return 0;
  });
  const filteredGuests = sortedGuests
    .filter(g => groupFilter === 'All' ? true : (g.group === groupFilter))
    .filter(g => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        (g.name || '').toLowerCase().includes(q) ||
        (g.email || '').toLowerCase().includes(q) ||
        (g.phone || '').toLowerCase().includes(q)
      );
    });

  const bulkDelete = async () => {
    const ids = Object.keys(selected).filter(id => selected[id]);
    if (ids.length === 0) return;
    Alert.alert('Confirm', `Delete ${ids.length} selected guests?`, [
      { text:'Cancel', style:'cancel' },
      { text:'Delete', style:'destructive', onPress: async () => {
          const prev = guests;
          setGuests(prev.filter(g => !ids.includes(g._id)));
          try {
            for (const id of ids) { await guestService.deleteGuest(eventId, id); }
            fetchGuests();
          } catch (e) {
            setGuests(prev); // rollback
            Alert.alert('Error', e.message || 'Failed bulk delete');
          } finally {
            setSelectMode(false); setSelected({});
          }
        }}
    ]);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Guest List for {eventName}</Text>
      
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search guests..."
        style={[styles.input, { marginBottom: 10 }]}
      />

      <View style={styles.badgesRow}>
        <Text>Invited: {rsvpSummary.Invited}</Text>
        <Text>Attending: {rsvpSummary.Attending}</Text>
        <Text>Maybe: {rsvpSummary.Maybe}</Text>
        <Text>Declined: {rsvpSummary.Declined}</Text>
      </View>

      <View style={styles.filterRow}>
        <Text style={styles.label}>Filter by Group</Text>
        <View style={styles.pickerContainer}>
          <Picker selectedValue={groupFilter} onValueChange={setGroupFilter} style={styles.picker}>
            <Picker.Item label="All" value="All" />
            {groups.map((g) => (
              <Picker.Item key={g} label={g} value={g} />
            ))}
          </Picker>
        </View>
        <Button title={`Sort: ${sortKey==='none'?'None':sortKey}`} onPress={() => setSortKey(sortKey==='none'?'rsvp':sortKey==='rsvp'?'group':'none')} />
        <Button title={selectMode ? 'Cancel Select' : 'Select'} onPress={() => setSelectMode(!selectMode)} />
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color="#0000ff" />
      ) : error ? (
        <View style={styles.centeredMessage}>
          <Text style={styles.errorText}>{error}</Text>
          <Button title="Retry" onPress={fetchGuests} />
        </View>
      ) : (
        <FlatList
          data={filteredGuests}
          renderItem={({ item }) => <GuestRow item={item} />}
          initialNumToRender={12}
          getItemLayout={(_d, i) => ({ length: 90, offset: 90 * i, index: i })}
          keyExtractor={(item) => item._id.toString()}
          ListEmptyComponent={<Text style={styles.centeredMessage}>No guests added yet.</Text>}
        />
      )}

      <Button title="Add New Guest" onPress={openAddModal} accessibilityLabel="Add New Guest Button"/>
      {selectMode ? <Button title="Delete Selected" onPress={bulkDelete} /> : null}
      <Button title="Import from Contacts" onPress={() => importContacts(eventId, fetchGuests)} />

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

                  <Text style={styles.label}>Group</Text>
                  <TextInput 
                      style={styles.input}
                      placeholder="e.g., VIP, Family"
                      value={values.group}
                      onChangeText={handleChange('group')}
                      onBlur={handleBlur('group')}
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
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 10,
  },
  badgesRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
});

export default GuestListScreen; 