// The energy house in a browser: one size, readable, taps, moving light, settings.
import assert from "node:assert/strict";
import test, { after } from "node:test";
import { close, open } from "./page.mjs";

after(close);
const HOUSE = {
  solar_power: ["sensor.solar_power_1", "sensor.solar_power_2"],
  battery_level: "sensor.battery_level",
  battery_power: "sensor.battery_power",
  battery_voltage: "sensor.battery_voltage",
  grid_power: "sensor.grid_power",
  grid_voltage: "sensor.grid_voltage",
  grid_connected: "binary_sensor.grid_connected",
  home_power: "sensor.home_power",
  appliances: [
    "sensor.water_pump_power",
    "sensor.air_conditioner_power",
    "sensor.washing_machine_power",
    "sensor.fridge_power",
  ],
  peak: true,
  totals: ["sensor.solar_today", "sensor.solar_month", "sensor.solar_total"],
};
const CAR = {
  car_power: "sensor.car_power",
  car_level: "sensor.car_battery",
  car_home: "binary_sensor.car_plugged_in",
};
const MOTORBIKE = {
  motorbike_power: "sensor.motorbike_power",
  motorbike_level: "sensor.motorbike_battery",
  motorbike_home: "device_tracker.motorbike",
};
const VARIANTS = {
  usual: HOUSE,
  "no battery": { ...HOUSE, battery: false },
  "only the grid": { ...HOUSE, solar: false, battery: false, appliances: [], totals: [] },
  plain: {
    line_style: "dots",
    ...HOUSE,
    peak: false,
    grid_voltage: "",
    battery_voltage: "",
    arrows: true,
    show_totals: false,
  },
  "a car": { ...HOUSE, ...CAR },
  "a car and a motorbike on the driveway": { ...HOUSE, ...CAR, ...MOTORBIKE, vehicle_place: "driveway" },
  "a car and a motorbike in front": { ...HOUSE, ...CAR, ...MOTORBIKE, vehicle_place: "front" },
  "a motorbike without the grid": { ...HOUSE, ...MOTORBIKE, grid: false },
  "from the front": { ...HOUSE, view: "front", grid_line: "wire", arrows: true },
  "from the front, a car and a motorbike on the driveway": {
    ...HOUSE,
    ...CAR,
    ...MOTORBIKE,
    view: "front",
    vehicle_place: "driveway",
  },
  "from the front, a car and a motorbike before the house": {
    ...HOUSE,
    ...CAR,
    ...MOTORBIKE,
    view: "front",
    vehicle_place: "front",
  },
};
for (const view of ["side", "front"]) {
  for (const labels of ["beside", "both"]) {
    VARIANTS[`labels ${labels}, ${view} view`] = { ...HOUSE, view, labels, grid_line: "wire" };
    VARIANTS[`labels ${labels}, ${view} view with vehicles`] = {
      ...HOUSE,
      ...CAR,
      ...MOTORBIKE,
      view,
      labels,
    };
  }
}
for (const battery_look of ["line", "lamps", "bar"]) {
  VARIANTS[`the battery as ${battery_look}, small, with labels`] = {
    ...HOUSE,
    battery_look,
    battery_size: "small",
    inverter: "medium",
    labels: "both",
  };
}
const GRID_POLES = ["none", "simple", "wires", "transformer", "tower", "cabinet"];
for (const grid_pole of GRID_POLES.filter((pole) => pole !== "wires")) {
  VARIANTS[`the grid with "${grid_pole}", path and labels`] = { ...HOUSE, grid_pole, labels: "both" };
  VARIANTS[`the grid with "${grid_pole}", wire`] = {
    ...HOUSE,
    ...CAR,
    grid_pole,
    grid_line: "wire",
    view: "front",
  };
}
const FOUR_SOURCES = {
  ...HOUSE,
  solar_power: [1, 2, 3, 4].map((number) => `sensor.solar_power_${number}`),
  solar_numbers: true,
};
for (const view of ["side", "front"]) {
  VARIANTS[`numbers on two groups of panels, ${view} view`] = { ...HOUSE, view, solar_numbers: true };
  for (const labels of ["top", "both"]) {
    VARIANTS[`numbers on four groups of panels, labels ${labels}, ${view} view`] = {
      ...FOUR_SOURCES,
      view,
      labels,
    };
  }
}
// PART=0..1 runs half of them, so that they can run side by side
const part = process.env.PART;
let testCount = 0;
const FLAT_VIEWS = ["picture", "line", "inside", "blueprint", "ring"];
for (const view of FLAT_VIEWS) {
  VARIANTS[`flat: ${view}`] = { ...HOUSE, view, solar_numbers: true };
  VARIANTS[`flat: ${view}, with vehicles`] = { ...FOUR_SOURCES, ...CAR, ...MOTORBIKE, view, arrows: true };
}
VARIANTS["flat: line without a battery"] = { ...HOUSE, view: "line", battery: false };
VARIANTS["flat: ring with only the grid"] = { ...HOUSE, view: "ring", solar: false, battery: false };
const run = (name, check) => {
  if (part !== undefined && testCount++ % 2 !== Number(part)) {
    return;
  }
  test(name, async () => {
    const page = await open();
    await check(page);
    assert.deepEqual(page.errors, []);
    await page.close();
  });
};

