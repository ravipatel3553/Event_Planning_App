import api from './api';

export const sendInvitations = async (eventId, channels = ['email']) => {
  const response = await api.post(`/invitations/${eventId}/send`, { channels });
  return response.data; // { count, results }
}; 