// The six sensors of the Islamic Prayer Times integration.
export const TIMES = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];
const PLATFORM = "islamic_prayer_times";

const usualIds = (time) => ["_prayer", "_time", ""].map((ending) => `sensor.${PLATFORM}_${time}${ending}`);

// Found by the integration they belong to, so also when they were renamed; else by their usual names
export const findSensors = (hass) => {
  const registered = Object.entries(hass?.entities || {}).filter(([, entry]) => entry.platform === PLATFORM);
  const sensors = {};
  for (const time of TIMES) {
    const [ownId] = registered.find(([, entry]) => entry.translation_key === time) || [];
    const id = ownId || usualIds(time).find((usual) => hass?.states?.[usual]);
    if (id) {
      sensors[time] = id;
    }
  }
  return sensors;
};
