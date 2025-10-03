import api from './api';

export const getBudget = async (eventId) => {
  const response = await api.get(`/budgets/${eventId}/summary`);
  return response.data; // { totalSpent, byCategory, totalBudget }
};

export const listExpenses = async (eventId) => {
  const response = await api.get(`/budgets/${eventId}/expenses`);
  return response.data.expenses || [];
};

export const updateOverallBudget = async (eventId, overallBudget) => {
  const response = await api.put(`/budgets/${eventId}/budget`, { budgetTotal: Number(overallBudget) });
  return response.data; // { budgetTotal }
};

export const addExpense = async (eventId, expenseData) => {
  const response = await api.post(`/budgets/${eventId}/expenses`, expenseData);
  return response.data; // { expense }
};

export const updateExpense = async (_eventId, expenseId, expenseData) => {
  const response = await api.put(`/budgets/expenses/${expenseId}`, expenseData);
  return response.data; // { expense }
};

export const deleteExpense = async (_eventId, expenseId) => {
  const response = await api.delete(`/budgets/expenses/${expenseId}`);
  return response.data; // { ok: true }
}; 