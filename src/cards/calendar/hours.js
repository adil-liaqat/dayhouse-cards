// Where events stand between the hours of a day. Times are in minutes after midnight.
const HOUR = 60;
const DAY_MINUTES = 1440;
const USUAL = { from: 8 * HOUR, to: 20 * HOUR }; // always shown

// Without the end of a night that began the day before. It has its place in that day.
export const withoutNights = (plans) =>
  plans.map((plan) => ({
    ...plan,
    timed: plan.timed.filter(({ isRest, to }) => !(isRest && to <= USUAL.from)),
  }));

// The hours to show so that every event, and every other moment, is in them
export const hoursFor = (plans, moments = []) => {
  const events = plans.flatMap(({ timed }) => timed);
  const from = Math.min(USUAL.from, ...events.map((event) => event.from), ...moments);
  const to = Math.max(USUAL.to, ...events.map((event) => event.to), ...moments);
  return {
    from: Math.floor(from / HOUR) * HOUR,
    to: Math.min(DAY_MINUTES, Math.ceil(to / HOUR) * HOUR),
  };
};
export const fullHours = ({ from, to }) =>
  Array.from({ length: (to - from) / HOUR + 1 }, (_, index) => from + index * HOUR);

// Puts events of one group beside each other: each takes the first lane that is free
const inLanes = (group) => {
  const ends = [];
  const placed = group.map((event) => {
    const free = ends.findIndex((end) => end <= event.from);
    const lane = free < 0 ? ends.length : free;
    ends[lane] = event.to;
    return { ...event, lane };
  });
  return placed.map((event) => ({ ...event, lanes: ends.length }));
};

// Events that touch each other in time share the width: { …event, lane, lanes }
export const besideEachOther = (events) => {
  const groups = [];
  let end = -1;
  for (const event of [...events].sort((a, b) => a.from - b.from || b.to - a.to)) {
    if (event.from >= end) {
      groups.push([]);
    }
    groups.at(-1).push(event);
    end = Math.max(end, event.to);
  }
  return groups.flatMap(inLanes);
};
