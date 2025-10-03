import React, { createContext, useState, useContext, useCallback } from 'react';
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
    } catch (err) {
      setError(err.message || 'An error occurred while fetching events.');
      setEvents([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const value = {
    events,
    isLoading,
    error,
    fetchEvents,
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