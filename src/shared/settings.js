// Reading settings that people may have typed by hand. A value that cannot be used gives its fallback,
// so a typing mistake never breaks a card.
const isMissing = (value) => value === undefined || value === null || value === "";

export const asBoolean = (value, fallback) =>
  isMissing(value) ? fallback : value === true || value === "true";

export const asChoice = (value, choices, fallback) =>
  choices.includes(String(value)) ? String(value) : fallback;

export const asInteger = (value, { min, max }, fallback) => {
  const number = Math.round(Number(value));
  if (isMissing(value) || !Number.isFinite(number)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, number));
};

export const asList = (value) => {
  if (Array.isArray(value)) {
    return value;
  }
  return isMissing(value) ? [] : [value];
};

export const isSame = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Sets a key, or removes it when its value is the default. This keeps the YAML of a card short.
export const setUnlessDefault = (config, key, value, defaultValue) => {
  if (value === undefined || isSame(value, defaultValue)) {
    delete config[key];
  } else {
    config[key] = value;
  }
};
