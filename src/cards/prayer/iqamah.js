// The iqamah times in use: the card's settings, and over them what an admin changed on the card.
// A change on the card remembers the setting it replaced. When that setting is edited later, the newer edit counts.
export const IQAMAH_KEY = "dayhouse_cards_iqamah";

const fromConfig = (config) => ({
  ...config.iqamah_times,
  r_fajr: config.ramadan_iqamah.fajr,
  r_maghrib: config.ramadan_iqamah.maghrib,
  fitr: config.eid_prayer.fitr,
  adha: config.eid_prayer.adha,
});

// saved: { fajr: { v: the new time, was: the setting it replaced } }
export const inUse = (config, saved) => {
  const values = fromConfig(config);
  if (!config.iqamah_on_card) {
    return values;
  }
  for (const [key, setting] of Object.entries(values)) {
    const change = (saved || {})[key];
    if (change && typeof change.v === "string" && change.was === setting) {
      values[key] = change.v;
    }
  }
  return values;
};

export const changeIqamah = (config, saved, key, value) => ({
  ...saved,
  [key]: { v: value, was: fromConfig(config)[key] },
});
