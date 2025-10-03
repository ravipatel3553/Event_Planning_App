jest.mock('@react-native-picker/picker', () => {
  const React = require('react');
  const { View, Text } = require('react-native');
  const Picker = ({ children }) => React.createElement(View, null, children || React.createElement(Text, null, 'Picker'));
  Picker.Item = ({ label }) => React.createElement(Text, null, label || 'Item');
  return { Picker };
});

jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react');
  const { View } = require('react-native');
  return ({ value }) => React.createElement(View, { testID: 'DateTimePicker', value });
});

jest.mock('react-native-maps', () => {
  const React = require('react');
  const { View } = require('react-native');
  const MapView = ({ children, ...props }) => React.createElement(View, { testID: 'MapView', ...props }, children);
  const Marker = ({ ...props }) => React.createElement(View, { testID: 'Marker', ...props });
  return { __esModule: true, default: MapView, Marker };
});

// AsyncStorage mock for Jest environment
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Mock vector icons used by screens
jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  const { Text } = require('react-native');
  const createIcon = (name) => (props) => React.createElement(Text, { accessibilityRole: 'image', ...props }, `<${name} />`);
  return {
    __esModule: true,
    MaterialIcons: createIcon('MaterialIcons'),
    Ionicons: createIcon('Ionicons'),
    FontAwesome: createIcon('FontAwesome'),
  };
}, { virtual: true });

// Mock react-native-paper components used in tests
jest.mock('react-native-paper', () => {
  const React = require('react');
  const { View } = require('react-native');
  const ProgressBar = (props) => React.createElement(View, { accessibilityRole: 'progressbar', ...props });
  return { __esModule: true, ProgressBar };
}, { virtual: true });

// Mock victory-native (ESM) to avoid transform issues
jest.mock('victory-native', () => {
  const React = require('react');
  const { View } = require('react-native');
  const VictoryPie = (props) => React.createElement(View, { accessibilityRole: 'image', ...props });
  return { __esModule: true, VictoryPie };
}, { virtual: true });

// Mock expo-crypto used in LoginScreen
jest.mock('expo-crypto', () => ({
  __esModule: true,
  digestStringAsync: jest.fn().mockResolvedValue('hash'),
}), { virtual: true });

// Provide a default mock for EventContext hooks
jest.mock('src/contexts/EventContext', () => ({
  __esModule: true,
  useEvents: () => ({
    upsertEvent: jest.fn(),
    removeEvent: jest.fn(),
  }),
}), { virtual: true });

// Provide a default mock for useFocusEffect to no-op invoke
jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  const calledOnce = new Set();
  return {
    ...actual,
    useFocusEffect: (cb) => {
      if (typeof cb === 'function' && !calledOnce.has(cb)) {
        calledOnce.add(cb);
        cb();
      }
    },
  };
});



