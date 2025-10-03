import api from './api';

export const getEvents = async () => {
  const response = await api.get('/events');
  return response.data; // { events }
};

export const getEventById = async (id) => {
  const response = await api.get(`/events/${id}`);
  return response.data; // { event }
};

export const createEvent = async (eventData) => {
  const response = await api.post('/events', eventData);
  return response.data; // { event }
};

export const updateEvent = async (id, eventData) => {
  const response = await api.put(`/events/${id}`, eventData);
  return response.data; // { event }
};

export const deleteEvent = async (id) => {
  const response = await api.delete(`/events/${id}`);
  return response.data; // { ok: true }
};

export const duplicateEvent = async (id) => {
  const response = await api.post(`/events/${id}/duplicate`);
  return response.data; // { event }
}; 