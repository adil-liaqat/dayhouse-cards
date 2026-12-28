import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULTS, findSensors, normalize } from "../src/cards/prayer/config.js";
import { toConfig, toForm, SECTIONS } from "../src/cards/prayer/editor-data.js";
import { changeIqamah, inUse } from "../src/cards/prayer/iqamah.js";
import { lineLook } from "../src/cards/prayer/looks/line.js";
import { sunLook } from "../src/cards/prayer/looks/sun.js";
import { prayerModel } from "../src/cards/prayer/model.js";
import { english } from "../src/languages/index.js";
import { hijriCalendar } from "../src/shared/hijri.js";
import { makeClock } from "../src/shared/time.js";

const T = { fajr: 332, sunrise: 418, dhuhr: 735, asr: 975, maghrib: 1024, isha: 1111 };
const clock = makeClock({}, "12");
const cal = (o) => hijriCalendar({ from: new Date(2026, 11, 1), to: new Date(2027, 11, 1), ...o });
const at = (day, min, conf = {}, o = {}) => {
  const c = normalize({ iqamah: true, ...conf });
  const [y, m, d] = day.split("-").map(Number);
  return prayerModel({
    config: c,
    times: o.times || T,
    now: new Date(y, m - 1, d, 0, min),
    calendar: o.cal || cal(),
    iqamah: inUse(c, o.saved),
    clock,
    admin: o.admin !== false,
  });
};
const say = (m) =>
  `${m.line.said ? m.line.said.text : m.line.text} | ${m.big.name}${m.big.detail ? ` ${m.big.detail}` : ""} | ${m.under.text} | ${m.under.right}`;
const N = "2026-12-23";

