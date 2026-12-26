// Small values that every person and card in the house shares, kept by Home Assistant (2025.12 or newer).
// Admins write, everyone reads. Before that version a value is kept for the user who saved it.
const stores = new Map();

class SharedStore {
  value = {};
  listeners = new Set();
  scope = "system";

  constructor(connection, key) {
    this.connection = connection;
    this.key = key;
    this._subscribe();
  }

  async _subscribe() {
    const listen = () =>
      this.connection.subscribeMessage((message) => this._take(message?.value), {
        type: `frontend/subscribe_${this.scope}_data`,
        key: this.key,
      });
    try {
      await listen();
    } catch {
      this.scope = "user";
      await listen().catch(() => {}); // nothing is shared, the cards work without it
    }
  }
  _take(value) {
    this.value = value && typeof value === "object" ? value : {};
    this.listeners.forEach((listener) => listener());
  }

  // Shows the change at once, and goes back when Home Assistant refuses it
  async save(hass, change) {
    const before = this.value;
    this._take(change({ ...before }));
    try {
      await hass.callWS({ type: `frontend/set_${this.scope}_data`, key: this.key, value: this.value });
    } catch (error) {
      this._take(before);
      throw error;
    }
  }
}

// listener: called after every change. change: (value now) => new value.
export const openStore = (hass, key, listener) => {
  let store = stores.get(key);
  if (!store || store.connection !== hass.connection) {
    store = new SharedStore(hass.connection, key);
    stores.set(key, store);
  }
  store.listeners.add(listener);
  return {
    get value() {
      return store.value;
    },
    save: (hassNow, change) => store.save(hassNow, change),
    close: () => store.listeners.delete(listener),
  };
};
