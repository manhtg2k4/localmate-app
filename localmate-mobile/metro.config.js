const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// Native-only modules replaced on the web platform only (iOS / Android keep the real ones),
// so `npm run web` and the Playwright suite can run the app in a browser.
const WEB_STUBS = {
  '@stripe/stripe-react-native': path.resolve(__dirname, 'web-stubs/stripe-react-native.js'),
  'expo-secure-store': path.resolve(__dirname, 'web-stubs/expo-secure-store.js'),
};

const upstreamResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web' && WEB_STUBS[moduleName]) {
    return { type: 'sourceFile', filePath: WEB_STUBS[moduleName] };
  }
  return (upstreamResolveRequest ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = withNativeWind(config, { input: './global.css' });