for (const [name, config] of Object.entries(VARIANTS)) {
  run(`one size, and every text in its place: ${name}`, async (page) => {
    const problems = await page.evaluate(async (config) => {
      const found = [];
      const moments = [
        ["sunny", 792],
        ["evening", 1120],
        ["cut", 960],
        [
          {
            solar_1: 12770,
            solar_2: 11000,
            home: 14210,
            battery: -8800,
            grid: -12345,
            level: 100,
            ac: 3300,
            car: 22000,
            motorbike: 3000,
          },
          1015,
        ],
      ];
      for (const width of [183, 228, 300, 380, 500, 700]) {
        const card = house(config, { width });
        const heights = new Set();
        for (const [energy, minute] of moments) {
          moment("2026-12-23", minute);
          card.hass = makeHass({ moment: energy });
          await wait(5);
          const box = q(card, "ha-card").getBoundingClientRect();
          const place = `${width}px ${typeof energy === "string" ? energy : "large"}`;
          heights.add(box.height.toFixed(1));
          if (/undefined|NaN|\[object|Infinity/.test(q(card, "ha-card").innerHTML)) {
            found.push(`${place}: a wrong value`);
          }
          const texts = [...card.shadowRoot.querySelectorAll('[data-layer="labels"] text')];
          const scene = q(card, ".scene").getBoundingClientRect();
          if (texts.some((text) => text.getBoundingClientRect().bottom > scene.bottom + 1)) {
            found.push(`${place}: a text under the picture`);
          }
          const boxes = texts.map((text) => ({ text: text.textContent, box: inkOf(text) }));
          boxes.forEach(({ text, box: a }, index) => {
            if (a.right > box.right + 1 || a.left < box.left) {
              found.push(`${place}: "${text}" outside`);
            }
            for (const { text: other, box: b } of boxes.slice(index + 1)) {
              const isBeside = Math.min(a.right, b.right) - Math.max(a.left, b.left) <= 1.5;
              const isAbove = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) <= 0;
              if (!isBeside && !isAbove) {
                found.push(`${place}: "${text}" lies on "${other}"`);
              }
            }
          });
          for (const tile of card.shadowRoot.querySelectorAll(".tile")) {
            const b = tile.getBoundingClientRect();
            for (const { text, box: a } of boxes) {
              if (
                b.width &&
                a.right > b.left &&
                a.left < b.right &&
                a.bottom > b.top + 1 &&
                a.top < b.bottom
              ) {
                found.push(`${place}: "${text}" under a tile`);
              }
            }
          }
          for (const part of card.shadowRoot.querySelectorAll(".tile,.totals button,.notice")) {
            const { left, right, bottom } = part.getBoundingClientRect();
            if (part.offsetWidth && (right > box.right || left < box.left || bottom > box.bottom)) {
              found.push(`${place}: ${part.className || part.innerText} outside`);
            }
          }
        }
        if (heights.size > 1) {
          found.push(`${width}px has heights ${[...heights]}`);
        }
        card.parentElement.remove();
      }
      return found;
    }, config);
    assert.deepEqual([...new Set(problems)].slice(0, 10), [], `${problems.length} problems`);
  });
}

run("fits a box of any height", async (page) => {
  const problems = await page.evaluate(async (config) => {
    const found = [];
    for (const width of [228, 380, 700]) {
      for (let height = 150; height <= 800; height += 50) {
        const card = house(config, { width, height, hass: { moment: "evening" } });
        await wait(5);
        const frame = q(card, "ha-card");
        if (frame.offsetHeight !== height || frame.scrollHeight > frame.clientHeight + 1) {
          found.push(`${width}x${height} is ${frame.offsetHeight}, content ${frame.scrollHeight}`);
        }
        card.parentElement.remove();
      }
    }
    return found;
  }, HOUSE);
  assert.deepEqual(problems, []);
});

run("the moving light goes on when numbers change, and is faster with more power", async (page) => {
  const result = await page.evaluate(async (config) => {
    const card = house(config);
    await wait();
    const line = () => q(card, '.flow[data-flow="home"]');
    const rate = () => rateOf(line());
    const before = line();
    const slow = await rate();
    const values = { solar_1: 2500, solar_2: 1500, home: 3800, battery: -100, grid: -100, level: 77 };
    card.hass = makeHass({ moment: { ...values, pump: 0 } });
    await wait(250);
    const isSameLine = line().getAttribute("d") === before.getAttribute("d");
    const fast = await rate();
    card.setConfig({ ...config, flow_speed: false });
    await wait();
    const steady = await Promise.all(
      ["home", "grid"].map((id) => rateOf(q(card, `.flow[data-flow="${id}"]`))),
    );
    // a change of the level alone redraws the battery, one of the numbers alone nothing of the flow
    card.setConfig(config);
    card.hass = makeHass({ moment: { ...values, level: 77 } });
    await wait();
    const kept = line();
    card.hass = makeHass({ moment: { ...values, home: 3700 } });
    await wait();
    return { isSameLine, isFaster: fast > slow, steady, isKept: kept === line() };
  }, HOUSE);
  assert.deepEqual(result, { isSameLine: true, isFaster: true, steady: [1, 1], isKept: true });
});

run("without the power, all lines move at the chosen speed", async (page) => {
  const result = await page.evaluate(async (config) => {
    const rates = async (options) => {
      const card = house({ ...config, flow_speed: false, ...options });
      await wait();
      const lines = [...card.shadowRoot.querySelectorAll(".flow, .breath")];
      const found = await Promise.all(lines.map(rateOf));
      card.parentElement.remove();
      return [...new Set(found.map((rate) => rate.toFixed(2)))];
    };
    const out = {};
    for (const line_speed of ["very_slow", "slow", "normal", "fast", "very_fast", "wrong"]) {
      out[line_speed] = await rates({ line_speed });
    }
    out.calm = await rates({ line_speed: "fast", line_style: "calm" });
    out.byPower = (await rates({ line_speed: "fast", flow_speed: true })).length > 1;
    const editor = document.createElement("dayhouse-house-card-editor");
    document.body.append(editor);
    editor.hass = makeHass();
    const hasField = (flow_speed) => {
      editor.setConfig({ ...config, flow_speed });
      const look = editor.shadowRoot.querySelector("[data-id=look]");
      if (!look.hasAttribute("open")) {
        look.firstElementChild.click();
      }
      return Boolean(look.querySelector('[data-n="line_speed"]'));
    };
    out.fields = [hasField(true), hasField(false)];
    return out;
  }, HOUSE);
  assert.deepEqual(result, {
    very_slow: ["0.40"],
    slow: ["0.65"],
    normal: ["1.00"],
    fast: ["1.60"],
    very_fast: ["2.50"],
    wrong: ["1.00"],
    calm: ["1.60"],
    byPower: true,
    fields: [false, true],
  });
});

run("the lit lines with dots move with the power too, and pulse at peak hours", async (page) => {
  const result = await page.evaluate(async (config) => {
    moment("2026-12-23", 1120);
    const card = house({ ...config, line_style: "dots" }, { hass: { moment: "evening" } });
    await wait(250);
    const lines = [...card.shadowRoot.querySelectorAll(".flow.dots")];
    const rate = (id) => rateOf(q(card, `[data-flow="${id}"]`));
    return {
      moving: lines.map((line) => line.dataset.flow),
      isHomeFaster: (await rate("home")) > (await rate("grid")),
      pulsing: card.shadowRoot.querySelectorAll(".pulse").length,
    };
  }, HOUSE);
  assert.deepEqual(result, { moving: ["battery", "home", "grid"], isHomeFaster: true, pulsing: 1 });
});

