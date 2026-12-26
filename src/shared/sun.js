// Where the sun is, from the date and the place. Accurate to about a minute, which is enough for the cards.
import { at, DAY } from "./time.js";

const RAD = Math.PI / 180;
const UNIX_EPOCH = 2440587.5; // as a Julian day
const J2000 = 2451545;
const TILT = 23.439 * RAD; // of the Earth
export const HORIZON = 0.833; // degrees below the horizon when the sun rises and sets
const DAWN = 18; // degrees at Fajr
export const MORNING = -1;
export const EVENING = 1;

// The declination of the sun, and how many hours the sundial is ahead of the clock
const sunAt = (julianDay) => {
  const days = julianDay - J2000;
  const anomaly = (357.529 + 0.98560028 * days) * RAD;
  const meanLongitude = 280.459 + 0.98564736 * days;
  const longitude = (meanLongitude + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * RAD;
  const ascension = Math.atan2(Math.cos(TILT) * Math.sin(longitude), Math.cos(longitude)) / RAD / 15;
  const difference = meanLongitude / 15 - ascension;
  return {
    declination: Math.asin(Math.sin(TILT) * Math.sin(longitude)),
    ahead: difference - 24 * Math.round(difference / 24),
  };
};

// Minutes after midnight when the sun is `degrees` below the horizon, or null where that does not happen
export const sunMinutes = (day, { latitude, longitude }, degrees, side) => {
  const noon = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12);
  const timeZone = -noon.getTimezoneOffset() / 60;
  const julianDay = Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / DAY + UNIX_EPOCH;
  const north = latitude * RAD;
  let hour = 12 + side * 6;
  for (let round = 0; round < 4; round++) {
    const { declination, ahead } = sunAt(julianDay + (hour - timeZone) / 24);
    const cosine =
      (-Math.sin(degrees * RAD) - Math.sin(north) * Math.sin(declination)) /
      (Math.cos(north) * Math.cos(declination));
    const sunNoon = 12 + timeZone - longitude / 15 - ahead;
    hour = sunNoon + (side * Math.acos(cosine)) / RAD / 15;
  }
  return Number.isFinite(hour) ? hour * 60 : null;
};

export const placeOf = (hass) => {
  const latitude = Number(hass.config?.latitude ?? NaN);
  const longitude = Number(hass.config?.longitude ?? NaN);
  return Number.isFinite(latitude) && Number.isFinite(longitude) ? { latitude, longitude } : null;
};

const MAX_SHIFT = { fajr: 60, maghrib: 30 }; // minutes; more means the sensors are of another place

// Sehri and Iftar of any day: today's sensors, moved by how the sun changes until that day. That way the
// calculation method of the sensors is kept. times: today's minutes { fajr, maghrib }.
// Returns (day) => { sehri, iftar } as dates, or null when it cannot be known.
export const fastTimes = ({ times, today, place }) => {
  const unknown = () => null;
  if (!place || times?.fajr === undefined || times?.maghrib === undefined) {
    return unknown;
  }
  const calculate = (day) => ({
    fajr: sunMinutes(day, place, DAWN, MORNING),
    maghrib: sunMinutes(day, place, HORIZON, EVENING),
  });
  const now = calculate(today);
  const shift = { fajr: times.fajr - now.fajr, maghrib: times.maghrib - now.maghrib };
  const isOtherPlace = Object.keys(shift).some((key) => Math.abs(shift[key]) > MAX_SHIFT[key]);
  if (now.fajr === null || now.maghrib === null || isOtherPlace) {
    return unknown;
  }
  return (day) => {
    const { fajr, maghrib } = calculate(day);
    if (fajr === null || maghrib === null) {
      return null;
    }
    return {
      sehri: at(day, Math.round(fajr + shift.fajr)),
      iftar: at(day, Math.round(maghrib + shift.maghrib)),
    };
  };
};