test("a normal day from midnight to midnight", () => {
  for (const [min, want] of [
    [100, "Now | Isha until 5:32 AM | Best time was until 11:18 PM | ends in 3h 52m"],
    [335, "Iqamah 5:52 AM, in 17 min | Fajr until 6:58 AM | Then no prayer until 7:18 AM | ends in 1h 23m"],
    [352, "Iqamah 5:52 AM, now | Fajr until 6:58 AM | Then no prayer until 7:18 AM | ends in 1h 6m"],
    [420, "Sunrise | No prayer until 7:18 AM | Next is Dhuhr at 12:15 PM | 18 min left"],
    [500, "Next prayer | Dhuhr at 12:15 PM | Ishraq and Chasht, until 12:05 PM | in 3h 55m"],
    [728, "Midday, zawal | No prayer until 12:15 PM | Next is Dhuhr at 12:15 PM | 7 min left"],
    [792, "Iqamah 1:30 PM, in 18 min | Dhuhr until 4:15 PM | Then Asr | ends in 3h 3m"],
    [980, "Iqamah 4:30 PM, in 10 min | Asr until 5:04 PM | Best before 4:44 PM | ends in 44 min"],
    [1010, "Now, only today's Asr | Asr until 5:04 PM | Only today's Asr may be prayed | ends in 14 min"],
    [1040, "Now | Maghrib until 6:31 PM | Then Isha | ends in 1h 11m"],
    [1200, "Now | Isha until 5:32 AM | Best before 11:18 PM, middle of night | ends in 9h 32m"],
  ]) {
    assert.equal(say(at(N, min)), want, `minute ${min}`);
  }
});
test("Friday, Ramadan and Eid", () => {
  assert.match(
    say(at("2026-12-25", 792, { iqamah_times: { jummah: "14:00" } })),
    /^Iqamah 2:00 PM, in 48 min \| Jumu'ah/,
  );
  const r = "2027-02-18";
  assert.equal(
    say(at(r, 792)),
    "Iqamah 1:30 PM, in 18 min | Dhuhr until 4:15 PM | Fast 66% done | Iftar 5:04 PM, in 3h 52m",
  );
  assert.match(say(at(r, 300)), /Time for Sehri \| Sehri ends in 32 min$/);
  assert.match(say(at(r, 1030)), /^Iqamah 5:24 PM.*Fast completed/, "Maghrib is 20 minutes after in Ramadan");
  assert.equal(at(r, 340, { ramadan_iqamah: { fajr: "+5" } }).boxes[0].iqamah.at.getMinutes(), 37);
  assert.equal(at(r, 792, { ramadan: false }).fast, 0);
  const e = "2027-03-10";
  const E = { eid_prayer: { fitr: "07:30" } };
  assert.equal(
    say(at(e, 440, E)),
    "Prayer 7:30 AM, in 10 min | Eid prayer until 12:05 PM | The Eid prayer at your mosque | ends in 4h 45m",
  );
  assert.match(say(at(e, 500, E)), /The mosque prayed at 7:30 AM/);
  assert.match(say(at(e, 440)), /^Now \| Eid prayer/);
  assert.match(say(at(e, 440, { eid_prayer: { fitr: "7:05" } })), /^Eid prayer time: check/);
  assert.equal(at("2027-03-11", 440, E).big.name, "Dhuhr");
  assert.equal(at(e, 440, { ...E, ramadan: false }).eid, null);
});
test("the moon question: who, when and what it changes", () => {
  const d = "2027-02-07";
  assert.equal(at(d, 1020).moon, null, "not before Maghrib");
  assert.equal(at(d, 1030, {}, { admin: false }).moon, null, "admins only");
  assert.equal(at(d, 1030, { ask_moon: false }).moon, null);
  assert.equal(at(d, 1030, { hijri: false, ramadan: false }).moon, null);
  const q = at(d, 1030);
  assert.equal(q.moon.title, "29 Shaban. Was the Ramadan moon seen?");
  assert.equal(q.under.text, "Then Isha");
  for (const [v, t] of [
    ["yes", "Ramadan starts tomorrow"],
    ["no", "Ramadan starts in 2 days"],
  ]) {
    const m = at(d, 1030, {}, { cal: cal({ answers: { [q.moon.key]: q.moon[v] } }), admin: false });
    assert.equal(m.moon, null);
    assert.deepEqual(m.line.said, { text: t, short: t.replace("starts ", ""), change: false });
  }
  assert.match(
    at("2027-03-08", 1030, { spelling: "ramzan" }).moon.title,
    /^29 Ramzan\. Was the Eid moon seen\?$/,
  );
});
test("every minute of every kind of day has a sentence that makes sense", () => {
  const confs = [
    {},
    { end_times: false },
    { iqamah: false },
    { iqamah_times: { fajr: "3:00", asr: "+120", isha: "23:59" } },
    { no_prayer: { after_sunrise: 0, before_dhuhr: 0, before_sunset: 0 } },
    { ramadan: false, hijri: false },
    { no_prayer: { after_sunrise: 90, before_dhuhr: 90, before_sunset: 90 } },
  ];
  const times = [
    T,
    { fajr: 95, sunrise: 280, dhuhr: 790, asr: 1060, maghrib: 1300, isha: 1435 },
    { fajr: 150, sunrise: 270, dhuhr: 800, asr: 1080, maghrib: 1330, isha: 20 },
  ]; // the last: Isha after midnight
  for (const day of [
    N,
    "2026-12-25",
    "2027-02-07",
    "2027-02-08",
    "2027-02-18",
    "2027-03-09",
    "2027-03-10",
    "2027-03-12",
    "2027-05-17",
  ]) {
    for (const c of confs) {
      for (const t of times) {
        for (let min = 0; min < 1440; min += 7) {
          const m = at(day, min, c, { times: t });
          const s = say(m) + JSON.stringify(m.boxes);
          const w = `${day} ${min} ${JSON.stringify(c)} ${t.isha}`;
          assert.doesNotMatch(s, /undefined|NaN|null \||Invalid|-\d+ min| 0h/, `${w}: ${s}`);
          if (m.ends) {
            assert.ok(m.ends > m.now, `${w}: ends later than now, ${say(m)}`);
          }
          assert.ok(m.bar.value >= 0 && m.bar.value <= 100, w);
          assert.ok(m.boxes.filter((b) => b.state === "now" || b.state === "late").length <= 1, w);
          if (c.end_times === false) {
            assert.doesNotMatch(s, /No prayer|only today/, w);
          }
        }
      }
    }
  }
});
test("settings: mistakes give defaults, YAML times work", () => {
  assert.deepEqual(normalize({}), DEFAULTS);
  assert.deepEqual(
    normalize({
      size: "huge",
      clock: 5,
      move_date: "x",
      iqamah_times: 7,
      no_prayer: { after_sunrise: "a", before_dhuhr: 500 },
    }).no_prayer,
    { after_sunrise: 20, before_dhuhr: 90, before_sunset: 20 },
  );
  assert.equal(normalize({ clock: 24 }).clock, "24");
  const t = normalize({ iqamah_times: { dhuhr: 810, asr: "16:30:00", isha: "late" } }).iqamah_times;
  assert.deepEqual([t.dhuhr, t.asr, t.isha], ["13:30", "16:30", "+15"]);
});
test("the form gives back the same settings and leaves defaults out", () => {
  const c = {
    type: "custom:dayhouse-prayer-card",
    grid_options: { columns: 6 },
    source: "sensors",
    entities: { fajr: "sensor.a" },
    iqamah: true,
    iqamah_times: { fajr: "06:00", dhuhr: "+45" },
    ramadan_iqamah: { fajr: "05:40", maghrib: "" },
    eid_prayer: { fitr: "07:30" },
    no_prayer: { before_dhuhr: 5 },
    title: "Prayers",
    move_date: -1,
    clock: "24",
  };
  assert.deepEqual(toConfig(toForm(c), c), c);
  assert.deepEqual(toConfig(toForm({ type: "x" }), { type: "x" }), { type: "x" });
  const f = toForm({ type: "x" });
  f.fajr_kind = "fixed";
  assert.equal(toConfig(f, { type: "x" }).iqamah_times.fajr, "06:00");
  f.dhuhr_kind = "after";
  assert.equal(toConfig(f, { type: "x" }).iqamah_times.dhuhr, "+10");
  for (const s of SECTIONS) {
    for (const d of [toForm(c), toForm({})]) {
      assert.ok(s.summary(d) && !/undefined/.test(s.summary(d)));
      assert.ok(s.schema(d).length);
    }
  }
});
test("a change on the card counts until the setting itself is edited", () => {
  const c = normalize({ iqamah: true, iqamah_on_card: true, iqamah_times: { fajr: "06:00" } });
  const saved = changeIqamah(c, {}, "fajr", "06:00");
  assert.equal(inUse(c, saved).fajr, "06:00");
  assert.equal(inUse({ ...c, iqamah_on_card: false }, saved).fajr, "06:00");
  assert.equal(inUse({ ...c, iqamah_times: { ...c.iqamah_times, fajr: "05:50" } }, saved).fajr, "05:50");
  assert.equal(inUse(c, { fajr: 5 }).fajr, "06:00");
});
test("the integration's sensors are found, also when renamed", () => {
  const hass = {
    states: { "sensor.islamic_prayer_times_asr_prayer": {} },
    entities: {
      "sensor.my_fajr": { platform: "islamic_prayer_times", translation_key: "fajr" },
      "sensor.x": { platform: "other", translation_key: "dhuhr" },
    },
  };
  assert.deepEqual(findSensors(hass), {
    fajr: "sensor.my_fajr",
    asr: "sensor.islamic_prayer_times_asr_prayer",
  });
  assert.deepEqual(findSensors(undefined), {});
});

