// Reading and writing power. Everything in the cards is in kW.
const KILOWATTS = { W: 0.001, kW: 1, MW: 1000 };
const DISCONNECTED = /^(off|0|false|no|disconnected|off[\s_-]?grid|island(ed)?|not[\s_-]?connected)$/i;
const UNKNOWN = ["unavailable", "unknown", "", null, undefined];
export const IDLE = 0.02; // kW; less than this counts as nothing

export const isActive = (power) => power !== null && Math.abs(power) >= IDLE;
export const isUnknown = (state) => UNKNOWN.includes(state);
// Whether the state of a "connected" sensor means a power cut
export const isDisconnected = (state) => DISCONNECTED.test(state);

// What a reading of this sensor has to be multiplied with; without a unit it is in watts
export const kilowattsOf = (hass, id) =>
  KILOWATTS[hass.states[id]?.attributes?.unit_of_measurement] ?? KILOWATTS.W;

const stateOf = (hass, id) => {
  const state = id ? hass.states[id] : null;
  return state && !isUnknown(state.state) ? state : null;
};
export const readState = stateOf;
export const readNumber = (hass, id) => {
  const value = parseFloat(stateOf(hass, id)?.state);
  return Number.isFinite(value) ? value : null;
};
export const readPower = (hass, id) => {
  const value = readNumber(hass, id);
  return value === null ? null : value * kilowattsOf(hass, id);
};

export const powerText = (power) => {
  if (power === null) {
    return "–";
  }
  const size = Math.abs(power);
  if (size < 0.9995) {
    return `${Math.round(size * 1000)} W`;
  }
  return `${size.toFixed(size < 9.995 ? 2 : 1)} kW`;
};

export const nameOf = (hass, { entity, name }) =>
  name || hass.states[entity]?.attributes?.friendly_name || entity;
