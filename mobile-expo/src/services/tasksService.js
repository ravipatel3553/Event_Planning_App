import api from './api';

export const listTasks = async (eventId) => {
  const res = await api.get(`/tasks/${eventId}`);
  return res.data.tasks || [];
};

export const addTask = async (eventId, task) => {
  const res = await api.post(`/tasks/${eventId}`, task);
  return res.data.task;
};

export const updateTask = async (taskId, task) => {
  const res = await api.put(`/tasks/task/${taskId}`, task);
  return res.data.task;
};

export const deleteTask = async (taskId) => {
  const res = await api.delete(`/tasks/task/${taskId}`);
  return res.data.ok;
};
