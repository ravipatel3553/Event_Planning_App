import React, { createContext, useState, useContext, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as eventService from '../services/eventService';

const EventContext = createContext();

export const EventProvider = ({ children }) => {
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchEvents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await eventService.getEvents();
      setEvents(response.events || []);
      try { await AsyncStorage.setItem('events_cache', JSON.stringify(response.events || [])); } catch {}
    } catch (err) {
      setError(err.message || 'An error occurred while fetching events.');
      try {
        const cached = await AsyncStorage.getItem('events_cache');
        if (cached) setEvents(JSON.parse(cached)); else setEvents([]);
      } catch { setEvents([]); }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const upsertEvent = useCallback(async (evt) => {
    if (!evt || !evt._id) return;
    setEvents((prev) => {
      const index = prev.findIndex((e) => e._id === evt._id);
      if (index === -1) return [evt, ...prev];
      const copy = [...prev];
      copy[index] = { ...copy[index], ...evt };
      return copy;
    });
    try {
      const updated = await AsyncStorage.getItem('events_cache');
      const list = updated ? JSON.parse(updated) : [];
      const i = list.findIndex((e) => e._id === evt._id);
      if (i === -1) list.unshift(evt); else list[i] = { ...list[i], ...evt };
      await AsyncStorage.setItem('events_cache', JSON.stringify(list));
    } catch {}
  }, []);

  const removeEvent = useCallback(async (eventId) => {
    setEvents((prev) => prev.filter((e) => e._id !== eventId));
    try {
      const updated = await AsyncStorage.getItem('events_cache');
      const list = updated ? JSON.parse(updated) : [];
      await AsyncStorage.setItem('events_cache', JSON.stringify(list.filter((e) => e._id !== eventId)));
    } catch {}
  }, []);

  const value = {
    events,
    isLoading,
    error,
    fetchEvents,
    upsertEvent,
    removeEvent,
  };

  return (
    <EventContext.Provider value={value}>
        {children}
    </EventContext.Provider>
  );
};

export const useEvents = () => {
  return useContext(EventContext);
}; 