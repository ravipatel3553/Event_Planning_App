import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import TasksScreen from '../src/screens/TasksScreen';

jest.mock('@react-navigation/native', () => ({ useRoute: () => ({ params: { eventId: 'e1', eventName: 'Event' } }), useFocusEffect: (cb) => { if (typeof cb === 'function') { cb(); } } }));
jest.mock('../src/services/tasksService', () => {
  const updateTask = jest.fn().mockResolvedValue({ _id: 't1', description: 'Do thing', isComplete: true });
  return {
    listTasks: jest.fn().mockResolvedValue([{ _id: 't1', description: 'Do thing', isComplete: false }]),
    updateTask,
    __esModule: true,
  };
});

describe('TasksScreen toggle complete', () => {
  it('toggles task to complete', async () => {
    const { findByText } = render(<TasksScreen />);
    const svc = require('../src/services/tasksService');
    await waitFor(async () => {
      const row = await findByText(/Do thing/i);
      fireEvent.press(row);
    });
    await waitFor(() => expect(svc.updateTask).toHaveBeenCalled());
  }, 15000);
});


