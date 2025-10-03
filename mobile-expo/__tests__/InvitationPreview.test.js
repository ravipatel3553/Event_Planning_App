import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import InvitationScreen from '../src/screens/InvitationScreen';

jest.mock('@react-navigation/native', () => ({ useRoute: () => ({ params: { eventId: 'e1', eventName: 'My Event' } }) }));
jest.mock('../src/services/guestService', () => ({ getGuests: jest.fn().mockResolvedValue({ guests: [{ _id: 'g1', name: 'Alice' }] }) }));
jest.mock('../src/services/eventService', () => ({ getEventById: jest.fn().mockResolvedValue({ event: { name: 'My Event', dateTime: new Date('2025-01-01T10:00:00Z').toISOString(), location: { address: 'Hall' }, hostNames: ['Host'] } }) }));

describe('InvitationScreen preview', () => {
  it('renders placeholders with selected guest', async () => {
    const { getByTestId, findAllByText, findByText } = render(<InvitationScreen />);
    fireEvent.changeText(getByTestId('subjectInput'), 'Hello [Guest Name]');
    fireEvent.changeText(getByTestId('bodyInput'), 'Invite to [Event Name] at [Event Location]');
    fireEvent.press(getByTestId('previewButton'));
    const matches = await findAllByText(/Hello Alice/i);
    expect(matches.length).toBeGreaterThanOrEqual(1);
    const inviteTexts = await findAllByText(/Invite to My Event/i);
    expect(inviteTexts.length).toBeGreaterThanOrEqual(1);
  }, 15000);
});


