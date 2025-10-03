import api from './api';

export const getGuests = async (eventId) => {
  const response = await api.get(`/guests/${eventId}`);
  return response.data; // { guests }
};

export const addGuest = async (eventId, guestData) => {
  if (guestData.bulk) {
    const response = await api.post(`/guests/import/${eventId}`, { guests: guestData.guests });
    return response.data;
  }
  const response = await api.post(`/guests/${eventId}`, guestData);
  return response.data; // { guest }
};

export const updateGuest = async (_eventId, guestId, guestData) => {
  const response = await api.put(`/guests/guest/${guestId}`, guestData);
  return response.data; // { guest }
};

export const deleteGuest = async (_eventId, guestId) => {
  const response = await api.delete(`/guests/guest/${guestId}`);
  return response.data; // { ok: true }
};

// Add contact import functionality later
// export const importContacts = async (eventId, contacts) => { ... } 