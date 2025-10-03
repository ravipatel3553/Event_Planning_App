import React from 'react';
import { render, waitFor, fireEvent } from '@testing-library/react-native';
import BudgetScreen from '../src/screens/BudgetScreen';

jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({}), useRoute: () => ({ params: { eventId: 'e1', eventName: 'Event' } }), useFocusEffect: (cb) => { if (typeof cb === 'function') { cb(); } } }));
jest.mock('../src/services/budgetService', () => {
  const updateExpense = jest.fn().mockResolvedValue({ expense: { _id: 'x1', description: 'Venue', category: 'Venue', paymentStatus: 'Paid' } });
  return {
    getBudget: jest.fn().mockResolvedValue({ totalSpent: 0, byCategory: [] }),
    listExpenses: jest.fn().mockResolvedValue([{ _id: 'x1', description: 'Venue', category: 'Venue', estimatedAmount: 500, paymentStatus: 'Unpaid' }]),
    updateExpense,
    deleteExpense: jest.fn(),
    __esModule: true,
  };
});

describe('BudgetScreen toggle paid', () => {
  it('toggles payment status', async () => {
    const { findByText, getByText } = render(<BudgetScreen />);
    await findByText(/Venue/);
    const btn = getByText(/Mark Paid/i);
    fireEvent.press(btn);
    const svc = require('../src/services/budgetService');
    await waitFor(() => expect(svc.updateExpense).toHaveBeenCalled());
  });
});