run("every kind of moving line shows where power goes", async (page) => {
  const result = await page.evaluate(async (config) => {
    const out = {};
    for (const style of ["narrow", "comets", "lightning", "shooting", "beads"]) {
      const card = house({ ...config, line_style: style });
      await wait();
      const lines = [...card.shadowRoot.querySelectorAll(".flow")];
      const animations = lines.map((line) => line.getAnimations()[0]);
      await Promise.all(animations.map((item) => item?.ready));
      const home = () => q(card, '.flow[data-flow="home"]');
      const ids = [...new Set(lines.map((line) => line.dataset.flow))].sort();
      const before = await rateOf(home());
      const isRunning = animations.every((item) => item?.playState === "running");
      card.hass = makeHass({ moment: { solar_1: 2500, solar_2: 1500, home: 5800, battery: 900, grid: 900 } });
      await wait(250);
      out[style] = [ids.join(), isRunning, (await rateOf(home())) > before];
      card.remove();
    }
    return out;
  }, HOUSE);
  const right = ["battery,grid,home,solar", true, true];
  assert.deepEqual(result, { narrow: right, comets: right, lightning: right, shooting: right, beads: right });
});

run("lightning has corners, and is the same after a change", async (page) => {
  const result = await page.evaluate(async (config) => {
    const paths = async (style) => {
      const card = house({ ...config, line_style: style });
      await wait();
      const path = () => q(card, '.flow[data-flow="solar"]').getAttribute("d");
      const before = path();
      card.hass = makeHass({ moment: { solar_1: 2400, level: 75 } });
      await wait(250);
      return { corners: before.split("L").length, isSame: before === path() };
    };
    return { lightning: await paths("lightning"), shooting: await paths("shooting") };
  }, HOUSE);
  assert.ok(result.lightning.corners > result.shooting.corners + 10);
  assert.deepEqual([result.lightning.isSame, result.shooting.isSame], [true, true]);
});

run("the calm line is thicker with more power, unless that is switched off", async (page) => {
  const result = await page.evaluate(
    async (config) => {
      const widths = async (options) => {
        const card = house({ ...config, line_style: "calm", ...options });
        const out = [];
        for (const home of [500, 5000]) {
          card.hass = makeHass({ moment: { home } });
          await wait(250);
          out.push(
            Number([...card.shadowRoot.querySelectorAll(".breath")].at(-1).getAttribute("stroke-width")),
          );
        }
        return { isMoving: Boolean(q(card, ".flow")), change: Math.sign(out[1] - out[0]) };
      };
      return [await widths({}), await widths({ flow_speed: false })];
    },
    { ...HOUSE, grid: false },
  );
  assert.deepEqual(result, [
    { isMoving: false, change: 1 },
    { isMoving: false, change: 0 },
  ]);
});

run("the lines stand still for those who want less movement", async (page) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const running = await page.evaluate(async (config) => {
    const out = [];
    for (const style of ["dashes", "narrow", "comets", "lightning", "beads", "calm"]) {
      const card = house({ ...config, line_style: style });
      await wait();
      out.push(card.shadowRoot.querySelectorAll('[data-layer="flow"] path').length > 5);
      out.push(card.shadowRoot.getAnimations?.().length ?? 0);
      card.remove();
    }
    return out;
  }, HOUSE);
  assert.deepEqual(running, Array(6).fill([true, 0]).flat());
});

run("the grid comes under a path or through an overhead wire", async (page) => {
  const result = await page.evaluate(async (config) => {
    const look = async (options, energy) => {
      const card = house({ ...config, grid_pole: "simple", ...options }, { hass: { moment: energy } });
      await wait();
      const root = card.shadowRoot;
      const path = q(card, '.flow[data-flow="grid"]')?.getAttribute("d");
      const cross = q(card, '[data-layer="flow"] circle');
      const pole = q(card, '[data-act="value"][data-v="grid"]').getBoundingClientRect();
      const box = root.querySelector(".scene").getBoundingClientRect();
      const out = {
        hasStreetWires: Boolean(q(card, ".street")),
        isInside: pole.left >= box.left && pole.right <= box.right,
        cross: Boolean(cross),
        path,
      };
      card.remove();
      return out;
    };
    const paved = await look({}, "sunny");
    const wire = await look({ grid_line: "wire" }, "sunny");
    const cut = await look({ grid_line: "wire", arrows: true }, "cut");
    const wrong = await look({ grid_line: "tunnel" }, "sunny");
    return {
      paved: [paved.hasStreetWires, paved.isInside, paved.cross],
      wire: [wire.hasStreetWires, wire.isInside, wire.cross],
      cut: [cut.hasStreetWires, cut.isInside, cut.cross, Boolean(cut.path)],
      isOther: paved.path !== wire.path,
      isUsual: paved.path === wrong.path,
    };
  }, HOUSE);
  assert.deepEqual(result, {
    paved: [false, true, false],
    wire: [true, true, false],
    cut: [true, true, true, false],
    isOther: true,
    isUsual: true,
  });
});

