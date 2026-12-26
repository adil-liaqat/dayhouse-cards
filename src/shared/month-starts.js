// First days of Hijri months, as a list of { y, m, d } between two days.
import { addDays, DAY } from "./time.js";

const JULIAN_UNIX_EPOCH = 2440588; // the Julian day number of 1 January 1970
const CIVIL_EPOCH = 1948440; // and of 1 Muharram 1

// The fixed (tabular) calendar: months of 30 and 29 days, with 11 leap years in 30
const civilStart = (year, month) => {
  const leapDays = Math.floor((3 + 11 * year) / 30);
  const julianDay = Math.ceil(29.5 * (month - 1)) + (year - 1) * 354 + leapDays + CIVIL_EPOCH;
  const utc = new Date((julianDay - JULIAN_UNIX_EPOCH) * DAY);
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
};

export const civilMonths = (from, to) => {
  const months = [];
  const firstYear = Math.floor(((from.getFullYear() - 622) * 33) / 32) - 1; // surely before `from`
  for (let index = 0; ; index++) {
    const y = firstYear + Math.floor(index / 12);
    const m = (index % 12) + 1;
    const d = civilStart(y, m);
    if (d > to) {
      return months;
    }
    if (d >= from) {
      months.push({ y, m, d });
    }
  }
};

const readHijri = (format, date) => {
  const noon = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  const parts = format.formatToParts(noon).map(({ type, value }) => [type, parseInt(value, 10)]);
  return Object.fromEntries(parts);
};

// The Umm al-Qura calendar of Saudi Arabia comes with the browser; null when it is not there
export const saudiMonths = (from, to) => {
  const format = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
  });
  if (format.resolvedOptions().calendar !== "islamic-umalqura") {
    return null;
  }
  const months = [];
  let date = from;
  while (date <= to) {
    const { day, month, year } = readHijri(format, date);
    if (!day) {
      return null;
    }
    if (day === 1) {
      months.push({ y: year, m: month, d: date });
    }
    const daysToSkip = day === 1 || day >= 29 ? Math.max(1, 30 - day) : 29 - day;
    date = addDays(date, daysToSkip);
  }
  return months;
};
