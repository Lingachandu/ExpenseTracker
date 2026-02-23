/**
 * Persistent storage layer for Flux using browser localStorage.
 * Handles data isolation for multi-user environments and basic migrations.
 * @namespace Storage
 */

const STORAGE_PREFIX = 'flux:data:';
const STORAGE_KEY_USERS = 'flux:users';
const CURRENT_VERSION = 1;

/** @type {Object} Fresh state for new users */
const DEFAULT_DATA = {
  version: CURRENT_VERSION,
  settings: {
    currency: '₹',
    budget: 0,
    appName: 'Flux'
  },
  transactions: []
};

/**
 * Handles data migrations between schema versions.
 * @param {Object} data - The raw data from storage.
 * @returns {Object} Migrated and sanitized application state.
 */
const migrate = (data) => {
  if (!data) return DEFAULT_DATA;
  let migratedData = { ...data };
  if (!migratedData.version) {
    migratedData.version = 1;
  }
  return migratedData;
};

window.Storage = {
  /**
   * Retrieves the list of all usernames registered in local storage.
   * @returns {Array<Object>} List of user objects (containing username and hashed password).
   */
  getUsers() {
    const raw = localStorage.getItem(STORAGE_KEY_USERS);
    return raw ? JSON.parse(raw) : [];
  },

  /**
   * Persists the global list of users to local storage.
   * @param {Array<Object>} users - The list of user objects to save.
   */
  saveUsers(users) {
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
  },

  /**
   * Loads the application state for a specific user.
   * @param {string} username - The username to load data for.
   * @returns {Object} The user's application state (settings + transactions).
   */
  load(username) {
    if (!username) return DEFAULT_DATA;
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + username);
      if (!raw) return DEFAULT_DATA;
      const data = JSON.parse(raw);
      return migrate(data);
    } catch (e) {
      console.error('Failed to load storage:', e);
      return DEFAULT_DATA;
    }
  },

  /**
   * Persists application state for a specific user.
   * @param {string} username - The username to save data for.
   * @param {Object} data - The application state to persist.
   */
  save(username, data) {
    if (!username) return;
    try {
      localStorage.setItem(STORAGE_PREFIX + username, JSON.stringify(data));
    } catch (e) {
      console.error('Failed to save storage:', e);
      alert('Storage is full or inaccessible.');
    }
  },

  /**
   * Permanently deletes all data for a specific user from local storage.
   * @param {string} username - The username to clear data for.
   */
  clear(username) {
    if (username) {
      localStorage.removeItem(STORAGE_PREFIX + username);
    }
  }
};