run(
  "labels beside the parts say what the numbers at the top say, and open the same sensors",
  async (page) => {
    const result = await page.evaluate(async (config) => {
      const entities = [];
      addEventListener("hass-more-info", (event) =>
        entities.push(event.detail.entityId.replace("sensor.", "")),
      );
      const look = async (labels, energy) => {
        const card = house({ ...config, labels }, { width: 440, height: 520, hass: { moment: energy } });
        await wait();
        const texts = [...card.shadowRoot.querySelectorAll('[data-layer="labels"] text')];
        return { card, texts: texts.map((text) => text.textContent) };
      };
      const beside = {};
      const idle = { level: 75, solar_1: 900, home: 900 };
      for (const [name, energy] of Object.entries({ sunny: "sunny", evening: "evening", cut: "cut", idle })) {
        beside[name] = (await look("beside", energy)).texts.slice(2);
      }
      const { card } = await look("beside", "evening");
      const areas = [...card.shadowRoot.querySelectorAll(".areas button")].reverse(); // the topmost first
      for (const id of ["level", "battery", "solar", "home", "grid"]) {
        areas.find((area) => area.dataset.v === id).click();
      }
      const both = (await look("both", "sunny")).texts;
      const top = (await look("top", "sunny")).texts;
      return {
        beside,
        entities,
        voltageAreas: areas.filter((area) => area.dataset.v === "batteryVoltage").length,
        hasAll: [...top, ...beside.sunny].every((text) => both.includes(text)),
      };
    }, HOUSE);
    assert.deepEqual(result.beside, {
      sunny: ["76%", "900 W charging", "2.60 kW", "1.15 kW", "550 W selling"],
      evening: ["41%", "1.97 kW in use", "0 W", "2.17 kW", "200 W buying"],
      cut: ["18%", "120 W in use", "500 W", "620 W", "No power"],
      idle: ["75%", "900 W", "900 W", "0 W"],
    });
    assert.deepEqual(result.entities, [
      "battery_level",
      "battery_power",
      "solar_power_1",
      "home_power",
      "grid_power",
    ]);
    assert.deepEqual([result.voltageAreas, result.hasAll], [0, true]);
  },
);

run("no label covers the level of the battery", async (page) => {
  const problems = await page.evaluate(
    async (config) => {
      const out = [];
      for (const view of ["side", "front"]) {
        for (const labels of ["beside", "both"]) {
          for (const [width, height] of [
            [300, 420],
            [374, 382],
            [413, 330],
            [490, 520],
          ]) {
            for (const energy of ["charging", "evening", "cut"]) {
              const options = { view, labels, vehicle_place: "driveway" };
              const card = house({ ...config, ...options }, { width, height, hass: { moment: energy } });
              await wait();
              const level = q(card, ".charge").getBoundingClientRect();
              const isCovered = [
                ...card.shadowRoot.querySelectorAll('[data-layer="labels"] rect[stroke]'),
              ].some((chip) => {
                const { left, right, top, bottom } = chip.getBoundingClientRect();
                return (
                  left < level.right && right > level.left && top < level.bottom - 1 && bottom > level.top
                );
              });
              if (isCovered) {
                out.push([view, labels, width, energy].join());
              }
              card.parentElement.remove();
            }
          }
        }
      }
      return out;
    },
    { ...HOUSE, ...CAR },
  );
  assert.deepEqual(problems, []);
});

run("the front view shows the same, and everything in it is inside the picture", async (page) => {
  const result = await page.evaluate(
    async (config) => {
      const look = async (options, energy) => {
        const card = house({ ...config, ...options }, { width: 440, height: 500, hass: { moment: energy } });
        await wait();
        const scene = q(card, ".scene").getBoundingClientRect();
        const areas = [...card.shadowRoot.querySelectorAll(".areas button")];
        const outside = areas
          .filter((area) => {
            const { left, right, top, bottom } = area.getBoundingClientRect();
            return (
              left < scene.left - 1 || right > scene.right + 1 || top < scene.top || bottom > scene.bottom + 1
            );
          })
          .map((area) => area.dataset.v);
        const flows = [...card.shadowRoot.querySelectorAll(".flow")].map((line) => line.dataset.flow);
        const out = {
          outside,
          flows: [...new Set(flows)].sort(),
          says: [...new Set(areas.map((area) => `${area.dataset.v}: ${area.ariaLabel}`))].sort(),
          first: q(card, '[data-layer="labels"] text:nth-of-type(3)').textContent,
        };
        card.parentElement.remove();
        return out;
      };
      const out = [];
      for (const grid_line of ["path", "wire"]) {
        for (const energy of ["charging", "evening", "cut"]) {
          const side = await look({ grid_line }, energy);
          const front = await look({ grid_line, view: "front" }, energy);
          out.push({
            outside: front.outside,
            isSame: JSON.stringify([side.flows, side.says]) === JSON.stringify([front.flows, front.says]),
            order: [side.first, front.first],
          });
        }
      }
      return out;
    },
    { ...HOUSE, ...CAR, ...MOTORBIKE },
  );
  assert.deepEqual(
    result.flatMap(({ outside }) => outside),
    [],
  );
  assert.ok(result.every(({ isSame }) => isSame));
  assert.deepEqual(result[0].order, ["76%", "6.20kW"], "solar comes first in the front view");
});

run("a vehicle that charges, is full, or is away", async (page) => {
  const result = await page.evaluate(
    async (config) => {
      const look = async (options, energy) => {
        const card = house(
          { ...config, ...options },
          { hass: { moment: { level: 76, home: 5000, ...energy } } },
        );
        await wait();
        const all = (selector) => [...card.shadowRoot.querySelectorAll(selector)];
        const moving = new Set(all(".flow").map((line) => line.dataset.flow));
        const labels = all('[data-layer="labels"] text')
          .slice(-2)
          .map((text) => text.textContent);
        const home = q(card, '.areas [data-v="home"]').getAttribute("aria-label");
        const out = [
          labels,
          all(".away").length,
          ["charger", "car", "motorbike"].filter((id) => moving.has(id)),
          home,
        ];
        card.parentElement.remove();
        return out;
      };
      const out = {};
      for (const place of ["driveway", "front"]) {
        const options = { vehicle_place: place };
        out[place] = [
          await look(options, { car: 3600, motorbike: 800 }),
          await look(options, { car: 3600, carLevel: 40, motorbikeLevel: 100 }),
          await look(
            { ...options, home_without_charging: true },
            { isCarAway: true, isMotorbikeAway: true, motorbike: 0 },
          ),
          await look({ ...options, home_without_charging: true }, { car: 3600 }),
        ];
      }
      return out;
    },
    { ...HOUSE, ...CAR, ...MOTORBIKE },
  );
  const right = [
    [["62% · 3.6 kW", "84% · 800 W"], 0, ["charger", "car", "motorbike"], "Home 5.00 kW mostly grid"],
    [["40% · 3.6 kW", "Full"], 0, ["charger", "car"], "Home 5.00 kW mostly grid"],
    [["Away · 62%", "Away · 84%"], 2, [], "Home 5.00 kW mostly grid"],
    [["62% · 3.6 kW", "84%"], 0, ["charger", "car"], "Home 1.40 kW mostly grid"],
  ];
  const plain = (looks) => looks.map(([labels, away, moving]) => [labels, away, moving]);
  assert.deepEqual(plain(result.driveway), plain(right));
  assert.deepEqual(plain(result.front), plain(right));
  for (const looks of Object.values(result)) {
    assert.deepEqual(
      looks.map((entry) => entry[3].slice(0, 12)),
      right.map((entry) => entry[3].slice(0, 12)),
    );
  }
});

