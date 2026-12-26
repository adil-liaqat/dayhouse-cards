// The colours of the white inverter and the white battery with lamps: [light, dark]. Two colours go from top to bottom.
export const CABINET = {
  boxFront: [
    ["#fff", "#edf0f3"],
    ["#dfe3e6", "#b6bcc2"],
  ],
  // the lower sides of the battery with lamps
  wings: [
    ["#e3e7eb", "#d3d9de"],
    ["#b4bac0", "#8f969d"],
  ],
  boxSide: ["#cdd4db", "#838a91"],
  boxTop: ["#f7f9fa", "#eceff1"],
  black: ["#1a1d20", "#08090a"], // the black panel, the switch and the plugs
  panelMark: ["#c9d0d6", "#c9d0d6"],
  panelLampOff: ["#4a5056", "#3a4047"],
  panelScreen: ["#3f63d6", "#3f63d6"],
  panelScreenBar: ["#5fc3ff", "#5fc3ff"],
  // the inverter
  face: ["#d5d9dd", "#a9afb5"],
  cover: ["#e3e7eb", "#cdd2d7"],
  coverEdge: ["#9aa5b0", "#737a81"],
  screen: ["#fdfefe", "#10161c"],
  screenEdge: ["#2f9fe0", "#2f9fe0"],
  off: ["#b4bdc6", "#46505a"], // a lamp or a light on the screen
  lampOn: ["#22a94f", "#22a94f"],
  alarmOff: ["#fff", "#fff"],
  sign: ["#ffd91a", "#ffd91a"],
  signEdge: ["#2b2b2b", "#2b2b2b"],
};

// The battery with the line of light. It is dark in both themes, so that the light is easy to see.
export const GRAPHITE = {
  boxFront: [
    ["#4f5861", "#3a4149"],
    ["#454b52", "#2f3439"],
  ],
  boxSide: ["#30363d", "#5d646b"],
  boxTop: ["#78828c", "#7d858c"],
  foot: ["#2a2f35", "#52585e"],
  vent: ["#171a1e", "#24282c"],
  track: ["#262b31", "#1b1e22"], // the part of the line that is off
  mark: ["#e6eaee", "#cdd3d8"],
  charge: ["#35e58a", "#35e58a"],
  low: ["#ffb545", "#ffb545"],
  critical: ["#ff5252", "#ff5252"],
  shine: ["#fff", "#fff"],
};
