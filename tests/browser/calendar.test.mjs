// The calendar card: one size, readable, months, the window of a day, settings, and what happens when something is missing.
import assert from "node:assert/strict";
import test, { after } from "node:test";
import { C, LINES, LOOKS, NAMES } from "./calendar-looks.mjs";
import { close, open } from "./page.mjs";
after(close);
const run = (name, f) =>
  test(name, async () => {
    const p = await open();
    await f(p);
    assert.deepEqual(p.errors, []);
    await p.close();
  });

for (const [name, conf] of Object.entries({
  usual: C,
  plain: {},
  five: { ...C, upcoming_count: 5, week_start: "monday" },
  none: { ...C, upcoming: false, color_guide: false },
  nohijri: { ...C, hijri: false },
  "lines, bars and a band": { ...C, ...LINES },
  "thin names and a grey weekend": { ...C, ...LINES, ...NAMES },
  "bars without Hijri dates": { ...C, event_style: "bars", hijri: false },
})) {
  run(`one size and no cut text: ${name}`, async (p) => {
    const bad = await p.evaluate(async (conf) => {
      const out = [];
      for (const width of [183, 228, 300, 380, 600]) {
        const H = {};
        const c = cal(conf, { width });
        for (const [day, min] of [
          ["2026-12-23", 792],
          ["2027-02-07", 1120],
          ["2027-02-18", 792],
          ["2027-03-10", 430],
          ["2027-05-18", 792],
        ]) {
          moment(day, min);
          stored.dayhouse_cards_moon = {};
          c.hass = makeHass();
          q(c, "[data-v='0'].now")?.click();
          for (let i = 0; i < 15; i++) {
            await wait(2);
            const k = q(c, "ha-card");
            const r = k.getBoundingClientRect();
            const at = `${width}px ${day} ${txt(c, ".tt b")}`;
            (H[r.height.toFixed(1)] = H[r.height.toFixed(1)] || []).push(at);
            if (k.scrollHeight > k.clientHeight + 1) {
              out.push(`${at}: too high`);
            }
            if (/undefined|NaN|\[object|Invalid/.test(k.innerHTML)) {
              out.push(`${at}: ${k.innerText.slice(0, 80)}`);
            }
            k.querySelectorAll(".dc,.nav button,.cf,.ask,.ask *,.ch").forEach((e) => {
              const b = e.getBoundingClientRect();
              const g = document.createRange();
              g.selectNodeContents(e);
              if (
                e.matches(".cf")
                  ? b.right > r.right
                  : [...g.getClientRects()].some(
                      (x) =>
                        x.width &&
                        (x.right > b.right + 1 || x.left < b.left - 1) &&
                        !e.matches(".nav button"),
                    )
              ) {
                out.push(`${at}: runs out .${e.className} "${e.innerText}"`);
              }
            });
            const em = [...k.querySelectorAll(".cf em")].find(
              (e) => e.getBoundingClientRect().right > r.right - 5,
            );
            if (em) {
              out.push(`${at}: "${em.innerText}" cut`);
            }
            q(c, `[data-act=month][data-v="${i < 9 ? 1 : -1}"]`).click();
          }
        }
        if (Object.keys(H).length > 1) {
          out.push(
            `${width}px has sizes ${Object.entries(H)
              .map(([h, a]) => `${h} (${a[0]})`)
              .join(" ")}`,
          );
        }
        c.parentElement.remove();
      }
      return out;
    }, conf);
    assert.deepEqual([...new Set(bad)].slice(0, 8), [], `${bad.length} problems`);
  });
}
run("fits a box of any height", async (p) => {
  const bad = await p.evaluate(async (C) => {
    const out = [];
    for (const width of [228, 380, 700]) {
      for (let height = 170; height <= 900; height += 45) {
        const c = cal(C, { width, height });
        await wait(5);
        const k = q(c, "ha-card");
        const m = q(c, ".mg");
        if (k.offsetHeight !== height) {
          out.push(`${width}x${height} is ${k.offsetHeight}`);
        }
        if (k.scrollHeight > k.clientHeight + 1) {
          out.push(`${width}x${height} overflows`);
        }
        if (m.getBoundingClientRect().height < 90) {
          out.push(`${width}x${height} month ${m.offsetHeight}`);
        }
        c.parentElement.remove();
      }
    }
    return out;
  }, C);
  assert.deepEqual(bad.slice(0, 8), []);
});
for (const [name, view] of Object.entries({ month: {}, ...LOOKS })) {
  run(`text is easy to read in both themes: ${name}`, async (p) => {
    const bad = await p.evaluate(
      async ({ C, view }) => {
        const cv = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
        cv.canvas.width = cv.canvas.height = 1;
        const over = (l) => {
          cv.clearRect(0, 0, 1, 1);
          for (const c of l) {
            cv.fillStyle = "#000";
            cv.fillStyle = c;
            cv.fillRect(0, 0, 1, 1);
          }
          return [...cv.getImageData(0, 0, 1, 1).data].slice(0, 3);
        };
        const lum = (c) => {
          const [r, g, b] = c.map((v) => {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const out = [];
        for (const light of [false, true]) {
          theme(light);
          for (const [day, min] of [
            ["2026-12-23", 792],
            ["2027-02-07", 1120],
            ["2027-03-10", 435],
            ["2027-05-18", 700],
          ]) {
            moment(day, min);
            stored.dayhouse_cards_moon = {};
            const c = cal({ ...C, ...view });
            await wait();
            q(c, `[data-act=day][data-v="${day}"]`)?.click();
            await wait(5);
            c.shadowRoot.querySelectorAll("ha-card *, dialog *").forEach((e) => {
              if (
                ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) ||
                !e.getClientRects().length ||
                e.closest(".om") ||
                e.disabled
              ) {
                return;
              }
              const bg = [];
              for (let x = e; x && x !== c.shadowRoot; x = x.parentElement) {
                bg.unshift(getComputedStyle(x).backgroundColor);
              }
              const b = over(bg);
              const f = over([`rgb(${b})`, getComputedStyle(e).color]);
              const [x, y] = [lum(b), lum(f)].sort((m, n) => n - m);
              const k = (x + 0.05) / (y + 0.05);
              if (k < 4.5) {
                out.push(
                  `${light ? "light" : "dark"} ${day} .${e.className || e.parentElement.className} "${e.innerText.slice(0, 20)}" ${k.toFixed(2)}`,
                );
              }
            });
            c.parentElement.remove();
          }
        }
        return out;
      },
      { C: { ...C, calendars: [...C.calendars, "calendar.school"] }, view },
    );
    assert.deepEqual([...new Set(bad)].slice(0, 12), []);
  });
}
run("older and later months, today, and the switch for older months", async (p) => {
  const r = await p.evaluate(async (C) => {
    const c = cal(C);
    const o = [];
    const T = () => txt(c, ".tt b");
    const go = (v) => q(c, `[data-act=month][data-v="${v}"]`).click();
    await wait();
    o.push(T(), !!q(c, ".now"));
    go(-1);
    await wait();
    o.push(T(), txt(c, ".fs"));
    go(-1);
    go(-1);
    o.push(T());
    q(c, ".now").click();
    o.push(T());
    go(1);
    o.push(T());
    for (let i = 0; i < 300; i++) {
      go(1);
    }
    o.push(T());
    c.setConfig({ ...C, older_months: false });
    q(c, ".now").click();
    o.push(q(c, "[data-v='-1']").disabled);
    go(-1);
    o.push(T());
    go(1);
    o.push(q(c, "[data-v='-1']").disabled);
    go(-1);
    o.push(T());
    c.setConfig(C);
    go(-1);
    c.setConfig({ ...C, older_months: false });
    o.push(T());
    return o;
  }, C);
  assert.deepEqual(r, [
    "December 2026",
    false,
    "November 2026",
    "Birthday Sun 8 Nov Autumn holiday Mon 9 Nov Family dinner Sun 22 Nov",
    "September 2026",
    "December 2026",
    "January 2027",
    "December 2046",
    true,
    "December 2026",
    false,
    "December 2026",
    "December 2026",
  ]);
});
run("a swipe changes the month and is not a tap", async (p) => {
  const r = await p.evaluate(async (C) => {
    const c = cal(C);
    const o = [];
    const k = q(c, "ha-card");
    await wait();
    const sw = (dx, dy = 0) => {
      const ev = (t, x, y) => {
        const e = new Event(t, { bubbles: true });
        const P = { clientX: x, clientY: y };
        e.touches = t === "touchend" ? [] : [P];
        e.changedTouches = [P];
        return e;
      };
      const d = q(c, ".dc:nth-child(20)");
      d.dispatchEvent(ev("touchstart", 200, 200));
      d.dispatchEvent(ev("touchend", 200 + dx, 200 + dy));
      q(c, ".dc:nth-child(20)").click();
      o.push(txt(c, ".tt b"), !!q(c, "dialog"));
      if (q(c, "dialog")) {
        q(c, "[data-do=close]").click();
      }
    };
    sw(-80);
    await wait(450);
    sw(80);
    await wait(450);
    sw(80);
    await wait(450);
    sw(-60, 90);
    await wait(20);
    c.setConfig({ ...C, swipe: false });
    await wait(450);
    sw(-80);
    return o;
  }, C);
  assert.deepEqual(r, [
    "January 2027",
    false,
    "December 2026",
    false,
    "November 2026",
    false,
    "November 2026",
    true,
    "November 2026",
    true,
  ]);
});
run("the window of a day: events, Hijri date, Sehri and Iftar", async (p) => {
  const r = await p.evaluate(async (C) => {
    const o = [];
    const see = async (c, d) => {
      q(c, `[data-act=day][data-v="${d}"]`).click();
      await wait(5);
      const t = q(c, "dialog").innerText.replace(/\s+/g, " ");
      q(c, "[data-do=close]").click();
      await wait(5);
      return t;
    };
    let c = cal(C);
    await wait();
    o.push(await see(c, "2026-12-25"), await see(c, "2026-12-22"), await see(c, "2026-12-24"));
    moment("2027-02-18", 792);
    c.hass = makeHass();
    await wait();
    o.push(await see(c, "2027-02-18"));
    c.hass = makeHass({ hasPlace: false });
    o.push(await see(c, "2027-02-18"));
    c = cal({ ...C, day_details: false });
    o.push(c.shadowRoot.querySelectorAll("button.dc").length);
    return o;
  }, C);
  assert.match(
    r[0],
    /^Friday,? 25 December Done 15 Rajab 1448 Rajab started on 11 Dec and has 30 days \(expected\)\. Shaban starts on 10 Jan\. Moon seen on another day\? Day earlier Day later Winter holiday Holidays Coming up Dec 27 Family dinner Sunday in 4 days/,
  );
  assert.match(r[1], /Team meeting 3:00 PM/);
  assert.match(r[2], /Nothing on this day/);
  assert.match(
    r[3],
    /11 Ramadan 1448 Sehri ends 5:10 AM Iftar 5:3\d PM Fast 11 of 30 Fast Day Sehri Iftar 1 Mon,? 8 Feb .* First fast Mon,? 8 Feb, expected Day earlier Day later Number of fasts 29 30/,
  );
  assert.doesNotMatch(r[4], /Sehri/);
  assert.equal(r[5], 0);
});
run("moving a month reaches the prayer card and every person", async (p) => {
  const r = await p.evaluate(async (C) => {
    moment("2027-02-18", 792);
    const c = cal(C);
    const pr = add();
    const guest = cal(C, { hass: { admin: false } });
    const o = [];
    await wait();
    const day = (x, d) => q(x, `[data-act=day][data-v="${d}"]`).click();
    const tap = (s) => {
      const b = q(c, `dialog ${s}`);
      b.focus();
      b.click();
    };
    day(guest, "2027-02-18");
    o.push(guest.shadowRoot.querySelectorAll("dialog .bt").length);
    q(guest, "[data-do=close]").click();
    day(c, "2027-02-18");
    tap("[data-do=move]:nth-of-type(2)");
    await wait();
    o.push(
      txt(c, "dialog .big"),
      txt(c, ".fs").slice(0, 13),
      txt(pr, ".hj"),
      txt(guest, ".fs").slice(0, 13),
      txt(c, "dialog .bt span"),
    );
    tap(".bt + .bt [data-do=move]");
    await wait();
    o.push(txt(c, ".fs").slice(0, 30), JSON.parse(JSON.stringify(stored.dayhouse_cards_moon)));
    tap("[data-v='']");
    await wait();
    o.push(txt(c, "dialog .big"));
    faults.cannotSave = true;
    tap("[data-do=move]");
    await wait();
    o.push(txt(c, "dialog [role=alert]"));
    return o;
  }, C);
  assert.deepEqual(
    r,
    [
      0,
      "10 Ramadan 1448",
      "Fast 10 of 29",
      "10 Ramadan 1448",
      "Fast 10 of 29",
      "First fast Tue 9 Feb, set by you",
      "Fast 10 of 29 Eid in 20 days F",
      { "1448-9": "2027-02-09", "1448-10": "2027-03-10" },
      "11 Ramadan 1448",
      "Not saved: Unauthorized",
    ].map((x) => x),
  );
});
run("the moon question works on the calendar and the prayer card together", async (p) => {
  const r = await p.evaluate(async (C) => {
    moment("2027-02-07", 1120);
    const c = cal(C);
    const pr = add();
    const o = [];
    await wait();
    o.push(!!q(c, ".ask"), !!q(pr, ".ask"));
    q(c, "[data-act=moon][data-v=no]").click();
    await wait();
    o.push(
      txt(c, ".told"),
      txt(pr, ".told"),
      !!q(pr, ".ask"),
      q(c, "[data-v='2027-02-08']").innerText.replace(/\s+/g, " ").trim(),
    );
    q(pr, ".told button").click();
    await wait();
    o.push(!!q(c, ".ask"));
    return o;
  }, C);
  assert.deepEqual(r, [
    true,
    true,
    "Ramadan starts in 2 days Change",
    "Ramadan starts in 2 days Change",
    false,
    "8 30",
    true,
  ]);
});
run("calendars that are missing or do not answer", async (p) => {
  const r = await p.evaluate(async (C) => {
    const o = [];
    let c = cal({ holidays: "calendar.gone", calendars: ["calendar.gone2", 7] });
    await wait();
    o.push(txt(c, ".fs"));
    faults.calendarsFail = true;
    c = cal(C);
    await wait();
    o.push(txt(c, ".fs"), c.shadowRoot.querySelectorAll(".dc").length);
    faults.calendarsFail = false;
    const n = calls.calendar;
    c = cal(C);
    await wait();
    const m = calls.calendar - n;
    for (let i = 0; i < 20; i++) {
      c.hass = makeHass();
    }
    await wait();
    o.push(m <= 8, calls.calendar - n === m);
    return o;
  }, C);
  assert.deepEqual(r, [
    "Ramadan, around 8 Feb in 47 days",
    "Ramadan, around 8 Feb in 47 days",
    35,
    true,
    true,
  ]);
});
run("every setting on the settings screen changes the calendar", async (p) => {
  const r = await p.evaluate(async (C) => {
    const out = [];
    const base = { type: "custom:dayhouse-calendar-card", ...C, calendars: ["calendar.family"] };
    const ed = document.createElement("dayhouse-calendar-card-editor");
    const c = cal(base);
    let conf;
    let n = 0;
    document.body.append(ed);
    ed.addEventListener("config-changed", (e) => {
      conf = e.detail.config;
      ed.setConfig(conf);
    });
    const MOM = [
      ["2026-12-23", 792],
      ["2027-02-07", 1120],
      ["2027-02-18", 792],
    ];
    const look = async () => {
      c.setConfig(conf);
      const s = [];
      for (const [d, m] of MOM) {
        stored.dayhouse_cards_moon = {};
        moment(d, m);
        c.hass = makeHass();
        await wait(12);
        s.push(q(c, "ha-card").innerHTML);
      }
      moment(...MOM[0]);
      return s.join("\n");
    };
    const start = () => {
      conf = { ...base };
      ed.hass = makeHass();
      ed.setConfig(conf);
    };
    start();
    for (const id of [...ed.shadowRoot.querySelectorAll("section")].map((s) => s.dataset.id)) {
      start();
      const s = ed.shadowRoot.querySelector(`[data-id=${id}]`);
      if (!s.hasAttribute("open")) {
        s.firstElementChild.click();
      }
      for (const k of [...new Set([...s.querySelectorAll("[data-n]")].map((e) => e.dataset.n))]) {
        start();
        const was = await look();
        const e = [...s.querySelectorAll(`[data-n=${k}]`)].pop();
        n++;
        if (e.type === "checkbox") {
          e.click();
        } else {
          const another = () =>
            [...e.options]
              .map((x) => x.value)
              .filter((x) => x !== e.value)
              .pop();
          const values = { upcoming_count: "5", upcoming_days: "7" };
          e.value = values[k] || another();
          e.dispatchEvent(new Event(e.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
        }
        if (JSON.stringify(conf) === JSON.stringify(base)) {
          out.push(`${k}: settings stay the same`);
        } else if ((await look()) === was) {
          out.push(`${k}: card stays the same`);
        }
      }
    }
    return { out, n };
  }, C);
  p.errors = p.errors.filter((e) => !/Failed to load resource/.test(e)); // the three websites are blocked here
  assert.ok(r.n >= 16, `${r.n} settings`);
  assert.deepEqual(r.out, ["swipe: card stays the same"], "only the swipe cannot be seen");
});

run("the name of the month goes to any month and year", async (p) => {
  const result = await p.evaluate(async (config) => {
    moment("2026-12-26", 792);
    const card = cal(config);
    await wait();
    const { offsetHeight } = card;
    const title = () => txt(card, ".tt b");
    const press = (selector) => q(card, `dialog ${selector}`).click();
    const isOff = (selector) => q(card, `dialog ${selector}`).disabled;
    const open = () => q(card, ".tt").click();
    const titles = [];
    open();
    const marked = q(card, ".choices .shown.now").textContent;
    press('[data-do="years"]');
    const page = txt(card, ".turn .year");
    press('[data-do="turn"][data-v="-1"]');
    press('[data-v="2015"]');
    press('[data-do="month"][data-v="4"]');
    await wait();
    titles.push(title(), Boolean(q(card, "dialog")));
    open();
    press('[data-do="turn"][data-v="1"]');
    press('[data-do="month"][data-v="0"]');
    titles.push(title());
    // the oldest month is 20 years ago
    open();
    press('[data-do="years"]');
    press('[data-do="turn"][data-v="-1"]');
    press('[data-do="years"]');
    const clamped = txt(card, ".turn .year");
    press('[data-do="years"]');
    const oldest = [
      isOff('[data-v="2005"]'),
      isOff('[data-v="2006"]'),
      isOff('[data-do="turn"][data-v="-1"]'),
    ];
    press('[data-v="2006"]');
    oldest.push(isOff('[data-v="10"]'), isOff('[data-v="11"]'));
    press('[data-do="today"]');
    titles.push(title());
    const isSameSize = card.offsetHeight === offsetHeight;
    card.setConfig({ ...config, older_months: false });
    open();
    const without = [
      q(card, ".choices").querySelectorAll(":disabled").length,
      isOff('[data-do="turn"][data-v="-1"]'),
    ];
    press('[data-do="close"]');
    card.setConfig({ ...config, month_picker: false });
    return { marked, page, titles, oldest, clamped, isSameSize, without, button: q(card, "button.tt") };
  }, C);
  assert.deepEqual(result, {
    marked: "Dec",
    page: "2016 – 2027",
    titles: ["May 2015", false, "January 2016", "December 2026"],
    oldest: [true, false, true, true, false],
    clamped: "2006",
    isSameSize: true,
    without: [11, true],
    button: null,
  });
});
