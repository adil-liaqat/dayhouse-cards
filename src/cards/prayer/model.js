// What the card says at a moment. Nothing is drawn here, so it can be tested on its own.
import { MIN } from "../../shared/time.js";
import { english } from "../../languages/index.js";
import { monthName } from "../../shared/hijri.js";
import { moonWords } from "../../shared/moon.js";
import { buildSchedule, findPeriod, iqamahAt } from "./schedule.js";
import { dial, headline, prayerName, progress, topLine } from "./words.js";

const DHUHR = 1;

// The iqamah of each prayer today; ok: it is inside its own prayer
const iqamahToday = ({ config, iqamah, schedule, fast }) => {
  if (!config.iqamah) {
    return [];
  }
  return schedule.prayers.map(({ id, from, to }) => {
    const usual = id === "dhuhr" && schedule.isFriday ? iqamah.jummah : iqamah[id];
    const inRamadan = fast ? iqamah[`r_${id}`] : "";
    const at = iqamahAt(inRamadan || usual, schedule.day, from);
    return at && { at, ok: at >= from && at < to };
  });
};

const eidPrayerToday = ({ eid, iqamah, schedule }) => {
  const at = eid && eid.day === 1 ? iqamahAt(iqamah[eid.id], schedule.day, schedule.sunrise) : null;
  return at && { at, ok: at >= schedule.opens && at < schedule.noon };
};

// The time the mosque prays in this part of the day
const mosqueTime = ({ period, calls, eidPrayer }) => {
  const call = period.isNight ? null : calls[period.current];
  if (call && call.ok) {
    return call.at;
  }
  return period.isEidMorning && eidPrayer && eidPrayer.ok ? eidPrayer.at : null;
};

// The Eid prayer while it is still ahead this morning. The first look of the card has no countdown to it.
const awaitedEid = ({ config, now, period, eidPrayer }) => {
  const isAhead = period.isEidMorning && eidPrayer && eidPrayer.ok && now < eidPrayer.at;
  return isAhead && config.look !== "bar" ? eidPrayer.at : null;
};

const boxState = ({ period, now, eidWait }, prayer, index) => {
  if (index === period.current) {
    return period.isLate ? "late" : "now";
  }
  if (period.current < 0 && index === DHUHR && !eidWait) {
    return "now"; // the next one, between prayers
  }
  return !period.isNight && prayer.to <= now ? "past" : "";
};

// The end that the large line names
const shownEnd = ({ config, period }) => (config.end_times || period.stop ? period.to : null);

const aboutPrayer = ({ period, schedule }) => {
  if (period.stop === "sunrise") {
    return "sunrise";
  }
  return period.current >= 0 ? schedule.prayers[period.current].id : "dhuhr";
};

// The question of day 29, or its answer, with the words for it
const moonTonight = ({ config, now, schedule, calendar, t }) => {
  const isWanted = config.ask_moon && (config.hijri || config.ramadan) && now >= schedule.maghrib;
  const moon = isWanted ? calendar.moon(schedule.day) : null;
  return moon && { ...moon, ...moonWords(moon, config.spelling, t) };
};

// times: minutes after midnight. iqamah: from inUse() in iqamah.js. calendar: from hijriCalendar().
export const prayerModel = ({
  config,
  times,
  now: exact,
  calendar,
  iqamah = {},
  clock,
  t = english,
  admin = false,
}) => {
  const now = new Date(Math.floor(exact / MIN) * MIN);
  const schedule = buildSchedule(config, times, now);
  const { day } = schedule;
  const eid = config.ramadan ? calendar.eid(day) : null;
  const fast = config.ramadan ? calendar.fast(day) : 0;
  const isEidDay = !!eid && eid.day === 1;
  const period = findPeriod(schedule, now, { isEidDay, endTimes: config.end_times });

  const situation = { config, now, clock, calendar, schedule, period, eid, fast, iqamah, t };
  situation.calls = iqamahToday(situation);
  situation.eidPrayer = eidPrayerToday(situation);
  situation.mosqueAt = mosqueTime(situation);
  situation.eidWait = awaitedEid(situation);

  const moon = moonTonight(situation);
  situation.isMoonAsked = !!moon && !moon.answered && admin;

  const line = topLine(situation);
  if (moon && moon.answered) {
    line.said = { text: moon.text, short: moon.short, change: admin };
  }
  const hijri = config.hijri ? calendar.of(day) : null;
  const { fajr, sunrise, dhuhr, asr, maghrib, isha, opens, noon, nextFajr } = schedule;
  const { bar, under, goal } = progress(situation);
  return {
    now,
    day,
    cur: period.current,
    stop: period.stop,
    last: period.isLate,
    line,
    big: headline(situation),
    ends: shownEnd(situation),
    bar,
    under,
    dial: dial(situation, goal),
    eidWait: situation.eidWait,
    moon: situation.isMoonAsked ? moon : null,
    eid: eid && { ...eid, name: t(`eid.${eid.id}`) },
    fast,
    starts: { fajr, sunrise, dhuhr, asr, maghrib, isha, opens, noon, nextFajr },
    prayers: schedule.prayers,
    hijri: hijri && {
      day: hijri.day,
      month: monthName(hijri.month, config.spelling, t),
      year: hijri.year,
    },
    boxes: schedule.prayers.map((prayer, index) => ({
      id: prayer.id,
      name: prayerName(situation, index),
      time: prayer.from,
      iqamah: situation.calls[index] || null,
      state: boxState(situation, prayer, index),
    })),
    about: aboutPrayer(situation),
  };
};

// Whether an iqamah falls inside its prayer, in words for the window. row: { day, name, from, to }
export const iqamahHint = (value, { day, name, from, to }, { clock, t }) => {
  const at = iqamahAt(value, day, from);
  if (!at) {
    return { at: null };
  }
  const time = clock(at);
  if (at < from) {
    return { at, ok: false, text: t("mosque.before", { time, prayer: name }) };
  }
  if (at >= to) {
    return { at, ok: false, text: t("mosque.too_late", { time, prayer: name }) };
  }
  return { at, ok: true, text: value[0] === "+" ? t("mosque.today", { time }) : "" };
};
