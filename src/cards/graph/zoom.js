// Which part of the day is shown: { from, to } in minutes.
import { DAY_MINUTES, SLOT } from "./readings.js";

export const WHOLE_DAY = { from: 0, to: DAY_MINUTES };
const SMALLEST = 15; // minutes
const HOUR = 60;

const lastHours = (hours, now) => {
  const to = Math.max(HOUR / 2, Math.min(DAY_MINUTES, Math.ceil(now / SLOT) * SLOT));
  return { from: Math.max(0, to - hours * HOUR), to };
};
const PARTS = { morning: [360, 720], afternoon: [720, 1080], evening: [1080, DAY_MINUTES] };

// The buttons under the graph. peak: { start, end } or null. now: the minute until which there are readings.
export const rangeButtons = (peak, now) => {
  const part = (id, label, title) => {
    const [from, to] = PARTS[id];
    return { id, label, title, view: { from, to } };
  };
  const buttons = [
    { id: "hour", label: "1h", title: "Last hour", view: lastHours(1, now) },
    { id: "hours", label: "3h", title: "Last 3 hours", view: lastHours(3, now) },
    part("morning", "AM", "Morning"),
    part("afternoon", "PM", "Afternoon"),
    part("evening", "Eve", "Evening"),
  ];
  if (peak) {
    const to = peak.end > peak.start ? peak.end : DAY_MINUTES;
    buttons.push({ id: "peak", label: "Peak", title: "Peak hours", view: { from: peak.start, to } });
  }
  buttons.push({ id: "day", label: "Day", title: "Whole day", view: WHOLE_DAY });
  return buttons.map((button) => ({ ...button, isAhead: button.view.from >= now }));
};

const roundToSlot = (minute) => Math.round(minute / SLOT) * SLOT;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// One end of the shown part goes to a minute; the other stays
export const moveEdge = (view, edge, minute) =>
  edge === "from"
    ? { ...view, from: clamp(roundToSlot(minute), 0, view.to - SMALLEST) }
    : { ...view, to: clamp(roundToSlot(minute), view.from + SMALLEST, DAY_MINUTES) };

// A part drawn from one minute to another, or null when it is too short
export const between = (a, b) => {
  const [from, to] = [Math.min(a, b), Math.max(a, b)].map((minute) =>
    clamp(roundToSlot(minute), 0, DAY_MINUTES),
  );
  return to - from >= SMALLEST ? { from, to } : null;
};

// The whole shown part starts at another minute
export const slideTo = (view, from) => {
  const length = view.to - view.from;
  const start = clamp(roundToSlot(from), 0, DAY_MINUTES - length);
  return { from: start, to: start + length };
};

// Two fingers: `anchor` (a minute) stays at its place (0 to 1 of the width) while the length changes
export const zoomAround = (anchor, place, length) => {
  const span = clamp(length, SMALLEST, DAY_MINUTES);
  const from = clamp(anchor - place * span, 0, DAY_MINUTES - span);
  return { from, to: from + span };
};

export const isWholeDay = ({ from, to }) => to - from >= DAY_MINUTES - 1;