run("the vehicles stay in one place when numbers and tiles change", async (page) => {
  const moved = await page.evaluate(
    async (config) => {
      const out = [];
      for (const [width, height] of [
        [374, 470],
        [413, 330],
        [440, 300],
        [700, 420],
      ]) {
        const places = new Set();
        const card = house(config, { width, height });
        for (const energy of ["sunny", "evening", "cut", { level: 90, car: 7000 }]) {
          card.hass = makeHass({ moment: energy });
          await wait();
          places.add(q(card, '[data-layer="house"]').innerHTML.includes("clip-path"));
        }
        if (places.size > 1) {
          out.push(`${width}x${height}`);
        }
        card.parentElement.remove();
      }
      return out;
    },
    { ...HOUSE, ...CAR },
  );
  assert.deepEqual(moved, []);
});

run("in a low card the tiles do not cover any label", async (page) => {
  const problems = await page.evaluate(
    async (config) => {
      const out = [];
      const places = ["auto", "driveway", "front"];
      const looks = ["side", "front"].flatMap((view) =>
        places.flatMap((vehicle_place) =>
          ["top", "beside", "both"].map((labels) => ({ view, vehicle_place, labels })),
        ),
      );
      for (const look of looks) {
        for (const width of [374, 413, 440, 600]) {
          for (const height of [300, 330, 350]) {
            const card = house({ ...config, ...look }, { width, height, hass: { moment: "charging" } });
            await wait();
            const labels = [...card.shadowRoot.querySelectorAll('[data-layer="labels"] text')];
            const tiles = [...card.shadowRoot.querySelectorAll(".tile")].map((tile) =>
              tile.getBoundingClientRect(),
            );
            for (const label of labels) {
              const { left, right, top, bottom } = label.getBoundingClientRect();
              const isCovered = tiles.some(
                (tile) =>
                  tile.width &&
                  right > tile.left &&
                  left < tile.right &&
                  bottom > tile.top + 1 &&
                  top < tile.bottom,
              );
              if (isCovered) {
                out.push(`${Object.values(look)} ${width}x${height} ${label.textContent}`);
              }
            }
            card.parentElement.remove();
          }
        }
      }
      return out;
    },
    { ...HOUSE, ...CAR, ...MOTORBIKE },
  );
  assert.deepEqual(problems, []);
});

run("in a low card the warning of the battery keeps its whole text", async (page) => {
  const problems = await page.evaluate(async (config) => {
    const out = [];
    for (const width of [300, 340, 374, 413, 440, 600]) {
      for (const height of [270, 300, 330]) {
        const card = house(config, { width, height, hass: { moment: "evening" } });
        await wait();
        const tile = q(card, ".appliances .alert");
        if (tile.scrollWidth > tile.clientWidth) {
          out.push(`${width}x${height}: ${tile.scrollWidth} in ${tile.clientWidth}`);
        }
        card.parentElement.remove();
      }
    }
    return out;
  }, HOUSE);
  assert.deepEqual(problems, []);
});

run("in a low card the tiles do not cover the totals", async (page) => {
  const problems = await page.evaluate(async (config) => {
    const out = [];
    const totals = ["sensor.solar_today", "sensor.solar_month", "sensor.solar_total"];
    for (const list of [totals, totals.slice(0, 1), []]) {
      for (const width of [300, 374, 413, 440]) {
        for (const height of [240, 290, 330, 350]) {
          const card = house({ ...config, totals: list }, { width, height });
          await wait();
          const line = q(card, ".totals").getBoundingClientRect();
          for (const tile of card.shadowRoot.querySelectorAll(".appliances .tile")) {
            const { bottom, height: shown } = tile.getBoundingClientRect();
            if (line.height && shown && bottom > line.top + 1) {
              out.push(`${width}x${height}, ${list.length} totals: ${Math.round(bottom - line.top)} px`);
            }
          }
          card.remove();
        }
      }
    }
    return [...new Set(out)];
  }, HOUSE);
  assert.deepEqual(problems, []);
});

run("every value opens its sensor", async (page) => {
  const opened = await page.evaluate(
    async (config) => {
      const card = house(config, { width: 440, height: 560, hass: { moment: "evening" } });
      await wait();
      const entities = [];
      addEventListener("hass-more-info", (event) =>
        entities.push(event.detail.entityId.replace("sensor.", "")),
      );
      const ids = ["solar", "home", "grid", "level", "battery", "batteryVoltage", "car", "motorbike"];
      ids.forEach((id) => q(card, `.areas [data-v="${id}"]`).click());
      q(card, ".notice button").click();
      q(card, ".appliances [data-more]").click();
      q(card, ".totals button:last-child").click();
      q(card, '[data-act="appliances"]').click();
      const text = txt(card, "dialog");
      q(card, "dialog .row:last-child").click();
      return { entities, text, isClosed: !q(card, "dialog[open]") };
    },
    { ...HOUSE, ...CAR, ...MOTORBIKE },
  );
  assert.deepEqual(opened.entities, [
    "solar_power_1",
    "home_power",
    "grid_power",
    "battery_level",
    "battery_power",
    "battery_voltage",
    "car_battery",
    "motorbike_battery",
    "battery_level",
    "air_conditioner_power",
    "solar_total",
    "fridge_power",
  ]);
  assert.match(
    opened.text,
    /^Running now, 1\.67 kW Done Air conditioner 1\.10 kW Washing machine 450 W Fridge 120 W$/,
  );
  assert.ok(opened.isClosed);
});

run("each group of panels has its number and opens its own sensor", async (page) => {
  const result = await page.evaluate(async (config) => {
    const opened = [];
    addEventListener("hass-more-info", (event) => opened.push(event.detail.entityId.slice(-1)));
    const out = {};
    for (const view of ["side", "front"]) {
      for (const width of [300, 374, 620]) {
        const card = house({ ...config, view }, { width });
        await wait();
        card.scrollIntoView();
        opened.length = 0;
        const numbers = [...card.shadowRoot.querySelectorAll(".on-panel")];
        for (const number of numbers) {
          const { left, top, width: w, height: h } = number.getBoundingClientRect();
          card.shadowRoot.elementFromPoint(left + w / 2, top + h / 2).click();
        }
        out[`${view} ${width}`] = [numbers.length, opened.join("")];
        card.parentElement.remove();
      }
    }
    return out;
  }, FOUR_SOURCES);
  for (const [name, found] of Object.entries(result)) {
    assert.deepEqual(found, [4, "1234"], name);
  }
});

