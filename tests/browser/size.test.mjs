// The card never changes its size with the day or the time, and nothing is cut or lies on something else.
import assert from "node:assert/strict";
import test, { after } from "node:test";
import { close, open } from "./page.mjs";
after(close);
const E = { iqamah: true, iqamah_on_card: true, eid_prayer: { fitr: "07:30", adha: "07:15" } };
const CONF = {
  usual: E,
  plain: {},
  noend: { ...E, end_times: false },
  large: { ...E, size: "large", title: "Prayer times" },
  compact: { ...E, size: "compact" },
  rows: { ...E, prayer_row: false },
  nobar: { ...E, progress_bar: false },
  h24: { ...E, clock: "24", spelling: "ramzan" },
  nohijri: { ...E, hijri: false, skyline: false },
  sun: { ...E, look: "sun" },
  line: { ...E, look: "line" },
  ring: { ...E, look: "ring" },
  table: { ...E, look: "table" },
  sky: { ...E, look: "sky" },
  "ring alone": { ...E, look: "ring", prayer_row: false, progress_bar: false, end_times: false },
  "table without iqamah": { look: "table", clock: "24" },
};
// PART=0..5 runs a sixth of them, so that they can run side by side
const part = process.env.PART;
for (const [name, conf] of Object.entries(CONF).filter(
  (x, i) => part === undefined || i % 6 === Number(part),
)) {
  test(`one size and no cut text: ${name}`, { concurrency: false }, async () => {
    const page = await open();
    const bad = await page.evaluate(
      ({ conf, name }) => {
        const out = [];
        const widths = { large: [360, 500, 700], compact: [230, 300, 380] }[name] || [
          183, 200, 215, 228, 245, 260, 300, 340, 380, 500, 700,
        ];
        for (const width of widths) {
          const c = add(conf, { width });
          const H = {};
          let last = "";
          for (const [day, answer] of [
            ["2026-12-23"],
            ["2026-12-25"],
            ["2027-02-07"],
            ["2027-02-07", "yes"],
            ["2027-02-07", "no"],
            ["2027-02-18"],
            ["2027-03-09"],
            ["2027-03-10"],
            ["2027-05-18"],
          ]) {
            stored.dayhouse_cards_moon = {};
            let asked = false;
            for (let min = 0; min < 1440; min += 23) {
              moment(day, min);
              c.hass = makeHass();
              if (answer && !asked && q(c, ".ask")) {
                q(c, `[data-v=${answer}]`).click();
                asked = true;
              }
              const card = q(c, "ha-card");
              const r = card.getBoundingClientRect();
              const at = `${width}px ${day} ${answer || ""} ${min}`;
              (H[r.height.toFixed(1)] = H[r.height.toFixed(1)] || []).push(at);
              const key = card.innerText;
              if (key === last) {
                continue;
              }
              last = key;
              if (card.scrollHeight > card.clientHeight + 1) {
                out.push(`${at}: too high for its box`);
              }
              card.querySelectorAll(".bx").forEach((e) => {
                const b = e.getBoundingClientRect();
                [...e.children].slice(1).forEach((k) => {
                  const g = document.createRange();
                  g.selectNodeContents(k);
                  const a = [...g.getClientRects()].filter((x) => x.width);
                  if (a.some((x) => x.left < b.left - 0.5 || x.right > b.right + 0.5)) {
                    out.push(`${at}: "${k.innerText}" is wider than its box`);
                  }
                });
              });
              card.querySelectorAll(".un,.t,.hj,h3,.ask b,.dial div,.hd span").forEach((e) => {
                if (
                  e.clientWidth &&
                  e.scrollWidth > e.clientWidth + 1 &&
                  getComputedStyle(e).display !== "inline"
                ) {
                  out.push(
                    `${at}: cut .${e.className} "${e.innerText.replace(/\s+/g, " ")}" ${e.scrollWidth}>${e.clientWidth}`,
                  );
                }
              });
              const boxes = [".say", ".hj", ".bl", ".dial", ".ps", ".note"]
                .map((s) => q(c, s))
                .filter(Boolean)
                .map((e) => e.getBoundingClientRect());
              boxes.forEach((a, i) =>
                boxes.slice(i + 1).forEach((b) => {
                  if (
                    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
                    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
                  ) {
                    out.push(`${at}: parts overlap`);
                  }
                }),
              );
              const say = q(c, ".say").getBoundingClientRect();
              [q(c, ".nm"), ...q(c, ".ln").children].forEach((e) => {
                const g = document.createRange();
                g.selectNodeContents(e);
                if (g.getBoundingClientRect().right > say.right + 1.5) {
                  out.push(`${at}: runs out "${e.innerText}"`);
                }
              });
              const ask = q(c, ".ask");
              if (ask) {
                const a = ask.getBoundingClientRect();
                if (a.top < r.top || a.bottom > r.bottom || a.right > r.right) {
                  out.push(`${at}: question outside`);
                }
                [...ask.children].forEach((e) => {
                  const k = e.getBoundingClientRect();
                  if (
                    k.right > a.right + 0.5 ||
                    k.bottom > a.bottom + 0.5 ||
                    k.top < a.top ||
                    e.scrollWidth > e.clientWidth + 1
                  ) {
                    out.push(`${at}: "${e.innerText}" outside the question`);
                  }
                });
              }
              if (/undefined|NaN|\[object/.test(key)) {
                out.push(`${at}: ${key}`);
              }
            }
          }
          if (Object.keys(H).length > 1) {
            out.push(
              `${width}px has sizes ${Object.entries(H)
                .map(([h, a]) => `${h} (${a.length}, ${a[0]})`)
                .join(" ")}`,
            );
          }
          c.parentElement.remove();
        }
        return out;
      },
      { conf, name },
    );
    assert.deepEqual(bad.slice(0, 6), [], `${bad.length} problems`);
    assert.deepEqual(page.errors, []);
    await page.close();
  });
}
