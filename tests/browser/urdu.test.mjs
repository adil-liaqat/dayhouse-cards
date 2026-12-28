// The prayer card in Urdu: right to left, one size, and no letter on another text or on the bar.
import assert from "node:assert/strict";
import test, { after } from "node:test";
import { close, open } from "./page.mjs";

after(close);
const run = (name, check) =>
  test(name, async () => {
    const page = await open();
    await check(page);
    assert.deepEqual(page.errors, []);
    await page.close();
  });
const MOSQUE = { iqamah: true, iqamah_on_card: true, eid_prayer: { fitr: "07:30", adha: "07:15" } };

const LETTERS = ["simple", "nastaliq"];
const LOOKS = ["bar", "sun", "line", "ring", "table", "sky"];
const KINDS = LETTERS.flatMap((letters) => LOOKS.map((look) => ({ letters, look })));
// PART=0..3 runs a quarter of these; the first one also runs the other tests
const PART = process.env.PART;
const runOnce = (name, check) => (PART === undefined || PART === "0") && run(name, check);
const isWanted = (index) => PART === undefined || index % 4 === Number(PART);
for (const { letters, look } of KINDS.filter((_, index) => isWanted(index))) {
  run(`one size, and every letter in its place: ${letters}, ${look}`, async (page) => {
    const problems = await page.evaluate(
      async (config) => {
        const out = [];
        const canvas = document.createElement("canvas").getContext("2d");
        // Where the ink of a text is. The lines of Nastaliq go far over and under the usual height.
        const inkOf = (node) => {
          const element = node.parentElement;
          const { fontWeight, fontSize, fontFamily, direction } = getComputedStyle(element);
          canvas.font = `${fontWeight} ${fontSize} ${fontFamily}`;
          canvas.direction = direction;
          const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = canvas.measureText(
            node.data.trim(),
          );
          const mark = document.createElement("span");
          mark.style.cssText = "display:inline-block;width:0;height:0";
          element.insertBefore(mark, node);
          const line = mark.getBoundingClientRect().bottom;
          mark.remove();
          const range = document.createRange();
          range.selectNodeContents(node);
          const { left, right } = range.getBoundingClientRect();
          return { text: node.data.trim(), left, right, top: line - up, bottom: line + down };
        };
        const textsOf = (root) => {
          const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
          const nodes = [];
          while (walker.nextNode()) {
            const { currentNode: node } = walker;
            if (
              node.data.trim() &&
              node.parentElement.getClientRects().length &&
              !node.parentElement.closest(".ask")
            ) {
              nodes.push(node);
            }
          }
          return nodes.map(inkOf);
        };
        const overlap = (a, b) => ({
          x: Math.min(a.right, b.right) - Math.max(a.left, b.left),
          y: Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top),
        });
        for (const width of [228, 260, 300, 380, 520, 700]) {
          const card = add(config, { width });
          const heights = new Set();
          for (const day of [
            "2026-12-23",
            "2026-12-25",
            "2027-02-07",
            "2027-02-18",
            "2027-03-10",
            "2027-03-11",
          ]) {
            for (let minute = 5; minute < 1440; minute += 83) {
              stored.dayhouse_cards_moon = {};
              moment(day, minute);
              card.hass = makeHass();
              const frame = q(card, "ha-card");
              const box = frame.getBoundingClientRect();
              const at = `${width}px ${day} ${minute}`;
              heights.add(box.height.toFixed(1));
              if (frame.scrollHeight > frame.clientHeight + 1) {
                out.push(`${at}: too high`);
              }
              if (/undefined|NaN|\{\w+\}|\[object/.test(frame.innerHTML)) {
                out.push(`${at}: a wrong value`);
              }
              const texts = textsOf(frame);
              const bar = q(card, ".bar, .strip div")?.getBoundingClientRect();
              texts.forEach((ink, index) => {
                const onBar = bar && overlap(ink, bar);
                if (onBar && onBar.x > 0 && onBar.y > 0.4) {
                  out.push(`${at}: "${ink.text}" on the bar`);
                }
                if (
                  ink.left < box.left ||
                  ink.right > box.right ||
                  ink.top < box.top ||
                  ink.bottom > box.bottom
                ) {
                  out.push(`${at}: "${ink.text}" outside`);
                }
                for (const other of texts.slice(index + 1)) {
                  const { x, y } = overlap(ink, other);
                  if (x > 2 && y > 1.2) {
                    out.push(`${at}: "${ink.text}" on "${other.text}" ${y.toFixed(1)}`);
                  }
                }
              });
            }
          }
          if (heights.size > 1) {
            out.push(`${width}px has heights ${[...heights]}`);
          }
          card.parentElement.remove();
        }
        return out;
      },
      { ...MOSQUE, iqamah_times: { dhuhr: "11:00" }, language: "ur", letters, look },
    );
    assert.deepEqual([...new Set(problems)].slice(0, 12), [], `${problems.length} problems`);
  });

  run(`fits a box of any height: ${letters}, ${look}`, async (page) => {
    const problems = await page.evaluate(
      async (config) => {
        const out = [];
        for (const width of [240, 380, 700]) {
          for (let height = 90; height <= 420; height += 30) {
            moment("2026-12-23", 792);
            const card = add(config, { width, height });
            await wait(5);
            const frame = q(card, "ha-card");
            if (frame.offsetHeight !== height || frame.scrollHeight > frame.clientHeight + 1) {
              out.push(`${width}x${height}: ${frame.offsetHeight}, content ${frame.scrollHeight}`);
            }
            card.parentElement.remove();
          }
        }
        return out;
      },
      { ...MOSQUE, language: "ur", letters, look },
    );
    assert.deepEqual(problems, []);
  });
}

