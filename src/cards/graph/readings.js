// Working with readings of a day: sorted lists of [minute of the day, value], where null means no value.
// A reading counts until the next one.
export const DAY_MINUTES = 1440;
export const SLOT = 5; // minutes of one average

// The same readings with other values; a gap in the data ends the reading before it
export const convert = (rows, toValue, gaps = []) => {
  const readings = rows.map(([minute, state]) => {
    const value = toValue(state);
    return [Math.max(0, minute), Number.isFinite(value) ? value : null];
  });
  gaps.forEach(({ from }) => readings.push([from, null]));
  return readings.sort((a, b) => a[0] - b[0]);
};

// Adds several sensors up at every moment one of them reported. parts: [{ readings, sign }]
export const addUp = (parts) => {
  if (parts.length === 1 && parts[0].sign === 1) {
    return parts[0].readings;
  }
  const minutes = [...new Set(parts.flatMap(({ readings }) => readings.map(([minute]) => minute)))];
  const positions = parts.map(() => -1); // the last reading of each part so far; time only goes forward
  return minutes
    .sort((a, b) => a - b)
    .map((minute) => {
      const values = parts.map(({ readings, sign }, index) => {
        while (readings[positions[index] + 1]?.[0] <= minute) {
          positions[index]++;
        }
        const value = readings[positions[index]]?.[1];
        return value === undefined || value === null ? value : value * sign;
      });
      const known = values.filter((value) => value !== undefined);
      const isGap = values.includes(null) || !known.length;
      return [minute, isGap ? null : known.reduce((sum, value) => sum + value, 0)];
    });
};

// Averages of five minutes, weighted by time, so a short peak does not count for more than it lasted.
// Each is { average, minutes: how much of the slot is known }, or null.
export const averageSlots = (readings, end) => {
  const count = Math.ceil(end / SLOT);
  const slots = Array.from({ length: count }, () => ({ area: 0, minutes: 0 }));
  readings.forEach(([from, value], index) => {
    const to = Math.min(end, readings[index + 1]?.[0] ?? end);
    if (value === null) {
      return;
    }
    for (let slot = Math.floor(from / SLOT); slot * SLOT < to; slot++) {
      const minutes = Math.min(to, (slot + 1) * SLOT) - Math.max(from, slot * SLOT);
      if (minutes > 0) {
        slots[slot].area += value * minutes;
        slots[slot].minutes += minutes;
      }
    }
  });
  return slots.map(({ area, minutes }) => (minutes ? { average: area / minutes, minutes } : null));
};

// Energy in kWh between two minutes: { above, below } zero
export const energyBetween = (slots, from, to) => {
  const energy = { above: 0, below: 0 };
  slots.slice(Math.floor(from / SLOT), Math.ceil(to / SLOT)).forEach((slot) => {
    if (slot) {
      energy[slot.average >= 0 ? "above" : "below"] += (Math.abs(slot.average) * slot.minutes) / 60;
    }
  });
  return energy;
};

// The value at a minute, from the reading before it
export const valueAt = (readings, minute) => {
  let low = 0;
  let high = readings.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (readings[middle][0] <= minute) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return low ? readings[low - 1][1] : null;
};

// Spans in which a test is true for the state: [{ from, to }]. The test may give null when it cannot tell.
export const spansWhere = (rows, test, end) => {
  const spans = [];
  let from = null;
  for (const [minute, state] of rows) {
    const isTrue = test(state);
    if (isTrue && from === null) {
      from = Math.max(0, minute);
    } else if (isTrue === false && from !== null) {
      spans.push({ from, to: minute });
      from = null;
    }
  }
  return from === null ? spans : [...spans, { from, to: end }];
};

const mergeSpans = (spans) => {
  const merged = [];
  for (const span of [...spans].sort((a, b) => a.from - b.from)) {
    const last = merged.at(-1);
    if (last && span.from <= last.to) {
      last.to = Math.max(last.to, span.to);
    } else {
      merged.push({ ...span });
    }
  }
  return merged;
};

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const LONGEST_SILENCE = 10; // minutes without any reading are a gap
const SLOW_SENSORS = 6; // times their usual step, for sensors that report rarely
const LONGEST_POLL = 2; // how long a reading counts before a silence, at most

const wereAllBad = (events, sensorCount) => {
  const badSensors = new Map();
  return events.map(({ minute, sensor, isBad }) => {
    badSensors.set(sensor, isBad);
    return [minute, badSensors.size === sensorCount && [...badSensors.values()].every(Boolean)];
  });
};

const findSilences = (minutes, end) => {
  const steps = minutes.slice(1).map((minute, index) => minute - minutes[index]);
  const usual = median(steps.filter((step) => step > 0)) ?? 1;
  const poll = Math.min(LONGEST_POLL, usual);
  const longest = Math.max(LONGEST_SILENCE, usual * SLOW_SENSORS);
  return [...minutes.slice(1), end]
    .map((to, index) => ({ from: minutes[index] + poll, to }))
    .filter(({ from, to }) => to - from + poll > longest);
};

// When all sensors were unavailable at once, or none of them reported anything for a while.
// sensors: [{ rows, neverRests }]. Home Assistant stores changes only, so a silence means something just when a
// sensor that never rests, like the power of the home, was not at zero. Solar at night may well stay the same.
export const findGaps = (sensors, isUnknown, end) => {
  const events = sensors
    .flatMap(({ rows }, sensor) =>
      rows.map(([minute, state]) => ({ minute: Math.max(0, minute), sensor, isBad: isUnknown(state) })),
    )
    .sort((a, b) => a.minute - b.minute);
  const unavailable = spansWhere(wereAllBad(events, sensors.length), (isGap) => isGap, end);
  const restless = sensors.filter(({ neverRests }) => neverRests);
  const wasBusy = ({ from }) => restless.some(({ rows }) => Boolean(parseFloat(valueAt(rows, from))));
  const good = events.filter(({ isBad }) => !isBad).map(({ minute }) => minute);
  const silences = good.length ? findSilences(good, end).filter(wasBusy) : [];
  return mergeSpans([...unavailable, ...silences]);
};
