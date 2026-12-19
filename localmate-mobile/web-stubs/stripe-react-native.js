// Web-only stand-in for @stripe/stripe-react-native (native-only module that cannot be bundled for web).
// The backend returns `mock_` client secrets in development, so the payment sheet is never needed on web.
const React = require('react');

module.exports = {
  StripeProvider: ({ children }) => React.createElement(React.Fragment, null, children),
  useStripe: () => stripeApi,
  CardField: () => null,
};

// Stable references so effects that depend on them do not re-run on every render.
const stripeApi = {
  initPaymentSheet: async () => ({}),
  presentPaymentSheet: async () => ({}),
};
