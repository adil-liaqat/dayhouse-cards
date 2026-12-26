// The week and the day of the calendar card: the size of the month, readable at every size, steps in time, settings.
import assert from "node:assert/strict";
import test, { after } from "node:test";
import { BUSY, C, LOOKS } from "./calendar-looks.mjs";
import { close, open } from "./page.mjs";

after(close);
const run = (name, check) =>
  test(name, async () => {
    const page = await open();
    await check(page);
    assert.deepEqual(page.errors, []);
    await page.close();
  });

for (const [name, look] of Object.entries(LOOKS)) {
  run(`the size of the month, and no text on another: ${name}`, async (page) => {
    const problems = await page.evaluate(
      async ({ config, look }) => {
        const out = [];
        const textsOf = (root) => {
          const texts = [];
          const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
          while (walker.nextNode()) {
            const { data, parentElement } = walker.currentNode;
            const range = document.createRange();
            range.selectNodeContents(walker.currentNode);
            let box = range.getBoundingClientRect();
            // only the part that is not cut away
            for (let element = parentElement; element && element !== root; element = element.parentElement) {
              if (getComputedStyle(element).overflow === "hidden") {
                const clip = element.getBoundingClientRect();
                const [left, top] = [Math.max(box.left, clip.left), Math.max(box.top, clip.top)];
                const [right, bottom] = [Math.min(box.right, clip.right), Math.min(box.bottom, clip.bottom)];
                box = { left, top, right, bottom };
              }
            }
            if (data.trim() && box.right > box.left && box.bottom > box.top) {
              texts.push({ text: data.trim(), box });
            }
          }
          return texts;
        };
        for (const width of [183, 228, 300, 380, 600]) {
          const month = cal({ ...config, views: look.views }, { width });
          const card = cal({ ...config, ...look }, { width });
          for (const [day, minute] of [
            ["2026-12-23", 792],
            ["2027-02-17", 680],
            ["2027-03-10", 430],
          ]) {
            moment(day, minute);
            month.hass = makeHass();
            card.hass = makeHass();
            q(card, ".now")?.click();
            await wait(20);
            for (let step = 0; step < 9; step++) {
              const frame = q(card, "ha-card");
              const box = frame.getBoundingClientRect();
              const at = `${width}px ${txt(card, ".tt b") || day}`;
              if (Math.abs(box.height - q(month, "ha-card").getBoundingClientRect().height) > 0.6) {
                out.push(`${at}: ${box.height} high`);
              }
              if (frame.scrollHeight > frame.clientHeight + 1 || frame.scrollWidth > frame.clientWidth + 1) {
                out.push(`${at}: too large`);
              }
              if (/undefined|NaN|null|\[object|Invalid/.test(frame.innerHTML)) {
                out.push(`${at}: a wrong value`);
              }
              const texts = textsOf(frame);
              texts.forEach(({ text, box: a }, index) => {
                if (a.right > box.right || a.left < box.left) {
                  out.push(`${at}: "${text}" outside`);
                }
                for (const { text: other, box: b } of texts.slice(index + 1)) {
                  const isBeside = Math.min(a.right, b.right) - Math.max(a.left, b.left) <= 1.5;
                  const isAbove = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) <= 4;
                  if (!isBeside && !isAbove) {
                    out.push(`${at}: "${text}" lies on "${other}"`);
                  }
                }
              });
              q(card, '[data-act="month"][data-v="1"]').click();
              await wait(2);
            }
          }
          card.parentElement.remove();
          month.parentElement.remove();
        }
        return out;
      },
      { config: BUSY, look },
    );
    assert.deepEqual([...new Set(problems)].slice(0, 12), [], `${problems.length} problems`);
  });

  run(`fits a box of any height: ${name}`, async (page) => {
    const problems = await page.evaluate(
      async (config) => {
        const out = [];
        for (const width of [228, 380, 700]) {
          for (let height = 170; height <= 900; height += 45) {
            for (const day of ["2026-12-23", "2027-02-17"]) {
              moment(day, 792);
              const card = cal(config, { width, height });
              await wait(8);
              const frame = q(card, "ha-card");
              if (frame.offsetHeight !== height || frame.scrollHeight > frame.clientHeight + 1) {
                out.push(`${width}x${height} ${day}: ${frame.offsetHeight}, content ${frame.scrollHeight}`);
              }
              for (const line of card.shadowRoot.querySelectorAll(".plan-line,.day-item,.date-cell")) {
                const parent = (line.closest(".plan-row,.day-items,.heads") || frame).getBoundingClientRect();
                const { top, bottom, height: own } = line.getBoundingClientRect();
                if (own && (top < parent.top - 2 || bottom > parent.bottom + 2)) {
                  out.push(`${width}x${height} ${day}: "${line.innerText}" cut`);
                }
              }
              card.parentElement.remove();
            }
          }
        }
        return out;
      },
      { ...BUSY, ...look },
    );
    assert.deepEqual([...new Set(problems)].slice(0, 12), [], `${problems.length} problems`);
  });
}

