// The card in boxes of every height, and its colours in both themes.
import assert from "node:assert/strict";
import test, { after } from "node:test";
import { close, open } from "./page.mjs";
after(close);
const E = { iqamah: true, iqamah_on_card: true, eid_prayer: { fitr: "07:30", adha: "07:15" } };
const LOOKS = ["bar", "sun", "line", "ring", "table", "sky"];
for (const look of LOOKS) {
  test(`fits a box of any height, and the prayer always stays: ${look}`, async () => {
    const page = await open();
    const bad = await page.evaluate(
      (conf) => {
        const out = [];
        for (const width of [280, 380, 600]) {
          const n = add(conf, { width });
          const natural = q(n, "ha-card").offsetHeight;
          n.parentElement.remove();
          for (let height = 80; height <= 480; height += 20) {
            const c = add(conf, { width, height });
            const k = q(c, "ha-card");
            const z = q(c, ".z");
            if (k.offsetHeight !== height) {
              out.push(`${width}x${height} is ${k.offsetHeight}`);
            }
            if (k.scrollHeight > k.clientHeight + 1 || z.scrollHeight > z.clientHeight + 1) {
              out.push(`${width}x${height} overflows ${z.scrollHeight}>${z.clientHeight}`);
            }
            if (![".nm", ".dial"].some((name) => q(c, name)?.getClientRects().length)) {
              out.push(`${width}x${height} has no name`);
            }
            if (height >= natural && q(c, ".hide:not(.un *)")) {
              out.push(`${width}x${height} hides ${q(c, ".hide").className}`);
            }
            c.parentElement.remove();
          }
        }
        return out;
      },
      { ...E, look },
    );
    assert.deepEqual(bad.slice(0, 8), []);
    await page.close();
  });
}
test("text is easy to read in both themes", async () => {
  const page = await open();
  const bad = await page.evaluate(
    ({ conf, looks }) => {
      const cv = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      cv.canvas.width = cv.canvas.height = 1;
      const over = (list) => {
        cv.clearRect(0, 0, 1, 1);
        for (const c of list) {
          cv.fillStyle = "#000";
          cv.fillStyle = c;
          cv.fillRect(0, 0, 1, 1);
        }
        return [...cv.getImageData(0, 0, 1, 1).data];
      };
      const lum = (c) => {
        const [r, g, b] = c.map((v) => {
          v /= 255;
          return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      // The colour of the sky behind an element; the hills and the skyline only make it darker
      const skyBehind = (card, element) => {
        const style = getComputedStyle(card);
        const [top, low] = ["--sky-top", "--sky-low"].map((name) => style.getPropertyValue(name));
        const [box, own] = [card, element].map((e) => e.getBoundingClientRect());
        const depth = Math.min(1, (own.bottom - box.top) / box.height / 0.78);
        return `color-mix(in srgb, ${low} ${(depth * 100).toFixed(0)}%, ${top})`;
      };
      const out = [];
      const themes = [false, true].flatMap((light) => looks.map((look) => ({ light, look })));
      for (const { light, look } of themes) {
        theme(light);
        for (const [day, min] of [
          ["2026-12-23", 792],
          ["2026-12-23", 1010],
          ["2026-12-23", 425],
          ["2027-02-07", 1120],
          ["2027-02-18", 792],
          ["2027-03-10", 435],
          ["2027-05-17", 425],
        ]) {
          moment(day, min);
          stored.dayhouse_cards_moon = {};
          const c = add({ ...conf, look });
          c.shadowRoot.querySelectorAll("ha-card *").forEach((e) => {
            if (
              ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) ||
              !e.getClientRects().length
            ) {
              return;
            }
            const bg = [];
            for (let p = e; p && p !== c.shadowRoot; p = p.parentElement) {
              bg.unshift(getComputedStyle(p).backgroundColor);
              if (look === "sky" && p.matches(".z")) {
                bg.unshift(skyBehind(q(c, "ha-card"), e));
              }
            }
            const b = over(bg).slice(0, 3);
            const f = over([`rgb(${b})`, getComputedStyle(e).color]).slice(0, 3);
            const [x, y] = [lum(b), lum(f)].sort((m, n) => n - m);
            const k = (x + 0.05) / (y + 0.05);
            if (k < 4.5) {
              out.push(`${light ? "light" : "dark"} ${look} ${day} "${e.innerText}" ${k.toFixed(2)}`);
            }
          });
          c.parentElement.remove();
        }
      }
      return out;
    },
    { conf: E, looks: LOOKS },
  );
  assert.deepEqual([...new Set(bad)].slice(0, 12), []);
  await page.close();
});
