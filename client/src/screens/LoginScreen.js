import React, { useState } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { Text, Input, Button, Icon } from 'react-native-elements';
import { useAuth } from '../contexts/AuthContext';
import { useNavigation } from '@react-navigation/native';
import { Formik } from 'formik';
import * as Yup from 'yup';

// Validation Schema
const LoginSchema = Yup.object().shape({
  email: Yup.string().email('Invalid email').required('Email is required'),
  password: Yup.string().required('Password is required'),
});

const LoginScreen = () => {
  const { login, isLoading } = useAuth();
  const navigation = useNavigation();
  const [submitError, setSubmitError] = useState(null);

  const handleLogin = async (values, { setSubmitting, setStatus }) => {
    setSubmitError(null); // Clear previous submission errors
    setStatus(null); // Clear Formik status
    try {
      await login(values.email, values.password);
      // Navigation is handled by AppNavigator automatically on auth state change
    } catch (err) {
      console.error('Login Screen Submit Error:', err);
      setSubmitError(err.message || 'Login failed. Please check credentials.');
      setStatus({ success: false, message: err.message || 'Login failed.' }); // Set Formik status for potential display
    } finally {
      setSubmitting(false); // Ensure loading state stops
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
        {({ handleChange, handleBlur, handleSubmit, values, errors, touched, isSubmitting, status }) => (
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
              onPress={handleSubmit} 
              loading={isLoading || isSubmitting}
              disabled={isLoading || isSubmitting}
              accessibilityLabel="Login Button"
              buttonStyle={styles.button}
              containerStyle={styles.buttonContainer}
            />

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