// The sentences of the card. Each function gets the whole situation `s`, made in model.js.
import { addDays, MIN, span } from "../../shared/time.js";
import { dayBefore, ISHA, MAGHRIB } from "./schedule.js";

const FAJR = 0;
const DHUHR = 1;
const ASR = 2;
const SEHRI_NOTICE = 90 * MIN;

const percent = (now, from, to) => Math.max(0, Math.min(100, ((now - from) / (to - from)) * 100));

// The name of a prayer today; on Friday, Dhuhr is Jumu'ah
export const prayerName = ({ schedule, t }, index) => {
  const { id } = schedule.prayers[index];
  return t(`prayer.${id === "dhuhr" && schedule.isFriday ? "jummah" : id}`);
};

// The small line over the name
export const topLine = (s) => {
  const { now, clock, mosqueAt, eidPrayer, period, t } = s;
  if (mosqueAt && mosqueAt >= now) {
    const kind = period.isEidMorning ? "eid_prayer" : "iqamah";
    const time = clock(mosqueAt);
    const isNow = +mosqueAt === +now;
    return {
      icon: true,
      text: isNow ? t(`${kind}.now`, { time }) : t(`${kind}.in`, { time, span: span(now, mosqueAt, t) }),
      short: t(`${kind}.at`, { time }),
    };
  }
  if (period.isEidMorning && eidPrayer && !eidPrayer.ok) {
    return { warn: true, text: t("eid_prayer.check") };
  }
  if (period.stop) {
    return { text: t(`break.${period.stop}`) };
  }
  if (period.isLate) {
    return { text: t("late.now"), short: t("late.short") };
  }
  return { text: t(period.current >= 0 || period.isEidMorning ? "now" : "next_prayer") };
};

// The large line: the name, and until when
export const headline = (s) => {
  const { period, schedule, config, clock, t } = s;
  const until = {
    detail: t("until", { time: clock(period.to) }),
    shortDetail: t("until.short", { time: clock(period.to) }),
  };
  if (period.stop) {
    return { name: t("no_prayer"), ...until };
  }
  if (period.current >= 0) {
    const from = { detail: t("from", { time: clock(period.from) }) };
    return { name: prayerName(s, period.current), ...(config.end_times ? until : from) };
  }
  if (s.eidWait) {
    return { name: t("eid.mubarak") };
  }
  if (period.isEidMorning) {
    return { name: t("eid_prayer"), ...(config.end_times ? until : {}) };
  }
  return { name: prayerName(s, DHUHR), detail: t("at", { time: clock(schedule.dhuhr) }) };
};

const timeLeft = ({ now, period, config, t }) => {
  const left = { span: span(now, period.to, t) };
  if (period.stop) {
    return t("time.left", left);
  }
  if (period.current < 0 && !period.isEidMorning) {
    return t("time.in", left);
  }
  return config.end_times ? t("time.ends", left) : "";
};

const middleOfNight = ({ schedule, period }) => {
  const from = period.isNight ? dayBefore(schedule.maghrib) : schedule.maghrib;
  const to = period.isNight ? schedule.fajr : schedule.nextFajr;
  return new Date((+from + +to) / 2);
};

// The end of Sehri when it is still ahead: this morning of a fast, or the next one after Maghrib
const nextSehri = ({ now, fast, config, calendar, schedule, period }) => {
  if (!config.ramadan) {
    return null;
  }
  if (period.isNight) {
    return fast ? schedule.fajr : null;
  }
  const isFastTomorrow = now >= schedule.maghrib && calendar.fast(addDays(schedule.day, 1));
  return isFastTomorrow ? schedule.nextFajr : null;
};

const eidMorningNote = ({ now, clock, eidPrayer, t }) => {
  if (!eidPrayer || !eidPrayer.ok) {
    return t("eid.until_noon");
  }
  return eidPrayer.at < now ? t("eid.prayed", { time: clock(eidPrayer.at) }) : t("eid.at_mosque");
};

const fajrNote = ({ clock, eid, eidPrayer, schedule, t }) => {
  if (eid && eid.day === 1 && eidPrayer && eidPrayer.ok) {
    const time = clock(eidPrayer.at);
    return { text: t("eid.then", { time }), short: t("eid.then.short", { time }) };
  }
  const hasBreak = schedule.breaks.after_sunrise > 0;
  return { text: hasBreak ? t("fajr.then_break", { time: clock(schedule.opens) }) : t("then.sunrise") };
};

const ishaNote = (s) => {
  const middle = middleOfNight(s);
  const time = s.clock(middle);
  return s.now >= middle
    ? { text: s.t("isha.was_best", { time }) }
    : { text: s.t("isha.best", { time }), short: s.t("best", { time }) };
};

const thenPrayer = (s, index) => s.t("then", { prayer: prayerName(s, index) });

