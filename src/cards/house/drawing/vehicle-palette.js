// The colours of the electric car, the motorbike and the open garage: [light, dark].
export const VEHICLE_COLORS = {
  vehicle: ["#d6318f", "#ff7ac6"], // its power and its charge
  vehicleShadow: [0.3, 0.6], // opacity
  chargingCable: ["#5f6b77", "#0b0d0f"],
  carWindow: ["#27313b", "#10151a"],
  carGlass: ["#2b3742", "#151b21"],
  carGlassShine: ["#5e7386", "#4a5c6c"],
  carLamp: ["#fff6d6", "#fff3c4"],
  carRearLamp: ["#e8333c", "#e8333c"],
  carTyre: ["#15181b", "#15181b"],
  carRim: ["#aab4be", "#8b949d"],
  carSpokes: ["#23282d", "#23282d"],
  bikeTyre: ["#39414a", "#0c0e10"],
  bikeTyreEdge: ["#6b7683", "#4b545d"],
  bikeWheel: ["#e6ebf0", "#252b31"],
  bikeMetal: ["#cfd6dd", "#8a939c"],
  bikeSeat: ["#39414a", "#15191d"],
  bikeEdge: ["#68839e", "#8c96a1"],
  bikeHandle: ["#39414a", "#aab3bc"],
  bikeBattery: ["#dfe5eb", "#262c32"],
  bikeLamp: ["#fff4c9", "#fff1b8"],
  bikeLampEdge: ["#506a84", "#626b75"],
  roofShade: [0.13, 0.32], // opacity, on the wall under the roof
  garageFrame: ["#f7f9fa", "#4a5056"],
  garageFloor: ["#b9b3a4", "#3b362c"],
  garageCeiling: ["#d9c79c", "#6b5732"],
  garageShelves: ["#8f8161", "#2c2519"],
  garageLamp: ["#fff0c2", "#fff0c2"],
  garageLight: ["#ffc85e", "#ffc85e"],
  garageLightOpacity: [0.3, 0.2],
  rolledDoor: ["#aeb7bf", "#6b737b"],
};
// From top to bottom
export const VEHICLE_GRADIENTS = {
  bikeBody: [
    ["#8ba6c0", "#68839e"],
    ["#c6ced7", "#8c96a1"],
  ],
  garageBack: [
    ["#e2cd9c", "#c3b48f"],
    ["#8a6f3c", "#4d4028"],
  ],
  garageWall: [
    ["#f0dcaa", "#cdbd96"],
    ["#a18246", "#5a4a2d"],
  ],
};
// The paint of the car: in the shade, on its side, and where light falls on it
export const CAR_PAINT = {
  white: [
    { shade: "#8fa0b0", side: "#d3dce4", shine: "#eef2f6" },
    { shade: "#737d87", side: "#bcc5ce", shine: "#eef1f4" },
  ],
  red: [
    { shade: "#7f1420", side: "#c4212f", shine: "#e4505a" },
    { shade: "#5d0f18", side: "#ab1c29", shine: "#e0505a" },
  ],
  blue: [
    { shade: "#1b3a6b", side: "#2f5fa8", shine: "#6d97d6" },
    { shade: "#172f57", side: "#2b5596", shine: "#6f99d8" },
  ],
  grey: [
    { shade: "#3f474f", side: "#6c7680", shine: "#99a3ad" },
    { shade: "#33393f", side: "#626b74", shine: "#98a2ac" },
  ],
  black: [
    { shade: "#14171a", side: "#2c3136", shine: "#5b636b" },
    { shade: "#16191c", side: "#30363c", shine: "#69727b" },
  ],
};
