import assert from "node:assert/strict";
import test from "node:test";
import { firstDay, normalize } from "../src/cards/calendar/config.js";
import { SECTIONS, toConfig, toForm } from "../src/cards/calendar/editor-data.js";
import { readEvents } from "../src/cards/calendar/events.js";
import { calendarModel, withEids } from "../src/cards/calendar/model.js";
import { dayPlan, stillToCome } from "../src/cards/calendar/day-plan.js";
import { besideEachOther, fullHours, hoursFor, withoutNights } from "../src/cards/calendar/hours.js";
import { bandsOf, fastBands, gridOf } from "../src/cards/calendar/month.js";
import { monthsAround, nextPeriod, periodOf } from "../src/cards/calendar/period.js";
import { fastTimes, sunMinutes } from "../src/shared/sun.js";
import { hijriCalendar } from "../src/shared/hijri.js";
import { addDays, dayDiff, dayKey, makeClock, minutesOf } from "../src/shared/time.js";

const D = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const text = (d, o) => d.toLocaleDateString("en-GB", o);
const clock = makeClock({}, "12");
const all = (s, e) => ({ start: { date: s }, end: { date: e } });
const model = (today, conf = {}, o = {}) => {
  const c = normalize({ holidays: "calendar.h", calendars: ["calendar.f"], ...conf });
  const t = D(today);
  const month = o.month ? D(o.month) : new Date(t.getFullYear(), t.getMonth(), 1);
  const calendar =
    o.cal ||
    hijriCalendar({ from: addDays(month < t ? month : t, -70), to: addDays(month > t ? month : t, 420) });
  return calendarModel({
    config: c,
    now: new Date(+t + 13 * 36e5),
    today: t,
    month,
    first: o.first ?? 1,
    calendar,
    events: withEids(o.events || [], calendar, addDays(month, -40), addDays(t, 420), c.ramadan),
    text,
    clock,
    admin: o.admin !== false,
    evening: !!o.evening,
  });
};
const say = (m) => m.lines.map((l) => `${l.text} | ${l.right}`);