const asrNote = (s) =>
  s.schedule.breaks.before_sunset ? s.t("best", { time: s.clock(s.schedule.late) }) : thenPrayer(s, MAGHRIB);

const breakNote = (s) => {
  const { clock, period, schedule, eid, eidPrayer, t } = s;
  if (period.stop === "sunrise" && eid && eid.day === 1) {
    return eidPrayer && eidPrayer.ok ? t("eid.at", { time: clock(eidPrayer.at) }) : t("eid.next");
  }
  return t("next", { prayer: prayerName(s, DHUHR), time: clock(schedule.dhuhr) });
};

// What comes after the prayer now, when its end is not shown
const nextOnly = (s) => {
  const { current } = s.period;
  if (current < 0) {
    return "";
  }
  return current === FAJR ? s.t("then.sunrise") : thenPrayer(s, current === ISHA ? FAJR : current + 1);
};

const advice = (s) => {
  const { period, clock, schedule, t } = s;
  if (period.isEidMorning) {
    return { text: eidMorningNote(s), short: t("eid_prayer") };
  }
  if (period.stop) {
    return { text: breakNote(s) };
  }
  if (period.current < 0) {
    const time = clock(schedule.noon);
    return { text: t("ishraq", { time }), short: t("ishraq.short", { time }) };
  }
  if (period.current === FAJR) {
    return fajrNote(s);
  }
  if (period.current === ISHA) {
    return ishaNote(s);
  }
  if (period.isLate && period.current !== DHUHR) {
    return { text: t("late.note"), short: t("late.short") };
  }
  return { text: period.current === ASR ? asrNote(s) : thenPrayer(s, period.current + 1) };
};

const sehriNote = ({ clock, fast, period, isMoonAsked, t }, sehri) => {
  if (period.current !== MAGHRIB) {
    return t("sehri.ends", { time: clock(sehri) });
  }
  if (fast) {
    return t("fast.completed");
  }
  return isMoonAsked ? t("then", { prayer: t("prayer.isha") }) : t("fast.first");
};

// The bar and the line under it. In Ramadan the bar is the fast by day, and counts down to the end of Sehri.
// goal: what is awaited when that is not the end of the prayer
export const progress = (s) => {
  const { now, clock, fast, schedule, period, config, t } = s;
  const { fajr, maghrib } = schedule;
  const right = timeLeft(s);
  const ofPeriod = percent(now, period.from, period.to);
  if (fast && now >= fajr && now < maghrib) {
    const done = percent(now, fajr, maghrib);
    const left = { span: span(now, maghrib, t) };
    return {
      bar: { value: done, fast: true },
      under: {
        text: t("fast.done", { percent: Math.round(done) }),
        right: t("iftar.in", { time: clock(maghrib), ...left }),
        shortRight: t("iftar.in.short", left),
        tone: "fast",
      },
      goal: { name: t("iftar"), at: maghrib },
    };
  }
  const sehri = nextSehri(s);
  if (sehri && sehri - now <= SEHRI_NOTICE) {
    return {
      bar: { value: ofPeriod, fast: true },
      under: { text: t("sehri.time"), right: t("sehri.left", { span: span(now, sehri, t) }), tone: "fast" },
      goal: { name: t("sehri.end"), at: sehri },
    };
  }
  if (s.eidWait) {
    return {
      bar: { value: percent(now, period.from, s.eidWait), fast: false },
      under: {
        text: t("eid.at_mosque"),
        short: t("eid_prayer"),
        right: t("time.in", { span: span(now, s.eidWait, t) }),
      },
      goal: { name: t("eid_prayer"), at: s.eidWait },
    };
  }
  const bar = { value: ofPeriod, fast: false };
  if (sehri) {
    return { bar, under: { text: sehriNote(s, sehri), right } };
  }
  const note = config.end_times ? advice(s) : { text: nextOnly(s) };
  return { bar, under: { ...note, right } };
};

const nextDhuhr = (s) => ({ name: prayerName(s, DHUHR), at: s.schedule.dhuhr });

// The words inside the ring: what the time is running to, how long that is, and when
export const dial = (s, goal) => {
  const { now, clock, period, schedule, config, t } = s;
  const awaited = goal || (period.current < 0 && !period.stop && !period.isEidMorning && nextDhuhr(s));
  if (awaited) {
    return {
      title: t("time.to", { name: awaited.name }),
      left: span(now, awaited.at, t),
      note: t("at", { time: clock(awaited.at) }),
    };
  }
  const { name } = headline(s);
  if (period.stop || config.end_times) {
    return { title: name, left: span(now, period.to, t), note: t("until", { time: clock(period.to) }) };
  }
  const from = period.current >= 0 ? period.from : schedule.opens;
  return { title: "", left: name, note: t("from", { time: clock(from) }) };
};
