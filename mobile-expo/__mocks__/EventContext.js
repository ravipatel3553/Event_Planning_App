// __mocks__/EventContext.js
export const useEvents = () => ({
  upsertEvent: jest.fn(),
  removeEvent: jest.fn(),
});
