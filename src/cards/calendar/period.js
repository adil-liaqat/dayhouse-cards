// The time that is shown at once: a month, a week or a day. first: the first day of the week, 0 for Sunday.
import { addDays, firstOfMonth } from "../../shared/time.js";

const startOfWeek = (date, first) => addDays(date, -((date.getDay() - first + 7) % 7));

// The period with this date, as its first and its last day
export const periodOf = (view, date, first) => {
  if (view === "day") {
    return { from: date, last: date };
  }
  if (view === "week") {
    const from = startOfWeek(date, first);
    return { from, last: addDays(from, 6) };
  }
  return { from: firstOfMonth(date), last: addDays(firstOfMonth(date, 1), -1) };
};

// The periods before and after. step: -1 or 1
export const nextPeriod = (view, date, first, step) => {
  const { from, last } = periodOf(view, date, first);
  return periodOf(view, step > 0 ? addDays(last, 1) : addDays(from, -1), first);
};

// Whole months, so a step to the next day or week needs no new question to the calendars
export const monthsAround = ({ from, last }) => ({
  from: firstOfMonth(from),
  to: addDays(firstOfMonth(last, 1), 1), // with the day after, for the list of a day
});
