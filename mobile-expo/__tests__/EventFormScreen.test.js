import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import EventFormScreen from '../src/screens/EventFormScreen';

jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ goBack: jest.fn() }), useRoute: () => ({ params: {} }) }));
jest.mock('../src/contexts/EventContext', () => ({ useEvents: () => ({ upsertEvent: jest.fn() }) }));
jest.mock('../src/services/eventService', () => ({ createEvent: jest.fn().mockResolvedValue({ event: { _id: '1' } }) }));

describe('EventFormScreen', () => {
  it('validates required fields', async () => {
    const { getByText, getByTestId } = render(<EventFormScreen />);
    const submit = getByTestId('submitEventButton');
    fireEvent.press(submit);
    await waitFor(() => getByText(/Event name is required/i), { timeout: 15000 });
  });
});


