// The house fills a low card, and an appliance that starts or stops does not change its size.
import assert from "node:assert/strict";
import test, { after } from "node:test";
import { close, open } from "./page.mjs";
after(close);

const CONFIG = {
  type: "custom:dayhouse-house-card",
  solar_power: "sensor.solar_power_1",
  battery_level: "sensor.battery_level",
  battery_power: "sensor.battery_power",
  grid_power: "sensor.grid_power",
  home_power: "sensor.home_power",
  show_totals: false,
};
const APPLIANCES = ["sensor.water_pump_power", "sensor.air_conditioner_power"];

test("the house fills a low card, with and without running appliances", async () => {
  const page = await open();
  const heightOf = (config, isRunning) =>
    page.evaluate(
      async ({ config, isRunning }) => {
        const card = document.createElement("dayhouse-house-card");
        card.setConfig(config);
        card.style.cssText = "display:block;width:411px;height:267px";
        document.body.append(card);
        const hass = makeHass();
        for (const id of config.appliances || []) {
          hass.states[id] = { ...hass.states[id], state: isRunning ? "750" : "0" };
        }
        card.hass = hass;
        await wait(60);
        // the numbers at the top open the same sensors, so the lowest area is that of the picture
        const lowest = (id) =>
          [...card.shadowRoot.querySelectorAll(`.areas [data-v^="${id}"]`)]
            .map((area) => area.getBoundingClientRect())
            .sort((a, b) => b.bottom - a.bottom)[0];
        const { top } = lowest("solar");
        const { bottom } = lowest("level");
        card.remove();
        return Math.round(bottom - top);
      },
      { config, isRunning },
    );
  const alone = await heightOf(CONFIG);
  assert.ok(alone > 135, `${alone}px from the panels to the battery`);
  assert.equal(await heightOf({ ...CONFIG, appliances: APPLIANCES }, true), alone);
  assert.equal(await heightOf({ ...CONFIG, appliances: APPLIANCES }, false), alone);
  assert.deepEqual(page.errors, []);
  await page.close();
});
