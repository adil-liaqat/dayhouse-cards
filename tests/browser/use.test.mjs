// Taps, the shared answers, the panel, the settings screen, and what happens when something is missing.
import assert from "node:assert/strict";
import test, { after } from "node:test";
import { close, open } from "./page.mjs";
after(close);
const E = { iqamah: true, iqamah_on_card: true };
const run = (name, f) =>
  test(name, async () => {
    const p = await open();
    await f(p);
    assert.deepEqual(p.errors, []);
    await p.close();
  });

run("a tap opens the right sensor", async (p) => {
  const got = await p.evaluate(() => {
    const c = add({ iqamah: true });
    const o = [];
    addEventListener("hass-more-info", (e) =>
      o.push(e.detail.entityId.replace("sensor.islamic_prayer_times_", "")),
    );
    q(c, ".nm").click();
    q(c, "[data-more=asr]").click();
    q(c, ".bx .iq").click();
    moment("2026-12-23", 425);
    c.hass = makeHass();
    q(c, ".bl").click();
    return o;
  });
  assert.deepEqual(got, ["dhuhr_prayer", "asr_prayer", "dhuhr_prayer", "sunrise_time"]);
});
run("one answer to the moon question reaches every card and person", async (p) => {
  const r = await p.evaluate(async () => {
    moment("2027-02-07", 1120);
    const a = add();
    const b = add();
    const guest = add({}, { hass: { admin: false } });
    const off = add({ ask_moon: false });
    const o = [];
    const all = () => [a, b, guest].map((c) => [!!q(c, ".ask"), txt(c, ".told"), txt(c, ".hj")]);
    const wait = () => new Promise((f) => setTimeout(f, 30));
    await wait();
    o.push(all());
    q(a, "[data-v=no]").click();
    await wait();
    o.push(all(), txt(off, ".told"), JSON.parse(JSON.stringify(stored.dayhouse_cards_moon)));
    moment("2027-02-08", 792);
    a.hass = makeHass();
    guest.hass = makeHass({ admin: false });
    o.push([txt(a, ".hj"), txt(guest, ".hj")]);
    moment("2027-02-09", 792);
    a.hass = makeHass();
    o.push(txt(a, ".hj"));
    moment("2027-02-07", 1120);
    a.hass = makeHass();
    guest.hass = makeHass({ admin: false });
    q(a, ".told button").click();
    await wait();
    o.push(all());
    return o;
  });
  assert.deepEqual(r[0], [
    [true, null, "29 Shaban 1448"],
    [true, null, "29 Shaban 1448"],
    [false, null, "29 Shaban 1448"],
  ]);
  assert.deepEqual(r[1], [
    [false, "Ramadan starts in 2 days Change", "29 Shaban 1448"],
    [false, "Ramadan starts in 2 days Change", "29 Shaban 1448"],
    [false, "Ramadan starts in 2 days", "29 Shaban 1448"],
  ]);
  assert.equal(r[2], null);
  assert.deepEqual(r[3], { "1448-9": "2027-02-09" });
  assert.deepEqual(r[4], ["30 Shaban 1448", "30 Shaban 1448"]);
  assert.equal(r[5], "1 Ramadan 1448");
  assert.deepEqual(r[6], r[0]);
});
run("an answer that cannot be saved is taken back and said", async (p) => {
  const r = await p.evaluate(async () => {
    moment("2027-02-07", 1120);
    const c = add();
    let say = "";
    addEventListener("hass-notification", (e) => {
      say = e.detail.message;
    });
    faults.cannotSave = true;
    q(c, "[data-v=yes]").click();
    await new Promise((f) => setTimeout(f, 50));
    return [say, !!q(c, ".ask")];
  });
  assert.deepEqual(r, ["The answer was not saved: Unauthorized", true]);
});
run("older Home Assistant: the answer is kept for the user", async (p) => {
  const r = await p.evaluate(async () => {
    faults.isOldVersion = true;
    moment("2027-02-07", 1120);
    const c = add();
    const wait = () => new Promise((f) => setTimeout(f, 40));
    await wait();
    q(c, "[data-v=yes]").click();
    await wait();
    return txt(c, ".told");
  });
  assert.equal(r, "Ramadan starts tomorrow Change");
});
run("the iqamah panel changes the times for every card", async (p) => {
  const r = await p.evaluate(async (E) => {
    const a = add(E);
    const b = add(E);
    const guest = add(E, { hass: { admin: false } });
    const o = {};
    const wait = () => new Promise((f) => setTimeout(f, 150));
    const D = () => q(a, "dialog");
    const tap = (s) => {
      const e = D().querySelector(s);
      e.focus();
      e.click();
    };
    const box = (c) => [...c.shadowRoot.querySelectorAll(".bx .iq")].map((e) => e.innerText.trim());
    await wait();
    o.guest = guest.shadowRoot.querySelectorAll("button.iq").length;
    o.was = box(b);
    q(a, "button.iq").click();
    o.open = D().open;
    const st = (k, v) => `[data-do=step][data-k=${k}][data-v="${v}"]`;
    const kind = (k, v) => `[data-do=kind][data-k=${k}][data-v=${v}]`;
    tap(st("dhuhr", 1));
    tap(st("maghrib", -1));
    tap(kind("asr", "fixed"));
    tap(kind("dhuhr", "after"));
    await wait();
    o.one = box(b);
    o.focus = a.shadowRoot.activeElement.dataset.v;
    const i = D().querySelector("input[data-k=jummah]");
    i.focus();
    i.value = "09:00";
    i.dispatchEvent(new Event("input", { bubbles: true }));
    await wait();
    o.hint = i.closest(".rw").querySelector("p").innerText;
    o.shown = i.previousElementSibling.innerText;
    o.same = i.isConnected;
    i.value = "13:45";
    i.dispatchEvent(new Event("input", { bubbles: true }));
    await wait();
    tap("[data-do=tab][data-v=ramadan]");
    o.ram = D().querySelectorAll(".rw").length;
    tap(st("r_fajr", 1));
    tap("[data-do=tab][data-v=eid]");
    tap(st("fitr", 1));
    await wait();
    o.eid = D().querySelector("input").value;
    o.text = D().innerText.replace(/\s+/g, " ");
    tap("[data-do=close]");
    await wait();
    o.closed = !D();
    o.saved = Object.fromEntries(Object.entries(stored.dayhouse_cards_iqamah).map(([k, x]) => [k, x.v]));
    o.guestSees = box(guest);
    return o;
  }, E);
  assert.equal(r.guest, 0);
  assert.equal(r.open, true);
  assert.deepEqual(r.was, ["5:52", "1:30", "3:45", "5:14", "6:46"]);
  assert.deepEqual(r.one, ["5:52", "1:35", "3:45", "5:13", "6:46"]);
  assert.equal(r.focus, "after");
  assert.match(r.hint, /^9:00 AM is before Friday starts/);
  assert.equal(r.shown, "9:00 AM");
  assert.equal(r.same, true, "the time field is not replaced while it is used");
  assert.equal(r.ram, 2);
  assert.match(r.text, /Eid ul-Fitr Eid prayer, Wed,? 10 Mar/);
  assert.ok(r.closed);
  assert.deepEqual(r.guestSees, r.one);
  assert.deepEqual(r.saved, {
    dhuhr: "+80",
    maghrib: "+9",
    asr: "15:45",
    jummah: "13:45",
    r_fajr: "+21",
    fitr: r.eid,
  });
});
run("the panel follows the 12 or 24 hour clock", async (p) => {
  const r = await p.evaluate((E) => {
    const c = add({ ...E, clock: "24" });
    q(c, "button.iq").click();
    return [...c.shadowRoot.querySelectorAll("dialog .tm span, dialog small")].map((e) => e.innerText);
  }, E);
  assert.ok(r.includes("13:30") && r.includes("starts 15:30") && !/[AP]M/.test(r.join()), r.join());
});
run("the panel fits a phone and says when nothing is saved", async (p) => {
  await p.setViewportSize({ width: 320, height: 560 });
  const r = await p.evaluate(async (E) => {
    const a = add(E, { width: 300 });
    const o = [];
    q(a, "button.iq").click();
    const d = q(a, "dialog");
    for (const t of ["normal", "ramadan", "eid"]) {
      d.querySelector(`[data-do=tab][data-v=${t}]`).click();
      const R = d.getBoundingClientRect();
      if (R.left < 0 || R.right > innerWidth || R.bottom > innerHeight || d.scrollWidth > d.clientWidth) {
        o.push(`${t} outside`);
      }
      d.querySelectorAll("b,small,button,input,p").forEach((e) => {
        if (e.scrollWidth > e.clientWidth + 1 && e.tagName !== "INPUT") {
          o.push(`${t} cut ${e.innerText}`);
        }
      });
      d.querySelectorAll("button,input").forEach((e) => {
        if (e.getBoundingClientRect().height < 35) {
          o.push(`${t} small ${e.innerText}`);
        }
      });
    }
    faults.cannotSave = true;
    d.querySelector("[data-do=tab][data-v=normal]").click();
    d.querySelector("[data-do=step]").click();
    await new Promise((f) => setTimeout(f, 40));
    o.push(d.querySelector("[role=alert]").innerText);
    return o;
  }, E);
  assert.deepEqual(r, ["Not saved: Unauthorized"]);
});
run("missing sensors, wrong settings and nothing at all", async (p) => {
  const r = await p.evaluate(() => {
    const o = [];
    const none = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];
    o.push(
      txt(add({}, { hass: { missing: ["asr", "isha"] } }), ".none span"),
      txt(add({}, { hass: { missing: none } }), ".none b"),
      txt(add({ source: "sensors" }), ".none span"),
    );
    const h = makeHass();
    h.states["sensor.islamic_prayer_times_asr_prayer"].state = "unavailable";
    const c = add();
    c.hass = h;
    o.push(txt(c, ".none span"));
    c.hass = makeHass();
    o.push(!!q(c, ".nm"));
    o.push(
      !!q(
        add({
          size: 4,
          clock: {},
          no_prayer: "x",
          iqamah: true,
          iqamah_times: { fajr: "<b>" },
          title: "<img src=x onerror=alert(1)>",
        }),
        "h3 img",
      ),
    );
    try {
      add(null).setConfig(null);
    } catch (e) {
      o.push(e.message);
    }
    const e = document.createElement("dayhouse-prayer-card");
    e.hass = h;
    document.body.append(e);
    return o;
  });
  assert.deepEqual(r, [
    "Waiting for: Asr, Isha.",
    "No prayer times yet",
    "Choose the six sensors in this card's settings.",
    "Waiting for: Asr.",
    true,
    false,
    "The card needs a configuration.",
  ]);
});
run("the internet is used only for Pakistan's announcements", async (p) => {
  await p.evaluate(() => {
    add();
    add({ month_start: "saudi" });
  });
  assert.equal(p.asked, undefined);
  await p.evaluate(() => {
    add({ month_start: "pakistan" });
  });
  await p.waitForTimeout(80);
  assert.deepEqual([...new Set(p.asked.map((u) => new URL(u).hostname))].sort(), [
    "legerise.github.io",
    "pakistan-hijri.github.io",
    "raw.githubusercontent.com",
  ]);
  p.errors.length = 0;
});
run("the minute passes by itself, and a removed card stops", async (p) => {
  const r = await p.evaluate(async () => {
    const n = Date.now();
    setNow(new Date(n - (n % 60000) + 59900));
    const c = add();
    const a = txt(c, ".un");
    const d = add();
    d.parentElement.remove();
    await new Promise((f) => setTimeout(f, 400));
    return [a, txt(c, ".un"), d.has("moon")];
  });
  assert.notEqual(r[0], r[1]);
  assert.equal(r[2], false);
});
run("every setting on the settings screen changes the card", async (p) => {
  const r = await p.evaluate(async () => {
    const out = [];
    const base = {
      type: "custom:dayhouse-prayer-card",
      iqamah: true,
      eid_prayer: { fitr: "07:30", adha: "07:15" },
      ramadan_iqamah: { fajr: "+25" },
    };
    const ed = document.createElement("dayhouse-prayer-card-editor");
    let conf;
    document.body.append(ed);
    ed.addEventListener("config-changed", (e) => {
      conf = e.detail.config;
      ed.setConfig(conf);
    });
    const MOM = [
      ["2026-12-23", 340],
      ["2026-12-23", 425],
      ["2026-12-23", 730],
      ["2026-12-23", 792],
      ["2026-12-23", 1010],
      ["2026-12-23", 1200],
      ["2026-12-25", 792],
      ["2027-02-07", 1120],
      ["2026-12-23", 950],
      ["2027-02-18", 340],
      ["2027-02-18", 1060],
      ["2027-03-10", 430],
      ["2027-05-17", 420],
    ];
    const c = add(base);
    const look = () => {
      stored.dayhouse_cards_moon = {};
      c.setConfig(conf);
      const s = MOM.map(([d, m]) => {
        moment(d, m);
        c.hass = makeHass();
        return q(c, "ha-card").className + q(c, "ha-card").innerHTML;
      }).join("\n");
      moment("2026-12-23", 792);
      return s;
    };
    const start = async (src) => {
      conf = { ...base, ...(src || {}) };
      ed.hass = makeHass();
      ed.setConfig(conf);
    };
    await start();
    let n = 0;
    const secs = [...ed.shadowRoot.querySelectorAll("section")].map((s) => s.dataset.id);
    for (const id of secs) {
      await start();
      const s = ed.shadowRoot.querySelector(`[data-id=${id}]`);
      if (!s.hasAttribute("open")) {
        s.firstElementChild.click();
      }
      const names = [...s.querySelectorAll("[data-n]")].map((e) => e.dataset.n);
      for (const k of names) {
        await start();
        const was = look();
        const e = s.querySelector(`[data-n=${k}]`);
        n++;
        if (e.type === "checkbox") {
          e.click();
        } else {
          const another = () =>
            [...e.options]
              .map((x) => x.value)
              .filter((x) => x !== e.value)
              .pop();
          const values = { number: "33", time: "14:05", text: "Prayers" };
          const v = values[e.type] || another();
          e.value = v;
          e.dispatchEvent(new Event(e.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
        }
        if (JSON.stringify(conf) === JSON.stringify(base)) {
          out.push(`${k}: settings stay the same`);
        } else if (look() === was) {
          out.push(`${k}: card stays the same`);
        }
      }
    }
    // iqamah off hides its fields; own sensors show six pickers
    await start();
    const iq = ed.shadowRoot.querySelector("[data-id=iqamah]");
    if (!iq.hasAttribute("open")) {
      iq.firstElementChild.click();
    }
    iq.querySelector("[data-n=iqamah]").click();
    out.push(
      iq.querySelectorAll("[data-n]").length,
      iq.querySelector("small").textContent,
      conf.iqamah === undefined,
    );
    const t = ed.shadowRoot.querySelector("[data-id=times]");
    t.firstElementChild.click();
    const src = t.querySelector("[data-n=source]");
    src.value = "sensors";
    src.dispatchEvent(new Event("change", { bubbles: true }));
    out.push(t.querySelectorAll("[data-n^=s_]").length, ed.shadowRoot.querySelector(".found").textContent);
    const f = t.querySelector("[data-n=s_fajr]");
    f.value = "sensor.islamic_prayer_times_fajr_prayer";
    f.dispatchEvent(new Event("change", { bubbles: true }));
    out.push(JSON.stringify(conf.entities));
    return { out, n };
  });
  assert.ok(r.n >= 30, `${r.n} settings`);
  assert.deepEqual(r.out, [
    1,
    "Off",
    true,
    6,
    "Choose the sensors: 0 of 6 are set.",
    '{"fajr":"sensor.islamic_prayer_times_fajr_prayer"}',
  ]);
});
run("the text is measured again when a font arrives", async (p) => {
  const r = await p.evaluate(() => {
    const c = add({}, { width: 300 });
    const names = () => [...c.shadowRoot.querySelectorAll(".bx span")].map((e) => e.textContent).join(" ");
    const a = names();
    const s = document.createElement("style");
    s.textContent = ".bx{font-size:17px!important}";
    c.shadowRoot.append(s);
    document.fonts.dispatchEvent(new Event("loadingdone"));
    const b = names();
    c.parentElement.remove();
    return [a, b];
  });
  assert.deepEqual(r, ["Fajr Dhuhr Asr Maghrib Isha", "F D A M I"]);
});
run("the panel opens again right after it was closed", async (p) => {
  assert.equal(
    await p.evaluate((E) => {
      const c = add(E);
      q(c, "button.iq").click();
      q(c, "[data-do=close]").click();
      q(c, "button.iq").click();
      return !!q(c, "dialog[open]");
    }, E),
    true,
  );
});
run("the card is in the list of cards", async (p) => {
  const r = await p.evaluate(async () => {
    const K = customElements.get("dayhouse-prayer-card");
    return [
      window.customCards.map((c) => c.type),
      K.getConfigElement().localName,
      K.getStubConfig(makeHass()),
      K.getStubConfig({ states: {} }),
      new K().getGridOptions().rows,
    ];
  });
  assert.deepEqual(r, [
    ["dayhouse-prayer-card", "dayhouse-calendar-card", "dayhouse-house-card", "dayhouse-graph-card"],
    "dayhouse-prayer-card-editor",
    {},
    { source: "sensors" },
    "auto",
  ]);
});

for (const name of ["prayer", "calendar", "house", "graph"]) {
  run(
    `${name}: added from the list of cards it is ready to use, and has its settings screen`,
    async (page) => {
      const result = await page.evaluate(async (name) => {
        const tag = `dayhouse-${name}-card`;
        const Card = customElements.get(tag);
        const hass = makeHass();
        const card = document.createElement(tag);
        card.setConfig({ type: `custom:${tag}`, ...(await Card.getStubConfig?.(hass)) });
        document.body.append(card);
        card.hass = hass;
        await wait();
        const editor = Card.getConfigElement();
        editor.setConfig(card.config);
        document.body.append(editor);
        editor.hass = hass;
        const grid = card.getGridOptions();
        return {
          isEmpty: Boolean(q(card, ".none")),
          hasText: q(card, "ha-card").innerText.trim().length > 20,
          sections: editor.shadowRoot.querySelectorAll("section").length > 2,
          hasSize: card.getCardSize() > 0 && grid.min_columns <= grid.columns,
        };
      }, name);
      assert.deepEqual(result, { isEmpty: false, hasText: true, sections: true, hasSize: true });
    },
  );
}

run("a tap beside a window closes it, a tap inside does not", async (page) => {
  await page.evaluate(async () => {
    window.card = cal({});
    await wait();
    q(card, ".tt").click();
  });
  const isOpen = () => page.evaluate(() => Boolean(q(card, "dialog[open]")));
  const box = await page.evaluate(() => {
    const { left, top } = q(card, "dialog").getBoundingClientRect();
    return { left, top };
  });
  await page.mouse.click(box.left + 6, box.top + 6);
  assert.equal(await isOpen(), true);
  await page.mouse.click(box.left - 20, box.top);
  assert.equal(await isOpen(), false);
});