run("the switch between month, week and day keeps the shown time", async (page) => {
  const titles = await page.evaluate(async (config) => {
    moment("2026-12-23", 792);
    const card = cal({ ...config, views: ["day", "month", "week"], week_start: "monday" });
    await wait();
    const out = {};
    const say = (name) => {
      out[name] = [txt(card, ".tt b"), txt(card, ".tt small")].join(", ");
    };
    const view = (name) => q(card, `[data-act="view"][data-v="${name}"]`).click();
    const go = (step) => q(card, `[data-act="month"][data-v="${step}"]`).click();
    const names = [...card.shadowRoot.querySelectorAll(".views button")].map((button) => button.textContent);
    say("month");
    view("week");
    say("week");
    go(1);
    say("next week");
    out.hasToday = Boolean(q(card, ".now"));
    view("day");
    say("its first day");
    go(0);
    say("today");
    go(-1);
    say("yesterday");
    go(1);
    out.isTodayAgain = !q(card, ".now");
    view("month");
    go(1);
    view("week");
    say("week of the next month");
    view("month");
    say("still the next month");
    q(card, ".tt").click();
    q(card, 'dialog [data-do="month"][data-v="2"]').click();
    say("chosen");
    card.setConfig(config);
    out.hasNoSwitch = !q(card, ".views");
    return { names, ...out };
  }, C);
  assert.deepEqual(titles, {
    names: ["Month", "Week", "Day"],
    month: "December 2026, Jumada II, Rajab 1448",
    week: "21 – 27 December, 11 – 17 Rajab 1448",
    "next week": "28 Dec – 3 Jan 2027, 18 – 24 Rajab 1448",
    hasToday: true,
    "its first day": "Monday 28 December, 18 Rajab 1448",
    today: "Wednesday 23 December, 13 Rajab 1448",
    yesterday: "Tuesday 22 December, 12 Rajab 1448",
    isTodayAgain: true,
    "week of the next month": "28 Dec – 3 Jan 2027, 18 – 24 Rajab 1448",
    "still the next month": "January 2027, Rajab, Shaban 1448",
    chosen: "March 2027, Ramadan, Shawwal 1448",
    hasNoSwitch: true,
  });
});

run("without older months, the weeks and days begin with this month", async (page) => {
  const result = await page.evaluate(
    async (config) => {
      moment("2027-01-05", 792); // the month begins on a Friday
      const out = {};
      for (const view of ["week", "day"]) {
        const card = cal({ ...config, views: ["month", view], first_view: view, week_start: "monday" });
        await wait();
        const back = () => q(card, '[data-act="month"][data-v="-1"]');
        let steps = 0;
        while (!back().disabled && steps < 40) {
          back().click();
          steps++;
        }
        out[view] = [steps, txt(card, ".tt b")];
      }
      return out;
    },
    { ...C, older_months: false },
  );
  assert.deepEqual(result, { week: [1, "28 Dec – 3 Jan"], day: [4, "Friday 1 January"] });
});

