/**
 * Default storage adapter — persists data in this browser's localStorage.
 * Data stays on this one device/browser only. This is used automatically
 * whenever Firebase isn't configured (see firebaseAdapter.js + main.jsx).
 */
const NAMESPACE = "pharmacy-pos::";

export function createLocalStorageAdapter() {
  return {
    async get(key, shared = false) {
      const raw = localStorage.getItem(NAMESPACE + key);
      if (raw === null) return null;
      return { key, value: raw, shared: !!shared };
    },
    async set(key, value, shared = false) {
      localStorage.setItem(NAMESPACE + key, value);
      return { key, value, shared: !!shared };
    },
    async delete(key, shared = false) {
      const existed = localStorage.getItem(NAMESPACE + key) !== null;
      localStorage.removeItem(NAMESPACE + key);
      return { key, deleted: existed, shared: !!shared };
    },
    async list(prefix = "", shared = false) {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(NAMESPACE + prefix)) keys.push(k.slice(NAMESPACE.length));
      }
      return { keys, prefix, shared: !!shared };
    },
    // No cross-device push updates are possible with localStorage alone,
    // so there is no subscribe() here — the app checks for this and simply
    // skips live sync when it's missing.
  };
}
