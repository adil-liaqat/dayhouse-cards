// Line icons of the settings screens and the cards, on a 24 by 24 grid.
const PATHS = {
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3.5 2",
  mosque: "M5 20v-7h14v7M4 20h16M6 13c0-4 6-5 6-8 0 3 6 4 6 8M12 20v-4",
  moon: "M19 14.5A8 8 0 1 1 9.5 5a6.5 6.5 0 0 0 9.5 9.5Z",
  hourglass: "M6 3h12M6 21h12M7 3c0 5 10 6 10 9s-10 4-10 9M17 3c0 5-10 6-10 9s10 4 10 9",
  palette: "M12 4a8 8 0 1 0 0 16c2 0 1-2 1.5-3s6.5 0 6.5-5a8 8 0 0 0-8-8ZM8 11h.01M12 8h.01M16 11h.01",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  "calendar-check": "M4 6h16v14H4zM4 10.5h16M8 3v4M16 3v4M9 15l2 2 4-4",
  list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  chevron: "M6 9l6 6 6-6",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5",
  battery: "M7 6h10v15H7zM10 3h4v3M10 12h4M10 16h4",
  car: "M4 16.500v-4l2-1 2-4.500h7l3 4.500 2.500 1v4H4M8 16.500a2 2 0 1 0 .01 0M16.500 16.500a2 2 0 1 0 .01 0",
  globe:
    "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c3 3 3.500 6 3.500 9s-.5 6-3.500 9c-3-3-3.500-6-3.500-9s.5-6 3.500-9Z",
  pylon: "M9 21 12 3l3 18M6 8h12M8 13h8",
  home: "M4 11 12 4l8 7M6 10v10h12V10",
  bolt: "M13 3 6 13h5l-1 8 7-10h-5l1-8Z",
  bars: "M5 20V10M12 20V4M19 20v-7",
};

export const icon = (name, className = "") =>
  `<svg class="icon ${className}" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;
