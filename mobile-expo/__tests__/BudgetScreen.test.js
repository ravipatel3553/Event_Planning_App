import React from 'react';
import { render } from '@testing-library/react-native';
import BudgetScreen from '../src/screens/BudgetScreen';

jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({}), useRoute: () => ({ params: { eventId: 'e1', eventName: 'Event' } }), useFocusEffect: (cb) => { if (typeof cb === 'function') { cb(); } } }));
jest.mock('../src/services/budgetService', () => ({
  getBudget: jest.fn().mockResolvedValue({ totalSpent: 0, byCategory: [] }),
  listExpenses: jest.fn().mockResolvedValue([]),
}));

describe('BudgetScreen', () => {
  it('renders summary and empty expenses list', async () => {
    const { findByText } = render(<BudgetScreen />);
    expect(await findByText(/Budget for/i)).toBeTruthy();
  });
});


