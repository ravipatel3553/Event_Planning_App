import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, Alert } from 'react-native';
import * as authService from '../services/authService';

const ResetPasswordConfirmScreen = () => {
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!token || !password) return;
    try {
      setLoading(true);
      await authService.resetConfirm(token, password);
      Alert.alert('Success', 'Password updated. You can now log in.');
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Set New Password</Text>
      <Text style={styles.label}>Reset Token</Text>
      <TextInput value={token} onChangeText={setToken} style={styles.input} autoCapitalize="none" />
      <Text style={styles.label}>New Password</Text>
      <TextInput value={password} onChangeText={setPassword} style={styles.input} secureTextEntry />
      <Button title={loading ? 'Saving...' : 'Save Password'} onPress={submit} disabled={loading} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, justifyContent: 'center' },
  title: { fontSize: 20, fontWeight: 'bold', textAlign: 'center', marginBottom: 16 },
  label: { marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 6, paddingHorizontal: 10, height: 40, marginBottom: 12 },
});

export default ResetPasswordConfirmScreen;