test("only the new looks count down to the Eid prayer", () => {
  const morning = (look, minute) => at("2027-03-10", minute, { look, eid_prayer: { fitr: "07:30" } });
  assert.match(say(morning("bar", 440)), /\| Eid prayer until/);
  assert.equal(morning("bar", 440).eidWait, null);
  assert.equal(
    say(morning("ring", 440)),
    "Prayer 7:30 AM, in 10 min | Eid Mubarak | The Eid prayer at your mosque | in 10 min",
  );
  assert.ok(morning("ring", 440).boxes.every(({ state }) => state !== "now"));
  assert.match(say(morning("ring", 450)), /\| Eid prayer until/); // the prayer has started
});
test("the ring says what the time is running to", () => {
  const ring = (day, minute, conf) =>
    Object.values(at(day, minute, { look: "ring", ...conf }).dial).join(" | ");
  const CASES = [
    [N, 792, {}, "Dhuhr | 3h 3m | until 4:15 PM"],
    [N, 425, {}, "No prayer | 13 min | until 7:18 AM"],
    [N, 500, {}, "Dhuhr in | 3h 55m | at 12:15 PM"],
    [N, 792, { end_times: false }, " | Dhuhr | from 12:15 PM"],
    ["2026-12-25", 500, {}, "Jumu'ah in | 3h 55m | at 12:15 PM"],
    ["2027-02-18", 960, {}, "Iftar in | 1h 4m | at 5:04 PM"],
    ["2027-02-18", 300, {}, "Sehri ends in | 32 min | at 5:32 AM"],
    ["2027-03-10", 440, { eid_prayer: { fitr: "07:30" } }, "Eid prayer in | 10 min | at 7:30 AM"],
  ];
  for (const [day, minute, conf, expected] of CASES) {
    assert.equal(ring(day, minute, conf), expected);
  }
});
test("the line of the day splits what passes midnight, and never leaves the day", () => {
  for (const isha of [1111, 20]) {
    const config = normalize({ look: "line" });
    const model = at(N, 60, { look: "line" }, { times: { ...T, isha } });
    const html = lineLook(model, { config, clock, t: english }).progress;
    const parts = [...html.matchAll(/inset-inline-start:([\d.]+)%;width:([\d.]+)%/g)].map(([, from, width]) =>
      [from, width].map(Number),
    );
    assert.equal(parts.length, 6); // five prayers, and one of them at both ends
    assert.ok(parts.every(([from, width]) => width > 0 && from + width <= 100.01));
  }
});
test("the sun goes one way over the day, and is up from sunrise to sunset", () => {
  const config = normalize({ look: "sun" });
  for (const times of [T, { ...T, fajr: 150, sunrise: 280, maghrib: 1190, isha: 1320 }, { ...T, isha: 20 }]) {
    let last = -1;
    for (let minute = 0; minute < 1440; minute += 7) {
      const html = sunLook(at(N, minute, { look: "sun" }, { times }), { config, clock, t: english }).progress;
      const [, name, x, y] = /class="(orb[^"]*)" style="inset-inline-start:([\d.]+)%;top:([\d.]+)%/.exec(
        html,
      );
      const isDay = minute >= times.sunrise && minute < times.maghrib;
      assert.equal(name, isDay ? "orb" : "orb moon");
      assert.ok(Number(x) >= last && x >= 0 && x <= 100, `${minute}: ${last} then ${x}`);
      assert.ok(isDay ? y <= 70 : y >= 70, `${minute}: ${y}`);
      last = Number(x);
    }
  }
});
