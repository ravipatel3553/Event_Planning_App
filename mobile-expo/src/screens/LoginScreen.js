import React, { useState } from 'react';
import { View, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Text, Input, Button, Icon } from 'react-native-elements';
import { useAuth } from '../contexts/AuthContext';
import { useNavigation } from '@react-navigation/native';
import { Formik } from 'formik';
import * as Yup from 'yup';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import * as authService from '../services/authService';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import * as Crypto from 'expo-crypto';

// Validation Schema
const LoginSchema = Yup.object().shape({
  email: Yup.string().email('Invalid email').required('Email is required'),
  password: Yup.string().required('Password is required'),
});

const LoginScreen = () => {
  const { login, isLoading } = useAuth();
  const navigation = useNavigation();
  const [submitError, setSubmitError] = useState(null);
  const [oauthLoading, setOauthLoading] = useState(false);

  const handleLogin = async (values, { setSubmitting, setStatus }) => {
    setSubmitError(null);
    setStatus(null);
    try {
      await login(values.email, values.password);
    } catch (err) {
      setSubmitError(err.message || 'Login failed. Please check credentials.');
      setStatus({ success: false, message: err.message || 'Login failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  const getGoogleClientId = () => {
    if (process && process.env && process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID) return process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;
    const cfg = (Constants && (Constants.expoConfig || Constants.manifest)) || {};
    const extra = (cfg && cfg.extra) || {};
    return extra.googleClientId || undefined;
  };

  const getFacebookAppId = () => {
    if (process && process.env && process.env.EXPO_PUBLIC_FACEBOOK_APP_ID) return process.env.EXPO_PUBLIC_FACEBOOK_APP_ID;
    const cfg = (Constants && (Constants.expoConfig || Constants.manifest)) || {};
    const extra = (cfg && cfg.extra) || {};
    return extra.facebookAppId || undefined;
  };

  const getPushToken = async () => {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') return undefined;
      const token = (await Notifications.getExpoPushTokenAsync()).data;
      return token;
    } catch {
      return undefined;
    }
  };

  // helper to make random state
  const makeState = async () => {
    try { return await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, String(Date.now() + Math.random())); } catch { return String(Date.now()); }
  };

  const startOAuth = async (provider) => {
    try {
      setOauthLoading(true);
      let expoPushToken = await getPushToken();
      const state = await makeState();
      if (provider === 'google') {
        const clientId = getGoogleClientId();
        if (clientId) {
          const redirectUri = AuthSession.makeRedirectUri({ useProxy: true });
          const authUrl =
            `https://accounts.google.com/o/oauth2/v2/auth` +
            `?response_type=token` +
            `&client_id=${encodeURIComponent(clientId)}` +
            `&redirect_uri=${encodeURIComponent(redirectUri)}` +
            `&scope=${encodeURIComponent('openid profile email')}` +
            `&state=${encodeURIComponent(state)}`;
          const result = await AuthSession.startAsync({ authUrl });
          if (result.type !== 'success' || !result.params?.access_token || result.params?.state !== state) {
            throw new Error('OAuth cancelled or invalid state');
          }
          const token = result.params.access_token;
          const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', { headers: { Authorization: `Bearer ${token}` } });
          if (!profileRes.ok) throw new Error('Profile fetch failed');
          const profile = await profileRes.json();
          const email = profile.email;
          const name = profile.name || profile.given_name || 'Google User';
          const oauthId = profile.id || 'google-id';
          const photoUrl = profile.picture;
          const res = await authService.oauth('google', email, name, oauthId, photoUrl, token, expoPushToken);
          if (!res?.token) throw new Error('OAuth login failed');
          return;
        }
      }
      if (provider === 'facebook') {
        const appId = getFacebookAppId();
        if (appId) {
          const redirectUri = AuthSession.makeRedirectUri({ useProxy: true });
          const authUrl =
            `https://www.facebook.com/v17.0/dialog/oauth` +
            `?response_type=token` +
            `&client_id=${encodeURIComponent(appId)}` +
            `&redirect_uri=${encodeURIComponent(redirectUri)}` +
            `&scope=${encodeURIComponent('public_profile,email')}` +
            `&state=${encodeURIComponent(state)}`;
          const result = await AuthSession.startAsync({ authUrl });
          if (result.type !== 'success' || !result.params?.access_token || result.params?.state !== state) {
            throw new Error('OAuth cancelled or invalid state');
          }
          const token = result.params.access_token;
          const profileRes = await fetch('https://graph.facebook.com/me?fields=id,name,email,picture.type(large)', { headers: { Authorization: `Bearer ${token}` } });
          if (!profileRes.ok) throw new Error('Profile fetch failed');
          const profile = await profileRes.json();
          const email = profile.email || `${profile.id}@facebook.local`;
          const name = profile.name || 'Facebook User';
          const oauthId = profile.id;
          const photoUrl = profile.picture?.data?.url;
          const res = await authService.oauth('facebook', email, name, oauthId, photoUrl, token, expoPushToken);
          if (!res?.token) throw new Error('OAuth login failed');
          return;
        }
      }
      // Fallback mock
      const name = 'OAuth User';
      const email = `${provider}_user@example.com`;
      const oauthId = `${provider}-mock-id`;
      const res = await authService.oauth(provider, email, name, oauthId, undefined, undefined, expoPushToken);
      if (!res?.token) throw new Error('OAuth login failed');
    } catch (e) {
      setSubmitError(e.message || 'OAuth failed');
    } finally {
      setOauthLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text h3 style={styles.title}>Login</Text>
      <Formik
        initialValues={{ email: '', password: '' }}
        validationSchema={LoginSchema}
        onSubmit={handleLogin}
      >
        {({ handleChange, handleBlur, handleSubmit, values, errors, touched, isSubmitting, status, setFieldTouched }) => (
          <>
            <Input
              placeholder="Email"
              leftIcon={{ type: 'font-awesome', name: 'envelope' }}
              value={values.email}
              onChangeText={handleChange('email')}
              onBlur={handleBlur('email')}
              keyboardType="email-address"
              autoCapitalize="none"
              accessibilityLabel="Email Input"
              errorMessage={touched.email && errors.email ? errors.email : undefined}
              inputContainerStyle={styles.inputContainer}
              errorStyle={styles.errorText}
            />

            <Input
              placeholder="Password"
              leftIcon={{ type: 'font-awesome', name: 'lock' }}
              value={values.password}
              onChangeText={handleChange('password')}
              onBlur={handleBlur('password')}
              secureTextEntry
              accessibilityLabel="Password Input"
              errorMessage={touched.password && errors.password ? errors.password : undefined}
              inputContainerStyle={styles.inputContainer}
              errorStyle={styles.errorText}
            />
            
            <Button 
              title="Login"
              onPress={() => { setFieldTouched('email', true, true); setFieldTouched('password', true, true); handleSubmit(); }} 
              loading={isLoading || isSubmitting}
              disabled={isLoading || isSubmitting}
              accessibilityLabel="Login Button"
              testID="loginButton"
              buttonStyle={styles.button}
              containerStyle={styles.buttonContainer}
            />

            <TouchableOpacity onPress={() => navigation.navigate('ResetRequest')} style={{ alignSelf: 'center', marginTop: 10 }}>
              <Text style={{ color: '#007bff' }}>Forgot password?</Text>
            </TouchableOpacity>

            <Text style={styles.orText}>or</Text>
            <View style={styles.oauthRow}>
              <Button
                title="Continue with Google"
                onPress={() => startOAuth('google')}
                loading={oauthLoading}
                disabled={oauthLoading}
                icon={<Icon name="google" type="font-awesome" color="#fff" style={{ marginRight: 8 }} />}
                buttonStyle={[styles.button, { backgroundColor: '#DB4437' }]}
                containerStyle={styles.buttonContainer}
              />
              <Button
                title="Continue with Facebook"
                onPress={() => startOAuth('facebook')}
                loading={oauthLoading}
                disabled={oauthLoading}
                icon={<Icon name="facebook" type="font-awesome" color="#fff" style={{ marginRight: 8 }} />}
                buttonStyle={[styles.button, { backgroundColor: '#1877F2' }]}
                containerStyle={styles.buttonContainer}
              />
            </View>

            {submitError && <Text style={[styles.errorText, styles.submitError]}>{submitError}</Text>}
          </>
        )}
      </Formik>
      
      <View style={styles.switchContainer}>
        <Text style={styles.switchText}>Don't have an account?</Text>
        <Button 
          title="Register" 
          type="clear"
          titleStyle={styles.registerButtonTitle}
          onPress={() => navigation.navigate('Register')} 
          disabled={isLoading}
          accessibilityLabel="Navigate to Registration Screen Button"
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#f8f9fa',
  },
  title: {
    marginBottom: 30,
    textAlign: 'center',
    color: '#343a40',
  },
  inputContainer: {
      borderBottomWidth: 1,
      marginBottom: 5,
  },
  button: {
      backgroundColor: '#007bff',
      paddingVertical: 12, 
  },
  buttonContainer: {
      marginTop: 15,
      marginBottom: 10,
  },
  orText: { textAlign: 'center', marginTop: 10, color: '#6c757d' },
  oauthRow: { marginTop: 10 },
  errorText: {
    color: 'red',
    fontSize: 12, 
    marginLeft: 0,
  },
  submitError: {
    textAlign: 'center',
    marginTop: 10,
  },
  switchContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 20,
  },
  switchText: {
      marginRight: 5,
      color: '#6c757d',
  },
  registerButtonTitle: {
      color: '#007bff',
  }
});

export default LoginScreen; 