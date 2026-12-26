// What the calendar shows for a week or a day. No drawing here.
import { monthName } from "../../shared/hijri.js";
import { addDays, minutesOf } from "../../shared/time.js";
import { dayPlan, stillToCome } from "./day-plan.js";
import { besideEachOther, fullHours, hoursFor, withoutNights } from "./hours.js";
import { moonQuestion } from "./model.js";

const WEEK = 7;
const PRAYERS = [
  ["fajr", "Fajr"],
  ["dhuhr", "Dhuhr"],
  ["asr", "Asr"],
  ["maghrib", "Maghrib"],
  ["isha", "Isha"],
];

const yearUnlessThis = (date, today) =>
  date.getFullYear() === today.getFullYear() ? {} : { year: "numeric" };

// "20 – 26 December", "27 Dec – 2 Jan" or "Wednesday 23 December"
const titleOf = ({ from, last, today, text }, isDay) => {
  const year = yearUnlessThis(last, today);
  if (isDay) {
    return text(from, { weekday: "long", day: "numeric", month: "long", ...year });
  }
  if (from.getMonth() === last.getMonth()) {
    return `${from.getDate()} – ${text(last, { day: "numeric", month: "long", ...year })}`;
  }
  const short = { day: "numeric", month: "short" };
  return `${text(from, short)} – ${text(last, { ...short, ...year })}`;
};

// "10 – 16 Rajab 1448", and without the year for narrow cards
const hijriTitle = ({ from, last, config, calendar }) => {
  const [first, end] = [from, last].map((date) => calendar.of(date));
  if (!config.hijri || !first || !end) {
    return null;
  }
  const nameOf = ({ month }) => monthName(month, config.spelling);
  const isOneDay = Number(from) === Number(last);
  const start = first.month === end.month ? first.day : `${first.day} ${nameOf(first)}`;
  const short = isOneDay ? `${end.day} ${nameOf(end)}` : `${start} – ${end.day} ${nameOf(end)}`;
  return { text: `${short} ${end.year}`, short };
};

// The prayer times are those of today, so only today has them
const prayersOf = ({ config, prayerTimes }, [plan]) =>
  config.prayer_times && plan.isToday
    ? PRAYERS.filter(([id]) => prayerTimes[id] !== undefined).map(([id, name]) => ({
        name,
        minutes: prayerTimes[id],
      }))
    : [];

const hoursModel = (situation, allPlans, isDay) => {
  const plans = isDay ? allPlans : withoutNights(allPlans);
  const prayers = isDay ? prayersOf(situation, plans) : [];
  const range = hoursFor(
    plans,
    prayers.map(({ minutes }) => minutes),
  );
  return {
    ...range,
    hours: fullHours(range),
    prayers,
    now: minutesOf(situation.now),
    days: plans.map((plan) => ({ ...plan, timed: besideEachOther(plan.timed) })),
  };
};

/**
 * view: "week" or "day". from and last: its first and last day. now: the time. The rest as for calendarModel(),
 * with fastTimes(day), prayerTimes: today's in minutes, away: whether it is another week or day than now, and
 * back: whether an earlier one can be shown
 */
export const periodModel = ({ admin = false, evening = false, ...situation }) => {
  const { config, view, from, last, now, away, back } = situation;
  const isDay = view === "day";
  const plans = Array.from({ length: isDay ? 1 : WEEK }, (_, index) =>
    dayPlan(addDays(from, index), situation),
  );
  const style = isDay ? config.day_style : config.week_style;
  const next = isDay ? dayPlan(addDays(from, 1), situation) : null;
  const moon = moonQuestion(situation, evening);
  return {
    title: titleOf(situation, isDay),
    hijri: hijriTitle({ ...situation, from, last }),
    away,
    back,
    isDay,
    plans: plans.map((plan) => ({ ...plan, listed: stillToCome(plan, now) })),
    next,
    grid: style === "hours" ? hoursModel(situation, plans, isDay) : null,
    moon: moon && !moon.answered && admin ? moon : null,
  };
};
