import { DayhouseCard } from "../../shared/base.js";
import { readEnergyDashboard } from "../../shared/energy-dashboard.js";
import { isCut } from "../../shared/measure.js";
import { isActive, powerText } from "../../shared/power.js";
import { isLight } from "../../shared/theme.js";
import { makeClock } from "../../shared/time.js";
import { normalize, partsOf, solarSourceId } from "./config.js";
import { drawLayers, makeView, tapAreas } from "./drawing/scene.js";
import { isFlat } from "./flat/scene.js";
import { setFlowSpeed } from "./drawing/speed.js";
import css from "./house.css";
import { houseModel } from "./model.js";
import { openRunning } from "./running.js";
import { appliancesView, areasView, emptyView, frameView, LAYERS, noticeView, totalsView } from "./view.js";

// The room under the house. Tiles that lie on the picture cover the ground in front of the house, so it stays as large
// as without them; only a vehicle or the label of the battery there must not be covered.
const SPACE_BELOW = { usual: 9, withTiles: 38 };
const SPACE_BELOW_FLAT = { usual: 16, withTiles: 34 };
const spaceBelow = ({ view, labels }, vehicles, hasTiles) => {
  if (isFlat(view)) {
    return SPACE_BELOW_FLAT[hasTiles ? "withTiles" : "usual"];
  }
  const isGroundUsed = vehicles.length > 0 || labels !== "top";
  return SPACE_BELOW[hasTiles && isGroundUsed ? "withTiles" : "usual"];
};
const SMALLEST = 60; // pixels; a picture this small is not drawn
let cardCount = 0;

const areaLabels = ({ columns, batteryVoltage, solarSources, vehicles }) => {
  const say = (id) => {
    const column = columns.find((candidate) => candidate.id === id);
    return column ? `${column.name} ${column.value} ${column.state.text}`.trim() : "";
  };
  return {
    ...Object.fromEntries(vehicles.map(({ id, name, text }) => [id, `${name} ${text}`])),
    ...Object.fromEntries(solarSources.map(({ id, name, power }) => [id, `${name} ${powerText(power)}`])),
    solar: say("solar"),
    home: say("home"),
    grid: say("grid"),
    level: say("battery"),
    battery: "Battery power",
    batteryVoltage: batteryVoltage === null ? "Battery voltage" : `Battery voltage ${batteryVoltage} volts`,
  };
};

export class DayhouseHouseCard extends DayhouseCard {
  static getConfigElement() {
    return document.createElement("dayhouse-house-card-editor");
  }
  static getStubConfig(hass) {
    return readEnergyDashboard(hass);
  }

  _id = `dayhouse-house-${cardCount++}-`; // starts the names inside the SVG

  get css() {
    return css;
  }
  getCardSize() {
    return 6;
  }
  getGridOptions() {
    return { columns: 12, min_columns: 9, rows: "auto", min_rows: 4 };
  }
  normalize(config) {
    return normalize(config);
  }
  stores() {
    return {};
  }
  fit() {
    this._layout = null; // the frame is new: see _arrange
  }

  render() {
    const { config, hass } = this;
    const hasSensors = Object.values(partsOf(config)).some(Boolean) || Boolean(config.home_power);
    if (!hasSensors) {
      this._model = null;
      return { html: emptyView(), className: "empty" };
    }
    this._model = houseModel({ config, hass, now: new Date(), clock: makeClock(hass) });
    return { html: frameView(), className: "" };
  }

  // The numbers change often, so only the parts that differ are drawn again. The moving light never starts anew.
  painted() {
    const model = this._model;
    if (!model) {
      return;
    }
    this.paintPart(".notice", noticeView(model));
    this.paintPart(".appliances", appliancesView(model));
    this.paintPart(
      ".totals",
      totalsView(model, (value) => this._numberText(value)),
    );
    this._arrange();
    this._drawPicture(model);
  }
  _numberText(value) {
    const digits = Math.abs(value) < 1000 ? 1 : 0;
    return value.toLocaleString(this.hass.locale?.language, { maximumFractionDigits: digits });
  }

  // In a low card the tiles move onto the picture, and then the totals go
  _arrange() {
    const { appliances, totals } = this._model;
    const hasTiles = appliances.shown.length > 0;
    const layoutKey = () => [this.clientWidth, this.clientHeight, hasTiles, totals.length].join();
    if (layoutKey() === this._layout) {
      return;
    }
    const { card } = this;
    const line = card.querySelector(".totals");
    card.classList.remove("compact", "bare");
    line.classList.remove("tight");
    if ([...line.children].some((item) => isCut(item.firstElementChild))) {
      line.classList.add("tight");
    }
    for (const name of ["compact", "bare"]) {
      const isLow = card.scrollHeight > card.clientHeight + 1;
      if (isLow) {
        card.classList.add(name);
      }
    }
    this._layout = layoutKey(); // the classes may have changed the height
  }

  _drawPicture(model) {
    const scene = this.card.querySelector(".scene");
    const size = { width: scene.clientWidth, height: scene.clientHeight };
    if (Math.min(size.width, size.height) < SMALLEST) {
      return;
    }
    const isCompact = this.card.classList.contains("compact");
    const hasTilesOnPicture = isCompact ? model.appliances.shown.length > 0 : Boolean(model.alertText);
    const view = makeView(
      { ...model, isMaking: isActive(model.power.solar) },
      {
        size,
        isLight: isLight(this.card),
        card: "var(--c-card)",
        spaceBelow: spaceBelow(this.config, model.vehicles, hasTilesOnPicture),
        config: this.config,
      },
    );
    const layers = drawLayers(view, this._id);
    for (const name of LAYERS) {
      const layer = this.paintPart(`[data-layer="${name}"]`, layers[name]);
      layer.setAttribute("viewBox", `0 0 ${size.width} ${size.height}`);
    }
    const flow = this.card.querySelector('[data-layer="flow"]');
    const { flow_speed: byPower, line_speed: lineSpeed } = this.config;
    setFlowSpeed(flow, model.power, view.scale, { byPower, lineSpeed });
    this.paintPart(".areas", areasView(tapAreas(view), areaLabels(model)));
  }

  click(button, action) {
    if (action === "appliances") {
      const running = () => this._model.appliances.running;
      const opened = openRunning(this.shadowRoot, running, (entity) => this.showMore(entity));
      this.openWindow(opened, isLight(this.card));
    } else if (action === "value") {
      this.showMore(this._entityOf(button.dataset.v));
    } else if (button?.dataset.more) {
      this.showMore(button.dataset.more);
    }
  }
  _entityOf(id) {
    const { config } = this;
    const entities = {
      ...Object.fromEntries(config.solar_power.map((entity, index) => [solarSourceId(index), entity])),
      solar: config.solar_power[0],
      home: config.home_power,
      grid: this._model.cut ? config.grid_connected : config.grid_power,
      level: config.battery_level || config.battery_power,
      battery: config.battery_power || config.battery_level,
      batteryVoltage: config.battery_voltage || config.battery_level,
      car: config.car_level || config.car_power,
      motorbike: config.motorbike_level || config.motorbike_power,
    };
    return entities[id];
  }
}
