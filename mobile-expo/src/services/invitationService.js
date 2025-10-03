import api from './api';

export const sendInvitations = async (eventId, payload = { channels: ['email'] }) => {
  const response = await api.post(`/invitations/${eventId}/send`, payload);
  return response.data; // { count, results }
};

export const resendByStatus = async (eventId, status, channels = ['email']) => {
  const response = await api.post(`/invitations/${eventId}/resend`, { status, channels });
  return response.data; // { count, results }
}; 