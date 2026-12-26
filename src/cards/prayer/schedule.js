// The times of a day as dates, and which part of the day it is now.
import { addDays, at, midnight, MIN } from "../../shared/time.js";
import { PRAYERS } from "./config.js";

const FRIDAY = 5;
export const MAGHRIB = PRAYERS.indexOf("maghrib");
export const ISHA = PRAYERS.indexOf("isha");
const NO_BREAKS = { after_sunrise: 0, before_dhuhr: 0, before_sunset: 0 };

const plusMinutes = (date, minutes) => new Date(+date + minutes * MIN);
export const dayBefore = (date) => new Date(addDays(date, -1).setHours(date.getHours(), date.getMinutes()));

// An iqamah value of a prayer as a date: "+10" counts from its start, "13:30" is a time of that day.
export const iqamahAt = (value, day, start) => {
  if (!value) {
    return null;
  }
  if (value[0] === "+") {
    return plusMinutes(start, Number(value.slice(1)));
  }
  const [hours, minutes] = value.split(":").map(Number);
  return at(day, hours * 60 + minutes);
};

// times: minutes after midnight of fajr, sunrise, dhuhr, asr, maghrib and isha
export const buildSchedule = (config, times, now) => {
  const day = midnight(now);
  const isFriday = day.getDay() === FRIDAY;
  const breaks = config.end_times ? config.no_prayer : NO_BREAKS;
  const start = Object.fromEntries(Object.entries(times).map(([id, minutes]) => [id, at(day, minutes)]));
  if (start.isha < start.maghrib) {
    start.isha = at(addDays(day, 1), times.isha); // after midnight, in the far north
  }
  const nextFajr = at(addDays(day, 1), times.fajr);
  const ends = [start.sunrise, start.asr, start.maghrib, start.isha, nextFajr];
  return {
    day,
    isFriday,
    breaks,
    ...start,
    nextFajr,
    opens: plusMinutes(start.sunrise, breaks.after_sunrise), // prayer is allowed again after sunrise
    noon: plusMinutes(start.dhuhr, -breaks.before_dhuhr), // no prayer from here until Dhuhr
    late: plusMinutes(start.maghrib, -breaks.before_sunset), // only today's Asr from here until sunset
    prayers: PRAYERS.map((id, index) => ({
      id,
      from: start[id],
      to: ends[index],
    })),
  };
};

const findBreak = (schedule, now) => {
  if (now >= schedule.sunrise && now < schedule.opens) {
    return "sunrise";
  }
  return now >= schedule.noon && now < schedule.dhuhr ? "noon" : "";
};

const findCurrent = (schedule, now) => {
  if (now >= schedule.fajr) {
    return schedule.prayers.findIndex((prayer) => now >= prayer.from && now < prayer.to);
  }
  return now < dayBefore(schedule.isha) ? MAGHRIB : ISHA; // still the night of yesterday
};

const findSpan = (schedule, period, endTimes) => {
  const { fajr, sunrise, dhuhr, maghrib, isha, opens, noon, prayers } = schedule;
  if (period.stop === "sunrise") {
    return [sunrise, opens];
  }
  if (period.stop === "noon") {
    return [noon, dhuhr];
  }
  if (period.isNight) {
    return period.current === MAGHRIB ? [dayBefore(maghrib), dayBefore(isha)] : [dayBefore(isha), fajr];
  }
  if (period.current >= 0) {
    return [prayers[period.current].from, prayers[period.current].to];
  }
  return [opens, period.isEidMorning && endTimes ? noon : dhuhr];
};

// current: the index of the prayer now, -1 between prayers. stop: "sunrise" or "noon" while no prayer is allowed.
export const findPeriod = (schedule, now, { isEidDay, endTimes }) => {
  const stop = findBreak(schedule, now);
  const period = {
    stop,
    isNight: now < schedule.fajr,
    current: findCurrent(schedule, now),
    isLate: endTimes && now >= schedule.late && now < schedule.maghrib,
    isEidMorning: isEidDay && !stop && now >= schedule.sunrise && now < schedule.dhuhr,
  };
  const [from, to] = findSpan(schedule, period, endTimes);
  return { ...period, from, to };
};