run("the numbers on the panels: how many, and when", async (page) => {
  const result = await page.evaluate(async (config) => {
    const numbers = async (options, energy = "sunny") => {
      const card = house({ ...config, ...options }, { width: 400, hass: { moment: energy } });
      await wait();
      const texts = [...card.shadowRoot.querySelectorAll(".on-panel")].map((text) => text.textContent);
      card.parentElement.remove();
      return texts;
    };
    const one = config.solar_power.slice(0, 1);
    return {
      four: await numbers({}),
      shade: await numbers({}, { solar_1: 1500, solar_2: 0, solar_3: 400, solar_4: -5 }),
      evening: await numbers({}, "evening"),
      one: await numbers({ solar_power: one }),
      whole: await numbers({ solar_split: false }),
      off: await numbers({ solar_numbers: false }),
    };
  }, FOUR_SOURCES);
  assert.deepEqual(result, {
    four: ["1.5kW", "1.1kW", "980W", "1.3kW"],
    shade: ["1.5kW", "0", "400W", "0"],
    evening: [],
    one: [],
    whole: [],
    off: [],
  });
});

run("the battery shows its charge in every look and size", async (page) => {
  const problems = await page.evaluate(async (config) => {
    const found = [];
    const heightOf = (card) => {
      const boxes = [...card.shadowRoot.querySelectorAll(".charge")].map((part) =>
        part.getBoundingClientRect(),
      );
      const top = Math.min(...boxes.map((box) => box.top));
      return boxes.length ? Math.max(...boxes.map((box) => box.bottom)) - top : 0;
    };
    for (const view of ["side", "front"]) {
      for (const battery_look of ["line", "lamps", "bar"]) {
        const full = [];
        for (const battery_size of ["small", "medium", "large"]) {
          const card = house({ ...config, view, battery_look, battery_size }, { width: 400 });
          const heights = [];
          const colors = [];
          for (const level of [5, 30, 55, 80, 100]) {
            card.hass = makeHass({ moment: { home: 900, battery: 900, level } });
            await wait(5);
            heights.push(heightOf(card));
            colors.push(q(card, ".charge").getAttribute("fill"));
          }
          full.push(heights.at(-1));
          const name = [view, battery_look, battery_size].join(" ");
          if (heights.some((height, index) => index && height <= heights[index - 1])) {
            found.push(`${name}: ${heights.map(Math.round)}`);
          }
          if (new Set([colors[0], colors[1], colors[3]]).size !== 3 || colors[1] !== colors[2]) {
            found.push(`${name}: ${colors}`);
          }
          card.parentElement.remove();
        }
        if (!(full[0] < full[1] && full[1] < full[2])) {
          found.push(`${view} ${battery_look}: sizes ${full.map(Math.round)}`);
        }
      }
    }
    return found;
  }, HOUSE);
  assert.deepEqual(problems, []);
});

run("the grid can be tapped with every pole, and its line reaches the edge without one", async (page) => {
  const problems = await page.evaluate(
    async ([config, poles]) => {
      const found = [];
      let opened = 0;
      addEventListener("hass-more-info", (event) => {
        opened += event.detail.entityId === "sensor.grid_power";
      });
      for (const view of ["side", "front"]) {
        for (const grid_line of ["path", "wire"]) {
          for (const grid_pole of poles) {
            for (const width of [300, 420, 700]) {
              const card = house({ ...config, view, grid_line, grid_pole }, { width, height: 420 });
              await wait(5);
              const name = [view, grid_line, grid_pole, width].join(" ");
              const scene = q(card, ".scene").getBoundingClientRect();
              const area = q(card, '.areas [data-v="grid"]').getBoundingClientRect();
              card.scrollIntoView();
              const before = opened;
              const now = q(card, '.areas [data-v="grid"]').getBoundingClientRect();
              card.shadowRoot.elementFromPoint(now.left + now.width / 2, now.top + now.height / 2).click();
              if (opened !== before + 1) {
                found.push(`${name}: a tap opens something else`);
              }
              if (Math.min(area.width, area.height) < 27 || area.right > scene.right + 1) {
                found.push(`${name}: area ${Math.round(area.width)} x ${Math.round(area.height)}`);
              }
              const line = q(card, '.flow[data-flow="grid"]').getBoundingClientRect();
              if (line.right > scene.right !== (grid_pole === "none")) {
                found.push(`${name}: the line ends at ${Math.round(line.right - scene.right)}`);
              }
              if (line.top < scene.top + 82) {
                found.push(`${name}: the line crosses the numbers`);
              }
              const hasPole = Boolean(q(card, '.pole, [data-layer="house"] .street'));
              if (grid_pole === "none" && hasPole) {
                found.push(`${name}: has a pole`);
              }
              card.parentElement.remove();
            }
          }
        }
      }
      return found;
    },
    [HOUSE, GRID_POLES],
  );
  assert.deepEqual(problems, []);
});

