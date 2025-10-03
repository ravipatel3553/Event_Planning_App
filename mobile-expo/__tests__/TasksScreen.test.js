import React from 'react';
import { render } from '@testing-library/react-native';
import TasksScreen from '../src/screens/TasksScreen';

jest.mock('@react-navigation/native', () => ({ useRoute: () => ({ params: { eventId: 'e1', eventName: 'Event' } }), useFocusEffect: () => {} }));
jest.mock('../src/services/tasksService', () => ({ listTasks: jest.fn().mockResolvedValue([]) }));

describe('TasksScreen', () => {
  it('renders filters', () => {
    const { getByText } = render(<TasksScreen />);
    expect(getByText(/All/i)).toBeTruthy();
    expect(getByText(/Due Soon/i)).toBeTruthy();
    expect(getByText(/Completed/i)).toBeTruthy();
  });
});


