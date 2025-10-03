import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import BudgetScreen from '../src/screens/BudgetScreen';
import * as budgetService from '../src/services/budgetService';

jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({}), useRoute: () => ({ params: { eventId: 'e1', eventName: 'Event', __testQuickLoad: true } }), useFocusEffect: () => {} }));
jest.mock('../src/services/budgetService', () => {
  const addExpense = jest.fn().mockResolvedValue({ expense: { _id: 'x1', description: 'Venue', category: 'Venue', estimatedAmount: 500 } });
  return {
    getBudget: jest.fn().mockResolvedValue({ totalSpent: 0, byCategory: [] }),
    listExpenses: jest.fn().mockResolvedValue([]),
    addExpense,
    __esModule: true,
  };
});

describe('BudgetScreen add expense', () => {
  it('creates an expense and appears in list', async () => {
    const { getByText, getByPlaceholderText, queryByText, findByPlaceholderText, getByLabelText } = render(<BudgetScreen />);
    fireEvent.press(getByText(/Add New Expense/i));
    const desc = await findByPlaceholderText('Description *');
    fireEvent.changeText(desc, 'Venue');
    const est = getByPlaceholderText('Estimated Amount');
    fireEvent.changeText(est, '500');
    const submitBtn = getByLabelText('Add Expense Button');
    await act(async () => { fireEvent.press(submitBtn); });
    await waitFor(() => expect(budgetService.addExpense).toHaveBeenCalled());
    await waitFor(() => expect(queryByText('Add Expense')).toBeNull());
    await waitFor(() => expect(queryByText(/Venue \(Venue\)/i)).toBeTruthy());
  }, 20000);
});


