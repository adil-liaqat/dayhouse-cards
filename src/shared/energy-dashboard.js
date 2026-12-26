// The settings that Home Assistant's own Energy dashboard already knows. It uses the same directions as the card:
// a plus number means the battery is in use, and that power is bought.
const MAX_APPLIANCES = 6;

const powerOf = (source) => source.stat_rate || source.power?.[0]?.stat_rate; // the second form is of older versions

export const settingsFromPreferences = (preferences, states) => {
  const isSensor = (id) => Boolean(id && states[id]);
  const sources = (type) => (preferences?.energy_sources || []).filter((source) => source.type === type);
  const [battery] = sources("battery");
  const [grid] = sources("grid");
  const [home] = sources("home");
  const settings = {
    solar_power: sources("solar").map(powerOf).filter(isSensor),
    battery_level: battery?.stat_soc,
    battery_power: battery && powerOf(battery),
    grid_power: grid && powerOf(grid),
    home_power: home && powerOf(home),
    appliances: (preferences?.device_consumption || [])
      .filter((device) => isSensor(device.stat_rate))
      .slice(0, MAX_APPLIANCES)
      .map(({ stat_rate: entity, name }) => (name ? { entity, name } : entity)),
  };
  const isKnown = (value) => (Array.isArray(value) ? value.length > 0 : isSensor(value));
  return Object.fromEntries(Object.entries(settings).filter(([, value]) => isKnown(value)));
};

// Gives {} when the Energy dashboard is not set up
export const readEnergyDashboard = async (hass) => {
  try {
    const preferences = await hass.callWS({ type: "energy/get_prefs" });
    return settingsFromPreferences(preferences, hass.states);
  } catch {
    return {};
  }
};

const statistics = (values) => values.filter(Boolean);

// The meters of the Energy dashboard, as statistic ids. Each list is added up.
export const metersFromPreferences = (preferences) => {
  const all = preferences?.energy_sources || [];
  const sources = (type) => all.filter((source) => source.type === type);
  const grid = sources("grid").flatMap((source) => {
    const flows = [...(source.flow_from || []), ...(source.flow_to || [])]; // the form of older versions
    return [source, ...flows];
  });
  return {
    solar: statistics(sources("solar").map((source) => source.stat_energy_from)),
    bought: statistics(grid.map((source) => source.stat_energy_from)),
    sold: statistics(grid.map((source) => source.stat_energy_to)),
    fromBattery: statistics(sources("battery").map((source) => source.stat_energy_from)),
    toBattery: statistics(sources("battery").map((source) => source.stat_energy_to)),
  };
};

export const readMeters = async (hass) => {
  try {
    return metersFromPreferences(await hass.callWS({ type: "energy/get_prefs" }));
  } catch {
    return metersFromPreferences(null);
  }
};
