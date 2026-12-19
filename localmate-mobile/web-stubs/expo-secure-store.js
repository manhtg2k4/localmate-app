// Web-only stand-in for expo-secure-store (not supported on web): persists to localStorage.
const key = (k) => `secure_${k}`;

module.exports = {
  getItemAsync: async (k) => window.localStorage.getItem(key(k)),
  setItemAsync: async (k, v) => { window.localStorage.setItem(key(k), v); },
  deleteItemAsync: async (k) => { window.localStorage.removeItem(key(k)); },
};
