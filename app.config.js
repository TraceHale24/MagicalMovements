// Extends app.json. Adds the Google Maps key for Android store builds when it's set,
// e.g. GOOGLE_MAPS_API_KEY=... in .env. Expo Go and iOS (Apple Maps) need no key.
module.exports = ({ config }) => {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return config;
  return {
    ...config,
    plugins: [...(config.plugins ?? []), ['react-native-maps', { androidGoogleMapsApiKey: key }]],
  };
};
