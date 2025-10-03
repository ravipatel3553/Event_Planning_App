import React, { useState } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { Text, Input, Button, Icon } from 'react-native-elements'; // Import RNE components
import { useAuth } from '../contexts/AuthContext';
import { useNavigation } from '@react-navigation/native';
import { Formik } from 'formik';
import * as Yup from 'yup';

// Validation Schema
const RegisterSchema = Yup.object().shape({
  name: Yup.string().required('Name is required'),
  email: Yup.string().email('Invalid email').required('Email is required'),
  password: Yup.string()
    .min(6, 'Password must be at least 6 characters')
    .required('Password is required'),
});

const RegisterScreen = () => {
  const { register, isLoading } = useAuth();
  const navigation = useNavigation();
  const [submitError, setSubmitError] = useState(null);

  const handleRegister = async (values, { setSubmitting, setStatus }) => {
    setSubmitError(null);
    setStatus(null);
    try {
      await register(values.name, values.email, values.password);
      // Navigation handled by AppNavigator
    } catch (err) {
      console.error('Register Screen Submit Error:', err);
      setSubmitError(err.message || 'Registration failed. Please try again.');
      setStatus({ success: false, message: err.message || 'Registration failed.' });
    } finally {
        setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text h3 style={styles.title}>Register</Text>
      <Formik
        initialValues={{ name: '', email: '', password: '' }}
        validationSchema={RegisterSchema}
        onSubmit={handleRegister}
      >
        {({ handleChange, handleBlur, handleSubmit, values, errors, touched, isSubmitting, status }) => (
          <>
            <Input
              placeholder="Name"
              leftIcon={{ type: 'font-awesome', name: 'user' }}
              value={values.name}
              onChangeText={handleChange('name')}
              onBlur={handleBlur('name')}
              autoCapitalize="words"
              accessibilityLabel="Name Input"
              errorMessage={touched.name && errors.name ? errors.name : undefined}
              inputContainerStyle={styles.inputContainer}
              errorStyle={styles.errorText}
            />
            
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
              placeholder="Password (min 6 characters)"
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
                title="Register" 
                onPress={handleSubmit} 
                loading={isLoading || isSubmitting}
                disabled={isLoading || isSubmitting}
                accessibilityLabel="Register Button"
                buttonStyle={styles.button}
                containerStyle={styles.buttonContainer}
             />

            {submitError && <Text style={[styles.errorText, styles.submitError]}>{submitError}</Text>}
          </>
        )}
      </Formik>
       
      <View style={styles.switchContainer}>
        <Text style={styles.switchText}>Already have an account?</Text>
        <Button 
          title="Login" 
          type="clear"
          titleStyle={styles.loginButtonTitle}
          onPress={() => navigation.navigate('Login')} 
          disabled={isLoading}
          accessibilityLabel="Navigate to Login Screen Button"
        />
      </View>
    </View>
  );
};

// Using similar styles to LoginScreen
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
      backgroundColor: '#007bff', // Primary color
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
  loginButtonTitle: {
      color: '#007bff',
  }
});

export default RegisterScreen; 