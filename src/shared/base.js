// What every card does the same way: it draws once a minute and when something changes, fits its text, keeps the
// focused button, reads values shared by the house, and lets go of everything when it leaves the page.
import askCss from "./ask.css";
import dialogCss from "./dialog.css";
import { openStore } from "./store.js";
import themeCss from "./theme.css";
import { fire, isLight } from "./theme.js";

const MINUTE = 60000;
const JUST_AFTER = 50; // milliseconds, so the clock has passed the full minute

const identity = ({ dataset }) => [dataset.act, dataset.more, dataset.v].join();

/**
 * A card gives:
 * - css: its styles
 * - normalize(config): the configuration with defaults
 * - stores(config): { name: storage key, or false when it is not needed }
 * - render(): { html, className }
 * - fit(card): makes the text fit after a drawing
 * - click(button, action): button is null for a click beside the buttons
 * It may give:
 * - built(): called once, after the card was made
 * - painted(): called after every draw(); for parts that change without drawing the whole card (see paintPart)
 */
export class DayhouseCard extends HTMLElement {
  _stores = {};
  _drawn = null;

  setConfig(config) {
    if (!config || typeof config !== "object") {
      throw new Error("The card needs a configuration.");
    }
    this.config = this.normalize(config);
    this._openStores();
    this.redraw();
  }
  set hass(hass) {
    this._hass = hass;
    this._openStores();
    this.draw();
  }
  get hass() {
    return this._hass;
  }
  get isAdmin() {
    return Boolean(this._hass?.user?.is_admin);
  }

  connectedCallback() {
    if (!this.shadowRoot) {
      this._build();
    }
    this._waitForMinute();
    this._watchSize();
    this._redraw = () => this.redraw();
    document.fonts?.addEventListener("loadingdone", this._redraw); // another font changes the width of the text
    this._openStores();
    this.draw();
  }
  disconnectedCallback() {
    clearTimeout(this._timer);
    this._sizeObserver?.disconnect();
    document.fonts?.removeEventListener("loadingdone", this._redraw);
    Object.keys(this._stores).forEach((name) => this._closeStore(name));
    this._window = null;
  }

  _build() {
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${themeCss}${askCss}${dialogCss}${this.css}</style><ha-card></ha-card>`;
    this.card = root.querySelector("ha-card");
    this.card.addEventListener("click", (event) => {
      const target = event.target.closest("[data-act],[data-more],.ask");
      const isBesideTheAnswers = target?.matches(".ask");
      if (!isBesideTheAnswers) {
        this.click(target, target?.dataset.act);
      }
    });
    this.built?.();
  }
  _waitForMinute() {
    clearTimeout(this._timer);
    const untilNextMinute = MINUTE - (Date.now() % MINUTE) + JUST_AFTER;
    this._timer = setTimeout(() => {
      this.draw();
      this._waitForMinute();
    }, untilNextMinute);
  }
  _watchSize() {
    let size = "";
    this._sizeObserver = new ResizeObserver(() => {
      const next = `${this.clientWidth}x${this.clientHeight}`;
      if (next !== size) {
        size = next;
        this.redraw();
      }
    });
    this._sizeObserver.observe(this);
  }

  // ---- values shared by the house (see store.js) ----
  _openStores() {
    if (!this._hass?.connection || !this.config || !this.isConnected) {
      return;
    }
    const changed = () => {
      this.draw();
      this._window?.redraw();
    };
    for (const [name, key] of Object.entries(this.stores(this.config))) {
      if (key && !this.has(name)) {
        this._stores[name] = openStore(this._hass, key, changed);
      } else if (!key) {
        this._closeStore(name);
      }
    }
  }
  _closeStore(name) {
    this._stores[name]?.close();
    delete this._stores[name];
  }
  has(name) {
    return Boolean(this._stores[name]);
  }
  stored(name) {
    return this._stores[name]?.value || {};
  }
  async save(name, change) {
    await this._stores[name]?.save(this._hass, change);
  }

  // ---- drawing ----
  redraw() {
    this._drawn = null;
    this.draw();
  }
  draw() {
    if (!this.card || !this._hass || !this.config) {
      return;
    }
    const { html, className } = this.render();
    const light = isLight(this.card);
    this._window?.theme(light);
    const state = `${className}|${light}|${html}`;
    if (state !== this._drawn) {
      this._drawn = state;
      this._paint(html, className, light);
    }
    this.painted?.();
  }
  _paint(html, className, light) {
    this._keepingFocus(() => {
      this.card.className = light ? `${className} lt` : className;
      this.card.innerHTML = html;
      if (this.card.clientWidth) {
        this.fit(this.card);
      }
    });
  }
  // Draws one part again, only when it has changed
  paintPart(selector, html) {
    const part = this.card.querySelector(selector);
    if (part.drawn !== html) {
      part.drawn = html;
      this._keepingFocus(() => {
        part.innerHTML = html;
      });
    }
    return part;
  }
  _keepingFocus(paint) {
    const focused = this.shadowRoot.activeElement;
    const before = focused && this.card.contains(focused) ? identity(focused) : null;
    paint();
    const isGone = before !== null && !focused.isConnected; // it may be in a part that was not drawn again
    if (isGone) {
      const same = [...this.card.querySelectorAll("button")].find((button) => identity(button) === before);
      same?.focus({ preventScroll: true });
    }
  }

  // ---- windows and messages ----
  openWindow(opened, light) {
    this._window = opened || this._window; // null when one is open already
    this._window?.theme(light);
  }
  showMore(entityId) {
    if (entityId) {
      fire(this, "hass-more-info", { entityId });
    }
  }
  notify(message) {
    fire(this, "hass-notification", { message });
  }
}
