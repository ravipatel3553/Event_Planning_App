import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import LoginScreen from '../src/screens/LoginScreen';

jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ navigate: jest.fn() }) }));
// Map RNE vector-icons to expo vector icons in test scope
jest.mock('react-native-vector-icons/FontAwesome', () => ({
  __esModule: true,
  default: (props) => null,
}), { virtual: true });
jest.mock('../src/contexts/AuthContext', () => ({ useAuth: () => ({ login: jest.fn(), isLoading: false }) }));
jest.mock('../src/contexts/AuthContext', () => ({ useAuth: () => ({ login: jest.fn(), isLoading: false }) }));

describe('LoginScreen', () => {
  it('shows email error on submit', async () => {
    const { getByText, getByTestId } = render(<LoginScreen />);
    const btn = getByTestId('loginButton');
    fireEvent.press(btn);
    await waitFor(() => getByText(/Email is required/i));
  });
});


