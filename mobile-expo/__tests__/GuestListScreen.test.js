import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import GuestListScreen from '../src/screens/GuestListScreen';

jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({}), useRoute: () => ({ params: { eventId: 'e1', eventName: 'Event' } }), useFocusEffect: () => {} }));
jest.mock('../src/services/guestService', () => ({
  getGuests: jest.fn().mockResolvedValue({ guests: [] }),
  addGuest: jest.fn().mockResolvedValue({ guest: { _id: 'g1', name: 'A', rsvpStatus: 'Invited' } }),
  updateGuest: jest.fn().mockResolvedValue({ guest: { _id: 'g1', name: 'A', rsvpStatus: 'Attending' } }),
  deleteGuest: jest.fn().mockResolvedValue({ ok: true }),
}));

describe('GuestListScreen', () => {
  it('opens add modal and validates name', async () => {
    const { getByText, getByLabelText, queryByText } = render(<GuestListScreen />);
    fireEvent.press(getByText(/Add New Guest/i));
    const addBtn = getByLabelText('Add Guest Button');
    fireEvent.press(addBtn);
    await waitFor(() => getByText(/Name is required/i));
    expect(queryByText(/Saving/i)).toBeFalsy();
  });
});