run("a flat house says the same as the 3D house, and opens the same sensors", async (page) => {
  const problems = await page.evaluate(
    async ([config, views]) => {
      const found = [];
      let opened = [];
      addEventListener("hass-more-info", (event) => opened.push(event.detail.entityId));
      const look = async (view, width, energy) => {
        const card = house({ ...config, view }, { width, height: 460, hass: { moment: energy } });
        await wait();
        const areas = [...card.shadowRoot.querySelectorAll(".areas button")];
        const says = [...new Set(areas.map((area) => `${area.dataset.v}: ${area.ariaLabel}`))].sort();
        opened = [];
        areas.forEach((area) => area.click());
        const moving = [...card.shadowRoot.querySelectorAll(".flow")].map((line) => line.dataset.flow);
        const scene = q(card, ".scene").getBoundingClientRect();
        const isOutside = areas.some((area) => {
          const { left, right, top, bottom } = area.getBoundingClientRect();
          return (
            left < scene.left - 2 || right > scene.right + 2 || top < scene.top || bottom > scene.bottom + 2
          );
        });
        card.parentElement.remove();
        return { says, moving: new Set(moving), opened: new Set(opened), isOutside };
      };
      for (const energy of ["charging", "evening", "cut"]) {
        for (const width of [240, 380, 620]) {
          const usual = await look("side", width, energy);
          for (const view of views) {
            const flat = await look(view, width, energy);
            const name = `${view} ${width} ${energy}`;
            const needed = ["solar", "home", "grid", "level", "car", "motorbike"];
            const missing = needed.filter((id) => !flat.says.some((text) => text.startsWith(`${id}:`)));
            if (
              missing.length ||
              flat.says.some((text) => !usual.says.includes(text) && !/^solar/.test(text))
            ) {
              found.push(`${name} says ${flat.says.filter((text) => !usual.says.includes(text))} ${missing}`);
            }
            const lines = [...usual.moving].filter((id) => id !== "home" && id !== "charger");
            if (lines.some((id) => !flat.moving.has(id))) {
              found.push(`${name} moves ${[...flat.moving]}, not ${lines}`);
            }
            if ([...flat.opened].some((id) => !usual.opened.has(id)) || flat.isOutside) {
              found.push(`${name} opens ${[...flat.opened]}, outside ${flat.isOutside}`);
            }
          }
        }
      }
      return found;
    },
    [{ ...HOUSE, ...CAR, ...MOTORBIKE }, FLAT_VIEWS],
  );
  assert.deepEqual(problems, []);
});

