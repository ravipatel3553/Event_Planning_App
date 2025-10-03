import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, Alert } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import * as profileService from '../services/profileService';

const ProfileScreen = () => {
  const { user, logout } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [photoUrl, setPhotoUrl] = useState(user?.photoUrl || '');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    try {
      setSaving(true);
      await profileService.updateProfile({ name, photoUrl });
      Alert.alert('Saved', 'Profile updated');
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Profile</Text>
      <Text style={styles.label}>Name</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} accessibilityLabel="Profile name input" />
      <Text style={styles.helper}>Full name as it will appear in invitations.</Text>
      <Text style={styles.label}>Photo URL</Text>
      <TextInput style={styles.input} value={photoUrl} onChangeText={setPhotoUrl} accessibilityLabel="Profile photo URL" />
      <Text style={styles.helper}>Link to your profile picture (optional).</Text>
      <Button title={saving ? 'Saving...' : 'Save'} onPress={save} disabled={saving} accessibilityLabel="Save profile" />
      <View style={{ height: 16 }} />
      <Button title="Sign Out" color="red" onPress={logout} accessibilityLabel="Sign out" />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 16 },
  label: { marginTop: 12, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#555', borderRadius: 6, paddingHorizontal: 10, height: 44, backgroundColor: '#fff' },
  helper: { color: '#6c757d', fontSize: 12, marginTop: -2 },
});

export default ProfileScreen;