runOnce(
  "the word that asks to check an iqamah has the simple letters, which fit into its box",
  async (page) => {
    const fonts = await page.evaluate(
      async (config) => {
        moment("2026-12-23", 1050);
        const out = [];
        for (const letters of ["simple", "nastaliq"]) {
          const card = add({ ...config, letters });
          await wait();
          const word = q(card, ".bx .iq.no");
          out.push([word.textContent, getComputedStyle(word).fontFamily.split(",")[0].replaceAll('"', "")]);
        }
        return out;
      },
      { ...MOSQUE, iqamah_times: { dhuhr: "11:00" }, language: "ur" },
    );
    assert.deepEqual(fonts, [
      ["دیکھیں", "Noto Naskh Arabic"],
      ["دیکھیں", "Noto Naskh Arabic"],
    ]);
  },
);

runOnce("in Nastaliq every Hijri month stands in the middle between the day and the year", async (page) => {
  const problems = await page.evaluate(
    async (config) => {
      const out = [];
      const canvas = document.createElement("canvas").getContext("2d");
      const inkOf = (element) => {
        const { fontWeight, fontSize, fontFamily, direction } = getComputedStyle(element);
        canvas.font = `${fontWeight} ${fontSize} ${fontFamily}`;
        canvas.direction = direction;
        const ink = canvas.measureText(element.textContent);
        const mark = document.createElement("span");
        mark.style.cssText = "display:inline-block;width:0;height:0";
        element.prepend(mark);
        const line = mark.getBoundingClientRect().bottom;
        mark.remove();
        return [line - ink.actualBoundingBoxAscent, line + ink.actualBoundingBoxDescent];
      };
      const names = new Set();
      for (const width of [240, 380, 600]) {
        for (let index = 0; index < 12; index++) {
          const date = new Date(2026, 11, 23 + Math.round(index * 29.5));
          moment([date.getFullYear(), date.getMonth() + 1, date.getDate()].join("-"), 1300);
          const card = add(config, { width });
          const [day, month, year] = [...q(card, ".hj").children].map(inkOf);
          const name = q(card, ".hj span").textContent;
          names.add(name);
          const [above, below] = [month[0] - day[1], year[0] - month[1]];
          if (Math.abs(above - below) > 0.5 || above < 1) {
            out.push(`${width}px ${name}: ${above.toFixed(1)} above, ${below.toFixed(1)} below`);
          }
          card.parentElement.remove();
        }
      }
      return [...out, ...(names.size === 12 ? [] : [`${names.size} months`])];
    },
    { ...MOSQUE, language: "ur", letters: "nastaliq" },
  );
  assert.deepEqual(problems, []);
});