run("the numbers are easy to read on the colours of a flat house", async (page) => {
  const problems = await page.evaluate(
    async (config) => {
      const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      const luminance = (color) => {
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).map((value) => {
          const part = value / 255;
          return part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const contrast = (a, b) => {
        const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
        return (light + 0.05) / (dark + 0.05);
      };
      const found = [];
      for (const isLight of [false, true]) {
        theme(isLight);
        for (const view of ["picture", "blueprint", "inside"]) {
          for (const energy of ["charging", "evening", "cut"]) {
            moment("2026-12-23", energy === "evening" ? 1200 : 792);
            const card = house({ ...config, view }, { width: 420, height: 480, hass: { moment: energy } });
            await wait();
            const house_ = q(card, '[data-layer="house"]');
            const sky = [...house_.querySelectorAll("linearGradient stop")].map((stop) =>
              stop.getAttribute("stop-color"),
            );
            const paper = house_.querySelector("rect").getAttribute("fill");
            const card_ = isLight ? "#fff" : "#1c1c1c";
            const behind = { picture: sky.slice(0, 2), blueprint: [paper], inside: [card_] }[view];
            for (const text of card.shadowRoot.querySelectorAll('[data-layer="labels"] text')) {
              const isVehicle = /Away|^\d+%( ·|$)|Full/.test(text.textContent) && view === "picture";
              if (text.getAttribute("stroke") || (isVehicle && !/^\d+%$/.test(text.textContent))) {
                continue; // these have an outline, or stand on the ground
              }
              const color = getComputedStyle(text).fill;
              const least = Math.min(...behind.map((color_) => contrast(color, color_)));
              const isLarge = parseFloat(getComputedStyle(text).fontSize) >= 14; // needs less contrast
              if (least < (isLarge ? 3 : 4)) {
                found.push(
                  `${view} ${isLight ? "light" : "dark"} ${energy} "${text.textContent}" ${least.toFixed(1)}`,
                );
              }
            }
            card.parentElement.remove();
          }
        }
      }
      theme(false);
      return [...new Set(found)];
    },
    { ...HOUSE, ...CAR, ...MOTORBIKE },
  );
  assert.deepEqual(problems, []);
});

run("the texts of a flat house keep clear of the tiles on the picture", async (page) => {
  const problems = await page.evaluate(
    async ([config, views]) => {
      const found = [];
      for (const view of views) {
        for (const [width, height] of [
          [300, 360],
          [380, 300],
          [380, 400],
          [500, 360],
        ]) {
          const card = house({ ...config, view }, { width, height, hass: { moment: "cut" } });
          await wait();
          const texts = [...card.shadowRoot.querySelectorAll('[data-layer="labels"] text')].map(inkOf);
          for (const tile of card.shadowRoot.querySelectorAll(".notice .tile, .compact .tile")) {
            const { left, right, top, width: shown } = tile.getBoundingClientRect();
            const above = texts.filter((text) => text.right > left && text.left < right);
            const gap = Math.min(...above.map((text) => top - text.bottom));
            if (shown && gap < 4) {
              found.push(`${view} ${width}x${height}: ${gap.toFixed(1)}`);
            }
          }
          card.parentElement.remove();
        }
      }
      return found;
    },
    [{ ...HOUSE, ...CAR, ...MOTORBIKE }, FLAT_VIEWS],
  );
  assert.deepEqual(problems, []);
});

run("the flat houses: sun and moon, light in the house, and the ring", async (page) => {
  const result = await page.evaluate(async (config) => {
    const look = async (view, energy, minute, read) => {
      moment("2026-12-23", minute);
      const card = house({ ...config, view }, { width: 400, height: 460, hass: { moment: energy } });
      await wait();
      const out = read((selector) => [...card.shadowRoot.querySelectorAll(selector)]);
      card.parentElement.remove();
      return out;
    };
    const sunAt = (minute) =>
      look("picture", "sunny", minute, (all) => Number(all(".sun")[0]?.getAttribute("cx")));
    const [morning, noon, afternoon] = [await sunAt(480), await sunAt(735), await sunAt(960)];
    return {
      sunMoves: morning < noon && noon < afternoon,
      night: await look("picture", "evening", 1200, (all) => [all(".sun").length, all(".moon").length]),
      lit: [
        await look("line", "sunny", 792, (all) => all(".lit").length),
        await look("line", "evening", 1200, (all) => all(".lit").length),
      ],
      ring: [
        await look("ring", "sunny", 792, (all) => all(".share").length),
        await look("ring", "evening", 1200, (all) => all(".share").length),
      ],
      small: await look("line", "sunny", 792, (all) => all('[data-layer="labels"] text').length > 8),
    };
  }, HOUSE);
  assert.deepEqual(result, { sunMoves: true, night: [0, 1], lit: [0, 1], ring: [1, 2], small: true });
});

run("the screen and the lamps of the inverter follow the house", async (page) => {
  const result = await page.evaluate(async (config) => {
    const colorsOf = async (inverter, energy) => {
      const card = house({ ...config, inverter }, { width: 400, hass: { moment: energy } });
      await wait();
      const part = q(card, ".inverter");
      const colors = part && {
        lamps: [...part.querySelectorAll(".lamp")].map((lamp) => lamp.getAttribute("fill")),
        lights: [...part.querySelectorAll(".light")].map((light) => light.getAttribute("fill")),
      };
      card.parentElement.remove();
      return colors;
    };
    return {
      sunny: await colorsOf("large", "sunny"),
      evening: await colorsOf("large", "evening"),
      cut: await colorsOf("large", "cut"),
      medium: await colorsOf("medium", "sunny"),
      plain: await colorsOf("plain", "sunny"),
    };
  }, HOUSE);
  const { sunny, evening, cut, medium, plain } = result;
  const [on] = sunny.lamps;
  const [off] = evening.lights; // no sun
  assert.equal(new Set(sunny.lights).size, 4, "a colour for each part");
  assert.deepEqual([sunny.lamps[1], sunny.lamps[2]], [on, on]);
  assert.deepEqual([cut.lamps[0], cut.lamps[1], cut.lamps[2]], [on, off, off]);
  assert.notEqual(cut.lamps[3], sunny.lamps[3], "the alarm");
  assert.equal(cut.lights[1], off, "nothing comes from the grid");
  assert.deepEqual([medium.lamps, medium.lights], [sunny.lamps, []]);
  assert.equal(plain, null);
});

run("text is easy to read in both themes", async (page) => {
  const problems = await page.evaluate(
    async (config) => {
      const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      const pixel = (...colors) => {
        context.clearRect(0, 0, 1, 1);
        for (const color of colors) {
          context.fillStyle = color;
          context.fillRect(0, 0, 1, 1);
        }
        return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
      };
      const luminance = (color) => {
        const [r, g, b] = color.map((value) => {
          const part = value / 255;
          return part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const contrast = (a, b) => {
        const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
        return (light + 0.05) / (dark + 0.05);
      };
      const found = [];
      for (const isLight of [false, true]) {
        theme(isLight);
        const background = pixel(isLight ? "#fff" : "#222a36"); // the lightest part of the dark picture
        for (const energy of ["sunny", "evening", "cut"]) {
          const card = house({ ...config, labels: "both" }, { hass: { moment: energy } });
          await wait();
          for (const text of card.shadowRoot.querySelectorAll('[data-layer="labels"] text')) {
            const ratio = contrast(background, pixel(`rgb(${background})`, getComputedStyle(text).fill));
            if (ratio < 4.5) {
              found.push(`${isLight ? "light" : "dark"} ${energy} "${text.textContent}" ${ratio.toFixed(2)}`);
            }
          }
          card.parentElement.remove();
        }
      }
      return found;
    },
    { ...HOUSE, ...CAR, ...MOTORBIKE },
  );
  assert.deepEqual(problems, []);
});

run("nothing chosen, and filling in from the Energy dashboard", async (page) => {
  const result = await page.evaluate(async () => {
    const card = house({});
    const editor = document.createElement("dayhouse-house-card-editor");
    let config = null;
    document.body.append(editor);
    editor.addEventListener("config-changed", (event) => {
      config = event.detail.config;
    });
    editor.setConfig({ type: "custom:dayhouse-house-card" });
    editor.hass = makeHass();
    q(editor, "[data-fill]").click();
    await wait();
    const Card = customElements.get("dayhouse-house-card");
    return {
      text: txt(card, ".none b"),
      grid: config.grid_power,
      strip: q(editor, "[data-fill]"),
      stub: Object.keys(await Card.getStubConfig(makeHass())).length,
    };
  });
  assert.deepEqual(result, {
    text: "No energy sensors yet",
    grid: "sensor.grid_power",
    strip: null,
    stub: 5,
  });
});

run("every setting on the settings screen changes the house", async (page) => {
  const { unchanged, count } = await page.evaluate(
    async (config) => {
      const base = {
        type: "custom:dayhouse-house-card",
        ...config,
        peak_start: "18:00",
        totals: ["sensor.solar_today"],
      };
      const card = house(base);
      const editor = document.createElement("dayhouse-house-card-editor");
      document.body.append(editor);
      let current = base;
      const start = () => {
        current = base;
        editor.hass = makeHass();
        editor.setConfig(base);
      };
      editor.addEventListener("config-changed", (event) => {
        current = event.detail.config;
      });
      const look = async () => {
        card.setConfig(current);
        const pictures = [];
        for (const [energy, minute] of [
          ["sunny", 792],
          ["charging", 792],
          ["evening", 1120],
          ["cut", 960],
        ]) {
          moment("2026-12-23", minute);
          card.hass = makeHass({ moment: energy });
          await wait(3);
          pictures.push(q(card, "ha-card").innerHTML.replace(/ data-rate="[^"]*"/g, (rate) => rate));
        }
        return pictures.join();
      };
      const unchanged = [];
      let count = 0;
      start();
      const usual = await look();
      for (const section of editor.shadowRoot.querySelectorAll("section")) {
        start();
        if (!section.hasAttribute("open")) {
          section.firstElementChild.click();
        }
        const names = new Set([...section.querySelectorAll("[data-n]")].map((control) => control.dataset.n));
        for (const name of names) {
          start();
          const control = [...section.querySelectorAll(`[data-n="${name}"]`)].pop();
          if (control.type === "checkbox") {
            control.click();
          } else {
            const others = [...(control.options || [])]
              .map(({ value }) => value)
              .filter((value) => value !== control.value);
            const values = { number: "33", time: "14:05", text: "Another name" };
            control.value = values[control.type] || others.pop();
            control.dispatchEvent(
              new Event(control.tagName === "SELECT" ? "change" : "input", { bubbles: true }),
            );
          }
          count++;
          if ((await look()) === usual) {
            unchanged.push(name);
          }
        }
      }
      return { unchanged, count };
    },
    { ...HOUSE, ...CAR, ...MOTORBIKE },
  );
  assert.ok(count >= 35, `${count} settings`);
  assert.deepEqual(unchanged, []);
});
