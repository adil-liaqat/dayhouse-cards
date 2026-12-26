import assert from "node:assert/strict";
import test from "node:test";
import { hijriCalendar } from "../src/shared/hijri.js";
import { agree } from "../src/shared/announced.js";
import { addDays, dayDiff, dayKey, parseTime, makeClock } from "../src/shared/time.js";

const D = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const make = (o = {}) => hijriCalendar({ from: D("2026-12-01"), to: D("2028-01-01"), ...o });
const intl = (cal) => {
  const f = new Intl.DateTimeFormat(`en-u-ca-${cal}-nu-latn`, {
    day: "numeric",
    month: "numeric",
    year: "numeric",
  });
  return (d) => {
    const p = {};
    f.formatToParts(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12)).forEach((x) => {
      p[x.type] = parseInt(x.value, 10);
    });
    return `${p.day}.${p.month}.${p.year}`;
  };
};
const text = (h) => `${h.day}.${h.month}.${h.year}`;

test("both calendars agree with the browser's own for 12 years", () => {
  for (const [method, cal] of [
    ["calculated", "islamic-civil"],
    ["saudi", "islamic-umalqura"],
  ]) {
    const c = hijriCalendar({ method, from: D("2023-01-01"), to: D("2035-01-01") });
    const ref = intl(cal);
    for (let d = D("2023-01-01"); d < D("2035-01-01"); d = addDays(d, 1)) {
      assert.equal(text(c.of(d)), ref(d), `${method} ${dayKey(d)}`);
    }
  }
});
test("+1 day shows the next Hijri day, and Pakistan is a day behind Saudi Arabia", () => {
  for (const s of ["2026-12-23", "2027-02-20", "2027-07-01"]) {
    assert.equal(text(make({ move: 1 }).of(D(s))), text(make().of(addDays(D(s), 1))));
    assert.equal(
      text(make({ method: "pakistan" }).of(D(s))),
      text(make({ method: "saudi" }).of(addDays(D(s), -1))),
    );
  }
});
test("an answer moves the month, and every month keeps 29 or 30 days", () => {
  for (const method of ["calculated", "saudi", "pakistan"]) {
    for (const move of [-2, -1, 0, 1, 2]) {
      const base = make({ method, move });
      for (const x of base.months.filter(
        (m) => [9, 10, 12].includes(m.m) && m.d > D("2027-01-01") && m.d < D("2027-12-01"),
      )) {
        let eve = addDays(x.d, -1);
        while (base.of(eve).day !== 29) {
          eve = addDays(eve, -1);
        }
        const q = base.moon(eve);
        assert.equal(q.key, x.key);
        assert.equal(q.answered, 0);
        for (const [v, n] of [
          ["yes", 1],
          ["no", 2],
        ]) {
          const c = make({ method, move, answers: { [q.key]: q[v] } });
          assert.equal(
            dayDiff(c.months.find((m) => m.key === x.key).d, eve),
            n,
            `${method} ${move} ${x.key} ${v}`,
          );
          assert.equal(c.of(eve).day, 29);
          assert.equal(c.moon(eve).answered, n);
          c.months
            .slice(1)
            .forEach((m, i) => assert.ok([29, 30].includes(dayDiff(m.d, c.months[i].d)), `${m.key} length`));
        }
      }
    }
  }
});
test("Ramadan, Eid and the moon question", () => {
  const c = make();
  assert.equal(c.fast(D("2027-02-08")), 1);
  assert.equal(c.fast(D("2027-02-07")), 0);
  assert.equal(c.fast(D("2027-03-09")), 30);
  assert.deepEqual(c.eid(D("2027-03-10")), { id: "fitr", name: "Eid ul-Fitr", day: 1 });
  assert.equal(c.eid(D("2027-03-13")), null);
  assert.equal(c.eid(D("2027-05-17")).id, "adha");
  assert.equal(c.moon(D("2026-12-23")), null);
  assert.equal(c.moon(D("2027-02-07")).month, 9);
  assert.equal(
    make({ answers: { "1448-9": "2027-06-01", "1448-10": "nonsense" } }).fast(D("2027-02-08")),
    1,
    "an impossible answer is ignored",
  );
  const ann = { method: "pakistan", announced: { "1448-9": "2027-02-09" } };
  assert.equal(make(ann).moon(D("2027-02-08")), null, "no question when the month is announced");
  assert.equal(
    make({ ...ann, method: "saudi", announced: { "1448-9": "2027-02-10" } }).fast(D("2027-02-08")),
    1,
    "announcements count for Pakistan only",
  );
});
test("announced dates need a majority", () => {
  const months = [{ y: 1448, m: 9, d: D("2027-02-09") }];
  const t = D("2027-02-08");
  const of = (...v) =>
    Object.fromEntries(["data", "pak", "api"].map((k, i) => [k, v[i] ? { "1448-9": v[i] } : {}]));
  assert.deepEqual(agree(of("2027-02-09", "2027-02-10", "2027-02-09"), months, t), {
    "1448-9": "2027-02-09",
  });
  assert.deepEqual(agree(of("2027-02-09", "2027-02-10"), months, t), {});
  assert.deepEqual(agree(of("2027-02-10"), months, t), { "1448-9": "2027-02-10" });
  assert.deepEqual(agree(of("2027-03-20", "bad", "2027-02-29x"), months, t), {});
  assert.deepEqual(agree(null, months, t), {});
});
test("times that sensors give", () => {
  for (const [s, m] of [
    ["05:32", 332],
    ["5:32", 332],
    ["05:32:00", 332],
    ["5:32 AM", 332],
    ["5:32 pm", 1052],
    ["12:05 AM", 5],
    ["12:05 PM", 725],
    ["2026-12-23 05:32:00", 332],
    ["2026-12-23T05:32:00", 332],
    ["unknown", null],
    ["unavailable", null],
    ["", null],
    [undefined, null],
    ["25:00", null],
    ["12:75", null],
  ]) {
    assert.equal(parseTime(s), m, String(s));
  }
  const d = new Date(2026, 1, 1, 17, 5);
  assert.equal(makeClock({}, "24")(d), "17:05");
  assert.equal(makeClock({}, "12")(d), "5:05 PM");
  assert.equal(makeClock({ locale: { language: "de", time_format: "language" } })(d), "17:05");
  assert.equal(makeClock({ locale: { language: "en-US", time_format: "language" } })(d, true), "5:05");
});
