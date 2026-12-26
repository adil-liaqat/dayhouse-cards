// Sample prayer times and events, the same in every year.
import { RealDate } from "./clock.js";

const DAY = 864e5;
const SUNDAY = 0;
const TUESDAY = 2;

// Prayer times that change over the year, as minutes in the local time of this device
export const prayerTimes = (date) => {
  const newYear = new RealDate(date.getFullYear(), 0, 1);
  const dayOfYear = Math.round(
    (new RealDate(date.getFullYear(), date.getMonth(), date.getDate()) - newYear) / DAY,
  );
  const winter = Math.cos(((dayOfYear + 10) / 365) * 2 * Math.PI); // 1 in December, -1 in June
  return {
    fajr: Math.round(285 + 47 * winter),
    sunrise: Math.round(360 + 58 * winter),
    dhuhr: 735,
    asr: Math.round(950 - 20 * winter),
    maghrib: Math.round(1090 - 66 * winter),
    isha: Math.round(1175 - 64 * winter),
  };
};

// A place where the sun rises and sets at these times, so Sehri and Iftar of other days can be worked out
export const samplePlace = (date, times) => {
  const noon = new RealDate(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  const timeZone = -noon.getTimezoneOffset() / 60;
  const sunNoon = (times.sunrise + times.maghrib) / 2;
  return { latitude: 30, longitude: 15 * timeZone - (sunNoon - 720) / 4 };
};

const twoDigits = (number) => String(number).padStart(2, "0");
const dateKey = (date) =>
  `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;

const allDay = (year, month, day, summary, length = 1) => ({
  summary,
  start: { date: dateKey(new RealDate(year, month - 1, day)) },
  end: { date: dateKey(new RealDate(year, month - 1, day + length)) },
});
const oneHour = (year, month, day, hour, summary) => ({
  summary,
  start: { dateTime: new RealDate(year, month - 1, day, hour).toISOString() },
  end: { dateTime: new RealDate(year, month - 1, day, hour + 1).toISOString() },
});

// The first such weekday from the 22nd on
const lateWeekday = (year, month, weekday) =>
  22 + ((weekday - new RealDate(year, month - 1, 22).getDay() + 7) % 7);
const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);

// A school with something on most days. Hours may have a fraction, and go on after midnight.
const WEEKLY = [
  { weekday: 0, from: 13, to: 15, summary: "Sports day" },
  { weekday: 1, from: 9.5, to: 10, summary: "Assembly" },
  { weekday: 1, from: 16, to: 17, summary: "Swimming" },
  { weekday: 3, from: 9, to: 10, summary: "Reading class" },
  { weekday: 3, from: 11, to: 12.5, summary: "Science project" },
  { weekday: 3, from: 14, to: 14.75, summary: "School pickup" },
  { weekday: 3, from: 14.25, to: 15.25, summary: "Parents meeting" },
  { weekday: 3, from: 17.5, to: 19, summary: "Football" },
  { weekday: 4, from: 10, to: 11, summary: "Music lesson" },
  { weekday: 6, from: 22, to: 25, summary: "Night walk" },
];
const schoolEvents = (year) => {
  const events = [allDay(year, 12, 23, "School trip")];
  for (let day = 1; day <= 366; day++) {
    const date = new RealDate(year, 0, day);
    for (const { from, to, summary } of WEEKLY.filter(({ weekday }) => weekday === date.getDay())) {
      const [start, end] = [from, to].map((hour) => new RealDate(year, 0, day, 0, hour * 60).toISOString());
      events.push({ summary, start: { dateTime: start }, end: { dateTime: end } });
    }
  }
  return events;
};

const CALENDARS = {
  holidays: (year) => [
    allDay(year, 1, 1, "New Year"),
    allDay(year, 5, 1, "Labour Day"),
    allDay(year, 8, 14, "Independence Day"),
    allDay(year, 11, 9, "Autumn holiday"),
    allDay(year, 12, 25, "Winter holiday"),
    ...(year === 2027 ? [allDay(2027, 3, 9, "Eid al-Fitr (tentative)", 3)] : []),
  ],
  birthdays: (year) => [
    allDay(year, 1, 19, "Birthday"),
    allDay(year, 11, 8, "Birthday"),
    allDay(year, 12, 30, "Birthday"),
  ],
  family: (year) => [
    allDay(year, 2, 19, "Weekend trip", 3),
    ...MONTHS.map((month) => allDay(year, month, lateWeekday(year, month, SUNDAY), "Family dinner")),
  ],
  work: (year) =>
    MONTHS.map((month) => oneHour(year, month, lateWeekday(year, month, TUESDAY), 15, "Team meeting")),
  school: schoolEvents,
};

const moment = ({ date, dateTime }) => new RealDate(dateTime || `${date}T00:00:00`);

export const sampleEvents = (calendar, from, to) => {
  const events = [];
  for (let year = from.getFullYear(); year <= to.getFullYear(); year++) {
    events.push(...CALENDARS[calendar](year));
  }
  return events.filter((event) => moment(event.start) < to && moment(event.end) > from);
};