run("what the week and the day say", async (page) => {
  const result = await page.evaluate(async (config) => {
    moment("2026-12-23", 792);
    const views = ["month", "week", "day"];
    const make = async (options) => {
      const card = cal({ ...config, views, ...options }, { height: 470 });
      await wait();
      return card;
    };
    const list = await make({ first_view: "week" });
    const row = (day) => txt(list, `[data-v="${day}"]`);
    const out = { today: row("2026-12-23"), saturday: row("2026-12-26"), monday: row("2026-12-21") };
    const hours = await make({ first_view: "day", prayer_times: true });
    out.bar = txt(hours, ".all-day");
    out.blocks = [...hours.shadowRoot.querySelectorAll(".block")].map((block) => block.ariaLabel);
    out.prayers = hours.shadowRoot.querySelectorAll(".prayer-line").length;
    out.hasNow = Boolean(q(hours, ".now-line"));
    q(hours, '[data-act="month"][data-v="1"]').click();
    out.tomorrow = [hours.shadowRoot.querySelectorAll(".prayer-line").length, Boolean(q(hours, ".now-line"))];
    const day = await make({ first_view: "day", day_style: "list" });
    out.items = [...day.shadowRoot.querySelectorAll(".day-item")].map((item) =>
      item.innerText.replace(/\s+/g, " ").trim(),
    );
    out.next = txt(day, ".next-day");
    q(list, '[data-v="2026-12-23"]').click();
    out.window = txt(list, "dialog .dh span");
    moment("2027-02-17", 792);
    day.hass = makeHass();
    await wait();
    out.ramadan = txt(day, ".fast-tiles");
    return out;
  }, BUSY);
  assert.deepEqual(result, {
    today: "Wed 23 13 School trip 2:00 PM School pickup +2",
    saturday: "Sat 26 16 10:00 PM Night walk",
    monday: "Mon 21 11 9:30 AM Assembly 4:00 PM Swimming",
    bar: "School trip",
    blocks: [
      "Reading class, 9:00 AM",
      "Science project, 11:00 AM",
      "School pickup, 2:00 PM",
      "Parents meeting, 2:15 PM",
      "Football, 5:30 PM",
    ],
    prayers: 5,
    hasNow: true,
    tomorrow: [0, false],
    items: [
      "School trip School All day",
      "Reading class School 9:00 AM to 10:00 AM",
      "Science project School 11:00 AM to 12:30 PM",
      "School pickup School 2:00 PM to 2:45 PM",
      "Parents meeting School 2:15 PM to 3:15 PM",
      "Football School 5:30 PM to 7:00 PM",
    ],
    next: "Thu 24 Music lesson",
    ramadan: "Sehri ends 5:11 AM Iftar 5:33 PM",
    window: "Wednesday 23 December",
  });
});

run("the lines in the window of a day do not lie on each other", async (page) => {
  const problems = await page.evaluate(async (config) => {
    const out = [];
    for (const first_view of ["month", "week", "day"]) {
      moment("2026-12-23", 792);
      const card = cal({ ...config, views: ["month", "week", "day"], first_view });
      await wait();
      q(card, '[data-act="day"][data-v="2026-12-23"]').click();
      const lines = [...card.shadowRoot.querySelectorAll("dialog .ev, dialog .hr, dialog .bt, dialog .dh")];
      const boxes = lines.map((line) => line.getBoundingClientRect()).sort((a, b) => a.top - b.top);
      if (boxes.length < 10 || boxes.some((box, index) => index && box.top < boxes[index - 1].bottom - 1)) {
        out.push(`${first_view}: ${boxes.length} lines`);
      }
      card.parentElement.remove();
    }
    return out;
  }, BUSY);
  assert.deepEqual(problems, []);
});

run("every setting of the week and the day changes the calendar", async (page) => {
  const unchanged = await page.evaluate(async (base) => {
    const out = [];
    for (const first_view of ["week", "day"]) {
      moment("2026-12-23", 792);
      const config = {
        type: "custom:dayhouse-calendar-card",
        ...base,
        views: ["month", "week", "day"],
        first_view,
      };
      const editor = document.createElement("dayhouse-calendar-card-editor");
      let current = config;
      document.body.append(editor);
      editor.addEventListener("config-changed", (event) => {
        current = event.detail.config;
      });
      const card = cal(config);
      await wait();
      const usual = q(card, "ha-card").innerHTML;
      const names = { week: ["first_view", "week_style"], day: ["first_view", "day_style", "prayer_times"] }[
        first_view
      ];
      for (const name of names) {
        editor.hass = makeHass();
        editor.setConfig(config);
        const section = editor.shadowRoot.querySelector("[data-id=views]");
        if (!section.hasAttribute("open")) {
          section.firstElementChild.click();
        }
        const control = [...section.querySelectorAll(`[data-n="${name}"]`)].pop();
        if (control.type === "checkbox") {
          control.click();
        } else {
          control.value = [...control.options]
            .map(({ value }) => value)
            .find((value) => value !== control.value);
          control.dispatchEvent(new Event("change", { bubbles: true }));
        }
        card.setConfig(current);
        await wait();
        if (q(card, "ha-card").innerHTML === usual) {
          out.push(`${first_view}: ${name}`);
        }
      }
    }
    return out;
  }, BUSY);
  assert.deepEqual(unchanged, []);
});
