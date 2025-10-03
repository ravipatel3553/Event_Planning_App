import api from './api';

export const updateProfile = async (payload) => {
  const res = await api.put('/profile/me', payload);
  return res.data.user;
};
