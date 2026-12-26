// Sample sensors of a home with solar panels, a battery and the grid, at three moments. Power is in watts:
// battery above 0 is in use, grid above 0 is bought.
export const MOMENTS = {
  sunny: {
    solar_1: 1500,
    solar_2: 1100,
    solar_3: 980,
    solar_4: 1320,
    home: 1150,
    battery: -900,
    grid: -550,
    level: 76,
    pump: 750,
    ac: 0,
  },
  charging: {
    solar_1: 3500,
    solar_2: 2700,
    solar_3: 2950,
    solar_4: 3100,
    home: 1150,
    battery: -900,
    grid: -550,
    level: 76,
    pump: 750,
    car: 3600,
  },
  evening: {
    solar_1: 0,
    solar_2: 0,
    home: 2170,
    battery: 1970,
    grid: 200,
    level: 41,
    pump: 0,
    ac: 1100,
    washer: 450,
    fridge: 120,
  },
  cut: {
    solar_1: 300,
    solar_2: 200,
    home: 620,
    battery: 120,
    grid: 0,
    level: 18,
    fridge: 120,
    isCut: true,
    isCarAway: true,
    isMotorbikeAway: true,
  },
};

const watts = (value, name) => ({
  state: String(value ?? 0),
  attributes: { unit_of_measurement: "W", device_class: "power", friendly_name: name },
});
const sensor = (value, unit, name) => ({
  state: String(value),
  attributes: { unit_of_measurement: unit, friendly_name: name },
});

export const energyStates = (values) => ({
  "sensor.solar_power_1": watts(values.solar_1, "Solar power 1"),
  "sensor.solar_power_2": watts(values.solar_2, "Solar power 2"),
  "sensor.solar_power_3": watts(values.solar_3, "Solar power 3"),
  "sensor.solar_power_4": watts(values.solar_4, "Solar power 4"),
  "sensor.home_power": watts(values.home, "Home power"),
  "sensor.battery_power": watts(values.battery, "Battery power"),
  "sensor.battery_level": sensor(values.level, "%", "Battery level"),
  "sensor.battery_voltage": sensor(51.8, "V", "Battery voltage"),
  "sensor.grid_power": watts(values.grid, "Grid power"),
  "sensor.grid_voltage": sensor(232, "V", "Grid voltage"),
  "binary_sensor.grid_connected": {
    state: values.isCut ? "off" : "on",
    attributes: { friendly_name: "Grid connected" },
  },
  "sensor.peak_start": { state: "18:00", attributes: { friendly_name: "Peak start" } },
  "sensor.peak_end": { state: "2026-12-23T22:00:00", attributes: { friendly_name: "Peak end" } },
  "sensor.water_pump_power": watts(values.pump, "Water pump"),
  "sensor.air_conditioner_power": watts(values.ac, "Air conditioner"),
  "sensor.washing_machine_power": watts(values.washer, "Washing machine"),
  "sensor.fridge_power": watts(values.fridge, "Fridge"),
  "sensor.car_power": watts(values.car, "Car charger"),
  "sensor.car_battery": sensor(values.carLevel ?? 62, "%", "Car battery"),
  "binary_sensor.car_plugged_in": {
    state: values.isCarAway ? "off" : "on",
    attributes: { friendly_name: "Car plugged in" },
  },
  "sensor.motorbike_power": watts(values.motorbike, "Motorbike charger"),
  "sensor.motorbike_battery": sensor(values.motorbikeLevel ?? 84, "%", "Motorbike battery"),
  "device_tracker.motorbike": {
    state: values.isMotorbikeAway ? "not_home" : "home",
    attributes: { friendly_name: "Motorbike" },
  },
  "sensor.solar_today": sensor(14.2, "kWh", "Made today"),
  "sensor.solar_month": sensor(312.4, "kWh", "This month"),
  "sensor.solar_total": sensor(4820, "kWh", "Total"),
});

// What Home Assistant's Energy dashboard would answer
export const ENERGY_PREFERENCES = {
  energy_sources: [
    { type: "solar", stat_energy_from: "sensor.solar_energy_1", stat_rate: "sensor.solar_power_1" },
    { type: "solar", stat_energy_from: "sensor.solar_energy_2", stat_rate: "sensor.solar_power_2" },
    {
      type: "battery",
      stat_energy_from: "sensor.battery_out",
      stat_energy_to: "sensor.battery_in",
      stat_rate: "sensor.battery_power",
      stat_soc: "sensor.battery_level",
    },
    {
      type: "grid",
      stat_energy_from: "sensor.grid_bought",
      stat_energy_to: "sensor.grid_sold",
      stat_rate: "sensor.grid_power",
    },
  ],
  device_consumption: [
    { stat_consumption: "sensor.x", stat_rate: "sensor.water_pump_power" },
    { stat_consumption: "sensor.y", stat_rate: "sensor.air_conditioner_power", name: "Living room AC" },
    { stat_consumption: "sensor.z" },
  ],
};
