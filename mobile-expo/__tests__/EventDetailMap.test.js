import React from 'react';
import { render } from '@testing-library/react-native';
import EventDetailScreen from '../src/screens/EventDetailScreen';

jest.mock('@react-navigation/native', () => {
  const calls = new Set();
  return ({ useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn() }), useRoute: () => ({ params: { eventId: 'e1' } }), useFocusEffect: (cb) => { if (typeof cb === 'function' && !calls.has(cb)) { calls.add(cb); cb(); } } });
});
jest.mock('../src/contexts/EventContext', () => ({ useEvents: () => ({ removeEvent: jest.fn() }) }));
jest.mock('../src/services/eventService', () => ({ getEventById: jest.fn().mockResolvedValue({ event: { _id: 'e1', name: 'My Event', dateTime: new Date().toISOString(), location: { address: 'Hall', latitude: 1, longitude: 2 } } }) }));
jest.mock('../src/services/api', () => ({ get: jest.fn().mockResolvedValue({ data: { summary: { Invited: 0, Attending: 0, Maybe: 0, Declined: 0 } } }) }));

describe('EventDetailScreen MapView', () => {
  it('renders MapView when coordinates exist', async () => {
    const { findByTestId } = render(<EventDetailScreen />);
    // Wait for loading indicator to disappear implicitly by waiting for MapView
    expect(await findByTestId('MapView')).toBeTruthy();
  });
});


