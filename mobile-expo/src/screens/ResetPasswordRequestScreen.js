import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, Alert } from 'react-native';
import * as authService from '../services/authService';

const ResetPasswordRequestScreen = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!email) return;
    try {
      setLoading(true);
      await authService.resetRequest(email);
      Alert.alert('Sent', 'If an account exists, a reset email was sent.');
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to request reset');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Reset Password</Text>
      <Text style={styles.label}>Email</Text>
      <TextInput value={email} onChangeText={setEmail} style={styles.input} keyboardType="email-address" autoCapitalize="none" accessibilityLabel="Reset email input" />
      <Text style={styles.helper}>We’ll send a reset link to this address.</Text>
      <Button title={loading ? 'Sending...' : 'Send Reset Link'} onPress={submit} disabled={loading} accessibilityLabel="Send reset link" />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, justifyContent: 'center' },
  title: { fontSize: 20, fontWeight: 'bold', textAlign: 'center', marginBottom: 16 },
  label: { marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#555', borderRadius: 6, paddingHorizontal: 10, height: 44, marginBottom: 6, backgroundColor: '#fff' },
  helper: { color: '#6c757d', fontSize: 12, marginBottom: 12 },
});

export default ResetPasswordRequestScreen;
