# Mobile App (Expo) — EventEase

Expo SDK 54 React Native application implementing the EventEase mobile experience from `PRD.md`.

## Prerequisites

- Node.js (LTS) and npm
- Expo CLI (via npx)

## Install & run

```
cd mobile-expo
npm ci
npx expo start
```

## Testing

Jest + React Native Testing Library + jest-expo.

```
npx jest --runInBand
```

Generate coverage and export reports:

```
npx jest --coverage
```

Reports are written to `test-reports/`:

- `test-reports/coverage-html/index.html` (HTML coverage)
- `test-reports/lcov.info` (LCOV)
- `test-reports/coverage-final.json`, `test-reports/json-summary.json`
- `test-reports/jest-results.json` (Jest JSON)

## Test environment notes

- Global mocks live in `jest.setup.js` (AsyncStorage, vector icons, victory-native, react-native-paper, expo-crypto, etc.).
- Some screens accept `__testQuickLoad: true` as a navigation param to bypass focus-driven loading for deterministic tests.
- We use accessibility labels (`accessibilityLabel`, `testID`) throughout to make tests stable.

## Troubleshooting

- If you see Expo module warnings in Jest logs (e.g., notifications, contacts), they’re non-fatal in unit tests.
- If dependency resolution fails locally, use `npm ci` or `npm i --legacy-peer-deps` to align peer deps.


