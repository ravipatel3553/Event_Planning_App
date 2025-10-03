import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import GuestListScreen from '../src/screens/GuestListScreen';

jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({}), useRoute: () => ({ params: { eventId: 'e1', eventName: 'Event', __testQuickLoad: true } }), useFocusEffect: () => {} }));
jest.mock('../src/services/guestService', () => ({
  getGuests: jest.fn().mockResolvedValue({ guests: [] }),
  addGuest: jest.fn().mockResolvedValue({ guest: { _id: 'g1', name: 'Bob', rsvpStatus: 'Invited' } }),
}));

describe('GuestListScreen optimistic add', () => {
  it('shows new guest immediately after save', async () => {
    const { getByText, getByPlaceholderText, getByLabelText, queryByText } = render(<GuestListScreen route={{ params: { eventId: 'e1', eventName: 'Event', __testQuickLoad: true } }} />);
    await Promise.resolve();
    fireEvent.press(getByText(/Add New Guest/i));
    const nameInput = getByPlaceholderText('Name *');
    fireEvent.changeText(nameInput, 'Bob');
    const addBtn = getByLabelText('Add Guest Button');
    fireEvent.press(addBtn);
    await waitFor(() => expect(queryByText('Bob')).toBeTruthy());
  });
});