test("events are read as whole days", () => {
  const r = readEvents(
    [
      { summary: "Trip", ...all("2026-12-24", "2026-12-27") },
      { summary: " ", ...all("2026-12-25", "2026-12-25") },
      {
        summary: "Meet",
        start: { dateTime: "2026-12-23T15:00:00" },
        end: { dateTime: "2026-12-23T16:00:00" },
      },
      {
        summary: "Night",
        start: { dateTime: "2026-12-23T22:00:00" },
        end: { dateTime: "2026-12-24T00:00:00" },
      },
      {
        summary: "Late",
        start: { dateTime: "2026-12-23T23:00:00" },
        end: { dateTime: "2026-12-24T01:00:00" },
      },
      { start: {} },
      null,
      { summary: "bad", start: { date: "x" } },
    ],
    "calendar.f",
  );
  assert.deepEqual(
    r.map((e) => [e.name, dayKey(e.a), dayDiff(e.b, e.a), !!e.start]),
    [
      ["Meet", "2026-12-23", 1, true],
      ["Night", "2026-12-23", 1, true],
      ["Late", "2026-12-23", 2, true],
      ["Trip", "2026-12-24", 3, false],
      ["Event", "2026-12-25", 1, false],
    ],
  );
  assert.deepEqual(readEvents(undefined, "x"), []);
  assert.deepEqual(readEvents({ message: "no" }, "x"), []);
  const h = readEvents(
    [
      { summary: "Eid Holiday (Day 1)", ...all("2027-03-10", "2027-03-11") },
      { summary: "Eid Holiday (Day 2)", ...all("2027-03-11", "2027-03-12") },
      { summary: "Labour Day", ...all("2027-05-01", "2027-05-02") },
      { summary: "Labour Day", ...all("2028-05-01", "2028-05-02") },
    ],
    "calendar.h",
    true,
  );
  assert.deepEqual(
    h.map((e) => [dayKey(e.a), dayDiff(e.b, e.a)]),
    [
      ["2027-03-10", 2],
      ["2027-05-01", 1],
      ["2028-05-01", 1],
    ],
  );
});
test("the grid has whole weeks for every month and first day", () => {
  for (let i = 0; i < 60; i++) {
    for (let first = 0; first < 7; first++) {
      const m = new Date(2024, i, 1);
      const g = gridOf(m, first);
      assert.equal(g.from.getDay(), first);
      assert.equal(g.cells % 7, 0);
      assert.ok(g.from <= m && addDays(g.from, 6) >= m);
      assert.ok(addDays(g.from, g.cells - 1) >= addDays(m, g.length - 1) && g.cells <= 42 && g.cells >= 28);
    }
  }
});
test("the lines under the month", () => {
  const ev = readEvents([{ summary: "Winter holiday", ...all("2026-12-25", "2026-12-26") }], "calendar.h")
    .concat(
      readEvents(
        [
          { summary: "Dinner", ...all("2026-12-27", "2026-12-28") },
          {
            summary: "Call",
            start: { dateTime: "2026-12-23T15:00:00" },
            end: { dateTime: "2026-12-23T16:00:00" },
          },
          {
            summary: "Early",
            start: { dateTime: "2026-12-23T08:00:00" },
            end: { dateTime: "2026-12-23T09:00:00" },
          },
          { summary: "Far", ...all("2027-02-15", "2027-02-16") },
          { summary: "Old", ...all("2026-11-05", "2026-11-06") },
        ],
        "calendar.f",
      ),
    )
    .sort((a, b) => a.a - b.a);
  const o = { events: ev };
  assert.deepEqual(say(model("2026-12-23", {}, o)), [
    "Wed 23 · Call | 3:00 PM",
    "Fri 25 · Winter holiday | in 2 days",
    "Ramadan, around 8 Feb | in 47 days",
  ]);
  assert.deepEqual(say(model("2026-12-23", { ramadan: false, upcoming_count: 8 }, o)), [
    "Wed 23 · Call | 3:00 PM",
    "Fri 25 · Winter holiday | in 2 days",
    "Sun 27 · Dinner | in 4 days",
    "Far | Mon 15 Feb",
  ]);
  assert.deepEqual(say(model("2026-12-23", { ramadan: false, upcoming_days: 3 }, o)).length, 2);
  assert.deepEqual(say(model("2026-12-23", { upcoming_count: 1 }, o)), ["Wed 23 · Call | 3:00 PM"]);
  assert.deepEqual(say(model("2026-12-23", {}, { ...o, month: "2026-11-01" })), ["Old | Thu 5 Nov"]);
  assert.deepEqual(say(model("2026-12-23", {}, { ...o, month: "2026-10-01" })), [
    "No events in this month | ",
  ]);
  assert.deepEqual(say(model("2026-09-01", {}, {})), ["Nothing coming up | "]);
  assert.deepEqual(model("2026-12-23", { upcoming: false }, o).rows, 0);
});
test("Ramadan and Eid", () => {
  assert.deepEqual(say(model("2027-02-18")), ["Fast 11 of 30 | Eid in 20 days"]);
  assert.deepEqual(say(model("2027-02-18", { spelling: "ramzan" })), ["Roza 11 of 30 | Eid in 20 days"]);
  assert.deepEqual(say(model("2027-03-08"))[0], "Fast 29 of 30 | Moon tonight");
  assert.deepEqual(say(model("2027-03-09"))[0], "Fast 30 of 30 | Eid tomorrow");
  assert.deepEqual(say(model("2027-03-10"))[0], "Eid ul-Fitr, day 1 of 3 | ");
  const guess = readEvents(
    [{ summary: "Eid al-Fitr (tentative)", ...all("2027-03-09", "2027-03-12") }],
    "calendar.h",
  );
  const m = model("2027-02-18", {}, { events: guess, month: "2027-03-01" });
  assert.deepEqual(
    m.days.filter((d) => d.kind === "eid").map((d) => d.date),
    [10, 11, 12],
  );
  assert.ok(
    m.days.every((d) => d.kind !== "hol"),
    "the calendar's own guess gives way",
  );
  assert.equal(
    model("2027-02-18", { ramadan: false }, { events: guess, month: "2027-03-01" }).days.filter(
      (d) => d.kind === "hol",
    ).length,
    3,
  );
  assert.equal(model("2027-05-01").days.filter((d) => d.kind === "eid adha").length, 3);
});
test("the moon question and the header", () => {
  const q = model("2027-02-07", {}, { evening: true });
  assert.equal(q.moon.title, "29 Shaban. Was the Ramadan moon seen?");
  assert.equal(model("2027-02-07").moon, null);
  assert.equal(model("2027-02-07", {}, { evening: true, admin: false }).moon, null);
  assert.equal(model("2027-02-07", { ask_moon: false }, { evening: true }).moon, null);
  assert.deepEqual(q.hijri, { text: "Shaban, Ramadan 1448", short: "Shaban, Ramadan" });
  assert.equal(model("2026-06-15").hijri.text, "Hijjah 1447, Muharram 1448");
  assert.equal(model("2026-12-23", { hijri: false }).hijri, null);
  assert.equal(q.days.find((d) => d.key === "2027-02-08").hijri, "Ramd");
  assert.equal(q.away, false);
  assert.equal(model("2026-12-23", { older_months: false }).back, false);
  assert.equal(model("2026-12-23", { older_months: false }, { month: "2027-01-01" }).back, true);
});
test("the weekend", () => {
  const sunday = 0;
  const monday = 1;
  assert.deepEqual(model("2026-12-23", {}, { first: monday }).weekend, [5, 6]);
  assert.deepEqual(model("2026-12-23", {}, { first: sunday }).weekend, [0, 6]);
  assert.deepEqual(model("2026-12-23", { weekend: ["friday"] }, { first: monday }).weekend, [4]);
  assert.deepEqual(model("2026-12-23", { weekend: [] }).weekend, []);
  assert.ok(!model("2026-12-23").days.some((day) => day.isSoft));
  const plain = model("2026-12-23", { highlight_weekend: false }, { first: monday });
  assert.deepEqual(plain.weekend, []);
  assert.deepEqual(
    plain.days.slice(0, 7).map((day) => day.isSoft),
    [false, false, false, false, false, true, true],
  );
  const names = model("2026-12-23", { soft_weekend: true }, { first: monday }).names;
  assert.deepEqual(
    names.map(({ isToday, isSoft }) => [isToday, isSoft]),
    [0, 1, 2, 3, 4, 5, 6].map((column) => [column === 2, column > 4]),
  );
  const later = model("2026-12-23", {}, { first: monday, month: "2027-01-01" }).names;
  assert.ok(!later.some(({ isToday, isSoft }) => isToday || isSoft));
  assert.deepEqual(bandsOf([5, 6]), [{ from: 5, length: 2 }]);
  assert.deepEqual(bandsOf([0, 5, 6]), [
    { from: 0, length: 1 },
    { from: 5, length: 2 },
  ]);
});
test("the looks of the month", () => {
  const event = (cal, name, day) => ({ cal, name, a: D(day), b: addDays(D(day), 1), start: null });
  const events = [
    event("calendar.h", "Holiday", "2026-12-25"),
    event("calendar.f", "One", "2026-12-25"),
    event("calendar.f", "Two", "2026-12-25"),
  ];
  const dayOf = (conf) =>
    model("2026-12-23", conf, { events }).days.find((day) => day.key === dayKey(D("2026-12-25")));
  assert.deepEqual([dayOf({}).dots.length, dayOf({}).pieces.length], [1, 0]);
  const withBars = dayOf({ event_style: "bars" });
  assert.deepEqual([withBars.dots.length, withBars.pieces.length], [0, 3]);

  assert.deepEqual(model("2027-02-18").fastBands, []);
  const february = model("2027-02-18", { ramadan_style: "band" }).fastBands;
  const march = model("2027-03-02", { ramadan_style: "band" }).fastBands;
  assert.equal(february[0].isStart, true);
  assert.ok([...february.slice(1), ...march].every((band) => !band.isStart));
  assert.equal(march.at(-1).isEnd, true);
  assert.ok(february.every((band) => !band.isEnd));
  const fasts = [...february, ...march].reduce((sum, { length }) => sum + length, 0);
  assert.ok(fasts === 29 || fasts === 30, `${fasts} fasts`);
  assert.deepEqual(fastBands([]), []);
});
test("settings", () => {
  const c = normalize({
    holidays: "calendar.h",
    calendars: [
      "calendar.h",
      "calendar.a",
      { entity: "calendar.b", color: "#123456", name: "B" },
      { entity: "calendar.c", color: "red;}" },
      5,
      null,
    ],
    weekend: "Friday",
    upcoming_count: "99",
    upcoming_days: "x",
    week_start: "no",
  });
  assert.deepEqual(
    c.calendars.map((x) => x.entity),
    ["calendar.a", "calendar.b", "calendar.c"],
  );
  assert.equal(c.calendars[1].color, "#123456");
  assert.match(c.calendars[2].color, /^#/);
  assert.deepEqual([c.weekend, c.upcoming_count, c.upcoming_days, c.week_start], [["friday"], 8, 60, "auto"]);
  const raw = {
    type: "custom:dayhouse-calendar-card",
    grid_options: { rows: 7 },
    holidays: "calendar.h",
    calendars: ["calendar.a", { entity: "calendar.b", color: "#123456" }],
    weekend: [],
    upcoming_days: 45,
    move_date: 1,
    older_months: false,
  };
  assert.deepEqual(toConfig(toForm(raw), raw), raw);
  assert.deepEqual(toConfig(toForm({ type: "x" }), { type: "x" }), { type: "x" });
  for (const s of SECTIONS) {
    for (const x of [raw, {}]) {
      assert.ok(s.summary(toForm(x)));
      assert.ok(s.schema(toForm(x)).length);
    }
  }
  assert.equal(firstDay(normalize({ week_start: "saturday" }), {}), 6);
  assert.equal(firstDay(normalize({}), { locale: { first_weekday: "monday" } }), 1);
  assert.equal(firstDay(normalize({}), { locale: { first_weekday: "language", language: "de" } }), 1);
});
test("Sehri and Iftar follow the sun, and stay away when the place is unknown", () => {
  const longitude = (-new Date(2027, 1, 18, 12).getTimezoneOffset() / 60) * 15;
  const place = { latitude: 30, longitude };
  const today = D("2027-02-18");
  const fajr = sunMinutes(today, place, 18, -1);
  const maghrib = sunMinutes(today, place, 0.833, 1);
  const times = { fajr: Math.round(fajr) + 4, maghrib: Math.round(maghrib) + 2 };
  const timesOf = fastTimes({ times, today, place });
  const now = timesOf(today);
  const later = timesOf(addDays(today, 19));
  assert.ok(Math.abs(minutesOf(now.sehri) - times.fajr) <= 1);
  assert.ok(Math.abs(minutesOf(now.iftar) - times.maghrib) <= 1);
  assert.ok(minutesOf(later.sehri) < minutesOf(now.sehri) - 10);
  assert.ok(minutesOf(later.iftar) > minutesOf(now.iftar) + 8);

  assert.equal(fastTimes({ times: { fajr: 300 }, today, place })(today), null);
  assert.equal(fastTimes({ times, today, place: null })(today), null);
  const elsewhere = { latitude: 30, longitude: longitude + 90 };
  assert.equal(fastTimes({ times, today, place: elsewhere })(today), null, "times of another place");
  assert.equal(sunMinutes(D("2027-06-21"), { latitude: 70, longitude: 0 }, 18, -1), null);
});

const daysOf = ({ from, last }) => [from, last].map(dayKey);
test("weeks, days and months, and the ones beside them", () => {
  const day = D("2027-01-01"); // a Friday
  assert.deepEqual(daysOf(periodOf("week", day, 1)), ["2026-12-28", "2027-01-03"]);
  assert.deepEqual(daysOf(periodOf("week", day, 6)), ["2026-12-26", "2027-01-01"]);
  assert.deepEqual(daysOf(periodOf("day", day, 1)), ["2027-01-01", "2027-01-01"]);
  assert.deepEqual(daysOf(periodOf("month", day, 1)), ["2027-01-01", "2027-01-31"]);
  assert.deepEqual(daysOf(nextPeriod("week", day, 1, 1)), ["2027-01-04", "2027-01-10"]);
  assert.deepEqual(daysOf(nextPeriod("day", day, 1, -1)), ["2026-12-31", "2026-12-31"]);
  assert.deepEqual(daysOf(nextPeriod("month", D("2027-03-31"), 1, -1)), ["2027-02-01", "2027-02-28"]);
  const { from, to } = monthsAround(periodOf("week", day, 1));
  assert.deepEqual([from, to].map(dayKey), ["2026-12-01", "2027-02-02"]);
});

test("the part of an event on each of its days", () => {
  const timed = (summary, start, end) => ({ summary, start: { dateTime: start }, end: { dateTime: end } });
  const events = readEvents(
    [
      timed("Night", "2026-12-23T22:00:00", "2026-12-24T01:30:00"),
      timed("Until midnight", "2026-12-23T23:00:00", "2026-12-24T00:00:00"),
      timed("Tour", "2026-12-22T09:00:00", "2026-12-24T18:00:00"),
      timed("Moment", "2026-12-23T08:00:00", "2026-12-23T08:00:00"),
      { summary: "Holiday", ...all("2026-12-23", "2026-12-24") },
    ],
    "calendar.f",
  );
  const config = normalize({ calendars: ["calendar.f"], hijri: false, ramadan: false });
  const situation = { config, events, text, today: D("2026-12-23"), calendar: null, fastTimes: () => null };
  const plan = (day) => dayPlan(D(day), situation);
  const parts = ({ timed: list }) => list.map(({ name, from, to }) => [name, from, to]);
  assert.deepEqual(parts(plan("2026-12-22")), [["Tour", 540, 1440]]);
  assert.deepEqual(parts(plan("2026-12-23")), [
    ["Moment", 480, 500],
    ["Night", 1320, 1440],
    ["Until midnight", 1380, 1440],
  ]);
  assert.deepEqual(
    plan("2026-12-23")
      .allDay.map(({ name }) => name)
      .sort(),
    ["Holiday", "Tour"],
  );
  assert.deepEqual(parts(plan("2026-12-24")), [
    ["Tour", 0, 1080],
    ["Night", 0, 90],
  ]);
  const listed = (hour) =>
    stillToCome(plan("2026-12-23"), new Date(2026, 11, 23, hour)).map(({ name }) => name);
  assert.ok(listed(7).includes("Moment"));
  assert.ok(!listed(12).includes("Moment"));
});

test("events at the same time share the width, and the hours hold every event", () => {
  const event = (name, from, to) => ({ name, from, to });
  const placed = besideEachOther([
    event("a", 540, 600),
    event("b", 550, 580),
    event("c", 580, 640),
    event("d", 640, 700),
  ]);
  assert.deepEqual(
    placed.map(({ name, lane, lanes }) => [name, lane, lanes]),
    [
      ["a", 0, 2],
      ["b", 1, 2],
      ["c", 1, 2],
      ["d", 0, 1],
    ],
  );
  const hours = (timed, moments) => Object.values(hoursFor([{ timed }], moments));
  assert.deepEqual(hours([]), [480, 1200]);
  assert.deepEqual(hours([event("early", 330, 400), event("late", 1390, 1440)]), [300, 1440]);
  assert.deepEqual(hours([], [312, 1111]), [300, 1200]);
  const night = { name: "night", from: 0, to: 90, isRest: true };
  const long = { name: "tour", from: 0, to: 1080, isRest: true };
  assert.deepEqual(withoutNights([{ timed: [night, long] }]), [{ timed: [long] }]);
  assert.equal(fullHours({ from: 480, to: 1200 }).length, 13);
});

test("the views in the settings", () => {
  const views = (raw) => {
    const config = normalize(raw);
    return [config.views.join(), config.first_view];
  };
  assert.deepEqual(views({}), ["month", "month"]);
  assert.deepEqual(views({ views: ["day", "month", "x"], first_view: "day" }), ["month,day", "day"]);
  assert.deepEqual(views({ views: "week", first_view: "month" }), ["week", "week"]);
  assert.deepEqual(views({ views: [] }), ["month", "month"]);
  const section = SECTIONS.find(({ id }) => id === "views");
  const names = (raw) => section.schema(toForm(raw)).map(({ name }) => name);
  assert.deepEqual(names({}), ["views"]);
  assert.deepEqual(names({ views: ["month", "week", "day"] }), [
    "views",
    "first_view",
    "week_style",
    "day_style",
    "prayer_times",
  ]);
  assert.equal(section.summary(toForm({})), "Month only");
  const raw = { type: "x", views: ["month", "day"], first_view: "day", day_style: "list" };
  assert.deepEqual(toConfig(toForm(raw), raw), raw);
  assert.deepEqual(toConfig({ ...toForm(raw), views: [] }, raw).views, undefined);
});