runOnce("everything on the card, in its messages and in its window is in Urdu", async (page) => {
  const result = await page.evaluate(
    async (config) => {
      // English words that are left; the name of the integration is one everywhere
      const englishIn = (element) => {
        const labels = [...element.querySelectorAll("[aria-label]")].map(({ ariaLabel }) => ariaLabel);
        const words =
          `${element.innerText} ${labels.join(" ")} ${element.ariaLabel || ""}`.match(/[a-z]{2,}/gi) || [];
        return words.filter((word) => !["Islamic", "Prayer", "Times", "Home", "Assistant"].includes(word));
      };
      const left = {};
      const card = add(config);
      for (const [day, minute] of [
        ["2026-12-23", 792],
        ["2026-12-23", 725],
        ["2027-02-07", 1120],
        ["2027-02-18", 280],
        ["2027-03-10", 430],
      ]) {
        stored.dayhouse_cards_moon = {};
        moment(day, minute);
        card.hass = makeHass();
        left[`${day} ${minute}`] = englishIn(q(card, "ha-card"));
      }
      moment("2026-12-23", 792);
      card.hass = makeHass();
      await wait();
      const frame = q(card, "ha-card");
      const spoken = [frame.dir, frame.lang, txt(card, ".nm")];
      q(card, "button.iq").click();
      const window = q(card, "dialog");
      for (const tab of ["normal", "ramadan", "eid"]) {
        q(card, `dialog [data-v="${tab}"]`).click();
        left[tab] = englishIn(window);
      }
      const isWindowTurned = window.dir === "rtl" && window.classList.contains("nastaliq");
      q(card, "dialog [data-v=normal]").click();
      q(card, 'dialog [data-do="step"][data-k="dhuhr"][data-v="1"]').click();
      await wait();
      const note = txt(card, "dialog .rw");
      faults.cannotSave = true;
      q(card, 'dialog [data-do="step"][data-k="dhuhr"][data-v="1"]').click();
      await wait();
      faults.cannotSave = false;
      const error = txt(card, "dialog [role=alert]");
      left.none = englishIn(q(add({ ...config, source: "sensors" }), "ha-card"));
      left.some = englishIn(q(add(config, { hass: { missing: ["asr", "isha"] } }), "ha-card"));
      left.automatic = englishIn(
        q(
          add(config, { hass: { missing: ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"] } }),
          "ha-card",
        ),
      );
      return {
        left: Object.entries(left).filter(([, words]) => words.length),
        spoken,
        isWindowTurned,
        note,
        error,
      };
    },
    { ...MOSQUE, language: "ur", letters: "nastaliq" },
  );
  assert.deepEqual(result.left, []);
  assert.deepEqual(result.spoken, ["rtl", "ur", "ظہر سہ پہر 3:30 تک"]);
  assert.ok(result.isWindowTurned);
  assert.match(result.error, /^محفوظ نہیں ہوا: /);
});

runOnce("the language follows Home Assistant, and can be chosen in the settings", async (page) => {
  const result = await page.evaluate(async () => {
    const urdu = () => {
      const hass = makeHass();
      hass.language = "ur";
      hass.locale = { ...hass.locale, language: "ur" };
      return hass;
    };
    const card = add({});
    const out = [txt(card, ".nm")];
    card.hass = urdu();
    out.push(txt(card, ".nm"));
    card.setConfig({ language: "en" });
    out.push(txt(card, ".nm"), q(card, "ha-card").dir);
    const editor = document.createElement("dayhouse-prayer-card-editor");
    document.body.append(editor);
    let config = { type: "custom:dayhouse-prayer-card" };
    editor.addEventListener("config-changed", (event) => {
      config = event.detail.config;
      editor.setConfig(config);
    });
    editor.setConfig(config);
    editor.hass = makeHass();
    const section = editor.shadowRoot.querySelector("[data-id=language]");
    section.firstElementChild.click();
    const control = (name) => [...section.querySelectorAll(`[data-n="${name}"]`)].pop();
    const choose = (name, value) => {
      control(name).value = value;
      control(name).dispatchEvent(new Event("change", { bubbles: true }));
    };
    const hadLetters = Boolean(control("letters"));
    choose("language", "ur");
    choose("letters", "nastaliq");
    editor.hass = urdu();
    return { out, hadLetters, config, summary: section.querySelector("small").textContent };
  });
  assert.deepEqual(result, {
    out: ["Dhuhr until 3:30 PM", "ظہر سہ پہر 3:30 تک", "Dhuhr until 3:30 PM", "ltr"],
    hadLetters: false,
    config: { type: "custom:dayhouse-prayer-card", language: "ur", letters: "nastaliq" },
    summary: "اردو",
  });
});
