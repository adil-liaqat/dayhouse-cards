// The fields for sensors that the energy cards share on their settings screens.
import { nameField, PEAK_TIMES, sensorField } from "./energy-settings.js";
import { field } from "./fields.js";

export const solarFields = () => [field.sensors("solar_power", "Power, one sensor for each group of panels")];

export const batteryFields = () => [
  field.sensor("battery_level", "Charge, in percent"),
  field.sensor("battery_power", "Power"),
  field.on(
    "battery_invert",
    "A plus number means charging",
    "Turn on when “charging” and “in use” are the wrong way round",
  ),
  field.sensor("battery_voltage", "Voltage (optional)"),
];

export const gridFields = () => [
  field.sensor("grid_power", "Power"),
  field.on(
    "grid_invert",
    "A plus number means selling",
    "Turn on when “buying” and “selling” are the wrong way round",
  ),
  field.sensor("grid_voltage", "Voltage (optional)"),
  field.sensor("grid_connected", "Connected (optional)", "Off means a power cut", [
    "binary_sensor",
    "sensor",
  ]),
];

export const nameFields = (list, data) =>
  data[list].map((entity) =>
    field.text(nameField(list, entity), `Name of ${entity}`, "Empty: as in Home Assistant"),
  );

export const homeFields = (data) => [
  field.sensor(
    "home_power",
    "Power of the home (optional)",
    "Empty: worked out from solar, battery and grid",
  ),
  field.sensors("appliances", "Appliances, by their power"),
  ...nameFields("appliances", data),
];

// more: fields that only make sense with peak hours
export const peakFields = (data, ...more) => {
  const show = field.on("peak", "My power has peak hours");
  if (!data.peak) {
    return [show];
  }
  // a time is not asked for when a sensor gives it
  const times = [
    ["peak_start", "Start"],
    ["peak_end", "End"],
  ].filter(([key]) => !data[sensorField(key)]);
  return [
    show,
    ...(times.length ? [field.row(...times.map(([key, label]) => field.time(key, label)))] : []),
    field.timeSensor(sensorField("peak_start"), "Start from a sensor (optional)"),
    field.timeSensor(
      sensorField("peak_end"),
      "End from a sensor (optional)",
      "The sensor holds a time like 17:00, or a date with a time",
    ),
    ...more,
  ];
};

export const countText = (number, word) => {
  if (!number) {
    return `No ${word}s`;
  }
  return number === 1 ? `1 ${word}` : `${number} ${word}s`;
};
export const peakSummary = (data) => {
  if (!data.peak) {
    return "Off";
  }
  const [start, end] = PEAK_TIMES.map((key) => (data[sensorField(key)] ? null : data[key].slice(0, 5)));
  return start || end ? `${start || "a sensor"} to ${end || "a sensor"}` : "Start and end from sensors";
};
