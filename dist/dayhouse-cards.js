(() => {
  // package.json
  var version = "1.6.0";

  // src/shared/ask.css
  var ask_default = '.ask {\n  position: absolute !important;\n  inset: auto 8px 8px;\n  z-index: 1;\n  min-height: calc(84px * var(--z, 1));\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 8px 12px;\n  border-radius: 12px;\n  background: color-mix(in srgb, #9575cd 34%, var(--c-card));\n  font-size: 14px;\n  line-height: 1.3;\n  cursor: default;\n}\n.ask b {\n  flex: 1;\n  font-weight: 600;\n}\n.ask button {\n  flex: none;\n  min-width: 56px;\n  height: 44px;\n  border-radius: 10px;\n  background: var(--c-card);\n  font-weight: 600;\n}\n.told {\n  color: var(--fast);\n  font-weight: 600;\n}\n.told button {\n  position: relative;\n  color: var(--c-link);\n  text-decoration: underline;\n  font-weight: 500;\n  margin-inline-start: 6px;\n}\n.lt .told button {\n  color: color-mix(in srgb, var(--c-link) 60%, var(--c-ink));\n}\n.told button::after {\n  content: "";\n  position: absolute;\n  inset: -12px -8px;\n}\n.lo .ask {\n  min-height: 72px;\n}\n@container card (max-width:285px) {\n  .ask {\n    flex-wrap: wrap;\n    gap: 6px;\n    padding: 8px 9px;\n    font-size: 12.5px;\n    line-height: 1.25;\n  }\n  .ask b {\n    flex: 1 1 100%;\n  }\n  .ask button {\n    flex: 1;\n    min-width: 0;\n    height: 38px;\n  }\n}\n';

  // src/shared/dialog.css
  var dialog_default = "dialog {\n  border: 1px solid var(--c-line);\n  border-radius: 18px;\n  background: var(--c-card);\n  color: var(--c-ink);\n  width: min(440px, calc(100vw - 24px));\n  max-height: min(92vh, 92dvh);\n  padding: 16px 18px;\n  overflow: auto;\n  overscroll-behavior: contain;\n  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);\n  font-family: var(\n    --ha-font-family-body,\n    var(--paper-font-body1_-_font-family, Roboto, system-ui, sans-serif)\n  );\n  font-size: 14px;\n  line-height: 1.35;\n  font-variant-numeric: tabular-nums;\n}\ndialog[open] {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\ndialog > * {\n  flex: none;\n}\ndialog::backdrop {\n  background: rgba(0, 0, 0, 0.55);\n}\ndialog p {\n  margin: 0;\n  font-size: 13px;\n  color: var(--c-dim);\n}\ndialog p.no {\n  color: var(--amber);\n}\n.dh {\n  display: flex;\n  align-items: center;\n  gap: 9px;\n}\n.dh i {\n  width: 28px;\n  height: 28px;\n  border-radius: 9px;\n  display: grid;\n  place-items: center;\n  flex: none;\n  background: color-mix(in srgb, #4db6ac 16%, transparent);\n  color: #4db6ac;\n}\n.dh span {\n  font-size: 13.5px;\n  font-weight: 600;\n}\n.dn {\n  margin-inline-start: auto;\n  padding: 9px 16px;\n  border-radius: 10px;\n  font-size: 13.5px;\n  font-weight: 600;\n  background: color-mix(in srgb, #4db6ac 22%, transparent);\n  color: var(--teal2);\n}\n";

  // src/shared/store.js
  var stores = /* @__PURE__ */ new Map();
  var SharedStore = class {
    value = {};
    listeners = /* @__PURE__ */ new Set();
    scope = "system";
    constructor(connection, key) {
      this.connection = connection;
      this.key = key;
      this._subscribe();
    }
    async _subscribe() {
      const listen = () => this.connection.subscribeMessage((message) => this._take(message?.value), {
        type: `frontend/subscribe_${this.scope}_data`,
        key: this.key
      });
      try {
        await listen();
      } catch {
        this.scope = "user";
        await listen().catch(() => {
        });
      }
    }
    _take(value) {
      this.value = value && typeof value === "object" ? value : {};
      this.listeners.forEach((listener) => listener());
    }
    // Shows the change at once, and goes back when Home Assistant refuses it
    async save(hass, change) {
      const before = this.value;
      this._take(change({ ...before }));
      try {
        await hass.callWS({ type: `frontend/set_${this.scope}_data`, key: this.key, value: this.value });
      } catch (error) {
        this._take(before);
        throw error;
      }
    }
  };
  var openStore = (hass, key, listener) => {
    let store = stores.get(key);
    if (!store || store.connection !== hass.connection) {
      store = new SharedStore(hass.connection, key);
      stores.set(key, store);
    }
    store.listeners.add(listener);
    return {
      get value() {
        return store.value;
      },
      save: (hassNow, change) => store.save(hassNow, change),
      close: () => store.listeners.delete(listener)
    };
  };

  // src/shared/theme.css
  var theme_default = ":host {\n  display: block;\n  height: 100%;\n  --c-card: var(--ha-card-background, var(--card-background-color, #1c1c1e));\n  --c-ink: var(--primary-text-color, #e8e8e8);\n  --c-dim: var(--secondary-text-color, #a8a8a8);\n  --c-line: var(--divider-color, rgba(127, 127, 127, 0.22));\n  --c-tile: color-mix(in srgb, var(--c-ink) 6%, transparent);\n  --c-link: var(--primary-color, #03a9f4);\n  --teal: #80cbc4;\n  --teal2: #a7e3dc;\n  --green: #a5d6a7;\n  --amber: #ffd991;\n  --amberb: #4a3817;\n  --fast: #cdbcf5;\n  --eid: #f3d897;\n  --eidb: color-mix(in srgb, #e0a030 22%, transparent);\n  --sky: #e0a030;\n}\n:host([hidden]) {\n  display: none;\n}\n* {\n  box-sizing: border-box;\n}\n.lt {\n  --c-dim: color-mix(in srgb, var(--secondary-text-color, #727272) 62%, var(--c-ink));\n  --teal: color-mix(in srgb, #00796b 80%, var(--c-ink));\n  --teal2: color-mix(in srgb, #00796b 72%, var(--c-ink));\n  --green: color-mix(in srgb, #2e7d32 78%, var(--c-ink));\n  --amber: #7a4b00;\n  --amberb: #fdeac8;\n  --fast: color-mix(in srgb, #5e35b1 88%, var(--c-ink));\n  --eid: color-mix(in srgb, #7a4d00 90%, var(--c-ink));\n  --eidb: color-mix(in srgb, #f0b429 28%, transparent);\n  --sky: #d9a441;\n}\nbutton {\n  font: inherit;\n  color: inherit;\n  border: 0;\n  background: none;\n  padding: 0;\n  cursor: pointer;\n  -webkit-tap-highlight-color: transparent;\n}\nbutton:focus-visible,\ninput:focus-visible {\n  outline: 2px solid var(--c-link);\n  outline-offset: 2px;\n}\n\n.icon {\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 2;\n  stroke-linecap: round;\n  stroke-linejoin: round;\n}\n";

  // src/shared/theme.js
  var BRIGHTNESS = [0.299, 0.587, 0.114];
  var channels = (color) => {
    const scale = color.startsWith("color(") ? 255 : 1;
    return (color.match(/[\d.]+/g) || []).slice(0, 3).map((value) => Number(value) * scale);
  };
  var isLight = (element) => {
    const text2 = channels(getComputedStyle(element).color);
    const brightness = text2.reduce((sum2, value, index) => sum2 + value * BRIGHTNESS[index], 0);
    return text2.length === 3 && brightness < 128;
  };
  var esc = (text2) => String(text2 ?? "").replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
  var fire = (element, type, detail) => element.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));

  // src/shared/base.js
  var MINUTE = 6e4;
  var JUST_AFTER = 50;
  var identity = ({ dataset }) => [dataset.act, dataset.more, dataset.v].join();
  var DayhouseCard = class extends HTMLElement {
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
      document.fonts?.addEventListener("loadingdone", this._redraw);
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
      root.innerHTML = `<style>${theme_default}${ask_default}${dialog_default}${this.css}</style><ha-card></ha-card>`;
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
      const untilNextMinute = MINUTE - Date.now() % MINUTE + JUST_AFTER;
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
      const isGone = before !== null && !focused.isConnected;
      if (isGone) {
        const same = [...this.card.querySelectorAll("button")].find((button) => identity(button) === before);
        same?.focus({ preventScroll: true });
      }
    }
    // ---- windows and messages ----
    openWindow(opened, light) {
      this._window = opened || this._window;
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
  };

  // src/languages/en.js
  var en = {
    code: "en",
    name: "English",
    direction: "ltr",
    locale: "en-GB",
    // how dates are written
    // The part of the day by its first hour, for the 12 hour clock
    day_parts: { 0: "AM", 12: "PM" },
    phrases: {
      clock: "{time} {part}",
      "span.minutes": "{n} min",
      "span.hours": "{n}h {minutes}m",
      "prayer.fajr": "Fajr",
      "prayer.sunrise": "Sunrise",
      "prayer.dhuhr": "Dhuhr",
      "prayer.asr": "Asr",
      "prayer.maghrib": "Maghrib",
      "prayer.isha": "Isha",
      "prayer.jummah": "Jumu'ah",
      "prayer.jummah.short": "Jumah",
      "month.1": "Muharram",
      "month.2": "Safar",
      "month.3": "Rabi I",
      "month.4": "Rabi II",
      "month.5": "Jumada I",
      "month.6": "Jumada II",
      "month.7": "Rajab",
      "month.8": "Shaban",
      "month.9": "Ramadan",
      "month.9.ramzan": "Ramzan",
      "month.10": "Shawwal",
      "month.11": "Dhul Qadah",
      "month.12": "Dhul Hijjah",
      "eid.fitr": "Eid ul-Fitr",
      "eid.adha": "Eid ul-Adha",
      "eid.short": "Eid",
      "eid.day": "{eid}, day {day}",
      "eid.mubarak": "Eid Mubarak",
      // over the name of the prayer
      now: "Now",
      next_prayer: "Next prayer",
      "iqamah.now": "Iqamah {time}, now",
      "iqamah.in": "Iqamah {time}, in {span}",
      "iqamah.at": "Iqamah {time}",
      "eid_prayer.now": "Prayer {time}, now",
      "eid_prayer.in": "Prayer {time}, in {span}",
      "eid_prayer.at": "Prayer {time}",
      "eid_prayer.check": "Eid prayer time: check",
      "break.sunrise": "Sunrise",
      "break.noon": "Midday, zawal",
      "late.now": "Now, only today's Asr",
      "late.short": "Only today's Asr",
      // the prayer and its end
      no_prayer: "No prayer",
      eid_prayer: "Eid prayer",
      until: "until {time}",
      "until.short": "to {time}",
      from: "from {time}",
      at: "at {time}",
      // under the bar, at the end
      "time.left": "{span} left",
      "time.in": "in {span}",
      "time.ends": "ends in {span}",
      // in the ring: what the time is running to, over the time that is left
      "time.to": "{name} in",
      iftar: "Iftar",
      "sehri.end": "Sehri ends",
      // over the columns of the table
      "table.begins": "Begins",
      "table.iqamah": "Iqamah",
      // under the bar
      "eid.until_noon": "Until midday, zawal",
      "eid.prayed": "The mosque prayed at {time}",
      "eid.at_mosque": "The Eid prayer at your mosque",
      "eid.then": "Then the Eid prayer at {time}",
      "eid.then.short": "Eid prayer {time}",
      "eid.at": "Eid prayer at {time}",
      "eid.next": "Eid prayer is next",
      "fajr.then_break": "Then no prayer until {time}",
      "then.sunrise": "Then sunrise",
      then: "Then {prayer}",
      next: "Next is {prayer} at {time}",
      "isha.was_best": "Best time was until {time}",
      "isha.best": "Best before {time}, middle of night",
      best: "Best before {time}",
      ishraq: "Ishraq and Chasht, until {time}",
      "ishraq.short": "Ishraq, until {time}",
      "late.note": "Only today's Asr may be prayed",
      "sehri.ends": "Sehri ends {time}",
      "sehri.time": "Time for Sehri",
      "sehri.left": "Sehri ends in {span}",
      "fast.completed": "Fast completed",
      "fast.first": "First fast tomorrow",
      "fast.done": "Fast {percent}% done",
      "iftar.in": "Iftar {time}, in {span}",
      "iftar.in.short": "Iftar in {span}",
      check: "check",
      // the moon on day 29
      "moon.question": "29 {before}. Was the {name} moon seen?",
      "moon.eid.1": "Eid is tomorrow",
      "moon.eid.2": "Eid is in 2 days",
      "moon.month.1": "{name} starts tomorrow",
      "moon.month.2": "{name} starts in 2 days",
      "moon.short.1": "{name} tomorrow",
      "moon.short.2": "{name} in 2 days",
      yes: "Yes",
      no: "No",
      change: "Change",
      // for screen readers
      "bar.time": "{percent} percent of this time has passed",
      "bar.fast": "{percent} percent of the fast has passed",
      // before the times are known
      comma: ", ",
      "missing.some": "Some prayer times are missing",
      "missing.waiting": "Waiting for: {names}.",
      "missing.all": "No prayer times yet",
      "missing.auto": "Add the Islamic Prayer Times integration, or choose your own sensors in this card's settings.",
      "missing.sensors": "Choose the six sensors in this card's settings.",
      // the window of the iqamah times
      done: "Done",
      not_saved: "Not saved: {error}",
      "not_saved.moon": "The answer was not saved: {error}",
      no_connection: "no connection",
      no_answer: "Home Assistant did not answer.",
      "mosque.title": "Mosque iqamah",
      "mosque.days": "Which days",
      "mosque.normal": "Normal",
      "mosque.starts": "starts {time}",
      "mosque.friday": "Friday",
      "mosque.friday.note": "Jumu'ah in place of Dhuhr",
      "mosque.in_month": "in {month}",
      "mosque.eid_on": "Eid prayer, {date}",
      "mosque.rest.ramadan": "Dhuhr, Asr and Isha stay as on a normal day.",
      "mosque.rest.eid": "All five daily prayers stay as on a normal day.",
      "mosque.same": "Same as on a normal day until you change it",
      "mosque.fixed": "Fixed",
      "mosque.after": "After",
      "mosque.not_set": "Not set",
      "mosque.choose": "{name}, choose a time",
      "mosque.earlier": "{name} earlier",
      "mosque.later": "{name} later",
      "mosque.today": "Today at {time}",
      "mosque.before": '{time} is before {prayer} starts. The card shows "check" until it is changed.',
      "mosque.too_late": '{time} is after {prayer} ends. The card shows "check" until it is changed.'
    }
  };

  // src/languages/ur.js
  var ur = {
    code: "ur",
    name: "اردو",
    direction: "rtl",
    locale: "ur-PK",
    // Kinds of letters to choose from. The card gets the class of the chosen one (see prayer.css).
    letters: { simple: "Simple", nastaliq: "Nastaliq, as in books" },
    day_parts: { 0: "رات", 4: "صبح", 12: "دوپہر", 15: "سہ پہر", 17: "شام", 19: "رات" },
    phrases: {
      clock: "{part} {time}",
      "span.minutes": "{n} منٹ",
      // the forms of a number: one, and other
      "span.hours": { one: "{n} گھنٹہ {minutes} منٹ", other: "{n} گھنٹے {minutes} منٹ" },
      "prayer.fajr": "فجر",
      "prayer.sunrise": "طلوعِ آفتاب",
      "prayer.dhuhr": "ظہر",
      "prayer.asr": "عصر",
      "prayer.maghrib": "مغرب",
      "prayer.isha": "عشاء",
      "prayer.jummah": "جمعہ",
      "prayer.jummah.short": "جمعہ",
      "month.1": "محرم",
      "month.2": "صفر",
      "month.3": "ربیع الاول",
      "month.4": "ربیع الثانی",
      "month.5": "جمادی الاول",
      "month.6": "جمادی الثانی",
      "month.7": "رجب",
      "month.8": "شعبان",
      "month.9": "رمضان",
      "month.9.ramzan": "رمضان",
      "month.10": "شوال",
      "month.11": "ذوالقعدہ",
      "month.12": "ذوالحجہ",
      "eid.fitr": "عید الفطر",
      "eid.adha": "عید الاضحیٰ",
      "eid.short": "عید",
      "eid.day": "{eid}، دن {day}",
      "eid.mubarak": "عید مبارک",
      now: "اب",
      next_prayer: "اگلی نماز",
      "iqamah.now": "جماعت {time}، ابھی",
      "iqamah.in": "جماعت {time}، {span} میں",
      "iqamah.at": "جماعت {time}",
      "eid_prayer.now": "نماز {time}، ابھی",
      "eid_prayer.in": "نماز {time}، {span} میں",
      "eid_prayer.at": "نماز {time}",
      "eid_prayer.check": "عید کی نماز کا وقت دیکھیں",
      "break.sunrise": "طلوعِ آفتاب",
      "break.noon": "زوال",
      "late.now": "اب صرف آج کی عصر",
      "late.short": "صرف آج کی عصر",
      no_prayer: "مکروہ وقت",
      eid_prayer: "نمازِ عید",
      until: "{time} تک",
      "until.short": "{time} تک",
      from: "{time} سے",
      at: "{time} پر",
      "time.left": "{span} باقی",
      "time.in": "{span} میں",
      "time.ends": "{span} میں ختم",
      "time.to": "{name} تک",
      iftar: "افطار",
      "sehri.end": "سحری ختم ہونے",
      "table.begins": "شروع",
      "table.iqamah": "جماعت",
      "eid.until_noon": "زوال تک",
      "eid.prayed": "مسجد میں نماز {time} پر ہو چکی",
      "eid.at_mosque": "آپ کی مسجد میں عید کی نماز",
      "eid.then": "پھر عید کی نماز {time}",
      "eid.then.short": "عید کی نماز {time}",
      "eid.at": "عید کی نماز {time}",
      "eid.next": "اس کے بعد عید کی نماز",
      "fajr.then_break": "پھر {time} تک نماز نہیں",
      "then.sunrise": "پھر طلوعِ آفتاب",
      then: "پھر {prayer}",
      next: "اگلی نماز {prayer}، {time}",
      "isha.was_best": "بہتر وقت {time} تک تھا",
      "isha.best": "بہتر ہے {time} سے پہلے، آدھی رات",
      best: "بہتر ہے {time} سے پہلے",
      ishraq: "اشراق اور چاشت، {time} تک",
      "ishraq.short": "اشراق، {time} تک",
      "late.note": "صرف آج کی عصر پڑھی جا سکتی ہے",
      "sehri.ends": "سحری ختم {time}",
      "sehri.time": "سحری کا وقت",
      "sehri.left": "سحری {span} میں ختم",
      "fast.completed": "روزہ مکمل",
      "fast.first": "کل پہلا روزہ",
      "fast.done": "روزہ {percent}% مکمل",
      "iftar.in": "افطار {time}، {span} میں",
      "iftar.in.short": "افطار {span} میں",
      check: "دیکھیں",
      "moon.question": "29 {before}۔ کیا {name} کا چاند نظر آیا؟",
      "moon.eid.1": "عید کل ہے",
      "moon.eid.2": "عید 2 دن بعد ہے",
      "moon.month.1": "{name} کل سے",
      "moon.month.2": "{name} 2 دن بعد",
      "moon.short.1": "{name} کل",
      "moon.short.2": "{name} 2 دن بعد",
      yes: "جی ہاں",
      no: "نہیں",
      change: "تبدیل کریں",
      "bar.time": "اس وقت کا {percent} فیصد گزر چکا",
      "bar.fast": "روزے کا {percent} فیصد گزر چکا",
      comma: "، ",
      "missing.some": "کچھ نمازوں کے اوقات نہیں ملے",
      "missing.waiting": "انتظار ہے: {names}۔",
      "missing.all": "ابھی نماز کے اوقات نہیں ہیں",
      "missing.auto": "Islamic Prayer Times انٹیگریشن شامل کریں، یا اس کارڈ کی سیٹنگز میں اپنے سینسر منتخب کریں۔",
      "missing.sensors": "اس کارڈ کی سیٹنگز میں چھ سینسر منتخب کریں۔",
      done: "ٹھیک ہے",
      not_saved: "محفوظ نہیں ہوا: {error}",
      "not_saved.moon": "جواب محفوظ نہیں ہوا: {error}",
      no_connection: "رابطہ نہیں ہے",
      no_answer: "Home Assistant نے جواب نہیں دیا۔",
      "mosque.title": "مسجد کی جماعت",
      "mosque.days": "کون سے دن",
      "mosque.normal": "عام دن",
      "mosque.starts": "شروع {time}",
      "mosque.friday": "جمعہ",
      "mosque.friday.note": "ظہر کی جگہ جمعہ کی نماز",
      "mosque.in_month": "{month} میں",
      "mosque.eid_on": "عید کی نماز، {date}",
      "mosque.rest.ramadan": "ظہر، عصر اور عشاء عام دنوں کی طرح رہیں گی۔",
      "mosque.rest.eid": "پانچوں نمازیں عام دنوں کی طرح رہیں گی۔",
      "mosque.same": "جب تک آپ تبدیل نہ کریں، عام دنوں کی طرح",
      "mosque.fixed": "مقررہ",
      "mosque.after": "بعد میں",
      "mosque.not_set": "طے نہیں",
      "mosque.choose": "{name}، وقت منتخب کریں",
      "mosque.earlier": "{name} پہلے",
      "mosque.later": "{name} بعد میں",
      "mosque.today": "آج {time}",
      "mosque.before": "{time} {prayer} شروع ہونے سے پہلے ہے۔ تبدیل ہونے تک کارڈ پر «دیکھیں» لکھا آئے گا۔",
      "mosque.too_late": "{time} {prayer} ختم ہونے کے بعد ہے۔ تبدیل ہونے تک کارڈ پر «دیکھیں» لکھا آئے گا۔"
    }
  };

  // src/languages/index.js
  var LANGUAGES = [en, ur];
  var find = (code) => LANGUAGES.find((language) => language.code === code);
  var languageFor = (setting, hass) => find(setting) || find((hass?.locale?.language || hass?.language || "").split("-")[0]) || en;
  var speakIn = (element, language, letters) => {
    element.dir = language.direction;
    element.lang = language.code;
    for (const kind of Object.keys(language.letters || {})) {
      element.classList.toggle(kind, kind === letters);
    }
  };
  var formOf = (forms, number, code) => {
    if (typeof forms !== "object") {
      return forms;
    }
    return forms[new Intl.PluralRules(code).select(number)] ?? forms.other;
  };
  var translator = (language) => {
    const t = (key, values = {}) => {
      const text2 = formOf(language.phrases[key] ?? en.phrases[key] ?? "", values.n, language.code);
      return text2.replace(/\{(\w+)\}/g, (whole, name) => values[name] ?? whole);
    };
    t.language = language;
    return t;
  };
  var english = translator(en);
  var dayPart = ({ day_parts: parts }, hour) => {
    const starts = Object.keys(parts).map(Number);
    return parts[Math.max(...starts.filter((start) => start <= hour))];
  };

  // src/shared/time.js
  var MIN = 6e4;
  var DAY = 864e5;
  var DAY_MINUTES = 1440;
  var midnight = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
  var addDays = (date, count) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + count);
  var dayDiff = (a, b) => Math.round((a - b) / DAY);
  var at = (day, minutes) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);
  var minutesOf = (date) => date.getHours() * 60 + date.getMinutes();
  var firstOfMonth = (date, offset = 0) => new Date(date.getFullYear(), date.getMonth() + offset, 1);
  var twoDigits = (number) => String(number).padStart(2, "0");
  var hhmm = (minutes) => `${twoDigits(Math.floor(minutes / 60))}:${twoDigits(minutes % 60)}`;
  var dayKey = (date) => `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
  var keyDay = (key) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key || "");
    return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
  };
  var CLOCK_TIME = /^(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap]m)?$/i;
  var FULL_DATE = /^\d{4}-\d{2}-\d{2}[T ]\d/;
  var parseClockTime = ([, hourText2, minuteText, half]) => {
    const minute = Number(minuteText);
    let hour = Number(hourText2);
    if (half) {
      hour = hour % 12 + (/p/i.test(half) ? 12 : 0);
    }
    return hour < 24 && minute < 60 ? hour * 60 + minute : null;
  };
  var parseTime = (value) => {
    const text2 = String(value ?? "").trim();
    const clockTime = CLOCK_TIME.exec(text2);
    if (clockTime) {
      return parseClockTime(clockTime);
    }
    const date = FULL_DATE.test(text2) ? new Date(text2) : null;
    return date && !Number.isNaN(Number(date)) ? minutesOf(date) : null;
  };
  var usesTwelveHours = (locale, mode) => {
    const choice2 = [mode, locale.time_format].find((format) => format === "12" || format === "24");
    if (choice2) {
      return choice2 === "12";
    }
    const language = locale.time_format === "system" ? void 0 : locale.language;
    try {
      const tenInTheEvening = new Date(2020, 0, 1, 22);
      return tenInTheEvening.toLocaleTimeString(language, { hour: "numeric" }).includes("10");
    } catch {
      return true;
    }
  };
  var makeClock = (hass, mode = "auto", t = english) => {
    if (!usesTwelveHours(hass?.locale || {}, mode)) {
      return (date) => hhmm(minutesOf(date));
    }
    return (date, short) => {
      const hour = date.getHours();
      const time = `${hour % 12 || 12}:${twoDigits(date.getMinutes())}`;
      return short ? time : t("clock", { time, part: dayPart(t.language, hour) });
    };
  };
  var span = (from, to, t = english) => {
    const minutes = Math.max(0, Math.round((to - from) / MIN));
    return minutes >= 60 ? t("span.hours", { n: Math.floor(minutes / 60), minutes: minutes % 60 }) : t("span.minutes", { n: minutes });
  };
  var isBetween = (minutes, from, to) => from <= to ? minutes >= from && minutes < to : minutes >= from || minutes < to;
  var minutesUntil = (minutes, target) => (target - minutes + DAY_MINUTES) % DAY_MINUTES;

  // src/shared/announced.js
  var STORAGE_KEY = "dayhouse-cards-announced";
  var TIMEOUT = 15e3;
  var CHECK_AGAIN = 360 * MIN;
  var CHECK_SOON = 30 * MIN;
  var byMonth = (overrides) => {
    const dates = {};
    for (const [key, value] of Object.entries(overrides || {})) {
      const match = /^(\d{4})-(\d{2})-01$/.exec(key);
      if (match && value) {
        dates[`${Number(match[1])}-${Number(match[2])}`] = value.date;
      }
    }
    return dates;
  };
  var verifiedMonths = (file) => {
    const verified = (file?.months || []).filter((month) => month?.status === "verified");
    return Object.fromEntries(
      verified.map((month) => [
        `${Number(file.hijri_year)}-${Number(month.month)}`,
        month.gregorian_start_date
      ])
    );
  };
  var SOURCES = [
    {
      id: "data",
      urls: () => ["https://raw.githubusercontent.com/pakistan-data/hijri/main/internal/data/overrides.json"],
      read: byMonth
    },
    {
      id: "pak",
      urls: (years) => years.map((year) => `https://legerise.github.io/pak-hijri/data/${year}.json`),
      read: verifiedMonths
    },
    {
      id: "api",
      urls: () => ["https://pakistan-hijri.github.io/hijri-api/hijri/overrides.json"],
      read: (file) => byMonth(file?.months)
    }
  ];
  var isPlausible = (date, expected, today) => {
    const day = keyDay(date);
    return day && Math.abs(dayDiff(day, expected)) <= 2 && dayDiff(day, today) <= 2;
  };
  var agree = (saved2, months2, today) => {
    const agreed = {};
    for (const { y: y2, m, d } of months2) {
      const key = `${y2}-${m}`;
      const votes = {};
      for (const { id } of SOURCES) {
        const date = saved2?.[id]?.[key];
        if (isPlausible(date, d, today)) {
          votes[date] = (votes[date] || 0) + 1;
        }
      }
      const [first, second] = Object.entries(votes).sort((a, b) => b[1] - a[1]);
      if (first && (!second || first[1] > second[1])) {
        agreed[key] = first[0];
      }
    }
    return agreed;
  };
  var readJson = async (url) => {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT),
      cache: "no-cache",
      credentials: "omit",
      referrerPolicy: "no-referrer"
    });
    if (response.status === 404) {
      return null;
    }
    if (!response.ok) {
      throw new Error(String(response.status));
    }
    return response.json();
  };
  var readSource = async (source, years) => {
    try {
      const files = await Promise.all(source.urls(years).map(readJson));
      const dates = Object.assign({}, ...files.filter(Boolean).map(source.read));
      const oldest = Math.min(...years) - 1;
      return Object.fromEntries(
        Object.entries(dates).filter(([month, date]) => keyDay(date) && parseInt(month, 10) >= oldest)
      );
    } catch {
      return null;
    }
  };
  var saved = null;
  var isReading = false;
  var loadSaved = () => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch {
      return {};
    }
  };
  var keep = (dates) => {
    saved = dates;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dates));
    } catch {
    }
  };
  var isMoonNight = (months2, now) => {
    const isEvening = now.getHours() >= 18 || now.getHours() < 9;
    const today = midnight(now);
    return isEvening && months2.some(({ d }) => dayDiff(d, today) >= -1 && dayDiff(d, today) <= 2);
  };
  var isDue = (months2, now) => {
    const age = now - (saved.at || 0);
    return age < 0 || age >= (saved.failed || isMoonNight(months2, now) ? CHECK_SOON : CHECK_AGAIN);
  };
  var readAll = async (months2, now) => {
    const today = midnight(now);
    const recent = months2.filter(({ d }) => d <= addDays(today, 3) && d >= addDays(today, -400));
    const years = [...new Set(recent.map(({ y: y2 }) => y2))];
    const results = await Promise.all(SOURCES.map((source) => readSource(source, years)));
    const dates = { at: Number(now), failed: results.every((result) => !result) };
    SOURCES.forEach(({ id }, index) => {
      const isEmpty2 = !Object.keys(results[index] || {}).length;
      dates[id] = isEmpty2 ? saved[id] || {} : results[index];
    });
    return dates;
  };
  var announced = (months2, now, changed) => {
    saved = saved || loadSaved();
    if (!isReading && isDue(months2, now)) {
      isReading = true;
      const datesOnly = () => JSON.stringify(SOURCES.map(({ id }) => saved[id] || {}));
      const before = datesOnly();
      readAll(months2, now).then(keep).finally(() => {
        isReading = false;
        if (datesOnly() !== before) {
          changed();
        }
      });
    }
    return agree(saved, months2, midnight(now));
  };

  // src/shared/month-starts.js
  var JULIAN_UNIX_EPOCH = 2440588;
  var CIVIL_EPOCH = 1948440;
  var civilStart = (year, month) => {
    const leapDays = Math.floor((3 + 11 * year) / 30);
    const julianDay = Math.ceil(29.5 * (month - 1)) + (year - 1) * 354 + leapDays + CIVIL_EPOCH;
    const utc = new Date((julianDay - JULIAN_UNIX_EPOCH) * DAY);
    return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
  };
  var civilMonths = (from, to) => {
    const months2 = [];
    const firstYear = Math.floor((from.getFullYear() - 622) * 33 / 32) - 1;
    for (let index = 0; ; index++) {
      const y2 = firstYear + Math.floor(index / 12);
      const m = index % 12 + 1;
      const d = civilStart(y2, m);
      if (d > to) {
        return months2;
      }
      if (d >= from) {
        months2.push({ y: y2, m, d });
      }
    }
  };
  var readHijri = (format, date) => {
    const noon = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
    const parts = format.formatToParts(noon).map(({ type, value }) => [type, parseInt(value, 10)]);
    return Object.fromEntries(parts);
  };
  var saudiMonths = (from, to) => {
    const format = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
      day: "numeric",
      month: "numeric",
      year: "numeric"
    });
    if (format.resolvedOptions().calendar !== "islamic-umalqura") {
      return null;
    }
    const months2 = [];
    let date = from;
    while (date <= to) {
      const { day, month, year } = readHijri(format, date);
      if (!day) {
        return null;
      }
      if (day === 1) {
        months2.push({ y: year, m: month, d: date });
      }
      const daysToSkip = day === 1 || day >= 29 ? Math.max(1, 30 - day) : 29 - day;
      date = addDays(date, daysToSkip);
    }
    return months2;
  };

  // src/shared/hijri.js
  var RAMADAN = 9;
  var SHAWWAL = 10;
  var DHUL_HIJJAH = 12;
  var EID_DAYS = 3;
  var FIRST_DAY_OF_ADHA = 10;
  var MAX_CORRECTION = 4;
  var MARGIN = 65;
  var monthName = (month, spelling, t = english) => t(month === RAMADAN && spelling === "ramzan" ? "month.9.ramzan" : `month.${month}`);
  var EID = { fitr: english("eid.fitr"), adha: english("eid.adha") };
  var clampDay = (day, [earliest, latest]) => {
    if (earliest && day < earliest) {
      return earliest;
    }
    return latest && day > latest ? latest : day;
  };
  var laterOf = (a, b) => a && a > b ? a : b;
  var earlierOf = (a, b) => a && a < b ? a : b;
  var possibleRange = (days, index, isKnown) => {
    let range2 = [null, null];
    for (let i = index - 1; i >= 0; i--) {
      if (isKnown(i)) {
        range2 = [addDays(days[i], 29 * (index - i)), addDays(days[i], 30 * (index - i))];
        break;
      }
    }
    for (let i = index + 1; i < days.length; i++) {
      if (isKnown(i)) {
        const earliest = addDays(days[i], -30 * (i - index));
        const latest = addDays(days[i], -29 * (i - index));
        return [laterOf(range2[0], earliest), earlierOf(range2[1], latest)];
      }
    }
    return range2;
  };
  var settle = (expected, ...knownSets) => {
    const days = [...expected];
    const known = /* @__PURE__ */ new Set();
    const isKnown = (index) => known.has(index);
    for (const set of knownSets) {
      const indexes = Object.keys(set).map(Number);
      for (const index of indexes.filter((i) => !isKnown(i))) {
        days[index] = clampDay(set[index], possibleRange(days, index, isKnown));
        known.add(index);
      }
    }
    if (!known.size) {
      return days;
    }
    const first = Math.min(...known);
    for (let i = first - 1; i >= 0; i--) {
      days[i] = clampDay(days[i], [addDays(days[i + 1], -30), addDays(days[i + 1], -29)]);
    }
    for (let i = first + 1; i < days.length; i++) {
      if (!isKnown(i)) {
        days[i] = clampDay(
          days[i],
          possibleRange(days, i, (other) => other < i || isKnown(other))
        );
      }
    }
    return days;
  };
  var listMonths = (method, from, to) => {
    if (method !== "calculated") {
      try {
        const months2 = saudiMonths(from, to);
        if (months2) {
          return months2;
        }
      } catch {
      }
    }
    return civilMonths(from, to);
  };
  var nearExpected = (list, expected, dates) => {
    const known = {};
    list.forEach(({ y: y2, m }, index) => {
      const day = keyDay((dates || {})[`${y2}-${m}`]);
      if (day && Math.abs(dayDiff(day, expected[index])) <= MAX_CORRECTION) {
        known[index] = day;
      }
    });
    return known;
  };
  var buildMonths = ({ method, move, answers, announced: announced2, from, to }) => {
    const list = listMonths(method, addDays(from, -MARGIN), addDays(to, MARGIN));
    const isPakistan = method === "pakistan";
    const expected = list.map(({ d }) => addDays(d, (isPakistan ? 1 : 0) - move));
    const answered = nearExpected(list, expected, answers);
    const published = isPakistan ? nearExpected(list, expected, announced2) : {};
    const days = settle(expected, answered, published);
    const sourceOf = (index) => {
      if (answered[index]) {
        return "answer";
      }
      return published[index] ? "announced" : "";
    };
    return list.map(({ y: y2, m }, index) => ({
      y: y2,
      m,
      d: days[index],
      key: `${y2}-${m}`,
      moved: dayDiff(days[index], expected[index]),
      known: sourceOf(index)
    }));
  };
  var hijriCalendar = ({
    method = "calculated",
    move = 0,
    answers = {},
    announced: announced2 = {},
    from,
    to
  }) => {
    const months2 = buildMonths({ method, move, answers, announced: announced2, from, to });
    const of = (date) => {
      const after = months2.findIndex(({ d }) => d > date);
      if (after < 1) {
        return null;
      }
      const month = months2[after - 1];
      const next = months2[after];
      return {
        day: dayDiff(date, month.d) + 1,
        month: month.m,
        year: month.y,
        length: dayDiff(next.d, month.d),
        next
      };
    };
    const fast = (date) => {
      const hijri = of(date);
      return hijri?.month === RAMADAN ? hijri.day : 0;
    };
    const eid = (date) => {
      const hijri = of(date);
      if (hijri?.month === SHAWWAL && hijri.day <= EID_DAYS) {
        return { id: "fitr", name: EID.fitr, day: hijri.day };
      }
      const dayOfAdha = hijri?.month === DHUL_HIJJAH ? hijri.day - FIRST_DAY_OF_ADHA + 1 : 0;
      return dayOfAdha >= 1 && dayOfAdha <= EID_DAYS ? { id: "adha", name: EID.adha, day: dayOfAdha } : null;
    };
    const moon = (date) => {
      const hijri = of(date);
      if (hijri?.day !== 29 || ![RAMADAN, SHAWWAL, DHUL_HIJJAH].includes(hijri.next.m)) {
        return null;
      }
      const { next } = hijri;
      const wasAnswered = Boolean(keyDay((answers || {})[next.key]));
      if (next.known === "announced" && !wasAnswered) {
        return null;
      }
      return {
        key: next.key,
        month: next.m,
        before: hijri.month,
        answered: next.known === "answer" ? dayDiff(next.d, date) : 0,
        yes: dayKey(addDays(date, 1)),
        no: dayKey(addDays(date, 2))
      };
    };
    return { months: months2, of, fast, eid, moon };
  };

  // src/shared/calendar-source.js
  var ANNOUNCED_BACK = 40;
  var ANNOUNCED_AHEAD = 390;
  var usesHijri = (config) => config.hijri || config.ramadan;
  var announcedDates = (card, today) => {
    const { config } = card;
    if (config.month_start !== "pakistan" || !usesHijri(config)) {
      return {};
    }
    const expected = hijriCalendar({
      method: config.month_start,
      move: config.move_date,
      from: addDays(today, -ANNOUNCED_BACK),
      to: addDays(today, ANNOUNCED_AHEAD)
    });
    return announced(expected.months, /* @__PURE__ */ new Date(), () => card.draw());
  };
  var calendarFor = (card, { today, from, to }) => {
    const { config } = card;
    const options = {
      method: config.month_start,
      move: config.move_date,
      answers: config.ask_moon ? card.stored("moon") : {},
      announced: announcedDates(card, today)
    };
    const key = JSON.stringify([dayKey(from), dayKey(to), options]);
    if (!card.hijriCache || card.hijriCache.key !== key) {
      card.hijriCache = { key, calendar: hijriCalendar({ ...options, from, to }) };
    }
    return card.hijriCache.calendar;
  };

  // src/shared/moon.js
  var MOON_KEY = "dayhouse_cards_moon";
  var SHAWWAL2 = 10;
  var DAYS_KEPT = 400;
  var moonWords = (moon, spelling, t = english) => {
    const isEid = moon.month === SHAWWAL2;
    const name = isEid ? t("eid.short") : monthName(moon.month, spelling, t);
    const answer = (kind) => moon.answered ? t(`moon.${kind}.${moon.answered}`, { name }) : "";
    return {
      title: t("moon.question", { before: monthName(moon.before, spelling, t), name }),
      text: answer(isEid ? "eid" : "month"),
      short: answer("short")
    };
  };
  var answerButton = (value, label) => `<button type="button" data-act="moon" data-v="${value}">${label}</button>`;
  var askView = (title, t = english) => `<div class="ask" role="group" aria-label="${esc(title)}"><b>${esc(title)}</b>${answerButton("yes", t("yes"))}${answerButton("no", t("no"))}</div>`;
  var toldView = (said, canChange, t = english) => `<span class="told"><span class="t" data-s="${esc(said.short)}">${esc(said.text)}</span>${canChange ? answerButton("", t("change")) : ""}</span>`;
  var saveMonths = (card, today, changes) => card.save("moon", (saved2) => {
    const oldest = dayKey(addDays(today, -DAYS_KEPT));
    const kept = Object.entries({ ...saved2, ...changes }).filter(([, day]) => day && day >= oldest);
    return Object.fromEntries(kept);
  });
  var answerMoon = async (card, calendar, today, answer, t = english) => {
    const moon = calendar.moon(today);
    if (!moon) {
      return;
    }
    try {
      await saveMonths(card, today, { [moon.key]: answer ? moon[answer] : "" });
    } catch (error) {
      card.notify(t("not_saved.moon", { error: error?.message || t("no_connection") }));
    }
  };

  // src/shared/sensors.js
  var TIMES = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];
  var PLATFORM = "islamic_prayer_times";
  var usualIds = (time) => ["_prayer", "_time", ""].map((ending) => `sensor.${PLATFORM}_${time}${ending}`);
  var findSensors = (hass) => {
    const registered = Object.entries(hass?.entities || {}).filter(([, entry]) => entry.platform === PLATFORM);
    const sensors = {};
    for (const time of TIMES) {
      const [ownId] = registered.find(([, entry]) => entry.translation_key === time) || [];
      const id = ownId || usualIds(time).find((usual) => hass?.states?.[usual]);
      if (id) {
        sensors[time] = id;
      }
    }
    return sensors;
  };

  // src/shared/sun.js
  var RAD = Math.PI / 180;
  var UNIX_EPOCH = 24405875e-1;
  var J2000 = 2451545;
  var TILT = 23.439 * RAD;
  var HORIZON = 0.833;
  var DAWN = 18;
  var MORNING = -1;
  var EVENING = 1;
  var sunAt = (julianDay) => {
    const days = julianDay - J2000;
    const anomaly = (357.529 + 0.98560028 * days) * RAD;
    const meanLongitude = 280.459 + 0.98564736 * days;
    const longitude = (meanLongitude + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * RAD;
    const ascension = Math.atan2(Math.cos(TILT) * Math.sin(longitude), Math.cos(longitude)) / RAD / 15;
    const difference = meanLongitude / 15 - ascension;
    return {
      declination: Math.asin(Math.sin(TILT) * Math.sin(longitude)),
      ahead: difference - 24 * Math.round(difference / 24)
    };
  };
  var sunMinutes = (day, { latitude, longitude }, degrees, side) => {
    const noon = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12);
    const timeZone = -noon.getTimezoneOffset() / 60;
    const julianDay = Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / DAY + UNIX_EPOCH;
    const north = latitude * RAD;
    let hour = 12 + side * 6;
    for (let round2 = 0; round2 < 4; round2++) {
      const { declination, ahead } = sunAt(julianDay + (hour - timeZone) / 24);
      const cosine = (-Math.sin(degrees * RAD) - Math.sin(north) * Math.sin(declination)) / (Math.cos(north) * Math.cos(declination));
      const sunNoon = 12 + timeZone - longitude / 15 - ahead;
      hour = sunNoon + side * Math.acos(cosine) / RAD / 15;
    }
    return Number.isFinite(hour) ? hour * 60 : null;
  };
  var placeOf = (hass) => {
    const latitude = Number(hass.config?.latitude ?? NaN);
    const longitude = Number(hass.config?.longitude ?? NaN);
    return Number.isFinite(latitude) && Number.isFinite(longitude) ? { latitude, longitude } : null;
  };
  var MAX_SHIFT = { fajr: 60, maghrib: 30 };
  var fastTimes = ({ times, today, place }) => {
    const unknown = () => null;
    if (!place || times?.fajr === void 0 || times?.maghrib === void 0) {
      return unknown;
    }
    const calculate = (day) => ({
      fajr: sunMinutes(day, place, DAWN, MORNING),
      maghrib: sunMinutes(day, place, HORIZON, EVENING)
    });
    const now = calculate(today);
    const shift = { fajr: times.fajr - now.fajr, maghrib: times.maghrib - now.maghrib };
    const isOtherPlace = Object.keys(shift).some((key) => Math.abs(shift[key]) > MAX_SHIFT[key]);
    if (now.fajr === null || now.maghrib === null || isOtherPlace) {
      return unknown;
    }
    return (day) => {
      const { fajr, maghrib } = calculate(day);
      if (fajr === null || maghrib === null) {
        return null;
      }
      return {
        sehri: at(day, Math.round(fajr + shift.fajr)),
        iftar: at(day, Math.round(maghrib + shift.maghrib))
      };
    };
  };

  // src/shared/swipe.js
  var MIN_DISTANCE = 45;
  var MAX_TIME = 900;
  var STEEPNESS = 1.7;
  var SCREEN_EDGE = 20;
  var NO_TAP = 400;
  var watchSwipes = (element, isOn, swiped) => {
    let start = null;
    let lastSwipe = 0;
    const forget = () => {
      start = null;
    };
    const passive = { passive: true };
    element.addEventListener(
      "touchstart",
      ({ touches }) => {
        const [touch] = touches;
        const isWanted = isOn() && touches.length === 1 && touch.clientX > SCREEN_EDGE;
        start = isWanted ? { x: touch.clientX, y: touch.clientY, time: Date.now() } : null;
      },
      passive
    );
    element.addEventListener("touchmove", ({ touches }) => touches.length > 1 && forget(), passive);
    element.addEventListener("touchcancel", forget, passive);
    element.addEventListener(
      "touchend",
      ({ changedTouches: [touch] }) => {
        const from = start;
        forget();
        if (!from || !touch || Date.now() - from.time > MAX_TIME) {
          return;
        }
        const sideways = touch.clientX - from.x;
        const upDown = touch.clientY - from.y;
        if (Math.abs(sideways) < MIN_DISTANCE || Math.abs(sideways) < STEEPNESS * Math.abs(upDown)) {
          return;
        }
        lastSwipe = Date.now();
        swiped(sideways < 0 ? 1 : -1);
      },
      passive
    );
    const ignoreTap = (event) => {
      if (Date.now() - lastSwipe < NO_TAP) {
        event.stopImmediatePropagation();
        event.preventDefault();
      }
    };
    element.addEventListener("click", ignoreTap, true);
  };

  // src/cards/calendar/calendar.css
  var calendar_default = 'ha-card {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  height: 100%;\n  position: relative;\n  overflow: hidden;\n  padding: 14px 16px 10px;\n  background: var(--c-card);\n  color: var(--c-ink);\n  border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--c-line));\n  border-radius: var(--ha-card-border-radius, 12px);\n  box-shadow: var(--ha-card-box-shadow, none);\n  font-family: var(\n    --ha-font-family-body,\n    var(--paper-font-body1_-_font-family, Roboto, system-ui, sans-serif)\n  );\n  font-size: 14px;\n  line-height: 1.25;\n  font-variant-numeric: tabular-nums;\n  container: card/inline-size;\n  touch-action: pan-y pinch-zoom;\n}\n.ch {\n  flex: none;\n  display: flex;\n  align-items: center;\n  gap: 9px;\n  height: 34px;\n}\n.ic {\n  width: 28px;\n  height: 28px;\n  border-radius: 9px;\n  display: grid;\n  place-items: center;\n  flex: none;\n  background: color-mix(in srgb, #4db6ac 16%, transparent);\n  color: #4db6ac;\n}\n.tt {\n  flex: 1 1 auto;\n  min-width: 0;\n  line-height: 1.2;\n}\n.tt b {\n  display: block;\n  font-size: 14px;\n  font-weight: 600;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.tt b.s {\n  font-size: 12.5px;\n  letter-spacing: -0.02em;\n}\n.tt small {\n  display: block;\n  font-size: 11.5px;\n  font-weight: 500;\n  color: var(--teal);\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.nav {\n  flex: none;\n  display: flex;\n  gap: 4px;\n}\n.nav button {\n  position: relative;\n  min-width: 30px;\n  height: 30px;\n  border-radius: 8px;\n  display: grid;\n  place-items: center;\n  background: var(--c-tile);\n  color: var(--c-dim);\n  font-size: 17px;\n  line-height: 1;\n}\n.nav button::after {\n  content: "";\n  position: absolute;\n  inset: -8px -2px;\n}\n.nav button:disabled {\n  opacity: 0.35;\n  cursor: default;\n}\n.lt .nav button:disabled {\n  opacity: 0.72;\n}\n.nav .now {\n  padding: 0 9px;\n  font-size: 12px;\n  font-weight: 600;\n  color: var(--teal2);\n}\n.mg {\n  flex: 1 1 268px;\n  min-height: 0;\n  max-height: 640px;\n  display: grid;\n  grid-template-columns: repeat(7, minmax(0, 1fr));\n  gap: 2px 3px;\n  line-height: 1.2;\n}\n.mg.sl,\n.period.sl {\n  animation: l 0.2s ease-out;\n}\n.mg.sr,\n.period.sr {\n  animation: r 0.2s ease-out;\n}\n@keyframes l {\n  from {\n    transform: translateX(14px);\n    opacity: 0.25;\n  }\n}\n@keyframes r {\n  from {\n    transform: translateX(-14px);\n    opacity: 0.25;\n  }\n}\n@media (prefers-reduced-motion: reduce) {\n  .mg.sl,\n  .mg.sr,\n  .period.sl,\n  .period.sr {\n    animation: none;\n  }\n}\n.dw {\n  font-size: 11px;\n  color: var(--c-dim);\n  text-align: center;\n  font-weight: 600;\n  align-self: end;\n  padding-bottom: 2px;\n}\n.dw[data-s] {\n  margin-inline: 2px;\n  white-space: nowrap;\n}\n.dc {\n  position: relative;\n  display: grid;\n  place-items: center;\n  border-radius: 8px;\n  font-size: 14.5px;\n  font-weight: 600;\n  min-height: 0;\n  min-width: 0;\n  text-align: center;\n  overflow: hidden;\n}\n.dc > span {\n  line-height: 1.08;\n}\n.dc small {\n  display: block;\n  font-size: 10px;\n  line-height: 1.1;\n  font-weight: 400;\n  color: var(--c-dim);\n}\n.dc small.f1 {\n  color: var(--teal);\n  font-weight: 700;\n}\n.om {\n  opacity: 0.3;\n}\n.lt .om {\n  opacity: 0.62;\n}\n.we {\n  color: var(--c-dim);\n}\n.hol {\n  background: color-mix(in srgb, #4db6ac 22%, transparent);\n  color: var(--teal2);\n}\n.fast {\n  background: color-mix(in srgb, #9575cd 26%, transparent);\n  color: var(--fast);\n}\n.lt .fast {\n  background: color-mix(in srgb, #7e57c2 17%, transparent);\n}\n.eid {\n  background: var(--eidb);\n  color: var(--eid);\n  font-weight: 700;\n}\n.adha {\n  --eid: #a9dcc0;\n  --eidb: color-mix(in srgb, #2c8a5f 32%, transparent);\n}\n.lt .adha {\n  --eid: color-mix(in srgb, #0f5b3b 92%, var(--c-ink));\n  --eidb: color-mix(in srgb, #2c8a5f 17%, transparent);\n}\n.dc.today {\n  background: #2a6fdb;\n  color: #fff;\n  font-weight: 700;\n}\n.dc:is(.hol, .fast, .eid, .today) small {\n  color: inherit;\n}\n.no small {\n  display: none;\n}\n.dc > i {\n  position: absolute;\n  top: 3px;\n  right: 3px;\n  display: flex;\n  gap: 2px;\n}\n.dc u {\n  width: 5px;\n  height: 5px;\n  border-radius: 50%;\n}\n.today u {\n  box-shadow: 0 0 0 1px #fff;\n}\n.fs {\n  flex: none;\n  overflow: hidden;\n  font-size: 12.5px;\n}\n.cf {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  height: 20px;\n  white-space: nowrap;\n}\n.cf > i,\n.lg i {\n  width: 8px;\n  height: 8px;\n  border-radius: 3px;\n  flex: none;\n}\n.cf > span {\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.cf em {\n  flex: none;\n  font-style: normal;\n  margin-left: auto;\n  color: var(--teal);\n  font-weight: 600;\n}\n.cf em.fast {\n  background: none;\n  color: var(--fast);\n}\n.cf em.eid {\n  background: none;\n  color: var(--eid);\n}\n.cf .told {\n  display: flex;\n  overflow: visible;\n}\n.told .t {\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.lg {\n  flex: none;\n  display: flex;\n  gap: 12px;\n  height: 15px;\n  font-size: 11.5px;\n  color: var(--c-dim);\n  white-space: nowrap;\n  overflow: hidden;\n}\n.lg span {\n  flex: none;\n  display: flex;\n  align-items: center;\n  gap: 5px;\n}\n.hide {\n  display: none !important;\n}\n@container card (min-width:480px) {\n  .dc {\n    font-size: 16px;\n  }\n  .dc small {\n    font-size: 11px;\n  }\n  .tt b {\n    font-size: 15.5px;\n  }\n  .tt small {\n    font-size: 12.5px;\n  }\n  .fs {\n    font-size: 13.5px;\n  }\n}\n@container card (max-width:215px) {\n  .dc {\n    font-size: 12.5px;\n  }\n  .dc small {\n    font-size: 9px;\n    letter-spacing: -0.03em;\n  }\n  .mg {\n    gap: 2px 1px;\n  }\n  .nav {\n    gap: 2px;\n  }\n  .nav button {\n    min-width: 26px;\n  }\n  .ch {\n    gap: 6px;\n  }\n  .ic {\n    display: none;\n  }\n}\n\n.big {\n  font-size: 20px;\n  font-weight: 600;\n  color: var(--teal);\n  line-height: 1.3;\n}\n.big.f {\n  color: var(--fast);\n}\ndialog .say {\n  font-size: 13px;\n  line-height: 1.5;\n}\n.bt {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  font-size: 13px;\n  color: var(--c-dim);\n}\n.bt span {\n  flex: 1;\n}\n.bt button {\n  flex: none;\n  min-height: 40px;\n  padding: 0 13px;\n  border-radius: 10px;\n  background: color-mix(in srgb, #4db6ac 22%, transparent);\n  color: var(--teal2);\n  font-size: 13px;\n  font-weight: 600;\n}\n.bt.f button {\n  background: color-mix(in srgb, #9575cd 26%, transparent);\n  color: var(--fast);\n}\n.bt [aria-pressed="true"] {\n  box-shadow: inset 0 0 0 2px currentColor;\n}\n.bt button:disabled {\n  opacity: 0.4;\n  cursor: default;\n}\n.sx {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 8px;\n}\n.sx div {\n  padding: 8px 12px;\n  border-radius: 12px;\n  background: color-mix(in srgb, #9575cd 26%, transparent);\n  color: var(--fast);\n  font-size: 12.5px;\n}\n.lt .sx div {\n  background: color-mix(in srgb, #7e57c2 17%, transparent);\n}\n.sx b {\n  display: block;\n  font-size: 20px;\n  font-weight: 600;\n  line-height: 1.2;\n}\n.tb {\n  max-height: 218px;\n  overflow-y: auto;\n  border-top: 1px solid var(--c-line);\n  overscroll-behavior: contain;\n}\n.tb div {\n  display: grid;\n  grid-template-columns: 38px 1fr 62px 62px;\n  gap: 8px;\n  padding: 6px 8px;\n  font-size: 13px;\n  border-radius: 8px;\n}\n.tb div > :nth-child(n + 3) {\n  text-align: right;\n}\n.tb .pa {\n  color: var(--c-dim);\n}\n.tb .on {\n  background: color-mix(in srgb, #9575cd 26%, transparent);\n  color: var(--fast);\n  font-weight: 600;\n}\n.tb .h {\n  position: sticky;\n  top: 0;\n  background: var(--c-card);\n  color: var(--c-dim);\n  font-size: 12px;\n  border-radius: 0;\n}\n.ev {\n  display: flex;\n  align-items: center;\n  gap: 9px;\n  padding: 7px 0;\n  border-top: 1px solid var(--c-line);\n}\n.ev:first-child {\n  border-top: 0;\n}\n.ev i {\n  width: 9px;\n  height: 9px;\n  border-radius: 3px;\n  flex: none;\n}\n.ev span {\n  flex: 1;\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n.ev em {\n  flex: none;\n  font-style: normal;\n  font-size: 12.5px;\n  color: var(--c-dim);\n}\n.hr {\n  display: grid;\n  grid-template-columns: 50px minmax(0, 1fr) auto;\n  gap: 12px;\n  align-items: center;\n  padding: 7px 0;\n  border-top: 1px solid var(--c-line);\n}\n.hr:first-child {\n  border-top: 0;\n}\n.hr > span:first-child {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  border-radius: 10px;\n  background: var(--c-tile);\n  padding: 4px 0;\n  line-height: 1.1;\n  font-size: 11px;\n  color: color-mix(in srgb, var(--c-dim) 80%, var(--c-ink));\n}\n.hr > span:first-child b {\n  font-size: 18px;\n  font-weight: 600;\n  color: var(--c-ink);\n}\n.hr > span:nth-child(2) b {\n  display: block;\n  font-weight: 500;\n  font-size: 14px;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.hr small {\n  font-size: 12px;\n  color: var(--c-dim);\n}\n.hr em {\n  font-style: normal;\n  font-size: 12.5px;\n  color: var(--c-dim);\n}\n.hr:first-child > span:first-child {\n  background: color-mix(in srgb, #4db6ac 18%, transparent);\n}\n.hr:first-child > span:first-child b,\n.hr:first-child em {\n  color: var(--teal);\n}\n\n.ic .icon,\n.dh .icon {\n  width: 16px;\n  height: 16px;\n}\n.lg i.dot {\n  border-radius: 50%;\n}\n\n/* The name of the month opens the window with all months */\n.tt.picks {\n  position: relative;\n  text-align: start;\n}\n.tt.picks::after {\n  content: "";\n  position: absolute;\n  inset: -5px 0;\n}\n.tt.picks:not(.plain) b::after {\n  content: "";\n  display: inline-block;\n  width: 6px;\n  height: 6px;\n  margin: 0 3px 3px 8px;\n  border: solid var(--c-dim);\n  border-width: 0 2px 2px 0;\n  transform: rotate(45deg);\n}\n.turn {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  margin-top: 6px;\n}\n.turn button {\n  min-width: 44px;\n  height: 44px;\n  border-radius: 12px;\n}\n.turn .arrow {\n  font-size: 24px;\n}\n.turn .year {\n  padding: 0 16px;\n  font-size: 17px;\n  font-weight: 600;\n  background: var(--c-tile);\n}\n.choices {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 8px;\n}\n.choices button {\n  height: 48px;\n  border-radius: 12px;\n  font-size: 15px;\n  font-weight: 500;\n  background: var(--c-tile);\n}\n.choices .shown {\n  font-weight: 600;\n  color: var(--teal2);\n  background: color-mix(in srgb, #4db6ac 26%, var(--c-card));\n}\n.choices .now {\n  box-shadow: inset 0 0 0 1.5px #4db6ac;\n}\n.turn button:disabled,\n.choices button:disabled {\n  opacity: 0.35;\n  cursor: default;\n}\n.back {\n  align-self: center;\n  height: 44px;\n  padding: 0 20px;\n  font-weight: 600;\n  color: var(--teal2);\n}\ndialog:has(.choices) {\n  width: min(340px, calc(100vw - 24px));\n}\n';

  // src/shared/settings.js
  var isMissing = (value) => value === void 0 || value === null || value === "";
  var asBoolean = (value, fallback) => isMissing(value) ? fallback : value === true || value === "true";
  var asChoice = (value, choices, fallback) => choices.includes(String(value)) ? String(value) : fallback;
  var asInteger = (value, { min, max }, fallback) => {
    const number = Math.round(Number(value));
    if (isMissing(value) || !Number.isFinite(number)) {
      return fallback;
    }
    return Math.max(min, Math.min(max, number));
  };
  var asList = (value) => {
    if (Array.isArray(value)) {
      return value;
    }
    return isMissing(value) ? [] : [value];
  };
  var isSame = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  var setUnlessDefault = (config, key, value, defaultValue) => {
    if (value === void 0 || isSame(value, defaultValue)) {
      delete config[key];
    } else {
      config[key] = value;
    }
  };

  // src/cards/calendar/config.js
  var DEFAULTS = {
    views: ["month"],
    // with more than one there is a switch under the title
    first_view: "month",
    week_style: "list",
    day_style: "hours",
    prayer_times: false,
    // between the hours of today
    holidays: "",
    // a calendar whose days are coloured
    calendars: [],
    // calendars whose days get a dot: "calendar.family" or { entity, color, name }
    day_details: true,
    month_start: "calculated",
    // these four mean the same as on the prayer card
    move_date: 0,
    ask_moon: true,
    spelling: "ramadan",
    hijri: true,
    ramadan: true,
    // colours Ramadan and Eid
    ramadan_style: "days",
    // days: each one coloured | band: one band from the first fast to the last
    upcoming: true,
    upcoming_count: 3,
    upcoming_days: 60,
    event_style: "dots",
    // dots | bars: a bar under the day with a piece for each event
    week_lines: false,
    // a line above every week of the month
    weekday_names: "letter",
    // letter: M | short: Mon, or M in a card without room
    names_style: "plain",
    // plain: small and grey | today: thin, with that of today in blue
    week_start: "auto",
    // auto | monday | sunday | saturday
    weekend: ["saturday", "sunday"],
    soft_weekend: false,
    // the names and dates of these days thin and grey
    weekend_color: "violet",
    // of the band: violet | grey
    highlight_weekend: true,
    // a band behind these days; without it their numbers are in a softer colour
    month_picker: true,
    // a tap on the name of the month
    older_months: true,
    swipe: true,
    color_guide: true
  };
  var DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  var DOT_COLORS = ["#ec6a9c", "#ffb74d", "#64b5f6", "#a5d06a", "#ba8ae0", "#ff8a65"];
  var VIEWS = ["month", "week", "day"];
  var MONDAY = 1;
  var CHOICES = {
    first_view: VIEWS,
    week_style: ["list", "hours"],
    day_style: ["hours", "list"],
    month_start: ["calculated", "saudi", "pakistan"],
    spelling: ["ramadan", "ramzan"],
    ramadan_style: ["days", "band"],
    event_style: ["dots", "bars"],
    weekday_names: ["letter", "short"],
    names_style: ["plain", "today"],
    weekend_color: ["violet", "grey"],
    week_start: ["auto", "monday", "sunday", "saturday"]
  };
  var LIMITS = {
    move_date: { min: -2, max: 2 },
    upcoming_count: { min: 1, max: 8 },
    upcoming_days: { min: 1, max: 366 }
  };
  var HEX_COLOR = /^#[0-9a-f]{3,8}$/i;
  var normalizeCalendars = (value, holidays) => asList(value).map((item) => typeof item === "string" ? { entity: item } : item).filter((item) => typeof item?.entity === "string" && item.entity !== holidays).map(({ entity, name, color }, index) => ({
    entity,
    name: typeof name === "string" ? name : "",
    color: HEX_COLOR.test(color) ? color : DOT_COLORS[index % DOT_COLORS.length]
  }));
  var normalizeViews = (value) => {
    const wanted = asList(value);
    const views = VIEWS.filter((view) => wanted.includes(view));
    return views.length ? views : DEFAULTS.views;
  };
  var normalizeWeekend = (value) => asList(value).map((day) => String(day).toLowerCase()).filter((day) => DAYS.includes(day));
  var normalizeValue = (key, value, fallback) => {
    if (CHOICES[key]) {
      return asChoice(value, CHOICES[key], fallback);
    }
    if (LIMITS[key]) {
      return asInteger(value, LIMITS[key], fallback);
    }
    return typeof fallback === "boolean" ? asBoolean(value, fallback) : value ?? fallback;
  };
  var normalize = (raw) => {
    const config = {};
    for (const [key, fallback] of Object.entries(DEFAULTS)) {
      config[key] = normalizeValue(key, raw?.[key], fallback);
    }
    config.holidays = typeof config.holidays === "string" ? config.holidays : "";
    config.calendars = normalizeCalendars(config.calendars, config.holidays);
    config.weekend = normalizeWeekend(config.weekend);
    config.views = normalizeViews(config.views);
    config.first_view = config.views.includes(config.first_view) ? config.first_view : config.views[0];
    return config;
  };
  var firstDayOfLanguage = (language) => {
    try {
      const locale = new Intl.Locale(language || "en-GB");
      const { firstDay: firstDay2 } = locale.getWeekInfo ? locale.getWeekInfo() : locale.weekInfo;
      return firstDay2 % 7;
    } catch {
      return MONDAY;
    }
  };
  var firstDay = (config, hass) => {
    const locale = hass?.locale || {};
    const chosen = [config.week_start, locale.first_weekday].map((day) => DAYS.indexOf(day));
    return chosen.find((index) => index >= 0) ?? firstDayOfLanguage(locale.language);
  };

  // src/cards/calendar/events.js
  var KEEP = 15 * MIN;
  var AFTER_CHANGE = 5e3;
  var MAX_KEPT = 60;
  var readMoment = (value) => {
    if (value?.date) {
      return { date: keyDay(value.date), isAllDay: true };
    }
    const date = new Date(value?.dateTime ?? NaN);
    return { date: Number.isNaN(Number(date)) ? null : date, isAllDay: false };
  };
  var readEvent = (event, cal) => {
    const start = readMoment(event?.start);
    const end = readMoment(event?.end);
    if (!start.date) {
      return null;
    }
    const first = midnight(start.date);
    const hasLength = end.date && end.date > start.date;
    const last = hasLength ? midnight(new Date(end.date - 1)) : first;
    return {
      cal,
      name: String(event.summary || "").trim() || "Event",
      a: first,
      b: addDays(last, 1),
      start: start.isAllDay ? null : start.date,
      end: start.isAllDay || !hasLength ? null : end.date
    };
  };
  var byTime = (x, y2) => x.a - y2.a || (x.start || 0) - (y2.start || 0);
  var holidayKey = (name) => name.toLowerCase().replace(/\(.*?\)|holidays?|\bday\s*\d\b|\d+(st|nd|rd|th)?/g, "").replace(/[^\p{L}]+/gu, " ").trim();
  var mergeDays = (events) => {
    const merged = [];
    for (const event of events) {
      const same = merged.find(
        (known) => holidayKey(known.name) === holidayKey(event.name) && event.a <= known.b && event.b >= known.a
      );
      if (!same) {
        merged.push({ ...event });
      } else if (event.b > same.b) {
        same.b = event.b;
      }
    }
    return merged;
  };
  var readEvents = (raw, cal, areHolidays) => {
    const list = Array.isArray(raw) ? raw : [];
    const events = list.map((event) => readEvent(event, cal)).filter(Boolean).sort((x, y2) => byTime(x, y2) || x.name.localeCompare(y2.name));
    return areHolidays ? mergeDays(events) : events;
  };
  var EventStore = class {
    constructor(changed) {
      this.changed = changed;
      this.kept = /* @__PURE__ */ new Map();
    }
    // The events known now. Asks again in the background when they are old or the calendar has changed.
    get(hass, { cal, from, to, areHolidays }) {
      const key = [cal, dayKey(from), dayKey(to)].join("|");
      const version2 = hass.states[cal]?.last_updated || "";
      const known = this.kept.get(key);
      if (!known || this._isOld(known, version2)) {
        const entry = { at: Date.now(), version: version2, isAsking: true, events: known?.events || [] };
        this.kept.set(key, entry);
        this._ask(hass, entry, { cal, from, to, areHolidays, isFirst: !known });
        return entry.events;
      }
      return known.events;
    }
    _isOld(entry, version2) {
      const age = Date.now() - entry.at;
      const hasChanged = entry.version !== version2 && age > AFTER_CHANGE;
      return !entry.isAsking && (age < 0 || age > KEEP || hasChanged);
    }
    async _ask(hass, entry, { cal, from, to, areHolidays, isFirst }) {
      const before = JSON.stringify(entry.events);
      const range2 = `start=${encodeURIComponent(from.toISOString())}&end=${encodeURIComponent(to.toISOString())}`;
      try {
        const raw = await hass.callApi("GET", `calendars/${cal}?${range2}`);
        entry.events = readEvents(raw, cal, areHolidays);
      } catch {
      }
      entry.isAsking = false;
      if (this.kept.size > MAX_KEPT) {
        this.kept.delete(this.kept.keys().next().value);
      }
      if (isFirst || JSON.stringify(entry.events) !== before) {
        this.changed();
      }
    }
  };

  // src/shared/measure.js
  var isCut = (element) => element.scrollWidth > element.clientWidth + 1;
  var useShortText = (element) => {
    if (element && element.dataset.s) {
      element.textContent = element.dataset.s;
    }
  };
  var hide = (element) => {
    if (element) {
      element.classList.add("hide");
    }
  };
  var canvas = null;
  var inkOf = (element) => {
    canvas = canvas || document.createElement("canvas").getContext("2d");
    const { fontWeight, fontSize, fontFamily, direction } = getComputedStyle(element);
    canvas.font = `${fontWeight} ${fontSize} ${fontFamily}`;
    canvas.direction = direction;
    const ink = canvas.measureText(element.textContent);
    const mark = document.createElement("span");
    mark.style.cssText = "display:inline-block;width:0;height:0";
    element.prepend(mark);
    const line2 = mark.getBoundingClientRect().bottom;
    mark.remove();
    return { top: line2 - ink.actualBoundingBoxAscent, bottom: line2 + ink.actualBoundingBoxDescent };
  };

  // src/cards/calendar/period-fit.js
  var LINE = 18;
  var ROW = { withHijri: 47, twoLines: 34, lowest: 17 };
  var NAME_ROOM = 15;
  var LOWEST_GRID = 60;
  var BLOCK = { twoLines: 30, usual: 15, lowest: 10 };
  var fitRow = (row) => {
    const lines = [...row.querySelectorAll(".plan-line")];
    const room = Math.max(1, Math.floor(row.clientHeight / LINE));
    lines.slice(room).forEach(hide);
    if (lines.length > room) {
      row.querySelector(".plan-more").textContent = `+${lines.length - room}`;
    }
  };
  var fitWeekList = (card, list) => {
    const height = () => list.firstElementChild.clientHeight;
    if (height() < ROW.lowest) {
      hide(card.querySelector(".ch"));
    }
    list.classList.toggle("no-hijri", height() < ROW.withHijri);
    list.classList.toggle("flat", height() < ROW.twoLines);
    list.querySelectorAll(".plan-row").forEach(fitRow);
  };
  var fitDayList = (card, list) => {
    const items = list.querySelector(".day-items");
    const more = list.querySelector(".day-more");
    const isFull = () => items.scrollHeight > items.clientHeight + 1;
    if (isFull()) {
      hide(list.querySelector(".next-day"));
    }
    const all = [...items.children];
    let hidden = 0;
    while (isFull() && hidden < all.length - 1) {
      hidden++;
      hide(all[all.length - hidden]);
      more.textContent = `+${hidden} more`;
    }
    for (const part of [card.querySelector(".ch"), list.querySelector(".fast-tiles")].filter(Boolean)) {
      if (isFull()) {
        hide(part);
      }
    }
  };
  var thinOut = (names) => {
    let last = -Infinity;
    for (const name of names) {
      const { top } = name.getBoundingClientRect();
      if (top - last < NAME_ROOM) {
        hide(name);
      } else {
        last = top;
      }
    }
  };
  var fitHours = (card, hours) => {
    const grid = hours.querySelector(".hour-grid");
    const parts = [
      hours.querySelector(".fast-tiles"),
      card.querySelector(".ch"),
      hours.querySelector(".all-day")
    ];
    for (const part of parts.filter(Boolean)) {
      if (grid.clientHeight < LOWEST_GRID) {
        hide(part);
      }
    }
    thinOut(hours.querySelectorAll(".hour-names span"));
    thinOut(hours.querySelectorAll(".prayer-line > span"));
    hours.querySelectorAll(".block").forEach((block) => {
      const height = block.clientHeight;
      block.classList.toggle("low", height < BLOCK.twoLines);
      block.classList.toggle("lowest", height < BLOCK.usual);
      const [name, time] = block.children;
      if (time && (isCut(name) || isCut(block))) {
        hide(time);
      }
      if (height < BLOCK.lowest) {
        hide(name);
      }
    });
    hours.querySelectorAll(".heads .date-cell > span").forEach((weekday) => {
      if (weekday.offsetWidth > weekday.parentElement.clientWidth) {
        weekday.textContent = weekday.textContent.slice(0, 1);
      }
    });
  };
  var FITS = { "week-list": fitWeekList, "day-list": fitDayList, hours: fitHours };
  var fitPeriod = (card) => {
    const content = card.querySelector(".period").firstElementChild;
    FITS[content.classList[0]](card, content);
  };

  // src/cards/calendar/fit.js
  var LINE_HEIGHT = 20;
  var LOWEST_WEEK = { withHijri: 28, dateOnly: 18 };
  var BAR = 6;
  var ROOMY_WEEK = 42;
  var fitTitle = (card) => {
    const title = card.querySelector(".tt b");
    const hijri = card.querySelector(".tt small");
    if (hijri && isCut(hijri)) {
      useShortText(hijri);
    }
    if (isCut(title)) {
      title.parentElement.classList.add("plain");
    }
    if (isCut(title)) {
      hide(card.querySelector(".ic"));
    }
    if (isCut(title)) {
      title.classList.add("s");
    }
  };
  var fitTexts = (card) => {
    card.querySelectorAll(".told .t, .cf>[data-s]").forEach((text2) => {
      if (isCut(text2)) {
        useShortText(text2);
      }
    });
    card.querySelectorAll(".f1").forEach((month) => {
      if (month.offsetWidth > month.closest(".dc").clientWidth) {
        month.textContent = month.textContent.slice(0, 3);
      }
    });
  };
  var fitWeekdays = (card) => {
    const names = [...card.querySelectorAll(".dw[data-s]")];
    if (names.some(isCut)) {
      names.forEach(useShortText);
    }
  };
  var fitGuide = (guide) => {
    while (guide.children.length > 1 && isCut(guide)) {
      guide.lastElementChild.remove();
    }
  };
  var fitHeight = (card) => {
    const month = card.querySelector(".mg");
    const lines = card.querySelector(".fs");
    const day = month.querySelector(".dc:not(.om)");
    const hasBars = Boolean(day.querySelector(".event-bar"));
    const isLow = () => {
      const showsHijri = month.matches(".hj:not(.no)");
      const lowest = showsHijri ? LOWEST_WEEK.withHijri : LOWEST_WEEK.dateOnly;
      const needed = hasBars ? lowest + BAR : lowest;
      return card.scrollHeight > card.clientHeight + 1 || day.clientHeight < needed;
    };
    if (isLow()) {
      hide(card.querySelector(".lg"));
    }
    while (lines?.lastElementChild && isLow()) {
      lines.lastElementChild.remove();
      lines.style.height = `${lines.children.length * LINE_HEIGHT}px`;
      if (!lines.children.length) {
        hide(lines);
      }
    }
    if (isLow()) {
      month.classList.add("no");
    }
    if (isLow()) {
      hide(card.querySelector(".ch"));
    }
    month.classList.toggle("low", month.matches(".numbers") && day.clientHeight < ROOMY_WEEK);
  };
  var fit = (card) => {
    fitTitle(card);
    if (card.querySelector(".period")) {
      fitPeriod(card);
      return;
    }
    fitTexts(card);
    fitWeekdays(card);
    const guide = card.querySelector(".lg");
    if (guide) {
      fitGuide(guide);
    }
    fitHeight(card);
  };

  // src/shared/dialog.js
  var sameButton = (a, b) => ["do", "k", "v"].every((name) => a[name] === b[name]);
  var isOutside = (event, element) => {
    const box = element.getBoundingClientRect();
    return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
  };
  var closeButton = (t = english) => `<button type="button" class="dn" data-do="close">${esc(t("done"))}</button>`;
  var doneButton = closeButton();
  var saveError = (error, t = english) => error ? `<p class="no" role="alert">${esc(t("not_saved", { error }))}</p>` : "";
  var Dialog = class {
    error = "";
    t = english;
    static isOpen(root) {
      return Boolean(root.querySelector("dialog[open]"));
    }
    constructor(root, label) {
      root.querySelectorAll("dialog").forEach((closed) => closed.remove());
      this.root = root;
      this.element = document.createElement("dialog");
      this.element.setAttribute("aria-label", label);
      this.element.addEventListener("click", (event) => this._click(event));
      this.element.addEventListener("close", () => this.element.remove());
      root.append(this.element);
    }
    open() {
      this.paint();
      this.element.showModal();
      return this;
    }
    close() {
      this.element.close();
    }
    theme(light) {
      this.element.classList.toggle("lt", light);
    }
    // Not while a field is in use: drawing it again would close the time picker of the device
    redraw() {
      const isTyping = this.root.activeElement?.matches("input");
      if (this.element.isConnected && !isTyping) {
        this.paint();
      }
    }
    // Draws the content; scrolled lists (data-keep) and the button in use stay as they were
    paint() {
      const { element } = this;
      const focused = { ...this.root.activeElement?.dataset };
      const lists = () => [...element.querySelectorAll("[data-keep]")];
      const positions = lists().map((list) => list.scrollTop);
      const { scrollTop } = element;
      element.innerHTML = this.html();
      element.scrollTop = scrollTop;
      lists().forEach((list, index) => {
        list.scrollTop = positions[index] ?? list.scrollTop;
      });
      if (focused.do) {
        const button = [...element.querySelectorAll("button")].find((b) => sameButton(b.dataset, focused));
        button?.focus({ preventScroll: true });
      }
    }
    // Waits for a change to be saved, and says when it was not
    async saving(promise) {
      this.error = "";
      try {
        await promise;
      } catch (error) {
        this.error = error?.message || this.t("no_answer");
        if (this.element.isConnected) {
          this.paint();
        }
      }
    }
    _click(event) {
      event.stopPropagation();
      if (event.target === this.element) {
        if (isOutside(event, this.element)) {
          this.close();
        }
        return;
      }
      const button = event.target.closest("[data-do]");
      if (button?.dataset.do === "close") {
        this.close();
      } else if (button) {
        this.act(button.dataset);
      }
    }
  };

  // src/cards/calendar/month-picker.js
  var YEARS = 12;
  var FIRST_PAGE = 2004;
  var MONTHS = Array.from({ length: 12 }, (_, month) => month);
  var pageOf = (year) => FIRST_PAGE + Math.floor((year - FIRST_PAGE) / YEARS) * YEARS;
  var choice = ({ action, value, label, name = label, isShown: isShown2, isNow, isOff }) => {
    const className = [isShown2 && "shown", isNow && "now"].filter(Boolean).join(" ");
    const current = isShown2 ? 'aria-current="true"' : "";
    return `<button type="button" class="${className}" data-do="${action}" data-v="${value}" aria-label="${esc(name)}" ${current} ${isOff ? "disabled" : ""}>${esc(label)}</button>`;
  };
  var arrow = (step, sign, label, isOff) => `<button type="button" class="arrow" data-do="turn" data-v="${step}" aria-label="${label}" ${isOff ? "disabled" : ""}>${sign}</button>`;
  var MonthPicker = class extends Dialog {
    /**
     * months: { shown, current, earliest, latest }, each the first day of a month.
     * text(date, options): a date in the user's language. choose(month) opens a month on the card.
     */
    constructor(root, months2, text2, choose) {
      super(root, "Go to a month");
      this.months = months2;
      this.text = text2;
      this.choose = choose;
      this.year = months2.shown.getFullYear();
      this.showsYears = false;
    }
    act({ do: action, v: value }) {
      const number = Number(value);
      if (action === "month" || action === "today") {
        this.close();
        this.choose(action === "today" ? this.months.current : new Date(this.year, number, 1));
        return;
      }
      if (action === "turn") {
        this._turnTo(this.year + number * (this.showsYears ? YEARS : 1));
      } else if (action === "years") {
        this.showsYears = !this.showsYears;
      } else if (action === "year") {
        this.year = number;
        this.showsYears = false;
      }
      this.paint();
    }
    // Never to a year in which no month can be opened
    _turnTo(year) {
      const { earliest, latest } = this.months;
      this.year = Math.max(earliest.getFullYear(), Math.min(latest.getFullYear(), year));
    }
    html() {
      const { title, before, after, choices } = this.showsYears ? this._years() : this._months();
      const { earliest, latest } = this.months;
      const label = this.showsYears ? "Show the months" : "Choose a year";
      return `<div class="dh"><span>Go to a month</span>${doneButton}</div>
      <div class="turn">
        ${arrow(-1, "‹", "Earlier", before < earliest)}
        <button type="button" class="year" data-do="years" aria-label="${title}. ${label}">${title}</button>
        ${arrow(1, "›", "Later", after > latest)}
      </div>
      <div class="choices">${choices.map(choice).join("")}</div>
      <button type="button" class="back" data-do="today">Back to today</button>`;
    }
    // before and after: the nearest months that are not on this page
    _months() {
      const { shown, current, earliest, latest } = this.months;
      const choices = MONTHS.map((index) => {
        const month = new Date(this.year, index, 1);
        return {
          action: "month",
          value: index,
          label: this.text(month, { month: "short" }),
          name: this.text(month, { month: "long", year: "numeric" }),
          isShown: Number(month) === Number(shown),
          isNow: Number(month) === Number(current),
          isOff: month < earliest || month > latest
        };
      });
      return {
        title: String(this.year),
        before: new Date(this.year, -1, 1),
        after: new Date(this.year + 1, 0, 1),
        choices
      };
    }
    _years() {
      const { shown, current, earliest, latest } = this.months;
      const first = pageOf(this.year);
      const choices = MONTHS.map((index) => {
        const year = first + index;
        return {
          action: "year",
          value: year,
          label: String(year),
          isShown: year === shown.getFullYear(),
          isNow: year === current.getFullYear(),
          isOff: year < earliest.getFullYear() || year > latest.getFullYear()
        };
      });
      return {
        title: `${first} – ${first + YEARS - 1}`,
        before: new Date(first, -1, 1),
        after: new Date(first + YEARS, 0, 1),
        choices
      };
    }
  };
  var openMonthPicker = (root, months2, text2, choose) => Dialog.isOpen(root) ? null : new MonthPicker(root, months2, text2, choose).open();

  // src/cards/calendar/colors.js
  var TODAY = "#2a6fdb";
  var HOLIDAY = "#4db6ac";
  var FAST = "#9575cd";
  var EID_COLOR = { fitr: "#e0a030", adha: "#2c8a5f" };
  var eventColor = (event, config) => {
    if (event.eid) {
      return EID_COLOR[event.eid];
    }
    if (event.cal === config.holidays) {
      return HOLIDAY;
    }
    return config.calendars.find(({ entity }) => entity === event.cal)?.color;
  };

  // src/cards/calendar/month.js
  var RAMADAN2 = 9;
  var MAX_DOTS = 3;
  var MAX_PIECES = 5;
  var WEEK = 7;
  var SHORT_MONTHS = [
    "Muhr",
    "Safr",
    "Rabi",
    "Rabi",
    "Jumd",
    "Jumd",
    "Rajb",
    "Shab",
    "Ramd",
    "Shaw",
    "Qadh",
    "Hijj"
  ];
  var fastWord = (config) => config.spelling === "ramzan" ? "Roza" : "Fast";
  var shortMonth = (month, spelling) => month === RAMADAN2 && spelling === "ramzan" ? "Ramz" : SHORT_MONTHS[month - 1];
  var gridOf = (month, first) => {
    const lead = (month.getDay() - first + 7) % 7;
    const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return { from: addDays(month, -lead), cells: Math.ceil((lead + length) / 7) * 7, length };
  };
  var kindOf = ({ eid, fast, isHoliday }) => {
    if (eid) {
      return eid.id === "adha" ? "eid adha" : "eid";
    }
    if (fast) {
      return "fast";
    }
    return isHoliday ? "hol" : "";
  };
  var dayLabel = (date, { hijri, eid, fast, events }, { config, text: text2 }) => [
    text2(date, { weekday: "long", day: "numeric", month: "long" }),
    hijri && `${hijri.day} ${monthName(hijri.month, config.spelling)}`,
    eid ? eid.name : fast && `${fastWord(config).toLowerCase()} ${fast}`,
    ...events.filter((event) => !event.eid).map((event) => event.name)
  ].filter(Boolean).join(", ");
  var dotsOf = (events, config) => {
    const colors = events.filter((event) => !event.eid && event.cal !== config.holidays).map((event) => eventColor(event, config));
    return [...new Set(colors.filter(Boolean))].slice(0, MAX_DOTS);
  };
  var piecesOf = (events, config) => events.filter((event) => !event.eid).map((event) => eventColor(event, config)).filter(Boolean).slice(0, MAX_PIECES);
  var emptyDay = { hijri: null, eid: null, fast: 0, events: [] };
  var contentOf = (date, { config, calendar, events }) => ({
    hijri: config.hijri ? calendar.of(date) : null,
    eid: config.ramadan ? calendar.eid(date) : null,
    fast: config.ramadan ? calendar.fast(date) : 0,
    events: events.filter((event) => event.a <= date && event.b > date)
  });
  var isWeekend = (date, config) => config.weekend.includes(DAYS[date.getDay()]);
  var weekendColumns = ({ config, first }) => config.highlight_weekend ? DAYS.map((_, column2) => column2).filter((column2) => config.weekend.includes(DAYS[(first + column2) % 7])) : [];
  var nameMarks = ({ config, first, today, month, current }) => DAYS.map((_, column2) => {
    const day = (first + column2) % 7;
    return {
      isToday: Number(month) === Number(current) && today.getDay() === day,
      isSoft: config.soft_weekend && config.weekend.includes(DAYS[day])
    };
  });
  var bandsOf = (columns) => {
    const bands = [];
    for (const column2 of columns) {
      const last = bands.at(-1);
      if (last && last.from + last.length === column2) {
        last.length += 1;
      } else {
        bands.push({ from: column2, length: 1 });
      }
    }
    return bands;
  };
  var dayModel = (date, situation) => {
    const { config, today, month } = situation;
    const isOutside2 = date.getMonth() !== month.getMonth();
    const content = isOutside2 ? emptyDay : contentOf(date, situation);
    const { hijri, eid, fast, events } = content;
    const isHoliday = Boolean(config.holidays) && events.some((event) => event.cal === config.holidays);
    const isFirst = hijri?.day === 1;
    return {
      key: dayKey(date),
      date: date.getDate(),
      out: isOutside2,
      today: dayDiff(date, today) === 0,
      isSoft: isWeekend(date, config) && (config.soft_weekend || !config.highlight_weekend),
      hijri: hijri && (isFirst ? shortMonth(hijri.month, config.spelling) : String(hijri.day)),
      firstOf: isFirst,
      kind: kindOf({ eid, fast, isHoliday }),
      fast,
      isLastFast: Boolean(fast) && !situation.calendar.fast(addDays(date, 1)),
      dots: config.event_style === "dots" ? dotsOf(events, config) : [],
      pieces: config.event_style === "bars" ? piecesOf(events, config) : [],
      label: dayLabel(date, content, situation)
    };
  };
  var monthDays = (situation) => {
    const { from, cells } = gridOf(situation.month, situation.first);
    return Array.from({ length: cells }, (_, index) => dayModel(addDays(from, index), situation));
  };
  var fastBands = (days) => {
    const weeks = Array.from(
      { length: days.length / WEEK },
      (_, week) => days.slice(week * WEEK, (week + 1) * WEEK)
    );
    return weeks.map((week, index) => {
      const fasts = week.filter((day) => day.fast);
      return {
        week: index,
        from: week.indexOf(fasts[0]),
        length: fasts.length,
        isStart: fasts[0]?.fast === 1,
        isEnd: Boolean(fasts.at(-1)?.isLastFast)
      };
    }).filter(({ length }) => length);
  };
  var hijriTitle = ({ config, calendar, month }, length) => {
    const first = calendar.of(month);
    const last = calendar.of(addDays(month, length - 1));
    if (!config.hijri || !first || !last) {
      return null;
    }
    const name = (hijri) => monthName(hijri.month, config.spelling);
    if (first.month === last.month) {
      return { text: `${name(first)} ${first.year}`, short: name(first) };
    }
    const [a, b] = [first, last].map((hijri) => name(hijri).replace("Dhul ", ""));
    const firstYear = first.year === last.year ? "" : ` ${first.year}`;
    return { text: `${a}${firstYear}, ${b} ${last.year}`, short: `${a}, ${b}` };
  };

  // src/cards/calendar/lines.js
  var RAMADAN3 = 9;
  var RAMADAN_NOTICE = 60;
  var NEAR = 31;
  var inDays = (count) => {
    if (count < 2) {
      return count === 0 ? "today" : "tomorrow";
    }
    if (count < 7) {
      return `in ${count} days`;
    }
    if (count < 14) {
      return "next week";
    }
    return count < 60 ? `in ${Math.round(count / 7)} weeks` : `in ${Math.round(count / 30.4)} months`;
  };
  var shortDate = (date, text2) => text2(date, { weekday: "short", day: "numeric", month: "short" });
  var olderMonth = ({ config, events, month, text: text2 }, length) => {
    const end = addDays(month, length);
    const own = events.filter((event) => event.a < end && event.b > month);
    if (!own.length) {
      return [{ text: "No events in this month", right: "" }];
    }
    return own.map((event) => ({
      color: eventColor(event, config),
      text: event.name,
      right: shortDate(event.a < month ? month : event.a, text2)
    }));
  };
  var fastLine = (fast, { config, calendar, today }) => {
    const { day, length, next } = calendar.of(today);
    const daysToEid = length - day + 1;
    const isMoonNight2 = day === 29 && !next.known && config.ask_moon;
    const eid = `Eid ${daysToEid === 1 ? "tomorrow" : `in ${daysToEid} days`}`;
    return {
      color: FAST,
      text: `${fastWord(config)} ${fast} of ${length}`,
      right: isMoonNight2 ? "Moon tonight" : eid,
      tone: "eid"
    };
  };
  var ramadanComing = ({ config, calendar, today, text: text2 }) => {
    const ramadan = calendar.months.find(({ m, d }) => m === RAMADAN3 && d > today);
    const days = ramadan ? dayDiff(ramadan.d, today) : Infinity;
    if (days > RAMADAN_NOTICE) {
      return null;
    }
    const name = monthName(RAMADAN3, config.spelling);
    const date = text2(ramadan.d, { day: "numeric", month: "short" });
    return {
      color: FAST,
      short: name,
      text: `${name}, ${ramadan.known ? "" : "around "}${date}`,
      right: days === 1 ? "tomorrow" : `in ${days} days`,
      tone: "fast"
    };
  };
  var ramadanLine = (situation) => {
    const { config, calendar, today } = situation;
    if (!config.ramadan) {
      return null;
    }
    const eid = calendar.eid(today);
    if (eid) {
      return {
        color: EID_COLOR[eid.id],
        text: `${eid.name}, day ${eid.day} of 3`,
        right: "",
        tone: "eid"
      };
    }
    const fast = calendar.fast(today);
    return fast ? fastLine(fast, situation) : ramadanComing(situation);
  };
  var isStillAhead = (event, { config, calendar, today, now }) => {
    if (event.b <= today || dayDiff(event.a, today) > config.upcoming_days) {
      return false;
    }
    if (event.eid && config.ramadan) {
      const isMentioned = calendar.eid(today) || calendar.fast(today) && event.eid === "fitr";
      return !isMentioned;
    }
    const endsToday = dayDiff(event.b, today) === 1 && dayDiff(event.a, today) === 0;
    return !(event.start && endsToday && event.start < now);
  };
  var eventLine = (event, { config, today, text: text2, clock }) => {
    const days = Math.max(0, dayDiff(event.a, today));
    const color = eventColor(event, config);
    if (days > NEAR) {
      return { color, text: event.name, right: shortDate(event.a, text2) };
    }
    const date = text2(event.a < today ? today : event.a, { weekday: "short", day: "numeric" });
    const isLaterToday = event.start && dayDiff(event.a, today) === 0;
    return {
      color,
      text: `${date} · ${event.name}`,
      right: isLaterToday ? clock(event.start) : inDays(days)
    };
  };
  var comingUp = (situation) => {
    const { config, events } = situation;
    const own = ramadanLine(situation);
    const isAboutToday = own?.tone === "eid";
    const next = events.filter((event) => isStillAhead(event, situation));
    const takesLine = own && (isAboutToday || config.upcoming_count > 1 || !next.length);
    const lines = next.slice(0, config.upcoming_count - (takesLine ? 1 : 0)).map((event) => eventLine(event, situation));
    if (takesLine) {
      lines.splice(isAboutToday ? 0 : lines.length, 0, own);
    }
    return lines.length ? lines : [{ text: "Nothing coming up", right: "" }];
  };
  var monthLines = (situation, length) => {
    const { config, month, current } = situation;
    if (!config.upcoming) {
      return [];
    }
    const lines = month < current ? olderMonth(situation, length) : comingUp(situation);
    return lines.slice(0, config.upcoming_count);
  };

  // src/cards/calendar/model.js
  var RAMADAN4 = 9;
  var EID_DAYS2 = 3;
  var EID_NAME = /\beid\b|\bfitr\b|\bfitar\b|\badha\b|\bazha\b|\bbakr/i;
  var EIDS = [
    { id: "fitr", month: 10, dayOffset: 0 },
    { id: "adha", month: 12, dayOffset: 9 }
  ];
  var withEids = (events, calendar, from, to, isWanted) => {
    if (!isWanted) {
      return events;
    }
    const eids = [];
    for (const { id, month, dayOffset } of EIDS) {
      for (const { m, d, known } of calendar.months) {
        const a = addDays(d, dayOffset);
        const b = addDays(a, EID_DAYS2);
        if (m === month && a < to && b > from) {
          eids.push({ cal: "", eid: id, name: EID[id], a, b, start: null, known: Boolean(known) });
        }
      }
    }
    const isGuess = (event) => EID_NAME.test(event.name) && eids.some((eid) => Math.abs(dayDiff(event.a, eid.a)) <= 5);
    return [...events.filter((event) => !isGuess(event)), ...eids].sort(byTime);
  };
  var colorGuide = ({ config }, days) => {
    const has = (kind) => days.some((day) => day.kind.startsWith(kind));
    const eid = days.some((day) => day.kind === "eid adha") ? "adha" : "fitr";
    const showsHoliday = config.holidays && (has("hol") || !(has("fast") || has("eid")));
    const mark = config.event_style === "bars" ? "bar" : "dot";
    return [
      ["Today", TODAY],
      has("fast") && [monthName(RAMADAN4, config.spelling), FAST],
      has("eid") && ["Eid", EID_COLOR[eid]],
      showsHoliday && ["Holiday", HOLIDAY],
      ...config.calendars.map(({ label, name, entity, color }) => [label || name || entity, color, mark])
    ].filter(Boolean);
  };
  var moonQuestion = ({ config, calendar, today }, isEvening) => {
    const isWanted = config.ask_moon && (config.hijri || config.ramadan) && isEvening;
    const moon = isWanted ? calendar.moon(today) : null;
    return moon && { ...moon, ...moonWords(moon, config.spelling) };
  };
  var calendarModel = ({ admin = false, evening = false, ...input }) => {
    const { config, today, month, first, text: text2 } = input;
    const situation = { ...input, current: firstOfMonth(today) };
    const { cells, length } = gridOf(month, first);
    const days = monthDays(situation);
    const moon = moonQuestion(situation, evening);
    return {
      title: text2(month, { month: "long", year: "numeric" }),
      hijri: hijriTitle(situation, length),
      days,
      weeks: cells / 7,
      weekend: weekendColumns(situation),
      names: nameMarks(situation),
      fastBands: config.ramadan_style === "band" ? fastBands(days) : [],
      lines: monthLines(situation, length),
      rows: config.upcoming ? config.upcoming_count : 0,
      guide: config.color_guide ? colorGuide(situation, days) : null,
      away: Number(month) !== Number(situation.current),
      back: config.older_months || month > situation.current,
      moon: moon && !moon.answered && admin ? moon : null,
      said: moon?.answered ? { text: moon.text, short: moon.short, change: admin } : null
    };
  };

  // src/cards/calendar/marks.css
  var marks_default = '/* The colour of the weekend, for the month and the week */\n.mg,\n.period {\n  --weekend: color-mix(in srgb, #7986cb 17%, transparent);\n}\n.grey-weekend {\n  --weekend: color-mix(in srgb, var(--c-ink) 7%, transparent);\n}\n.lt .grey-weekend {\n  --weekend: color-mix(in srgb, var(--c-ink) 5%, transparent);\n}\n\n/* The weekend: a soft band behind its days, under their names */\n.mg {\n  position: relative;\n  isolation: isolate;\n}\n.weekend-band {\n  position: absolute;\n  z-index: -1;\n  inset: 0;\n  grid-row: 2 / -1;\n  border-radius: 10px;\n}\n.weekend-band,\n.column.is-weekend:not(.hol, .fast, .eid),\n.plan-row.is-weekend:not(.hol, .fast, .eid) {\n  background-color: var(--weekend);\n}\n\n/* The mouse over a day: a tint over its own colour, and a ring. Not on touch screens, where it would stay after a tap. */\n@media (hover: hover) {\n  button[data-act="day"] {\n    --tint: color-mix(in srgb, var(--c-ink) 11%, transparent);\n    --ring: color-mix(in srgb, #4db6ac 75%, var(--c-ink));\n  }\n  button.dc.today {\n    --tint: rgb(255 255 255 / 14%);\n    --ring: rgb(255 255 255 / 75%);\n  }\n  button[data-act="day"][data-v]:hover {\n    background-image: linear-gradient(var(--tint), var(--tint));\n    box-shadow: inset 0 0 0 1.5px var(--ring);\n  }\n}\n';

  // src/cards/calendar/month-looks.css
  var month_looks_default = "/* The looks of the month: lines between the weeks, bars for the events, and Ramadan as one band. */\n\n/* With lines or bars, only the number of a day is coloured, not its whole place */\n.mg.numbers {\n  gap: 0;\n}\n.numbers .dw {\n  align-self: center;\n  padding: 0;\n}\n.numbers .dc {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n}\n.numbers .dc > span {\n  display: grid;\n  justify-items: center;\n  width: min(34px, 100%);\n  padding: 2px 0;\n  border-radius: 8px;\n}\n.numbers .dc:is(.hol, .fast, .eid, .today) {\n  background-color: transparent;\n}\n.numbers .hol > span {\n  background: color-mix(in srgb, #4db6ac 24%, transparent);\n}\n.numbers .fast > span {\n  background: var(--fast-tint);\n}\n.numbers .eid > span {\n  background: var(--eidb);\n}\n.numbers .dc.today > span {\n  background: #2a6fdb;\n}\n\n/* Lines between the weeks */\n.week-lines .dc {\n  border-top: 1px solid color-mix(in srgb, var(--c-ink) 14%, var(--c-card));\n  border-radius: 0;\n}\n.week-lines .om {\n  opacity: 1;\n}\n.week-lines .om > span {\n  opacity: 0.3;\n}\n.lt .week-lines .om > span {\n  opacity: 0.62;\n}\n.week-lines .weekend-band {\n  border-radius: 0;\n}\n\n/* A bar under the day, with a piece for each event */\n.event-bar {\n  flex: none;\n  display: flex;\n  max-width: calc(100% - 4px);\n  height: 5px;\n  margin-top: 3px;\n  border-radius: 3px;\n  overflow: hidden;\n}\n.event-bar b {\n  flex: 0 1 9px;\n  width: 9px;\n}\n.event-bar b:only-child {\n  flex-basis: 14px;\n}\n.lg i.bar {\n  width: 12px;\n  height: 5px;\n}\n\n/* Ramadan as one band */\n.mg {\n  --fast-tint: color-mix(in srgb, #9575cd 26%, transparent);\n}\n.lt .mg {\n  --fast-tint: color-mix(in srgb, #7e57c2 17%, transparent);\n}\n.fast-band {\n  position: absolute;\n  z-index: -1;\n  inset: 0;\n  background: var(--fast-tint);\n}\n.fast-band.is-start,\n.mg:not(.week-lines) .fast-band {\n  border-start-start-radius: 10px;\n  border-end-start-radius: 10px;\n}\n.fast-band.is-end,\n.mg:not(.week-lines) .fast-band {\n  border-start-end-radius: 10px;\n  border-end-end-radius: 10px;\n}\n.numbers:not(.week-lines) .fast-band {\n  inset: 1px 0;\n}\n.one-band .dc.fast:not(.today),\n.one-band .dc.fast:not(.today) > span {\n  background-color: transparent;\n}\n.one-band .dc.fast:not(.today) {\n  color: var(--c-ink);\n}\n.one-band .dc.fast:not(.today) small {\n  color: var(--fast);\n  font-weight: 500;\n}\n.week-lines.one-band .dc.fast {\n  border-top-color: color-mix(in srgb, #7e57c2 40%, var(--c-card));\n}\n\n/* Low weeks: less room around the number and the bar */\n.low .dc > span {\n  padding: 0;\n}\n.low .event-bar {\n  height: 4px;\n  margin-top: 1px;\n}\n\n/* Thin names of the days, with that of today in blue */\n.mg {\n  --names: 18px;\n  --grey: var(--c-dim);\n  --today-name: #8db8ff;\n}\n.lt .mg {\n  --grey: #6b6e73;\n  --today-name: #1f5fc4;\n}\n.thin-names {\n  --names: 24px;\n}\n.thin-names .dw {\n  align-self: center;\n  justify-self: center;\n  max-width: calc(100% - 4px);\n  margin-inline: 0;\n  padding: 0;\n  font-size: 12px;\n  font-weight: 400;\n  color: var(--c-ink);\n}\n.thin-names .dw.is-today {\n  padding: 2px 4px;\n  border-radius: 6px;\n  font-weight: 600;\n  color: var(--today-name);\n  background: color-mix(in srgb, #2a6fdb 18%, transparent);\n}\n.lt .thin-names .dw.is-today {\n  background: color-mix(in srgb, #2a6fdb 13%, transparent);\n}\n\n/* The weekend steps back: its names and dates are thin and grey */\n.dw.is-soft:not(.is-today) {\n  font-weight: 400;\n  color: var(--grey);\n}\n.soft-weekend .dc:is(.we, .om):not(.today, .hol, .eid) {\n  font-weight: 400;\n}\n.soft-weekend .we:not(.today, .hol, .eid, .fast),\n.soft-weekend .we:not(.today, .hol, .eid, .fast) small:not(.f1) {\n  color: var(--grey);\n}\n";

  // src/cards/calendar/period.css
  var period_default = '/* The switch between month, week and day */\n.views {\n  flex: none;\n  display: flex;\n  gap: 2px;\n  height: 28px;\n  padding: 2px;\n  border-radius: 9px;\n  background: var(--c-tile);\n}\n.views button {\n  position: relative;\n  flex: 1;\n  border-radius: 7px;\n  font-size: 12.5px;\n  font-weight: 500;\n  color: var(--c-dim);\n}\n.views button::after {\n  content: "";\n  position: absolute;\n  inset: -6px 0;\n}\n.views [aria-pressed="true"] {\n  background: color-mix(in srgb, #4db6ac 24%, var(--c-card));\n  color: var(--teal2);\n  font-weight: 600;\n}\n\n/* The week and the day take the room of the month with its lines */\n.period {\n  flex: 1 1 auto;\n  min-height: 0;\n  max-height: 780px;\n  display: flex;\n}\n.period > * {\n  flex: 1;\n  min-width: 0;\n  min-height: 0;\n  display: flex;\n  flex-direction: column;\n}\n.date-cell {\n  display: grid;\n  place-content: center;\n  text-align: center;\n  line-height: 1.12;\n  border-radius: 9px;\n}\n.date-cell span {\n  font-size: 10.5px;\n  font-weight: 600;\n  color: var(--c-dim);\n}\n.date-cell b {\n  font-size: 16px;\n  font-weight: 600;\n}\n.date-cell small {\n  font-size: 9.5px;\n  color: var(--c-dim);\n}\n.date-cell.is-today {\n  background: #2a6fdb;\n  color: #fff;\n}\n.date-cell.is-today * {\n  color: inherit;\n}\n.period :is(.hol, .fast, .eid) .date-cell:not(.is-today) * {\n  color: inherit;\n}\n\n/* The week as a list */\n.week-list {\n  gap: 2px;\n}\n.plan-row {\n  flex: 1 1 0;\n  min-height: 0;\n  width: 100%;\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  padding-right: 8px;\n  border-radius: 9px;\n  text-align: start;\n  overflow: hidden;\n}\n.plan-row + .plan-row:not(.hol, .fast, .eid) {\n  box-shadow: 0 -1px 0 var(--c-line);\n}\n.plan-row:not(.hol, .fast, .eid) {\n  border-radius: 0;\n}\n/* on a coloured day the grey text is a little stronger */\n.plan-row:is(.hol, .fast, .eid) :is(time, .plan-none, .plan-more) {\n  color: color-mix(in srgb, var(--c-dim) 70%, var(--c-ink));\n}\n.plan-row .date-cell {\n  flex: none;\n  align-self: stretch;\n  width: 46px;\n  margin: 1px 0;\n}\n.plan-row.is-past .plan-line,\n.plan-row.is-past .date-cell {\n  opacity: 0.6;\n}\n.lt .plan-row.is-past :is(.plan-line, .date-cell) {\n  opacity: 0.85;\n}\n.no-hijri small {\n  display: none;\n}\n.flat .date-cell {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 4px;\n}\n.flat .date-cell b {\n  font-size: 13px;\n}\n.flat .plan-line {\n  height: 14px;\n  line-height: 14px;\n  font-size: 12px;\n}\n.plan-lines {\n  flex: 1;\n  min-width: 0;\n  overflow: hidden;\n  color: var(--c-ink);\n}\n.plan-line {\n  display: flex;\n  align-items: center;\n  gap: 7px;\n  height: 18px;\n  font-size: 12.5px;\n  white-space: nowrap;\n}\n.plan-line i {\n  flex: none;\n  width: 3px;\n  height: 13px;\n  border-radius: 2px;\n}\n.plan-line time {\n  flex: none;\n  font-size: 11.5px;\n  color: var(--c-dim);\n}\n.plan-line span {\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.plan-none {\n  font-size: 12px;\n  color: var(--c-dim);\n}\n.plan-more {\n  flex: none;\n  font-style: normal;\n  font-size: 11.5px;\n  font-weight: 600;\n  color: var(--c-dim);\n}\n.iftar {\n  flex: none;\n  font-size: 11.5px;\n  font-weight: 600;\n  line-height: 1.25;\n  text-align: end;\n  color: var(--fast);\n}\n.flat .iftar br {\n  display: none;\n}\n\n/* Sehri and Iftar */\n.fast-tiles {\n  flex: none;\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 8px;\n  margin-bottom: 8px;\n}\n.fast-tiles div {\n  padding: 7px 11px;\n  border-radius: 10px;\n  font-size: 11.5px;\n  background: color-mix(in srgb, #9575cd 26%, transparent);\n  color: var(--fast);\n}\n.lt .fast-tiles div {\n  background: color-mix(in srgb, #7e57c2 17%, transparent);\n}\n.fast-tiles b {\n  display: block;\n  font-size: 17px;\n  font-weight: 600;\n  line-height: 1.2;\n}\n\n/* The day as a list */\n.day-items {\n  flex: 1;\n  min-height: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n.day-item {\n  flex: none;\n  width: 100%;\n  height: 46px;\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  padding: 0 11px;\n  border-radius: 10px;\n  text-align: start;\n  background: var(--c-tile);\n}\n.day-item i {\n  flex: none;\n  width: 4px;\n  height: 27px;\n  border-radius: 2px;\n}\n.day-item > span {\n  flex: 1;\n  min-width: 0;\n}\n.day-item b {\n  display: block;\n  font-size: 13.5px;\n  font-weight: 600;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.day-item small {\n  display: block;\n  font-size: 11.5px;\n  font-weight: 400;\n  color: var(--c-dim);\n}\n.day-item em {\n  flex: none;\n  font-style: normal;\n  font-size: 12.5px;\n  font-weight: 600;\n  text-align: end;\n}\n.day-empty {\n  flex: 1;\n  display: grid;\n  place-content: center;\n  font-size: 13.5px;\n  color: var(--c-dim);\n}\n.day-more:not(:empty) {\n  flex: none;\n  padding-top: 4px;\n  font-size: 12px;\n  font-weight: 600;\n  text-align: center;\n  color: var(--c-dim);\n}\n.next-day {\n  flex: none;\n  margin-top: 6px;\n  padding-top: 7px;\n  border-top: 1px solid var(--c-line);\n  font-size: 12px;\n  color: var(--c-dim);\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.next-day b {\n  font-weight: 600;\n  color: var(--c-ink);\n  margin-inline-end: 6px;\n}\n\n/* Between hours */\n.hours {\n  --names: 36px;\n}\n.heads,\n.all-day {\n  flex: none;\n  display: grid;\n  grid-template-columns: var(--names) repeat(var(--days), minmax(0, 1fr));\n  gap: 2px;\n  margin-bottom: 4px;\n}\n.head {\n  width: 100%;\n  border-radius: 9px;\n}\n.head .date-cell {\n  padding: 3px 0;\n}\n.all-day div {\n  display: flex;\n  gap: 4px;\n  min-width: 0;\n}\n.day-bar {\n  min-width: 0;\n  height: 18px;\n  padding: 0 5px;\n  border-radius: 5px;\n  font-size: 10.5px;\n  font-weight: 600;\n  line-height: 18px;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  background: color-mix(in srgb, var(--event) 32%, var(--c-card));\n}\n.one-day .day-bar {\n  height: 22px;\n  padding: 0 8px;\n  font-size: 12px;\n  line-height: 22px;\n}\n.hour-grid {\n  flex: 1;\n  min-height: 0;\n  margin: 7px 0;\n  display: grid;\n  grid-template-columns: var(--names) minmax(0, 1fr);\n}\n.hour-names {\n  position: relative;\n}\n.hour-names span {\n  position: absolute;\n  right: 6px;\n  transform: translateY(-50%);\n  font-size: 9.5px;\n  color: var(--c-dim);\n  white-space: nowrap;\n}\n.columns {\n  position: relative;\n  display: grid;\n  grid-template-columns: repeat(var(--days), minmax(0, 1fr));\n  gap: 2px;\n}\n.columns > hr {\n  position: absolute;\n  left: 0;\n  right: 0;\n  margin: 0;\n  border: 0;\n  border-top: 1px solid var(--c-line);\n  opacity: 0.75;\n}\n.column {\n  position: relative;\n  border-radius: 6px;\n}\n.block {\n  position: absolute;\n  padding: 2px 3px 0 6px;\n  border: solid var(--c-card);\n  border-width: 0 1px 1px 0;\n  border-radius: 5px;\n  font-size: 10px;\n  font-weight: 600;\n  line-height: 1.15;\n  text-align: start;\n  color: var(--c-ink);\n  overflow: hidden;\n  background: linear-gradient(90deg, var(--event) 3px, transparent 3px)\n    color-mix(in srgb, var(--event) 30%, var(--c-card));\n}\nbutton.block {\n  display: flex;\n  align-items: center;\n}\n.block.low {\n  padding-top: 0;\n}\n.one-day .block span,\n.block.low span {\n  min-width: 0;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: clip;\n}\n.block.lowest {\n  font-size: 9px;\n  line-height: 1;\n}\n.one-day .block {\n  padding-left: 10px;\n  border-radius: 7px;\n  font-size: 12.5px;\n}\n.one-day .block.lowest {\n  font-size: 10px;\n}\n\n.block time {\n  flex: none;\n  white-space: nowrap;\n  margin-inline-start: 7px;\n  font-size: 11.5px;\n  font-weight: 400;\n}\n.block.lowest time {\n  font-size: inherit;\n}\n.now-line {\n  position: absolute;\n  z-index: 1;\n  left: -3px;\n  right: 0;\n  height: 2px;\n  margin: 0;\n  border: 0;\n  border-radius: 1px;\n  background: #ef5350;\n  overflow: visible;\n  pointer-events: none;\n}\n.now-line::before {\n  content: "";\n  position: absolute;\n  left: -3px;\n  top: -3px;\n  width: 8px;\n  height: 8px;\n  border-radius: 50%;\n  background: #ef5350;\n}\n.with-prayers .columns {\n  padding-right: 77px;\n}\n.prayer-line {\n  position: absolute;\n  left: 0;\n  right: 77px;\n  border-top: 1px dashed color-mix(in srgb, var(--teal) 60%, transparent);\n}\n.prayer-line > span {\n  position: absolute;\n  top: -7px;\n  left: calc(100% + 4px);\n  font-size: 10px;\n  white-space: nowrap;\n  color: var(--teal);\n}\n@container card (min-width: 480px) {\n  .plan-line {\n    font-size: 13.5px;\n  }\n  .date-cell b {\n    font-size: 17px;\n  }\n  .hours:not(.one-day) .block:not(.lowest) {\n    font-size: 11.5px;\n  }\n}\n@container card (max-width: 260px) {\n  .iftar {\n    display: none;\n  }\n  .heads .date-cell b {\n    font-size: 12px;\n  }\n  .heads .date-cell small {\n    font-size: 8.5px;\n  }\n  .plan-row {\n    gap: 6px;\n  }\n  .plan-row .date-cell {\n    width: 36px;\n  }\n  .hours {\n    --names: 30px;\n  }\n  .one-day .block time {\n    display: none;\n  }\n}\n';

  // src/cards/calendar/period.js
  var startOfWeek = (date, first) => addDays(date, -((date.getDay() - first + 7) % 7));
  var periodOf = (view, date, first) => {
    if (view === "day") {
      return { from: date, last: date };
    }
    if (view === "week") {
      const from = startOfWeek(date, first);
      return { from, last: addDays(from, 6) };
    }
    return { from: firstOfMonth(date), last: addDays(firstOfMonth(date, 1), -1) };
  };
  var nextPeriod = (view, date, first, step) => {
    const { from, last } = periodOf(view, date, first);
    return periodOf(view, step > 0 ? addDays(last, 1) : addDays(from, -1), first);
  };
  var monthsAround = ({ from, last }) => ({
    from: firstOfMonth(from),
    to: addDays(firstOfMonth(last, 1), 1)
    // with the day after, for the list of a day
  });

  // src/cards/calendar/day-plan.js
  var DAY_MINUTES2 = 1440;
  var SHORTEST = 20;
  var partOf = (event, date) => {
    if (!event.start) {
      return null;
    }
    const isRest = event.a < date;
    const from = isRest ? 0 : minutesOf(event.start);
    const endsLater = dayDiff(event.b, date) > 1 || event.end >= addDays(date, 1);
    const end = event.end ? minutesOf(event.end) : from;
    const to = endsLater ? DAY_MINUTES2 : Math.min(DAY_MINUTES2, Math.max(end, from + SHORTEST));
    return to - from >= DAY_MINUTES2 ? null : { from, to, isRest };
  };
  var dayPlan = (date, situation) => {
    const { config, today, text: text2, fastTimes: fastTimes2 } = situation;
    const content = contentOf(date, situation);
    const { hijri, eid, fast, events } = content;
    const isHoliday = Boolean(config.holidays) && events.some(({ cal }) => cal === config.holidays);
    const parts = events.map((event) => ({
      name: event.name,
      cal: event.cal,
      color: eventColor(event, config),
      ...partOf(event, date)
    }));
    return {
      key: dayKey(date),
      date,
      weekday: text2(date, { weekday: "short" }),
      hijri: hijri ? String(hijri.day) : "",
      isToday: dayDiff(date, today) === 0,
      isPast: date < today,
      isWeekend: config.highlight_weekend && isWeekend(date, config),
      kind: kindOf({ eid, fast, isHoliday }),
      fast,
      times: fast ? fastTimes2(date) : null,
      label: dayLabel(date, content, situation),
      allDay: parts.filter(({ from }) => from === void 0),
      timed: parts.filter(({ from }) => from !== void 0)
    };
  };
  var stillToCome = ({ isToday, allDay, timed }, now) => {
    const ahead = isToday ? timed.filter(({ to }) => to > minutesOf(now)) : timed;
    const listed = [...allDay, ...ahead];
    return listed.length ? listed : timed;
  };

  // src/cards/calendar/hours.js
  var HOUR = 60;
  var DAY_MINUTES3 = 1440;
  var USUAL = { from: 8 * HOUR, to: 20 * HOUR };
  var withoutNights = (plans) => plans.map((plan) => ({
    ...plan,
    timed: plan.timed.filter(({ isRest, to }) => !(isRest && to <= USUAL.from))
  }));
  var hoursFor = (plans, moments = []) => {
    const events = plans.flatMap(({ timed }) => timed);
    const from = Math.min(USUAL.from, ...events.map((event) => event.from), ...moments);
    const to = Math.max(USUAL.to, ...events.map((event) => event.to), ...moments);
    return {
      from: Math.floor(from / HOUR) * HOUR,
      to: Math.min(DAY_MINUTES3, Math.ceil(to / HOUR) * HOUR)
    };
  };
  var fullHours = ({ from, to }) => Array.from({ length: (to - from) / HOUR + 1 }, (_, index) => from + index * HOUR);
  var inLanes = (group2) => {
    const ends = [];
    const placed = group2.map((event) => {
      const free = ends.findIndex((end) => end <= event.from);
      const lane = free < 0 ? ends.length : free;
      ends[lane] = event.to;
      return { ...event, lane };
    });
    return placed.map((event) => ({ ...event, lanes: ends.length }));
  };
  var besideEachOther = (events) => {
    const groups = [];
    let end = -1;
    for (const event of [...events].sort((a, b) => a.from - b.from || b.to - a.to)) {
      if (event.from >= end) {
        groups.push([]);
      }
      groups.at(-1).push(event);
      end = Math.max(end, event.to);
    }
    return groups.flatMap(inLanes);
  };

  // src/cards/calendar/period-model.js
  var WEEK2 = 7;
  var PRAYERS = [
    ["fajr", "Fajr"],
    ["dhuhr", "Dhuhr"],
    ["asr", "Asr"],
    ["maghrib", "Maghrib"],
    ["isha", "Isha"]
  ];
  var yearUnlessThis = (date, today) => date.getFullYear() === today.getFullYear() ? {} : { year: "numeric" };
  var titleOf = ({ from, last, today, text: text2 }, isDay) => {
    const year = yearUnlessThis(last, today);
    if (isDay) {
      return text2(from, { weekday: "long", day: "numeric", month: "long", ...year });
    }
    if (from.getMonth() === last.getMonth()) {
      return `${from.getDate()} – ${text2(last, { day: "numeric", month: "long", ...year })}`;
    }
    const short = { day: "numeric", month: "short" };
    return `${text2(from, short)} – ${text2(last, { ...short, ...year })}`;
  };
  var hijriTitle2 = ({ from, last, config, calendar }) => {
    const [first, end] = [from, last].map((date) => calendar.of(date));
    if (!config.hijri || !first || !end) {
      return null;
    }
    const nameOf2 = ({ month }) => monthName(month, config.spelling);
    const isOneDay = Number(from) === Number(last);
    const start = first.month === end.month ? first.day : `${first.day} ${nameOf2(first)}`;
    const short = isOneDay ? `${end.day} ${nameOf2(end)}` : `${start} – ${end.day} ${nameOf2(end)}`;
    return { text: `${short} ${end.year}`, short };
  };
  var prayersOf = ({ config, prayerTimes }, [plan]) => config.prayer_times && plan.isToday ? PRAYERS.filter(([id]) => prayerTimes[id] !== void 0).map(([id, name]) => ({
    name,
    minutes: prayerTimes[id]
  })) : [];
  var hoursModel = (situation, allPlans, isDay) => {
    const plans = isDay ? allPlans : withoutNights(allPlans);
    const prayers = isDay ? prayersOf(situation, plans) : [];
    const range2 = hoursFor(
      plans,
      prayers.map(({ minutes }) => minutes)
    );
    return {
      ...range2,
      hours: fullHours(range2),
      prayers,
      now: minutesOf(situation.now),
      days: plans.map((plan) => ({ ...plan, timed: besideEachOther(plan.timed) }))
    };
  };
  var periodModel = ({ admin = false, evening = false, ...situation }) => {
    const { config, view, from, last, now, away, back } = situation;
    const isDay = view === "day";
    const plans = Array.from(
      { length: isDay ? 1 : WEEK2 },
      (_, index) => dayPlan(addDays(from, index), situation)
    );
    const style = isDay ? config.day_style : config.week_style;
    const next = isDay ? dayPlan(addDays(from, 1), situation) : null;
    const moon = moonQuestion(situation, evening);
    return {
      title: titleOf(situation, isDay),
      hijri: hijriTitle2({ ...situation, from, last }),
      away,
      back,
      isDay,
      plans: plans.map((plan) => ({ ...plan, listed: stillToCome(plan, now) })),
      next,
      grid: style === "hours" ? hoursModel(situation, plans, isDay) : null,
      moon: moon && !moon.answered && admin ? moon : null
    };
  };

  // src/shared/icons.js
  var PATHS = {
    clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3.5 2",
    mosque: "M5 20v-7h14v7M4 20h16M6 13c0-4 6-5 6-8 0 3 6 4 6 8M12 20v-4",
    moon: "M19 14.5A8 8 0 1 1 9.5 5a6.5 6.5 0 0 0 9.5 9.5Z",
    hourglass: "M6 3h12M6 21h12M7 3c0 5 10 6 10 9s-10 4-10 9M17 3c0 5-10 6-10 9s10 4 10 9",
    palette: "M12 4a8 8 0 1 0 0 16c2 0 1-2 1.5-3s6.5 0 6.5-5a8 8 0 0 0-8-8ZM8 11h.01M12 8h.01M16 11h.01",
    calendar: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
    "calendar-check": "M4 6h16v14H4zM4 10.5h16M8 3v4M16 3v4M9 15l2 2 4-4",
    list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
    chevron: "M6 9l6 6 6-6",
    sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5",
    battery: "M7 6h10v15H7zM10 3h4v3M10 12h4M10 16h4",
    car: "M4 16.500v-4l2-1 2-4.500h7l3 4.500 2.500 1v4H4M8 16.500a2 2 0 1 0 .01 0M16.500 16.500a2 2 0 1 0 .01 0",
    globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c3 3 3.500 6 3.500 9s-.5 6-3.500 9c-3-3-3.500-6-3.500-9s.5-6 3.500-9Z",
    pylon: "M9 21 12 3l3 18M6 8h12M8 13h8",
    home: "M4 11 12 4l8 7M6 10v10h12V10",
    bolt: "M13 3 6 13h5l-1 8 7-10h-5l1-8Z",
    bars: "M5 20V10M12 20V4M19 20v-7"
  };
  var icon = (name, className = "") => `<svg class="icon ${className}" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;

  // src/cards/calendar/sheet.js
  var MAX_MOVE = 2;
  var OLDEST = 390;
  var COMING_UP = 5;
  var COMING_DAYS = 60;
  var SHORT_DATE = { weekday: "short", day: "numeric", month: "short" };
  var SOURCE = { answer: "set by you", announced: "announced", "": "expected" };
  var moveButton = (month, day, label, options = "") => `<button type="button" data-do="move" data-k="${month.key}" data-v="${day ? dayKey(day) : ""}" ${options}>${label}</button>`;
  var DaySheet = class extends Dialog {
    /**
     * context(): { config, today, calendar, events, text, clock, admin, names, fastTimes }
     * move({ "1448-9": "2027-02-09" }) keeps changed months.
     */
    constructor(root, day, context, move) {
      super(root, "Day");
      this.day = day;
      this.context = context;
      this.move = move;
    }
    open() {
      super.open();
      const today = this.element.querySelector(".tb .on");
      if (today) {
        const list = today.parentElement;
        list.scrollTop = today.offsetTop - list.offsetTop - 70;
      }
      return this;
    }
    act({ do: action, k: key, v: day }) {
      if (action === "move") {
        this.saving(this.move({ [key]: day }));
        this.paint();
      }
    }
    html() {
      const context = this.context();
      const fast = context.config.ramadan ? context.calendar.fast(this.day) : 0;
      const own = context.events.filter((event) => event.a <= this.day && event.b > this.day);
      return [
        `<div class="dh"><span>${esc(this._title(context))}</span>${doneButton}</div>`,
        saveError(this.error),
        this._hijri(context, fast),
        this._events(context, own) || (fast ? "" : "<p>Nothing on this day</p>"),
        fast ? "" : this._comingUp(context, own)
      ].join("");
    }
    _title({ text: text2, today }) {
      const isThisYear = this.day.getFullYear() === today.getFullYear();
      const year = isThisYear ? {} : { year: "numeric" };
      return text2(this.day, { weekday: "long", day: "numeric", month: "long", ...year });
    }
    // ---- the Hijri date ----
    _hijri(context, fast) {
      const { config, calendar } = context;
      const hijri = calendar.of(this.day);
      if (!hijri || !(config.hijri || fast)) {
        return "";
      }
      const index = calendar.months.findIndex(({ y: y2, m }) => y2 === hijri.year && m === hijri.month);
      const month = calendar.months[index];
      const date = `<div class="big ${fast ? "f" : ""}">${hijri.day} ${esc(monthName(hijri.month, config.spelling))} ${hijri.year}</div>`;
      const canMove = context.admin && config.ask_moon;
      const arrows = canMove ? this._arrows(context, month, calendar.months[index - 1]) : "";
      if (fast) {
        return (config.hijri ? date : "") + this._ramadan(context, { fast, hijri, month, arrows });
      }
      return `${date}<p class="say">${esc(this._sentence(context, hijri, month))}</p>${canMove ? this._correction(month, arrows) : ""}`;
    }
    // "Rajab started on 11 Dec and has 30 days (expected). Shaban starts on 10 Jan."
    _sentence({ config, today, text: text2 }, hijri, month) {
      const { next } = hijri;
      const begins = ({ m, d, known }) => {
        const source = known ? ` (${SOURCE[known]})` : "";
        const date = text2(d, { day: "numeric", month: "short" });
        return `${monthName(m, config.spelling)} ${d > today ? "starts" : "started"} on ${date}${source}`;
      };
      const expected = next.d > today && !next.known ? " (expected)" : "";
      return `${begins(month)} and has ${hijri.length} days${expected}. ${begins(next)}.`;
    }
    _correction(month, arrows) {
      const question = month.known === "answer" ? "You set this month." : "Moon seen on another day?";
      return `<div class="bt"><span>${question}</span>${arrows}</div>`;
    }
    // A month moves at most two days, and stays 29 or 30 days after a month that is known
    _arrows({ today }, month, before) {
      const lengthBefore = before?.known ? dayDiff(month.d, before.d) : 0;
      const isOld = dayDiff(today, month.d) > OLDEST;
      const cannotGoBack = isOld || month.moved <= -MAX_MOVE || lengthBefore === 29;
      const cannotGoOn = isOld || month.moved >= MAX_MOVE || lengthBefore === 30;
      return [
        month.known === "answer" ? moveButton(month, null, "Automatic") : "",
        moveButton(month, addDays(month.d, -1), "Day earlier", cannotGoBack ? "disabled" : ""),
        moveButton(month, addDays(month.d, 1), "Day later", cannotGoOn ? "disabled" : "")
      ].join("");
    }
    // ---- Ramadan ----
    _ramadan(context, { fast, hijri, month, arrows }) {
      const { config, clock, fastTimes: fastTimes2 } = context;
      const word = fastWord(config);
      const times = fastTimes2(this.day);
      const boxes = times ? `<div class="sx"><div>Sehri ends<b>${clock(times.sehri)}</b></div><div>Iftar<b>${clock(times.iftar)}</b></div></div>` : "";
      return [
        boxes,
        `<div class="dh"><span>${word} ${fast} of ${hijri.length}</span></div>`,
        times ? this._timetable(context, { fast, hijri, month, word }) : "",
        arrows ? this._ramadanCorrections(context, { hijri, month, arrows, word: word.toLowerCase() }) : ""
      ].join("");
    }
    _timetable({ today, text: text2, clock, fastTimes: fastTimes2 }, { fast, hijri, month, word }) {
      const row = (index) => {
        const day = addDays(month.d, index);
        const times = fastTimes2(day);
        const past = day < today ? "pa" : "";
        const cells = [
          index + 1,
          esc(text2(day, SHORT_DATE)),
          times ? clock(times.sehri, true) : "–",
          times ? clock(times.iftar, true) : "–"
        ];
        return `<div class="${index + 1 === fast ? "on" : past}">${cells.map((cell) => `<span>${cell}</span>`).join("")}</div>`;
      };
      const rows = Array.from({ length: hijri.length }, (_, index) => row(index));
      return `<div class="tb" data-keep><div class="h"><span>${word}</span><span>Day</span><span>Sehri</span><span>Iftar</span></div>${rows.join("")}</div>`;
    }
    _ramadanCorrections({ text: text2 }, { hijri, month, arrows, word }) {
      const first = `First ${word} ${text2(month.d, SHORT_DATE)}, ${SOURCE[month.known]}`;
      const lengths = [29, 30].map(
        (length) => moveButton(hijri.next, addDays(month.d, length), length, `aria-pressed="${hijri.length === length}"`)
      );
      return `<div class="bt f"><span>${esc(first)}</span>${arrows}</div>
      <div class="bt f"><span>Number of ${word}s</span>${lengths.join("")}</div>`;
    }
    // ---- events ----
    _events({ config, clock, names }, own) {
      const detail = (event) => {
        if (event.start && dayDiff(event.a, this.day) === 0) {
          return clock(event.start);
        }
        return event.eid ? "Eid" : names[event.cal] || "";
      };
      const rows = own.map(
        (event) => `<div class="ev"><i style="background:${eventColor(event, config) || FAST}"></i><span>${esc(event.name)}</span><em>${esc(detail(event))}</em></div>`
      );
      return rows.length ? `<div>${rows.join("")}</div>` : "";
    }
    _comingUp(context, own) {
      const { config, today, events } = context;
      const limit = Math.max(config.upcoming_days, COMING_DAYS);
      const isNext = (event) => event.a > today && dayDiff(event.a, today) <= limit && !own.includes(event);
      const next = config.upcoming ? events.filter(isNext).slice(0, COMING_UP) : [];
      if (!next.length) {
        return "";
      }
      const rows = next.map((event) => this._comingEvent(event, context));
      return `<div class="dh"><i>${icon("calendar-check")}</i><span>Coming up</span></div><div>${rows.join("")}</div>`;
    }
    _comingEvent(event, { today, text: text2, clock }) {
      const hasMoreDays = dayDiff(event.b, event.a) > 1;
      const days = hasMoreDays ? `${text2(event.a, { weekday: "short", day: "numeric" })} – ${text2(addDays(event.b, -1), SHORT_DATE)}` : text2(event.a, { weekday: "long" });
      const time = event.start ? `, ${clock(event.start)}` : "";
      const expected = event.eid && !event.known ? " · expected" : "";
      return `<div class="hr">
      <span>${esc(text2(event.a, { month: "short" }))}<b>${event.a.getDate()}</b></span>
      <span><b>${esc(event.name)}</b><small>${esc(days + time + expected)}</small></span>
      <em>${inDays(dayDiff(event.a, today))}</em>
    </div>`;
    }
  };
  var openDay = (root, day, context, move) => Dialog.isOpen(root) ? null : new DaySheet(root, day, context, move).open();

  // src/cards/calendar/period-view.js
  var MONTH = 268;
  var LINE2 = 20;
  var GUIDE = 15;
  var GAP = 8;
  var heightOf = ({ upcoming, upcoming_count: count, color_guide: hasGuide }) => MONTH + (upcoming ? count * LINE2 + GAP : 0) + (hasGuide ? GUIDE + GAP : 0);
  var percent = (part) => `${(part * 100).toFixed(2)}%`;
  var dayButton = (plan, className, content, { config }, options = "") => config.day_details ? `<button type="button" class="${className}" data-act="day" data-v="${plan.key}" ${options}>${content}</button>` : `<div class="${className}" ${options}>${content}</div>`;
  var dateCell = (plan) => `<span class="date-cell ${plan.isToday ? "is-today" : ""}"><span>${esc(plan.weekday)}</span><b>${plan.date.getDate()}</b>${plan.hijri ? `<small>${plan.hijri}</small>` : ""}</span>`;
  var lineView = (event, plan, clock) => {
    const { from, to, isRest } = event;
    const when = isRest ? `to ${clock(at(plan.date, to))}` : clock(at(plan.date, from ?? 0));
    const time = from === void 0 ? "" : `<time>${when}</time>`;
    return `<span class="plan-line"><i style="background:${event.color}"></i>${time}<span>${esc(event.name)}</span></span>`;
  };
  var rowView = (plan, options) => {
    const { clock, config } = options;
    const nothing = plan.fast ? `${fastWord(config)} ${plan.fast}` : "–";
    const lines = plan.listed.map((event) => lineView(event, plan, clock)).join("");
    const iftar = plan.times ? `<span class="iftar">Iftar<br>${clock(plan.times.iftar)}</span>` : "";
    const content = `${dateCell(plan)}<span class="plan-lines">${lines || `<span class="plan-none">${nothing}</span>`}</span><em class="plan-more"></em>${iftar}`;
    const className = ["plan-row", plan.kind, plan.isPast && "is-past", plan.isWeekend && "is-weekend"].filter(Boolean).join(" ");
    return dayButton(plan, className, content, options, `aria-label="${esc(plan.label)}"`);
  };
  var weekList = ({ plans }, options) => `<div class="week-list">${plans.map((plan) => rowView(plan, options)).join("")}</div>`;
  var fastTiles = ({ times }, { clock }) => times ? `<div class="fast-tiles"><div>Sehri ends<b>${clock(times.sehri)}</b></div><div>Iftar<b>${clock(times.iftar)}</b></div></div>` : "";
  var itemView = (event, plan, options) => {
    const { clock, names } = options;
    const time = (minutes) => clock(at(plan.date, minutes));
    const when = event.from === void 0 ? "All day" : `${time(event.from)}<small>to ${time(event.to)}</small>`;
    const content = `<i style="background:${event.color}"></i><span><b>${esc(event.name)}</b><small>${esc(names[event.cal] || "")}</small></span><em>${when}</em>`;
    return dayButton(plan, "day-item", content, options);
  };
  var nextDay = ({ weekday, date, allDay, timed }) => {
    const names = [...allDay, ...timed].map(({ name }) => name).join(", ");
    return `<div class="next-day"><b>${esc(weekday)} ${date.getDate()}</b> ${esc(names || "Nothing planned")}</div>`;
  };
  var dayList = ({ plans: [plan], next }, options) => {
    const items = [...plan.allDay, ...plan.timed].map((event) => itemView(event, plan, options)).join("");
    return `<div class="day-list">
    ${fastTiles(plan, options)}
    <div class="day-items">${items || '<div class="day-empty">Nothing planned</div>'}</div>
    <div class="day-more"></div>
    ${nextDay(next)}
  </div>`;
  };
  var barView = ({ name, color }) => `<span class="day-bar" style="--event:${color}">${esc(name)}</span>`;
  var allDayRow = ({ days }, isDay) => {
    if (!days.some(({ allDay }) => allDay.length)) {
      return "";
    }
    const cells = days.map(({ allDay }) => {
      const shown = isDay ? allDay : allDay.slice(0, 1);
      return `<div>${shown.map(barView).join("")}</div>`;
    });
    return `<div class="all-day"><span></span>${cells.join("")}</div>`;
  };
  var blockView = (event, plan, { grid, isDay, options }) => {
    const length = grid.to - grid.from;
    const time = (minutes) => options.clock(at(plan.date, minutes));
    const style = [
      `--event:${event.color}`,
      `top:${percent((event.from - grid.from) / length)}`,
      `height:${percent((event.to - event.from) / length)}`,
      `left:${percent(event.lane / event.lanes)}`,
      `width:${percent(1 / event.lanes)}`
    ].join(";");
    const isAlone = isDay && event.lanes === 1;
    const times = isAlone ? `<time>${time(event.from)} – ${time(event.to)}</time>` : "";
    const label = `aria-label="${esc(`${event.name}, ${time(event.from)}`)}"`;
    return dayButton(
      plan,
      "block",
      `<span>${esc(event.name)}</span>${times}`,
      options,
      `style="${style}" ${label}`
    );
  };
  var columnView = (plan, context) => {
    const { grid, isDay } = context;
    const isNowShown = plan.isToday && grid.now >= grid.from && grid.now <= grid.to;
    const top = percent((grid.now - grid.from) / (grid.to - grid.from));
    const now = isNowShown ? `<hr class="now-line" style="top:${top}">` : "";
    const blocks = plan.timed.map((event) => blockView(event, plan, context)).join("");
    const className = isDay ? "" : `${plan.kind} ${plan.isWeekend ? "is-weekend" : ""}`;
    return `<div class="column ${className}">${blocks}${now}</div>`;
  };
  var hourText = (minutes, { date }, clock) => clock(at(date, minutes)).replace(":00 ", " ");
  var hoursView = ({ grid, isDay }, options) => {
    const { from, to, hours, prayers, days } = grid;
    const top = (minutes) => `style="top:${percent((minutes - from) / (to - from))}"`;
    const context = { grid, isDay, options };
    const heads = days.map(
      (plan) => dayButton(plan, `head ${plan.kind}`, dateCell(plan), options, `aria-label="${esc(plan.label)}"`)
    );
    const prayerLines = prayers.map(
      ({ name, minutes }) => `<span class="prayer-line" ${top(minutes)}><span><b>${name}</b> ${options.clock(at(days[0].date, minutes), true)}</span></span>`
    );
    return `<div class="hours ${isDay ? "one-day" : ""} ${prayers.length ? "with-prayers" : ""}" style="--days:${days.length}">
    ${isDay ? fastTiles(days[0], options) : `<div class="heads"><span></span>${heads.join("")}</div>`}
    ${allDayRow(grid, isDay)}
    <div class="hour-grid">
      <div class="hour-names">${hours.map((hour) => `<span ${top(hour)}>${hourText(hour, days[0], options.clock)}</span>`).join("")}</div>
      <div class="columns">
        ${hours.map((hour) => `<hr ${top(hour)}>`).join("")}
        ${prayerLines.join("")}
        ${days.map((plan) => columnView(plan, context)).join("")}
      </div>
    </div>
  </div>`;
  };
  var periodView = (model, options) => {
    const list = model.isDay ? dayList : weekList;
    const content = (model.grid ? hoursView : list)(model, options);
    const className = options.config.weekend_color === "grey" ? "period grey-weekend" : "period";
    return `<div class="${className}" style="flex-basis:${heightOf(options.config)}px">${content}</div>`;
  };

  // src/cards/calendar/view.js
  var LINE_HEIGHT2 = 20;
  var monthButton = (step, label, options = "") => `<button type="button" data-act="month" data-v="${step}" ${options}>${label}</button>`;
  var titleView = ({ title, hijri }, isButton) => {
    const content = `<b>${esc(title)}</b>${hijri ? `<small data-s="${esc(hijri.short)}">${esc(hijri.text)}</small>` : ""}`;
    return isButton ? `<button type="button" class="tt picks" data-act="pick" aria-haspopup="dialog">${content}</button>` : `<span class="tt">${content}</span>`;
  };
  var VIEW_NAMES = { month: "Month", week: "Week", day: "Day" };
  var headerView = (model, { config, view }) => `<div class="ch">
  <span class="ic">${icon("calendar-check")}</span>
  ${titleView(model, config.month_picker)}
  <span class="nav">
    ${model.away ? monthButton(0, "Today", 'class="now"') : ""}
    ${monthButton(-1, "‹", `aria-label="Previous ${view}"${model.back ? "" : " disabled"}`)}
    ${monthButton(1, "›", `aria-label="Next ${view}"`)}
  </span>
</div>`;
  var switchView = ({ config, view }) => {
    if (config.views.length < 2) {
      return "";
    }
    const buttons = config.views.map(
      (name) => `<button type="button" data-act="view" data-v="${name}" aria-pressed="${name === view}">${VIEW_NAMES[name]}</button>`
    );
    return `<div class="views" role="group" aria-label="View">${buttons.join("")}</div>`;
  };
  var dayClasses = (day) => ["dc", day.out && "om", day.isSoft && "we", day.kind, day.today && "today"].filter(Boolean).join(" ");
  var dayView = (day, { day_details: canOpen, event_style: style }) => {
    const hasBars = style === "bars";
    const hijri = day.hijri ? `<small class="${day.firstOf ? "f1" : ""}">${esc(day.hijri)}</small>` : "";
    const dots2 = day.dots.map((color) => `<u style="background:${color}"></u>`).join("");
    const pieces = day.pieces.map((color) => `<b style="background:${color}"></b>`).join("");
    const bar = hasBars ? `<em class="event-bar">${pieces}</em>` : "";
    const content = `<span>${day.date}${hijri}</span>${dots2 ? `<i>${dots2}</i>` : ""}${bar}`;
    const label = `aria-label="${esc(day.label)}"`;
    return canOpen ? `<button type="button" class="${dayClasses(day)}" data-act="day" data-v="${day.key}" ${label}>${content}</button>` : `<div class="${dayClasses(day)}" role="img" ${label}>${content}</div>`;
  };
  var weekdayView = ({ letter, short }, { isToday, isSoft }, { weekday_names: length }) => {
    const className = ["dw", isToday && "is-today", isSoft && "is-soft"].filter(Boolean).join(" ");
    return length === "short" ? `<span class="${className}" data-s="${esc(letter)}">${esc(short)}</span>` : `<span class="${className}">${esc(letter)}</span>`;
  };
  var bandView = ({ from, length }) => `<span class="weekend-band" style="grid-column:${from + 1} / span ${length}"></span>`;
  var fastBandView = ({ week, from, length, isStart, isEnd }) => {
    const className = ["fast-band", isStart && "is-start", isEnd && "is-end"].filter(Boolean).join(" ");
    return `<span class="${className}" style="grid-row:${week + 2} / ${week + 3};grid-column:${from + 1} / span ${length}"></span>`;
  };
  var monthClasses = ({
    names_style: names,
    soft_weekend: isSoft,
    weekend_color: color,
    hijri,
    event_style: style,
    week_lines: hasLines,
    ramadan_style: ramadan
  }) => [
    "mg",
    hijri && "hj",
    (hasLines || style === "bars") && "numbers",
    hasLines && "week-lines",
    ramadan === "band" && "one-band",
    names === "today" && "thin-names",
    isSoft && "soft-weekend",
    color === "grey" && "grey-weekend"
  ].filter(Boolean).join(" ");
  var monthView = ({ days, weeks, weekend, names, fastBands: fastBands2 }, { config, weekdays }) => `<div
  class="${monthClasses(config)}" style="grid-template-rows:var(--names) repeat(${weeks},minmax(0,1fr))">
  ${bandsOf(weekend).map(bandView).join("")}
  ${fastBands2.map(fastBandView).join("")}
  ${weekdays.map((name, column2) => weekdayView(name, names[column2], config)).join("")}
  ${days.map((day) => dayView(day, config)).join("")}
</div>`;
  var lineView2 = ({ color, text: text2, short, right, tone = "" }) => `<div class="cf">${color ? `<i style="background:${color}"></i>` : ""}<span${short ? ` data-s="${esc(short)}"` : ""}>${esc(text2)}</span><em class="${tone}">${esc(right)}</em></div>`;
  var linesView = ({ rows, lines, said }) => {
    if (!rows && !said) {
      return "";
    }
    const answer = said ? `<div class="cf">${toldView(said, said.change)}</div>` : "";
    const height = Math.max(1, rows) * LINE_HEIGHT2;
    return `<div class="fs" style="height:${height}px">${answer}${lines.map(lineView2).join("")}</div>`;
  };
  var guideView = (guide) => {
    const items = guide.map(
      ([name, color, mark = ""]) => `<span><i class="${mark}" style="background:${color}"></i>${esc(name)}</span>`
    );
    return `<div class="lg">${items.join("")}</div>`;
  };
  var calendarView = (model, options) => [
    headerView(model, options),
    switchView(options),
    ...options.view === "month" ? [monthView(model, options), linesView(model), model.guide ? guideView(model.guide) : ""] : [periodView(model, options)],
    model.moon ? askView(model.moon.title) : ""
  ].join("");

  // src/cards/calendar/card.js
  var MAX_MONTHS = 240;
  var DAYS_AHEAD = 400;
  var MARGIN2 = 31;
  var COMING_DAYS2 = 60;
  var SIX_PM = 1080;
  var A_SUNDAY = new Date(2023, 0, 1);
  var HOLIDAY_NAME = /holiday|feiertag|feries/i;
  var calendarsOf = (hass) => Object.keys(hass?.states || {}).filter((id) => id.startsWith("calendar."));
  var readPrayerTimes = (hass) => {
    const sensors = findSensors(hass);
    const read = (id) => parseTime(hass.states[sensors[id]]?.state) ?? void 0;
    return Object.fromEntries(TIMES.map((id) => [id, read(id)]));
  };
  var dateText = (hass) => {
    const language = hass.locale?.language || "en";
    return (date, options) => date.toLocaleDateString(language === "en" ? "en-GB" : language, options);
  };
  var calendarNames = (config, hass) => {
    const nameOf2 = (id) => hass.states[id]?.attributes?.friendly_name || id.replace("calendar.", "");
    const own = config.calendars.map(({ entity, name }) => [entity, name || nameOf2(entity)]);
    return Object.fromEntries([[config.holidays, nameOf2(config.holidays)], ...own]);
  };
  var DayhouseCalendarCard = class extends DayhouseCard {
    static getConfigElement() {
      return document.createElement("dayhouse-calendar-card-editor");
    }
    static getStubConfig(hass) {
      const ids = calendarsOf(hass);
      const holidays = ids.find((id) => HOLIDAY_NAME.test(id));
      const calendars = ids.filter((id) => id !== holidays).slice(0, 3);
      return { ...holidays && { holidays }, ...calendars.length && { calendars } };
    }
    _date = null;
    // a day in the shown month, week or day; null for today
    _chosenView = null;
    // null for the first one
    _events = new EventStore(() => {
      this.draw();
      this._window?.redraw();
    });
    get css() {
      return calendar_default + period_default + marks_default + month_looks_default;
    }
    getCardSize() {
      return 7;
    }
    getGridOptions() {
      return { columns: 12, min_columns: 6, rows: "auto", min_rows: 4 };
    }
    get _view() {
      return this._chosenView || this.config.first_view;
    }
    setConfig(config) {
      this._chosenView = null;
      super.setConfig(config);
    }
    normalize(config) {
      return normalize(config);
    }
    stores(config) {
      return { moon: usesHijri(config) && MOON_KEY };
    }
    fit(card) {
      fit(card);
    }
    built() {
      watchSwipes(
        this.card,
        () => this.config.swipe,
        (direction) => {
          if (this._go(direction)) {
            this.card.querySelector(".mg,.period").classList.add(direction > 0 ? "sl" : "sr");
          }
        }
      );
    }
    render() {
      const { config, hass, _view: view } = this;
      const now = /* @__PURE__ */ new Date();
      const today = midnight(now);
      const first = firstDay(config, hass);
      const date = this._shownDate(today);
      const shown = periodOf(view, date, first);
      const range2 = this._range(view, shown, first);
      const ahead = addDays(today, DAYS_AHEAD);
      const last = range2.to > ahead ? range2.to : ahead;
      const calendar = calendarFor(this, {
        today,
        from: addDays(range2.from < today ? range2.from : today, -MARGIN2),
        to: addDays(last, MARGIN2)
      });
      const { from, to } = range2;
      const events = withEids(this._readEvents(today, from, to), calendar, from, last, config.ramadan);
      const text2 = dateText(hass);
      const clock = makeClock(hass);
      const names = calendarNames(config, hass);
      const labelled = config.calendars.map((item) => ({ ...item, label: names[item.entity] }));
      const prayerTimes = readPrayerTimes(hass);
      const place = placeOf(hass);
      const admin = this.isAdmin;
      this._context = {
        config,
        today,
        calendar,
        events,
        text: text2,
        clock,
        names,
        admin,
        fastTimes: fastTimes({ times: prayerTimes, today, place })
      };
      const makeModel = view === "month" ? calendarModel : periodModel;
      const model = makeModel({
        ...this._context,
        config: { ...config, calendars: labelled },
        now,
        month: firstOfMonth(date),
        first,
        view,
        ...shown,
        prayerTimes,
        away: today < shown.from || today > shown.last,
        back: this._canShow(nextPeriod(view, date, first, -1)),
        evening: minutesOf(now) >= this._sunset(today, prayerTimes, place)
      });
      const weekdays = Array.from({ length: 7 }, (_, index) => {
        const day = addDays(A_SUNDAY, first + index);
        return { letter: text2(day, { weekday: "narrow" }), short: text2(day, { weekday: "short" }) };
      });
      return { html: calendarView(model, { config, view, weekdays, clock, names }), className: "" };
    }
    // The days whose events are needed
    _range(view, shown, first) {
      if (view !== "month") {
        return monthsAround(shown);
      }
      const { from, cells } = gridOf(shown.from, first);
      return { from, to: addDays(from, cells) };
    }
    _shownDate(today) {
      if (this._date && this._date < firstOfMonth(today) && !this.config.older_months) {
        this._date = null;
      }
      return this._date || today;
    }
    _sunset(today, times, place) {
      const calculated = place && sunMinutes(today, place, HORIZON, EVENING);
      return times.maghrib ?? calculated ?? SIX_PM;
    }
    // The events of the shown weeks, and of the days ahead
    _readEvents(today, from, to) {
      const { config, hass } = this;
      const ranges = [{ from, to }];
      if (config.upcoming) {
        ranges.push({ from: today, to: addDays(today, Math.max(config.upcoming_days, COMING_DAYS2) + 1) });
      }
      const ids = [config.holidays, ...config.calendars.map(({ entity }) => entity)];
      const events = /* @__PURE__ */ new Map();
      for (const cal of ids.filter((id) => hass.states[id])) {
        for (const range2 of ranges) {
          for (const event of this._events.get(hass, { cal, ...range2, areHolidays: cal === config.holidays })) {
            events.set([cal, event.name, Number(event.start || event.b)].join("|"), event);
          }
        }
      }
      return [...events.values()].sort(byTime);
    }
    click(button, action) {
      if (action === "month") {
        this._go(Number(button.dataset.v));
      } else if (action === "view") {
        this._chosenView = button.dataset.v;
        this.draw();
      } else if (action === "pick") {
        this._pickMonth();
      } else if (action === "day") {
        this._openDay(keyDay(button.dataset.v));
      } else if (action === "moon") {
        answerMoon(this, this._context.calendar, this._context.today, button.dataset.v);
      }
    }
    _openDay(day) {
      const context = () => {
        this.draw();
        return this._context;
      };
      const move = (months2) => saveMonths(this, this._context.today, months2);
      this.openWindow(openDay(this.shadowRoot, day, context, move), isLight(this.card));
    }
    _pickMonth() {
      const limits = this._limits();
      const months2 = { shown: firstOfMonth(this._date || /* @__PURE__ */ new Date()), ...limits };
      const { text: text2 } = this._context;
      const show = (month) => this._show(Number(month) === Number(limits.current) ? null : month);
      this.openWindow(openMonthPicker(this.shadowRoot, months2, text2, show), isLight(this.card));
    }
    // The months that can be shown
    _limits() {
      const current = firstOfMonth(/* @__PURE__ */ new Date());
      return {
        current,
        earliest: firstOfMonth(current, this.config.older_months ? -MAX_MONTHS : 0),
        latest: firstOfMonth(current, MAX_MONTHS)
      };
    }
    _canShow({ from, last }) {
      const { earliest, latest } = this._limits();
      return last >= earliest && firstOfMonth(from) <= latest;
    }
    // step: -1 or 1 month, week or day, 0 for today. Tells whether something else is shown.
    _go(step) {
      if (!step) {
        return this._show(null);
      }
      const today = midnight(/* @__PURE__ */ new Date());
      const first = firstDay(this.config, this.hass);
      const next = nextPeriod(this._view, this._date || today, first, step);
      if (!this._canShow(next)) {
        return false;
      }
      const hasToday = next.from <= today && next.last >= today;
      const { earliest } = this._limits();
      return this._show(hasToday ? null : new Date(Math.max(next.from, earliest)));
    }
    _show(date) {
      this._date = date;
      this.draw();
      return true;
    }
  };

  // src/shared/editor.css
  var editor_default = ":host {\n  display: block;\n  color: var(--primary-text-color);\n}\n:host([hidden]) {\n  display: none;\n}\n* {\n  box-sizing: border-box;\n}\n.found {\n  display: flex;\n  gap: 10px;\n  align-items: center;\n  padding: 10px 14px;\n  margin-bottom: 12px;\n  border-radius: 12px;\n  font-size: 14px;\n  line-height: 1.4;\n  background: color-mix(in srgb, var(--success-color, #43a047) 14%, transparent);\n}\n.found.no {\n  background: color-mix(in srgb, var(--warning-color, #ffa600) 18%, transparent);\n}\nsection {\n  border: 1px solid var(--divider-color);\n  border-radius: 12px;\n  margin-bottom: 10px;\n}\nsection > button {\n  display: flex;\n  align-items: center;\n  gap: 14px;\n  width: 100%;\n  min-height: 60px;\n  padding: 9px 14px;\n  border: 0;\n  background: none;\n  color: inherit;\n  font: inherit;\n  text-align: start;\n  cursor: pointer;\n  border-radius: 12px;\n}\nsection > button:focus-visible {\n  outline: 2px solid var(--primary-color);\n}\nsection svg {\n  width: 24px;\n  height: 24px;\n  flex: none;\n  fill: none;\n  stroke: var(--secondary-text-color);\n  stroke-width: 2;\n  stroke-linecap: round;\n  stroke-linejoin: round;\n}\nsection .w {\n  flex: 1;\n  min-width: 0;\n}\nsection b {\n  display: block;\n  font-weight: 500;\n}\nsection small {\n  display: block;\n  font-size: 13px;\n  color: var(--secondary-text-color);\n}\nsection .ar {\n  transition: transform 0.15s;\n}\nsection[open] .ar {\n  transform: rotate(180deg);\n}\nsection ha-form {\n  display: block;\n  padding: 4px 14px 16px;\n}\n@media (prefers-reduced-motion: reduce) {\n  section .ar {\n    transition: none;\n  }\n}\n\n.found button {\n  display: block;\n  min-height: 40px;\n  margin-top: 8px;\n  padding: 0 14px;\n  border: 0;\n  border-radius: 20px;\n  background: var(--primary-color);\n  color: var(--text-primary-color, #fff);\n  font: inherit;\n  font-weight: 500;\n  cursor: pointer;\n}\n";

  // src/shared/editor.js
  var loadForm = async () => {
    if (customElements.get("ha-form") || !window.loadCardHelpers) {
      return;
    }
    try {
      const helpers = await window.loadCardHelpers();
      const card = await helpers.createCardElement({ type: "entities", entities: [] });
      await card?.constructor.getConfigElement?.();
    } catch {
    }
  };
  var sectionView = ({ id, icon: name, title }) => `<section data-id="${id}">
    <button type="button" aria-expanded="false">
      ${icon(name)}<span class="w"><b>${esc(title)}</b><small></small></span>${icon("chevron", "ar")}
    </button>
  </section>`;
  var SectionEditor = class extends HTMLElement {
    setConfig(config) {
      this._config = config;
      this.update();
    }
    set hass(hass) {
      this._hass = hass;
      this.update();
    }
    get hass() {
      return this._hass;
    }
    connectedCallback() {
      loadForm();
      this.update();
    }
    _build() {
      const root = this.attachShadow({ mode: "open" });
      const sections = this.sections();
      root.innerHTML = `<style>${editor_default}</style><div class="found" role="status"></div>${sections.map(sectionView).join("")}`;
      this._openId = sections[0].id;
      root.addEventListener("click", (event) => {
        const stripButton = event.target.closest(".found button");
        if (stripButton) {
          this.pressed(stripButton);
          return;
        }
        const section = event.target.closest("section>button")?.parentElement;
        if (section) {
          this._openId = this._openId === section.dataset.id ? null : section.dataset.id;
          this.update();
        }
      });
    }
    update() {
      if (!this._config || !this._hass || !this.isConnected) {
        return;
      }
      if (!this.shadowRoot) {
        this._build();
      }
      const { ok, text: text2 } = this.found(this._hass, this._config);
      const strip = this.shadowRoot.querySelector(".found");
      strip.innerHTML = `<span>${text2}</span>`;
      strip.classList.toggle("no", !ok);
      const data = this.toForm(this._config);
      this.sections().forEach((section) => this._updateSection(section, data));
    }
    _updateSection(section, data) {
      const element = this.shadowRoot.querySelector(`[data-id="${section.id}"]`);
      const isOpen = this._openId === section.id;
      element.toggleAttribute("open", isOpen);
      element.firstElementChild.setAttribute("aria-expanded", isOpen);
      element.querySelector("small").textContent = section.summary(data);
      const form = element.querySelector("ha-form");
      if (!isOpen) {
        form?.remove();
        return;
      }
      this._fill(form || this._addForm(element), section.schema(data, this._hass), data);
    }
    _addForm(element) {
      const form = document.createElement("ha-form");
      form.computeLabel = (field2) => field2.label || "";
      form.computeHelper = (field2) => field2.help || "";
      form.addEventListener("value-changed", (event) => {
        event.stopPropagation();
        this._changed(event.detail.value);
      });
      element.append(form);
      return form;
    }
    // The fields are made again only when they change, so the one in use keeps its focus
    _fill(form, schema, data) {
      form.hass = this._hass;
      form.data = data;
      if (!isSame(form.schema, schema)) {
        form.schema = schema;
      }
    }
    _changed(values) {
      this.change(this.toConfig(values, this._config));
    }
    change(config) {
      if (isSame(config, this._config)) {
        return;
      }
      this._config = config;
      this.update();
      fire(this, "config-changed", { config });
    }
  };

  // src/shared/fields.js
  var asOptions = (choices) => choices.map(([value, label]) => ({ value, label }));
  var field = {
    on: (name, label, help) => ({ name, label, help, selector: { boolean: {} } }),
    text: (name, label, help) => ({ name, label, help, selector: { text: {} } }),
    // choices: [[value, label], …]
    pick: (name, label, choices, help) => ({
      name,
      label,
      help,
      required: true,
      selector: { select: { mode: "dropdown", options: asOptions(choices) } }
    }),
    several: (name, label, choices) => ({
      name,
      label,
      selector: { select: { multiple: true, options: asOptions(choices) } }
    }),
    number: (name, label, { min, max, unit }) => ({
      name,
      label,
      selector: { number: { min, max, step: 1, mode: "box", unit_of_measurement: unit } }
    }),
    minutes: (name, label, max = 90) => field.number(name, label, { min: 0, max, unit: "min" }),
    time: (name, label, help) => ({ name, label, help, selector: { time: { no_second: true } } }),
    // domains: what can be chosen; helpers hold times
    sensor: (name, label, help, domains = ["sensor"]) => ({
      name,
      label,
      help,
      selector: { entity: { domain: domains } }
    }),
    timeSensor: (name, label, help = "") => field.sensor(name, label, help, ["sensor", "input_datetime", "input_text", "time"]),
    sensors: (name, label) => ({
      name,
      label,
      selector: { entity: { domain: "sensor", multiple: true } }
    }),
    calendar: (name, label) => ({ name, label, selector: { entity: { domain: "calendar" } } }),
    calendars: (name, label) => ({
      name,
      label,
      selector: { entity: { domain: "calendar", multiple: true } }
    }),
    // Fields beside each other
    row: (...schema) => ({ type: "grid", name: "", flatten: true, column_min_width: "120px", schema })
  };
  var MONTH_STARTS = [
    ["calculated", "Calculated"],
    ["saudi", "Saudi calendar"],
    ["pakistan", "Pakistan announcements (online)"]
  ];
  var MOVES = [
    ["-2", "−2 days"],
    ["-1", "−1 day"],
    ["0", "No change"],
    ["1", "+1 day"],
    ["2", "+2 days"]
  ];
  var months = (data) => [
    field.pick(
      "month_start",
      "Month start",
      MONTH_STARTS,
      data.month_start === "pakistan" ? "Reads the announced dates from three public websites" : ""
    ),
    field.pick(
      "move_date",
      "Move the date",
      MOVES,
      "+1 day turns 13 Rajab into 14 Rajab. Ramadan and Eid move with it"
    ),
    field.on(
      "ask_moon",
      "Ask on day 29 if the moon was seen",
      "Only admins are asked, before Ramadan, Eid and Dhul Hijjah"
    )
  ];

  // src/cards/calendar/editor-data.js
  var LOOK_AHEAD = [
    ["7", "7 days"],
    ["30", "30 days"],
    ["60", "60 days"],
    ["180", "6 months"],
    ["366", "1 year"]
  ];
  var WEEKEND_DAYS = ["thursday", "friday", "saturday", "sunday"];
  var MONTH_WORDS = {
    calculated: "Calculated",
    saudi: "Saudi calendar",
    pakistan: "Pakistan announcements"
  };
  var capitalize = (word) => word[0].toUpperCase() + word.slice(1);
  var toForm = (raw) => {
    const config = normalize(raw);
    return {
      ...config,
      move_date: String(config.move_date),
      upcoming_days: String(config.upcoming_days),
      calendars: config.calendars.map(({ entity }) => entity)
    };
  };
  var calendarsFromForm = (data, raw) => {
    const known = asList(raw.calendars);
    return (data.calendars || []).filter((id) => id && id !== data.holidays).map((id) => known.find((item) => item?.entity === id) || id);
  };
  var valueFromForm = (key, data, raw) => {
    const value = data[key];
    if (key === "calendars") {
      return calendarsFromForm(data, raw);
    }
    if (typeof DEFAULTS[key] === "number") {
      return value === void 0 || value === "" ? DEFAULTS[key] : Number(value);
    }
    if (key === "views") {
      return normalizeViews(value);
    }
    if (key === "weekend") {
      return value || [];
    }
    return key === "holidays" ? value || "" : value;
  };
  var toConfig = (data, raw) => {
    const config = { ...raw };
    for (const key of Object.keys(DEFAULTS)) {
      setUnlessDefault(config, key, valueFromForm(key, data, raw), DEFAULTS[key]);
    }
    return config;
  };
  var VIEW_CHOICES = [
    ["month", "Month"],
    ["week", "Week"],
    ["day", "Day"]
  ];
  var viewsSchema = (data) => {
    const has = (view) => data.views.includes(view);
    const chosen = VIEW_CHOICES.filter(([view]) => has(view));
    return [
      field.several("views", "Views in the switch under the title", VIEW_CHOICES),
      ...chosen.length > 1 ? [field.pick("first_view", "Opens with", chosen)] : [],
      ...has("week") ? [
        field.pick("week_style", "The week", [
          ["list", "A list of days"],
          ["hours", "With hours"]
        ])
      ] : [],
      ...has("day") ? [
        field.pick("day_style", "The day", [
          ["hours", "With hours"],
          ["list", "A list"]
        ])
      ] : [],
      ...has("day") && data.day_style === "hours" ? [field.on("prayer_times", "Prayer times between the hours of today")] : []
    ];
  };
  var viewsSummary = ({ views }) => {
    const names = VIEW_CHOICES.filter(([view]) => views.includes(view)).map(([, name]) => name);
    return names.length > 1 ? names.join(", ") : `${names[0]} only`;
  };
  var calendarsSchema = () => [
    field.calendar("holidays", "Holidays (colours the day)"),
    field.calendars("calendars", "Other calendars (a dot on the day)"),
    field.on("day_details", "Open a day when tapped")
  ];
  var hijriSchema = (data) => [
    ...months(data),
    field.on("hijri", "Show Hijri dates"),
    field.pick("spelling", "Spelling", [
      ["ramadan", "Ramadan"],
      ["ramzan", "Ramzan"]
    ]),
    field.on("ramadan", `Colour ${capitalize(data.spelling)} and Eid`),
    ...data.ramadan ? [
      field.pick("ramadan_style", `${capitalize(data.spelling)} in the month`, [
        ["days", "Each number"],
        ["band", "One band"]
      ])
    ] : []
  ];
  var upcomingSchema = (data) => {
    const show = field.on("upcoming", "Show what comes next under the month");
    if (!data.upcoming) {
      return [show];
    }
    const isListed = LOOK_AHEAD.some(([days]) => days === data.upcoming_days);
    const own = [data.upcoming_days, `${data.upcoming_days} days`];
    return [
      show,
      field.number("upcoming_count", "How many lines", { min: 1, max: 8 }),
      field.pick("upcoming_days", "Look ahead", isListed ? LOOK_AHEAD : [...LOOK_AHEAD, own])
    ];
  };
  var lookSchema = (data) => [
    field.pick("event_style", "Events in the month", [
      ["dots", "Dots"],
      ["bars", "Colour bars"]
    ]),
    field.on("week_lines", "Lines between the weeks"),
    field.pick("week_start", "Week starts on", [
      ["auto", "Same as Home Assistant"],
      ["monday", "Monday"],
      ["sunday", "Sunday"],
      ["saturday", "Saturday"]
    ]),
    field.pick("weekday_names", "Names of the days", [
      ["letter", "One letter: M"],
      ["short", "Three letters: Mon"]
    ]),
    field.pick("names_style", "Look of these names", [
      ["plain", "Small and grey"],
      ["today", "Thin, with today in blue"]
    ]),
    field.several(
      "weekend",
      "Weekend days",
      WEEKEND_DAYS.map((day) => [day, capitalize(day)])
    ),
    ...data.weekend?.length ? [
      field.on("highlight_weekend", "Highlight the weekend"),
      ...data.highlight_weekend ? [
        field.pick("weekend_color", "Colour of the highlight", [
          ["violet", "Blue-violet"],
          ["grey", "Grey"]
        ])
      ] : [],
      field.on("soft_weekend", "Names and dates of the weekend in grey")
    ] : [],
    field.on("month_picker", "Tap the month name to go to any month or year"),
    field.on("older_months", "Show older months", "Off: the calendar starts at this month"),
    field.on("swipe", "Swipe to change the month, week or day"),
    field.on("color_guide", "Colour guide at the bottom")
  ];
  var countCalendars = (data) => {
    const count = data.calendars.length + (data.holidays ? 1 : 0);
    if (!count) {
      return "None";
    }
    return count === 1 ? "1 calendar" : `${count} calendars`;
  };
  var SECTIONS = [
    { id: "calendars", icon: "calendar", title: "Calendars", summary: countCalendars, schema: calendarsSchema },
    {
      id: "views",
      icon: "clock",
      title: "Month, week and day",
      summary: viewsSummary,
      schema: viewsSchema
    },
    {
      id: "hijri",
      icon: "moon",
      title: "Hijri date and Ramadan",
      summary: (data) => `${MONTH_WORDS[data.month_start]}${data.hijri ? "" : ", dates hidden"}`,
      schema: hijriSchema
    },
    {
      id: "upcoming",
      icon: "list",
      title: "Upcoming",
      summary: (data) => data.upcoming ? `Next ${data.upcoming_count}` : "Off",
      schema: upcomingSchema
    },
    {
      id: "look",
      icon: "palette",
      title: "Look",
      summary: (data) => data.week_start === "auto" ? "Week starts as in Home Assistant" : `Week starts ${capitalize(data.week_start)}`,
      schema: lookSchema
    }
  ];

  // src/cards/calendar/editor.js
  var DayhouseCalendarCardEditor = class extends SectionEditor {
    sections() {
      return SECTIONS;
    }
    toForm(config) {
      return toForm(config);
    }
    toConfig(values, config) {
      return toConfig(values, config);
    }
    found(hass) {
      const count = Object.keys(hass.states).filter((id) => id.startsWith("calendar.")).length;
      if (!count) {
        return { ok: true, text: "No calendars were found. The card works without them." };
      }
      const calendars = count === 1 ? "1 calendar" : `${count} calendars`;
      return { ok: true, text: `Found <b>${calendars}</b>. You can also use the card with none.` };
    }
  };

  // src/shared/power.js
  var KILOWATTS = { W: 1e-3, kW: 1, MW: 1e3 };
  var DISCONNECTED = /^(off|0|false|no|disconnected|off[\s_-]?grid|island(ed)?|not[\s_-]?connected)$/i;
  var UNKNOWN = ["unavailable", "unknown", "", null, void 0];
  var IDLE = 0.02;
  var isActive = (power) => power !== null && Math.abs(power) >= IDLE;
  var isUnknown = (state) => UNKNOWN.includes(state);
  var isDisconnected = (state) => DISCONNECTED.test(state);
  var kilowattsOf = (hass, id) => KILOWATTS[hass.states[id]?.attributes?.unit_of_measurement] ?? KILOWATTS.W;
  var stateOf = (hass, id) => {
    const state = id ? hass.states[id] : null;
    return state && !isUnknown(state.state) ? state : null;
  };
  var readState = stateOf;
  var readNumber = (hass, id) => {
    const value = parseFloat(stateOf(hass, id)?.state);
    return Number.isFinite(value) ? value : null;
  };
  var readPower = (hass, id) => {
    const value = readNumber(hass, id);
    return value === null ? null : value * kilowattsOf(hass, id);
  };
  var powerText = (power) => {
    if (power === null) {
      return "–";
    }
    const size = Math.abs(power);
    if (size < 0.9995) {
      return `${Math.round(size * 1e3)} W`;
    }
    return `${size.toFixed(size < 9.995 ? 2 : 1)} kW`;
  };
  var nameOf = (hass, { entity, name }) => name || hass.states[entity]?.attributes?.friendly_name || entity;

  // src/shared/energy-settings.js
  var ENTITY_ID = /^[a-z_]+\.[a-z0-9_]+$/;
  var PEAK_NOTICE = 30;
  var PEAK_TIMES = ["peak_start", "peak_end"];
  var SHARED_SETTINGS = {
    solar_power: [],
    // one sensor for each group of panels
    battery_level: "",
    battery_power: "",
    battery_invert: false,
    // false: a plus number means the battery is in use
    battery_voltage: "",
    grid_power: "",
    grid_invert: false,
    // false: a plus number means buying
    grid_voltage: "",
    grid_connected: "",
    // off during a power cut
    home_power: "",
    // empty: worked out from the other three
    appliances: [],
    // "sensor.pump_power" or { entity, name }
    peak: false,
    peak_start: "17:00",
    // a time, or a helper that holds one
    peak_end: "21:00"
  };
  var isEntity = (value) => ENTITY_ID.test(value);
  var asEntity = (value) => isEntity(value) ? value : "";
  var asEntities = (value) => asList(value).filter(isEntity);
  var asNamedEntities = (value) => asList(value).map((item) => typeof item === "string" ? { entity: item } : item).filter((item) => isEntity(item?.entity)).map(({ entity, name }) => ({ entity, name: typeof name === "string" ? name : "" }));
  var asPeakTime = (value, fallback) => {
    if (isEntity(value)) {
      return value;
    }
    const minutes = typeof value === "number" ? value : parseTime(value);
    const isTime = asInteger(minutes, { min: 0, max: 1439 }, null) === minutes && minutes !== null;
    return isTime ? hhmm(minutes) : fallback;
  };
  var minutesFrom = (hass, setting) => parseTime(isEntity(setting) ? readState(hass, setting)?.state : setting);
  var peakHours = (config, hass) => {
    const start = minutesFrom(hass, config.peak_start);
    const end = minutesFrom(hass, config.peak_end);
    const isKnown = config.peak && start !== null && end !== null && start !== end;
    return isKnown ? { start, end } : null;
  };
  var readPeak = (config, hass, now) => {
    const hours = peakHours(config, hass);
    if (!hours) {
      return null;
    }
    const minute = minutesOf(now);
    const isNow = isBetween(minute, hours.start, hours.end);
    const minutes = minutesUntil(minute, isNow ? hours.end : hours.start);
    return { ...hours, isNow, isSoon: !isNow && minutes <= PEAK_NOTICE, minutes };
  };
  var nameField = (list, entity) => `${list}|${entity}`;
  var namedToForm = (list, items) => ({
    [list]: items.map(({ entity }) => entity),
    ...Object.fromEntries(items.map(({ entity, name }) => [nameField(list, entity), name]))
  });
  var namedFromForm = (list, data) => asList(data[list]).filter(Boolean).map((entity) => {
    const name = (data[nameField(list, entity)] || "").trim();
    return name ? { entity, name } : entity;
  });
  var sensorField = (key) => `${key}_sensor`;
  var peakTimesToForm = (config) => Object.fromEntries(
    PEAK_TIMES.flatMap((key) => {
      const value = config[key];
      const isSensor = isEntity(value);
      return [
        [key, `${isSensor ? SHARED_SETTINGS[key] : value}:00`],
        [sensorField(key), isSensor ? value : ""]
      ];
    })
  );
  var peakTimeFromForm = (key, data) => asPeakTime(data[sensorField(key)] || data[key], SHARED_SETTINGS[key]);

  // src/shared/energy-dashboard.js
  var MAX_APPLIANCES = 6;
  var powerOf = (source) => source.stat_rate || source.power?.[0]?.stat_rate;
  var settingsFromPreferences = (preferences, states) => {
    const isSensor = (id) => Boolean(id && states[id]);
    const sources = (type) => (preferences?.energy_sources || []).filter((source) => source.type === type);
    const [battery] = sources("battery");
    const [grid] = sources("grid");
    const [home] = sources("home");
    const settings = {
      solar_power: sources("solar").map(powerOf).filter(isSensor),
      battery_level: battery?.stat_soc,
      battery_power: battery && powerOf(battery),
      grid_power: grid && powerOf(grid),
      home_power: home && powerOf(home),
      appliances: (preferences?.device_consumption || []).filter((device) => isSensor(device.stat_rate)).slice(0, MAX_APPLIANCES).map(({ stat_rate: entity, name }) => name ? { entity, name } : entity)
    };
    const isKnown = (value) => Array.isArray(value) ? value.length > 0 : isSensor(value);
    return Object.fromEntries(Object.entries(settings).filter(([, value]) => isKnown(value)));
  };
  var readEnergyDashboard = async (hass) => {
    try {
      const preferences = await hass.callWS({ type: "energy/get_prefs" });
      return settingsFromPreferences(preferences, hass.states);
    } catch {
      return {};
    }
  };
  var statistics = (values) => values.filter(Boolean);
  var metersFromPreferences = (preferences) => {
    const all = preferences?.energy_sources || [];
    const sources = (type) => all.filter((source) => source.type === type);
    const grid = sources("grid").flatMap((source) => {
      const flows = [...source.flow_from || [], ...source.flow_to || []];
      return [source, ...flows];
    });
    return {
      solar: statistics(sources("solar").map((source) => source.stat_energy_from)),
      bought: statistics(grid.map((source) => source.stat_energy_from)),
      sold: statistics(grid.map((source) => source.stat_energy_to)),
      fromBattery: statistics(sources("battery").map((source) => source.stat_energy_from)),
      toBattery: statistics(sources("battery").map((source) => source.stat_energy_to))
    };
  };
  var readMeters = async (hass) => {
    try {
      return metersFromPreferences(await hass.callWS({ type: "energy/get_prefs" }));
    } catch {
      return metersFromPreferences(null);
    }
  };

  // src/shared/find-card.js
  var dashboardPath = () => {
    const [, path2] = location.pathname.split("/");
    return path2 === "lovelace" ? null : path2;
  };
  var findIn = (value, type) => {
    if (!value || typeof value !== "object") {
      return null;
    }
    if (value.type === type) {
      return value;
    }
    for (const part of Object.values(value)) {
      const found = findIn(part, type);
      if (found) {
        return found;
      }
    }
    return null;
  };
  var findCard = async (hass, type) => {
    try {
      const dashboard = await hass.callWS({ type: "lovelace/config", url_path: dashboardPath() });
      return findIn(dashboard, type);
    } catch {
      return null;
    }
  };

  // src/cards/graph/frame.js
  var MARGIN3 = { left: 36, right: 9, axis: 42, top: 12, bottom: 19 };
  var LABEL_WIDTH = 64;
  var HOUR_STEPS = [5, 15, 30, 60, 120, 180, 360];
  var makeFrame = ({ width, height, view, hasAxis }) => {
    const left = MARGIN3.left;
    const right = width - (hasAxis ? MARGIN3.axis : MARGIN3.right);
    const length = view.to - view.from;
    return {
      width,
      height,
      left,
      right,
      top: MARGIN3.top,
      bottom: height - MARGIN3.bottom,
      x: (minute) => left + (minute - view.from) / length * (right - left),
      minuteAt: (x) => view.from + (x - left) / (right - left) * length
    };
  };
  var powerScale = (frame, values, headroom) => {
    const highest = values.reduce((max2, value) => Math.max(max2, value), 0);
    const lowest = values.reduce((min2, value) => Math.min(min2, value), 0);
    const max = Math.max(1, Math.ceil(highest * headroom));
    const min = lowest < 0 ? Math.min(-1, Math.floor(lowest)) : 0;
    const y2 = (value) => frame.top + (max - value) / (max - min) * (frame.bottom - frame.top);
    return { max, min, y: y2 };
  };
  var levelRange = ({ kind, step, minRange }, values) => {
    if (kind === "percent") {
      return { min: 0, max: 100 };
    }
    let min = Math.floor(Math.min(...values) / step) * step;
    let max = Math.ceil(Math.max(...values) / step) * step;
    if (max - min < minRange) {
      min = Math.floor((min + max - minRange) / 2 / step) * step;
      max = min + minRange;
    }
    return { min, max };
  };
  var levelScale = (frame, line2, values) => {
    const { min, max } = levelRange(line2, values);
    const y2 = (value) => frame.top + (max - value) / (max - min) * (frame.bottom - frame.top);
    return { min, max, y: y2 };
  };
  var labelledMinutes = (frame, { from, to }) => {
    const count = Math.max(2, Math.floor((frame.right - frame.left) / LABEL_WIDTH));
    const step = HOUR_STEPS.find((minutes2) => minutes2 >= (to - from) / count) || HOUR_STEPS.at(-1);
    const minutes = [];
    for (let minute = Math.ceil(from / step) * step; minute <= to; minute += step) {
      minutes.push(minute);
    }
    return minutes;
  };

  // src/cards/graph/readings.js
  var DAY_MINUTES4 = 1440;
  var SLOT = 5;
  var convert = (rows, toValue, gaps = []) => {
    const readings = rows.map(([minute, state]) => {
      const value = toValue(state);
      return [Math.max(0, minute), Number.isFinite(value) ? value : null];
    });
    gaps.forEach(({ from }) => readings.push([from, null]));
    return readings.sort((a, b) => a[0] - b[0]);
  };
  var addUp = (parts) => {
    if (parts.length === 1 && parts[0].sign === 1) {
      return parts[0].readings;
    }
    const minutes = [...new Set(parts.flatMap(({ readings }) => readings.map(([minute]) => minute)))];
    const positions = parts.map(() => -1);
    return minutes.sort((a, b) => a - b).map((minute) => {
      const values = parts.map(({ readings, sign }, index) => {
        while (readings[positions[index] + 1]?.[0] <= minute) {
          positions[index]++;
        }
        const value = readings[positions[index]]?.[1];
        return value === void 0 || value === null ? value : value * sign;
      });
      const known = values.filter((value) => value !== void 0);
      const isGap = values.includes(null) || !known.length;
      return [minute, isGap ? null : known.reduce((sum2, value) => sum2 + value, 0)];
    });
  };
  var averageSlots = (readings, end) => {
    const count = Math.ceil(end / SLOT);
    const slots = Array.from({ length: count }, () => ({ area: 0, minutes: 0 }));
    readings.forEach(([from, value], index) => {
      const to = Math.min(end, readings[index + 1]?.[0] ?? end);
      if (value === null) {
        return;
      }
      for (let slot = Math.floor(from / SLOT); slot * SLOT < to; slot++) {
        const minutes = Math.min(to, (slot + 1) * SLOT) - Math.max(from, slot * SLOT);
        if (minutes > 0) {
          slots[slot].area += value * minutes;
          slots[slot].minutes += minutes;
        }
      }
    });
    return slots.map(({ area, minutes }) => minutes ? { average: area / minutes, minutes } : null);
  };
  var energyBetween = (slots, from, to) => {
    const energy = { above: 0, below: 0 };
    slots.slice(Math.floor(from / SLOT), Math.ceil(to / SLOT)).forEach((slot) => {
      if (slot) {
        energy[slot.average >= 0 ? "above" : "below"] += Math.abs(slot.average) * slot.minutes / 60;
      }
    });
    return energy;
  };
  var valueAt = (readings, minute) => {
    let low = 0;
    let high = readings.length;
    while (low < high) {
      const middle = low + high >> 1;
      if (readings[middle][0] <= minute) {
        low = middle + 1;
      } else {
        high = middle;
      }
    }
    return low ? readings[low - 1][1] : null;
  };
  var spansWhere = (rows, test, end) => {
    const spans = [];
    let from = null;
    for (const [minute, state] of rows) {
      const isTrue = test(state);
      if (isTrue && from === null) {
        from = Math.max(0, minute);
      } else if (isTrue === false && from !== null) {
        spans.push({ from, to: minute });
        from = null;
      }
    }
    return from === null ? spans : [...spans, { from, to: end }];
  };
  var mergeSpans = (spans) => {
    const merged = [];
    for (const span2 of [...spans].sort((a, b) => a.from - b.from)) {
      const last = merged.at(-1);
      if (last && span2.from <= last.to) {
        last.to = Math.max(last.to, span2.to);
      } else {
        merged.push({ ...span2 });
      }
    }
    return merged;
  };
  var median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
  var LONGEST_SILENCE = 10;
  var SLOW_SENSORS = 6;
  var LONGEST_POLL = 2;
  var wereAllBad = (events, sensorCount) => {
    const badSensors = /* @__PURE__ */ new Map();
    return events.map(({ minute, sensor, isBad }) => {
      badSensors.set(sensor, isBad);
      return [minute, badSensors.size === sensorCount && [...badSensors.values()].every(Boolean)];
    });
  };
  var findSilences = (minutes, end) => {
    const steps2 = minutes.slice(1).map((minute, index) => minute - minutes[index]);
    const usual = median(steps2.filter((step) => step > 0)) ?? 1;
    const poll = Math.min(LONGEST_POLL, usual);
    const longest = Math.max(LONGEST_SILENCE, usual * SLOW_SENSORS);
    return [...minutes.slice(1), end].map((to, index) => ({ from: minutes[index] + poll, to })).filter(({ from, to }) => to - from + poll > longest);
  };
  var findGaps = (sensors, isUnknown2, end) => {
    const events = sensors.flatMap(
      ({ rows }, sensor) => rows.map(([minute, state]) => ({ minute: Math.max(0, minute), sensor, isBad: isUnknown2(state) }))
    ).sort((a, b) => a.minute - b.minute);
    const unavailable = spansWhere(wereAllBad(events, sensors.length), (isGap) => isGap, end);
    const restless = sensors.filter(({ neverRests }) => neverRests);
    const wasBusy = ({ from }) => restless.some(({ rows }) => Boolean(parseFloat(valueAt(rows, from))));
    const good = events.filter(({ isBad }) => !isBad).map(({ minute }) => minute);
    const silences = good.length ? findSilences(good, end).filter(wasBusy) : [];
    return mergeSpans([...unavailable, ...silences]);
  };

  // src/cards/graph/texts.js
  var kwhText = (value) => `${value.toFixed(value < 99.95 ? 1 : 0)} kWh`;
  var capital = (word) => word[0].toUpperCase() + word.slice(1);
  var lineText = (line2, value) => {
    if (line2.kind === "percent") {
      return `${line2.name.replace(" %", "")} ${value === null ? "–" : `${Math.round(value)}%`}`;
    }
    if (line2.kind === "voltage") {
      return `${line2.name.replace(" V", "")} ${value === null ? "–" : `${value.toFixed(line2.digits)} V`}`;
    }
    if (!line2.words || value === null) {
      return `${line2.name} ${powerText(value)}`;
    }
    if (Math.abs(value) < 1e-3) {
      return `${line2.name} idle`;
    }
    return `${capital(value > 0 ? line2.words.above : line2.words.below)} ${powerText(value)}`;
  };
  var dayTexts = (day, clock) => {
    const time = (minute) => clock(new Date(Number(day) + Math.round(minute) * MIN));
    const end = (minute) => minute >= DAY_MINUTES4 ? "midnight" : time(minute);
    return {
      time,
      hour: (minute) => time(minute).replace(":00 ", " "),
      // "1 PM", but "13:00"
      span: ({ from, to }) => `${time(from)} – ${end(to)}`
    };
  };
  var lengthText = (minutes) => {
    const whole = Math.max(1, Math.round(minutes));
    return whole < 60 ? `${whole} min` : `${Math.floor(whole / 60)}h ${whole % 60}m`;
  };
  var dateText2 = (date, language, options) => date.toLocaleDateString(language, options);
  var sinceMidnight = (day, minute) => (at(day, minute) - day) / MIN;

  // src/cards/graph/svg.js
  var px = (value) => value.toFixed(1);
  var tint = (color, percent3) => `color-mix(in srgb, ${color} ${percent3}%, transparent)`;
  var attributes = (values) => Object.entries(values).filter(([, value]) => value !== void 0 && value !== "").map(([name, value]) => ` ${name}="${typeof value === "number" ? px(value) : value}"`).join("");
  var rect = ({ x, y: y2, width, height, ...rest }) => `<rect${attributes({ x, y: y2, width, height, ...rest })}/>`;
  var line = (x1, y1, x2, y2, className) => `<line${attributes({ x1, y1, x2, y2, class: className })}/>`;
  var path = (d, rest) => d ? `<path d="${d}"${attributes(rest)}/>` : "";
  var text = (content, { x, y: y2, ...rest }) => `<text${attributes({ x, y: y2, ...rest })}>${esc(content)}</text>`;
  var runsOf = (points, toXY) => {
    const runs = [];
    let run = null;
    for (const [minute, value] of points) {
      if (value === null) {
        run = null;
      } else {
        if (!run) {
          run = [];
          runs.push(run);
        }
        run.push(toXY(minute, value));
      }
    }
    return runs;
  };
  var runPath = (run) => `M${run.map(([x, y2]) => `${px(x)},${px(y2)}`).join("L")}`;
  var linePath = (runs) => runs.map(runPath).join("");
  var areaPath = (runs, base) => runs.map((run) => `${runPath(run)}L${px(run.at(-1)[0])},${px(base)}L${px(run[0][0])},${px(base)}Z`).join("");

  // src/cards/graph/bars.js
  var SERIES = [
    { id: "solar", name: "Solar", color: "var(--solar)" },
    { id: "home", name: "Home", color: "var(--home)" },
    { id: "bought", name: "Bought", color: "var(--grid)" },
    { id: "sold", name: "Sold", color: "var(--sold)" }
  ];
  var GRID = ["bought", "sold"];
  var GRID_SHARE = 0.4;
  var SPACE = 14;
  var LABEL_WIDTH2 = { month: 24, year: 26 };
  var availableSeries = (bars) => SERIES.filter(({ id }) => bars.some((bar) => Number.isFinite(bar[id])));
  var sumOf = (bars, id) => bars.reduce((sum2, bar) => sum2 + (bar[id] || 0), 0);
  var roundUp = (value) => {
    const size = 10 ** Math.floor(Math.log10(Math.max(1, value)));
    return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].find((step) => step * size >= value) * size;
  };
  var highestOf = (bars, series) => roundUp(Math.max(1, ...bars.flatMap((bar) => series.map(({ id }) => bar[id] || 0))));
  var axis = (frame, y2, name, { className = "tick", unit = "" } = {}) => {
    const place = { x: frame.left - 6, "text-anchor": "end" };
    return [
      line(frame.left, y2, frame.right, y2, className),
      text(name, { ...place, y: y2 + 3.5 }),
      unit ? text(unit, { ...place, y: y2 + 14.5 }) : ""
    ].join("");
  };
  var column = ({ x, width, y: y2, height, color, id }) => rect({ x, y: y2, width, height: Math.max(0, height), rx: Math.min(2, width / 3), fill: color, "data-bar": id });
  var ZERO = { className: "zero" };
  var powerPart = ({ bars, series, frame, slot, top, bottom }) => {
    const max = highestOf(bars, series);
    const width = slot * 0.72 / series.length;
    const columns = bars.flatMap(
      (bar, index) => series.map(({ id, color }, place) => {
        const height = (bar[id] || 0) / max * (bottom - top);
        const x = frame.left + index * slot + slot * 0.14 + place * width;
        return column({ x, width: width * 0.92, y: bottom - height, height, color, id });
      })
    );
    return axis(frame, top, max, { unit: "kWh" }) + columns.join("") + axis(frame, bottom, 0, ZERO);
  };
  var gridPart = ({ bars, series, frame, slot, top, bottom, hasUnit }) => {
    const [bought, sold] = GRID.map((id) => series.find((item) => item.id === id));
    const max = highestOf(bars, series);
    const parts = (bought ? 1 : 0) + (sold ? 1 : 0);
    const size = (bottom - top) / parts;
    const zero = bought ? top + size : top;
    const columns = bars.flatMap((bar, index) => {
      const place = { x: frame.left + index * slot + slot * 0.18, width: slot * 0.64 };
      return [bought, sold].filter(Boolean).map((item) => {
        const height = (bar[item.id] || 0) / max * size;
        return column({
          ...place,
          y: item === bought ? zero - height : zero,
          height,
          color: item.color,
          id: item.id
        });
      });
    });
    return [
      bought ? axis(frame, top, max, { unit: hasUnit ? "kWh" : "" }) : "",
      ...columns,
      sold ? axis(frame, bottom, max) : "",
      axis(frame, zero, 0, ZERO)
    ].join("");
  };
  var labels = ({ bars, level, frame, slot, language }) => {
    const every = Math.ceil(LABEL_WIDTH2[level] / slot);
    return bars.map(({ from }, index) => {
      const month = slot < LABEL_WIDTH2.year ? "narrow" : "short";
      const name = level === "month" ? String(from.getDate()) : dateText2(from, language, { month });
      const isLabelled = level === "year" || index % every === 0;
      const x = frame.left + (index + 0.5) * slot;
      return isLabelled ? text(name, { x, y: frame.height - 4, "text-anchor": "middle" }) : "";
    }).join("");
  };
  var drawBars = ({ size, bars, level, status, hidden, language, now }) => {
    const frame = makeFrame({ ...size, view: { from: 0, to: 1 }, hasAxis: false });
    const slot = (frame.right - frame.left) / bars.length;
    const shown = availableSeries(bars).filter(({ id }) => !hidden.includes(id));
    if (!bars.length || !shown.length) {
      const message = { loading: "Loading…", failed: "Home Assistant did not give the statistics" }[status];
      const place = { x: size.width / 2, y: size.height / 2, "text-anchor": "middle", class: "message" };
      return { html: text(message || "Nothing to show", place), frame, slot };
    }
    const grid = shown.filter(({ id }) => GRID.includes(id));
    const power = shown.filter(({ id }) => !GRID.includes(id));
    const height = frame.bottom - frame.top;
    const hasBoth = grid.length > 0 && power.length > 0;
    const middle = frame.top + height * (1 - GRID_SHARE);
    const part = { bars, frame, slot };
    const touch = bars.map(
      ({ from }, index) => from <= now ? rect({
        x: frame.left + index * slot,
        y: 0,
        width: slot,
        height: frame.height,
        class: "column",
        "data-act": "open",
        "data-v": String(index)
      }) : ""
    ).join("");
    const html = [
      power.length ? powerPart({ ...part, series: power, top: frame.top, bottom: hasBoth ? middle : frame.bottom }) : "",
      grid.length ? gridPart({
        ...part,
        series: grid,
        top: hasBoth ? middle + SPACE : frame.top,
        bottom: frame.bottom,
        hasUnit: !hasBoth
      }) : "",
      labels({ bars, level, frame, slot, language }),
      touch
    ].join("");
    return { html, frame, slot };
  };

  // src/cards/graph/choices.js
  var STORAGE = "dayhouse-graph";
  var OPTIONS = ["peak", "power_cuts", "data_gaps", "highest", "sun_path", "slider", "every_reading"];
  var startOf = (config) => ({
    chips: config.lines,
    // lines with a button over the graph
    hidden: [],
    // of those, the ones switched off for now
    ...Object.fromEntries(OPTIONS.map((name) => [name, config[name]]))
  });
  var readAll2 = () => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE)) || {};
    } catch {
      return {};
    }
  };
  var Choices = class {
    constructor(config) {
      this.start = startOf(config);
      this.name = `${config.title}|${JSON.stringify(this.start)}`;
      this.isKept = config.remember;
      this.values = { ...this.start, ...this.isKept ? readAll2()[this.name] : null };
    }
    change(values) {
      this.values = { ...this.values, ...values };
      this._keep();
    }
    reset() {
      this.values = this.start;
      this._keep();
    }
    _keep() {
      if (!this.isKept) {
        return;
      }
      const all = readAll2();
      if (this.values === this.start) {
        delete all[this.name];
      } else {
        all[this.name] = this.values;
      }
      try {
        localStorage.setItem(STORAGE, JSON.stringify(all));
      } catch {
      }
    }
    isShown(id) {
      return this.values.chips.includes(id) && !this.values.hidden.includes(id);
    }
    // A button over the graph: hides its line and shows it again, but stays
    toggleLine(id) {
      const { hidden } = this.values;
      this.change({ hidden: hidden.includes(id) ? hidden.filter((other) => other !== id) : [...hidden, id] });
    }
    // A switch in the window: adds the button with its line, or takes both away
    toggleChip(id) {
      const { chips, hidden } = this.values;
      const others = (ids) => ids.filter((other) => other !== id);
      this.change({ chips: this.isShown(id) ? others(chips) : [...others(chips), id], hidden: others(hidden) });
    }
  };

  // src/cards/graph/config.js
  var DEFAULTS2 = {
    ...SHARED_SETTINGS,
    lines: ["solar", "home"],
    // shown at first; an appliance is named by its sensor
    remember: true,
    // each person's choice of lines, on their device
    power_cuts: true,
    // shading
    data_gaps: true,
    slider: true,
    // zoom
    range_buttons: true,
    pinch: true,
    every_reading: 3,
    // hours; zoomed in this far, every reading is drawn instead of averages. 0: never
    past_days: true,
    bars: true,
    // days and months as bars
    title: "Today",
    highest: true,
    sun_path: false,
    totals: true
  };
  var LINE_IDS = ["solar", "home", "battery", "grid", "level", "voltage", "grid_voltage"];
  var DAY_HOURS = { min: 0, max: 24 };
  var normalizeValue2 = (key, value, fallback) => {
    if (key === "appliances") {
      return asNamedEntities(value);
    }
    if (key === "lines") {
      return value === void 0 ? fallback : asList(value).filter((id) => LINE_IDS.includes(id) || isEntity(id));
    }
    if (PEAK_TIMES.includes(key)) {
      return asPeakTime(value, fallback);
    }
    if (key === "title") {
      return value === void 0 || value === null ? fallback : String(value);
    }
    if (key === "every_reading") {
      return asInteger(value, DAY_HOURS, fallback);
    }
    if (typeof fallback === "boolean") {
      return asBoolean(value, fallback);
    }
    return Array.isArray(fallback) ? asEntities(value) : asEntity(value);
  };
  var normalize2 = (raw) => Object.fromEntries(
    Object.entries(DEFAULTS2).map(([key, fallback]) => [key, normalizeValue2(key, raw?.[key], fallback)])
  );

  // src/cards/graph/cursor.js
  var CUT_COLOR = "var(--c-dim)";
  var GAP_COLOR = "var(--gap)";
  var nearestReading = (lines, minute, { from, to }, end) => {
    const last = Math.min(to, end);
    let nearest = null;
    for (const { readings } of lines) {
      for (const [time, value] of readings) {
        const isCloser = nearest === null || Math.abs(time - minute) < Math.abs(nearest - minute);
        if (value !== null && time >= from && time <= last && isCloser) {
          nearest = time;
        }
      }
    }
    return nearest;
  };
  var covers = (minute, length) => (span2) => span2.from < minute + length && span2.to > minute;
  var readDay = (scene, { frame, drawn }, wanted) => {
    const { model, view, texts, isFine, options } = scene;
    const minuteInView = Math.max(view.from, Math.min(view.to, model.end - 0.01, wanted));
    const lines = drawn.map(({ line: line2 }) => line2);
    const slot = Math.floor(minuteInView / SLOT);
    const reading = isFine ? nearestReading(lines, minuteInView, view, model.end) : null;
    const minute = reading ?? (slot + 0.5) * SLOT;
    if (!lines.length || minuteInView > model.end) {
      return null;
    }
    const isAt = reading === null ? covers(slot * SLOT, SLOT) : covers(reading, 1e-3);
    const valueOf2 = (line2) => reading === null ? line2.slots[slot]?.average ?? null : valueAt(line2.readings, reading);
    const values = drawn.map(({ line: line2, scale }) => ({ line: line2, scale, value: valueOf2(line2) })).filter(({ line: line2, value }) => value !== null || !line2.isAppliance);
    const gap = options.data_gaps ? model.gaps.find(isAt) : null;
    const isCut2 = options.power_cuts && model.cuts.some(isAt);
    const isKnown = values.some(({ value }) => value !== null);
    const rows = [
      ...isCut2 ? [{ color: CUT_COLOR, text: "Power cut" }] : [],
      ...gap ? [{ color: GAP_COLOR, text: `No data ${texts.span(gap)}` }] : [],
      ...isKnown || !gap ? values.map(({ line: line2, value }) => ({ color: line2.color, text: lineText(line2, value) })) : []
    ];
    const dots2 = values.filter(({ value }) => value !== null).map(({ line: line2, scale, value }) => ({ x: frame.x(minute), y: scale.y(value), color: line2.color }));
    const title = reading === null ? texts.span({ from: slot * SLOT, to: (slot + 1) * SLOT }) : texts.time(reading);
    return { minute, x: frame.x(minute), title, rows, dots: dots2 };
  };

  // src/cards/graph/day-model.js
  var CUT_VOLTAGE = 50;
  var valueOf = (line2, hass, sensor) => {
    const factor = line2.kind === "power" ? kilowattsOf(hass, sensor) : 1;
    return (state) => {
      const value = parseFloat(state) * factor;
      const isTooLow = line2.least !== void 0 && value < line2.least;
      return isTooLow ? null : value;
    };
  };
  var finish = (line2, readings) => {
    if (line2.neverNegative) {
      return readings.map(([minute, value]) => [minute, value === null ? null : Math.max(0, value)]);
    }
    if (line2.isAppliance) {
      return readings.map(([minute, value]) => [minute, value > IDLE ? value : null]);
    }
    return readings;
  };
  var lineReadings = (line2, { rows, hass, gaps }) => {
    const parts = line2.parts.filter(({ id }) => rows[id]?.length).map(({ id, sign }) => ({ sign, readings: convert(rows[id], valueOf(line2, hass, id), gaps) }));
    return parts.length ? finish(line2, addUp(parts)) : [];
  };
  var findCuts = (config, rows, end) => {
    const connected = rows[config.grid_connected];
    if (connected?.length) {
      return spansWhere(connected, (state) => isUnknown(state) ? null : isDisconnected(state), end);
    }
    const isLow = (state) => isUnknown(state) ? null : parseFloat(state) < CUT_VOLTAGE;
    return spansWhere(rows[config.grid_voltage] || [], isLow, end);
  };
  var RESTLESS = ["home", "battery", "grid"];
  var watchedSensors = (config, lines, rows) => {
    const ids = (chosen) => [...new Set(chosen.flatMap(({ parts }) => parts.map(({ id }) => id)))];
    const restless = ids(lines.filter(({ id }) => RESTLESS.includes(id)));
    return ids(lines.filter(({ isAppliance }) => !isAppliance)).filter((id) => rows[id]?.length).map((id) => ({
      rows: rows[id],
      neverRests: restless.includes(id) && !config.solar_power.includes(id)
    }));
  };
  var buildDay = ({ config, hass, lines, history, end }) => {
    const { rows, isHourly } = history;
    const gaps = isHourly ? [] : findGaps(watchedSensors(config, lines, rows), isUnknown, end);
    return {
      end,
      gaps,
      isHourly,
      cuts: findCuts(config, rows, end),
      lines: lines.map((line2) => {
        const readings = lineReadings(line2, { rows, hass, gaps });
        return { ...line2, readings, slots: averageSlots(readings, end) };
      })
    };
  };

  // src/cards/graph/lines.js
  var APPLIANCE_COLORS = ["#4db6ac", "#ffd54f", "#f48fb1", "#90a4ae", "#a1887f", "#7986cb"];
  var powerLines = (config) => {
    const batterySign = config.battery_invert ? 1 : -1;
    const gridSign = config.grid_invert ? -1 : 1;
    const solar = config.solar_power.map((id) => ({ id, sign: 1 }));
    const battery = config.battery_power ? [{ id: config.battery_power, sign: batterySign }] : [];
    const grid = config.grid_power ? [{ id: config.grid_power, sign: gridSign }] : [];
    const workedOut = [...solar, ...grid, ...battery.map(({ id, sign }) => ({ id, sign: -sign }))];
    const home = config.home_power ? [{ id: config.home_power, sign: 1 }] : workedOut;
    return [
      { id: "solar", name: "Solar", parts: solar, fill: 0.3, width: 2 },
      { id: "home", name: "Home", parts: home, fill: 0, width: 2, neverNegative: true },
      {
        id: "battery",
        name: "Battery",
        parts: battery,
        fill: 0.22,
        width: 1.5,
        words: { above: "charging", below: "in use" }
      },
      {
        id: "grid",
        name: "Grid",
        parts: grid,
        fill: 0.26,
        width: 1.5,
        words: { above: "buying", below: "selling" }
      }
    ];
  };
  var levelLines = (config) => [
    { id: "level", name: "Battery %", sensor: config.battery_level, kind: "percent", width: 2, dash: "6 4" },
    {
      id: "voltage",
      name: "Battery V",
      sensor: config.battery_voltage,
      kind: "voltage",
      width: 2,
      dash: "1.5 3",
      digits: 1,
      least: 1,
      step: 1,
      minRange: 4
    },
    {
      id: "grid_voltage",
      name: "Grid V",
      sensor: config.grid_voltage,
      kind: "voltage",
      width: 1.5,
      digits: 0,
      least: 50,
      // less than this is a power cut
      step: 10,
      minRange: 40
    }
  ];
  var availableLines = (config, hass) => {
    const isThere2 = ({ id }) => Boolean(hass.states[id]);
    const power = powerLines(config).map((line2) => ({ ...line2, kind: "power" }));
    const levels = levelLines(config).map((line2) => ({ ...line2, parts: [{ id: line2.sensor, sign: 1 }] }));
    const own = [...power, ...levels].map((line2) => ({
      ...line2,
      color: `var(--${line2.id.replace("_", "-")})`
    }));
    const appliances = config.appliances.map((appliance, index) => ({
      id: appliance.entity,
      name: nameOf(hass, appliance),
      kind: "power",
      parts: [{ id: appliance.entity, sign: 1 }],
      color: APPLIANCE_COLORS[index % APPLIANCE_COLORS.length],
      fill: 0.38,
      width: 1.5,
      isAppliance: true
      // drawn only while it uses power
    }));
    return [...own, ...appliances].map((line2) => ({ ...line2, parts: line2.parts.filter(isThere2) })).filter((line2) => line2.parts.length);
  };
  var sensorsOf = (lines, config) => [
    ...new Set(
      [...lines.flatMap(({ parts }) => parts.map(({ id }) => id)), config.grid_connected].filter(Boolean)
    )
  ];

  // src/cards/graph/sun-path.js
  var TIME_WIDTH = 48;
  var PARTS = 60;
  var sunOf = (hass, day) => {
    const place = placeOf(hass);
    const [rise, set] = place ? [MORNING, EVENING].map((side) => sunMinutes(day, place, HORIZON, side)) : [null, null];
    return rise === null || set === null ? null : { rise: sinceMidnight(day, Math.round(rise)), set: sinceMidnight(day, Math.round(set)) };
  };
  var partOfDay = ({ rise, set }, minute) => (minute - rise) / (set - rise);
  var sunArch = ({ sun, now }, frame, { max, y: y2 }) => {
    const { rise, set } = sun;
    const heightAt2 = (minute) => y2(Math.sin(partOfDay(sun, minute) * Math.PI) * max);
    const minutes = Array.from({ length: PARTS + 1 }, (_, index) => rise + (set - rise) * index / PARTS);
    const arch = `M${minutes.map((minute) => `${px(frame.x(minute))},${px(heightAt2(minute))}`).join("L")}`;
    const isUp = now !== null && now > rise && now < set;
    const disc = isUp ? `<circle class="sun" cx="${px(frame.x(now))}" cy="${px(heightAt2(now))}" r="6"/>` : "";
    return path(arch, { class: "sun-path" }) + disc;
  };
  var sunTimes = ({ sun: { rise, set }, texts }, frame, { y: y2 }) => {
    const timeAt = (minute, side) => {
      const x = frame.x(minute) + side * 4;
      const [start, end] = side < 0 ? [x - TIME_WIDTH, x] : [x, x + TIME_WIDTH];
      const isInside = start > frame.left && end < frame.right;
      const anchor = side < 0 ? "end" : "start";
      return isInside ? text(texts.time(minute), { x, y: y2(0) - 5, "text-anchor": anchor, class: "sun-time" }) : "";
    };
    return timeAt(rise, -1) + timeAt(set, 1);
  };

  // src/cards/graph/zoom.js
  var WHOLE_DAY = { from: 0, to: DAY_MINUTES4 };
  var SMALLEST = 15;
  var HOUR2 = 60;
  var lastHours = (hours, now) => {
    const to = Math.max(HOUR2 / 2, Math.min(DAY_MINUTES4, Math.ceil(now / SLOT) * SLOT));
    return { from: Math.max(0, to - hours * HOUR2), to };
  };
  var PARTS2 = { morning: [360, 720], afternoon: [720, 1080], evening: [1080, DAY_MINUTES4] };
  var rangeButtons = (peak, now) => {
    const part = (id, label, title) => {
      const [from, to] = PARTS2[id];
      return { id, label, title, view: { from, to } };
    };
    const buttons = [
      { id: "hour", label: "1h", title: "Last hour", view: lastHours(1, now) },
      { id: "hours", label: "3h", title: "Last 3 hours", view: lastHours(3, now) },
      part("morning", "AM", "Morning"),
      part("afternoon", "PM", "Afternoon"),
      part("evening", "Eve", "Evening")
    ];
    if (peak) {
      const to = peak.end > peak.start ? peak.end : DAY_MINUTES4;
      buttons.push({ id: "peak", label: "Peak", title: "Peak hours", view: { from: peak.start, to } });
    }
    buttons.push({ id: "day", label: "Day", title: "Whole day", view: WHOLE_DAY });
    return buttons.map((button) => ({ ...button, isAhead: button.view.from >= now }));
  };
  var roundToSlot = (minute) => Math.round(minute / SLOT) * SLOT;
  var clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  var moveEdge = (view, edge2, minute) => edge2 === "from" ? { ...view, from: clamp(roundToSlot(minute), 0, view.to - SMALLEST) } : { ...view, to: clamp(roundToSlot(minute), view.from + SMALLEST, DAY_MINUTES4) };
  var between = (a, b) => {
    const [from, to] = [Math.min(a, b), Math.max(a, b)].map(
      (minute) => clamp(roundToSlot(minute), 0, DAY_MINUTES4)
    );
    return to - from >= SMALLEST ? { from, to } : null;
  };
  var slideTo = (view, from) => {
    const length = view.to - view.from;
    const start = clamp(roundToSlot(from), 0, DAY_MINUTES4 - length);
    return { from: start, to: start + length };
  };
  var zoomAround = (anchor, place, length) => {
    const span2 = clamp(length, SMALLEST, DAY_MINUTES4);
    const from = clamp(anchor - place * span2, 0, DAY_MINUTES4 - span2);
    return { from, to: from + span2 };
  };
  var isWholeDay = ({ from, to }) => to - from >= DAY_MINUTES4 - 1;

  // src/cards/graph/day-scene.js
  var peakOf = (config, hass, day) => {
    const hours = peakHours(config, hass);
    return hours && { start: sinceMidnight(day, hours.start), end: sinceMidnight(day, hours.end) };
  };
  var DayScenes = class {
    /** history: a DayHistory. id: starts the names inside the SVG. */
    constructor(history, id) {
      this.history = history;
      this.id = id;
    }
    // range: the id of a button, or { from, to }
    make({ hass, config, lines, choices, day, isToday, range: range2, clock }) {
      const history = this.history.get(hass, sensorsOf(lines, config), day);
      const now = isToday ? (Date.now() - day) / MIN : null;
      const peak = peakOf(config, hass, day);
      const buttons = rangeButtons(peak, now ?? DAY_MINUTES4);
      const view = typeof range2 === "string" ? buttons.find(({ id }) => id === range2)?.view : range2;
      const model = this._model({ hass, config, lines, history, day });
      const options = choices.values;
      const shownView = view || WHOLE_DAY;
      const length = shownView.to - shownView.from;
      return {
        id: this.id,
        status: history.status,
        version: history.version,
        model,
        now,
        peak,
        buttons,
        options,
        view: shownView,
        texts: dayTexts(day, clock),
        shown: lines.map(({ id }) => id).filter((id) => choices.isShown(id)),
        sun: options.sun_path ? sunOf(hass, day) : null,
        isFine: !history.isHourly && length <= options.every_reading * 60 + 1
      };
    }
    // Worked out again only when there are new readings
    _model({ hass, config, lines, history, day }) {
      const isKnown = this.known?.history === history && this.known.version === history.version;
      if (!isKnown || this.known.lines !== lines) {
        const end = history.loadedTo ? Math.min(DAY_MINUTES4, (history.loadedTo - day) / MIN) : 0;
        const model = buildDay({ config, hass, lines, history, end });
        this.known = { history, version: history.version, lines, model };
      }
      return this.known.model;
    }
  };
  var lastValue = ({ readings }, { to }) => readings.filter(([minute, value]) => value !== null && minute <= to).at(-1)?.[1] ?? null;
  var amountText = (line2, view) => {
    if (line2.kind !== "power") {
      const value = lastValue(line2, view);
      const unit = line2.kind === "percent" ? "%" : " V";
      return value === null ? "" : `${value.toFixed(line2.digits || 0)}${unit}`;
    }
    if (!line2.readings.length) {
      return "";
    }
    const { above, below } = energyBetween(line2.slots, view.from, view.to);
    return line2.words ? `${above.toFixed(1)} in · ${below.toFixed(1)} out` : kwhText(above);
  };

  // src/cards/graph/graph.css
  var graph_default = `/* The graph takes the room that is left. The card keeps one height: the graph of bars has the slider's room too. */
:host {
  --solar: #f5a623;
  --home: #6cb8ff;
  --battery: #5cc26b;
  --grid: #b39ddb;
  --sold: #4c8dff;
  --level: #5cc26b;
  --voltage: #4dd0e1;
  --grid-voltage: #f06292;
  --peak: #ff8a65;
  --gap: #ef5350;
  --range: #4fc3f7;
}
ha-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  padding: 14px 14px 12px;
  background: var(--c-card);
  color: var(--c-ink);
  border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--c-line));
  border-radius: var(--ha-card-border-radius, 12px);
  box-shadow: var(--ha-card-box-shadow, none);
  font-family: var(
    --ha-font-family-body,
    var(--paper-font-body1_-_font-family, Roboto, system-ui, sans-serif)
  );
  font-size: 13px;
  line-height: 1.3;
  font-variant-numeric: tabular-nums;
  container: card / inline-size;
}

.head {
  flex: none;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  height: 38px;
}
.title {
  position: relative;
  min-width: 0;
}
.title b,
.title small {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.title b {
  font-size: 16px;
  font-weight: 500;
  line-height: 20px;
}
.title small {
  font-size: 12px;
  color: var(--c-dim);
}
.title .zoomed {
  color: color-mix(in srgb, var(--range) 60%, var(--c-ink));
}
.title input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}
.title:has(input:focus-visible) {
  outline: 2px solid var(--c-link);
  outline-offset: 3px;
  border-radius: 6px;
}
.nav {
  flex: none;
  display: flex;
  align-items: center;
  gap: 4px;
}
.arrow {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 10px;
}
.arrow .icon {
  width: 20px;
  height: 20px;
  transform: rotate(-90deg);
}
.arrow.back .icon {
  transform: rotate(90deg);
}
.arrow:disabled {
  opacity: 0.3;
  cursor: default;
}
.pick {
  display: flex;
  padding: 2px;
  border-radius: 10px;
  background: var(--c-tile);
}
.pick button {
  min-width: 40px;
  height: 30px;
  padding: 0 10px;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--c-dim);
}
.pick [aria-pressed="true"],
.ranges [aria-pressed="true"] {
  background: color-mix(in srgb, var(--range) 26%, transparent);
  color: var(--c-ink);
}

.chips {
  flex: none;
  display: flex;
  gap: 6px;
  height: 32px;
  margin-top: 8px;
  overflow-x: auto;
  scrollbar-width: none;
}
.chips::-webkit-scrollbar {
  display: none;
}
.chip {
  flex: none;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 12px;
  border: 1px solid color-mix(in srgb, var(--c-ink) 18%, transparent);
  border-radius: 15px;
  background: var(--c-tile);
  white-space: nowrap;
}
.chip small {
  font-size: 12.5px;
  color: var(--c-dim);
}
.chip[aria-pressed="false"] {
  background: none;
  color: var(--c-dim);
}
.chip[aria-pressed="false"] span {
  text-decoration: line-through;
}
.chip[aria-pressed="false"] .sample {
  opacity: 0.4;
}
/* Always in reach, also when the lines do not fit beside each other */
.chip.more {
  position: sticky;
  right: 0;
  background: var(--c-card);
  box-shadow: 0 0 0 5px var(--c-card);
  border-style: dashed;
  color: var(--c-dim);
}
.chip:focus-visible {
  outline-offset: -2px;
}
.sample {
  flex: none;
  width: 12px;
  height: 0;
  border-top: 2px solid var(--line);
}
.sample.dashed {
  border-top-style: dashed;
}
.sample.dotted {
  border-top-style: dotted;
}
.sample.area {
  width: 10px;
  height: 10px;
  border: 1px solid var(--line);
  border-radius: 2px;
  background: color-mix(in srgb, var(--line) 55%, transparent);
}

/* The height of the body stays the same with bars, where the slider and the buttons are not shown */
.body {
  --height: 250px;
  flex: 1 1 var(--height);
  min-height: 0;
  margin-top: 8px;
  display: flex;
  flex-direction: column;
}
.with-zoom .body {
  --height: 318px;
}
.with-ranges .body {
  --height: 290px;
}
.with-zoom.with-ranges .body {
  --height: 358px;
}
.chart {
  position: relative;
  flex: 1 1 0;
  min-height: 0;
  border-radius: 4px;
  cursor: crosshair;
  touch-action: pan-y;
  -webkit-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;
}
.chart svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.plot text {
  font-size: 10px;
  fill: var(--c-dim);
}
.plot .tick {
  stroke: var(--c-line);
}
.plot .zero {
  stroke: var(--c-dim);
  stroke-opacity: 0.45;
}
.plot .now {
  stroke: var(--c-ink);
  stroke-opacity: 0.5;
  stroke-dasharray: 4 4;
}
.plot .line {
  fill: none;
  stroke-linejoin: round;
}
.plot .peak,
.overview .peak {
  fill: color-mix(in srgb, var(--peak) 14%, transparent);
}
.plot .cut {
  fill: color-mix(in srgb, var(--c-ink) 13%, transparent);
}
.plot .stripe {
  fill: color-mix(in srgb, var(--gap) 32%, transparent);
}
.plot .gap-label {
  font-weight: 500;
  fill: color-mix(in srgb, var(--gap) 55%, var(--c-ink));
}
.plot .level {
  fill: color-mix(in srgb, var(--line) 42%, var(--c-ink));
}
.plot .message {
  font-size: 13px;
}
.highest circle {
  fill: var(--c-card);
  stroke: var(--solar);
  stroke-width: 2;
}
.highest rect {
  fill: color-mix(in srgb, var(--solar) 16%, var(--c-card));
  stroke: var(--solar);
}
.highest text {
  font-size: 11px;
  font-weight: 600;
  fill: color-mix(in srgb, var(--solar) 45%, var(--c-ink));
}
.reading .tag {
  opacity: 0;
}
.sun-path {
  fill: none;
  stroke: var(--solar);
  stroke-width: 1.6;
  stroke-dasharray: 0.1 5;
  stroke-linecap: round;
}
.plot .sun-time {
  fill: color-mix(in srgb, var(--solar) 40%, var(--c-ink));
  paint-order: stroke;
  stroke: var(--c-card);
  stroke-width: 3px;
}
.sun {
  fill: var(--solar);
  stroke: var(--c-card);
  stroke-width: 2;
}
.column {
  fill: transparent;
  cursor: pointer;
}
@media (hover: hover) {
  .column:hover {
    fill: color-mix(in srgb, var(--c-ink) 6%, transparent);
  }
}

.chart .cursor {
  pointer-events: none;
}
.cursor line {
  stroke: var(--c-ink);
  stroke-opacity: 0.55;
}
.cursor circle {
  fill: var(--line);
  stroke: var(--c-card);
  stroke-width: 2;
}
.tip {
  position: absolute;
  top: 4px;
  left: 0;
  z-index: 1;
  display: none;
  flex-direction: column;
  gap: 3px;
  padding: 8px 10px;
  border: 1px solid var(--c-line);
  border-radius: 10px;
  background: color-mix(in srgb, var(--c-ink) 7%, var(--c-card));
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.3);
  font-size: 12px;
  white-space: nowrap;
  pointer-events: none;
}
.reading .tip {
  display: flex;
}
.tip b {
  font-weight: 500;
  color: var(--c-dim);
}
.tip span {
  display: flex;
  align-items: center;
  gap: 6px;
}
.tip i {
  width: 8px;
  height: 8px;
  border-radius: 2px;
  background: var(--line);
}

/* The slider has the margins of the graph */
.zoom,
.ranges {
  display: none;
  flex: none;
  margin: 0 var(--right, 9px) 0 36px;
}
.with-zoom:not(.bars, .no-zoom) .zoom {
  display: block;
  height: 60px;
  margin-top: 8px;
}
.slider {
  position: relative;
  height: 40px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--c-ink) 4%, transparent);
  cursor: grab;
  touch-action: none;
  -webkit-user-select: none;
  user-select: none;
}
.overview {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border-radius: 6px;
}
.overview .solar {
  fill: color-mix(in srgb, var(--solar) 35%, transparent);
}
.overview .home {
  fill: none;
  stroke: var(--home);
  stroke-width: 1.5;
  vector-effect: non-scaling-stroke;
}
.dim,
.window {
  position: absolute;
  pointer-events: none;
}
.dim {
  top: 0;
  bottom: 0;
  background: color-mix(in srgb, var(--c-card) 65%, transparent);
}
.window {
  top: -2px;
  bottom: -2px;
  border: 2px solid var(--range);
  border-radius: 6px;
  background: color-mix(in srgb, var(--range) 8%, transparent);
}
.edge {
  position: absolute;
  top: 5px;
  width: 12px;
  height: 30px;
  margin-left: -6px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  border-radius: 6px;
  background: var(--range);
  cursor: ew-resize;
}
.edge i {
  width: 1.5px;
  height: 12px;
  background: #0b3a52;
}
.marks {
  display: flex;
  justify-content: space-between;
  margin-top: 5px;
  font-size: 10px;
  line-height: 12px;
  color: var(--c-dim);
}
.with-ranges:not(.bars, .no-ranges) .ranges {
  display: flex;
  height: 32px;
  margin-top: 8px;
  border-radius: 8px;
  background: var(--c-tile);
}
.ranges button {
  flex: 1 1 0;
  min-width: 0;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--c-dim);
}
.ranges button:disabled {
  opacity: 0.4;
  cursor: default;
}

.legend {
  display: none;
  flex: none;
  gap: 14px;
  height: 16px;
  margin-top: 8px;
  overflow: hidden;
  font-size: 11.5px;
  line-height: 16px;
  color: var(--c-dim);
  white-space: nowrap;
}
.with-legend .legend {
  display: flex;
}
.no-legend .legend,
.no-chips .chips {
  display: none;
}
.legend span {
  display: flex;
  align-items: center;
  gap: 5px;
}
.shade {
  width: 10px;
  height: 10px;
  border-radius: 2px;
}
.shade.peak {
  background: color-mix(in srgb, var(--peak) 34%, transparent);
}
.shade.cut {
  background: color-mix(in srgb, var(--c-ink) 24%, transparent);
}
.shade.gap {
  border: 1px dashed var(--gap);
  background: repeating-linear-gradient(
    135deg,
    color-mix(in srgb, var(--gap) 45%, transparent) 0 2px,
    transparent 2px 4px
  );
}

.none {
  display: grid;
  gap: 6px;
}
.none b {
  font-size: 16px;
  font-weight: 600;
}
.none span {
  color: var(--c-dim);
}

/* On a phone solar, home and "More" fit beside each other */
@container card (max-width: 350px) {
  .chips {
    gap: 5px;
  }
  .chip {
    gap: 5px;
    padding: 0 8px;
    font-size: 12.5px;
  }
  .chip small {
    font-size: 12px;
  }
  .arrow {
    width: 32px;
  }
}
/* A narrow card has the title and the buttons under each other */
@container card (max-width: 290px) {
  .head {
    flex-direction: column;
    align-items: stretch;
    gap: 6px;
    height: 78px;
  }
  .nav .pick {
    margin-left: auto;
  }
  .ranges {
    margin: 0;
  }
  .ranges button {
    font-size: 10.5px;
  }
  .legend {
    gap: 7px;
    font-size: 10px;
  }
}

/* The window behind "More" */
.dh .reset {
  margin-left: auto;
  padding: 9px 6px;
  font-size: 13px;
  color: var(--c-dim);
  text-decoration: underline;
}
.dh .reset + .dn {
  margin-left: 0;
}
dialog .list {
  flex: 0 1 auto;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}
dialog h3 {
  margin: 12px 0 6px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--c-dim);
}
.group {
  border-radius: 12px;
  background: var(--c-tile);
}
.choice,
.hours {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  min-height: 44px;
  padding: 0 12px;
  text-align: start;
}
.group > * + * {
  border-top: 1px solid var(--c-line);
}
.choice span {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.choice small,
.hours small {
  font-size: 12px;
  color: var(--c-dim);
}
.choice .sample {
  margin: 0 1px;
}
.choice:focus-visible {
  outline-offset: -2px;
}
.switch {
  position: relative;
  flex: none;
  width: 38px;
  height: 22px;
  border-radius: 11px;
  background: color-mix(in srgb, var(--c-ink) 26%, transparent);
  transition: background 0.15s;
}
.switch::after {
  content: "";
  position: absolute;
  top: 3px;
  left: 3px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #fff;
  transition: left 0.15s;
}
[aria-checked="true"] .switch {
  background: var(--c-link);
}
[aria-checked="true"] .switch::after {
  left: 19px;
}
.hours {
  flex-wrap: wrap;
  padding: 8px 12px;
}
.hours span {
  flex: 1 1 150px;
}
.hours small {
  display: block;
}
.hours .pick button {
  min-width: 34px;
  padding: 0 7px;
}
@media (prefers-reduced-motion: reduce) {
  .switch,
  .switch::after {
    transition: none;
  }
}
`;

  // src/cards/graph/history.js
  var REFRESH = 55e3;
  var DAYS_KEPT2 = 8;
  var HOUR3 = 60;
  var askHistory = (hass, ids, from, to) => hass.callWS({
    type: "history/history_during_period",
    start_time: from.toISOString(),
    end_time: to.toISOString(),
    entity_ids: ids,
    minimal_response: true,
    no_attributes: true,
    significant_changes_only: false
  });
  var askHours = (hass, ids, from, to) => hass.callWS({
    type: "recorder/statistics_during_period",
    start_time: from.toISOString(),
    end_time: to.toISOString(),
    statistic_ids: ids,
    period: "hour",
    types: ["mean"]
  });
  var timeOf = (row) => (row.lu ?? row.lc) * 1e3 || Date.parse(row.last_updated || row.last_changed);
  var stateOf2 = (row) => row.s ?? row.state;
  var historyRows = (answer, day) => Object.fromEntries(
    Object.entries(answer || {}).map(([id, rows]) => [
      id,
      rows.map((row) => [(timeOf(row) - day) / MIN, stateOf2(row)]).filter(([minute]) => Number.isFinite(minute)).sort((a, b) => a[0] - b[0])
    ])
  );
  var hourRows = (answer, day) => Object.fromEntries(
    Object.entries(answer || {}).map(([id, hours]) => {
      const rows = hours.map(({ start, mean }) => [(new Date(start) - day) / MIN, mean]);
      const last = rows.at(-1);
      const end = last && last[0] + HOUR3 < DAY_MINUTES4 ? [[last[0] + HOUR3, null]] : [];
      return [id, [...rows, ...end]];
    })
  );
  var isEmpty = (rows) => Object.values(rows).every((list) => list.length < 2);
  var append = (known, fresh) => {
    const rows = { ...known };
    for (const [id, list] of Object.entries(fresh)) {
      const last = known[id]?.at(-1)?.[0] ?? -Infinity;
      rows[id] = [...known[id] || [], ...list.filter(([minute]) => minute > last)];
    }
    return rows;
  };
  var DayHistory = class {
    /** changed: called when something new has arrived */
    constructor(changed) {
      this.changed = changed;
      this.days = /* @__PURE__ */ new Map();
    }
    // { status: loading | ready | failed, rows, isHourly, version }
    get(hass, ids, day) {
      const key = `${dayKey(day)}|${ids.join()}`;
      let entry = this.days.get(key);
      const wasClockSetBack = entry?.readAt > Date.now();
      if (!entry || wasClockSetBack) {
        entry = { status: "loading", rows: {}, isHourly: false, version: 0, loadedTo: null, readAt: 0 };
        this.days.set(key, entry);
        if (this.days.size > DAYS_KEPT2) {
          this.days.delete(this.days.keys().next().value);
        }
      }
      if (this._isDue(entry, day)) {
        this._load(hass, ids, day, entry);
      }
      return entry;
    }
    _isDue(entry, day) {
      const isComplete = entry.loadedTo && entry.loadedTo >= addDays(day, 1);
      const age = Date.now() - entry.readAt;
      return !entry.isAsking && !isComplete && age > REFRESH;
    }
    async _load(hass, ids, day, entry) {
      entry.isAsking = true;
      entry.readAt = Date.now();
      const now = /* @__PURE__ */ new Date();
      const end = now < addDays(day, 1) ? now : addDays(day, 1);
      try {
        const answer = await askHistory(hass, ids, entry.loadedTo || day, end);
        entry.rows = append(entry.rows, historyRows(answer, day));
        const isPast = end < now;
        if (isPast && isEmpty(entry.rows)) {
          entry.rows = hourRows(await askHours(hass, ids, day, end), day);
          entry.isHourly = true;
        }
        entry.loadedTo = end;
        entry.status = "ready";
      } catch {
        entry.status = entry.loadedTo ? "ready" : "failed";
      }
      entry.isAsking = false;
      entry.version++;
      this.changed();
    }
  };

  // src/cards/graph/view.js
  var HALF_DAY_MARKS = [0, 6, 12, 18, 24];
  var edgeButton = (edge2, label) => `<button type="button" class="edge" data-edge="${edge2}" role="slider" aria-label="${label}" aria-valuemin="0" aria-valuemax="1440"><i></i><i></i></button>`;
  var frameView = () => `
  <div class="head"></div>
  <div class="chips"></div>
  <div class="body">
    <div class="chart" tabindex="0" role="group" aria-label="Graph. Arrow keys read the values.">
      <svg class="plot" aria-hidden="true"></svg>
      <svg class="cursor" aria-hidden="true"></svg>
      <div class="tip" role="status"></div>
    </div>
    <div class="zoom">
      <div class="slider">
        <svg class="overview" viewBox="0 0 1440 100" preserveAspectRatio="none" aria-hidden="true"></svg>
        <i class="dim"></i><i class="dim"></i><i class="window"></i>
        ${edgeButton("from", "Start")}${edgeButton("to", "End")}
      </div>
      <div class="marks" aria-hidden="true"></div>
    </div>
    <div class="ranges" role="group" aria-label="Part of the day"></div>
  </div>
  <div class="legend"></div>`;
  var emptyView = () => `
  <div class="none">
    <b>No energy sensors yet</b>
    <span>Choose the sensors of your solar panels, battery, grid or home in this card's settings.</span>
  </div>`;
  var arrow2 = (direction, label, isOff) => `<button type="button" class="arrow ${direction}" data-act="move" data-v="${direction === "back" ? -1 : 1}" aria-label="${label}" ${isOff ? "disabled" : ""}>${icon("chevron")}</button>`;
  var headView = (head) => {
    const picker = head.day ? `<input type="date" data-act="date" aria-label="Choose a day" value="${dayKey(head.day)}" max="${dayKey(head.today)}">` : "";
    const levels = [
      ["day", "Day"],
      ["year", "Months"]
    ];
    const levelButtons = levels.map(([id, name]) => {
      const isOn = id === "day" === (head.level === "day");
      return `<button type="button" data-act="level" data-v="${id}" aria-pressed="${isOn}">${name}</button>`;
    });
    return `
    <div class="title"><b>${esc(head.title)}</b><small class="${head.isZoomed ? "zoomed" : ""}">${esc(head.detail)}</small>${picker}</div>
    <div class="nav">
      ${head.canMove ? arrow2("back", "Earlier", false) + arrow2("on", "Later", head.isLast) : ""}
      ${head.hasBars ? `<div class="pick" role="group" aria-label="Show">${levelButtons.join("")}</div>` : ""}
    </div>`;
  };
  var sampleView = ({ color, fill, dash }) => {
    const kind = { "6 4": "dashed", "1.5 3": "dotted" }[dash] || "";
    return `<i class="sample ${fill ? "area" : kind}" style="--line:${color}"></i>`;
  };
  var chipsView = (chips, { hasMore }) => {
    const buttons = chips.map(
      (chip) => `<button type="button" class="chip" data-act="line" data-v="${esc(chip.id)}" aria-pressed="${chip.isOn}">
        ${sampleView(chip)}<span>${esc(chip.name)}</span>${chip.value ? `<small>${chip.value}</small>` : ""}</button>`
    );
    const more = hasMore ? '<button type="button" class="chip more" data-act="more" aria-haspopup="dialog">+ More</button>' : "";
    return buttons.join("") + more;
  };
  var rangesView = (buttons, chosen) => buttons.map(
    ({ id, label, title, isAhead }) => `<button type="button" data-act="range" data-v="${id}" aria-pressed="${id === chosen}" title="${title}" aria-label="${title}" ${isAhead ? "disabled" : ""}>${label}</button>`
  ).join("");
  var marksView = (hourText2) => HALF_DAY_MARKS.map((hour) => `<span>${hourText2(hour * 60)}</span>`).join("");
  var legendView = ({ peak, cuts, gaps, silence }) => {
    const entry = (kind, name) => `<span><i class="shade ${kind}"></i>${name}</span>`;
    return [
      peak ? entry("peak", "Peak hours") : "",
      cuts ? entry("cut", "Power cuts") : "",
      gaps ? entry("gap", silence ? `No data ${lengthText(silence)}` : "No data") : ""
    ].join("");
  };
  var cursorView = ({ x, frame, dots: dots2 }) => `<line x1="${px(x)}" x2="${px(x)}" y1="0" y2="${px(frame.bottom)}"/>${dots2.map((dot2) => `<circle cx="${px(dot2.x)}" cy="${px(dot2.y)}" r="4" style="--line:${dot2.color}"/>`).join("")}`;
  var tipView = (title, rows) => `<b>${esc(title)}</b>${rows.map(({ color, text: text2 }) => `<span><i style="--line:${color}"></i>${esc(text2)}</span>`).join("")}`;

  // src/cards/graph/lines-window.js
  var HOURS = [0, 1, 2, 3, 4, 8];
  var GROUP_OF_KIND = { power: "Power", percent: "Levels", voltage: "Levels" };
  var SHADING = [
    ["peak", "Peak hours"],
    ["power_cuts", "Power cuts"],
    ["data_gaps", "Times without data"]
  ];
  var TOOLS = [
    ["highest", "Highest point of solar"],
    ["sun_path", "Path of the sun"],
    ["slider", "Slider"]
  ];
  var switchRow = ({ action, id, name, isOn, sample = "", value = "" }) => `<button type="button" class="choice" role="switch" aria-checked="${isOn}" data-do="${action}" data-k="${esc(id)}">
    ${sample}<span>${esc(name)}</span><small>${value}</small><i class="switch"></i></button>`;
  var group = (name, rows) => rows.length ? `<h3>${name}</h3><div class="group">${rows.join("")}</div>` : "";
  var LinesWindow = class extends Dialog {
    /** source: { choices, lines(): [{ …line, value }], hasPeak, changed() } */
    constructor(root, source) {
      super(root, "Lines and tools");
      this.source = source;
    }
    act({ do: action, k: id, v: value }) {
      const { choices, changed } = this.source;
      const actions = {
        line: () => choices.toggleChip(id),
        option: () => choices.change({ [id]: !choices.values[id] }),
        hours: () => choices.change({ every_reading: Number(value) }),
        reset: () => choices.reset()
      };
      actions[action]?.();
      changed();
      this.paint();
    }
    html() {
      const { choices, lines, hasPeak } = this.source;
      const all = lines();
      const lineRows = (name) => all.filter((line2) => (line2.isAppliance ? "Appliances" : GROUP_OF_KIND[line2.kind]) === name).map(
        (line2) => switchRow({ ...line2, action: "line", isOn: choices.isShown(line2.id), sample: sampleView(line2) })
      );
      const optionRows = (options) => options.map(([id, name]) => switchRow({ action: "option", id, name, isOn: choices.values[id] }));
      return `<div class="dh"><span>Lines and tools</span><button type="button" class="reset" data-do="reset">Reset</button>${doneButton}</div>
      <div class="list" data-keep>
        ${["Power", "Levels", "Appliances"].map((name) => group(name, lineRows(name))).join("")}
        ${group("Shading", optionRows(SHADING.filter(([id]) => id !== "peak" || hasPeak)))}
        ${group("Tools", [...optionRows(TOOLS), this._hoursRow()])}
      </div>`;
    }
    _hoursRow() {
      const chosen = this.source.choices.values.every_reading;
      const buttons = HOURS.map((hours) => {
        const name = hours ? `${hours}h` : "Off";
        return `<button type="button" aria-pressed="${hours === chosen}" data-do="hours" data-v="${hours}">${name}</button>`;
      });
      return `<div class="hours"><span>Every reading<small>when zoomed in this far or more; otherwise averages of 5 minutes</small></span>
      <div class="pick" role="group" aria-label="Every reading">${buttons.join("")}</div></div>`;
    }
  };
  var openLines = (root, source) => Dialog.isOpen(root) ? null : new LinesWindow(root, source).open();

  // src/cards/graph/meters.js
  var HOUR4 = 36e5;
  var KEEP2 = 5 * 6e4;
  var askStatistics = (hass, ids, { from, to, period, type }) => hass.callWS({
    type: "recorder/statistics_during_period",
    start_time: from.toISOString(),
    end_time: to.toISOString(),
    statistic_ids: ids,
    period,
    types: [type],
    units: { energy: "kWh", power: "kW" }
  });
  var barPeriods = (level, date) => {
    if (level === "year") {
      return Array.from({ length: 12 }, (_, index) => ({
        from: firstOfMonth(date, index - 11),
        to: firstOfMonth(date, index - 10)
      }));
    }
    const first = firstOfMonth(date);
    const count = Math.round((firstOfMonth(date, 1) - first) / (24 * HOUR4));
    return Array.from({ length: count }, (_, index) => ({
      from: addDays(first, index),
      to: addDays(first, index + 1)
    }));
  };
  var sumByStart = (answer, ids, read) => {
    const sums = {};
    for (const id of ids) {
      for (const row of answer?.[id] || []) {
        const value = read(row);
        if (Number.isFinite(value)) {
          const key = dayKey(new Date(row.start));
          sums[key] = (sums[key] || 0) + value;
        }
      }
    }
    return sums;
  };
  var fromMeters = async (hass, meters, range2) => {
    const ids = [...new Set(Object.values(meters).flat())];
    if (!ids.length) {
      return null;
    }
    const answer = await askStatistics(hass, ids, { ...range2, type: "change" });
    const read = (name) => sumByStart(answer, meters[name], ({ change }) => Math.max(0, change ?? NaN));
    const [solar, bought, sold, fromBattery, toBattery] = [
      "solar",
      "bought",
      "sold",
      "fromBattery",
      "toBattery"
    ].map(read);
    return (key) => {
      const isKnown = [solar, bought, sold].some((values) => key in values);
      if (!isKnown) {
        return {};
      }
      const at2 = (values) => values[key] || 0;
      const home = at2(solar) + at2(bought) + at2(fromBattery) - at2(sold) - at2(toBattery);
      return { solar: solar[key], home: Math.max(0, home), bought: bought[key], sold: sold[key] };
    };
  };
  var fromPower = async (hass, config, range2) => {
    const home = config.home_power ? [config.home_power] : [];
    const ids = [...config.solar_power, ...home];
    const answer = ids.length ? await askStatistics(hass, ids, { ...range2, type: "mean" }) : {};
    const energy = ({ mean, start, end }) => mean * (new Date(end) - new Date(start)) / HOUR4;
    const solar = sumByStart(answer, config.solar_power, energy);
    const used = sumByStart(answer, home, energy);
    return (key) => ({ solar: solar[key], home: used[key] });
  };
  var BarStore = class {
    /** changed: called when bars have arrived */
    constructor(changed) {
      this.changed = changed;
      this.kept = /* @__PURE__ */ new Map();
    }
    // { status: loading | ready | failed, bars: [{ from, to, solar, home, bought, sold }] }. level: month | year.
    get(hass, config, level, date) {
      const key = `${level}|${dayKey(date)}`;
      const known = this.kept.get(key);
      const isFresh = known && Date.now() - known.at < KEEP2 && Date.now() >= known.at;
      if (isFresh || known?.isAsking) {
        return known;
      }
      const entry = {
        status: known?.status || "loading",
        bars: known?.bars || [],
        at: Date.now(),
        isAsking: true
      };
      this.kept.set(key, entry);
      this._load(hass, config, { level, date, entry });
      return entry;
    }
    async _load(hass, config, { level, date, entry }) {
      const periods = barPeriods(level, date);
      const range2 = {
        from: periods[0].from,
        to: periods.at(-1).to,
        period: level === "year" ? "month" : "day"
      };
      try {
        const meters = await readMeters(hass);
        const valuesAt = await fromMeters(hass, meters, range2) || await fromPower(hass, config, range2);
        entry.bars = periods.map(({ from, to }) => ({ from, to, ...valuesAt(dayKey(from)) }));
        entry.status = "ready";
      } catch {
        entry.status = entry.bars.length ? "ready" : "failed";
      }
      entry.isAsking = false;
      this.changed();
    }
  };

  // src/cards/graph/points.js
  var STEP = 2;
  var FLAT_TOP = { share: 0.995, minutes: 20 };
  var slotPoints = ({ slots }, { from, to }) => {
    const first = Math.max(0, Math.floor(from / SLOT) - 1);
    return slots.slice(first, Math.ceil(to / SLOT) + 1).map((slot, index) => [(first + index + 0.5) * SLOT, slot ? slot.average : null]);
  };
  var readingPoints = ({ readings }, { from, to }, end) => {
    const after = readings.findIndex(([minute]) => minute > to);
    const last = after < 0 ? readings.length : after + 1;
    const isBefore = readings.findIndex(([minute]) => minute >= from);
    const first = Math.max(0, (isBefore < 0 ? readings.length : isBefore) - 1);
    return readings.slice(first, last).flatMap(([minute, value], index) => {
      const next = readings[first + index + 1]?.[0] ?? end;
      const isSteady = value !== null && next - minute > STEP;
      return isSteady ? [
        [minute, value],
        [next, value]
      ] : [[minute, value]];
    });
  };
  var pointsOf = (line2, view, { isFine, end }) => isFine ? readingPoints(line2, view, end) : slotPoints(line2, view);
  var highestPoint = (points, view) => {
    const inView = points.filter(
      ([minute, value]) => value !== null && minute >= view.from && minute <= view.to
    );
    if (!inView.length) {
      return null;
    }
    const best = inView.reduce((top, point) => point[1] > top[1] ? point : top);
    const isTop = ([, value]) => value >= best[1] * FLAT_TOP.share;
    const index = inView.indexOf(best);
    let first = index;
    let last = index;
    while (first > 0 && isTop(inView[first - 1])) {
      first--;
    }
    while (last < inView.length - 1 && isTop(inView[last + 1])) {
      last++;
    }
    const [from, to] = [inView[first][0], inView[last][0]];
    if (to - from < FLAT_TOP.minutes) {
      return { minute: best[0], value: best[1], from: best[0], to: best[0] };
    }
    return { minute: (from + to) / 2, value: best[1], from, to };
  };

  // src/cards/graph/overview.js
  var HEIGHT = 100;
  var TOP = 10;
  var overviewView = (model, peak) => {
    const lines = ["solar", "home"].map((id) => model.lines.find((line2) => line2.id === id)).filter(Boolean);
    const drawn = lines.map((line2) => ({
      line: line2,
      points: pointsOf(line2, WHOLE_DAY, { isFine: false, end: model.end })
    }));
    const max = Math.max(1, ...drawn.flatMap(({ points }) => points.map(([, value]) => value || 0)));
    const toXY = (minute, value) => [minute, HEIGHT - Math.max(0, value) / max * (HEIGHT - TOP)];
    const shapes = drawn.map(({ line: line2, points }) => {
      const runs = runsOf(points, toXY);
      return line2.id === "solar" ? path(areaPath(runs, HEIGHT), { class: "solar" }) : path(linePath(runs), { class: "home" });
    });
    const band2 = (from, to) => rect({ x: from, y: 0, width: to - from, height: HEIGHT, class: "peak" });
    if (!peak) {
      return shapes.join("");
    }
    const { start, end } = peak;
    const bands = start < end ? [band2(start, end)] : [band2(0, end), band2(start, DAY_MINUTES4)];
    return [...bands, ...shapes].join("");
  };
  var placeWindow = (slider, { from, to }, timeText) => {
    const place = (minute) => `${(minute / DAY_MINUTES4 * 100).toFixed(3)}%`;
    const [before, after, view] = ["i:nth-of-type(1)", "i:nth-of-type(2)", ".window"].map(
      (selector) => slider.querySelector(`:scope > ${selector}`)
    );
    before.style.cssText = `left:0;width:${place(from)}`;
    after.style.cssText = `left:${place(to)};right:0`;
    view.style.cssText = `left:${place(from)};width:${place(to - from)}`;
    for (const [edge2, minute] of Object.entries({ from, to })) {
      const button = slider.querySelector(`[data-edge="${edge2}"]`);
      button.style.left = place(minute);
      button.setAttribute("aria-valuenow", Math.round(minute));
      button.setAttribute("aria-valuetext", minute >= DAY_MINUTES4 ? "midnight" : timeText(minute));
    }
  };

  // src/cards/graph/plot.js
  var HEADROOM = 1.12;
  var LEAST_TO_MARK = 0.1;
  var GAP_LABEL = 56;
  var LETTER = 6.3;
  var isPower = ({ kind }) => kind === "power";
  var band = (frame, { from, to }, rest) => {
    const [start, end] = [Math.max(frame.left, frame.x(from)), Math.min(frame.right, frame.x(to))];
    return end > start ? rect({ x: start, y: 0, width: Math.max(1.5, end - start), height: frame.bottom, ...rest }) : "";
  };
  var peakSpans = ({ start, end }) => start < end ? [{ from: start, to: end }] : [
    { from: 0, to: end },
    { from: start, to: DAY_MINUTES4 }
  ];
  var gapBand = (scene, frame, gap) => {
    const [start, end] = [Math.max(frame.left, frame.x(gap.from)), Math.min(frame.right, frame.x(gap.to))];
    const label = end - start > GAP_LABEL ? text("No data", { x: (start + end) / 2, y: 11, "text-anchor": "middle", class: "gap-label" }) : "";
    return band(frame, gap, { fill: `url(#${scene.id}stripes)`, class: "gap" }) + label;
  };
  var shading = (scene, frame) => {
    const { peak, model, options } = scene;
    const peaks = peak && options.peak ? peakSpans(peak) : [];
    return [
      ...peaks.map((span2) => band(frame, span2, { class: "peak" })),
      ...(options.power_cuts ? model.cuts : []).map((span2) => band(frame, span2, { class: "cut" }))
    ].join("");
  };
  var powerAxis = (frame, { min, max, y: y2 }) => {
    const ticks = [max, max / 2, 0, ...min < 0 ? [min] : []];
    return ticks.map((value) => {
      const height = y2(value);
      const name = value === max ? `${value} kW` : String(value).replace("-", "−");
      return line(frame.left, height, frame.right, height, value === 0 ? "zero" : "tick") + text(name, { x: frame.left - 6, y: height + 3.5, "text-anchor": "end" });
    }).join("");
  };
  var timeAxis = (scene, frame) => labelledMinutes(frame, scene.view).map((minute) => {
    const x = frame.x(minute);
    const anchor = x < frame.left + 18 ? "start" : "middle";
    const isAtEnd = x > frame.right - 18;
    const place = isAtEnd ? { x: frame.right, "text-anchor": "end" } : { x, "text-anchor": anchor };
    return text(scene.texts.hour(minute), { ...place, y: frame.height - 4 });
  }).join("");
  var levelAxis = (frame, levels) => {
    const place = (share2) => frame.top + (1 - share2) * (frame.bottom - frame.top);
    return [1, 0.5, 0].flatMap(
      (share2) => levels.map(({ line: line2, scale }, index) => {
        const value = Math.round(scale.min + (scale.max - scale.min) * share2);
        const shift = (index - (levels.length - 1) * (1 - share2)) * 11;
        return text(`${value}${line2.kind === "percent" ? "%" : " V"}`, {
          x: frame.right + 6,
          y: place(share2) + 3.5 + shift,
          class: "level",
          style: `--line:${line2.color}`
        });
      })
    ).join("");
  };
  var drawLine = (frame, { line: line2, points, scale }) => {
    const runs = runsOf(points, (minute, value) => [frame.x(minute), scale.y(value)]);
    const area = line2.fill ? path(areaPath(runs, scale.y(0)), { fill: tint(line2.color, line2.fill * 100), "data-area": line2.id }) : "";
    return area + path(linePath(runs), {
      class: "line",
      stroke: line2.color,
      "stroke-width": line2.width,
      "stroke-dasharray": line2.dash,
      "data-line": line2.id
    });
  };
  var highestLabel = (scene, frame, drawn) => {
    const solar = drawn.find(({ line: line2 }) => line2.id === "solar");
    const top = solar && scene.options.highest ? highestPoint(solar.points, scene.view) : null;
    if (!top || top.value < LEAST_TO_MARK) {
      return null;
    }
    const { texts } = scene;
    const time = top.from === top.to ? texts.time(top.minute) : `${texts.time(top.from)} – ${texts.time(top.to)}`;
    const label = `${powerText(top.value)} · ${time}`;
    const width = label.length * LETTER + 14;
    const [x, y2] = [frame.x(top.minute), solar.scale.y(top.value)];
    const left = Math.max(frame.left + 2, Math.min(frame.right - width - 2, x - width / 2));
    return { x, y: y2, left, width, top: Math.max(1, y2 - 29), label };
  };
  var drawHighest = (mark) => mark ? `<g class="highest"><circle cx="${px(mark.x)}" cy="${px(mark.y)}" r="4.5"/>
        <g class="tag">${rect({ x: mark.left, y: mark.top, width: mark.width, height: 19, rx: 9.5 })}
        ${text(mark.label, { x: mark.left + mark.width / 2, y: mark.top + 13.5, "text-anchor": "middle" })}</g></g>` : "";
  var FIRST = ["grid", "battery", "solar"];
  var rankOf = ({ line: { id } }) => {
    if (id === "home") {
      return FIRST.length + 1;
    }
    return FIRST.includes(id) ? FIRST.indexOf(id) : FIRST.length;
  };
  var messageOf = ({ status, model }) => {
    if (status === "loading") {
      return "Loading…";
    }
    if (status === "failed") {
      return "Home Assistant did not give the history";
    }
    return model.lines.some(({ readings }) => readings.length) ? "" : "No readings on this day";
  };
  var definitions = (id, frame) => `<defs>
  <clipPath id="${id}clip">${rect({ x: frame.left, y: 0, width: frame.right - frame.left, height: frame.height })}</clipPath>
  <pattern id="${id}stripes" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <rect width="3" height="7" class="stripe"/></pattern></defs>`;
  var drawDay = (scene) => {
    const { model, view, options, now, id } = scene;
    const lines = model.lines.filter((line2) => scene.shown.includes(line2.id));
    const withPoints = lines.map((line2) => ({ line: line2, points: pointsOf(line2, view, scene) }));
    const valuesOf = ({ points }) => points.map(([, value]) => value).filter((value) => value !== null);
    const levels = withPoints.filter((item) => !isPower(item.line) && valuesOf(item).length);
    const powers = withPoints.filter(({ line: line2 }) => isPower(line2));
    const frame = makeFrame({ ...scene.size, view, hasAxis: levels.length > 0 });
    const isMarked = options.highest && scene.shown.includes("solar");
    const scale = powerScale(frame, powers.flatMap(valuesOf), isMarked ? HEADROOM : 1);
    const drawnPowers = powers.map((item) => ({ ...item, scale }));
    const drawnLevels = levels.map((item) => ({
      ...item,
      scale: levelScale(frame, item.line, valuesOf(item))
    }));
    const sorted = [...drawnPowers].sort((a, b) => rankOf(a) - rankOf(b));
    const drawn = [...drawnPowers, ...drawnLevels];
    const mark = highestLabel(scene, frame, drawn);
    const message = messageOf(scene);
    const hasSun = options.sun_path && scene.sun;
    const clipped = [
      shading(scene, frame),
      hasSun ? sunArch(scene, frame, scale) : "",
      ...[...sorted, ...drawnLevels].map((item) => drawLine(frame, item)),
      ...(options.data_gaps ? model.gaps : []).map((gap) => gapBand(scene, frame, gap)),
      hasSun ? sunTimes(scene, frame, scale) : "",
      now === null ? "" : line(frame.x(now), 0, frame.x(now), frame.bottom, "now")
    ];
    const html = `${definitions(id, frame)}
    ${powerAxis(frame, scale)}${levelAxis(frame, drawnLevels)}${timeAxis(scene, frame)}
    <g clip-path="url(#${id}clip)">${clipped.join("")}</g>${drawHighest(mark)}
    ${message ? text(message, { x: (frame.left + frame.right) / 2, y: frame.height / 2, "text-anchor": "middle", class: "message" }) : ""}`;
    return { html, frame, drawn, mark };
  };

  // src/cards/graph/pointer.js
  var HOLD = 160;
  var SIDEWAYS = 6;
  var UP_DOWN = 8;
  var CLOSE = { mouse: 10, touch: 24 };
  var placeIn = (element, clientX) => {
    const { left, width } = element.getBoundingClientRect();
    return Math.max(0, Math.min(1, (clientX - left) / width));
  };
  var capture = (element, id) => {
    try {
      element.setPointerCapture(id);
    } catch {
    }
  };
  var watchReading = (card, { read, leave, lift }) => {
    let finger = null;
    const xIn = (chart, clientX) => clientX - chart.getBoundingClientRect().left;
    const chartOf = (event) => event.target.closest?.(".chart");
    const forget = () => {
      clearTimeout(finger?.timer);
      finger = null;
    };
    const begin = () => {
      if (finger && !finger.isReading) {
        finger.isReading = true;
        capture(finger.chart, finger.id);
        read(xIn(finger.chart, finger.x));
      }
    };
    card.addEventListener("pointerdown", (event) => {
      const chart = chartOf(event);
      if (!chart || event.pointerType === "mouse") {
        return;
      }
      if (finger) {
        forget();
        leave();
        return;
      }
      const { clientX: x, clientY: y2, pointerId: id } = event;
      finger = { chart, id, x, startX: x, startY: y2, isReading: false, timer: setTimeout(begin, HOLD) };
    });
    card.addEventListener("pointermove", (event) => {
      const chart = chartOf(event);
      if (event.pointerType === "mouse") {
        if (chart) {
          read(xIn(chart, event.clientX));
        } else {
          leave();
        }
        return;
      }
      if (event.pointerId !== finger?.id) {
        return;
      }
      finger.x = event.clientX;
      const [sideways, upDown] = [event.clientX - finger.startX, event.clientY - finger.startY].map(Math.abs);
      if (finger.isReading) {
        read(xIn(finger.chart, finger.x));
      } else if (sideways > SIDEWAYS && sideways > upDown) {
        begin();
      } else if (upDown > UP_DOWN) {
        forget();
      }
    });
    card.addEventListener("pointerup", (event) => {
      if (event.pointerId === finger?.id) {
        begin();
        forget();
        lift();
      }
    });
    card.addEventListener("pointercancel", forget);
    card.addEventListener("pointerleave", (event) => event.pointerType === "mouse" && leave());
    const keepPageStill = (event) => finger?.isReading && event.cancelable && event.preventDefault();
    card.addEventListener("touchmove", keepPageStill, { passive: false });
    card.addEventListener("contextmenu", (event) => finger && event.preventDefault());
  };
  var watchPinch = (card, { isOn, start, move }) => {
    let pinch = null;
    const middle = ([a, b]) => (a.clientX + b.clientX) / 2;
    const distance2 = ([a, b]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    const options = { passive: false };
    card.addEventListener(
      "touchstart",
      (event) => {
        const chart = event.target.closest?.(".chart");
        if (chart && event.touches.length === 2 && isOn()) {
          event.preventDefault();
          const { left } = chart.getBoundingClientRect();
          pinch = { left, distance: Math.max(1, distance2(event.touches)) };
          start(middle(event.touches) - left);
        }
      },
      options
    );
    card.addEventListener(
      "touchmove",
      (event) => {
        if (pinch && event.touches.length === 2) {
          event.preventDefault();
          move(middle(event.touches) - pinch.left, distance2(event.touches) / pinch.distance);
        }
      },
      options
    );
    const stop = () => {
      pinch = null;
    };
    card.addEventListener("touchend", stop);
    card.addEventListener("touchcancel", stop);
  };
  var watchSlider = (card, { grab, drag }) => {
    const held = /* @__PURE__ */ new Map();
    card.addEventListener("pointerdown", (event) => {
      const slider = event.target.closest?.(".slider");
      if (!slider || event.button > 0) {
        return;
      }
      const reach = (event.pointerType === "mouse" ? CLOSE.mouse : CLOSE.touch) / slider.clientWidth;
      held.set(event.pointerId, { slider, what: grab(placeIn(slider, event.clientX), reach) });
      capture(slider, event.pointerId);
    });
    card.addEventListener("pointermove", (event) => {
      const { slider, what } = held.get(event.pointerId) || {};
      if (slider) {
        drag(what, placeIn(slider, event.clientX));
      }
    });
    const keepPageStill = (event) => event.target.closest?.(".slider") && event.preventDefault();
    card.addEventListener("touchstart", keepPageStill, { passive: false });
    const release = ({ pointerId }) => held.delete(pointerId);
    card.addEventListener("pointerup", release);
    card.addEventListener("pointercancel", release);
  };

  // src/cards/graph/card.js
  var SMALLEST2 = 60;
  var LOWEST_GRAPH = 120;
  var PARTS_TO_LEAVE_OUT = ["no-legend", "no-zoom", "no-chips", "no-ranges"];
  var TIP_STAYS = 1e4;
  var TIP_SPACE = 12;
  var KEY_STEP = 15;
  var HOUR5 = 60;
  var cardCount = 0;
  var settingsFromHouse = async (hass) => {
    const house = await findCard(hass, "custom:dayhouse-house-card");
    const shared = Object.keys(SHARED_SETTINGS).filter((key) => house && key in house);
    return Object.fromEntries(shared.map((key) => [key, house[key]]));
  };
  var DayhouseGraphCard = class extends DayhouseCard {
    static getConfigElement() {
      return document.createElement("dayhouse-graph-card-editor");
    }
    static async getStubConfig(hass) {
      const settings = await settingsFromHouse(hass);
      return Object.keys(settings).length ? settings : readEnergyDashboard(hass);
    }
    _level = "day";
    // day, month (its days) or year (twelve months)
    _day = null;
    // null: today
    _month = null;
    // null: this month
    _range = "day";
    // the id of a button, or { from, to }
    _hiddenBars = [];
    _place = null;
    // where the values are read: a minute, or the number of a bar
    _history = new DayHistory(() => this.draw());
    _bars = new BarStore(() => this.draw());
    _scenes = new DayScenes(this._history, `dayhouse-graph-${cardCount++}-`);
    get css() {
      return graph_default;
    }
    getCardSize() {
      return 8;
    }
    getGridOptions() {
      return { columns: 12, min_columns: 9, rows: "auto", min_rows: 4 };
    }
    normalize(raw) {
      const config = normalize2(raw);
      this._choices = new Choices(config);
      this._lines = null;
      if (!config.past_days) {
        this._day = null;
      }
      if (!config.bars) {
        this._level = "day";
      }
      return config;
    }
    stores() {
      return {};
    }
    built() {
      const { card } = this;
      watchReading(card, {
        read: (x) => this._readAt(x),
        leave: () => this._stopReading(),
        lift: () => {
          this._tipTimer = setTimeout(() => this._stopReading(), TIP_STAYS);
        }
      });
      watchSlider(card, {
        grab: (place, reach) => this._grab(place * DAY_MINUTES4, reach * DAY_MINUTES4),
        drag: (held, place) => this._drag(held, place * DAY_MINUTES4)
      });
      watchPinch(card, {
        isOn: () => this._level === "day" && this.config.pinch,
        start: (x) => {
          const { view, frame } = this._shown;
          this._pinch = { minute: frame.minuteAt(x), length: view.to - view.from, frame };
        },
        move: (x, stretch2) => {
          const { minute, length, frame } = this._pinch;
          const place = (x - frame.left) / (frame.right - frame.left);
          this._zoomTo(zoomAround(minute, place, length / stretch2));
        }
      });
      card.addEventListener("keydown", (event) => this._pressed(event));
      card.addEventListener("change", ({ target }) => {
        const day = target.matches("input[type=date]") ? keyDay(target.value) : null;
        if (day) {
          this._goTo(day);
        }
      });
    }
    // ---- drawing ----
    render() {
      const { config, hass } = this;
      const lines = availableLines(config, hass);
      const key = lines.map(({ id, name, parts }) => `${id} ${name} ${parts.length}`).join();
      if (!this._lines || key !== this._linesKey) {
        this._lines = lines;
        this._linesKey = key;
      }
      if (!lines.length) {
        return { html: emptyView(), className: "empty" };
      }
      const { slider } = this._choices.values;
      const hasLegend = config.peak || config.power_cuts || config.data_gaps;
      const classes = {
        "with-zoom": slider,
        "with-ranges": config.range_buttons,
        "with-legend": hasLegend,
        bars: this._level !== "day"
      };
      const className = Object.keys(classes).filter((name) => classes[name]);
      return { html: frameView(), className: className.join(" ") };
    }
    fit() {
      this._layout = null;
      this._paintedState = null;
    }
    painted() {
      if (!this._lines.length) {
        return;
      }
      this._arrange();
      const chart = this.card.querySelector(".chart");
      const size = { width: chart.clientWidth, height: chart.clientHeight };
      if (Math.min(size.width, size.height) >= SMALLEST2) {
        if (this._level === "day") {
          this._paintDay(size);
        } else {
          this._paintBars(size);
        }
      }
    }
    // In a low card the graph keeps its room, and other parts go
    _arrange() {
      const layout = `${this.clientWidth}x${this.clientHeight}`;
      if (layout === this._layout) {
        return;
      }
      this._layout = layout;
      const { card } = this;
      const chart = card.querySelector(".chart");
      card.classList.remove(...PARTS_TO_LEAVE_OUT);
      for (const name of PARTS_TO_LEAVE_OUT) {
        const isLow = chart.clientHeight < LOWEST_GRAPH;
        if (isLow) {
          card.classList.add(name);
        }
      }
    }
    // Whether something is different from the last time
    _isNew(...state) {
      const next = JSON.stringify(state);
      const isNew = next !== this._paintedState;
      this._paintedState = next;
      return isNew;
    }
    _paintDay(size) {
      const { hass, config } = this;
      const today = midnight(/* @__PURE__ */ new Date());
      const day = this._day || today;
      const isToday = !this._day;
      const clock = makeClock(hass);
      const lines = this._lines;
      const choices = this._choices;
      const scene = this._scenes.make({
        hass,
        config,
        lines,
        choices,
        day,
        isToday,
        range: this._range,
        clock
      });
      scene.size = size;
      const { status, version: version2, view, now, options, peak } = scene;
      const minute = now === null ? null : Math.floor(now);
      const place = hass.config?.latitude;
      if (!this._isNew(Number(day), status, version2, view, minute, options, size, peak, place, clock(day))) {
        return;
      }
      const drawing = drawDay(scene);
      this._shown = { ...drawing, scene, view };
      this._paintPlot(drawing.html, size);
      this._paintHead(this._dayHead(day, today, scene));
      this.paintPart(".chips", chipsView(this._lineChips(scene), { hasMore: true }));
      this.paintPart(".overview", overviewView(scene.model, options.peak ? peak : null));
      this.paintPart(".marks", marksView(scene.texts.hour));
      const body = this.card.querySelector(".body");
      body.style.setProperty("--right", `${size.width - drawing.frame.right}px`);
      placeWindow(this.card.querySelector(".slider"), view, scene.texts.time);
      this.paintPart(".ranges", rangesView(scene.buttons, this._range));
      this.paintPart(".legend", legendView(this._legend(scene)));
      this._paintCursor();
    }
    _dayHead(day, today, { view, texts }) {
      const { config } = this;
      const isWhole = isWholeDay(view);
      return {
        title: this._dayName(day, today),
        detail: isWhole ? "whole day" : texts.span(view),
        isZoomed: !isWhole,
        day: config.past_days ? day : null,
        today,
        canMove: config.past_days,
        isLast: !this._day
      };
    }
    _dayName(day, today) {
      const daysAgo = dayDiff(today, day);
      if (daysAgo < 2) {
        return daysAgo ? "Yesterday" : this.config.title || "Today";
      }
      const isThisYear = day.getFullYear() === today.getFullYear();
      return dateText2(day, this._language, {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: isThisYear ? void 0 : "numeric"
      });
    }
    _lineChips({ model, view }) {
      const { chips } = this._choices.values;
      return model.lines.filter(({ id }) => chips.includes(id)).map((line2) => ({
        ...line2,
        isOn: this._choices.isShown(line2.id),
        value: this.config.totals ? amountText(line2, view) : ""
      }));
    }
    _legend({ model, options, peak }) {
      return {
        peak: peak && options.peak,
        cuts: options.power_cuts,
        gaps: options.data_gaps,
        silence: model.gaps.reduce((sum2, { from, to }) => sum2 + to - from, 0)
      };
    }
    _paintBars(size) {
      const { hass, config } = this;
      const thisMonth = firstOfMonth(/* @__PURE__ */ new Date());
      const month = this._month || thisMonth;
      const { status, bars } = this._bars.get(hass, config, this._level, month);
      if (!this._isNew(this._level, Number(month), status, bars, this._hiddenBars, size, this._language)) {
        return;
      }
      const drawing = drawBars({
        size,
        bars,
        status,
        level: this._level,
        hidden: this._hiddenBars,
        language: this._language,
        now: /* @__PURE__ */ new Date()
      });
      this._shown = { ...drawing, bars };
      this._paintPlot(drawing.html, size);
      this._paintHead(this._barsHead(month, thisMonth));
      const chips = availableSeries(bars).map((series) => ({
        ...series,
        fill: 1,
        isOn: !this._hiddenBars.includes(series.id),
        value: config.totals ? kwhText(sumOf(bars, series.id)) : ""
      }));
      this.paintPart(".chips", chipsView(chips, { hasMore: false }));
      const next = this._level === "year" ? "month to see its days" : "day to open it";
      this.paintPart(".legend", config.past_days || this._level === "year" ? `<span>Tap a ${next}</span>` : "");
      this._paintCursor();
    }
    _barsHead(month, thisMonth) {
      const name = (date, options) => dateText2(date, this._language, options);
      const isYear = this._level === "year";
      const isLast = month >= thisMonth;
      if (!isYear) {
        return {
          title: name(month, { month: "long", year: "numeric" }),
          detail: "each day",
          canMove: true,
          isLast
        };
      }
      const first = firstOfMonth(month, -11);
      const isOneYear = first.getFullYear() === month.getFullYear();
      const from = name(first, { month: "short", year: isOneYear ? void 0 : "numeric" });
      const to = name(month, { month: "short", year: "numeric" });
      return { title: "12 months", detail: `${from} – ${to}`, canMove: true, isLast };
    }
    _paintPlot(html, { width, height }) {
      this.paintPart(".plot", html).setAttribute("viewBox", `0 0 ${width} ${height}`);
      this.card.querySelector(".cursor").setAttribute("viewBox", `0 0 ${width} ${height}`);
    }
    _paintHead(head) {
      const { bars: hasBars } = this.config;
      this.paintPart(".head", headView({ ...head, hasBars, level: this._level }));
    }
    get _language() {
      return this.hass.locale?.language;
    }
    // ---- reading values ----
    _paintCursor() {
      const found = this._place === null ? null : this._found();
      this.card.querySelector(".chart").classList.toggle("reading", Boolean(found));
      this.paintPart(".cursor", found ? cursorView({ ...found, frame: this._shown.frame }) : "");
      const tip = this.paintPart(".tip", found ? tipView(found.title, found.rows) : "");
      if (found) {
        const { x } = found;
        const { width } = this._shown.frame;
        const after = x + TIP_SPACE;
        const fitsAfter = after + tip.offsetWidth <= width;
        const left = fitsAfter ? after : Math.max(0, x - TIP_SPACE - tip.offsetWidth);
        tip.style.transform = `translateX(${Math.round(left)}px)`;
      }
    }
    _found() {
      const { scene, bars, frame, slot } = this._shown;
      if (scene) {
        return readDay(scene, this._shown, this._place);
      }
      const bar = bars[this._place];
      const isDay = this._level === "month";
      const series = availableSeries(bars).filter(({ id }) => !this._hiddenBars.includes(id));
      const rows = series.filter(({ id }) => Number.isFinite(bar?.[id])).map(({ id, name, color }) => ({ color, text: `${name} ${kwhText(bar[id])}` }));
      if (!rows.length) {
        return null;
      }
      const options = isDay ? { weekday: "short", day: "numeric", month: "short" } : { month: "long", year: "numeric" };
      const title = dateText2(bar.from, this._language, options);
      return { x: frame.left + (this._place + 0.5) * slot, title, rows, dots: [] };
    }
    _readAt(x) {
      const shown = this._shown;
      if (!shown) {
        return;
      }
      clearTimeout(this._tipTimer);
      const { frame, bars, slot } = shown;
      const inside = Math.max(frame.left, Math.min(frame.right - 1, x));
      this._place = bars ? Math.floor((inside - frame.left) / slot) : frame.minuteAt(inside);
      this._paintCursor();
    }
    _stopReading() {
      clearTimeout(this._tipTimer);
      if (this._place !== null) {
        this._place = null;
        this._paintCursor();
      }
    }
    // ---- zoom ----
    _zoomTo(view) {
      this._range = isWholeDay(view) ? "day" : view;
      this._stopReading();
      this.draw();
    }
    _grab(minute, reach) {
      const { view } = this._shown;
      const [toStart, toEnd] = [Math.abs(minute - view.from), Math.abs(minute - view.to)];
      if (Math.min(toStart, toEnd) <= reach) {
        return { edge: toStart <= toEnd ? "from" : "to" };
      }
      const isInWindow = !isWholeDay(view) && minute > view.from && minute < view.to;
      return isInWindow ? { offset: minute - view.from } : { start: minute };
    }
    _drag({ edge: edge2, offset, start }, minute) {
      const { view } = this._shown;
      if (edge2) {
        this._zoomTo(moveEdge(view, edge2, minute));
      } else if (offset !== void 0) {
        this._zoomTo(slideTo(view, minute - offset));
      } else {
        this._zoomTo(between(start, minute) || view);
      }
    }
    _pressed(event) {
      const { edge: edge2 } = event.target.dataset;
      const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      const isChart = event.target.matches(".chart");
      if (!this._shown || !edge2 && !isChart) {
        return;
      }
      if (direction) {
        event.preventDefault();
        if (edge2) {
          const { view } = this._shown;
          this._zoomTo(moveEdge(view, edge2, view[edge2] + direction * (event.shiftKey ? HOUR5 : KEY_STEP)));
        } else {
          this._readNext(direction * (event.shiftKey ? HOUR5 / KEY_STEP : 1));
        }
      } else if (event.key === "Escape") {
        this._stopReading();
      } else if (event.key === "Enter" && isChart && this._shown.bars && this._place !== null) {
        this._openBar(this._place);
      }
    }
    _readNext(steps2) {
      const { bars, scene, view } = this._shown;
      const clamp3 = (value, min, max) => Math.max(min, Math.min(max, value));
      if (bars) {
        this._place = clamp3((this._place ?? (steps2 > 0 ? -1 : bars.length)) + steps2, 0, bars.length - 1);
      } else {
        const last = Math.min(view.to, scene.model.end) - 1;
        this._place = clamp3((this._place ?? last) + steps2 * KEY_STEP, view.from, last);
      }
      this._paintCursor();
    }
    // ---- buttons ----
    click(button, action) {
      const value = button?.dataset.v;
      const actions = {
        line: () => this._toggle(value),
        range: () => this._zoomToButton(value),
        move: () => this._move(Number(value)),
        level: () => this._showLevel(value),
        open: () => this._openBar(Number(value)),
        more: () => this._openLines(),
        date: () => this._pickDate(button)
      };
      actions[action]?.();
    }
    _toggle(id) {
      if (this._level === "day") {
        this._choices.toggleLine(id);
      } else {
        const hidden = this._hiddenBars;
        this._hiddenBars = hidden.includes(id) ? hidden.filter((other) => other !== id) : [...hidden, id];
      }
      this.draw();
    }
    _zoomToButton(id) {
      this._range = id;
      this._stopReading();
      this.draw();
    }
    _goTo(day) {
      const today = midnight(/* @__PURE__ */ new Date());
      this._day = day < today ? day : null;
      this._level = "day";
      this._stopReading();
      this.draw();
    }
    _move(direction) {
      const now = /* @__PURE__ */ new Date();
      if (this._level === "day") {
        this._goTo(addDays(this._day || now, direction));
        return;
      }
      const months2 = direction * (this._level === "year" ? 12 : 1);
      const month = firstOfMonth(this._month || now, months2);
      this._month = month < firstOfMonth(now) ? month : null;
      this._stopReading();
      this.draw();
    }
    _showLevel(level) {
      this._level = level;
      this._month = null;
      this._day = null;
      this._range = "day";
      this._stopReading();
      this.draw();
    }
    _openBar(index) {
      const bar = this._shown.bars?.[index];
      if (!bar) {
        return;
      }
      if (this._level === "year") {
        const isThisMonth = bar.from >= firstOfMonth(/* @__PURE__ */ new Date());
        this._level = "month";
        this._month = isThisMonth ? null : bar.from;
        this._stopReading();
        this.draw();
      } else if (this.config.past_days) {
        this._range = "day";
        this._goTo(bar.from);
      }
    }
    _pickDate(input) {
      try {
        input.showPicker();
      } catch {
      }
    }
    _openLines() {
      const opened = openLines(this.shadowRoot, {
        choices: this._choices,
        lines: () => {
          const { scene, view } = this._shown;
          return scene.model.lines.map((line2) => ({ ...line2, value: amountText(line2, view) }));
        },
        hasPeak: this.config.peak,
        changed: () => this.draw()
      });
      this.openWindow(opened, isLight(this.card));
    }
  };

  // src/shared/energy-fields.js
  var solarFields = () => [field.sensors("solar_power", "Power, one sensor for each group of panels")];
  var batteryFields = () => [
    field.sensor("battery_level", "Charge, in percent"),
    field.sensor("battery_power", "Power"),
    field.on(
      "battery_invert",
      "A plus number means charging",
      "Turn on when “charging” and “in use” are the wrong way round"
    ),
    field.sensor("battery_voltage", "Voltage (optional)")
  ];
  var gridFields = () => [
    field.sensor("grid_power", "Power"),
    field.on(
      "grid_invert",
      "A plus number means selling",
      "Turn on when “buying” and “selling” are the wrong way round"
    ),
    field.sensor("grid_voltage", "Voltage (optional)"),
    field.sensor("grid_connected", "Connected (optional)", "Off means a power cut", [
      "binary_sensor",
      "sensor"
    ])
  ];
  var nameFields = (list, data) => data[list].map(
    (entity) => field.text(nameField(list, entity), `Name of ${entity}`, "Empty: as in Home Assistant")
  );
  var homeFields = (data) => [
    field.sensor(
      "home_power",
      "Power of the home (optional)",
      "Empty: worked out from solar, battery and grid"
    ),
    field.sensors("appliances", "Appliances, by their power"),
    ...nameFields("appliances", data)
  ];
  var peakFields = (data, ...more) => {
    const show = field.on("peak", "My power has peak hours");
    if (!data.peak) {
      return [show];
    }
    const times = [
      ["peak_start", "Start"],
      ["peak_end", "End"]
    ].filter(([key]) => !data[sensorField(key)]);
    return [
      show,
      ...times.length ? [field.row(...times.map(([key, label]) => field.time(key, label)))] : [],
      field.timeSensor(sensorField("peak_start"), "Start from a sensor (optional)"),
      field.timeSensor(
        sensorField("peak_end"),
        "End from a sensor (optional)",
        "The sensor holds a time like 17:00, or a date with a time"
      ),
      ...more
    ];
  };
  var countText = (number, word) => {
    if (!number) {
      return `No ${word}s`;
    }
    return number === 1 ? `1 ${word}` : `${number} ${word}s`;
  };
  var peakSummary = (data) => {
    if (!data.peak) {
      return "Off";
    }
    const [start, end] = PEAK_TIMES.map((key) => data[sensorField(key)] ? null : data[key].slice(0, 5));
    return start || end ? `${start || "a sensor"} to ${end || "a sensor"}` : "Start and end from sensors";
  };

  // src/cards/graph/editor-data.js
  var HOURS2 = [0, 1, 2, 3, 4, 8, 24];
  var LINES = [
    ["solar", "Solar"],
    ["home", "Home"],
    ["battery", "Battery"],
    ["grid", "Grid"],
    ["level", "Battery %"],
    ["voltage", "Battery V"],
    ["grid_voltage", "Grid V"]
  ];
  var SENSOR_KEYS = [
    "solar_power",
    "battery_level",
    "battery_power",
    "grid_power",
    "home_power",
    "appliances"
  ];
  var toForm2 = (raw) => {
    const config = normalize2(raw);
    return {
      ...config,
      ...namedToForm("appliances", config.appliances),
      ...peakTimesToForm(config),
      every_reading: String(config.every_reading)
      // a list has texts
    };
  };
  var valueFromForm2 = (key, data) => {
    const value = data[key];
    if (key === "appliances") {
      return namedFromForm(key, data);
    }
    if (PEAK_TIMES.includes(key)) {
      return peakTimeFromForm(key, data);
    }
    if (key === "every_reading") {
      return normalize2({ [key]: value })[key];
    }
    if (Array.isArray(DEFAULTS2[key])) {
      return (value || []).filter(Boolean);
    }
    return value ?? DEFAULTS2[key];
  };
  var toConfig2 = (data, raw) => {
    const config = { ...raw };
    for (const [key, fallback] of Object.entries(DEFAULTS2)) {
      setUnlessDefault(config, key, valueFromForm2(key, data), fallback);
    }
    return config;
  };
  var hasNoSensors = (raw) => SENSOR_KEYS.every((key) => isSame(normalize2(raw)[key], normalize2({})[key]));
  var linesSchema = (data) => [
    field.several("lines", "Lines at first", [
      ...LINES,
      ...data.appliances.map((entity) => [entity, data[`appliances|${entity}`] || entity])
    ]),
    field.on("remember", "Remember what each person chooses", "Kept on their own device"),
    field.on("totals", "Show the energy beside each line")
  ];
  var shadingSchema = () => [
    field.on("power_cuts", "Shade power cuts", "Needs the grid's “connected” sensor or its voltage"),
    field.on("data_gaps", "Shade times without data")
  ];
  var zoomSchema = () => [
    field.on("slider", "Slider under the graph"),
    field.on("range_buttons", "Buttons for parts of the day"),
    field.on("pinch", "Zoom with two fingers"),
    field.pick(
      "every_reading",
      "Draw every reading",
      HOURS2.map((hours) => [String(hours), hoursText(hours)]),
      "Otherwise the graph has averages of five minutes"
    )
  ];
  var hoursText = (hours) => {
    if (hours === 0) {
      return "Never";
    }
    return hours === 24 ? "Always" : `When ${hours} ${hours === 1 ? "hour" : "hours"} or less are shown`;
  };
  var pastSchema = () => [
    field.on("past_days", "Go back to other days"),
    field.on("bars", "Months and days as bars", "From the meters of the Energy dashboard")
  ];
  var lookSchema2 = () => [
    field.text("title", "Title"),
    field.on("highest", "Mark the highest point of solar"),
    field.on("sun_path", "Show the path of the sun, with sunrise and sunset")
  ];
  var onText = (data, names) => {
    const shown = Object.keys(names).filter((key) => data[key]);
    return shown.length ? shown.map((key) => names[key]).join(", ") : "Off";
  };
  var chosenText = (isChosen, text2) => isChosen ? text2 : "Choose a sensor";
  var SECTIONS2 = [
    {
      id: "solar",
      icon: "sun",
      title: "Solar",
      summary: ({ solar_power: sensors }) => chosenText(sensors.length > 0, `${countText(sensors.length, "group")} of panels`),
      schema: solarFields
    },
    {
      id: "battery",
      icon: "battery",
      title: "Battery",
      summary: (data) => chosenText(data.battery_level || data.battery_power, "Charge, power and voltage"),
      schema: batteryFields
    },
    {
      id: "grid",
      icon: "pylon",
      title: "Grid",
      summary: (data) => chosenText(data.grid_power, "Buying and selling"),
      schema: gridFields
    },
    {
      id: "home",
      icon: "home",
      title: "Home and appliances",
      summary: (data) => countText(data.appliances.length, "appliance"),
      schema: homeFields
    },
    { id: "peak", icon: "bolt", title: "Peak hours", summary: peakSummary, schema: (data) => peakFields(data) },
    {
      id: "lines",
      icon: "list",
      title: "Lines",
      summary: (data) => `${countText(data.lines.length, "line")} at first`,
      schema: linesSchema
    },
    {
      id: "shading",
      icon: "hourglass",
      title: "Shading",
      summary: (data) => onText(data, { power_cuts: "Power cuts", data_gaps: "Times without data" }),
      schema: shadingSchema
    },
    {
      id: "zoom",
      icon: "clock",
      title: "Zoom",
      summary: (data) => onText(data, { slider: "Slider", range_buttons: "Buttons", pinch: "Two fingers" }),
      schema: zoomSchema
    },
    {
      id: "past",
      icon: "bars",
      title: "Past days and months",
      summary: (data) => onText(data, { past_days: "Days", bars: "Bars" }),
      schema: pastSchema
    },
    {
      id: "look",
      icon: "palette",
      title: "Look",
      summary: (data) => onText(data, { highest: "Highest point", sun_path: "Path of the sun" }),
      schema: lookSchema2
    }
  ];

  // src/cards/graph/editor.js
  var SOURCES2 = {
    house: { read: settingsFromHouse, missing: "There is no Energy house card on this dashboard." },
    dashboard: { read: readEnergyDashboard, missing: "The Energy dashboard has no power sensors." }
  };
  var DayhouseGraphCardEditor = class extends SectionEditor {
    sections() {
      return SECTIONS2;
    }
    toForm(config) {
      return toForm2(config);
    }
    toConfig(values, config) {
      return toConfig2(values, config);
    }
    found(hass, config) {
      if (!hasNoSensors(config)) {
        return {
          ok: true,
          text: "The sensors are set. Everything else can stay as it is."
        };
      }
      return {
        ok: false,
        text: `${this._missing || "No sensors are chosen yet."}
        <button type="button" data-from="house">Copy from the Energy house card</button>
        <button type="button" data-from="dashboard">Fill in from the Energy dashboard</button>`
      };
    }
    async pressed(button) {
      const source = SOURCES2[button.dataset.from];
      const settings = await source.read(this.hass);
      this._missing = Object.keys(settings).length ? "" : source.missing;
      this.change({ ...this._config, ...settings });
      this.update();
    }
  };

  // src/cards/house/config.js
  var DEFAULTS3 = {
    solar: true,
    // these three show a part of the picture once its sensor is set
    battery: true,
    grid: true,
    solar_split: true,
    // a group of panels for each sensor
    solar_numbers: false,
    // the power of each group on its panels
    ...SHARED_SETTINGS,
    big_loads_off: 60,
    // marks on the battery, in percent
    shutdown: 20,
    day_bar: true,
    show_totals: true,
    totals: [],
    // "sensor.solar_today" or { entity, name }
    car: true,
    // these two show once a sensor is set
    car_power: "",
    car_level: "",
    car_home: "",
    // off or away: its place is empty
    car_color: "white",
    motorbike: true,
    motorbike_power: "",
    motorbike_level: "",
    motorbike_home: "",
    vehicle_place: "auto",
    home_without_charging: false,
    // true: takes the power of the vehicles off the home
    view: "side",
    labels: "top",
    roof: "charcoal",
    walls: "blue",
    inverter: "large",
    battery_look: "line",
    battery_size: "medium",
    grid_line: "path",
    grid_pole: "wires",
    line_style: "dashes",
    arrows: false,
    flow_speed: true,
    // faster with more power
    line_speed: "normal"
    // without flow_speed
  };
  var LABELS = ["top", "beside", "both"];
  var VIEWS2 = ["side", "front", "picture", "line", "inside", "blueprint", "ring"];
  var ROOFS = ["charcoal", "terracotta", "slate"];
  var WALLS = ["blue", "white", "sand"];
  var LINE_STYLES = ["dashes", "narrow", "dots", "comets", "lightning", "shooting", "beads", "calm"];
  var LINE_SPEEDS = ["very_slow", "slow", "normal", "fast", "very_fast"];
  var INVERTERS = ["large", "medium", "plain"];
  var BATTERY_LOOKS = ["line", "lamps", "bar"];
  var BATTERY_SIZES = ["small", "medium", "large"];
  var GRID_LINES = ["path", "wire"];
  var GRID_POLES = ["none", "simple", "wires", "transformer", "tower", "cabinet"];
  var CAR_COLORS = ["white", "red", "blue", "grey", "black"];
  var VEHICLE_PLACES = ["auto", "driveway", "front"];
  var VEHICLES = ["car", "motorbike"];
  var FLAT_VIEWS = { picture: ["roof", "walls"], line: [], inside: ["roof"], blueprint: [], ring: [] };
  var has3dHouse = ({ view }) => !(view in FLAT_VIEWS);
  var CHOICES2 = {
    view: VIEWS2,
    labels: LABELS,
    roof: ROOFS,
    walls: WALLS,
    inverter: INVERTERS,
    battery_look: BATTERY_LOOKS,
    battery_size: BATTERY_SIZES,
    grid_line: GRID_LINES,
    grid_pole: GRID_POLES,
    line_style: LINE_STYLES,
    line_speed: LINE_SPEEDS,
    car_color: CAR_COLORS,
    vehicle_place: VEHICLE_PLACES
  };
  var PERCENT = { min: 0, max: 100 };
  var NAMED_LISTS = ["appliances", "totals"];
  var normalizeValue3 = (key, value, fallback) => {
    if (NAMED_LISTS.includes(key)) {
      return asNamedEntities(value);
    }
    if (PEAK_TIMES.includes(key)) {
      return asPeakTime(value, fallback);
    }
    if (CHOICES2[key]) {
      return asChoice(value, CHOICES2[key], fallback);
    }
    if (typeof fallback === "number") {
      return asInteger(value, PERCENT, fallback);
    }
    if (typeof fallback === "boolean") {
      return asBoolean(value, fallback);
    }
    return Array.isArray(fallback) ? asEntities(value) : asEntity(value);
  };
  var normalize3 = (raw) => Object.fromEntries(
    Object.entries(DEFAULTS3).map(([key, fallback]) => [key, normalizeValue3(key, raw?.[key], fallback)])
  );
  var solarSourceId = (index) => `solar-${index + 1}`;
  var partsOf = (config) => ({
    solar: config.solar && config.solar_power.length > 0,
    battery: config.battery && Boolean(config.battery_level || config.battery_power),
    grid: config.grid && Boolean(config.grid_power)
  });
  var vehiclesOf = (config) => VEHICLES.filter((id) => config[id] && Boolean(config[`${id}_power`] || config[`${id}_level`]));

  // src/cards/house/drawing/battery-size.js
  var BOTTOM = 0.08;
  var TOPS = { small: 1, medium: 1.18, large: 1.42 };
  var CABLE = { usual: 1.02, underTop: 0.1 };
  var batteryShape = (house, size) => {
    const top = TOPS[size];
    return {
      ...house.batteries[size],
      bottom: BOTTOM,
      top,
      cable: Math.min(CABLE.usual, top - CABLE.underTop),
      part: (top - BOTTOM) / (TOPS.large - BOTTOM)
    };
  };
  var heightIn = ({ bottom, part }) => (height) => bottom + (height - bottom) * part;

  // src/cards/house/drawing/camera.js
  var FILLED = { width: 0.94, height: 0.99 };
  var STEPS = 24;
  var projection = ({ eye, direction }) => {
    const length = Math.hypot(...direction);
    const [forwardX, forwardY] = direction.map((part) => part / length);
    return ([x, y2, z]) => {
      const dx = x - eye[0];
      const dy = y2 - eye[1];
      const distance2 = dx * forwardX + dy * forwardY;
      return [(dx * forwardY - dy * forwardX) / distance2, -(z - eye[2]) / distance2];
    };
  };
  var fit2 = (area, house, otherPoints) => {
    const project = projection(house);
    const points = [...house.corners, ...otherPoints].map(project);
    const [xs, ys] = [0, 1].map((axis2) => points.map((point) => point[axis2]));
    const [left, top] = [Math.min(...xs), Math.min(...ys)];
    const width = Math.max(...xs) - left;
    const height = Math.max(...ys) - top;
    const areaWidth = area.right - area.left;
    const areaHeight = area.bottom - area.top;
    const scale = Math.min(FILLED.width * areaWidth / width, FILLED.height * areaHeight / height);
    const x0 = area.left + (areaWidth - width * scale) / 2 - left * scale;
    const y0 = area.top + (areaHeight - height * scale) * 0.6 - top * scale;
    return { project, scale, x0, y0 };
  };
  var houseSize = (area, house, otherPoints) => fit2(area, house, otherPoints).scale;
  var makeCamera = (area, house, otherPoints) => {
    const { project, scale, x0, y0 } = fit2(area, house, otherPoints);
    return (point) => {
      const [x, y2] = project(point);
      return [x * scale + x0, y2 * scale + y0];
    };
  };
  var straightAbove = (camera, point, lineAt) => {
    const [target] = camera(point);
    let left = point[0] - 2;
    let right = point[0] + 2;
    for (let step = 0; step < STEPS; step++) {
      const middle = (left + right) / 2;
      if (camera(lineAt(middle))[0] < target) {
        left = middle;
      } else {
        right = middle;
      }
    }
    return lineAt(left);
  };

  // src/cards/house/drawing/dimensions.js
  var EAVES = 2.05;
  var CABLE_Y = -0.05;
  var WINDOW = { bottom: 0.46, top: 1.24, middle: 0.85 };
  var INVERTER_CABLE = 1.25;

  // src/cards/house/drawing/box.js
  var drawBox = (layer, palette, { from, to, bottom, top, depth }) => {
    const lid = [
      [from, 0, top],
      [to, 0, top],
      [to, -depth, top],
      [from, -depth, top]
    ];
    const side = [
      [from, 0, bottom],
      [from, -depth, bottom],
      [from, -depth, top],
      [from, 0, top]
    ];
    layer.polygon(lid, palette.boxTop);
    layer.polygon(side, palette.boxSide);
    layer.front({ from, to, bottom, top, y: -depth }, layer.gradient(palette.boxFront));
  };
  var onGable = ({ from, to, bottom, top }, out) => [
    [-out, from, bottom],
    [-out, to, bottom],
    [-out, to, top],
    [-out, from, top]
  ];
  var drawGableBox = (layer, palette, { depth, ...box }) => {
    const { from, bottom, top } = box;
    const side = [
      [0, from, bottom],
      [-depth, from, bottom],
      [-depth, from, top],
      [0, from, top]
    ];
    layer.polygon(side, palette.boxSide);
    layer.polygon(onGable(box, depth), layer.gradient(palette.boxFront));
  };

  // src/cards/house/drawing/part-colors.js
  var STATE_COLORS = {
    battery: "batteryText",
    solar: "solarText",
    grid: "gridText",
    selling: "sellingText",
    peak: "peakText"
  };
  var gridColor = ({ power, isPeak }, palette) => {
    if (!isActive(power.grid) || power.grid < 0) {
      return palette.selling;
    }
    return isPeak ? palette.alert : palette.buying;
  };
  var levelColor = (alert, palette) => ({ critical: palette.alert, low: palette.low })[alert] || palette.battery;
  var partColor = (id, { model, palette }) => {
    if (id === "battery") {
      return levelColor(model.alert, palette);
    }
    if (id === "grid") {
      return model.cut ? palette.alert : gridColor(model, palette);
    }
    return palette[id];
  };
  var stateColor = ({ tone }, palette) => palette[STATE_COLORS[tone]];
  var chargeTextColor = ({ alert }, palette) => ({ critical: palette.peakText, low: palette.lowText })[alert];

  // src/cards/house/drawing/battery-bar.js
  var LIGHT_BAR = { bottom: 0.18, top: 1.32 };
  var GLOWS = [
    { size: 0.1, opacity: 0.12 },
    { size: 0.065, opacity: 0.16 },
    { size: 0.03, opacity: 0.24 }
  ];
  var drawBarBattery = (layer, { battery, model, palette }) => {
    const { from, to } = battery.bar;
    const { part } = battery;
    const [bottom, top] = [LIGHT_BAR.bottom, LIGHT_BAR.top].map(heightIn(battery));
    const heightOf2 = (percent3) => bottom + (top - bottom) * percent3 / 100;
    const charge = heightOf2(model.level || 0);
    const color = levelColor(model.alert, palette);
    drawBox(layer, palette, { ...battery, depth: 0.15 });
    layer.front({ ...battery, y: -0.155 }, layer.gradient(palette.batteryFront));
    const shine = { from: to, to: battery.to - 0.08 * part, bottom, top: charge, y: -0.16 };
    layer.front(shine, layer.gradient([color, color], [0.3, 0.12]));
    for (const { size, opacity } of GLOWS) {
      const around = size * part;
      const glow = { from: from - around, to: to + around, bottom: bottom - around, top: charge + around };
      layer.front({ ...glow, y: -0.165 }, color, `fill-opacity="${opacity}"`);
    }
    layer.front({ from, to, bottom, top, y: -0.17 }, palette.lightBar);
    layer.front({ from, to, bottom, top: charge, y: -0.175 }, color, 'class="charge"');
    const reflection = {
      from: from + 0.05 * part,
      to: from + 0.1 * part,
      bottom: bottom + 0.04 * part,
      top: Math.max(bottom + 0.05 * part, charge - 0.04 * part)
    };
    layer.front({ ...reflection, y: -0.18 }, "#fff", 'fill-opacity=".45"');
    for (const percent3 of model.marks) {
      const z = heightOf2(percent3);
      const side = 0.04 * part;
      const mark = { from: from - side, to: to + side, bottom: z - 0.016, top: z + 0.016, y: -0.185 };
      layer.front(mark, palette.mark);
    }
  };

  // src/cards/house/drawing/shapes.js
  var CIRCLE_CORNERS = 28;
  var CORNER_STEPS = 5;
  var STEPS2 = 5;
  var onCurve = ([a, b, c, d], part) => 0.5 * (2 * b + (c - a) * part + (2 * a - 5 * b + 4 * c - d) * part ** 2 + (3 * b - a - 3 * c + d) * part ** 3);
  var smooth = (points) => {
    const last = points.length - 1;
    const line2 = points.slice(0, last).flatMap((_, index) => {
      const around = [index - 1, index, index + 1, index + 2].map(
        (near) => points[Math.min(last, Math.max(0, near))]
      );
      return Array.from(
        { length: STEPS2 },
        (_step, step) => [0, 1].map(
          (axis2) => onCurve(
            around.map((point) => point[axis2]),
            step / STEPS2
          )
        )
      );
    });
    return [...line2, points[last]];
  };
  var channels2 = (color) => [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));
  var mix = (first, second, part) => {
    const others = channels2(second);
    const mixed = channels2(first).map((value, index) => Math.round(value + (others[index] - value) * part));
    return `#${mixed.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
  };
  var circle = (across2, up, radius) => Array.from({ length: CIRCLE_CORNERS }, (_, index) => {
    const angle = index / CIRCLE_CORNERS * 2 * Math.PI;
    return [across2 + Math.cos(angle) * radius, up + Math.sin(angle) * radius];
  });
  var rounded = ({ from, to, bottom, top }, radius, upperRadius = radius) => {
    const corner = (across2, up, size, start) => Array.from({ length: CORNER_STEPS + 1 }, (_, step) => {
      const angle = start + step / CORNER_STEPS * (Math.PI / 2);
      return [across2 + Math.cos(angle) * size, up + Math.sin(angle) * size];
    });
    return [
      ...corner(to - upperRadius, top - upperRadius, upperRadius, 0),
      ...corner(from + upperRadius, top - upperRadius, upperRadius, Math.PI / 2),
      ...corner(from + radius, bottom + radius, radius, Math.PI),
      ...corner(to - radius, bottom + radius, radius, 1.5 * Math.PI)
    ];
  };
  var onFront = (points, out) => points.map(([across2, up]) => [across2, -out, up]);
  var drawDisc = (layer, [x, y2, z], radius, fill, options) => layer.polygon(onFront(circle(x, z, radius), -y2), fill, options);
  var onGround = ({ from, to, near, far }) => [
    [from, near, 0],
    [to, near, 0],
    [to, far, 0],
    [from, far, 0]
  ];
  var drawShadow = (layer, { palette, scale }, place, softness) => {
    const blur = `filter="${layer.blur(softness * scale)}"`;
    layer.polygon(onGround(place), palette.shadow, `fill-opacity="${palette.vehicleShadow}" ${blur}`);
  };

  // src/cards/house/drawing/battery-lamps.js
  var DEPTH = 0.17;
  var WING_DEPTH = 0.12;
  var WING = 0.13;
  var PLUGS = [0.2, 0.36, 0.64, 0.8];
  var PANEL = { bottom: 0.2, top: 1.36, half: 0.17, part: 0.24 };
  var SCREEN = { bottom: 1.17, bar: 1.21, top: 1.31, side: 0.035 };
  var LAMPS = { count: 10, first: 0.32, last: 1.07 };
  var RADIUS = { on: 0.4, off: 0.28, glow: 0.62 };
  var drawCase = (layer, battery, cabinet) => {
    const { from, to, bottom, top } = battery;
    const width = to - from;
    for (const part of PLUGS) {
      const x = from + part * width;
      layer.front(
        { from: x - 0.025, to: x + 0.025, bottom: top, top: top + 0.05, y: -DEPTH / 2 },
        cabinet.black
      );
    }
    drawBox(layer, { ...cabinet, boxFront: cabinet.wings }, { ...battery, depth: WING_DEPTH });
    drawBox(layer, cabinet, {
      from: from + WING * width,
      to: to - WING * width,
      bottom,
      top,
      depth: DEPTH
    });
  };
  var drawLampsBattery = (layer, { battery, model, palette, scale }) => {
    const { cabinet } = palette;
    const { from, to } = battery;
    const height = heightIn(battery);
    const middle = (from + to) / 2;
    const half = Math.min(PANEL.half, (to - from) * PANEL.part);
    const front2 = (points, out, fill, options) => layer.polygon(onFront(points, DEPTH + out), fill, options);
    drawCase(layer, battery, cabinet);
    const panel = {
      from: middle - half,
      to: middle + half,
      bottom: height(PANEL.bottom),
      top: height(PANEL.top)
    };
    front2(rounded(panel, half * 0.95, 0.035), 4e-3, cabinet.black);
    const screen = { from: panel.from + SCREEN.side, to: panel.to - SCREEN.side, y: -DEPTH - 8e-3 };
    const screenBottom = height(SCREEN.bottom);
    layer.front({ ...screen, bottom: screenBottom, top: height(SCREEN.top) }, cabinet.panelScreen);
    layer.front({ ...screen, bottom: screenBottom, top: height(SCREEN.bar) }, cabinet.panelScreenBar);
    const [first, last] = [LAMPS.first, LAMPS.last].map(height);
    const step = (last - first) / (LAMPS.count - 1);
    const color = levelColor(model.alert, palette);
    const lit = model.level ? Math.max(1, Math.round(model.level / 100 * LAMPS.count)) : 0;
    const lamp = (index, radius) => circle(middle, first + index * step, radius * step);
    for (let index = 0; index < LAMPS.count; index++) {
      if (index < lit) {
        front2(lamp(index, RADIUS.glow), 8e-3, color, 'fill-opacity=".3"');
        front2(lamp(index, RADIUS.on), 0.01, color, 'class="charge"');
      } else {
        front2(lamp(index, RADIUS.off), 0.01, cabinet.panelLampOff);
      }
    }
    const marks = model.marks.flatMap((percent3) => {
      const z = first + (percent3 / LAMPS.count - 0.5) * step;
      const [near, far] = [RADIUS.glow * step + 0.015, half - 0.02];
      return [-1, 1].map(
        (side) => onFront(
          [
            [middle + side * near, z],
            [middle + side * far, z]
          ],
          DEPTH + 0.012
        )
      );
    });
    layer.lines(marks, cabinet.panelMark, 0.9 * scale);
  };

  // src/cards/house/drawing/battery-line.js
  var DEPTH2 = 0.17;
  var LINE3 = { bottom: 0.24, top: 1.26, half: 0.045, part: 0.062 };
  var GLOWS2 = [
    { size: 0.13, opacity: 0.1 },
    { size: 0.08, opacity: 0.18 },
    { size: 0.035, opacity: 0.34 }
  ];
  var VENT = { z: 1.14, radius: 0.055 };
  var FOOT = 0.17;
  var MARK = { gap: 0.05, length: 0.1 };
  var drawCabinet = (layer, battery, colors) => {
    const { from, to, bottom } = battery;
    const foot = (to - from) * FOOT;
    for (const start of [from + foot * 0.6, to - foot * 1.6]) {
      layer.front(
        { from: start, to: start + foot, bottom: bottom - 0.05, top: bottom, y: -DEPTH2 * 0.8 },
        colors.foot
      );
    }
    drawBox(layer, colors, { ...battery, depth: DEPTH2 });
    const vent = circle(-DEPTH2 / 2, heightIn(battery)(VENT.z), VENT.radius);
    layer.polygon(
      vent.map(([y2, z]) => [from - 4e-3, y2, z]),
      colors.vent
    );
  };
  var drawLineBattery = (layer, { battery, model, palette, scale }) => {
    const { graphite } = palette;
    const { from, to } = battery;
    const [bottom, top] = [LINE3.bottom, LINE3.top].map(heightIn(battery));
    const middle = (from + to) / 2;
    const half = Math.min(LINE3.half, (to - from) * LINE3.part);
    const heightOf2 = (percent3) => bottom + (top - bottom) * percent3 / 100;
    const drawLight = (end, around, out, fill, options) => {
      const edges = { from: middle - half - around, to: middle + half + around };
      const shape = rounded({ ...edges, bottom: bottom - around, top: end + around }, half + around);
      layer.polygon(onFront(shape, DEPTH2 + out), fill, options);
    };
    drawCabinet(layer, battery, graphite);
    drawLight(top, 0, 4e-3, graphite.track);
    if (model.level) {
      const color = graphite[model.alert || "charge"];
      const charge = Math.max(heightOf2(model.level), bottom + 2 * half);
      GLOWS2.forEach(({ size, opacity }) => drawLight(charge, size, 6e-3, color, `fill-opacity="${opacity}"`));
      drawLight(charge, 0, 0.01, color, 'class="charge"');
      drawLight(charge, -half * 0.6, 0.012, graphite.shine, 'fill-opacity=".55"');
    }
    const marks = model.marks.map((percent3) => {
      const start = middle + half + MARK.gap;
      return onFront(
        [
          [start, heightOf2(percent3)],
          [start + MARK.length, heightOf2(percent3)]
        ],
        DEPTH2 + 0.012
      );
    });
    layer.lines(marks, graphite.mark, 1.3 * scale);
  };

  // src/cards/house/drawing/battery.js
  var LOOKS = { line: drawLineBattery, lamps: drawLampsBattery, bar: drawBarBattery };
  var drawBattery = (layer, view) => LOOKS[view.batteryLook](layer, view);

  // src/cards/house/drawing/layer.js
  var round = (value) => Number(value.toFixed(1));
  var pair = (point) => point.map(round).join(" ");
  var Layer = class {
    /** camera: from makeCamera(). id: starts the names of gradients, which must be unique on the page. */
    constructor(camera, id) {
      this.camera = camera;
      this.id = id;
      this.definitions = [];
      this.shapes = [];
    }
    toString() {
      return `<defs>${this.definitions.join("")}</defs>${this.shapes.join("")}`;
    }
    add(svg) {
      this.shapes.push(svg);
    }
    _define(make) {
      const name = `${this.id}${this.definitions.length}`;
      this.definitions.push(make(name));
      return `url(#${name})`;
    }
    // A fill from one colour at the top to another at the bottom
    gradient([top, bottom], [topOpacity, bottomOpacity] = [1, 1]) {
      return this._define(
        (name) => `<linearGradient id="${name}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${top}" stop-opacity="${topOpacity}"/><stop offset="1" stop-color="${bottom}" stop-opacity="${bottomOpacity}"/></linearGradient>`
      );
    }
    blur(radius) {
      return this._define(
        (name) => `<filter id="${name}" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="${radius}"/></filter>`
      );
    }
    // Whatever draw() adds shows only inside the shape between these points
    clipped(points, draw) {
      const shape = this._define(
        (name) => `<clipPath id="${name}"><polygon points="${this._corners(points)}"/></clipPath>`
      );
      this.add(`<g clip-path="${shape}">`);
      draw();
      this.add("</g>");
    }
    _corners(points) {
      return points.map((point) => this.camera(point).map(round).join(",")).join(" ");
    }
    // A flat shape between points of the house
    polygon(points, fill, options = "") {
      this.add(`<polygon points="${this._corners(points)}" fill="${fill}" ${options}/>`);
    }
    // An upright rectangle that faces the viewer
    front({ from, to, bottom, top, y: y2 }, fill, options) {
      const corners = [
        [from, y2, bottom],
        [to, y2, bottom],
        [to, y2, top],
        [from, y2, top]
      ];
      this.polygon(corners, fill, options);
    }
    // Straight lines, each between two or more points of the house
    lines(lines, stroke, width, options = "") {
      const path2 = lines.map((points) => `M${points.map((point) => pair(this.camera(point))).join("L")}`).join("");
      this.add(`<path d="${path2}" fill="none" stroke="${stroke}" stroke-width="${round(width)}" ${options}/>`);
    }
  };
  var roundedPath = (points, radius) => {
    const towards = (corner, end) => {
      const distance2 = Math.hypot(end[0] - corner[0], end[1] - corner[1]) || 1;
      const part = Math.min(radius / distance2, 0.45);
      return pair([corner[0] + (end[0] - corner[0]) * part, corner[1] + (end[1] - corner[1]) * part]);
    };
    const corners = points.slice(1, -1).map((corner, i) => `L${towards(corner, points[i])}Q${pair(corner)} ${towards(corner, points[i + 2])}`);
    return `M${pair(points[0])}${corners.join("")}L${pair(points.at(-1))}`;
  };

  // src/cards/house/drawing/speed.js
  var USUAL_SPEED = 20;
  var SPEED = { min: 9, perKilowatt: 11, max: 60 };
  var LARGE_DASHES = 28 / 32;
  var STEP2 = 0.05;
  var speedFor = (power) => Math.min(SPEED.max, SPEED.min + SPEED.perKilowatt * Math.abs(power || 0));
  var STEADY = { very_slow: 0.4, slow: 0.65, normal: 1, fast: 1.6, very_fast: 2.5 };
  var setRate = (element, rate) => {
    const rounded2 = Math.round(rate / STEP2) * STEP2;
    if (element.dataset.rate !== String(rounded2)) {
      element.dataset.rate = rounded2;
      element.getAnimations().forEach((animation) => animation.updatePlaybackRate(rounded2));
    }
  };
  var setFlowSpeed = (svg, power, scale, { byPower, lineSpeed }) => {
    const steady = STEADY[lineSpeed];
    for (const line2 of svg.querySelectorAll(".flow")) {
      const speed = byPower ? speedFor(power[line2.dataset.flow]) : USUAL_SPEED * steady;
      const pattern = line2.classList.contains("large") ? LARGE_DASHES : 1;
      const size = line2.classList.contains("scaled") ? 1 : scale;
      setRate(line2, speed * size / USUAL_SPEED * pattern);
    }
    for (const line2 of svg.querySelectorAll(".breath")) {
      setRate(line2, byPower ? 1 : steady);
    }
  };

  // src/cards/house/drawing/strokes.js
  var strokeOf = (path2, scale) => (color, width, opacity = 1, options = "") => `<path d="${path2}" fill="none" stroke="${color}" stroke-width="${round(width * scale)}" stroke-opacity="${opacity}" stroke-linejoin="round" ${options}/>`;
  var travellerOf = (stroke, { id, scale, every, speed = 1 }) => {
    const seconds = (every / (USUAL_SPEED * speed)).toFixed(2);
    return (color, width, opacity, length) => {
      const [piece, gap, end] = [length, every - length, length - every].map((value) => round(value * scale));
      const style = `stroke-dasharray:${piece}px ${gap}px;--from:${piece}px;--to:${end}px;--time:${seconds}s`;
      return stroke(color, width, opacity, `class="flow scaled travel" data-flow="${id}" style="${style}"`);
    };
  };

  // src/cards/house/drawing/lightning.js
  var FASTER = 3.2;
  var TRAVELS = 0.58;
  var SHORTEST2 = 2;
  var LONG = 170;
  var CORNER_EVERY = 6.5;
  var CORNERS = [2.6, -2.1, 1.3, -3.1, 2.2, -1.2, 3.2, -2.5];
  var LIGHTS = [
    { length: 46, width: 8, opacity: 0.13 },
    { length: 38, width: 5, opacity: 0.22 },
    { length: 44, width: 1.5, opacity: 0.4 },
    { length: 32, width: 2.2, opacity: 0.6 },
    { length: 20, width: 2.8, opacity: 1 },
    { length: 13, width: 1.4, opacity: 0.95, isWhite: true }
  ];
  var distance = ([x1, y1], [x2, y2]) => Math.hypot(x2 - x1, y2 - y1);
  var lengthOf = (points) => points.slice(1).reduce((sum2, point, index) => sum2 + distance(points[index], point), 0);
  var jaggedPath = (points, scale) => {
    const corners = [points[0]];
    points.slice(1).forEach((end, index) => {
      const start = points[index];
      const length = distance(start, end) || 1;
      const [x, y2] = [(end[0] - start[0]) / length, (end[1] - start[1]) / length];
      const count = Math.max(1, Math.round(length / (CORNER_EVERY * scale)));
      for (let step = 1; step <= count; step++) {
        const isEnd = step === count && index === points.length - 2;
        const aside = isEnd ? 0 : CORNERS[(corners.length - 1) % CORNERS.length] * scale;
        const along = length * step / count;
        corners.push([start[0] + x * along - y2 * aside, start[1] + y2 * along + x * aside]);
      }
    });
    return `M${corners.map((corner) => corner.map(round).join(" ")).join("L")}`;
  };
  var lightsView = ({ id, color, isPeak, points, scale }, path2) => {
    const stroke = strokeOf(path2, scale);
    const length = lengthOf(points) / scale;
    const seconds = Math.max(SHORTEST2, length / (USUAL_SPEED * FASTER) / TRAVELS);
    const count = length > LONG ? 2 : 1;
    const bolts = Array.from({ length: count }, (_, index) => -seconds * index / count);
    return bolts.flatMap(
      (delay) => LIGHTS.map((light) => {
        const style = `stroke-dasharray:${light.length}px 300px;--from:${light.length}px;--to:${light.length - 100}px;--time:${seconds.toFixed(2)}s;--delay:${delay.toFixed(2)}s`;
        const options = `pathLength="100" class="flow scaled bolt" data-flow="${id}" style="${style}"`;
        const width = light.width * (isPeak ? 1.3 : 1);
        return stroke(light.isWhite ? "#fff" : color, width, light.opacity, options);
      })
    ).join("");
  };

  // src/cards/house/drawing/cables.js
  var CORNER = 6;
  var LARGE = 1.15;
  var CALM = { thinnest: 2.2, perKilowatt: 1.15, most: 6, usual: 1.6, step: 0.4 };
  var THIN_LINE = { width: 2.2, idle: 0.24, moving: 0.32, peak: 0.4 };
  var GLOW = {
    usual: [
      { width: 9, opacity: 0.12 },
      { width: 6.5, opacity: 0.18 },
      { width: 4.6, opacity: 0.26 }
    ],
    peak: [
      { width: 14, opacity: 0.13 },
      { width: 10.5, opacity: 0.2 },
      { width: 7, opacity: 0.32 }
    ]
  };
  var thinLine = ({ color, isMoving, isPeak }, stroke) => {
    const usual = isMoving ? THIN_LINE.moving : THIN_LINE.idle;
    return stroke(color, THIN_LINE.width, isPeak ? THIN_LINE.peak : usual);
  };
  var dashesOf = (widths) => (cable2, stroke) => {
    const { id, color, isPeak, scale } = cable2;
    const { dash, glow } = widths[isPeak ? "peak" : "usual"];
    const moving = `class="flow ${scale >= LARGE ? "large" : ""}" data-flow="${id}"`;
    return stroke(color, glow, 0.28, moving) + stroke(color, dash, 1, moving);
  };
  var dashes = dashesOf({ usual: { dash: 3.6, glow: 7.4 }, peak: { dash: 4.4, glow: 9 } });
  var narrow = dashesOf({
    usual: { dash: THIN_LINE.width, glow: 4.6 },
    peak: { dash: THIN_LINE.width, glow: 6 }
  });
  var dots = ({ id, color, isMoving, isPeak }, stroke, palette) => {
    const cable2 = stroke(palette.cable, 2.6);
    if (!isMoving) {
      return cable2 + (isPeak ? stroke(color, 2.6, 0.6) : "");
    }
    const glow = GLOW[isPeak ? "peak" : "usual"].map(({ width, opacity }) => stroke(color, width, opacity));
    return [
      cable2,
      `<g class="${isPeak ? "pulse" : ""}">${glow.join("")}</g>`,
      stroke(color, isPeak ? 3.8 : 2.8),
      stroke("#fff", isPeak ? 2 : 1.5, 0.9, `class="flow dots" data-flow="${id}"`)
    ].join("");
  };
  var comets = (cable2, stroke) => {
    const { color, isPeak } = cable2;
    const travelling = travellerOf(stroke, { ...cable2, every: 78, speed: 1.7 });
    const tail = [
      { length: 46, width: 2.2, opacity: 0.16 },
      { length: 36, width: 2.8, opacity: 0.2 },
      { length: 26, width: 3.4, opacity: 0.28 },
      { length: 16, width: 4, opacity: 0.42 },
      { length: 7, width: 4.6, opacity: 0.8 }
    ];
    const strength = isPeak ? 1.25 : 1;
    const parts = tail.map(
      ({ length, width, opacity }) => travelling(color, width * strength, opacity, length)
    );
    return parts.join("") + travelling("#fff", 2.2, 1, 2);
  };
  var beads = (cable2, stroke) => {
    const { color, isPeak } = cable2;
    const travelling = travellerOf(stroke, { ...cable2, every: 24 });
    const DOT = 0.1;
    return [
      travelling(color, isPeak ? 13 : 11, 0.16, DOT),
      travelling(color, isPeak ? 8.6 : 7.2, 1, DOT),
      travelling("#fff", 3, 0.85, DOT)
    ].join("");
  };
  var lightning = (cable2) => lightsView(cable2, jaggedPath(cable2.points, cable2.scale));
  var shooting = (cable2) => lightsView(cable2, cable2.path);
  var calm = ({ color, power, byPower }, stroke) => {
    const thickness = byPower ? Math.min(CALM.most, Math.abs(power)) * CALM.perKilowatt : CALM.usual;
    const width = CALM.thinnest + Math.round(thickness / CALM.step) * CALM.step;
    return stroke(color, width + 6, 0.2, 'class="breath"') + stroke(color, width);
  };
  var LIGHT = { dashes, narrow, comets, lightning, shooting, beads, calm };
  var drawCable = (layer, cable2, { palette, scale, lineStyle, byPower }) => {
    const points = cable2.points.map(layer.camera);
    const path2 = roundedPath(points, CORNER * scale);
    const stroke = strokeOf(path2, scale);
    const line2 = { ...cable2, points, path: path2, scale, byPower };
    if (lineStyle === "dots") {
      layer.add(dots(line2, stroke, palette));
      return;
    }
    layer.add(thinLine(line2, stroke) + (line2.isMoving ? LIGHT[lineStyle](line2, stroke) : ""));
  };
  var drawCutCable = (layer, points, { palette, scale }) => {
    const path2 = roundedPath(points.map(layer.camera), CORNER * scale);
    const gaps = `stroke-dasharray="${4 * scale} ${4.5 * scale}"`;
    layer.add(strokeOf(path2, scale)(palette.noPower, 2.6, 1, gaps));
  };

  // src/cards/house/drawing/inverter.js
  var INVERTERS2 = {
    large: { bottom: 0.47, top: 1.55, half: 0.4, depth: 0.16 },
    medium: { bottom: 0.56, top: 1.36, half: 0.29, depth: 0.13 },
    plain: { bottom: 0.68, top: 1.28, half: 0.16, depth: 0.1 }
  };
  var FACE = { across: 0.5, down: 0.31, radius: 0.4, flatBelow: 0.8 };
  var LAMP_ROW = { first: 0.29, step: 0.14, down: 0.13, radius: 0.036 };
  var SCREEN2 = { left: 0.27, right: 0.73, top: 0.2, bottom: 0.44 };
  var LIGHTS2 = { left: 0.37, right: 0.63, top: 0.265, bottom: 0.375, radius: 0.062 };
  var CHART = [
    [0.35, 0.36],
    [0.45, 0.3],
    [0.54, 0.34],
    [0.65, 0.27]
  ];
  var COVER = { left: 0.07, right: 0.93, top: 0.58, bottom: 0.95 };
  var SIGN = [
    [0.5, 0.65],
    [0.64, 0.86],
    [0.36, 0.86]
  ];
  var BOLT = [
    [0.515, 0.7],
    [0.48, 0.775],
    [0.52, 0.775],
    [0.49, 0.84]
  ];
  var PLUGS2 = { large: [0.12, 0.29, 0.46, 0.63, 0.8], medium: [0.14, 0.36, 0.58, 0.8] };
  var PLUG = { width: 0.1, height: 0.065 };
  var edge = (color, width) => `stroke="${color}" stroke-width="${width}" stroke-linejoin="round"`;
  var frontOf = (layer, { from, to, bottom, top, depth }) => {
    const [width, height] = [to - from, top - bottom];
    const at2 = ([across2, down]) => [from + across2 * width, -depth - 4e-3, top - down * height];
    const shape = (points, fill, options) => layer.polygon(points.map(at2), fill, options);
    return {
      shape,
      line: (points, color, thickness) => layer.lines([points.map(at2)], color, thickness, 'stroke-linejoin="round"'),
      rectangle: ({ left, right, top: start, bottom: end }, fill, options) => shape(
        [
          [left, start],
          [right, start],
          [right, end],
          [left, end]
        ],
        fill,
        options
      ),
      // radius: a part of the width. flatBelow: where a flat edge cuts it off, as a part of the radius
      disc: ({ across: across2, down, radius, flatBelow = 1 }, fill, options) => shape(
        circle(0, 0, radius).map(([x, y2]) => [
          across2 + x,
          down + Math.min(y2, radius * flatBelow) * width / height
        ]),
        fill,
        options
      )
    };
  };
  var drawPlugs = (layer, { from, to, bottom, depth }, places, color) => {
    const width = to - from;
    for (const place of places) {
      const left = from + place * width;
      const plug = { from: left, to: left + PLUG.width * width, bottom: bottom - PLUG.height, top: bottom };
      layer.front({ ...plug, y: -depth * 0.7 }, color);
    }
  };
  var drawSwitch = (layer, { from, bottom, top, depth }, color) => {
    const at2 = (forward, up) => [from - 4e-3, -depth * forward, bottom + up * (top - bottom)];
    layer.polygon([at2(0.25, 0.14), at2(0.8, 0.14), at2(0.8, 0.24), at2(0.25, 0.24)], color);
  };
  var lampColors = ({ power, parts, cut }, { alert, cabinet }) => {
    const isOn = [isActive(power.solar) || isActive(power.battery), parts.grid && !cut, !cut];
    return [...isOn.map((on) => on ? cabinet.lampOn : cabinet.off), cut ? alert : cabinet.alarmOff];
  };
  var drawLights = (front2, { model, palette, scale }) => {
    const { power } = model;
    const { left, right, top, bottom, radius } = LIGHTS2;
    const center = [(left + right) / 2, (top + bottom) / 2];
    const lights = [
      { place: [left, top], power: power.solar, color: palette.solar },
      { place: [right, top], power: power.grid, color: gridColor(model, palette) },
      { place: [left, bottom], power: power.battery, color: palette.battery },
      { place: [right, bottom], power: power.home, color: palette.home }
    ];
    lights.forEach(({ place }) => front2.line([place, center], palette.cabinet.off, 0.7 * scale));
    lights.forEach(
      ({ place: [across2, down], power: flow, color }) => front2.disc({ across: across2, down, radius }, isActive(flow) ? color : palette.cabinet.off, 'class="light"')
    );
  };
  var drawWhiteInverter = (layer, view, box) => {
    const { model, palette, scale, inverterLook } = view;
    const { cabinet } = palette;
    const isLarge = inverterLook === "large";
    layer.add('<g class="inverter">');
    drawPlugs(layer, box, PLUGS2[inverterLook], cabinet.black);
    drawBox(layer, cabinet, box);
    drawSwitch(layer, box, cabinet.black);
    const front2 = frontOf(layer, box);
    front2.disc(FACE, cabinet.face);
    front2.rectangle(SCREEN2, cabinet.screen, edge(cabinet.screenEdge, 0.9 * scale));
    lampColors(model, palette).forEach(
      (color, index) => front2.disc({ ...LAMP_ROW, across: LAMP_ROW.first + index * LAMP_ROW.step }, color, 'class="lamp"')
    );
    if (isLarge) {
      drawLights(front2, view);
    } else {
      front2.line(CHART, model.cut ? palette.alert : cabinet.lampOn, 1.1 * scale);
    }
    front2.rectangle(COVER, cabinet.cover, edge(cabinet.coverEdge, 0.7 * scale));
    front2.shape(SIGN, cabinet.sign, edge(cabinet.signEdge, 0.6 * scale));
    if (isLarge) {
      front2.line(BOLT, cabinet.signEdge, 0.8 * scale);
    }
    layer.add("</g>");
  };
  var drawInverter = (layer, view) => {
    const { half, ...sizes } = view.inverter;
    const { inverterX } = view.house;
    const box = { ...sizes, from: inverterX - half, to: inverterX + half };
    if (view.inverterLook === "plain") {
      drawBox(layer, view.palette, box);
    } else {
      drawWhiteInverter(layer, view, box);
    }
  };

  // src/cards/house/drawing/car.js
  var CAR = { length: 2.75, width: 1.25, height: 1.02 };
  var BLACK = "#000000";
  var BOTTOM2 = 0.19;
  var CABIN_INSET = 0.12;
  var WHEELS = [0.53, 2.17];
  var WHEEL = { middle: 0.25, arch: 0.285, tyre: 0.25, rim: 0.185, hub: 0.035 };
  var SPOKES = 5;
  var LEVEL_BAR = { from: 0.9, length: 0.9, height: 0.31 };
  var BODY = smooth([
    [0.05, BOTTOM2],
    [0.01, 0.33],
    [0.03, 0.46],
    [0.14, 0.555],
    [0.42, 0.635],
    [0.86, 0.72],
    [1.4, 0.765],
    [2, 0.785],
    [2.45, 0.775],
    [2.7, 0.735],
    [2.745, 0.6],
    [2.73, 0.4],
    [2.68, BOTTOM2]
  ]);
  var CABIN = smooth([
    [0.74, 0.69],
    [1, 0.845],
    [1.27, 0.965],
    [1.55, 1.02],
    [1.85, 1.015],
    [2.12, 0.955],
    [2.38, 0.86],
    [2.64, 0.755]
  ]);
  var SIDE_WINDOW = smooth([
    [0.97, 0.757],
    [1.13, 0.86],
    [1.33, 0.945],
    [1.57, 0.983],
    [1.84, 0.975],
    [2.07, 0.92],
    [2.25, 0.85],
    [2.36, 0.795]
  ]);
  var CABIN_BOTTOM = [
    [2.64, 0.74],
    [0.74, 0.68]
  ];
  var SILL = [
    [0.2, BOTTOM2],
    [2.6, BOTTOM2],
    [2.58, 0.245],
    [0.22, 0.245]
  ];
  var FRONT_LAMP = [
    [0.045, 0.485],
    [0.09, 0.54],
    [0.36, 0.605],
    [0.24, 0.53]
  ];
  var REAR_LAMP = [
    [2.52, 0.675],
    [2.742, 0.655],
    [2.743, 0.615],
    [2.58, 0.64]
  ];
  var MIRROR = [
    [0.99, 0.765],
    [1.13, 0.775],
    [1.14, 0.83],
    [1.02, 0.82]
  ];
  var PILLAR = [
    [1.62, 0.985],
    [1.66, 0.78]
  ];
  var DOOR_LINES = [
    [
      [0.98, 0.735],
      [0.94, 0.55],
      [1, 0.26]
    ],
    [
      [1.66, 0.775],
      [1.66, 0.26]
    ],
    [
      [2.3, 0.775],
      [2.12, 0.56]
    ]
  ];
  var HANDLES = [1.42, 2.02].map((start) => [
    [start, 0.675],
    [start + 0.14, 0.68]
  ]);
  var nearSide = ({ x, y: y2 }) => (points, out = 0) => points.map(([along, z]) => [x + along, y2 - out, z]);
  var drawSurface = (layer, eye, { x, y: y2 }, line2, inset, colorOf) => {
    const [near, far] = [y2 + inset, y2 + CAR.width - inset];
    line2.slice(1).forEach(([nextAlong, nextZ], index) => {
      const [along, z] = line2[index];
      const [run, rise] = [nextAlong - along, nextZ - z];
      const isVisible = run * (eye[2] - z) - rise * (eye[0] - x - along) > 0;
      if (!isVisible) {
        return;
      }
      const color = colorOf(Math.max(0, run / Math.hypot(run, rise)));
      const piece = [
        [x + along, near, z],
        [x + nextAlong, near, nextZ],
        [x + nextAlong, far, nextZ],
        [x + along, far, z]
      ];
      layer.polygon(piece, color, `stroke="${color}" stroke-width=".6"`);
    });
  };
  var drawNose = (layer, { palette }, { x, y: y2 }) => {
    const [near, far] = [y2, y2 + CAR.width];
    const lamps = [
      [0.03, 0.33],
      [CAR.width - 0.33, CAR.width - 0.03]
    ];
    for (const [from, to] of lamps) {
      const lamp = [
        [x + 0.033, near + from, 0.485],
        [x + 0.033, near + to, 0.5],
        [x + 0.078, near + to, 0.535],
        [x + 0.078, near + from, 0.535]
      ];
      layer.polygon(lamp, palette.carLamp);
    }
    const opening = [
      [x + 0.035, near + 0.2, 0.22],
      [x + 0.035, far - 0.2, 0.22],
      [x + 0.012, far - 0.3, 0.31],
      [x + 0.012, near + 0.3, 0.31]
    ];
    layer.polygon(opening, mix(palette.carPaint.shade, BLACK, 0.55));
  };
  var drawSide = (layer, { palette }, place) => {
    const { shade, side, shine } = palette.carPaint;
    const points = nearSide(place);
    layer.polygon(points(BODY), layer.gradient([mix(side, shine, 0.55), mix(side, shade, 0.45)]));
    layer.polygon(points(SILL, 5e-3), mix(shade, BLACK, 0.6));
    layer.polygon(points(FRONT_LAMP, 5e-3), palette.carLamp);
    layer.polygon(points(REAR_LAMP, 5e-3), palette.carRearLamp);
  };
  var drawCabin = (layer, { house, palette, scale }, place) => {
    const { carPaint, carGlass, carGlassShine, carWindow } = palette;
    const points = nearSide(place);
    drawSurface(layer, house.eye, place, CABIN, CABIN_INSET, (up) => mix(carGlass, carGlassShine, up * 0.75));
    layer.polygon(points([...CABIN, ...CABIN_BOTTOM], -CABIN_INSET), mix(carPaint.side, carPaint.shine, 0.5));
    const glass = layer.gradient([mix(carWindow, carGlassShine, 0.35), carWindow]);
    layer.polygon(points(SIDE_WINDOW, 0.01 - CABIN_INSET), glass);
    layer.lines([points(PILLAR, 0.02 - CABIN_INSET)], mix(carPaint.side, BLACK, 0.75), 1.5 * scale);
  };
  var drawDoors = (layer, { palette, scale }, place) => {
    const { shade, side, shine } = palette.carPaint;
    const points = nearSide(place);
    const seam = mix(side, shade, 0.85);
    layer.lines(
      DOOR_LINES.map((line2) => points(line2, 6e-3)),
      seam,
      0.6 * scale
    );
    layer.lines(
      HANDLES.map((line2) => points(line2, 7e-3)),
      seam,
      1.3 * scale,
      'stroke-linecap="round"'
    );
    layer.polygon(points(MIRROR, 0.06), mix(side, shine, 0.3));
  };
  var drawWheel = (layer, { palette }, x, y2) => {
    const at2 = (out) => [x, y2 - out, WHEEL.middle];
    drawDisc(layer, at2(8e-3), WHEEL.arch, mix(palette.carPaint.shade, BLACK, 0.75));
    drawDisc(layer, at2(0.02), WHEEL.tyre, palette.carTyre);
    drawDisc(layer, at2(0.03), WHEEL.rim, palette.carRim);
    for (let spoke = 0; spoke < SPOKES; spoke++) {
      const turn = spoke / SPOKES * 2 * Math.PI + 0.3;
      const point = (radius, angle) => [
        x + Math.cos(turn + angle) * radius,
        y2 - 0.035,
        WHEEL.middle + Math.sin(turn + angle) * radius
      ];
      layer.polygon([point(0.06, 0.62), point(0.165, 0.34), point(0.165, 0.92)], palette.carSpokes);
    }
    drawDisc(layer, at2(0.04), WHEEL.hub, palette.carSpokes);
  };
  var drawLevel = (layer, { palette, scale }, place, level) => {
    const { from, length, height } = LEVEL_BAR;
    const bar = (percent3, color, width, opacity = 1) => {
      const line2 = [
        [from, height],
        [from + length * percent3 / 100, height]
      ];
      const options = `stroke-linecap="round" stroke-opacity="${opacity}"`;
      layer.lines([nearSide(place)(line2, 0.03)], color, width * scale, options);
    };
    bar(100, mix(palette.carPaint.shade, BLACK, 0.45), 3.4);
    bar(level, palette.vehicle, 6.4, 0.3);
    bar(level, palette.vehicle, 2.8);
  };
  var drawCar = (layer, view, place, level) => {
    const { x, y: y2 } = place;
    const { shade, shine } = view.palette.carPaint;
    const shadow = { from: x - 0.1, to: x + CAR.length + 0.1, near: y2 - 0.12, far: y2 + CAR.width + 0.05 };
    drawShadow(layer, view, shadow, 2.6);
    for (const wheel2 of WHEELS) {
      drawDisc(layer, [x + wheel2, y2 + CAR.width - 0.05, WHEEL.middle], WHEEL.tyre, view.palette.carTyre);
    }
    drawSurface(layer, view.house.eye, place, BODY, 0, (up) => mix(shade, shine, 0.15 + up * 0.85));
    drawNose(layer, view, place);
    drawSide(layer, view, place);
    drawCabin(layer, view, place);
    drawDoors(layer, view, place);
    WHEELS.forEach((wheel2) => drawWheel(layer, view, x + wheel2, y2));
    if (level !== null) {
      drawLevel(layer, view, place, level);
    }
  };

  // src/cards/house/drawing/chip.js
  var LETTER2 = 6.1;
  var SIDES = 31;
  var HEIGHT2 = 18;
  var FONT = 11.5;
  var MARGIN4 = 2;
  var chipBox = (text2, [x, y2], { scale, size }) => {
    const width = (text2.length * LETTER2 + SIDES) * scale;
    const height = HEIGHT2 * scale;
    const left = Math.max(MARGIN4, Math.min(size.width - width - MARGIN4, x - width / 2));
    return { left, top: y2 - height / 2, width, height };
  };
  var drawChip = (box, { content, color, opacity = 1 }, { card, scale }) => {
    const [left, top, width, height] = [box.left, box.top, box.width, box.height].map(round);
    const middle = top + height / 2;
    return [
      `<rect x="${left}" y="${top}" width="${width}" height="${height}" rx="${round(height / 2)}" fill="${card}" fill-opacity=".9" stroke="${color}" stroke-opacity="${opacity}"/>`,
      `<circle cx="${round(left + 11 * scale)}" cy="${round(middle)}" r="${round(3.2 * scale)}" fill="${color}" fill-opacity="${opacity}"/>`,
      `<text x="${round(left + 18 * scale)}" y="${round(middle + 4 * scale)}" font-size="${round(FONT * scale)}" font-weight="600" fill="var(--primary-text-color)">${content}</text>`
    ].join("");
  };

  // src/cards/house/drawing/motorbike.js
  var MOTORBIKE = { length: 1.5, width: 0.5, height: 0.9 };
  var ROUND = 'stroke-linecap="round" stroke-linejoin="round"';
  var WHEEL_RADIUS = 0.27;
  var WHEELS2 = [
    [0.27, WHEEL_RADIUS],
    [1.22, WHEEL_RADIUS]
  ];
  var SWINGARM = [WHEELS2[1], [0.86, 0.36]];
  var FORK = [WHEELS2[0], [0.47, 0.8]];
  var SEAT = [
    [0.92, 0.6],
    [1, 0.71],
    [1.3, 0.75],
    [1.46, 0.86],
    [1.5, 0.82],
    [1.36, 0.66],
    [1.1, 0.56]
  ];
  var BODY2 = [
    [0.46, 0.64],
    [0.58, 0.82],
    [0.8, 0.84],
    [1, 0.7],
    [0.92, 0.58],
    [0.62, 0.55]
  ];
  var BATTERY = { from: 0.57, to: 0.92, bottom: 0.25, top: 0.53 };
  var LAMP = [0.39, 0.74];
  var rectangle = ({ from, to, bottom, top }) => [
    [from, bottom],
    [from, top],
    [to, top],
    [to, bottom]
  ];
  var drawWheel2 = (layer, { palette, scale }, [x, y2, z]) => {
    const edge2 = `stroke="${palette.bikeTyreEdge}" stroke-width="${0.8 * scale}"`;
    drawDisc(layer, [x, y2 + 0.08, z], WHEEL_RADIUS, palette.bikeTyre);
    drawDisc(layer, [x, y2, z], WHEEL_RADIUS, palette.bikeTyre, edge2);
    drawDisc(layer, [x, y2 - 0.01, z], 0.17, palette.bikeWheel);
    drawDisc(layer, [x, y2 - 0.02, z], 0.06, palette.bikeMetal);
  };
  var drawBattery2 = (layer, { palette }, shape, level) => {
    shape(rectangle(BATTERY), palette.bikeBattery);
    if (level === null) {
      return;
    }
    const { from, to, bottom, top } = BATTERY;
    const charge = { from: from + 0.02, to: to - 0.02, bottom, top: bottom + (top - bottom) * level / 100 };
    shape(rectangle(charge), palette.vehicle, { out: 0.05, edge: "none" });
  };
  var drawMotorbike = (layer, view, { x, y: y2 }, level) => {
    const { palette, scale } = view;
    const at2 = ([along, z], out = 0) => [x + along, y2 - out, z];
    const shape = (points, fill, { out = 0.04, edge: edge2 = fill } = {}) => {
      const options = `stroke="${edge2}" stroke-width="${1.2 * scale}" stroke-linejoin="round"`;
      layer.polygon(
        points.map((point) => at2(point, out)),
        fill,
        options
      );
    };
    const bar = (points, out) => {
      const line2 = points.map((point) => at2(point, out));
      layer.lines([line2], palette.bikeMetal, 3 * scale, ROUND);
    };
    const shadow = { from: x - 0.05, to: x + MOTORBIKE.length + 0.05, near: y2 - 0.12, far: y2 + 0.22 };
    drawShadow(layer, view, shadow, 1.8);
    WHEELS2.forEach((wheel2) => drawWheel2(layer, view, at2(wheel2)));
    bar(SWINGARM, 0);
    bar(FORK, 0.03);
    shape(SEAT, palette.bikeSeat);
    shape(BODY2, layer.gradient(palette.bikeBody), { edge: palette.bikeEdge });
    drawBattery2(layer, view, shape, level);
    const handlebar = [at2([0.5, 0.88], 0.26), at2([0.47, 0.84], 0.03), at2([0.5, 0.88], -0.2)];
    layer.lines([handlebar], palette.bikeHandle, 2.2 * scale, ROUND);
    const lampEdge = `stroke="${palette.bikeLampEdge}" stroke-width="${0.9 * scale}"`;
    drawDisc(layer, at2(LAMP, 0.05), 0.075, palette.bikeLamp, lampEdge);
  };

  // src/cards/house/drawing/vehicles.js
  var KINDS = {
    car: { size: CAR, draw: drawCar },
    motorbike: { size: MOTORBIKE, draw: drawMotorbike }
  };
  var CHARGER = { half: 0.13, height: 0.21, depth: 0.09 };
  var LAMP2 = { bottom: 0.02, top: 0.1 };
  var LABEL_GAP = 3;
  var drawChargerFeed = (layer, view) => {
    const { model, palette, parking } = view;
    const power = model.power.charger;
    const feed = { id: "charger", points: parking.feed, color: palette.vehicle, power };
    drawCable(layer, { ...feed, isMoving: isActive(power) }, view);
  };
  var drawFrontCharger = (layer, palette, { x, z }) => {
    const { half, height, depth } = CHARGER;
    drawBox(layer, palette, { from: x - half, to: x + half, bottom: z - height, top: z + height, depth });
    const lamp = { from: x - 0.05, to: x + 0.05, bottom: z + LAMP2.bottom, top: z + LAMP2.top };
    layer.front({ ...lamp, y: -depth - 0.01 }, palette.vehicle);
  };
  var drawGableCharger = (layer, palette, { y: y2, z }) => {
    const { height, depth } = CHARGER;
    drawGableBox(layer, palette, { from: y2 - 0.17, to: y2 + 0.17, bottom: z - height, top: z + height, depth });
    const lamp = { from: y2 - 0.07, to: y2 + 0.07, bottom: z + LAMP2.bottom, top: z + LAMP2.top };
    layer.polygon(onGable(lamp, depth + 0.01), palette.vehicle);
  };
  var drawLead = (layer, view, { id, power, isCharging }, { lead }) => {
    const { palette, scale } = view;
    const path2 = roundedPath(lead.map(layer.camera), 6 * scale);
    layer.add(strokeOf(path2, scale)(palette.chargingCable, 3.6));
    drawCable(layer, { id, points: lead, color: palette.vehicle, power, isMoving: isCharging }, view);
    drawDisc(layer, lead.at(-1), 0.045, palette.vehicle);
  };
  var drawEmptyPlace = (layer, { palette }, { x, y: y2 }, { length, width }) => {
    const place = onGround({ from: x, to: x + length, near: y2, far: y2 + width });
    const edge2 = `stroke="${palette.vehicle}" stroke-opacity=".5" stroke-dasharray="4 4"`;
    layer.polygon(place, palette.vehicle, `class="away" fill-opacity=".06" ${edge2}`);
  };
  var drawVehicle = (layer, view, vehicle) => {
    const spot = view.parking.spots[vehicle.id];
    const { size, draw } = KINDS[vehicle.id];
    if (vehicle.isAway) {
      drawEmptyPlace(layer, view, spot, size);
      return;
    }
    const steps2 = [() => drawLead(layer, view, vehicle, spot), () => draw(layer, view, spot, vehicle.level)];
    const ordered = spot.isLeadInFront ? steps2.reverse() : steps2;
    ordered.forEach((step) => step());
  };
  var drawVehicles = (layer, view) => {
    const { model, palette, parking } = view;
    const drawCharger = parking.isOnDriveway ? drawGableCharger : drawFrontCharger;
    drawCharger(layer, palette, parking.charger);
    model.vehicles.forEach((vehicle) => drawVehicle(layer, view, vehicle));
  };
  var labelText = ({ text: text2, short }, { isNarrow }) => isNarrow ? short : text2;
  var labelBox = (vehicle, view) => {
    const place = view.camera(view.parking.spots[vehicle.id].label);
    return { id: vehicle.id, ...chipBox(labelText(vehicle, view), place, view) };
  };
  var isOver = (a, b) => a.left < b.left + b.width && b.left < a.left + a.width && Math.abs(a.top - b.top) < a.height;
  var vehicleLabelBoxes = (view) => {
    const [first, second] = view.model.vehicles.map((vehicle) => labelBox(vehicle, view));
    if (second && isOver(first, second)) {
      const gap = LABEL_GAP * view.scale;
      const beside = first.left + first.width + gap;
      if (beside + second.width <= view.size.width - gap) {
        Object.assign(second, { left: beside, top: first.top });
      } else {
        second.top = first.top + first.height + gap;
      }
    }
    return [first, second].filter(Boolean);
  };
  var drawLabel = (vehicle, box, view) => drawChip(
    box,
    {
      content: labelText(vehicle, view),
      color: view.palette.vehicle,
      opacity: vehicle.isCharging ? 1 : 0.45
    },
    view
  );
  var drawVehicleLabels = (view) => {
    const boxes = vehicleLabelBoxes(view);
    return view.model.vehicles.map((vehicle, index) => drawLabel(vehicle, boxes[index], view)).join("");
  };
  var vehicleOutline = ({ id }, { parking }) => {
    const { x, y: y2 } = parking.spots[id];
    const { length, width, height } = KINDS[id].size;
    const ground2 = onGround({ from: x, to: x + length, near: y2, far: y2 + width });
    return [...ground2, ...ground2.map(([cornerX, cornerY]) => [cornerX, cornerY, height])];
  };

  // src/cards/house/drawing/flow.js
  var atHeight = (z) => (x) => [x, CABLE_Y, z];
  var beforeWindow = atHeight(WINDOW.middle);
  var cableRoutes = ({ battery, camera, gridLine, house: { inverterX, solarRoute: solarRoute3, windows } }) => ({
    solar: solarRoute3(camera),
    battery: [0.62, inverterX - 0.15].map(atHeight(battery.cable)),
    home: [beforeWindow(inverterX + 0.15), beforeWindow(windows[0].from - 0.06)],
    grid: gridLine.route
  });
  var drawCables = (layer, view) => {
    const { model, palette } = view;
    const { parts, power, cut, isPeak } = model;
    const routes = cableRoutes(view);
    const directed2 = (id, isReverse) => isReverse ? [...routes[id]].reverse() : routes[id];
    if (parts.solar) {
      drawCable(layer, cable("solar", routes.solar, palette.solar, power), view);
    }
    if (parts.battery) {
      drawCable(layer, cable("battery", directed2("battery", power.battery < 0), palette.battery, power), view);
    }
    drawCable(layer, cable("home", routes.home, palette.home, power), view);
    if (view.parking) {
      drawChargerFeed(layer, view);
    }
    if (parts.grid && cut) {
      drawCutCable(layer, routes.grid, view);
    } else if (parts.grid) {
      const isSelling = power.grid < 0;
      const grid = cable("grid", directed2("grid", isSelling), gridColor(model, palette), power);
      drawCable(layer, { ...grid, isPeak: isPeak && !isSelling }, view);
    }
  };
  var cable = (id, points, color, power) => ({
    id,
    points,
    color,
    power: power[id],
    isMoving: isActive(power[id])
  });
  var drawArrow = (layer, { from, to, color, isLarge }, { card, scale }) => {
    const [x, y2] = layer.camera(to);
    const [fromX, fromY] = layer.camera(from);
    const angle = Math.atan2(y2 - fromY, x - fromX) * 180 / Math.PI;
    const size = (isLarge ? 5.3 : 4.7) * scale;
    const [back, half, tip, notch] = [-1.15, 0.95, 0.75, -0.75].map((part) => round(part * size));
    layer.add(
      `<path class="arrow" d="M${back} ${-half}L${tip} 0L${back} ${half}L${notch} 0Z" transform="translate(${round(x)} ${round(y2)}) rotate(${round(angle)})" fill="${color}" stroke="${card}" stroke-width="${round(1.1 * scale)}" stroke-linejoin="round" paint-order="stroke"/>`
    );
  };
  var batteryArrow = ({ battery, house, inverter }, isInUse, color) => {
    const beforeInverter = house.inverterX - inverter.half - 0.14;
    const [from, to] = isInUse ? [beforeInverter - 0.4, beforeInverter] : [2, 1.5];
    const onCable = atHeight(battery.cable);
    return { from: onCable(from), to: onCable(to), color };
  };
  var gridArrows = ({ gridLine, inverter }, isBuying, color, isLarge) => {
    if (!isBuying) {
      return gridLine.arrows.selling.map((arrow3) => ({ ...arrow3, color }));
    }
    const [first, ...others] = gridLine.arrows.buying;
    const [x, y2, z] = first.to;
    const under = { ...first, to: [x, y2, Math.min(z, inverter.bottom - 0.12)] };
    return [under, ...others].map((arrow3) => ({ ...arrow3, color, isLarge }));
  };
  var drawArrows = (layer, view) => {
    const { model, palette, house, inverter } = view;
    const { parts, power, isPeak } = model;
    const { inverterX } = house;
    const arrows = [];
    if (parts.solar && isActive(power.solar)) {
      const end = inverter.top + 0.12;
      arrows.push({ from: atHeight(end + 0.4)(inverterX), to: atHeight(end)(inverterX), color: palette.solar });
    }
    if (parts.battery && isActive(power.battery)) {
      arrows.push(batteryArrow(view, power.battery > 0, palette.battery));
    }
    if (isActive(power.home)) {
      const window2 = house.windows[0].from;
      arrows.push({ from: beforeWindow(window2 - 0.75), to: beforeWindow(window2 - 0.25), color: palette.home });
    }
    if (parts.grid && isActive(power.grid)) {
      arrows.push(...gridArrows(view, power.grid > 0, gridColor(model, palette), isPeak));
    }
    if (view.parking && isActive(power.charger)) {
      arrows.push({ ...view.parking.arrow, color: palette.vehicle });
    }
    arrows.forEach((arrow3) => drawArrow(layer, arrow3, view));
  };
  var drawCross = (layer, place, { palette, card, scale }) => {
    const [x, y2] = layer.camera(place).map(round);
    const half = round(3.6 * scale);
    layer.add(
      `<circle cx="${x}" cy="${y2}" r="${round(9 * scale)}" fill="${palette.alert}" stroke="${card}" stroke-width="${round(2 * scale)}"/><path d="M${x - half} ${y2 - half}l${2 * half} ${2 * half}m0 ${-2 * half}l${-2 * half} ${2 * half}" stroke="#fff" stroke-width="${round(2.2 * scale)}" stroke-linecap="round"/>`
    );
  };
  var drawFlow = (view, id) => {
    const { camera, model, showArrows } = view;
    const layer = new Layer(camera, id);
    drawCables(layer, view);
    drawInverter(layer, view);
    if (model.parts.battery) {
      drawBattery(layer, view);
    }
    if (view.parking) {
      drawVehicles(layer, view);
    }
    if (showArrows) {
      drawArrows(layer, view);
    }
    if (model.parts.grid && model.cut) {
      drawCross(layer, view.gridLine.cross, view);
    }
    return layer.toString();
  };

  // src/cards/house/drawing/garage.js
  var DOOR = { from: 0.7, to: 2.8, bottom: 0, top: 1.45 };
  var SLATS = 9;
  var OUT = 0.01;
  var INSIDE = 2.6;
  var FRAME = 0.09;
  var SHELVES = { heights: [0.62, 0.95], from: 0.7, to: 2.1 };
  var JOINTS = [-0.9, -1.8, -2.7];
  var across = (z, out) => [
    [-out, DOOR.from, z],
    [-out, DOOR.to, z]
  ];
  var drawClosedGarage = (layer, { palette }) => {
    const slats = Array.from(
      { length: SLATS - 1 },
      (_, index) => across(DOOR.top * (index + 1) / SLATS, OUT)
    );
    layer.polygon(onGable(DOOR, OUT), palette.garage);
    layer.lines(slats, palette.garageLines, 1);
  };
  var drawDriveway = (layer, { palette, scale }) => {
    const paving = [
      [-3.6, 0.85, 0],
      [0, 0.7, 0],
      [0, 2.8, 0],
      [-3.6, 2.65, 0]
    ];
    const joints = JOINTS.map((x) => [
      [x, 0.75, 0],
      [x, 2.75, 0]
    ]);
    const light = [
      [0, DOOR.from, 0],
      [0, DOOR.to, 0],
      [-1.5, DOOR.to + 0.15, 0],
      [-1.5, DOOR.from - 0.1, 0]
    ];
    layer.polygon(paving, palette.path);
    layer.lines(joints, palette.pathJoints, 0.9 * scale);
    const blur = `filter="${layer.blur(8 * scale)}"`;
    layer.polygon(light, palette.garageLight, `fill-opacity="${palette.garageLightOpacity}" ${blur}`);
  };
  var drawInside = (layer, { palette, scale }) => {
    const { from, to, top } = DOOR;
    const farWall = [
      [0, to, 0],
      [INSIDE, to, 0],
      [INSIDE, to, top],
      [0, to, top]
    ];
    const floor = onGround({ from: 0, to: INSIDE, near: from, far: to });
    const ceiling = floor.map(([x, y2]) => [x, y2, top]);
    const shelves = SHELVES.heights.map((z) => [
      [SHELVES.from, to - 0.03, z],
      [SHELVES.to, to - 0.03, z]
    ]);
    const lamp = [
      [0.5, 1.75, top - 0.06],
      [1.6, 1.75, top - 0.06]
    ];
    layer.polygon(onGable(DOOR, -INSIDE), layer.gradient(palette.garageBack));
    layer.polygon(farWall, layer.gradient(palette.garageWall));
    layer.polygon(floor, palette.garageFloor);
    layer.polygon(ceiling, palette.garageCeiling);
    layer.lines(shelves, palette.garageShelves, 1.6 * scale);
    layer.lines([lamp], palette.garageLamp, 2.6 * scale, 'stroke-linecap="round"');
  };
  var drawOpenGarage = (layer, view) => {
    const { palette, scale } = view;
    const { from, to, bottom, top } = DOOR;
    const frame = { from: from - FRAME, to: to + FRAME, bottom, top: top + FRAME };
    layer.polygon(onGable(frame, OUT), palette.garageFrame);
    layer.clipped(onGable(DOOR, OUT), () => drawInside(layer, view));
    const rolledUp = [across(top - 0.05, 0.03), across(top - 0.12, 0.03)];
    layer.lines(rolledUp, palette.rolledDoor, 1.5 * scale);
  };

  // src/cards/house/drawing/street-wires.js
  var drawStreetWires = (layer, starts, { palette, scale, size }, options = "") => {
    const right = size.width + 4;
    const wires = starts.map((start) => {
      const [startX, startY] = layer.camera(start);
      const middle = (startX + right) / 2;
      const points = [startX, startY, middle, startY + 9 * scale, right, startY + 4 * scale].map(round);
      return `M${points.slice(0, 2).join(" ")}Q${points.slice(2).join(" ")}`;
    });
    layer.add(
      `<path class="street" d="${wires.join("")}" fill="none" stroke="${palette.pole}" stroke-width="${round(scale)}"${options}/>`
    );
  };

  // src/cards/house/drawing/pole-simple.js
  var ARMS = [
    { below: 0.25, half: 0.46 },
    { below: 0.62, half: 0.34 }
  ];
  var drawSimplePole = (layer, view) => {
    const { gridLine, model, palette, scale } = view;
    const { x, y: y2, height } = gridLine.pole;
    const faded = model.cut ? ' opacity=".5"' : "";
    const pole = [
      [x, y2, 0],
      [x, y2, height]
    ];
    const arms = ARMS.map(({ below, half }) => [
      [x - half, y2, height - below],
      [x + half, y2, height - below]
    ]);
    layer.lines([pole, ...arms], palette.pole, 2.8 * scale, `stroke-linecap="round"${faded}`);
    if (!gridLine.paving) {
      const ends = arms.map(([, end]) => end);
      drawStreetWires(layer, ends, view, faded);
    }
  };

  // src/cards/house/drawing/pole-tower.js
  var LEGS = { base: 0.46, neck: 0.11, waist: 0.6, shoulder: 0.94 };
  var LEVELS = [0, 0.24, 0.44, 0.6, 0.72, 0.84, 0.94];
  var ARMS2 = [
    { up: 0.9, half: 0.5 },
    { up: 0.77, half: 0.68 },
    { up: 0.64, half: 0.5 }
  ];
  var ARM_RISE = 0.17;
  var INSULATOR = 0.16;
  var halfWidthAt = (up) => up < LEGS.waist ? LEGS.base + (LEGS.neck - LEGS.base) * up / LEGS.waist : LEGS.neck;
  var drawTower = (layer, view) => {
    const { gridLine, palette, scale } = view;
    const { x, y: y2, height } = gridLine.pole;
    const { steel, insulator } = palette.poles;
    const at2 = (across2, up, more = 0) => [x + across2, y2, up * height + more];
    const draw = (lines, color, width) => layer.lines(lines, color, width * scale, 'stroke-linecap="round" stroke-linejoin="round"');
    const legs = [-1, 1].map((side) => [
      at2(side * LEGS.base, 0),
      at2(side * LEGS.neck, LEGS.waist),
      at2(side * LEGS.neck, LEGS.shoulder),
      at2(0, 1)
    ]);
    const braces = LEVELS.slice(1).flatMap((upper, index) => {
      const lower = LEVELS[index];
      const [below, above] = [lower, upper].map(halfWidthAt);
      return [
        [at2(-below, lower), at2(above, upper), at2(-above, upper), at2(below, lower)]
        // an X with its top
      ];
    });
    const arms = ARMS2.map(({ up, half }) => [at2(-half, up), at2(0, up, ARM_RISE), at2(half, up), at2(-half, up)]);
    const insulators = ARMS2.flatMap(
      ({ up, half }) => [-half, half].map((side) => [at2(side, up), at2(side, up, -INSULATOR)])
    );
    const wires = ARMS2.map(({ up, half }) => at2(half, up, -INSULATOR));
    drawStreetWires(layer, wires, view);
    draw(braces, steel, 0.8);
    draw(legs, steel, 1.7);
    draw(arms, steel, 1.3);
    draw(insulators, insulator, 1.8);
  };

  // src/cards/house/drawing/pole-wooden.js
  var ARMS3 = [
    { below: 0.2, half: 0.5 },
    { below: 0.62, half: 0.38 }
  ];
  var BRACE = { half: 0.6, below: 0.26 };
  var INSULATOR2 = 0.055;
  var TANK = { left: 0.52, right: 0.08, below: 0.72, height: 0.68, depth: 0.32 };
  var RIBS = [0.25, 0.5, 0.75];
  var drawingAt = (layer, { x, y: y2 }, { palette, scale }) => {
    const { poles } = palette;
    const at2 = ([across2, up]) => [x + across2, y2, up];
    return {
      at: at2,
      lines: (lines, color, width) => layer.lines(
        lines.map((points) => points.map(at2)),
        color,
        width * scale,
        'stroke-linecap="round" stroke-linejoin="round"'
      ),
      insulator: ([across2, up]) => {
        const edge2 = `stroke="${poles.insulatorEdge}" stroke-width="${0.7 * scale}"`;
        drawDisc(layer, [x + across2, y2 - 0.02, up], INSULATOR2, poles.insulator, edge2);
      }
    };
  };
  var drawPole = (layer, view, arms) => {
    const { pole } = view.gridLine;
    const { poles } = view.palette;
    const { height } = pole;
    const { at: at2, lines, insulator } = drawingAt(layer, pole, view);
    const armLines = arms.map(({ below, half }) => [
      [-half, height - below],
      [half, height - below]
    ]);
    const braces = arms.map(({ below, half }) => [
      [-half * BRACE.half, height - below],
      [0, height - below - BRACE.below],
      [half * BRACE.half, height - below]
    ]);
    const ends = armLines.flatMap(([[left, up], [right]]) => [
      [left + 0.06, up + 0.08],
      [right - 0.06, up + 0.08]
    ]);
    const top = [0, height + 0.06];
    drawStreetWires(layer, [...ends, top].map(at2), view);
    lines(
      [
        [
          [0, 0],
          [0, height]
        ]
      ],
      poles.wood,
      4
    );
    lines(armLines, poles.woodDark, 3);
    lines(braces, poles.woodDark, 1.3);
    [...ends, top].forEach(insulator);
  };
  var drawTransformer = (layer, view) => {
    const { gridLine, palette, scale } = view;
    const { pole } = gridLine;
    const { poles } = palette;
    const { lines, insulator } = drawingAt(layer, pole, view);
    const top = pole.height - TANK.below;
    const [from, to, bottom] = [pole.x - TANK.left, pole.x - TANK.right, top - TANK.height];
    const [back, front2] = [pole.y, pole.y - TANK.depth];
    const side = [
      [from, back, bottom],
      [from, front2, bottom],
      [from, front2, top],
      [from, back, top]
    ];
    const lid = [
      [from, back, top],
      [to, back, top],
      [to, front2, top],
      [from, front2, top]
    ];
    const ribs = RIBS.map((part) => {
      const x = from + part * (to - from);
      return [
        [x, front2 - 5e-3, bottom + 0.08],
        [x, front2 - 5e-3, top - 0.08]
      ];
    });
    layer.polygon(side, poles.tankSide);
    layer.polygon(lid, poles.tankTop);
    layer.front({ from, to, bottom, top, y: front2 }, layer.gradient(poles.tank));
    layer.lines(ribs, poles.tankSide, scale);
    const plugs = [
      [-0.42, top + 0.1],
      [-0.18, top + 0.1]
    ];
    const leads = [
      [plugs[0], [-0.44, pole.height - 0.12]],
      [plugs[1], [-0.1, pole.height - 0.2]]
    ];
    lines(leads, palette.pole, 1);
    plugs.forEach(insulator);
  };
  var drawWoodenPole = (layer, view) => drawPole(layer, view, ARMS3);
  var drawTransformerPole = (layer, view) => {
    drawPole(layer, view, ARMS3.slice(0, 1));
    drawTransformer(layer, view);
  };

  // src/cards/house/drawing/street-cabinet.js
  var SIZE = { left: 0.36, right: 0.4, height: 1, depth: 0.4 };
  var BASE = 0.07;
  var SLOTS = [0.78, 0.84, 0.9];
  var SIGN2 = { half: 0.13, bottom: 0.42, top: 0.66 };
  var drawStreetCabinet = (layer, { gridLine, palette, scale }) => {
    const { poles } = palette;
    const { x, y: y2 } = gridLine.pole;
    const [from, to] = [x - SIZE.left, x + SIZE.right];
    const [front2, back] = [y2 - SIZE.depth / 2, y2 + SIZE.depth / 2];
    const top = SIZE.height;
    const middle = (from + to) / 2;
    const level = (z, out = 0) => [
      [from - out, back, z],
      [to + out, back, z],
      [to + out, front2 - out, z],
      [from - out, front2 - out, z]
    ];
    const onDoors = (points) => points.map(([across2, up]) => [across2, front2 - 0.01, up]);
    layer.polygon(level(0, BASE), palette.pathJoints);
    layer.polygon(
      [
        [from, back, 0],
        [from, front2, 0],
        [from, front2, top],
        [from, back, top]
      ],
      poles.boxSide
    );
    layer.polygon(level(top), poles.boxTop);
    layer.front({ from, to, bottom: 0, top, y: front2 }, layer.gradient(poles.box));
    const gap = [
      [middle, 0.04],
      [middle, top - 0.04]
    ];
    const slots = SLOTS.flatMap((up) => [
      [
        [from + 0.07, up],
        [middle - 0.06, up]
      ],
      [
        [middle + 0.06, up],
        [to - 0.07, up]
      ]
    ]);
    layer.lines([gap, ...slots].map(onDoors), poles.boxLines, 0.85 * scale);
    const center = (from + middle) / 2;
    const sign = [
      [center, SIGN2.top],
      [center + SIGN2.half, SIGN2.bottom],
      [center - SIGN2.half, SIGN2.bottom]
    ];
    const edge2 = `stroke="${poles.signEdge}" stroke-width="${0.6 * scale}" stroke-linejoin="round"`;
    layer.polygon(onDoors(sign), poles.sign, edge2);
  };

  // src/cards/house/drawing/grid-pole.js
  var LOOKS2 = {
    wires: drawWoodenPole,
    transformer: drawTransformerPole,
    tower: drawTower,
    cabinet: drawStreetCabinet
  };
  var drawGridPole = (layer, view) => {
    const { look } = view.gridLine;
    if (look === "none") {
      return;
    }
    if (look === "simple") {
      drawSimplePole(layer, view);
      return;
    }
    layer.add(`<g class="pole"${view.model.cut ? ' opacity=".55"' : ""}>`);
    LOOKS2[look](layer, view);
    layer.add("</g>");
  };

  // src/cards/house/drawing/panels.js
  var SIDE_BY_SIDE = 3;
  var MOST_GROUPS = 12;
  var BETWEEN = 0.2;
  var FRAME2 = 0.06;
  var MODULES_UP = 4;
  var MODULES_ACROSS = { 1: 7, 2: 4, 3: 3 };
  var FEWEST_ACROSS = 2;
  var range = (count) => Array.from({ length: count }, (_, index) => index);
  var between2 = (from, to, part) => from + (to - from) * part;
  var partOf2 = ({ from, to }, count, index) => {
    const length = (to - from - (count - 1) * BETWEEN) / count;
    const start = from + index * (length + BETWEEN);
    return { from: start, to: start + length };
  };
  var inRows = (sources) => {
    if (sources.length <= SIDE_BY_SIDE) {
      return [sources];
    }
    const half = Math.ceil(sources.length / 2);
    return [sources.slice(0, half), sources.slice(half)];
  };
  var isSplit = ({ solarSplit, model: { solarSources } }) => solarSplit && solarSources.length > 1 && solarSources.length <= MOST_GROUPS;
  var wholeField = ({ house: { panels }, model }) => ({
    ...panels,
    id: "solar",
    power: model.power.solar,
    isMaking: model.isMaking,
    modules: { across: MODULES_ACROSS[1], up: MODULES_UP }
  });
  var panelGroups = (view) => {
    if (!isSplit(view)) {
      return [wholeField(view)];
    }
    const { panels } = view.house;
    const rows = inRows(view.model.solarSources);
    return rows.flatMap((row, rowIndex) => {
      const upright = partOf2({ from: panels.low, to: panels.high }, rows.length, rows.length - 1 - rowIndex);
      return row.map((source, index) => ({
        ...source,
        ...partOf2(panels, row.length, panels.isFromRight ? row.length - 1 - index : index),
        low: upright.from,
        high: upright.to,
        isMaking: source.power >= IDLE,
        modules: { across: MODULES_ACROSS[row.length] ?? FEWEST_ACROSS, up: MODULES_UP / rows.length }
      }));
    });
  };
  var cornersOf = ({ from, to, low, high }, { at: at2 }, margin = 0) => [
    at2(from - margin, low - margin),
    at2(to + margin, low - margin),
    at2(to + margin, high + margin),
    at2(from - margin, high + margin)
  ];
  var groupOutline = (group2, { house, camera }, margin) => cornersOf(group2, house.panels, margin).map(camera);
  var TAP_MARGIN = BETWEEN / 2;
  var drawGroup = (layer, group2, { house: { panels }, palette, scale }) => {
    const { from, to, low, high, modules, isMaking } = group2;
    const { at: at2 } = panels;
    const upright = range(modules.across - 1).map((index) => {
      const along = between2(from, to, (index + 1) / modules.across);
      return [at2(along, low), at2(along, high)];
    });
    const level = range(modules.up - 1).map((index) => {
      const up = between2(low, high, (index + 1) / modules.up);
      return [at2(from, up), at2(to, up)];
    });
    layer.polygon(cornersOf(group2, panels, FRAME2), palette.panelFrame);
    layer.polygon(cornersOf(group2, panels), layer.gradient(isMaking ? palette.panels : palette.panelsIdle));
    layer.lines([...upright, ...level], palette.panelLines, 0.9 * scale);
  };
  var drawPanels = (layer, view) => panelGroups(view).forEach((group2) => drawGroup(layer, group2, view));

  // src/cards/house/drawing/house.js
  var FRAME3 = 0.06;
  var BAR2 = 0.03;
  var fillOf = (layer, paint) => Array.isArray(paint) ? layer.gradient(paint) : paint;
  var drawGround = (layer, { size, house, model, palette, isLight: isLight2, card, scale }) => {
    if (!isLight2) {
      const sky = layer.gradient([model.isNight ? palette.skyNight : palette.skyDay, card]);
      layer.add(`<rect width="${size.width}" height="${size.height}" fill="${sky}"/>`);
    }
    const blur = `filter="${layer.blur(4 * scale)}"`;
    layer.polygon(house.shadow, palette.shadow, `fill-opacity="${palette.shadowOpacity}" ${blur}`);
    if (model.isLit) {
      drawWindowLight(layer, house.windows, palette.windowLight, scale);
    }
  };
  var drawWindowLight = (layer, windows, color, scale) => {
    const blur = `filter="${layer.blur(1.6 * scale)}"`;
    for (const { from, to } of windows) {
      const light = [
        [from - 0.04, -0.03, 0],
        [to + 0.04, -0.03, 0],
        [to + 0.12, -0.74, 0],
        [from, -0.74, 0]
      ];
      layer.polygon(light, layer.gradient([color, color], [0.6, 0.04]), blur);
    }
  };
  var drawPath = (layer, { gridLine: { pole, paving }, palette, scale }) => {
    const { half, start, end } = paving;
    const [near, far] = [pole.y - half, pole.y + half];
    const [left, right] = [start - half, start + half];
    const outline = [
      [left, -0.02, 0],
      [right, -0.02, 0],
      [right, far, 0],
      [end, far, 0],
      [end, near, 0],
      [left, near, 0]
    ];
    const across2 = [-0.4, far].map((y2) => [
      [left, y2, 0],
      [right, y2, 0]
    ]);
    const along = [];
    for (let x = right; x < end - 0.1; x += 0.8) {
      along.push([
        [x, far, 0],
        [x, near, 0]
      ]);
    }
    layer.polygon(outline, palette.path);
    layer.lines([[...outline, outline[0]], ...along, ...across2], palette.pathJoints, 0.9 * scale);
  };
  var drawWalls = (layer, { house, palette }) => {
    for (const { points, paint } of house.walls) {
      layer.polygon(points, layer.gradient(palette.walls[paint]));
    }
    if (house.shade) {
      layer.polygon(house.shade, layer.gradient(["#000", "#000"], [palette.roofShade, 0]));
    }
  };
  var drawRoof = (layer, { house, palette }) => {
    for (const { points, paint } of house.roof) {
      layer.polygon(points, fillOf(layer, palette[paint]));
    }
  };
  var onFront2 = (along, z, out) => [along, -out, z];
  var drawWindow = (layer, frameColor, glass, { from, to, bottom, top, at: at2 = onFront2 }) => {
    const pane = (edges, out, fill) => {
      const corners = [
        [edges.from, edges.bottom],
        [edges.to, edges.bottom],
        [edges.to, edges.top],
        [edges.from, edges.top]
      ];
      layer.polygon(
        corners.map(([along, z]) => at2(along, z, out)),
        fill
      );
    };
    const [center, middle] = [(from + to) / 2, (bottom + top) / 2];
    const frame = { from: from - FRAME3, to: to + FRAME3, bottom: bottom - FRAME3, top: top + FRAME3 };
    pane(frame, 0.01, frameColor);
    pane({ from, to, bottom, top }, 0.02, glass);
    pane({ from: center - BAR2, to: center + BAR2, bottom, top }, 0.03, frameColor);
    pane({ from, to, bottom: middle - BAR2, top: middle + BAR2 }, 0.03, frameColor);
  };
  var drawWindows = (layer, { house, model, palette }) => {
    const glass = layer.gradient(model.isLit ? palette.windowLit : palette.windowDark);
    const windows = [...house.otherWindows, ...house.windows.map((window2) => ({ ...WINDOW, ...window2 }))];
    windows.forEach((window2) => drawWindow(layer, palette.windowFrame, glass, window2));
  };
  var drawHouse = (view, id) => {
    const { camera, model, gridLine, parking } = view;
    const { parts } = model;
    const layer = new Layer(camera, id);
    drawGround(layer, view);
    if (parts.grid && gridLine.paving) {
      drawPath(layer, view);
    }
    if (parking?.isOnDriveway) {
      drawDriveway(layer, view);
    }
    drawWalls(layer, view);
    drawRoof(layer, view);
    if (parts.solar) {
      drawPanels(layer, view);
    }
    (parking?.isOnDriveway ? drawOpenGarage : drawClosedGarage)(layer, view);
    drawWindows(layer, view);
    if (parts.grid) {
      drawGridPole(layer, view);
    }
    return layer.toString();
  };

  // src/cards/house/drawing/grid-line.js
  var INVERTER_BOTTOM = 0.7;
  var PATH_HALF = 0.46;
  var HOOK = { y: -0.06, z: 1.5 };
  var ALONG_WALL = 0.2;
  var pathLine = ({ inverterX, pathPole: pole, middle }) => {
    const onPath = (x) => [x, pole.y, 0];
    return {
      pole,
      paving: { half: PATH_HALF, start: inverterX, end: pole.x + 0.5 },
      // from the pole to the inverter
      route: [
        [pole.x, pole.y, 0.55],
        onPath(pole.x),
        onPath(inverterX),
        [inverterX, CABLE_Y, 0],
        [inverterX, CABLE_Y, INVERTER_BOTTOM]
      ],
      // the outermost points, which must stay inside the picture
      corners: [
        [pole.x + 0.5, pole.y, pole.height - 0.3],
        [inverterX - PATH_HALF, pole.y - PATH_HALF, 0]
      ],
      cross: onPath(middle + 0.1),
      // where the cable is cut
      arrows: {
        buying: [
          { from: [inverterX, CABLE_Y, 0.1], to: [inverterX, CABLE_Y, 0.5] },
          { from: onPath(middle + 0.3), to: onPath(middle - 0.3) }
        ],
        selling: [
          { from: onPath(pole.x - 0.9), to: onPath(pole.x - 0.25) },
          { from: onPath(middle - 0.6), to: onPath(middle) }
        ]
      }
    };
  };
  var wireLine = ({ inverterX, wirePole: pole, hookX, sag, middle }) => {
    const hook = [hookX, HOOK.y, HOOK.z];
    const top = [pole.x, pole.y, pole.height - 0.25];
    const onWire = (part) => {
      const [x, y2, z] = hook.map((value, axis2) => value + (top[axis2] - value) * part);
      return [x, y2, z - sag * part * (1 - part)];
    };
    const onWall = (x) => [x, CABLE_Y, ALONG_WALL];
    return {
      pole,
      hook,
      route: [
        ...[1, 0.8, 0.6, 0.4, 0.2].map(onWire),
        hook,
        onWall(hookX),
        onWall(inverterX),
        [inverterX, CABLE_Y, INVERTER_BOTTOM]
      ],
      corners: [[pole.x + 0.5, pole.y, pole.height - 0.3]],
      cross: onWire(0.6),
      arrows: {
        buying: [
          { from: [inverterX, CABLE_Y, 0.25], to: [inverterX, CABLE_Y, 0.52] },
          { from: onWall(middle + 0.3), to: onWall(middle - 0.3) }
        ],
        selling: [
          { from: onWire(0.65), to: onWire(0.85) },
          { from: onWall(middle - 0.6), to: onWall(middle) }
        ]
      }
    };
  };
  var gridLinesOf = (places) => ({ path: pathLine(places), wire: wireLine(places) });

  // src/cards/house/drawing/front-house.js
  var WIDTH = 5.8;
  var LENGTH = 5.3;
  var SLOPE = 0.7;
  var OVERHANG = 0.3;
  var ROOF_THICKNESS = 0.15;
  var SHADE = 0.34;
  var MIDDLE = WIDTH / 2;
  var RIDGE = EAVES + SLOPE * MIDDLE;
  var [NEAR2, FAR] = [-OVERHANG, LENGTH + OVERHANG];
  var INVERTER_X = 2.9;
  var WINDOWS = [{ from: 4.62, to: 5.22 }];
  var roofHeight = (x) => EAVES + SLOPE * Math.min(x, WIDTH - x);
  var LOW_EDGE = roofHeight(-OVERHANG);
  var onRoof = (x, y2, above) => [x, y2, roofHeight(x) + above];
  var onSide = (along, z, out) => [-out, along, z];
  var onGable2 = (along, z, out) => [along, -out, z];
  var WALLS2 = [
    {
      paint: "gable",
      points: [
        [0, 0, 0],
        [0, LENGTH, 0],
        [0, LENGTH, EAVES],
        [0, 0, EAVES]
      ]
    },
    {
      paint: "front",
      points: [
        [0, 0, 0],
        [WIDTH, 0, 0],
        [WIDTH, 0, EAVES],
        [MIDDLE, 0, RIDGE],
        [0, 0, EAVES]
      ]
    }
  ];
  var gableEdge = ([x, z], [otherX, otherZ]) => ({
    paint: "roofEdge",
    points: [
      [x, NEAR2, z],
      [otherX, NEAR2, otherZ],
      [otherX, NEAR2, otherZ - ROOF_THICKNESS],
      [x, NEAR2, z - ROOF_THICKNESS]
    ]
  });
  var ROOF = [
    {
      paint: "roof",
      points: [
        [-OVERHANG, NEAR2, LOW_EDGE],
        [-OVERHANG, FAR, LOW_EDGE],
        [MIDDLE, FAR, RIDGE],
        [MIDDLE, NEAR2, RIDGE]
      ]
    },
    {
      paint: "gutter",
      points: [
        [-OVERHANG, NEAR2, LOW_EDGE],
        [-OVERHANG, FAR, LOW_EDGE],
        [-OVERHANG, FAR, LOW_EDGE - ROOF_THICKNESS],
        [-OVERHANG, NEAR2, LOW_EDGE - ROOF_THICKNESS]
      ]
    },
    gableEdge([MIDDLE, RIDGE], [WIDTH + OVERHANG, LOW_EDGE]),
    gableEdge([-OVERHANG, LOW_EDGE], [MIDDLE, RIDGE])
  ];
  var solarRoute = (camera) => {
    const onWall = [2, CABLE_Y, 1.72];
    const edge2 = straightAbove(camera, onWall, (x2) => onRoof(x2, NEAR2 - 0.02, 0));
    const [x, y2, z] = edge2;
    return [
      onRoof(x, 0.75, 0.06),
      onRoof(x, NEAR2, 0.05),
      [x, y2, z - ROOF_THICKNESS],
      onWall,
      [INVERTER_X, CABLE_Y, onWall[2]],
      [INVERTER_X, CABLE_Y, INVERTER_CABLE]
    ];
  };
  var FRONT_HOUSE = {
    eye: [-7.6, -12.6, 7.3],
    direction: [0.58, 0.815],
    corners: [
      [-OVERHANG, FAR, LOW_EDGE],
      [-OVERHANG, LENGTH, 0],
      [0, 0, 0],
      [WIDTH, 0, 0],
      [WIDTH + OVERHANG, NEAR2, LOW_EDGE],
      [MIDDLE, FAR, RIDGE],
      [MIDDLE, NEAR2, RIDGE]
    ],
    columns: ["solar", "battery", "home", "grid"],
    // so the lines to the picture do not cross
    shadow: [
      [-0.35, -0.35, 0],
      [WIDTH + 0.2, -0.35, 0],
      [WIDTH + 0.3, LENGTH, 0],
      [-0.35, LENGTH + 0.1, 0]
    ],
    walls: WALLS2,
    // on the long side, under the roof
    shade: [
      [-4e-3, 0, EAVES],
      [-4e-3, LENGTH, EAVES],
      [-4e-3, LENGTH, EAVES - SHADE],
      [-4e-3, 0, EAVES - SHADE]
    ],
    roof: ROOF,
    // along the ridge, and up the roof
    panels: {
      from: 0.4,
      to: LENGTH - 0.4,
      low: 0.22,
      high: MIDDLE - 0.24,
      at: (y2, x) => onRoof(x, y2, 0.05),
      isFromRight: true
      // `from` is at the right of the picture
    },
    windows: WINDOWS,
    otherWindows: [
      { at: onSide, from: 3.65, to: 4.5, ...WINDOW },
      { at: onGable2, from: MIDDLE - 0.28, to: MIDDLE + 0.28, bottom: 2.28, top: 2.95 }
    ],
    roofArea: [0.4, MIDDLE - 0.4].flatMap((x) => [0.8, LENGTH - 0.8].map((y2) => onRoof(x, y2, 0))),
    targets: {
      besideNumbers: onRoof(MIDDLE - 0.24, LENGTH - 0.75, 0.05),
      ridge: [MIDDLE, 2.7, RIDGE],
      solar: onRoof(1.4, 2.9, 0.05),
      home: [WINDOWS[0].from + 0.3, CABLE_Y, WINDOW.top - 0.1]
    },
    batteries: {
      small: { from: 0.4, to: 0.86, bar: { from: 0.47, to: 0.62 } },
      medium: { from: 0.4, to: 0.94, bar: { from: 0.48, to: 0.65 } },
      large: { from: 0.34, to: 0.96, bar: { from: 0.43, to: 0.63 } }
    },
    inverterX: INVERTER_X,
    solarRoute,
    gridLines: gridLinesOf({
      inverterX: INVERTER_X,
      pathPole: { x: 6.8, y: -1.75, height: 3.1 },
      wirePole: { x: 7.5, y: -0.5, height: 3.5 },
      hookX: WIDTH - 0.13,
      sag: 0.8,
      middle: 4.7
    }),
    parking: {
      bikeBesideCar: { x: -2.9, y: 0.1 },
      drivewayCorners: () => [
        [-3.6, 0.85, 0],
        [-3.6, 2.7, 0],
        [-3, 0.1, 0]
      ],
      frontCorners: (y2, hasBoth) => [
        [3.45, y2 - 0.85, 0],
        [6.75, y2 - 0.75, 0],
        ...hasBoth ? [[0.85, y2 - 0.85, 0]] : []
      ]
    }
  };

  // src/cards/house/drawing/side-house.js
  var LENGTH2 = 6.4;
  var DEPTH3 = 4.7;
  var SLOPE2 = 0.82;
  var OVERHANG2 = 0.28;
  var ROOF_THICKNESS2 = 0.14;
  var MIDDLE2 = DEPTH3 / 2;
  var RIDGE2 = EAVES + SLOPE2 * MIDDLE2;
  var [LEFT, RIGHT] = [-OVERHANG2, LENGTH2 + OVERHANG2];
  var INVERTER_X2 = 2.75;
  var WINDOWS2 = [
    { from: 4.75, to: 5.25 },
    { from: 5.5, to: 6 }
  ];
  var roofHeight2 = (y2) => EAVES + SLOPE2 * y2;
  var FRONT_EDGE = roofHeight2(-OVERHANG2);
  var onRoof2 = (x, y2, above) => [x, y2, roofHeight2(y2) + above];
  var WALLS3 = [
    {
      paint: "gable",
      points: [
        [0, 0, 0],
        [0, DEPTH3, 0],
        [0, DEPTH3, EAVES],
        [0, MIDDLE2, RIDGE2],
        [0, 0, EAVES]
      ]
    },
    {
      paint: "front",
      points: [
        [0, 0, 0],
        [LENGTH2, 0, 0],
        [LENGTH2, 0, EAVES],
        [0, 0, EAVES]
      ]
    }
  ];
  var ROOF2 = [
    {
      paint: "roofEdge",
      // the far edge
      points: [
        [0, MIDDLE2, RIDGE2],
        [0, DEPTH3, EAVES],
        [0, DEPTH3, EAVES - ROOF_THICKNESS2],
        [0, MIDDLE2, RIDGE2 - ROOF_THICKNESS2]
      ]
    },
    {
      paint: "roof",
      points: [
        [LEFT, -OVERHANG2, FRONT_EDGE],
        [RIGHT, -OVERHANG2, FRONT_EDGE],
        [RIGHT, MIDDLE2, RIDGE2],
        [LEFT, MIDDLE2, RIDGE2]
      ]
    },
    {
      paint: "roofEdge",
      // the near edge
      points: [
        [LEFT, -OVERHANG2, FRONT_EDGE - ROOF_THICKNESS2],
        [LEFT, MIDDLE2, RIDGE2 - ROOF_THICKNESS2],
        [LEFT, MIDDLE2, RIDGE2],
        [LEFT, -OVERHANG2, FRONT_EDGE]
      ]
    },
    {
      paint: "gutter",
      points: [
        [LEFT, -OVERHANG2, FRONT_EDGE - ROOF_THICKNESS2],
        [RIGHT, -OVERHANG2, FRONT_EDGE - ROOF_THICKNESS2],
        [RIGHT, -OVERHANG2, FRONT_EDGE],
        [LEFT, -OVERHANG2, FRONT_EDGE]
      ]
    }
  ];
  var SOLAR_START = onRoof2(0.33, 1.25, 0.06);
  var solarRoute2 = (camera) => {
    const inverter = [INVERTER_X2, CABLE_Y, INVERTER_CABLE];
    const eave = -0.07;
    return [
      SOLAR_START,
      onRoof2(0.12, 1.25, 0.06),
      onRoof2(0.12, eave, 0.06),
      straightAbove(camera, inverter, (x) => onRoof2(x, eave, 0.06)),
      straightAbove(camera, inverter, (x) => [x, -OVERHANG2 - 0.03, FRONT_EDGE + 0.03]),
      inverter
    ];
  };
  var SIDE_HOUSE = {
    eye: [-3.7, -11, 5.7],
    direction: [0.42, 0.907],
    corners: [
      [LEFT, 3, 1],
      [RIGHT, -OVERHANG2, FRONT_EDGE],
      [RIGHT, MIDDLE2, RIDGE2],
      [0, 0, 0]
    ],
    columns: ["battery", "solar", "home", "grid"],
    shadow: [
      [-0.05, -0.3, 0],
      [LENGTH2 + 0.1, -0.3, 0],
      [LENGTH2 + 0.2, DEPTH3, 0],
      [-0.15, DEPTH3, 0]
    ],
    walls: WALLS3,
    roof: ROOF2,
    panels: { from: 0.45, to: LENGTH2 - 0.35, low: 0.2, high: MIDDLE2 - 0.2, at: (x, y2) => onRoof2(x, y2, 0.05) },
    windows: WINDOWS2,
    otherWindows: [],
    roofArea: [0.2, 2.1].flatMap((y2) => [0.6, LENGTH2 - 0.6].map((x) => onRoof2(x, y2, 0))),
    targets: {
      solar: SOLAR_START,
      besideNumbers: SOLAR_START,
      ridge: [3.1, MIDDLE2, RIDGE2],
      home: [5.375, CABLE_Y, WINDOW.middle]
    },
    batteries: {
      small: { from: 0.5, to: 1.08, bar: { from: 0.57, to: 0.73 } },
      medium: { from: 0.5, to: 1.22, bar: { from: 0.59, to: 0.78 } },
      large: { from: 0.32, to: 1.3, bar: { from: 0.44, to: 0.7 } }
    },
    inverterX: INVERTER_X2,
    solarRoute: solarRoute2,
    gridLines: gridLinesOf({
      inverterX: INVERTER_X2,
      pathPole: { x: 7.35, y: -1.42, height: 3.3 },
      wirePole: { x: 8.15, y: -0.2, height: 3.5 },
      hookX: 6.27,
      sag: 1,
      middle: 4.9
    }),
    parking: {
      bikeBesideCar: { x: -1.75, y: -0.3 },
      drivewayCorners: (hasBoth) => [[-3.45, 2.5, 0], hasBoth ? [-0.65, -1.1, 0] : [-2.2, -0.25, 0]],
      frontCorners: (y2) => [[INVERTER_X2 - 0.46, y2 - 0.85, 0]]
    }
  };

  // src/cards/house/drawing/houses.js
  var HOUSES = { side: SIDE_HOUSE, front: FRONT_HOUSE };

  // src/cards/house/drawing/grid-end.js
  var TOWER = { higher: 0.35, half: 0.75 };
  var CABINET = { height: 1, half: 0.36 };
  var WIRE_AWAY = { direction: [1, 0, 0.1], end: 1.9, cross: 0.95 };
  var OUTSIDE = { margin: 12, farthest: 60, steps: 24 };
  var moved = (point, direction, distance2) => point.map((value, axis2) => value + direction[axis2] * distance2);
  var topOf = ({ x, y: y2, height }) => [x, y2, height];
  var atPole = (line2, look, pole = line2.pole) => ({
    ...line2,
    look,
    pole,
    end: topOf(pole),
    tap: [[pole.x, pole.y, 0], topOf(pole)]
  });
  var atTower = (line2) => {
    const pole = { ...line2.pole, height: line2.pole.height + TOWER.higher };
    const [, ...others] = line2.corners;
    const corner = [pole.x + TOWER.half, pole.y, pole.height - 0.15];
    return { ...atPole(line2, "tower", pole), corners: [corner, ...others] };
  };
  var alongPath = (line2) => line2.route.slice(2);
  var atCabinet = (line2) => {
    const { x, y: y2 } = line2.pole;
    const { height, half } = CABINET;
    const [toStreet, ...others] = line2.arrows.selling;
    const arrow3 = { from: [x - half - 0.8, y2, 0], to: [x - half - 0.15, y2, 0] };
    return {
      ...line2,
      look: "cabinet",
      route: [[x - half + 0.06, y2, 0], ...alongPath(line2)],
      corners: [[x + 0.55, y2, height + 0.1], ...line2.corners.slice(1)],
      arrows: { ...line2.arrows, selling: [{ ...toStreet, ...arrow3 }, ...others] },
      end: [x, y2, height],
      tap: [
        [x - half, y2, 0],
        [x + half, y2, height]
      ]
    };
  };
  var pathAway = (line2) => {
    const { x, y: y2 } = line2.pole;
    const { half } = line2.paving;
    const end = [x, y2, 0.02];
    return {
      ...line2,
      look: "none",
      route: alongPath(line2),
      corners: [[x + 0.3, y2, 0.3], ...line2.corners.slice(1)],
      exit: { from: [x, y2, 0], direction: [1, 0, 0] },
      end,
      tap: [
        [x - 1, y2 - half, 0],
        [x + 0.3, y2 + half, 0]
      ]
    };
  };
  var wireAway = (line2) => {
    const { direction, end, cross } = WIRE_AWAY;
    const onWire = (distance2) => moved(line2.hook, direction, distance2);
    const [, ...others] = line2.arrows.selling;
    return {
      ...line2,
      look: "none",
      route: line2.route.slice(line2.route.indexOf(line2.hook)),
      corners: [onWire(end + 0.2)],
      cross: onWire(cross),
      arrows: { ...line2.arrows, selling: [{ from: onWire(0.6), to: onWire(1.1) }, ...others] },
      exit: { from: line2.hook, direction },
      end: onWire(end),
      tap: [onWire(0.4), onWire(end + 0.2)]
    };
  };
  var withEnd = (line2, chosen) => {
    const isPath = Boolean(line2.paving);
    switch (chosen) {
      case "none":
        return isPath ? pathAway(line2) : wireAway(line2);
      case "cabinet":
        return isPath ? atCabinet(line2) : atPole(line2, "simple");
      case "tower":
        return atTower(line2);
      default:
        return atPole(line2, chosen);
    }
  };
  var runOut = (line2, camera, width) => {
    if (!line2.exit) {
      return line2;
    }
    const { from, direction } = line2.exit;
    let [near, far] = [0, OUTSIDE.farthest];
    for (let step = 0; step < OUTSIDE.steps; step++) {
      const middle = (near + far) / 2;
      if (camera(moved(from, direction, middle))[0] < width + OUTSIDE.margin) {
        near = middle;
      } else {
        far = middle;
      }
    }
    const outside = moved(from, direction, far);
    return {
      ...line2,
      route: [outside, ...line2.route],
      paving: line2.paving && { ...line2.paving, end: outside[0] }
    };
  };

  // src/cards/house/drawing/panel-numbers.js
  var DIGIT = 0.6;
  var UNIT = { size: 0.72, letter: 0.7, gap: 2 };
  var HEIGHT3 = 0.72;
  var EDGE = 2;
  var WAYS = [
    { size: 12.5, hasUnit: true },
    { size: 11.5, hasUnit: true },
    { size: 12.5, hasUnit: false },
    { size: 11, hasUnit: false },
    { size: 9.5, hasUnit: false }
  ];
  var textOf = (power, hasUnit) => {
    if (power === null) {
      return { number: "–", unit: "" };
    }
    if (power < IDLE) {
      return { number: "0", unit: "" };
    }
    if (hasUnit && power < 0.9995) {
      return { number: String(Math.round(power * 1e3)), unit: "W" };
    }
    return { number: power.toFixed(1), unit: hasUnit ? "kW" : "" };
  };
  var widthOf = ({ number, unit }, size) => number.length * DIGIT * size + (unit ? UNIT.gap + unit.length * UNIT.letter * UNIT.size * size : 0);
  var middleOf = (corners) => [0, 1].map((axis2) => corners.reduce((sum2, corner) => sum2 + corner[axis2], 0) / 4);
  var reachOf = ({ corners, middle: [x, y2] }) => {
    const crossings = corners.flatMap(([x1, y1], index) => {
      const [x2, y22] = corners[(index + 1) % corners.length];
      return y1 > y2 !== y22 > y2 ? [x1 + (y2 - y1) / (y22 - y1) * (x2 - x1)] : [];
    });
    return Math.min(...crossings.map((crossing) => Math.abs(crossing - x)));
  };
  var boxesOf = (groups, { size, hasUnit }) => groups.map(({ power, middle }) => ({
    middle,
    width: widthOf(textOf(power, hasUnit), size) + 2 * EDGE,
    height: size * HEIGHT3 + 2 * EDGE
  }));
  var areOnPanels = (groups, way) => boxesOf(groups, way).every(({ width }, index) => width / 2 <= reachOf(groups[index]));
  var areApart = (groups, way) => {
    const boxes = boxesOf(groups, way);
    return boxes.every(
      (a, index) => boxes.slice(index + 1).every(
        (b) => Math.abs(a.middle[0] - b.middle[0]) >= (a.width + b.width) / 2 || Math.abs(a.middle[1] - b.middle[1]) >= (a.height + b.height) / 2
      )
    );
  };
  var chooseWay = (groups, scale) => {
    const ways = WAYS.map((way) => ({ ...way, size: way.size * scale }));
    return ways.find((way) => areOnPanels(groups, way) && areApart(groups, way)) || ways.find((way) => !way.hasUnit && areApart(groups, way));
  };
  var drawNumber = ({ middle: [x, y2], isMaking }, { number, unit }, size, { palette, scale }) => {
    const small = unit ? `<tspan font-size="${UNIT.size}em" font-weight="500" dx="${UNIT.gap}">${unit}</tspan>` : "";
    const outline = `stroke="${isMaking ? palette.panelEdge : palette.panelEdgeIdle}" stroke-width="${round(3.4 * scale)}" stroke-linejoin="round" paint-order="stroke"`;
    return `<text class="on-panel" x="${round(x)}" y="${round(y2 + size * HEIGHT3 / 2)}" font-size="${round(size)}" font-weight="700" text-anchor="middle" fill="${palette.panelText}" ${outline}>${number}${small}</text>`;
  };
  var hasPanelNumbers = (view) => view.solarNumbers && isSplit(view) && view.model.solarSources.some(({ power }) => isActive(power));
  var isCovered = ({ middle: [x, y2], width, height }, { box }) => x + width / 2 > box.left && x - width / 2 < box.left + box.width && y2 + height / 2 > box.top && y2 - height / 2 < box.top + box.height;
  var drawPanelNumbers = (view, labels2) => {
    if (!hasPanelNumbers(view)) {
      return "";
    }
    const groups = panelGroups(view).map((group2) => {
      const corners = groupOutline(group2, view);
      return { ...group2, corners, middle: middleOf(corners) };
    });
    const way = chooseWay(groups, view.scale);
    if (!way || boxesOf(groups, way).some((box) => labels2.some((label) => isCovered(box, label)))) {
      return "";
    }
    return groups.map((group2) => drawNumber(group2, textOf(group2.power, way.hasUnit), way.size, view)).join("");
  };

  // src/cards/house/drawing/part-labels.js
  var CHARGE = { font: 13, letter: 8, above: 4.5 };
  var GAP2 = 2;
  var STEP3 = 4;
  var FARTHEST = 15;
  var TEXTS = {
    solar: ({ value }) => ({ value }),
    home: ({ value }) => ({ value }),
    battery: ({ state }, { power }) => state.short ? { value: powerText(power.battery), word: state.short } : null,
    grid: ({ value, state }, { cut }) => {
      if (cut) {
        return { value: "No power" };
      }
      return state.tone ? { value, word: state.text } : { value };
    }
  };
  var placesOf = ({ battery, house, gridLine }) => {
    const [first, last] = [house.windows[0], house.windows.at(-1)];
    const middle = ({ from, to }) => (from + to) / 2;
    return {
      solar: { point: house.targets.ridge, above: 13 },
      battery: { point: [middle(battery), CABLE_Y, 0], above: -13 },
      home: {
        point: [middle({ from: first.from, to: last.to }), CABLE_Y, WINDOW.top + 0.38],
        above: 0
      },
      grid: { point: gridLine.end, above: 15 }
    };
  };
  var isOver2 = (a, b) => a.left < b.left + b.width + GAP2 && b.left < a.left + a.width + GAP2 && a.top < b.top + b.height + GAP2 && b.top < a.top + a.height + GAP2;
  var steps = Array.from({ length: 2 * FARTHEST + 1 }, (_, index) => (index - FARTHEST) * STEP3);
  var MOVES2 = steps.flatMap((x) => steps.map((y2) => ({ x, y: y2, length: Math.hypot(x, y2) }))).sort((a, b) => a.length - b.length);
  var withRoom = (box, others, { labelSpace, size }) => {
    const isFree = (moved2) => moved2.left >= 0 && moved2.left + moved2.width <= size.width && moved2.top >= labelSpace.top && moved2.top + moved2.height <= labelSpace.bottom && !others.some((other) => isOver2(moved2, other));
    const boxes = MOVES2.map(({ x, y: y2 }) => ({ ...box, left: box.left + x, top: box.top + y2 }));
    return boxes.find(isFree) || null;
  };
  var chargeLabel = ({ value }, { battery, camera, model, palette, scale }) => {
    const { from, to } = battery;
    const [x, y2] = camera([(from + to) / 2, -0.15, battery.top]);
    const width = value.length * CHARGE.letter * scale;
    const height = CHARGE.font * scale;
    const bottom = y2 - CHARGE.above * scale;
    return {
      id: "level",
      value,
      color: chargeTextColor(model, palette) || palette.batteryText,
      box: { left: x - width / 2, top: bottom - height, width, height }
    };
  };
  var batteryBox = ({ battery, camera }) => {
    const [left, top] = camera([battery.from, -0.15, battery.top]);
    const [right] = camera([battery.to, -0.15, battery.top]);
    const [, bottom] = camera([battery.from, -0.15, battery.bottom]);
    return { left, top, width: right - left, height: bottom - top };
  };
  var chipLabel = (column2, others, view) => {
    const text2 = TEXTS[column2.id](column2, view.model);
    if (!text2) {
      return null;
    }
    const { camera, hasColumns, isNarrow, palette, scale } = view;
    const word = isNarrow ? "" : text2.word || "";
    const { point, above } = placesOf(view)[column2.id];
    const [x, y2] = camera(point);
    const box = chipBox(`${text2.value} ${word}`.trim(), [x, y2 - above * scale], view);
    const freeBox = withRoom(box, others, view);
    if (!freeBox && hasColumns) {
      return null;
    }
    return {
      id: column2.id,
      value: text2.value,
      word,
      wordColor: stateColor(column2.state, palette),
      color: column2.id === "battery" ? palette.battery : partColor(column2.id, view),
      box: freeBox || box
    };
  };
  var partLabels = (view) => {
    const { columns } = view.model;
    const battery = columns.find(({ id }) => id === "battery");
    const labels2 = battery ? [chargeLabel(battery, view)] : [];
    const taken = [...view.parking ? vehicleLabelBoxes(view) : [], ...battery ? [batteryBox(view)] : []];
    for (const column2 of columns) {
      const others = [...taken, ...labels2.map(({ box }) => box)];
      const label = chipLabel(column2, others, view);
      if (label) {
        labels2.push(label);
      }
    }
    return labels2;
  };
  var drawCharge = ({ value, color, box }, { card, scale }) => {
    const x = round(box.left + box.width / 2);
    const outline = `stroke="${card}" stroke-width="${round(3 * scale)}" stroke-linejoin="round" paint-order="stroke"`;
    return `<text x="${x}" y="${round(box.top + box.height)}" font-size="${round(CHARGE.font * scale)}" font-weight="700" text-anchor="middle" fill="${color}" ${outline}>${esc(value)}</text>`;
  };
  var drawPartLabel = (label, view) => {
    if (label.id === "level") {
      return drawCharge(label, view);
    }
    const { value, word, wordColor, color, box } = label;
    const coloured = word ? ` <tspan fill="${wordColor}">${esc(word)}</tspan>` : "";
    return drawChip(box, { content: esc(value) + coloured, color }, view);
  };
  var drawPartLabels = (view) => partLabels(view).map((label) => drawPartLabel(label, view)).join("");

  // src/cards/house/drawing/labels.js
  var DAY_MINUTES5 = 1440;
  var LETTER3 = 0.57;
  var SMALLEST_PART = 0.78;
  var NUMBERS_TOP = 53;
  var INK = "var(--primary-text-color)";
  var DIM = "var(--secondary-text-color)";
  var FOUR_COLUMNS = [0.035, 0.29, 0.53, 0.785];
  var targetsOf = (view) => {
    const { battery } = view;
    const { targets } = view.house;
    return {
      battery: [(battery.from + battery.to) / 2, -0.15, battery.top],
      ...targets,
      solar: hasPanelNumbers(view) ? targets.besideNumbers : targets.solar,
      grid: view.gridLine.end
    };
  };
  var ICONS = {
    up: "M0 1V-1M-.8 -.2L0 -1L.8 -.2",
    down: "M0 -1V1M-.8 .2L0 1L.8 .2",
    out: "M-1 0H1M.2 -.8L1 0L.2 .8",
    in: "M1 0H-1M-.2 -.8L-1 0L-.2 .8",
    cross: "M-.7 -.7L.7 .7M.7 -.7L-.7 .7",
    sun: "M.9 0H1.15M-.9 0H-1.15M0 .9V1.15M0 -.9V-1.15M.64 .64L.81 .81M-.64 -.64L-.81 -.81M-.64 .64L-.81 .81M.64 -.64L.81 -.81"
  };
  var TOP_COLORS = { alert: "peakText", soon: "soonText" };
  var textAt = (x, y2, content, { size, weight = 400, color = INK, anchor = "start" }) => `<text x="${round(x)}" y="${round(y2)}" font-size="${round(size)}" text-anchor="${anchor}" fill="${color}" font-weight="${weight}">${content}</text>`;
  var columnPositions = (columns, width) => {
    const positions = columns.length === 4 ? FOUR_COLUMNS : columns.map((_, index) => 0.035 + index * 0.95 / Math.max(columns.length, 2));
    return positions.map((position) => position * width);
  };
  var drawTopLine = ({ model, palette, size, scale, isNarrow }) => {
    const { text: text2, detail, short, tone } = model.top;
    const y2 = 19.5 * scale;
    return [
      `<circle cx="${14 * scale}" cy="${15.5 * scale}" r="${4 * scale}" fill="${palette[tone]}"/>`,
      textAt(23 * scale, y2, esc(text2), {
        size: 12 * scale,
        weight: 600,
        color: palette[TOP_COLORS[tone]]
      }),
      textAt(size.width - 12 * scale, y2, esc(isNarrow && short || detail), {
        size: 11.5 * scale,
        anchor: "end",
        color: DIM
      })
    ].join("");
  };
  var drawDayBar = ({ model, palette, size, scale, card }) => {
    const { peakBar, minute } = model;
    const left = 12 * scale;
    const width = size.width - 2 * left;
    const height = 4.5 * scale;
    const y2 = 27 * scale;
    const xOf = (time) => left + width * time / DAY_MINUTES5;
    const bar = (from, to, fill, options = "") => `<rect x="${round(xOf(from))}" y="${y2}" width="${round(xOf(to) - xOf(from))}" height="${height}" rx="${height / 2}" fill="${fill}" ${options}/>`;
    const { start, end, isNow } = peakBar;
    const parts = start < end ? [[start, end]] : [
      [start, DAY_MINUTES5],
      [0, end]
    ];
    return [
      bar(0, DAY_MINUTES5, palette.dayBar),
      ...parts.map(([from, to]) => bar(from, to, palette.alert, `class="peak" opacity="${isNow ? 1 : 0.6}"`)),
      `<circle class="now" cx="${round(xOf(minute))}" cy="${y2 + height / 2}" r="${4.2 * scale}" fill="${INK}" stroke="${card}" stroke-width="${1.6 * scale}"/>`
    ].join("");
  };
  var drawIcon = (name, x, y2, color, scale) => {
    const size = 3.6 * scale;
    const center = name === "sun" ? `<circle r=".48" fill="${color}" stroke="none"/>` : "";
    return `<g data-icon="${name}" transform="translate(${round(x)} ${round(y2)}) scale(${round(size)})" fill="none" stroke="${color}" stroke-width=".47" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[name]}"/>${center}</g>`;
  };
  var fittingSize = (text2, size, room) => {
    const width = text2.length * LETTER3 * size || 1;
    return size * Math.max(SMALLEST_PART, Math.min(1, room / width));
  };
  var drawState = (state, x, y2, room, { palette, scale, isNarrow }) => {
    const isShort = isNarrow && state.short;
    const text2 = isShort ? state.short : state.text;
    const color = stateColor(state, palette);
    const textX = x + (state.icon ? 18 : 7) * scale;
    const usual = isNarrow ? 10 : 10.5;
    const size = fittingSize(text2, usual * scale, room - (textX - x));
    if (!color) {
      return textAt(textX, y2, esc(text2), { size, color: DIM });
    }
    const icon2 = state.icon ? drawIcon(state.icon, x + 11.5 * scale, y2 - 3.7 * scale, color, scale) : "";
    return icon2 + textAt(textX, y2, esc(text2), { size, weight: 600, color });
  };
  var valueColor = (id, { model, palette }) => {
    if (id === "grid" && model.cut) {
      return palette.peakText;
    }
    return id === "battery" ? chargeTextColor(model, palette) : void 0;
  };
  var drawLeader = (x, target, color, { scale, card, isNarrow }, hasExtraLine) => {
    const top = (NUMBERS_TOP - 11) * scale;
    const underText = (NUMBERS_TOP + (isNarrow && hasExtraLine ? 48 : 35)) * scale;
    const bend = Math.max(underText, target[1] - Math.abs(target[0] - x) * 0.45);
    const [targetX, targetY] = target.map(round);
    return [
      `<path d="M${round(x)} ${round(top)}V${round(bend)}L${targetX} ${targetY}" fill="none" stroke="${INK}" stroke-opacity=".38"/>`,
      `<circle cx="${targetX}" cy="${targetY}" r="${round(3.4 * scale)}" fill="${color}" stroke="${card}" stroke-width="1.6"/>`
    ].join("");
  };
  var drawMark = (x, color, { scale }) => {
    const [top, bottom] = [NUMBERS_TOP - 11, NUMBERS_TOP + 29].map((y2) => round(y2 * scale));
    return `<path d="M${round(x)} ${top}V${bottom}" stroke="${color}" stroke-width="${round(2 * scale)}" stroke-linecap="round"/>`;
  };
  var drawColumn = (column2, x, room, view) => {
    const { scale, camera, isNarrow, hasPartLabels } = view;
    const { id, name, value, state, extra } = column2;
    const textX = x + 7 * scale;
    const y2 = NUMBERS_TOP * scale;
    const withUnit = esc(value).replace(
      / (kW|W)$/,
      '<tspan font-size=".68em" font-weight="500" dx="3">$1</tspan>'
    );
    const beside = extra && !isNarrow ? `<tspan fill="${DIM}" font-weight="400" font-size=".95em" dx="4">${extra}</tspan>` : "";
    return [
      hasPartLabels ? drawMark(x, partColor(id, view), view) : drawLeader(x, camera(targetsOf(view)[id]), partColor(id, view), view, Boolean(extra)),
      textAt(textX, y2, withUnit, {
        size: fittingSize(value, (isNarrow ? 13.5 : 15.5) * scale, room - 7 * scale),
        weight: 700,
        color: valueColor(id, view)
      }),
      textAt(textX, y2 + 14 * scale, name + beside, { size: 11 * scale, weight: 500 }),
      drawState(state, x, y2 + 27 * scale, room, view),
      extra && isNarrow ? textAt(textX, y2 + 39.5 * scale, extra, { size: 10 * scale, color: DIM }) : ""
    ].join("");
  };
  var drawColumns = (view) => {
    const { model, size, scale } = view;
    const positions = columnPositions(model.columns, size.width);
    return model.columns.map((column2, index) => {
      const end = positions[index + 1] ?? size.width;
      return drawColumn(column2, positions[index], end - positions[index] - 3 * scale, view);
    });
  };
  var drawTop = (view) => [
    drawTopLine(view),
    view.model.peakBar ? drawDayBar(view) : "",
    ...view.hasColumns ? drawColumns(view) : []
  ].join("");
  var drawLabels = (view) => [
    drawTop(view),
    drawPanelNumbers(view, view.hasPartLabels ? partLabels(view) : []),
    view.hasPartLabels ? drawPartLabels(view) : ""
  ].join("");

  // src/cards/house/drawing/areas.js
  var batteryAreas = ({ left, width }, { scale, isNarrow }) => {
    const top = (offset) => (NUMBERS_TOP + offset) * scale;
    const height = (value) => value * scale;
    const areas = [{ id: "level", left, top: top(-14), width, height: height(18) }];
    if (isNarrow) {
      return [
        { ...areas[0], height: height(31) },
        { id: "battery", left, top: top(17), width, height: height(13) },
        { id: "batteryVoltage", left, top: top(30), width, height: height(18) }
      ];
    }
    const name = 47 * scale;
    return [
      ...areas,
      { id: "level", left, top: top(4), width: name, height: height(13) },
      { id: "batteryVoltage", left: left + name, top: top(3), width: width - name, height: height(16) },
      { id: "battery", left, top: top(17), width, height: height(15) }
    ];
  };
  var numberAreas = (view) => {
    const { model, size, scale } = view;
    const positions = columnPositions(model.columns, size.width);
    return model.columns.flatMap(({ id }, index) => {
      const left = positions[index];
      const width = (positions[index + 1] ?? size.width) - left - 2;
      if (id === "battery") {
        return batteryAreas({ left, width }, view);
      }
      return [{ id, left, top: (NUMBERS_TOP - 13) * scale, width, height: 44 * scale }];
    });
  };
  var boxOf = (projected) => {
    const xs = projected.map(([x]) => x);
    const ys = projected.map(([, y2]) => y2);
    const left = Math.min(...xs);
    const top = Math.min(...ys);
    return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
  };
  var atLeast = (size, { left, top, width, height }) => {
    const [moreWidth, moreHeight] = [width, height].map((side) => Math.max(0, size - side));
    return {
      left: left - moreWidth / 2,
      top: top - moreHeight / 2,
      width: width + moreWidth,
      height: height + moreHeight
    };
  };

  // src/cards/house/drawing/scale.js
  var USUAL2 = { width: 410, height: 262 };
  var MAX_SCALE = 1.35;
  var SMALLEST_WIDTH = 225;
  var NARROW = 330;
  var scaleFor = ({ width, height }) => {
    const smallest = Math.min(1, width / SMALLEST_WIDTH);
    return Math.max(smallest, Math.min(MAX_SCALE, width / USUAL2.width, height / USUAL2.height));
  };
  var isNarrowAt = (width, scale) => width / scale < NARROW;

  // src/cards/house/drawing/cabinet-palette.js
  var CABINET2 = {
    boxFront: [
      ["#fff", "#edf0f3"],
      ["#dfe3e6", "#b6bcc2"]
    ],
    // the lower sides of the battery with lamps
    wings: [
      ["#e3e7eb", "#d3d9de"],
      ["#b4bac0", "#8f969d"]
    ],
    boxSide: ["#cdd4db", "#838a91"],
    boxTop: ["#f7f9fa", "#eceff1"],
    black: ["#1a1d20", "#08090a"],
    // the black panel, the switch and the plugs
    panelMark: ["#c9d0d6", "#c9d0d6"],
    panelLampOff: ["#4a5056", "#3a4047"],
    panelScreen: ["#3f63d6", "#3f63d6"],
    panelScreenBar: ["#5fc3ff", "#5fc3ff"],
    // the inverter
    face: ["#d5d9dd", "#a9afb5"],
    cover: ["#e3e7eb", "#cdd2d7"],
    coverEdge: ["#9aa5b0", "#737a81"],
    screen: ["#fdfefe", "#10161c"],
    screenEdge: ["#2f9fe0", "#2f9fe0"],
    off: ["#b4bdc6", "#46505a"],
    // a lamp or a light on the screen
    lampOn: ["#22a94f", "#22a94f"],
    alarmOff: ["#fff", "#fff"],
    sign: ["#ffd91a", "#ffd91a"],
    signEdge: ["#2b2b2b", "#2b2b2b"]
  };
  var GRAPHITE = {
    boxFront: [
      ["#4f5861", "#3a4149"],
      ["#454b52", "#2f3439"]
    ],
    boxSide: ["#30363d", "#5d646b"],
    boxTop: ["#78828c", "#7d858c"],
    foot: ["#2a2f35", "#52585e"],
    vent: ["#171a1e", "#24282c"],
    track: ["#262b31", "#1b1e22"],
    // the part of the line that is off
    mark: ["#e6eaee", "#cdd3d8"],
    charge: ["#35e58a", "#35e58a"],
    low: ["#ffb545", "#ffb545"],
    critical: ["#ff5252", "#ff5252"],
    shine: ["#fff", "#fff"]
  };

  // src/cards/house/drawing/pole-palette.js
  var POLES = {
    wood: ["#8a6a4e", "#6e5844"],
    woodDark: ["#6f543c", "#544232"],
    steel: ["#6d7781", "#7a848d"],
    insulator: ["#e8eef2", "#c9d2d9"],
    insulatorEdge: ["#5b6670", "#2a2f34"],
    // the transformer
    tank: [
      ["#aab4bd", "#87929c"],
      ["#7d868e", "#596169"]
    ],
    tankSide: ["#76818b", "#474e55"],
    tankTop: ["#c6ced5", "#99a2aa"],
    // the street cabinet
    box: [
      ["#7f978a", "#667d71"],
      ["#4f6358", "#3a4a41"]
    ],
    boxSide: ["#566a5f", "#2c3932"],
    boxTop: ["#9cb1a5", "#6b8175"],
    boxLines: ["#4a5c52", "#1f2924"],
    sign: ["#ffd91a", "#ffd91a"],
    signEdge: ["#2b2b2b", "#2b2b2b"]
  };

  // src/cards/house/drawing/vehicle-palette.js
  var VEHICLE_COLORS = {
    vehicle: ["#d6318f", "#ff7ac6"],
    // its power and its charge
    vehicleShadow: [0.3, 0.6],
    // opacity
    chargingCable: ["#5f6b77", "#0b0d0f"],
    carWindow: ["#27313b", "#10151a"],
    carGlass: ["#2b3742", "#151b21"],
    carGlassShine: ["#5e7386", "#4a5c6c"],
    carLamp: ["#fff6d6", "#fff3c4"],
    carRearLamp: ["#e8333c", "#e8333c"],
    carTyre: ["#15181b", "#15181b"],
    carRim: ["#aab4be", "#8b949d"],
    carSpokes: ["#23282d", "#23282d"],
    bikeTyre: ["#39414a", "#0c0e10"],
    bikeTyreEdge: ["#6b7683", "#4b545d"],
    bikeWheel: ["#e6ebf0", "#252b31"],
    bikeMetal: ["#cfd6dd", "#8a939c"],
    bikeSeat: ["#39414a", "#15191d"],
    bikeEdge: ["#68839e", "#8c96a1"],
    bikeHandle: ["#39414a", "#aab3bc"],
    bikeBattery: ["#dfe5eb", "#262c32"],
    bikeLamp: ["#fff4c9", "#fff1b8"],
    bikeLampEdge: ["#506a84", "#626b75"],
    roofShade: [0.13, 0.32],
    // opacity, on the wall under the roof
    garageFrame: ["#f7f9fa", "#4a5056"],
    garageFloor: ["#b9b3a4", "#3b362c"],
    garageCeiling: ["#d9c79c", "#6b5732"],
    garageShelves: ["#8f8161", "#2c2519"],
    garageLamp: ["#fff0c2", "#fff0c2"],
    garageLight: ["#ffc85e", "#ffc85e"],
    garageLightOpacity: [0.3, 0.2],
    rolledDoor: ["#aeb7bf", "#6b737b"]
  };
  var VEHICLE_GRADIENTS = {
    bikeBody: [
      ["#8ba6c0", "#68839e"],
      ["#c6ced7", "#8c96a1"]
    ],
    garageBack: [
      ["#e2cd9c", "#c3b48f"],
      ["#8a6f3c", "#4d4028"]
    ],
    garageWall: [
      ["#f0dcaa", "#cdbd96"],
      ["#a18246", "#5a4a2d"]
    ]
  };
  var CAR_PAINT = {
    white: [
      { shade: "#8fa0b0", side: "#d3dce4", shine: "#eef2f6" },
      { shade: "#737d87", side: "#bcc5ce", shine: "#eef1f4" }
    ],
    red: [
      { shade: "#7f1420", side: "#c4212f", shine: "#e4505a" },
      { shade: "#5d0f18", side: "#ab1c29", shine: "#e0505a" }
    ],
    blue: [
      { shade: "#1b3a6b", side: "#2f5fa8", shine: "#6d97d6" },
      { shade: "#172f57", side: "#2b5596", shine: "#6f99d8" }
    ],
    grey: [
      { shade: "#3f474f", side: "#6c7680", shine: "#99a3ad" },
      { shade: "#33393f", side: "#626b74", shine: "#98a2ac" }
    ],
    black: [
      { shade: "#14171a", side: "#2c3136", shine: "#5b636b" },
      { shade: "#16191c", side: "#30363c", shine: "#69727b" }
    ]
  };

  // src/cards/house/drawing/palette.js
  var ROOF3 = {
    charcoal: [
      ["#5b636c", "#4a5159"],
      ["#2f3233", "#272a2b"]
    ],
    terracotta: [
      ["#c4694a", "#a9553a"],
      ["#6b3a2b", "#573024"]
    ],
    slate: [
      ["#5f7894", "#4d647e"],
      ["#2c3a4b", "#243040"]
    ]
  };
  var WALLS4 = {
    blue: [
      { gable: ["#e6eef5", "#d4e0ea"], front: ["#c9d7e3", "#b9cad9"] },
      { gable: ["#3a3d40", "#2b2d30"], front: ["#1b1d1f", "#151618"] }
    ],
    white: [
      { gable: ["#fbfbfa", "#ececea"], front: ["#e6e6e3", "#d8d8d4"] },
      { gable: ["#55575a", "#434548"], front: ["#2f3133", "#26282a"] }
    ],
    sand: [
      { gable: ["#f4e7d0", "#e8d8bc"], front: ["#e2d0b1", "#d3bf9c"] },
      { gable: ["#57493a", "#43382c"], front: ["#33291f", "#281f17"] }
    ]
  };
  var COLORS = {
    // power
    solar: ["#ffb52e", "#ffb52e"],
    battery: ["#1fae5b", "#2fd87f"],
    home: ["#2f9fe0", "#5fc3ff"],
    selling: ["#7c4ddb", "#a98bff"],
    buying: ["#ff7d55", "#ff7d55"],
    alert: ["#e0262d", "#ff4141"],
    low: ["#e8930c", "#f2a93b"],
    good: ["#46d07c", "#46d07c"],
    soon: ["#ffb300", "#ffb300"],
    noPower: ["#9da6af", "#6a7075"],
    cable: ["#9da6af", "#4b4f53"],
    // the same as text, easy to read on the card
    solarText: ["#8f5b00", "#ffc659"],
    batteryText: ["#13793c", "#5fe09a"],
    sellingText: ["#6a3bd0", "#bda6ff"],
    gridText: ["#b0431a", "#ff9d7c"],
    peakText: ["#c3161d", "#ff7b7b"],
    soonText: ["#8a5a00", "#ffc766"],
    lowText: ["#a86400", "#ffc766"],
    // the ground
    skyDay: ["", "#222a36"],
    skyNight: ["", "#14181f"],
    shadow: ["rgb(60,72,84)", "#000"],
    path: ["#dde1e5", "#2b2f34"],
    pathJoints: ["#b9c0c7", "#42474d"],
    windowLight: ["#ffc24d", "#ffd27a"],
    pole: ["#75808b", "#59616b"],
    // the house
    roofEdge: ["#7b848d", "#45494c"],
    gutter: ["#363c43", "#1a1c1d"],
    garage: ["#c6d4e0", "#303336"],
    garageLines: ["#a2b5c6", "#1f2123"],
    windowFrame: ["#f7f9fa", "#0e0f10"],
    panelFrame: ["#d6dce3", "#6d7075"],
    panelLines: ["#8d9bb8", "#14151b"],
    panelText: ["#fff", "#fff"],
    panelEdge: ["#232d55", "#232d55"],
    // around the text
    panelEdgeIdle: ["#343a45", "#23262d"],
    // the plain inverter, the battery with the bar and the charger
    boxTop: ["#fff", "#8a8f94"],
    boxSide: ["#f4f6f8", "#82878c"],
    lightBar: ["#cfd6dc", "#2a2d30"],
    mark: ["#5b6570", "#f1f3f5"],
    // the day bar
    dayBar: ["#e2e6ea", "#353a41"]
  };
  var GRADIENTS = {
    windowDark: [
      ["#c2d2df", "#a9bccc"],
      ["#5d6872", "#3f474f"]
    ],
    windowLit: [
      ["#fffaf0", "#e2d9c4"],
      ["#fffaf0", "#e2d9c4"]
    ],
    panels: [
      ["#4a62a0", "#33467a"],
      ["#3a4168", "#23273f"]
    ],
    panelsIdle: [
      ["#5d6675", "#4e5664"],
      ["#26282f", "#1c1d22"]
    ],
    boxFront: [
      ["#fff", "#eceff2"],
      ["#6d7277", "#565a5f"]
    ],
    batteryFront: [
      ["#fff", "#eef1f4"],
      ["#3b3f44", "#2c2f33"]
    ]
  };
  var makePalette = ({ isLight: isLight2, roof, walls, carColor }) => {
    const index = isLight2 ? 0 : 1;
    const choose = (table) => Object.fromEntries(Object.entries(table).map(([name, pair2]) => [name, pair2[index]]));
    return {
      ...choose(COLORS),
      ...choose(GRADIENTS),
      ...choose(VEHICLE_COLORS),
      ...choose(VEHICLE_GRADIENTS),
      cabinet: choose(CABINET2),
      graphite: choose(GRAPHITE),
      poles: choose(POLES),
      roof: ROOF3[roof][index],
      walls: WALLS4[walls][index],
      carPaint: CAR_PAINT[carColor][index],
      shadowOpacity: isLight2 ? 0.2 : 0.38
    };
  };

  // src/cards/house/flat/flat-palette.js
  var FLAT_COLORS = {
    line: ["#8b959f", "#7d868f"],
    off: ["#9aa3ac", "#7b848c"],
    // a part without power
    ring: ["#d9dfe5", "#3a3f45"],
    disc: ["#eef1f4", "#26292d"],
    panel: ["#3f57a0", "#3a4f94"],
    panelOff: ["#6d7787", "#363c46"],
    sky: [
      ["#e3f1fb", "#f6fbfe"],
      ["#162638", "#1d3247"]
    ],
    nightSky: [
      ["#e6ebf5", "#f5f7fb"],
      ["#0f1626", "#1f2a40"]
    ],
    sun: ["#ffc54d", "#ffc54d"],
    moon: ["#fff6d8", "#f3e7c0"],
    grass: ["#9cc48f", "#2c4a35"],
    soil: ["#d9cbb4", "#2e2720"],
    leaves: ["#7fb277", "#274534"],
    wood: ["#8a6a4e", "#6e5844"],
    door: ["#7a5a42", "#6a4d38"],
    glass: ["#b9d6ea", "#3c5568"],
    glassLit: ["#ffd98a", "#ffd98a"],
    battery: ["#fff", "#2b3036"],
    // the house that is cut open
    room: ["#fbf6ec", "#26292d"],
    attic: ["#efe6d6", "#202326"],
    inWall: ["#b9a88f", "#5a5f66"],
    floor: ["#d8c6a8", "#3a3f45"],
    sofa: ["#7f9bc4", "#40557a"],
    lampLight: [0.35, 0.16]
    // opacity
  };
  var BLUEPRINT = {
    paper: "#1c4a86",
    grid: "#fff",
    line: "#dbe9ff",
    measure: "#9dc0f0",
    panel: "#5f8fd8",
    panelOff: "#1c4a86",
    battery: "#1c4a86",
    text: "#fff",
    dimText: "#c3d8f7",
    dayBar: "#3a68a6",
    sellingText: "#d6c8ff",
    peakText: "#ffb8b8",
    gridText: "#ffc0a8",
    lowText: "#ffd58f",
    vehicle: "#ffa9da"
  };

  // src/cards/house/appliance-icons.js
  var AIR_CONDITIONER = '<rect x="1" y="4" width="24" height="10" rx="3"/><path d="M5 10h16M7 18q2 2 0 5M13 18q2 2 0 5M19 18q2 2 0 5"/>';
  var PUMP = '<circle cx="11" cy="14" r="8"/><path d="M11 9v5l4 3M19 10h6v-6M4 24h15"/>';
  var PLUG2 = '<path d="M9 2v6M17 2v6M5 8h16v4a8 8 0 0 1-16 0zM13 20v5"/>';
  var ICONS2 = [
    { pattern: /\b(ac|a\/c|air.?con\w*|klima\w*)\b/i, drawing: AIR_CONDITIONER },
    { pattern: /motor|pump/i, drawing: PUMP }
  ];
  var applianceIcon = (name) => {
    const { drawing } = ICONS2.find(({ pattern }) => pattern.test(name)) || { drawing: PLUG2 };
    return `<svg class="icon" viewBox="0 0 26 26" aria-hidden="true">${drawing}</svg>`;
  };

  // src/cards/house/flat/shapes.js
  var pathOf = (points) => `M${points.map((point) => point.map((v) => v.toFixed(1)).join(" ")).join("L")}`;
  var INSIDE2 = 3;
  var batteryShape2 = ({ x, y: y2, width, height }, { model, palette }, { stroke, line: line2 = 2, glow = 0.95 }) => {
    const { flat } = palette;
    const full = height - 2 * INSIDE2;
    const topOf2 = (percent3) => y2 + INSIDE2 + full * (1 - percent3 / 100);
    const level = model.level || 0;
    const marks = model.marks.map((percent3) => {
      const at2 = topOf2(percent3);
      return `M${x + INSIDE2} ${at2}h5M${x + width - INSIDE2 - 5} ${at2}h5`;
    });
    return [
      `<rect x="${x + width / 2 - 7}" y="${y2 - 5}" width="14" height="6" rx="2" fill="${stroke}"/>`,
      `<rect x="${x}" y="${y2}" width="${width}" height="${height}" rx="6" fill="${flat.battery}" stroke="${stroke}" stroke-width="${line2}"/>`,
      `<rect class="charge" x="${x + INSIDE2}" y="${topOf2(level)}" width="${width - 2 * INSIDE2}" height="${full * level / 100}" rx="${Math.min(4, full * level / 200)}" fill="${levelColor(model.alert, palette)}" fill-opacity="${glow}"/>`,
      `<path d="${marks.join("")}" stroke="${stroke}" stroke-width="1.4"/>`
    ].join("");
  };
  var ARMS4 = [
    { below: 10, half: 16 },
    { below: 22, half: 12 }
  ];
  var poleShape = ({ x, top, ground: ground2 }, color, { width = 3, wires = 0 } = {}) => {
    const arms = ARMS4.map(({ below, half }) => `M${x - half} ${top + below}h${2 * half}`);
    const lines = ARMS4.map(({ below, half }) => `M${x + half} ${top + below}q${wires / 2} 8 ${wires} 3`);
    return [
      `<path d="M${x} ${top}V${ground2}${arms.join("")}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" fill="none"/>`,
      wires ? `<path class="street" d="${lines.join("")}" stroke="${color}" stroke-width="1.1" fill="none"/>` : ""
    ].join("");
  };
  var SCREEN3 = { left: 5, top: 5, height: 9 };
  var inverterShape = ({ x, y: y2, width, height }, { model, palette }) => {
    const { cabinet } = palette;
    const [left, top] = [x + SCREEN3.left, y2 + SCREEN3.top];
    const chart = `M${left + 2} ${top + 6}l3-3 3 2 4-4`;
    return [
      `<rect class="inverter" x="${x}" y="${y2}" width="${width}" height="${height}" rx="3" fill="${cabinet.boxFront[0]}" stroke="${cabinet.coverEdge}"/>`,
      `<rect x="${left}" y="${top}" width="${width - 2 * SCREEN3.left}" height="${SCREEN3.height}" rx="1.5" fill="${cabinet.black}"/>`,
      `<path d="${chart}" stroke="${model.cut ? palette.alert : cabinet.lampOn}" stroke-width="1.2" fill="none"/>`
    ].join("");
  };
  var panelSources = (view) => isSplit(view) ? view.model.solarSources : [{ id: "solar", power: view.model.power.solar }];
  var CELLS = [0.25, 0.5, 0.75];
  var panelGroups2 = (view, at2, gap) => {
    const sources = panelSources(view);
    const part = (1 - gap * (sources.length - 1)) / sources.length;
    return sources.map((source, index) => {
      const from = index * (part + gap);
      const to = from + part;
      return { ...source, from, to, corners: [at2(from, 0), at2(to, 0), at2(to, 1), at2(from, 1)] };
    });
  };
  var panelShapes = (view, at2, gap, { frame, rows = [] }) => {
    const { flat } = view.palette;
    return panelGroups2(view, at2, gap).map(({ from, to, corners, power }) => {
      const across2 = (part) => from + (to - from) * part;
      const upright = CELLS.map((part) => pathOf([at2(across2(part), 0), at2(across2(part), 1)]));
      const level = rows.map((up) => pathOf([at2(from, up), at2(to, up)]));
      const fill = power >= IDLE ? flat.panel : flat.panelOff;
      return `<path d="${pathOf(corners)}Z" fill="${fill}" stroke="${frame}" stroke-width="1.4" stroke-linejoin="round"/><path d="${[...upright, ...level].join("")}" stroke="${frame}" stroke-width=".8" stroke-opacity=".7"/>`;
    }).join("");
  };
  var panelAreas = (view, at2, gap) => panelGroups2(view, at2, gap).map(({ id, corners }) => ({ id, corners }));
  var onSlope = ([x1, y1], [x2, y2], thickness) => {
    const length = Math.hypot(x2 - x1, y2 - y1);
    const [away, up] = [(y2 - y1) / length, (x1 - x2) / length];
    const ABOVE = 2;
    return (along, height) => {
      const distance2 = ABOVE + thickness * height;
      return [x1 + (x2 - x1) * along + away * distance2, y1 + (y2 - y1) * along + up * distance2];
    };
  };

  // src/cards/house/flat/text.js
  var LETTER4 = 0.57;
  var LINE_HEIGHT3 = 1.14;
  var UNDER_LARGE = 0.1;
  var SMALLEST3 = 8;
  var INK2 = "var(--primary-text-color)";
  var DIM2 = "var(--secondary-text-color)";
  var wordOf = ({ state }, { isNarrow }) => isNarrow && state.short || state.text;
  var columnOf = ({ model }, id) => model.columns.find((column2) => column2.id === id);
  var withSmallUnit = (text2) => esc(text2).replace(/ (kW|W)$/, '<tspan font-size=".68em" font-weight="500" dx="2">$1</tspan>');
  var linesOf = (column2, view, { size, small = 10.5, name = true, value = column2.value } = {}) => [
    { text: value, size, weight: 700, isValue: true },
    ...name ? [{ text: column2.name, extra: column2.extra, size: small, weight: 500 }] : [],
    {
      text: wordOf(column2, view),
      size: small,
      weight: 600,
      color: stateColor(column2.state, view.palette) || DIM2
    }
  ];
  var lengthOf2 = ({ text: text2, extra, isValue }) => text2.length * (isValue ? 0.94 : 1) + (extra ? extra.length + 1 : 0);
  var cutLine = (line2, room) => {
    const letters = Math.floor(room / (LETTER4 * line2.size));
    return line2.text.length > letters ? { ...line2, text: `${line2.text.slice(0, letters - 1).trim()}…` } : line2;
  };
  var placeLabel = (label, { camera, unit, textUnit }) => {
    const { id, at: at2, anchor = "start", room, halo } = label;
    const lines = label.isCut ? label.lines.map((line2) => cutLine(line2, room * unit / textUnit)) : label.lines;
    const [x, top] = camera(at2);
    const longest = Math.max(...lines.map((line2) => lengthOf2(line2) * line2.size)) * LETTER4 * textUnit;
    const fitting = textUnit * Math.min(1, room * unit / longest);
    const smallest = Math.min(...lines.map(({ size }) => size)) * fitting;
    if (smallest < SMALLEST3) {
      return null;
    }
    let y2 = top;
    const svg = lines.map((line2, index) => {
      const size = line2.size * fitting;
      y2 += index ? size * LINE_HEIGHT3 + lines[index - 1].size * fitting * UNDER_LARGE : 0;
      const extra = line2.extra ? ` <tspan fill="${DIM2}" font-weight="400">${esc(line2.extra)}</tspan>` : "";
      const content = line2.isValue ? withSmallUnit(line2.text) : esc(line2.text) + extra;
      const outline = halo ? `stroke="${halo}" stroke-width="${round(size / 4)}" stroke-linejoin="round" paint-order="stroke"` : "";
      return `<text x="${round(x)}" y="${round(y2)}" font-size="${round(size)}" font-weight="${line2.weight}" text-anchor="${anchor}" fill="${line2.color || INK2}" ${outline}>${content}</text>`;
    });
    const width = Math.min(room * unit, longest);
    const left = { start: x, middle: x - width / 2, end: x - width }[anchor];
    const above = lines[0].size * fitting;
    return { id, svg: svg.join(""), box: { left, top: top - above, width, height: y2 - top + above * 1.3 } };
  };

  // src/cards/house/flat/vehicles.js
  var CAR2 = { width: 54, height: 19 };
  var MOTORBIKE2 = { width: 34, height: 19 };
  var TYRE = "#1b1f23";
  var RIM = "#aab4be";
  var wheel = (x, radius) => `<circle cx="${x}" cy="${-radius}" r="${radius}" fill="${TYRE}"/><circle cx="${x}" cy="${-radius}" r="${radius * 0.45}" fill="${RIM}"/>`;
  var carShape = ({ carPaint, flat }) => `
  <path d="M1 -6Q1 -11 8 -12L16 -18Q18 -19 22 -19H33Q37 -19 40 -17L47 -12Q54 -11 53 -5Q53 -4 51 -4H3Q1 -4 1 -6Z" fill="${carPaint.side}" stroke="${carPaint.shade}" stroke-width=".8"/>
  <path d="M12 -12L18 -16.600Q19 -17 22 -17H26V-12ZM28 -17H33Q36 -17 38 -15.500L43 -12H28Z" fill="${flat.glass}"/>
  ${wheel(12.5, 4.6)}${wheel(42, 4.6)}`;
  var motorbikeShape = ({ palette }) => `
  <path d="M6.500 -5L14 -11H23L27.500 -5M14 -11L18 -5H23L25 -15M22 -16H28" fill="none" stroke="${palette.bikeMetal}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M8 -12H18L16 -10H10Z" fill="${palette.bikeSeat}"/>
  ${wheel(6.5, 5)}${wheel(28, 5)}`;
  var KINDS2 = {
    car: { size: CAR2, shape: (palette) => carShape(palette) },
    motorbike: { size: MOTORBIKE2, shape: (palette) => motorbikeShape({ palette }) }
  };
  var vehicleShapes = ({ model, palette }, spots) => model.vehicles.map(({ id, isAway }) => {
    const { x, ground: ground2 } = spots[id];
    const { size, shape } = KINDS2[id];
    if (isAway) {
      return `<rect class="away" x="${x}" y="${ground2 - size.height}" width="${size.width}" height="${size.height}" rx="4" fill="${palette.vehicle}" fill-opacity=".06" stroke="${palette.vehicle}" stroke-opacity=".6" stroke-dasharray="4 4"/>`;
    }
    return `<g transform="translate(${x} ${ground2})">${shape(palette)}</g>`;
  }).join("");
  var vehicleAreas = ({ model }, spots) => model.vehicles.map(({ id }) => {
    const { width, height } = KINDS2[id].size;
    return { id, box: { x: spots[id].x, y: spots[id].ground - height, width, height } };
  });
  var vehicleLabels = ({ model, isNarrow, palette }, spots) => model.vehicles.map(({ id, text: text2, short, isCharging }) => ({
    id,
    anchor: "middle",
    ...spots[id].label,
    lines: [
      {
        text: isNarrow ? short : text2,
        size: 10.5,
        weight: 700,
        color: isCharging ? palette.vehicle : INK2
      }
    ]
  }));
  var vehicleCables = ({ model, palette }, spots) => model.vehicles.map(({ id, power }) => ({ id, points: spots[id].cable, color: palette.vehicle, power }));

  // src/cards/house/flat/inside.js
  var ROOM = { left: 66, right: 334, top: 96, floor: 214 };
  var WALLS5 = [150, 250];
  var BATTERY2 = { x: 74, y: 156, width: 22, height: 50 };
  var INVERTER = { x: 101, y: 122, width: 25, height: 32 };
  var POLE = { x: 374, top: 122, ground: ROOM.floor };
  var GARAGE = { left: 150, right: 334, top: ROOM.floor + 3, floor: 262 };
  var LAMP3 = { x: 200, y: 119 };
  var PANEL_GAP = 0.04;
  var BEYOND = 2e3;
  var onRoof3 = onSlope([62, 88], [186, 28], 8);
  var APPLIANCE = { x: 257, first: 104, step: 54, icon: 22, room: 74 };
  var SPOTS = {
    car: {
      x: 168,
      ground: GARAGE.floor - 3,
      label: { at: [195, GARAGE.top + 16], room: 76 },
      cable: [
        [114, 154],
        [114, 246],
        [170, 246]
      ]
    },
    motorbike: {
      x: 268,
      ground: GARAGE.floor - 3,
      label: { at: [286, GARAGE.top + 16], room: 88 },
      cable: [
        [114, 154],
        [114, 259],
        [270, 259]
      ]
    }
  };
  var hasGarage = ({ model }) => model.vehicles.length > 0;
  var cableDepth = (view) => hasGarage(view) ? GARAGE.floor + 12 : ROOM.floor + 14;
  var roomShapes = ({ palette: { flat, roof } }) => `
  <path d="M52 98L200 26L348 98Z" fill="${flat.attic}"/>
  <rect x="${ROOM.left}" y="${ROOM.top}" width="${ROOM.right - ROOM.left}" height="${ROOM.floor - ROOM.top}" fill="${flat.room}"/>
  <path d="M${ROOM.left} ${ROOM.top}H${ROOM.right}V${ROOM.floor}H${ROOM.left}Z${WALLS5.map((x) => `M${x} ${ROOM.top}V${ROOM.floor}`).join("")}" stroke="${flat.inWall}" stroke-width="5" fill="none" stroke-linejoin="round"/>
  <path d="M46 101L200 26L354 101" fill="none" stroke="${roof[0]}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M${ROOM.left} ${ROOM.floor - 2}H${ROOM.right}" stroke="${flat.floor}" stroke-width="5"/>`;
  var livingRoom = ({ model, palette: { flat } }) => {
    const isOn = isActive(model.power.home);
    const { x, y: y2 } = LAMP3;
    const light = isOn ? `<path class="lit" d="M${x} ${y2 - 1}L160 212H240Z" fill="${flat.sun}" fill-opacity="${flat.lampLight}"/>` : "";
    return `${light}
    <path d="M${x} ${ROOM.top}V${y2 - 11}" stroke="${flat.inWall}" stroke-width="2"/>
    <path d="M${x - 11} ${y2}a11 11 0 0 1 22 0Z" fill="${isOn ? flat.sun : flat.off}"/>
    <path d="M170 200v-10a6 6 0 0 1 6-6h48a6 6 0 0 1 6 6v10ZM164 208v-12a5 5 0 0 1 9 0v6h54v-6a5 5 0 0 1 9 0v12Z" fill="${flat.sofa}"/>`;
  };
  var garage = ({ inWall, room }) => `<rect x="${GARAGE.left}" y="${GARAGE.top}" width="${GARAGE.right - GARAGE.left}" height="${GARAGE.floor - GARAGE.top}" fill="${room}" stroke="${inWall}" stroke-width="5" stroke-linejoin="round"/>`;
  var applianceTop = (index) => APPLIANCE.first + index * APPLIANCE.step;
  var applianceShapes = ({ model, palette }) => model.appliances.shown.map(({ name, isOn }, index) => {
    const icon2 = applianceIcon(name).replace(/^<svg[^>]*>|<\/svg>$/g, "");
    const size = APPLIANCE.icon / 26;
    return `<g transform="translate(${APPLIANCE.x} ${applianceTop(index)}) scale(${size.toFixed(3)})" fill="none" stroke="${isOn ? palette.home : palette.flat.off}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icon2}</g>`;
  }).join("");
  var applianceLabels = ({ model }) => model.appliances.shown.flatMap(({ entity, name, isOn, power }, index) => {
    const top = applianceTop(index);
    const { x, icon: icon2, room } = APPLIANCE;
    const value = isOn ? powerText(power) : "Off";
    return [
      {
        entity,
        at: [x + icon2 + 5, top + 15],
        room: room - icon2 - 5,
        lines: [{ text: value, size: 10.5, weight: 700, color: isOn ? void 0 : DIM2 }]
      },
      { entity, at: [x, top + 33], room, isCut: true, lines: [{ text: name, size: 9.5, weight: 500 }] }
    ];
  });
  var batteryLabels = (view) => {
    const column2 = columnOf(view, "battery");
    if (!column2) {
      return [];
    }
    const { battery: power } = view.model.power;
    const level = {
      id: "level",
      at: [72, 114],
      room: 36,
      lines: [{ text: column2.value, size: 14, weight: 700 }]
    };
    if (!isActive(power)) {
      return [level];
    }
    const word = {
      text: column2.state.short,
      size: 10,
      weight: 600,
      color: stateColor(column2.state, view.palette)
    };
    const value = { text: powerText(power), size: 13, weight: 700, isValue: true };
    return [level, { id: "battery", at: [4, 178], room: 56, lines: [value, word] }];
  };
  var PLACES = {
    solar: { at: [200, 58], anchor: "middle", room: 96, size: 15, small: 10 },
    home: { at: [200, 156], anchor: "middle", room: 88, size: 19, small: 10, name: false },
    grid: { at: [397, 52], anchor: "end", room: 66, size: 15, small: 10 }
  };
  var INSIDE_HOUSE = {
    height: (view) => cableDepth(view) + 10,
    background: () => "",
    draw: (view) => {
      const { model, palette } = view;
      const { flat } = palette;
      const { parts } = model;
      return [
        `<path d="M${-BEYOND} ${ROOM.floor}H${BEYOND}v${BEYOND}H${-BEYOND}Z" fill="${flat.soil}"/>`,
        roomShapes(view),
        livingRoom(view),
        hasGarage(view) ? garage(flat) : "",
        applianceShapes(view),
        parts.solar ? panelShapes(view, onRoof3, PANEL_GAP, { frame: palette.panelFrame }) : "",
        parts.battery ? batteryShape2(BATTERY2, view, { stroke: flat.line, line: 1.6 }) : "",
        parts.grid ? poleShape(POLE, model.cut ? palette.alert : flat.wood, { width: 3.4, wires: BEYOND }) : "",
        vehicleShapes(view, SPOTS)
      ].join("");
    },
    drawOver: (view) => inverterShape(INVERTER, view),
    cables: (view) => {
      const depth = cableDepth(view);
      return [
        {
          id: "solar",
          points: [
            [112, 66],
            [112, 124]
          ]
        },
        {
          id: "battery",
          points: [
            [BATTERY2.x + BATTERY2.width, 178],
            [109, 178],
            [109, 152]
          ]
        },
        {
          id: "home",
          points: [
            [124, 136],
            [LAMP3.x, 136],
            [LAMP3.x, LAMP3.y + 3]
          ]
        },
        {
          id: "grid",
          points: [
            [POLE.x, ROOM.floor - 8],
            [POLE.x, depth],
            [119, depth],
            [119, 152]
          ]
        },
        ...vehicleCables(view, SPOTS)
      ];
    },
    cross: (view) => [354, cableDepth(view)],
    labels: (view) => [
      ...batteryLabels(view),
      ...Object.entries(PLACES).flatMap(([id, { size, small, name, ...place }]) => {
        const column2 = columnOf(view, id);
        const halo = id === "home" ? view.palette.flat.room : void 0;
        return column2 ? [{ id, ...place, halo, lines: linesOf(column2, view, { size, small, name }) }] : [];
      }),
      ...applianceLabels(view),
      ...vehicleLabels(view, SPOTS)
    ],
    areas: (view) => [
      {
        id: "home",
        box: { x: WALLS5[0], y: ROOM.top, width: WALLS5[1] - WALLS5[0], height: ROOM.floor - ROOM.top }
      },
      { id: "level", box: BATTERY2 },
      { id: "grid", box: { x: POLE.x - 18, y: POLE.top, width: 36, height: ROOM.floor - POLE.top } },
      ...panelAreas(view, onRoof3, PANEL_GAP),
      ...vehicleAreas(view, SPOTS)
    ]
  };

  // src/cards/house/flat/line.js
  var GROUND = 232;
  var WALLS6 = { left: 122, right: 278, top: 112 };
  var BATTERY3 = { x: 30, y: 150, width: 42, height: GROUND - 152 };
  var POLE2 = { x: 356, top: 128, ground: GROUND };
  var HALF_FULL = 55;
  var PANEL_GAP2 = 0.055;
  var onRoof4 = onSlope([116, 106], [192, 46], 9);
  var SPOTS2 = {
    car: {
      x: 286,
      ground: GROUND - 1,
      label: { at: [312, 246], room: 104 },
      cable: [
        [WALLS6.right, 222],
        [288, 222]
      ]
    },
    motorbike: {
      x: 80,
      ground: GROUND - 1,
      label: { at: [97, 246], room: 90 },
      cable: [
        [WALLS6.left, 222],
        [110, 222]
      ]
    }
  };
  var houseShape = (color, width) => `
  <g fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round">
    <path d="M20 ${GROUND}H380" stroke-opacity=".5"/>
    <path d="M${WALLS6.left} ${WALLS6.top}V${GROUND}M${WALLS6.right} ${WALLS6.top}V${GROUND}"/>
    <path d="M104 118L200 42L296 118"/>
  </g>`;
  var lightInside = ({ windowLight }, isLight2) => `<rect class="lit" x="${WALLS6.left + 2}" y="${WALLS6.top + 2}" width="${WALLS6.right - WALLS6.left - 4}" height="${GROUND - WALLS6.top - 3}" fill="${windowLight}" fill-opacity="${isLight2 ? 0.16 : 0.08}"/>`;
  var batteryLabels2 = (view) => {
    const column2 = columnOf(view, "battery");
    if (!column2) {
      return [];
    }
    const { model, palette } = view;
    const { battery: power } = model.power;
    const level = {
      id: "level",
      at: [BATTERY3.x + BATTERY3.width / 2, model.level < HALF_FULL ? 174 : 210],
      anchor: "middle",
      room: BATTERY3.width - 6,
      lines: [{ text: column2.value, size: 13, weight: 700 }]
    };
    const word = {
      text: column2.state.short || wordOf(column2, view),
      extra: column2.extra,
      size: 10.5,
      weight: 600,
      color: stateColor(column2.state, palette)
    };
    const value = {
      text: isActive(power) ? powerText(power) : column2.name,
      size: 14,
      weight: 700,
      isValue: true
    };
    return [level, { id: "battery", at: [18, 127], room: 88, lines: word.text ? [value, word] : [value] }];
  };
  var PLACES2 = {
    solar: { at: [18, 58], room: 92, size: 19 },
    home: { at: [200, 160], anchor: "middle", room: WALLS6.right - WALLS6.left - 14, size: 25 },
    grid: { at: [386, 84], anchor: "end", room: 88, size: 17 }
  };
  var lineHouse = ({ lineWidth, background = () => "", extras = () => "" }) => ({
    height: ({ model }) => model.vehicles.length ? 252 : 240,
    background,
    draw: (view) => {
      const { model, palette, isLight: isLight2 } = view;
      const { parts } = model;
      const { line: line2 } = palette.flat;
      return [
        model.isLit ? lightInside(palette, isLight2) : "",
        houseShape(line2, lineWidth),
        parts.solar ? panelShapes(view, onRoof4, PANEL_GAP2, { frame: line2 }) : "",
        parts.battery ? batteryShape2(BATTERY3, view, { stroke: line2, line: lineWidth, glow: 0.55 }) : "",
        parts.grid ? poleShape(POLE2, model.cut ? palette.alert : line2, { width: lineWidth + 0.4 }) : "",
        vehicleShapes(view, SPOTS2),
        extras(palette.flat)
      ].join("");
    },
    cables: (view) => [
      {
        id: "solar",
        points: [
          [150, 86],
          [150, 104],
          [200, 104],
          [200, 124]
        ]
      },
      {
        id: "battery",
        points: [
          [BATTERY3.x + BATTERY3.width, 204],
          [152, 204]
        ]
      },
      {
        id: "grid",
        points: [
          [POLE2.x, 204],
          [248, 204]
        ]
      },
      ...vehicleCables(view, SPOTS2)
    ],
    cross: [303, 204],
    labels: (view) => [
      ...batteryLabels2(view),
      ...Object.entries(PLACES2).flatMap(([id, { size, ...place }]) => {
        const column2 = columnOf(view, id);
        return column2 ? [{ id, ...place, lines: linesOf(column2, view, { size }) }] : [];
      }),
      ...vehicleLabels(view, SPOTS2)
    ],
    areas: (view) => [
      { id: "home", box: { x: WALLS6.left, y: WALLS6.top, width: 156, height: GROUND - WALLS6.top } },
      { id: "level", box: BATTERY3 },
      { id: "grid", box: { x: POLE2.x - 18, y: POLE2.top, width: 36, height: GROUND - POLE2.top } },
      ...panelAreas(view, onRoof4, PANEL_GAP2),
      ...vehicleAreas(view, SPOTS2)
    ]
  });
  var CELL = 14;
  var paper = ({ size, scale, palette: { flat } }) => {
    const step = CELL * scale;
    const linesTo = (end, draw) => Array.from({ length: Math.ceil(end / step) }, (_, i) => draw((i * step).toFixed(1)));
    const upright = linesTo(size.width, (x) => `M${x} 0V${size.height}`);
    const level = linesTo(size.height, (y2) => `M0 ${y2}H${size.width}`);
    return [
      `<rect width="${size.width}" height="${size.height}" fill="${flat.paper}"/>`,
      `<path d="${[...upright, ...level].join("")}" stroke="${flat.grid}" stroke-opacity=".07"/>`
    ].join("");
  };
  var measures = ({ measure }) => `<path d="M${WALLS6.left} 238H${WALLS6.right}M${WALLS6.left} 235v6M${WALLS6.right} 235v6M302 44V${GROUND - 34}M298 44h8M298 ${GROUND - 34}h8" stroke="${measure}" stroke-width=".8" fill="none"/>`;
  var LINE_HOUSE = lineHouse({ lineWidth: 2.4 });
  var BLUEPRINT_HOUSE = lineHouse({ lineWidth: 1.6, background: paper, extras: measures });

  // src/cards/house/flat/picture.js
  var SKY = 16;
  var GROUND2 = 150 + SKY;
  var y = (value) => value + SKY;
  var WALLS7 = { x: 122, y: y(66), width: 166, height: 84 };
  var BATTERY4 = { x: 66, y: y(92), width: 30, height: 57 };
  var INVERTER2 = { x: 160, y: y(88), width: 24, height: 29 };
  var POLE3 = { x: 368, top: y(38), ground: GROUND2 };
  var UNDERGROUND = GROUND2 + 13;
  var WINDOWS3 = [224, 256];
  var WINDOW2 = { y: y(88), width: 24, height: 26 };
  var DAY2 = { from: 360, to: 1110 };
  var SUN = { left: 24, right: 364, low: y(26), rise: 24, radius: 11 };
  var BEYOND2 = 2e3;
  var PANEL_GAP3 = 0.015;
  var TEXT_ON_SOIL = GROUND2 + 30;
  var onRoof5 = (along, up) => {
    const [left, right] = [120 + 18 * up, 290 - 18 * up];
    return [left + (right - left) * along, y(64 - 37 * up)];
  };
  var SPOTS3 = {
    car: {
      x: 298,
      ground: GROUND2 + 1,
      label: { at: [325, TEXT_ON_SOIL], room: 116 },
      cable: [
        [288, y(134)],
        [302, y(141)]
      ]
    },
    motorbike: {
      x: 18,
      ground: GROUND2 + 1,
      label: { at: [42, TEXT_ON_SOIL], room: 78 },
      cable: [
        [122, y(146)],
        [104, y(153)],
        [56, y(153)],
        [48, y(145)]
      ]
    }
  };
  var sunOrMoon = ({ model, palette: { flat } }) => {
    if (model.isNight) {
      return `<path class="moon" d="M60 ${y(12)}a13 13 0 1 0 12 18a10 10 0 0 1-12-18Z" fill="${flat.moon}"/>`;
    }
    const part = Math.max(0.03, Math.min(0.97, (model.minute - DAY2.from) / (DAY2.to - DAY2.from)));
    const x = SUN.left + (SUN.right - SUN.left) * part;
    const height = SUN.low - SUN.rise * Math.sin(Math.PI * part);
    const circle3 = (radius, opacity) => `<circle class="sun" cx="${x.toFixed(1)}" cy="${height.toFixed(1)}" r="${radius}" fill="${flat.sun}" fill-opacity="${opacity}"/>`;
    return circle3(SUN.radius * 1.6, 0.22) + circle3(SUN.radius, 1);
  };
  var ground = ({ grass, soil }) => `<path d="M${-BEYOND2} ${GROUND2}H${BEYOND2}v6H${-BEYOND2}Z" fill="${grass}"/><path d="M${-BEYOND2} ${GROUND2 + 6}H${BEYOND2}v${BEYOND2}H${-BEYOND2}Z" fill="${soil}"/>`;
  var tree = ({ leaves, wood }) => `<path d="M36 ${GROUND2 - 20}V${GROUND2}" stroke="${wood}" stroke-width="4"/><circle cx="36" cy="${GROUND2 - 25}" r="15" fill="${leaves}"/>`;
  var houseShape2 = ({ model, palette }) => {
    const { flat, walls, roof, windowFrame } = palette;
    const { x, width, height } = WALLS7;
    const glass = model.isLit ? flat.glassLit : flat.glass;
    const windows = WINDOWS3.map((left) => {
      const [middle, centre] = [left + WINDOW2.width / 2, WINDOW2.y + WINDOW2.height / 2];
      return `<rect x="${left}" y="${WINDOW2.y}" width="${WINDOW2.width}" height="${WINDOW2.height}" rx="2" fill="${glass}" stroke="${windowFrame}" stroke-width="2.4"/><path d="M${middle} ${WINDOW2.y}v${WINDOW2.height}M${left} ${centre}h${WINDOW2.width}" stroke="${windowFrame}" stroke-width="1.6"/>`;
    });
    return [
      `<rect x="${x}" y="${WALLS7.y}" width="${width}" height="${height}" fill="${walls.gable[0]}"/>`,
      `<rect x="${x}" y="${WALLS7.y}" width="${width}" height="8" fill="#000" fill-opacity=".1"/>`,
      `<path d="M106 ${y(70)}L132 ${y(20)}H278L304 ${y(70)}Z" fill="${roof[0]}"/>`,
      `<rect x="196" y="${y(101)}" width="21" height="49" rx="2" fill="${flat.door}"/>`,
      `<circle cx="212" cy="${y(126)}" r="1.6" fill="${flat.glassLit}"/>`,
      ...windows
    ].join("");
  };
  var panelNumbers = (view) => {
    if (!view.solarNumbers || view.model.solarSources.length < 2) {
      return [];
    }
    const groups = panelGroups2(view, onRoof5, PANEL_GAP3);
    const room = 150 / groups.length;
    return groups.filter(({ power }) => power >= 0.02).map(({ id, from, to, power }) => ({
      id,
      at: onRoof5((from + to) / 2, 0.42),
      anchor: "middle",
      room,
      halo: view.palette.panelEdge,
      lines: [
        { text: powerText(power), size: 12, weight: 700, isValue: true, color: view.palette.panelText }
      ]
    }));
  };
  var PICTURE_HOUSE = {
    hasNumbersOnTop: true,
    height: ({ model }) => model.vehicles.length ? TEXT_ON_SOIL + 4 : UNDERGROUND + 6,
    background: ({ size, model, palette: { flat } }, layer) => `<rect width="${size.width}" height="${size.height}" fill="${layer.gradient(model.isNight ? flat.nightSky : flat.sky)}"/>`,
    draw: (view) => {
      const { model, palette } = view;
      const { flat } = palette;
      const { parts } = model;
      const hasMotorbike = model.vehicles.some(({ id }) => id === "motorbike");
      return [
        sunOrMoon(view),
        ground(flat),
        hasMotorbike ? "" : tree(flat),
        houseShape2(view),
        parts.solar ? panelShapes(view, onRoof5, PANEL_GAP3, { frame: palette.panelFrame, rows: [0.24, 0.49, 0.75] }) : "",
        parts.battery ? batteryShape2(BATTERY4, view, { stroke: flat.line }) : "",
        parts.grid ? poleShape(POLE3, flat.wood, { width: 4, wires: BEYOND2 }) : "",
        vehicleShapes(view, SPOTS3)
      ].join("");
    },
    drawOver: (view) => inverterShape(INVERTER2, view),
    cables: (view) => [
      {
        id: "solar",
        points: [
          [172, y(66)],
          [172, y(90)]
        ]
      },
      {
        id: "battery",
        points: [
          [BATTERY4.x + BATTERY4.width, y(104)],
          [162, y(104)]
        ]
      },
      {
        id: "home",
        points: [
          [182, y(95)],
          [WINDOWS3[0] - 2, y(95)]
        ]
      },
      {
        id: "grid",
        points: [
          [POLE3.x, GROUND2 - 12],
          [POLE3.x, UNDERGROUND],
          [172, UNDERGROUND],
          [172, y(115)]
        ]
      },
      ...vehicleCables(view, SPOTS3)
    ],
    cross: [250, UNDERGROUND],
    labels: (view) => [...panelNumbers(view), ...vehicleLabels(view, SPOTS3)],
    areas: (view) => [
      { id: "home", box: WALLS7 },
      { id: "level", box: BATTERY4 },
      { id: "grid", box: { x: POLE3.x - 18, y: POLE3.top, width: 36, height: GROUND2 - POLE3.top } },
      ...panelAreas(view, onRoof5, PANEL_GAP3),
      ...vehicleAreas(view, SPOTS3)
    ]
  };

  // src/cards/house/flat/ring.js
  var HOME = { x: 200, y: 148, radius: 54 };
  var SMALL = 27;
  var NODES = {
    solar: { x: 200, y: 33 },
    battery: { x: 59, y: 148 },
    grid: { x: 341, y: 148 },
    car: { x: 346, y: 36 },
    motorbike: { x: 54, y: 36 }
  };
  var ICONS3 = {
    solar: '<circle cx="13" cy="13" r="5"/><path d="M13 1v3M13 22v3M1 13h3M22 13h3M4.500 4.500l2 2M19.500 19.500l2 2M4.500 21.500l2-2M19.500 6.500l2-2"/>',
    grid: '<path d="M7 25L11 2h4l4 23M5 8h16M7 14h12M9 14l9 10M17 14L8 24"/>',
    car: '<path d="M2 17v-4l3-1 3-6h10l3 6 3 1v4zM6 12h14"/><circle cx="7.500" cy="18.500" r="2"/><circle cx="18.500" cy="18.500" r="2"/>',
    motorbike: '<circle cx="6" cy="18" r="4"/><circle cx="20" cy="18" r="4"/><path d="M6 18l5-6h6l3 6M17 12l-1-4h4M9 12h4"/>'
  };
  var SPOTS4 = {
    car: {
      label: { at: [NODES.car.x, 80], room: 100 },
      cable: [
        [243, 111],
        [322, 52]
      ]
    },
    motorbike: {
      label: { at: [NODES.motorbike.x, 80], room: 100 },
      cable: [
        [157, 111],
        [78, 52]
      ]
    }
  };
  var arc = ({ x, y: y2, radius }, { from = 0, share: share2, color, width }) => {
    const whole = 2 * Math.PI * radius;
    return `<circle cx="${x}" cy="${y2}" r="${radius}" fill="none" stroke="${color}" stroke-width="${width}" stroke-dasharray="${(whole * share2).toFixed(1)} ${whole.toFixed(1)}" stroke-dashoffset="${(-whole * from).toFixed(1)}" transform="rotate(-90 ${x} ${y2})"/>`;
  };
  var sharesOf = ({ model, palette }) => {
    const positive = (value) => Math.max(0, value || 0);
    const home = positive(model.power.home);
    if (!isActive(home)) {
      return [];
    }
    const solar = Math.min(positive(model.power.solar), home);
    const battery = Math.min(positive(model.power.battery), home - solar);
    const rest = home - solar - battery;
    return [
      { share: solar / home, color: palette.solar },
      { share: battery / home, color: palette.battery },
      { share: rest / home, color: model.cut ? palette.battery : gridColor(model, palette) }
    ].filter(({ share: share2 }) => share2 > 0.01);
  };
  var GAP3 = 8e-3;
  var homeShape = (view) => {
    const { flat } = view.palette;
    const { x, y: y2, radius } = HOME;
    const shares = sharesOf(view);
    let from = 0;
    const parts = shares.map(({ share: share2, color }) => {
      const part = arc(HOME, { from, share: shares.length > 1 ? share2 - GAP3 : 1, color, width: 7 });
      from += share2;
      return part.replace("<circle", '<circle class="share"');
    });
    return `<circle cx="${x}" cy="${y2}" r="${radius}" fill="${flat.disc}" stroke="${flat.ring}" stroke-width="7"/>${parts.join("")}<path d="M186 128L200 116L214 128M189 126V139H211V126" fill="none" stroke="${INK2}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`;
  };
  var nodeShape = (id, color, { palette: { flat } }) => {
    const { x, y: y2 } = NODES[id];
    return `<circle cx="${x}" cy="${y2}" r="${SMALL}" fill="${flat.disc}" stroke="${color}" stroke-width="2.6"/><g transform="translate(${x - 13} ${y2 - 13})" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICONS3[id]}</g>`;
  };
  var batteryNode = ({ model, palette }) => {
    const { flat } = palette;
    const circle3 = { ...NODES.battery, radius: SMALL };
    const track = `<circle cx="${circle3.x}" cy="${circle3.y}" r="${SMALL}" fill="${flat.disc}" stroke="${flat.ring}" stroke-width="5"/>`;
    const share2 = (model.level || 0) / 100;
    const charge = arc(circle3, { share: share2, color: levelColor(model.alert, palette), width: 5 });
    return track + charge.replace("<circle", '<circle class="charge"');
  };
  var PLACES3 = {
    home: { at: [200, 163], anchor: "middle", room: 88, size: 20, small: 10, name: false },
    grid: { at: [NODES.grid.x, 194], anchor: "middle", room: 112, size: 16 }
  };
  var batteryLabels3 = (view) => {
    const column2 = columnOf(view, "battery");
    if (!column2) {
      return [];
    }
    const { battery: power } = view.model.power;
    const { x, y: y2 } = NODES.battery;
    const level = { text: column2.value, size: 14, weight: 700 };
    const short = { ...column2, state: { ...column2.state, text: column2.state.short || column2.state.text } };
    const value = isActive(power) ? powerText(power) : "0 W";
    return [
      { id: "level", at: [x, y2 + 5], anchor: "middle", room: 40, lines: [level] },
      {
        id: "battery",
        at: [x, 194],
        anchor: "middle",
        room: 112,
        lines: linesOf(short, view, { size: 16, value })
      }
    ];
  };
  var solarLabels = (view) => {
    const column2 = columnOf(view, "solar");
    if (!column2) {
      return [];
    }
    const { vehicles, solarSources } = view.model;
    const isThere2 = (id) => vehicles.some((vehicle) => vehicle.id === id);
    const sum2 = solarSources.map(({ power }) => powerText(power)).join(" + ");
    const hasSun = isActive(view.model.power.solar);
    const showsSum = hasSun && view.solarSplit && solarSources.length > 1 && !isThere2("motorbike");
    return [
      {
        id: "solar",
        at: [236, 24],
        room: isThere2("car") ? 76 : 150,
        lines: linesOf(column2, view, { size: 17 })
      },
      ...showsSum ? [
        {
          id: "solar",
          at: [164, 37],
          anchor: "end",
          room: 150,
          lines: [{ text: sum2, size: 10, weight: 500 }]
        }
      ] : []
    ];
  };
  var areaOf = (id, { x, y: y2, radius = SMALL }) => ({
    id,
    box: { x: x - radius, y: y2 - radius, width: 2 * radius, height: 2 * radius }
  });
  var RING_HOUSE = {
    height: () => 226,
    background: () => "",
    draw: (view) => {
      const { model, palette } = view;
      const { parts, power, cut, vehicles } = model;
      const { off } = palette.flat;
      return [
        homeShape(view),
        parts.solar ? nodeShape("solar", isActive(power.solar) ? palette.solar : off, view) : "",
        parts.battery ? batteryNode(view) : "",
        parts.grid ? nodeShape("grid", cut || !isActive(power.grid) ? off : gridColor(model, palette), view) : "",
        ...vehicles.map(({ id, isAway }) => nodeShape(id, isAway ? off : palette.vehicle, view))
      ].join("");
    },
    cables: (view) => [
      {
        id: "solar",
        points: [
          [200, 62],
          [200, 90]
        ]
      },
      {
        id: "battery",
        points: [
          [90, 148],
          [142, 148]
        ]
      },
      {
        id: "grid",
        points: [
          [312, 148],
          [258, 148]
        ]
      },
      ...vehicleCables(view, SPOTS4)
    ],
    cross: [285, 148],
    labels: (view) => [
      ...batteryLabels3(view),
      ...solarLabels(view),
      ...Object.entries(PLACES3).flatMap(([id, { size, small, name, ...place }]) => {
        const column2 = columnOf(view, id);
        return column2 ? [{ id, ...place, lines: linesOf(column2, view, { size, small, name }) }] : [];
      }),
      ...vehicleLabels(view, SPOTS4)
    ],
    areas: ({ model: { vehicles } }) => [
      areaOf("home", HOME),
      areaOf("solar", NODES.solar),
      areaOf("level", NODES.battery),
      areaOf("grid", NODES.grid),
      ...vehicles.map(({ id }) => areaOf(id, NODES[id]))
    ]
  };

  // src/cards/house/flat/scene.js
  var HOUSES2 = {
    line: LINE_HOUSE,
    picture: PICTURE_HOUSE,
    inside: INSIDE_HOUSE,
    blueprint: BLUEPRINT_HOUSE,
    ring: RING_HOUSE
  };
  var isFlat = (view) => view in HOUSES2;
  var WIDTH2 = 400;
  var SIDE = 6;
  var UNDER_DAY_BAR = 38;
  var UNDER_NUMBERS = { usual: 88, narrow: 101 };
  var TILES = 20;
  var UNDER_HOUSE = 10;
  var MAIN_NUMBERS = ["battery", "level", "solar", "home", "grid"];
  var TEXT = { units: 10.5, wanted: 10, most: 14, grow: 1.25, readable: 8.6 };
  var FINGER = 26;
  var flatPalette = ({ isLight: isLight2, config }) => {
    const isBlueprint = config.view === "blueprint";
    const index = isLight2 && !isBlueprint ? 0 : 1;
    const flat = Object.fromEntries(Object.entries(FLAT_COLORS).map(([name, pair2]) => [name, pair2[index]]));
    const { roof, walls, car_color: carColor } = config;
    const palette = makePalette({ isLight: index === 0, roof, walls, carColor });
    if (!isBlueprint) {
      return { ...palette, flat };
    }
    const { dayBar, sellingText, peakText, gridText, lowText, vehicle } = BLUEPRINT;
    const texts = { dayBar, sellingText, peakText, gridText, lowText, vehicle };
    return { ...palette, ...texts, flat: { ...flat, ...BLUEPRINT } };
  };
  var textUnitFor = (unit, scale) => {
    const [wanted, most] = [TEXT.wanted, TEXT.most].map((pixels) => pixels * scale / TEXT.units);
    return Math.min(Math.max(unit, Math.min(unit * TEXT.grow, wanted)), most);
  };
  var placeHouse = (view, hasColumns) => {
    const { size, scale, spaceBelow: spaceBelow2, isNarrow, flatHouse } = view;
    const hasTilesOnPicture = spaceBelow2 > TILES;
    const under = hasColumns ? UNDER_NUMBERS[isNarrow ? "narrow" : "usual"] : UNDER_DAY_BAR;
    const top = under * scale;
    const bottom = size.height - (spaceBelow2 - (hasTilesOnPicture ? 0 : UNDER_HOUSE)) * scale;
    const height = flatHouse.height(view);
    const unit = Math.max(0.05, Math.min((size.width - 2 * SIDE) / WIDTH2, (bottom - top) / height));
    return {
      hasColumns,
      unit,
      textUnit: textUnitFor(unit, scale),
      left: (size.width - WIDTH2 * unit) / 2,
      top: top + Math.max(0, bottom - top - height * unit) / 2
    };
  };
  var makeFlatView = (model, { size, isLight: isLight2, card, spaceBelow: spaceBelow2, config }) => {
    const scale = scaleFor(size);
    const view = {
      flatHouse: HOUSES2[config.view],
      isBlueprint: config.view === "blueprint",
      model,
      size,
      isLight: isLight2,
      card,
      scale,
      spaceBelow: spaceBelow2,
      isNarrow: isNarrowAt(size.width, scale),
      hasPartLabels: true,
      // the numbers at the top have a mark in their colour, and no line to the house
      solarSplit: config.solar_split,
      solarNumbers: config.solar_numbers,
      showArrows: config.arrows,
      lineStyle: config.line_style,
      byPower: config.flow_speed,
      palette: flatPalette({ isLight: isLight2, config })
    };
    const inside = placeHouse(view, false);
    const isReadable = TEXT.units * inside.textUnit >= TEXT.readable * Math.min(1, scale);
    const isInside = !view.flatHouse.hasNumbersOnTop && isReadable;
    const place = isInside ? inside : placeHouse(view, true);
    const camera = ([x, y2]) => [place.left + x * place.unit, place.top + y2 * place.unit];
    return { ...view, ...place, camera };
  };
  var inUnits = ({ left, top, unit }, svg) => `<g transform="translate(${left.toFixed(1)} ${top.toFixed(1)}) scale(${unit.toFixed(4)})">${svg}</g>`;
  var drawFlatHouse = (view, id) => {
    const { flatHouse, camera } = view;
    const layer = new Layer(camera, id);
    layer.add(flatHouse.background(view, layer));
    layer.add(inUnits(view, flatHouse.draw(view)));
    return layer.toString();
  };
  var isThere = ({ parts, vehicles }, id) => {
    const kind = { level: "battery", battery: "battery", solar: "solar", grid: "grid" }[id];
    return kind ? parts[kind] : id === "home" || id.startsWith("solar-") || vehicles.some((item) => item.id === id);
  };
  var directed = ({ id, points }, power) => ["battery", "grid"].includes(id) && power < 0 ? [...points].reverse() : points;
  var drawArrowAt = (layer, points, cable2, view) => {
    const [from, to] = points.slice(-2);
    drawArrow(layer, { from, to, color: cable2.color, isLarge: cable2.isPeak }, view);
  };
  var drawFlatFlow = (view, id) => {
    const { flatHouse, camera, model, palette } = view;
    const { power, cut, isPeak } = model;
    const layer = new Layer(camera, id);
    const colors = { ...palette, grid: gridColor(model, palette) };
    const arrows = [];
    for (const cable2 of flatHouse.cables(view).filter((item) => isThere(model, item.id))) {
      const flow = cable2.power ?? power[cable2.id];
      const points = directed(cable2, flow);
      if (cable2.id === "grid" && cut) {
        drawCutCable(layer, points, view);
        continue;
      }
      const isBuying = cable2.id === "grid" && flow > 0;
      const line2 = {
        color: colors[cable2.id],
        ...cable2,
        points,
        power: flow,
        isMoving: isActive(flow),
        isPeak: isPeak && isBuying
      };
      drawCable(layer, line2, view);
      if (view.showArrows && line2.isMoving) {
        arrows.push(() => drawArrowAt(layer, points, line2, view));
      }
    }
    if (flatHouse.drawOver) {
      layer.add(inUnits(view, flatHouse.drawOver(view)));
    }
    arrows.forEach((draw) => draw());
    if (model.parts.grid && cut) {
      const { cross } = flatHouse;
      drawCross(layer, typeof cross === "function" ? cross(view) : cross, view);
    }
    return layer.toString();
  };
  var placedLabels = (view) => view.flatHouse.labels(view).filter(({ id }) => !view.hasColumns || !MAIN_NUMBERS.includes(id)).map((label) => placeLabel(label, view)).filter(Boolean);
  var drawFlatLabels = (view) => {
    const svg = drawTop(view) + placedLabels(view).map((label) => label.svg).join("");
    if (!view.isBlueprint) {
      return svg;
    }
    const { text: text2, dimText } = BLUEPRINT;
    return `<g style="--primary-text-color:${text2};--secondary-text-color:${dimText}">${svg}</g>`;
  };
  var drawFlatLayers = (view, id) => ({
    house: drawFlatHouse(view, `${id}h`),
    flow: drawFlatFlow(view, `${id}f`),
    labels: drawFlatLabels(view)
  });
  var cornersOf2 = ({ box, corners }) => corners || [
    [box.x, box.y],
    [box.x + box.width, box.y + box.height]
  ];
  var flatAreas = (view) => {
    const { flatHouse, model, camera } = view;
    const parts = flatHouse.areas(view).filter(({ id }) => isThere(model, id)).map((area) => {
      const points = cornersOf2(area).map(camera);
      const box = boxOf(points);
      const shape = area.corners && points.map(([x, y2]) => [x - box.left, y2 - box.top]);
      return { id: area.id, ...shape ? { ...box, shape } : atLeast(FINGER, box) };
    });
    const labels2 = placedLabels(view).filter(({ id }) => id).map(({ id, box }) => ({ id, ...box }));
    return [...parts, ...labels2, ...view.hasColumns ? numberAreas(view) : []];
  };

  // src/cards/house/drawing/parking.js
  var FRONT_Y = { usual: -2.05, behindPath: -3.3 };
  var CHARGER_Z = 0.42;
  var frontLead = (chargerX, y2, end) => {
    const [endX, endY, endZ] = end;
    return [
      [chargerX, -0.1, CHARGER_Z - 0.15],
      [chargerX, -0.4, 0.02],
      [chargerX + 0.05, y2 + 1.75, 0.02],
      [endX, endY + 0.35, endZ + 0.05],
      end
    ];
  };
  var front = ({ inverterX, parking }, hasBoth, hasPath) => {
    const chargerX = inverterX + 0.93;
    const bend = inverterX + 0.5;
    const x = inverterX + 0.75;
    const y2 = hasPath ? FRONT_Y.behindPath : FRONT_Y.usual;
    const { bikeBesideCar } = parking;
    const bike = hasBoth ? { x: x + bikeBesideCar.x, y: y2 + bikeBesideCar.y } : { x, y: y2 + 0.25 };
    const bikeLabelX = bike.x + (hasBoth ? 0.55 : MOTORBIKE.length / 2 + 0.45);
    return {
      corners: parking.frontCorners(y2, hasBoth),
      charger: { x: chargerX, z: CHARGER_Z },
      feed: [
        [inverterX + 0.15, CABLE_Y, 0.74],
        [bend, CABLE_Y, 0.74],
        [bend, CABLE_Y, CHARGER_Z],
        [chargerX - 0.12, CABLE_Y, CHARGER_Z]
      ],
      arrow: { from: [bend, CABLE_Y, CHARGER_Z], to: [bend + 0.17, CABLE_Y, CHARGER_Z] },
      spots: {
        car: {
          x,
          y: y2,
          label: [x + CAR.length / 2 + 0.45, y2 - 0.72, 0],
          lead: frontLead(chargerX, y2, [x + 0.28, y2 + 0.75, 0.64])
        },
        motorbike: {
          ...bike,
          label: [bikeLabelX, y2 - 0.72, 0],
          lead: frontLead(chargerX, y2, [bike.x + 0.62, bike.y + 0.05, 0.56])
        }
      }
    };
  };
  var GABLE_CHARGER = { y: 0.4, z: 0.72 };
  var gableLead = (...points) => [[-0.1, GABLE_CHARGER.y, GABLE_CHARGER.z - 0.17], ...points];
  var driveway = ({ inverterX, parking }, hasBoth) => {
    const x = -3.35;
    const label = [-2.2, 0.3, 0];
    const lying = [-0.6, 0.75, 0.03];
    const { y: y2, z } = GABLE_CHARGER;
    const bikeBesideCar = {
      x: -1.75,
      y: -0.25,
      label: [-0.65, -0.67, 0],
      lead: gableLead([-0.35, 0.15, 0.03], [-1.13, -0.2, 0.5])
    };
    const bikeAlone = {
      x,
      y: 1.7,
      label,
      lead: gableLead(lying, [x + 0.98, 1.75, 0.5])
    };
    return {
      isOnDriveway: true,
      corners: parking.drivewayCorners(hasBoth),
      charger: GABLE_CHARGER,
      // down to the ground, along the wall and round the corner
      feed: [
        [inverterX - 0.09, CABLE_Y, 0.68],
        [inverterX - 0.09, CABLE_Y, 0.03],
        [CABLE_Y, CABLE_Y, 0.03],
        [CABLE_Y, y2, 0.03],
        [CABLE_Y, y2, z - 0.22]
      ],
      arrow: { from: [1.2, CABLE_Y, 0.03], to: [0.6, CABLE_Y, 0.03] },
      spots: {
        car: { x, y: 1.15, label, lead: gableLead(lying, [-0.9, 1.13, 0.66]), isLeadInFront: true },
        motorbike: hasBoth ? bikeBesideCar : bikeAlone
      }
    };
  };
  var PLACES4 = { driveway, front };
  var parkingFor = ({ house, vehicles, chosen, hasPath, area, corners }) => {
    if (!vehicles.length) {
      return null;
    }
    const make = (name) => PLACES4[name](house, vehicles.length > 1, hasPath);
    if (chosen !== "auto") {
      return make(chosen);
    }
    const sizeWith = (parking) => houseSize(area, house, [...corners, ...parking.corners]);
    const [onDriveway, inFront] = [make("driveway"), make("front")];
    return sizeWith(onDriveway) >= sizeWith(inFront) ? onDriveway : inFront;
  };

  // src/cards/house/drawing/scene.js
  var ROOM2 = {
    top: { over: 84, narrow: 98, under: 0 },
    beside: { over: 62, narrow: 62, under: 15 },
    both: { over: 117, narrow: 117, under: 15 }
  };
  var UNDER_DAY_BAR2 = 36;
  var UNDER_NUMBERS2 = { usual: 86, narrow: 99 };
  var POLE_MARGIN = 14;
  var inOrder = (columns, ids) => [...columns].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  var makeView = (readings, options) => {
    const { size, isLight: isLight2, card, spaceBelow: spaceBelow2, config } = options;
    if (isFlat(config.view)) {
      return makeFlatView(readings, options);
    }
    const scale = scaleFor(size);
    const isNarrow = isNarrowAt(size.width, scale);
    const hasColumns = config.labels !== "beside";
    const house = HOUSES[config.view];
    const model = { ...readings, columns: inOrder(readings.columns, house.columns) };
    const gridLine = withEnd(house.gridLines[config.grid_line], config.grid_pole);
    const room = ROOM2[config.labels];
    const area = {
      left: 0,
      right: size.width * 0.99,
      top: room[isNarrow ? "narrow" : "over"] * scale,
      bottom: size.height - (spaceBelow2 + room.under) * scale
    };
    const gridCorners = model.parts.grid ? gridLine.corners : [];
    const parking = parkingFor({
      house,
      vehicles: model.vehicles,
      chosen: config.vehicle_place,
      hasPath: model.parts.grid && Boolean(gridLine.paving),
      area: { ...area, bottom: size.height },
      // does not change when a tile comes or goes
      corners: gridCorners
    });
    const camera = makeCamera(area, house, [...gridCorners, ...parking?.corners || []]);
    return {
      house,
      model,
      size,
      isLight: isLight2,
      card,
      scale,
      isNarrow,
      hasColumns,
      hasPartLabels: config.labels !== "top",
      labelSpace: {
        top: (hasColumns ? UNDER_NUMBERS2[isNarrow ? "narrow" : "usual"] : UNDER_DAY_BAR2) * scale,
        bottom: size.height - (spaceBelow2 - 12) * scale
      },
      solarSplit: config.solar_split,
      solarNumbers: config.solar_numbers,
      showArrows: config.arrows,
      lineStyle: config.line_style,
      byPower: config.flow_speed,
      battery: batteryShape(house, config.battery_size),
      batteryLook: config.battery_look,
      inverter: INVERTERS2[config.inverter],
      inverterLook: config.inverter,
      gridLine: runOut(gridLine, camera, size.width),
      parking,
      camera,
      palette: makePalette({ isLight: isLight2, roof: config.roof, walls: config.walls, carColor: config.car_color })
    };
  };
  var drawLayers = (view, id) => {
    if (view.flatHouse) {
      return drawFlatLayers(view, id);
    }
    return {
      house: drawHouse(view, `${id}h`),
      flow: drawFlow(view, `${id}f`),
      labels: drawLabels(view) + drawVehicleLabels(view)
    };
  };
  var boxAround = (points, camera) => boxOf(points.map(camera));
  var solarAreas = (view) => {
    if (!isSplit(view)) {
      return [{ id: "solar", ...boxAround(view.house.roofArea, view.camera) }];
    }
    return panelGroups(view).map((group2) => {
      const outline = groupOutline(group2, view, TAP_MARGIN);
      const box = boxOf(outline);
      return { id: group2.id, ...box, shape: outline.map(([x, y2]) => [x - box.left, y2 - box.top]) };
    });
  };
  var pictureAreas = (view) => {
    const { camera, house, gridLine } = view;
    const { from, to, top } = view.battery;
    const { parts } = view.model;
    const [first, last] = [house.windows[0], house.windows.at(-1)];
    const windows = [first.from - 0.15, last.to + 0.1].flatMap((side) => [0.3, 1.4].map((z) => [side, 0, z]));
    const battery = [from, to].flatMap((side) => [0, top + 0.02].map((z) => [side, -0.15, z]));
    return [
      ...parts.solar ? solarAreas(view) : [],
      { id: "home", ...boxAround(windows, camera) },
      parts.battery && { id: "level", ...boxAround(battery, camera) },
      parts.grid && { id: "grid", ...atLeast(2 * POLE_MARGIN, boxAround(gridLine.tap, camera)) }
    ].filter(Boolean);
  };
  var vehicleAreas2 = (view) => [
    ...view.model.vehicles.map((vehicle) => ({
      id: vehicle.id,
      ...boxAround(vehicleOutline(vehicle, view), view.camera)
    })),
    ...vehicleLabelBoxes(view)
  ];
  var houseAreas = (view) => [
    ...pictureAreas(view),
    ...vehicleAreas2(view),
    ...view.hasPartLabels ? partLabels(view).map(({ id, box }) => ({ id, ...box })) : [],
    ...view.hasColumns ? numberAreas(view) : []
  ];
  var tapAreas = (view) => view.flatHouse ? flatAreas(view) : houseAreas(view);

  // src/cards/house/house.css
  var house_default = '/* The picture takes the room that is left. In a box of its own height the tiles and totals give way first. */\nha-card {\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n  height: 100%;\n  position: relative;\n  overflow: hidden;\n  background: var(--c-card);\n  color: var(--c-ink);\n  border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--c-line));\n  border-radius: var(--ha-card-border-radius, 12px);\n  box-shadow: var(--ha-card-box-shadow, none);\n  font-family: var(\n    --ha-font-family-body,\n    var(--paper-font-body1_-_font-family, Roboto, system-ui, sans-serif)\n  );\n  font-size: 13px;\n  line-height: 1.3;\n  font-variant-numeric: tabular-nums;\n  container: card / inline-size;\n}\n\n.scene {\n  position: relative;\n  flex: 1 1 auto;\n  aspect-ratio: 1.36;\n  width: 100%;\n  min-height: 236px;\n  max-height: 470px;\n}\n.bare .scene {\n  min-height: 0;\n}\n.layer {\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  height: 100%;\n  pointer-events: none;\n  font-family: inherit;\n}\n.layer text {\n  font-variant-numeric: tabular-nums;\n}\n.areas button {\n  position: absolute;\n  border-radius: 8px;\n}\n.areas button:focus-visible {\n  outline-offset: -2px;\n}\n\n/* The light on the cables moves 20 pixels a second: 28 in 1.4 seconds, or 24 in 1.2 (see speed.js) */\n.flow {\n  stroke-linecap: round;\n  stroke-dasharray: 7 21;\n  animation: flow 1.4s linear infinite;\n}\n.flow.large {\n  stroke-dasharray: 9 23;\n  animation-name: flow-large;\n}\n.flow.dots {\n  stroke-dasharray: 3 9;\n  animation: flow-dots 1.2s linear infinite;\n}\n/* These carry their own lengths and time (see strokes.js and lightning.js) */\n.flow.travel {\n  stroke-dashoffset: var(--from);\n  animation: travel var(--time) linear infinite;\n}\n.flow.bolt {\n  stroke-dashoffset: calc(var(--from) - 70px); /* where it stands still for those who want no movement */\n  animation: bolt var(--time) cubic-bezier(0.3, 0.1, 0.6, 1) var(--delay) infinite both;\n}\n.breath {\n  animation: breath 3.2s ease-in-out infinite;\n}\n.pulse {\n  animation: pulse 1s ease-in-out infinite;\n}\n@keyframes flow-dots {\n  to {\n    stroke-dashoffset: -24;\n  }\n}\n@keyframes travel {\n  from {\n    stroke-dashoffset: var(--from);\n  }\n  to {\n    stroke-dashoffset: var(--to);\n  }\n}\n/* shoots along the line, flickers a little, and fades where it has arrived */\n@keyframes bolt {\n  0% {\n    stroke-dashoffset: var(--from);\n    opacity: 0;\n  }\n  5% {\n    opacity: 1;\n  }\n  22% {\n    opacity: 0.72;\n  }\n  27% {\n    opacity: 1;\n  }\n  58% {\n    stroke-dashoffset: var(--to);\n    opacity: 1;\n  }\n  66% {\n    opacity: 0.6;\n  }\n  70% {\n    opacity: 0.85;\n  }\n  92%,\n  100% {\n    stroke-dashoffset: var(--to);\n    opacity: 0;\n  }\n}\n@keyframes breath {\n  50% {\n    stroke-opacity: 0.12;\n  }\n}\n@keyframes pulse {\n  50% {\n    opacity: 0.35;\n  }\n}\n@keyframes flow {\n  to {\n    stroke-dashoffset: -28;\n  }\n}\n@keyframes flow-large {\n  to {\n    stroke-dashoffset: -32;\n  }\n}\n@media (prefers-reduced-motion: reduce) {\n  .flow.flow,\n  .breath,\n  .pulse {\n    animation: none;\n  }\n}\n\n/* Tiles: under the picture with a drawing, or small and on the picture in a low card */\n.appliances {\n  flex: none;\n  display: flex;\n  gap: 8px;\n  padding: 8px 13px 0;\n}\nha-card:not(.compact) .appliances:has(+ .totals:empty) {\n  padding-bottom: 12px;\n}\n.appliances:empty,\n.totals:empty {\n  display: none;\n}\n.tile {\n  flex: 1 1 0;\n  min-width: 0;\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  padding: 7px 11px;\n  border-radius: 10px;\n  background: color-mix(in srgb, var(--c-ink) 8%, var(--c-card));\n  text-align: start;\n  white-space: nowrap;\n}\n.tile .icon {\n  flex: none;\n  width: 24px;\n  height: 24px;\n  color: var(--c-dim);\n  stroke-width: 1.8;\n}\n.tile.on .icon {\n  color: #3aa9ea;\n}\n.tile span {\n  min-width: 0;\n}\n.tile b,\n.tile small {\n  display: block;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  font-size: 13px;\n}\n.tile b {\n  font-weight: 600;\n}\n.tile small {\n  color: var(--c-dim);\n}\n.tile.more {\n  flex: none;\n  font-weight: 600;\n}\n.tile > i {\n  display: none;\n  flex: none;\n  width: 7px;\n  height: 7px;\n  border-radius: 50%;\n  background: #3aa9ea;\n}\n.tile.alert {\n  flex: none;\n  position: relative;\n  gap: 6px;\n  height: 22px;\n  padding: 0 8px;\n  border-radius: 7px;\n  font-size: 11.5px;\n  font-weight: 500;\n}\n.tile.alert::after {\n  content: "";\n  position: absolute;\n  inset: -10px 0 -4px;\n}\n.tile.alert > i {\n  display: block;\n  background: #f2a93b;\n}\n.tile.critical > i {\n  background: #ff4141;\n}\n.notice {\n  position: absolute;\n  left: 9px;\n  bottom: 4px;\n}\n.appliances .alert,\n.compact .notice {\n  display: none;\n}\n\n.compact .appliances {\n  position: absolute;\n  left: 9px;\n  right: 9px;\n  bottom: 38px;\n  gap: 5px;\n  padding: 0;\n}\n/* two lines of totals under the tiles instead of one */\n.compact .appliances:has(+ .totals.tight) {\n  bottom: 53px;\n}\n.compact .appliances:has(+ .totals:empty),\n.bare.compact .appliances:has(+ .totals) {\n  bottom: 5px;\n}\n.compact .tile,\n.compact .appliances .alert {\n  flex: 0 1 auto;\n  display: flex;\n  gap: 6px;\n  height: 22px;\n  padding: 0 8px;\n  border-radius: 7px;\n}\n/* the names of the appliances get shorter, the warning does not */\n.compact .appliances .alert {\n  flex: none;\n}\n.compact .tile .icon {\n  display: none;\n}\n.compact .tile > i {\n  display: block;\n}\n.compact .tile:not(.on, .alert, .more) {\n  display: none;\n}\n.compact .tile span {\n  display: flex;\n  gap: 4px;\n}\n.compact .tile b,\n.compact .tile small {\n  font-size: 11.5px;\n  font-weight: 500;\n}\n.compact .tile small {\n  flex: none;\n  color: inherit;\n}\n\n.totals {\n  flex: none;\n  display: flex;\n  justify-content: space-between;\n  gap: 10px;\n  padding: 8px 14px 10px;\n}\n.bare .totals {\n  display: none;\n}\n.totals button {\n  min-width: 0;\n  display: flex;\n  align-items: baseline;\n  gap: 5px;\n  white-space: nowrap;\n}\n.totals span {\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  color: var(--c-dim);\n}\n.totals b {\n  flex: none;\n  font-size: 14px;\n  font-weight: 600;\n}\n.totals button:last-child:not(:first-child) b {\n  color: var(--amber);\n}\n.totals.tight button {\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 0;\n}\n.totals.tight span {\n  max-width: 100%;\n}\n\n.none {\n  display: grid;\n  gap: 6px;\n  padding: 18px;\n}\n.none b {\n  font-size: 16px;\n  font-weight: 600;\n}\n.none span {\n  color: var(--c-dim);\n}\n\n@container card (min-width: 460px) {\n  .appliances {\n    padding: 8px 17px 0;\n  }\n  .totals {\n    padding: 9px 17px 12px;\n    font-size: 13.5px;\n  }\n}\n@container card (max-width: 300px) {\n  .appliances {\n    gap: 6px;\n    padding: 8px 9px 0;\n  }\n  .tile {\n    gap: 6px;\n    padding: 7px;\n  }\n  .totals {\n    gap: 6px;\n    padding: 7px 10px 9px;\n    font-size: 11.5px;\n  }\n  .totals b {\n    font-size: 12px;\n  }\n}\n\n/* The window with everything that is running */\n.row {\n  display: flex;\n  justify-content: space-between;\n  gap: 12px;\n  width: 100%;\n  min-height: 44px;\n  align-items: center;\n  border-top: 1px solid var(--c-line);\n  font-size: 15px;\n  text-align: start;\n}\n.row b {\n  flex: none;\n  font-weight: 600;\n}\n';

  // src/cards/house/vehicles.js
  var NAMES = { car: "Electric car", motorbike: "Motorbike" };
  var PEOPLE_AND_TRACKERS = /^(device_tracker|person)\./;
  var NOT_HERE = /^(off|no|false|0|away|not[\s_-]?home|unplugged|disconnected|not[\s_-]?connected)$/i;
  var isAwayBy = (hass, id) => {
    const state = readState(hass, id)?.state;
    if (state === void 0) {
      return false;
    }
    return PEOPLE_AND_TRACKERS.test(id) ? state !== "home" : NOT_HERE.test(state);
  };
  var shortPower = (power) => power < 0.9995 ? `${Math.round(power * 1e3)} W` : `${power.toFixed(1)} kW`;
  var shortTextOf = ({ level, power, isCharging, isAway }) => {
    if (isAway) {
      return "Away";
    }
    if (level !== null) {
      return `${level}%`;
    }
    return isCharging ? shortPower(power) : "Idle";
  };
  var textOf2 = ({ level, power, isCharging, isAway }) => {
    const percent3 = level === null ? "" : `${level}%`;
    if (isCharging) {
      return [percent3, shortPower(power)].filter(Boolean).join(" · ");
    }
    if (isAway) {
      return ["Away", percent3].filter(Boolean).join(" · ");
    }
    return level === 100 ? "Full" : percent3 || "Not charging";
  };
  var readVehicle = (config, hass, id) => {
    const power = Math.max(0, readPower(hass, config[`${id}_power`]) ?? 0);
    const level = readNumber(hass, config[`${id}_level`]);
    const isCharging = power >= IDLE;
    const vehicle = {
      id,
      name: NAMES[id],
      power,
      level: level === null ? null : Math.round(Math.max(0, Math.min(100, level))),
      isCharging,
      isAway: !isCharging && isAwayBy(hass, config[`${id}_home`])
    };
    return { ...vehicle, text: textOf2(vehicle), short: shortTextOf(vehicle) };
  };
  var readVehicles = (config, hass) => vehiclesOf(config).map((id) => readVehicle(config, hass, id));

  // src/cards/house/readings.js
  var NIGHT = { from: 1080, to: 390 };
  var sum = (values) => {
    const known = values.filter((value) => value !== null);
    return known.length ? known.reduce((total, value) => total + value, 0) : null;
  };
  var invertIf = (value, isInverted) => value !== null && isInverted ? -value : value;
  var isNight = (hass, now) => {
    const sun = readState(hass, "sun.sun");
    if (sun) {
      return sun.state === "below_horizon";
    }
    const place = placeOf(hass);
    const [sunrise, sunset] = [MORNING, EVENING].map(
      (side) => place && sunMinutes(midnight(now), place, HORIZON, side)
    );
    const minute = minutesOf(now);
    const isKnown = sunrise !== null && sunset !== null;
    return isKnown ? !isBetween(minute, sunrise, sunset) : isBetween(minute, NIGHT.from, NIGHT.to);
  };
  var readCut = (config, hass) => {
    const state = config.grid ? readState(hass, config.grid_connected) : null;
    return state && isDisconnected(state.state) ? { since: new Date(state.last_changed) } : null;
  };
  var readAppliances = (config, hass) => config.appliances.map((appliance) => {
    const power = readPower(hass, appliance.entity);
    return { entity: appliance.entity, name: nameOf(hass, appliance), power, isOn: power > IDLE };
  });
  var readTotals = (config, hass) => config.totals.map((total) => ({
    entity: total.entity,
    name: nameOf(hass, total),
    value: readNumber(hass, total.entity),
    unit: hass.states[total.entity]?.attributes?.unit_of_measurement || ""
  }));
  var readHome = (config, hass, { solar, battery, grid }) => {
    if (config.home_power) {
      return readPower(hass, config.home_power);
    }
    const supplied = sum([solar, battery, grid]);
    return supplied === null ? null : Math.max(0, supplied);
  };
  var readSolarSources = (config, hass) => config.solar_power.map((entity, index) => ({
    id: solarSourceId(index),
    name: nameOf(hass, { entity }),
    power: readPower(hass, entity)
  }));
  var chargingPower = (vehicles) => ({
    ...Object.fromEntries(vehicles.map(({ id, power }) => [id, power])),
    charger: vehicles.reduce((total, { power }) => total + power, 0)
  });
  var readHouse = (config, hass, now) => {
    const parts = partsOf(config);
    const cut = readCut(config, hass);
    const vehicles = readVehicles(config, hass);
    const solarSources = readSolarSources(config, hass);
    const power = {
      solar: parts.solar ? sum(solarSources.map((source) => source.power)) : null,
      battery: parts.battery ? invertIf(readPower(hass, config.battery_power), config.battery_invert) : null,
      grid: parts.grid && !cut ? invertIf(readPower(hass, config.grid_power), config.grid_invert) : null,
      ...chargingPower(vehicles)
    };
    power.home = readHome(config, hass, power);
    if (config.home_without_charging && power.home !== null) {
      power.home = Math.max(0, power.home - power.charger);
    }
    const level = parts.battery ? readNumber(hass, config.battery_level) : null;
    return {
      parts,
      power,
      cut,
      level: level === null ? null : Math.round(Math.max(0, Math.min(100, level))),
      batteryVoltage: parts.battery ? readNumber(hass, config.battery_voltage) : null,
      gridVoltage: parts.grid && !cut ? readNumber(hass, config.grid_voltage) : null,
      peak: readPeak(config, hass, now),
      isNight: isNight(hass, now),
      solarSources,
      vehicles,
      appliances: readAppliances(config, hass),
      totals: config.show_totals ? readTotals(config, hass) : []
    };
  };

  // src/cards/house/model.js
  var ALMOST_ALL = 0.97;
  var SHOWN_APPLIANCES = 2;
  var durationText = (minutes) => {
    const hours = Math.floor(minutes / 60);
    return hours ? `${hours} h ${minutes % 60} min` : `${minutes} min`;
  };
  var mainSource = ({ power, cut }) => {
    const positive = (value) => Math.max(0, value || 0);
    const home = positive(power.home);
    if (!isActive(home)) {
      return null;
    }
    const solar = Math.min(positive(power.solar), home);
    const battery = Math.min(positive(power.battery), home - solar);
    const rest = home - solar - battery;
    const shares = [
      { source: "solar", share: solar },
      { source: "battery", share: battery },
      { source: cut ? "battery" : "grid", share: rest }
    ].filter(({ share: share2 }) => isActive(share2));
    const [largest] = shares.sort((a, b) => b.share - a.share);
    return { source: largest.source, isAll: shares.length === 1 || largest.share / home > ALMOST_ALL };
  };
  var batteryState = (power) => {
    if (power === null) {
      return { text: "" };
    }
    if (!isActive(power)) {
      return { text: "idle" };
    }
    return power > 0 ? { text: `in use ${powerText(power)}`, short: "in use", tone: "battery", icon: "down" } : { text: `charging ${powerText(power)}`, short: "charging", tone: "battery", icon: "up" };
  };
  var solarState = (power) => {
    if (power === null) {
      return { text: "" };
    }
    return isActive(power) ? { text: "making", tone: "solar", icon: "sun" } : { text: "no sun" };
  };
  var homeState = (readings, isPeak) => {
    const main = mainSource(readings);
    const hasSources = Object.values(readings.parts).some(Boolean);
    if (!main || !hasSources) {
      return { text: "" };
    }
    const isPeakGrid = main.source === "grid" && isPeak;
    return {
      text: `${main.isAll ? "all from" : "mostly"} ${main.source}`,
      short: main.source,
      tone: isPeakGrid ? "peak" : main.source
    };
  };
  var gridState = ({ power: { grid }, cut }, isPeak) => {
    if (cut) {
      return { text: "no power", short: "cut", tone: "peak", icon: "cross" };
    }
    if (grid === null) {
      return { text: "" };
    }
    if (!isActive(grid)) {
      return { text: isPeak ? "not used" : "idle" };
    }
    if (grid < 0) {
      return { text: "selling", tone: "selling", icon: "out" };
    }
    return isPeak ? { text: "at peak", tone: "peak", icon: "in" } : { text: "buying", tone: "grid", icon: "in" };
  };
  var voltageText = (volts, digits) => volts === null ? "" : `${volts.toFixed(digits)} V`;
  var batteryAlert = (level, config) => {
    if (level === null) {
      return "";
    }
    if (level <= config.shutdown) {
      return "critical";
    }
    return level <= config.big_loads_off ? "low" : "";
  };
  var ALERT_WORDS = { critical: "Shutdown level", low: "Big loads off", "": "" };
  var topLine = ({ cut, peak }, now, clock) => {
    if (cut) {
      const since = Number.isNaN(Number(cut.since)) ? "no grid power" : `since ${clock(cut.since)}`;
      return { text: "Power cut", detail: since, tone: "alert" };
    }
    if (!peak) {
      return { text: "Now", detail: clock(now), tone: "good" };
    }
    if (peak.isNow) {
      return { text: "Peak hours", detail: `${durationText(peak.minutes)} left`, tone: "alert" };
    }
    return {
      text: peak.isSoon ? "Peak soon" : "Off-peak",
      detail: `peak in ${durationText(peak.minutes)}`,
      short: `in ${durationText(peak.minutes)}`,
      tone: peak.isSoon ? "soon" : "good"
    };
  };
  var chooseAppliances = (all) => {
    const running = all.filter(({ isOn }) => isOn).sort((a, b) => b.power - a.power);
    const candidates = [...running, ...all.filter(({ isOn }) => !isOn)].slice(0, SHOWN_APPLIANCES);
    const shown = running.length > SHOWN_APPLIANCES ? candidates : all.filter((item) => candidates.includes(item));
    return { shown, running, more: Math.max(0, running.length - SHOWN_APPLIANCES) };
  };
  var houseModel = ({ config, hass, now, clock }) => {
    const readings = readHouse(config, hass, now);
    const { parts, power, cut, level, peak } = readings;
    const isPeak = Boolean(peak?.isNow) && !cut;
    const alert = batteryAlert(level, config);
    const main = mainSource(readings);
    return {
      ...readings,
      isPeak,
      alert,
      alertText: ALERT_WORDS[alert],
      isLit: readings.isNight || Boolean(cut),
      marks: [config.shutdown, config.big_loads_off],
      minute: minutesOf(now),
      top: topLine(readings, now, clock),
      peakBar: peak && config.day_bar ? { start: peak.start, end: peak.end, isNow: isPeak } : null,
      mainSource: main?.source || "",
      columns: [
        parts.battery && {
          id: "battery",
          name: "Battery",
          value: level === null ? "–" : `${level}%`,
          state: batteryState(power.battery),
          extra: voltageText(readings.batteryVoltage, 1)
        },
        parts.solar && {
          id: "solar",
          name: "Solar",
          value: powerText(power.solar),
          state: solarState(power.solar)
        },
        { id: "home", name: "Home", value: powerText(power.home), state: homeState(readings, isPeak) },
        parts.grid && {
          id: "grid",
          name: "Grid",
          value: cut ? "Off" : powerText(power.grid),
          state: gridState(readings, isPeak),
          extra: voltageText(readings.gridVoltage, 0)
        }
      ].filter(Boolean),
      appliances: chooseAppliances(readings.appliances)
    };
  };

  // src/cards/house/running.js
  var RunningAppliances = class extends Dialog {
    /** running(): the appliances that are on now. showMore(entity) opens one in Home Assistant. */
    constructor(root, running, showMore) {
      super(root, "Running now");
      this.running = running;
      this.showMore = showMore;
    }
    act({ k: entity }) {
      this.close();
      this.showMore(entity);
    }
    html() {
      const running = this.running();
      const total = running.reduce((sum2, { power }) => sum2 + power, 0);
      const rows = running.map(
        ({ entity, name, power }) => `<button type="button" class="row" data-do="more" data-k="${esc(entity)}"><span>${esc(name)}</span><b>${powerText(power)}</b></button>`
      );
      return `<div class="dh"><span>Running now, ${powerText(total)}</span>${doneButton}</div><div>${rows.join("")}</div>`;
    }
  };
  var openRunning = (root, running, showMore) => Dialog.isOpen(root) ? null : new RunningAppliances(root, running, showMore).open();

  // src/cards/house/view.js
  var LAYERS = ["house", "flow", "labels"];
  var frameView2 = () => `
  <div class="scene">
    ${LAYERS.map((layer) => `<svg class="layer" data-layer="${layer}" aria-hidden="true"></svg>`).join("")}
    <div class="areas"></div>
    <div class="notice"></div>
  </div>
  <div class="appliances"></div>
  <div class="totals"></div>`;
  var emptyView2 = () => `
  <div class="none">
    <b>No energy sensors yet</b>
    <span>Choose the sensors of your solar panels, battery, grid or home in this card's settings.</span>
  </div>`;
  var px2 = (value) => `${Math.round(value)}px`;
  var polygon = (corners) => `polygon(${corners.map((corner) => corner.map(px2).join(" ")).join(",")})`;
  var areasView = (areas, labels2) => areas.map(({ id, left, top, width, height, shape }) => {
    const place = `left:${px2(left)};top:${px2(top)};width:${px2(width)};height:${px2(height)}${shape ? `;clip-path:${polygon(shape)}` : ""}`;
    return `<button type="button" data-act="value" data-v="${id}" style="${place}" aria-label="${esc(labels2[id])}"></button>`;
  }).join("");
  var noticeView = ({ alert, alertText }) => alertText ? `<button type="button" class="tile alert ${alert}" data-act="value" data-v="level"><i></i>${alertText}</button>` : "";
  var applianceText = ({ power, isOn }) => {
    if (power === null) {
      return "–";
    }
    return isOn ? powerText(power) : "Off";
  };
  var applianceTile = (appliance) => `
  <button type="button" class="tile ${appliance.isOn ? "on" : ""}" data-more="${esc(appliance.entity)}">
    ${applianceIcon(appliance.name)}<i></i>
    <span><b>${esc(appliance.name)}</b><small>${applianceText(appliance)}</small></span>
  </button>`;
  var appliancesView = (model) => {
    const { shown, more } = model.appliances;
    const moreButton = more ? `<button type="button" class="tile more" data-act="appliances" aria-label="${more} more running">+${more}</button>` : "";
    return noticeView(model) + shown.map(applianceTile).join("") + moreButton;
  };
  var totalsView = ({ totals }, numberText) => totals.map(({ entity, name, value, unit }) => {
    const text2 = value === null ? "–" : `${numberText(value)} ${unit}`.trim();
    return `<button type="button" data-more="${esc(entity)}"><span>${esc(name)}</span><b>${esc(text2)}</b></button>`;
  }).join("");

  // src/cards/house/card.js
  var SPACE_BELOW = { usual: 9, withTiles: 38 };
  var SPACE_BELOW_FLAT = { usual: 16, withTiles: 34 };
  var spaceBelow = ({ view, labels: labels2 }, vehicles, hasTiles) => {
    if (isFlat(view)) {
      return SPACE_BELOW_FLAT[hasTiles ? "withTiles" : "usual"];
    }
    const isGroundUsed = vehicles.length > 0 || labels2 !== "top";
    return SPACE_BELOW[hasTiles && isGroundUsed ? "withTiles" : "usual"];
  };
  var SMALLEST4 = 60;
  var cardCount2 = 0;
  var areaLabels = ({ columns, batteryVoltage, solarSources, vehicles }) => {
    const say = (id) => {
      const column2 = columns.find((candidate) => candidate.id === id);
      return column2 ? `${column2.name} ${column2.value} ${column2.state.text}`.trim() : "";
    };
    return {
      ...Object.fromEntries(vehicles.map(({ id, name, text: text2 }) => [id, `${name} ${text2}`])),
      ...Object.fromEntries(solarSources.map(({ id, name, power }) => [id, `${name} ${powerText(power)}`])),
      solar: say("solar"),
      home: say("home"),
      grid: say("grid"),
      level: say("battery"),
      battery: "Battery power",
      batteryVoltage: batteryVoltage === null ? "Battery voltage" : `Battery voltage ${batteryVoltage} volts`
    };
  };
  var DayhouseHouseCard = class extends DayhouseCard {
    static getConfigElement() {
      return document.createElement("dayhouse-house-card-editor");
    }
    static getStubConfig(hass) {
      return readEnergyDashboard(hass);
    }
    _id = `dayhouse-house-${cardCount2++}-`;
    // starts the names inside the SVG
    get css() {
      return house_default;
    }
    getCardSize() {
      return 6;
    }
    getGridOptions() {
      return { columns: 12, min_columns: 9, rows: "auto", min_rows: 4 };
    }
    normalize(config) {
      return normalize3(config);
    }
    stores() {
      return {};
    }
    fit() {
      this._layout = null;
    }
    render() {
      const { config, hass } = this;
      const hasSensors = Object.values(partsOf(config)).some(Boolean) || Boolean(config.home_power);
      if (!hasSensors) {
        this._model = null;
        return { html: emptyView2(), className: "empty" };
      }
      this._model = houseModel({ config, hass, now: /* @__PURE__ */ new Date(), clock: makeClock(hass) });
      return { html: frameView2(), className: "" };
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
        totalsView(model, (value) => this._numberText(value))
      );
      this._arrange();
      this._drawPicture(model);
    }
    _numberText(value) {
      const digits = Math.abs(value) < 1e3 ? 1 : 0;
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
      const line2 = card.querySelector(".totals");
      card.classList.remove("compact", "bare");
      line2.classList.remove("tight");
      if ([...line2.children].some((item) => isCut(item.firstElementChild))) {
        line2.classList.add("tight");
      }
      for (const name of ["compact", "bare"]) {
        const isLow = card.scrollHeight > card.clientHeight + 1;
        if (isLow) {
          card.classList.add(name);
        }
      }
      this._layout = layoutKey();
    }
    _drawPicture(model) {
      const scene = this.card.querySelector(".scene");
      const size = { width: scene.clientWidth, height: scene.clientHeight };
      if (Math.min(size.width, size.height) < SMALLEST4) {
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
          config: this.config
        }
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
        motorbike: config.motorbike_level || config.motorbike_power
      };
      return entities[id];
    }
  };

  // src/cards/house/editor-data.js
  var NAMED_LISTS2 = ["appliances", "totals"];
  var SENSOR_KEYS2 = [
    "solar_power",
    "battery_level",
    "battery_power",
    "grid_power",
    "home_power",
    "appliances"
  ];
  var toForm3 = (raw) => {
    const config = normalize3(raw);
    return {
      ...config,
      ...namedToForm("appliances", config.appliances),
      ...namedToForm("totals", config.totals),
      ...peakTimesToForm(config)
    };
  };
  var valueFromForm3 = (key, data) => {
    const value = data[key];
    if (NAMED_LISTS2.includes(key)) {
      return namedFromForm(key, data);
    }
    if (PEAK_TIMES.includes(key)) {
      return peakTimeFromForm(key, data);
    }
    if (Array.isArray(DEFAULTS3[key])) {
      return (value || []).filter(Boolean);
    }
    return value ?? DEFAULTS3[key];
  };
  var toConfig3 = (data, raw) => {
    const config = { ...raw };
    for (const [key, fallback] of Object.entries(DEFAULTS3)) {
      setUnlessDefault(config, key, valueFromForm3(key, data), fallback);
    }
    return config;
  };
  var hasNoSensors2 = (raw) => SENSOR_KEYS2.every((key) => isSame(normalize3(raw)[key], normalize3({})[key]));
  var splitFields = (data) => [
    field.on("solar_split", "Split the panels on the roof", "One group for each sensor, the first at the left"),
    ...data.solar_split ? [field.on("solar_numbers", "Show the power on each group", "Hidden when there is no sun")] : []
  ];
  var solarSchema = (data) => {
    const show = field.on("solar", "Show solar panels");
    if (!data.solar) {
      return [show];
    }
    const hasGroups = data.solar_power.length > 1;
    return [show, ...solarFields(), ...hasGroups ? splitFields(data) : []];
  };
  var batterySchema = (data) => {
    const show = field.on("battery", "Show the battery");
    if (!data.battery) {
      return [show];
    }
    return [
      show,
      ...batteryFields(),
      field.row(
        field.number("big_loads_off", "Mark: big loads off", { min: 0, max: 100, unit: "%" }),
        field.number("shutdown", "Mark: shutdown", { min: 0, max: 100, unit: "%" })
      )
    ];
  };
  var gridSchema = (data) => [field.on("grid", "Show the grid"), ...data.grid ? gridFields() : []];
  var peakSchema = (data) => peakFields(data, field.on("day_bar", "Show the day with its peak hours at the top"));
  var totalsSchema = (data) => {
    const show = field.on("show_totals", "Show totals under the house");
    if (!data.show_totals) {
      return [show];
    }
    return [
      show,
      field.sensors("totals", "Sensors, for example solar made today"),
      ...nameFields("totals", data)
    ];
  };
  var vehicleFields = (id) => [
    field.sensor(`${id}_power`, "Charging power"),
    field.sensor(`${id}_level`, "Charge, in percent (optional)"),
    field.sensor(`${id}_home`, "Plugged in or at home (optional)", "Off or away shows an empty place", [
      "binary_sensor",
      "device_tracker",
      "sensor"
    ])
  ];
  var carColorField = field.pick("car_color", "Colour of the car", [
    ["white", "White"],
    ["red", "Red"],
    ["blue", "Blue"],
    ["grey", "Grey"],
    ["black", "Black"]
  ]);
  var placeField = field.pick("vehicle_place", "Where they stand", [
    ["auto", "What fits best"],
    ["driveway", "On the driveway"],
    ["front", "In front of the house"]
  ]);
  var placeFields = (data) => [
    ...has3dHouse(data) ? [placeField] : [],
    field.on(
      "home_without_charging",
      "Take charging off the Home number",
      "Turn on when the power of the home counts the charger too"
    )
  ];
  var vehiclesSchema = (data) => [
    field.on("car", "Show an electric car"),
    ...data.car ? [...vehicleFields("car"), carColorField] : [],
    field.on("motorbike", "Show an electric motorbike"),
    ...data.motorbike ? vehicleFields("motorbike") : [],
    ...vehiclesOf(data).length ? placeFields(data) : []
  ];
  var vehiclesSummary = (data) => {
    const names = { car: "Car", motorbike: "Motorbike" };
    const shown = vehiclesOf(data).map((id) => names[id]);
    return shown.length === 2 ? "Both" : shown[0] || "None";
  };
  var VIEW_CHOICES2 = [
    ["side", "3D, from the side"],
    ["front", "3D, from the front"],
    ["picture", "Flat: colour picture"],
    ["line", "Flat: line drawing"],
    ["inside", "Flat: look inside"],
    ["blueprint", "Flat: blueprint"],
    ["ring", "Flat: ring, without a house"]
  ];
  var batteryLookFields = [
    field.pick("battery_look", "Battery", [
      ["line", "Graphite, with a bright line of light"],
      ["lamps", "White, with ten lamps"],
      ["bar", "Dark, with a wide bar of light"]
    ]),
    field.pick("battery_size", "Size of the battery", [
      ["small", "Small"],
      ["medium", "Medium"],
      ["large", "Large"]
    ])
  ];
  var POLE_CHOICES = [
    ["wires", "Wooden pole with wires"],
    ["transformer", "Pole with a transformer"],
    ["tower", "Steel tower"],
    ["simple", "Thin grey pole"],
    ["cabinet", "Street cabinet"],
    ["none", "No pole"]
  ];
  var gridLookFields = (data) => [
    field.pick("grid_line", "Grid line", [
      ["path", "Paved path"],
      ["wire", "Overhead wire"]
    ]),
    field.pick(
      "grid_pole",
      "Grid pole",
      POLE_CHOICES,
      data.grid_line === "wire" && data.grid_pole === "cabinet" ? "The cabinet needs the paved path. The overhead wire shows the thin grey pole" : ""
    )
  ];
  var labelsField = field.pick("labels", "Labels", [
    ["top", "At the top"],
    ["beside", "Beside each part"],
    ["both", "Both"]
  ]);
  var PAINT_FIELDS = {
    roof: field.pick("roof", "Roof", [
      ["charcoal", "Charcoal"],
      ["terracotta", "Terracotta"],
      ["slate", "Slate blue"]
    ]),
    walls: field.pick("walls", "Walls", [
      ["blue", "Soft blue"],
      ["white", "White"],
      ["sand", "Sand"]
    ])
  };
  var inverterField = field.pick("inverter", "Inverter", [
    ["large", "Large, with lights on its screen"],
    ["medium", "Medium, with a simple screen"],
    ["plain", "Plain box"]
  ]);
  var houseFields = (data) => {
    if (!has3dHouse(data)) {
      return FLAT_VIEWS[data.view].map((name) => PAINT_FIELDS[name]);
    }
    return [
      labelsField,
      PAINT_FIELDS.roof,
      PAINT_FIELDS.walls,
      inverterField,
      ...data.battery ? batteryLookFields : [],
      ...data.grid ? gridLookFields(data) : []
    ];
  };
  var speedField = field.pick("line_speed", "Speed of the lines", [
    ["very_slow", "Very slow"],
    ["slow", "Slow"],
    ["normal", "Normal"],
    ["fast", "Fast"],
    ["very_fast", "Very fast"]
  ]);
  var lookSchema3 = (data) => [
    field.pick("view", "View", VIEW_CHOICES2),
    ...houseFields(data),
    field.pick("line_style", "Moving lines", [
      ["dashes", "Glowing dashes"],
      ["narrow", "Narrow glowing dashes"],
      ["dots", "Lit lines with white dots"],
      ["comets", "Comets"],
      ["lightning", "Lightning"],
      ["shooting", "Shooting light"],
      ["beads", "Round beads"],
      ["calm", "Calm line, nothing travels"]
    ]),
    field.on("arrows", "Arrow tips on the lines"),
    field.on("flow_speed", "Faster lines with more power, or a thicker calm line"),
    ...data.flow_speed ? [] : [speedField]
  ];
  var partSummary = (isShown2, isSet, text2) => {
    if (!isShown2) {
      return "Off";
    }
    return isSet ? text2 : "Choose a sensor";
  };
  var ROOF_WORDS = { charcoal: "Charcoal", terracotta: "Terracotta", slate: "Slate blue" };
  var WALL_WORDS = { blue: "soft blue", white: "white", sand: "sand" };
  var lookSummary = (data) => {
    if (!has3dHouse(data)) {
      return VIEW_CHOICES2.find(([view]) => view === data.view)[1];
    }
    return `${ROOF_WORDS[data.roof]} roof, ${WALL_WORDS[data.walls]} walls`;
  };
  var SECTIONS3 = [
    {
      id: "solar",
      icon: "sun",
      title: "Solar",
      summary: ({ solar, solar_power: sensors }) => partSummary(solar, sensors.length > 0, `${countText(sensors.length, "group")} of panels`),
      schema: solarSchema
    },
    {
      id: "battery",
      icon: "battery",
      title: "Battery",
      summary: (data) => partSummary(
        data.battery,
        data.battery_level || data.battery_power,
        `Marks at ${data.big_loads_off}% and ${data.shutdown}%`
      ),
      schema: batterySchema
    },
    {
      id: "grid",
      icon: "pylon",
      title: "Grid",
      summary: (data) => partSummary(data.grid, data.grid_power, "Buying and selling"),
      schema: gridSchema
    },
    {
      id: "home",
      icon: "home",
      title: "Home and appliances",
      summary: (data) => countText(data.appliances.length, "appliance"),
      schema: homeFields
    },
    {
      id: "vehicles",
      icon: "car",
      title: "Car and motorbike",
      summary: vehiclesSummary,
      schema: vehiclesSchema
    },
    {
      id: "peak",
      icon: "bolt",
      title: "Peak hours",
      summary: peakSummary,
      schema: peakSchema
    },
    {
      id: "totals",
      icon: "bars",
      title: "Totals",
      summary: (data) => data.show_totals ? countText(data.totals.length, "number") : "Off",
      schema: totalsSchema
    },
    {
      id: "look",
      icon: "palette",
      title: "Look",
      summary: lookSummary,
      schema: lookSchema3
    }
  ];

  // src/cards/house/editor.js
  var DayhouseHouseCardEditor = class extends SectionEditor {
    sections() {
      return SECTIONS3;
    }
    toForm(config) {
      return toForm3(config);
    }
    toConfig(values, config) {
      return toConfig3(values, config);
    }
    found(hass, config) {
      if (!hasNoSensors2(config)) {
        return {
          ok: true,
          text: "Please check the sensors. If two words on the card are the wrong way round, turn on the switch for a plus number."
        };
      }
      return {
        ok: false,
        text: `${this._isEmpty ? "The Energy dashboard has no power sensors. Choose them below." : "No sensors are chosen yet."}
        <button type="button" data-fill>Fill in from the Energy dashboard</button>`
      };
    }
    async pressed(button) {
      if (button.matches("[data-fill]")) {
        const settings = await readEnergyDashboard(this.hass);
        this._isEmpty = Object.keys(settings).length === 0;
        this.change({ ...this._config, ...settings });
        this.update();
      }
    }
  };

  // src/cards/prayer/config.js
  var PRAYERS2 = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
  var NAMES2 = {
    fajr: "Fajr",
    sunrise: "Sunrise",
    dhuhr: "Dhuhr",
    asr: "Asr",
    maghrib: "Maghrib",
    isha: "Isha",
    jummah: "Jummah"
  };
  var DEFAULTS4 = {
    source: "auto",
    // auto: the Islamic Prayer Times integration · sensors: the ones in `entities`
    entities: {},
    language: "auto",
    // auto: that of Home Assistant · or the code of a language
    letters: "simple",
    // for languages with more than one kind
    clock: "auto",
    // auto | 12 | 24
    iqamah: false,
    // An iqamah is a time ("13:30"), or "+10" for minutes after the prayer starts
    iqamah_times: {
      fajr: "+20",
      dhuhr: "13:30",
      asr: "+15",
      maghrib: "+10",
      isha: "+15",
      jummah: "13:30"
    },
    iqamah_on_card: false,
    // admins change the times on the card
    month_start: "calculated",
    // calculated | saudi | pakistan
    move_date: 0,
    ask_moon: true,
    hijri: true,
    spelling: "ramadan",
    // ramadan | ramzan
    ramadan: true,
    ramadan_iqamah: { fajr: "", maghrib: "+20" },
    // empty: as on a normal day
    eid_prayer: { fitr: "", adha: "" },
    skyline: true,
    end_times: true,
    no_prayer: { after_sunrise: 20, before_dhuhr: 10, before_sunset: 20 },
    look: "bar",
    // bar | sun | line | ring | table | sky
    title: "",
    size: "auto",
    // auto | compact | large
    prayer_row: true,
    progress_bar: true
  };
  var CHOICES3 = {
    language: ["auto", ...LANGUAGES.map(({ code }) => code)],
    letters: ["simple", ...LANGUAGES.flatMap(({ letters }) => Object.keys(letters || {}))],
    source: ["auto", "sensors"],
    clock: ["auto", "12", "24"],
    month_start: ["calculated", "saudi", "pakistan"],
    spelling: ["ramadan", "ramzan"],
    look: ["bar", "sun", "line", "ring", "table", "sky"],
    size: ["auto", "compact", "large"]
  };
  var TIME_GROUPS = ["iqamah_times", "ramadan_iqamah", "eid_prayer"];
  var MAX_NO_PRAYER = 90;
  var normalizeValue4 = (key, value, fallback) => {
    if (CHOICES3[key]) {
      return asChoice(value, CHOICES3[key], fallback);
    }
    if (key === "move_date") {
      return asInteger(value, { min: -2, max: 2 }, fallback);
    }
    if (typeof fallback === "boolean") {
      return asBoolean(value, fallback);
    }
    if (typeof fallback === "object") {
      return { ...fallback, ...value && typeof value === "object" ? value : {} };
    }
    return value === void 0 || value === null ? fallback : String(value);
  };
  var normalizeIqamah = (value, fallback) => {
    if (value === "" || value === null || value === void 0) {
      return "";
    }
    if (/^\+\d{1,3}$/.test(value)) {
      return value;
    }
    const minutes = typeof value === "number" ? value : parseTime(value);
    const isTime = Number.isInteger(minutes) && minutes >= 0 && minutes < 1440;
    return isTime ? hhmm(minutes) : fallback;
  };
  var normalize4 = (raw) => {
    const config = {};
    for (const [key, fallback] of Object.entries(DEFAULTS4)) {
      config[key] = normalizeValue4(key, (raw || {})[key], fallback);
    }
    for (const group2 of TIME_GROUPS) {
      for (const [key, fallback] of Object.entries(DEFAULTS4[group2])) {
        config[group2][key] = normalizeIqamah(config[group2][key], fallback);
      }
    }
    for (const [key, fallback] of Object.entries(DEFAULTS4.no_prayer)) {
      config.no_prayer[key] = asInteger(config.no_prayer[key], { min: 0, max: MAX_NO_PRAYER }, fallback);
    }
    return config;
  };
  var sensorsOf2 = (config, hass) => config.source === "auto" ? findSensors(hass) : config.entities;

  // src/cards/prayer/fit.js
  var NAME_SIZES = ["s1", "s2", "s3", "s4"];
  var NAME_MARGIN = 4;
  var LOOK_NAME = /\blook-(\w+)/;
  var LISTS = ["ring", "table"];
  var NARROW2 = 300;
  var NARROW_RING = 335;
  var TABLE_COLUMNS = 3.2;
  var TABLE_SPACE = 28;
  var DIAL_ROOM = [0.68, 0.8, 0.66];
  var runsOut = (element, box) => {
    const range2 = document.createRange();
    range2.selectNodeContents(element);
    const [text2, room] = [range2.getBoundingClientRect(), box.getBoundingClientRect()];
    return text2.right > room.right + 0.5 || text2.left < room.left - 0.5;
  };
  var fitName = (name, box) => {
    for (const size of NAME_SIZES) {
      if (!runsOut(name, box)) {
        return;
      }
      name.className = `nm ${size}`;
    }
    const until = name.querySelector("small");
    if (until && runsOut(name, box)) {
      useShortText(until);
    }
  };
  var isTextCut = (text2) => {
    const range2 = document.createRange();
    range2.selectNodeContents(text2);
    return isCut(text2) || range2.getBoundingClientRect().width > text2.getBoundingClientRect().width + 0.1;
  };
  var centerMonth = (date) => {
    const [day, month, year] = date.children;
    const [above, own, below] = [day, month, year].map(inkOf);
    const middle = (above.bottom + below.top) / 2;
    month.style.top = `${(middle - (own.top + own.bottom) / 2).toFixed(1)}px`;
  };
  var isLineCut = (line2) => isCut(line2) || [...line2.querySelectorAll(".t")].some(isTextCut);
  var fitLine = (line2) => {
    const steps2 = [
      () => useShortText(line2.querySelector(".t")),
      () => useShortText(line2.querySelector(".tag")),
      () => line2.classList.add("s")
    ];
    for (const step of steps2) {
      if (!isLineCut(line2)) {
        return;
      }
      step();
    }
  };
  var fitUnderBar = (under) => {
    const [left, right] = under.children;
    const steps2 = [() => useShortText(left), () => useShortText(right), () => hide(left)];
    for (const step of steps2) {
      if (!isCut(under)) {
        return;
      }
      step();
    }
  };
  var fitBoxNames = (card) => {
    const names = [...card.querySelectorAll(".bx > span[data-s]")];
    const isWider = (name, margin) => name.offsetWidth > name.parentElement.clientWidth - margin;
    names.filter((name) => isWider(name, NAME_MARGIN)).forEach(useShortText);
    if (names.some((name) => isWider(name, 0))) {
      names.forEach((name) => {
        name.textContent = name.textContent[0];
      });
    }
  };
  var chooseLayout = (card) => {
    const look = LOOK_NAME.exec(card.className)[1];
    const isNarrow = card.clientWidth <= (look === "ring" ? NARROW_RING : NARROW2);
    const isList = LISTS.includes(look) || isNarrow && look !== "bar";
    card.classList.toggle("narrow", isNarrow);
    card.classList.toggle("list", isList);
  };
  var fitTimes = (card) => {
    const times = [...card.querySelectorAll(".bx :is(b, .iq span)[data-s]")];
    const isWide = (time) => {
      const cell = time.closest("b, .iq");
      return cell.offsetWidth > (cell.parentElement.clientWidth - TABLE_SPACE) / TABLE_COLUMNS;
    };
    if (times.some(isWide)) {
      times.forEach(useShortText);
    }
  };
  var shrinkInto = (text2, room) => {
    if (text2.offsetWidth > room) {
      const size = parseFloat(getComputedStyle(text2).fontSize);
      text2.style.fontSize = `${(size * room / text2.offsetWidth).toFixed(1)}px`;
    }
  };
  var fitRing = (dial2, note) => {
    [...dial2.lastElementChild.children].forEach((line2, index) => {
      shrinkInto(line2, dial2.clientWidth * DIAL_ROOM[index]);
    });
    if (note) {
      const text2 = note.firstElementChild;
      if (text2.offsetWidth > note.clientWidth) {
        useShortText(text2);
      }
      shrinkInto(text2, note.clientWidth * 0.98);
    }
  };
  var makePlain = (card) => {
    if (card.matches(".list, .look-ring")) {
      card.classList.remove("list");
      card.classList.add("plain");
      fitTimes(card);
      fitBoxNames(card);
      fitHead(card);
    }
  };
  var fitHeight2 = (card, content) => {
    const $ = (selector) => card.querySelector(selector);
    const isLow = () => [card, content].some((element) => element.scrollHeight > element.clientHeight + 1);
    const steps2 = [
      () => card.classList.add("lo"),
      () => hide($("h3")),
      () => hide($(".hj:not(.chip) small")),
      () => hide($(".sun")),
      () => hide($(".list .un")),
      () => makePlain(card),
      () => card.querySelectorAll(".bx .iq").forEach(hide),
      () => hide($(".bl")),
      () => hide($(".hj")),
      () => hide($(".ps")),
      () => $(".top").classList.add("low"),
      () => hide($(".ln"))
    ];
    for (const step of steps2) {
      if (!isLow()) {
        return;
      }
      step();
    }
  };
  var isShown = (element) => Boolean(element?.getClientRects().length);
  var fitHead = (card) => {
    const $ = (selector) => card.querySelector(selector);
    const box = $(".say");
    const hasName = isShown($(".nm"));
    if (hasName) {
      fitName($(".nm"), box);
    }
    fitLine($(".ln"));
    if (isLineCut($(".ln")) || hasName && runsOut($(".nm"), box)) {
      hide($(".hj"));
    }
  };
  var fit3 = (card) => {
    const $ = (selector) => card.querySelector(selector);
    const content = $(".z");
    if (!content) {
      return;
    }
    chooseLayout(card);
    fitHead(card);
    if ($(".un:not(.note)")) {
      fitUnderBar($(".un"));
    }
    fitTimes(card);
    fitBoxNames(card);
    if ($(".dial")) {
      fitRing($(".dial"), $(".note"));
    }
    const date = $(".hj:not(.chip)");
    if (date && card.matches(".nastaliq")) {
      centerMonth(date);
    }
    fitHeight2(card, content);
  };

  // src/cards/prayer/iqamah.js
  var IQAMAH_KEY = "dayhouse_cards_iqamah";
  var fromConfig = (config) => ({
    ...config.iqamah_times,
    r_fajr: config.ramadan_iqamah.fajr,
    r_maghrib: config.ramadan_iqamah.maghrib,
    fitr: config.eid_prayer.fitr,
    adha: config.eid_prayer.adha
  });
  var inUse = (config, saved2) => {
    const values = fromConfig(config);
    if (!config.iqamah_on_card) {
      return values;
    }
    for (const [key, setting] of Object.entries(values)) {
      const change = (saved2 || {})[key];
      if (change && typeof change.v === "string" && change.was === setting) {
        values[key] = change.v;
      }
    }
    return values;
  };
  var changeIqamah = (config, saved2, key, value) => ({
    ...saved2,
    [key]: { v: value, was: fromConfig(config)[key] }
  });

  // src/cards/prayer/schedule.js
  var FRIDAY = 5;
  var MAGHRIB = PRAYERS2.indexOf("maghrib");
  var ISHA = PRAYERS2.indexOf("isha");
  var NO_BREAKS = { after_sunrise: 0, before_dhuhr: 0, before_sunset: 0 };
  var plusMinutes = (date, minutes) => new Date(+date + minutes * MIN);
  var dayBefore = (date) => new Date(addDays(date, -1).setHours(date.getHours(), date.getMinutes()));
  var iqamahAt = (value, day, start) => {
    if (!value) {
      return null;
    }
    if (value[0] === "+") {
      return plusMinutes(start, Number(value.slice(1)));
    }
    const [hours, minutes] = value.split(":").map(Number);
    return at(day, hours * 60 + minutes);
  };
  var buildSchedule = (config, times, now) => {
    const day = midnight(now);
    const isFriday = day.getDay() === FRIDAY;
    const breaks = config.end_times ? config.no_prayer : NO_BREAKS;
    const start = Object.fromEntries(Object.entries(times).map(([id, minutes]) => [id, at(day, minutes)]));
    if (start.isha < start.maghrib) {
      start.isha = at(addDays(day, 1), times.isha);
    }
    const nextFajr = at(addDays(day, 1), times.fajr);
    const ends = [start.sunrise, start.asr, start.maghrib, start.isha, nextFajr];
    return {
      day,
      isFriday,
      breaks,
      ...start,
      nextFajr,
      opens: plusMinutes(start.sunrise, breaks.after_sunrise),
      // prayer is allowed again after sunrise
      noon: plusMinutes(start.dhuhr, -breaks.before_dhuhr),
      // no prayer from here until Dhuhr
      late: plusMinutes(start.maghrib, -breaks.before_sunset),
      // only today's Asr from here until sunset
      prayers: PRAYERS2.map((id, index) => ({
        id,
        from: start[id],
        to: ends[index]
      }))
    };
  };
  var findBreak = (schedule, now) => {
    if (now >= schedule.sunrise && now < schedule.opens) {
      return "sunrise";
    }
    return now >= schedule.noon && now < schedule.dhuhr ? "noon" : "";
  };
  var findCurrent = (schedule, now) => {
    if (now >= schedule.fajr) {
      return schedule.prayers.findIndex((prayer) => now >= prayer.from && now < prayer.to);
    }
    return now < dayBefore(schedule.isha) ? MAGHRIB : ISHA;
  };
  var findSpan = (schedule, period, endTimes) => {
    const { fajr, sunrise, dhuhr, maghrib, isha, opens, noon, prayers } = schedule;
    if (period.stop === "sunrise") {
      return [sunrise, opens];
    }
    if (period.stop === "noon") {
      return [noon, dhuhr];
    }
    if (period.isNight) {
      return period.current === MAGHRIB ? [dayBefore(maghrib), dayBefore(isha)] : [dayBefore(isha), fajr];
    }
    if (period.current >= 0) {
      return [prayers[period.current].from, prayers[period.current].to];
    }
    return [opens, period.isEidMorning && endTimes ? noon : dhuhr];
  };
  var findPeriod = (schedule, now, { isEidDay, endTimes }) => {
    const stop = findBreak(schedule, now);
    const period = {
      stop,
      isNight: now < schedule.fajr,
      current: findCurrent(schedule, now),
      isLate: endTimes && now >= schedule.late && now < schedule.maghrib,
      isEidMorning: isEidDay && !stop && now >= schedule.sunrise && now < schedule.dhuhr
    };
    const [from, to] = findSpan(schedule, period, endTimes);
    return { ...period, from, to };
  };

  // src/cards/prayer/words.js
  var FAJR = 0;
  var DHUHR = 1;
  var ASR = 2;
  var SEHRI_NOTICE = 90 * MIN;
  var percent2 = (now, from, to) => Math.max(0, Math.min(100, (now - from) / (to - from) * 100));
  var prayerName = ({ schedule, t }, index) => {
    const { id } = schedule.prayers[index];
    return t(`prayer.${id === "dhuhr" && schedule.isFriday ? "jummah" : id}`);
  };
  var topLine2 = (s) => {
    const { now, clock, mosqueAt, eidPrayer, period, t } = s;
    if (mosqueAt && mosqueAt >= now) {
      const kind = period.isEidMorning ? "eid_prayer" : "iqamah";
      const time = clock(mosqueAt);
      const isNow = +mosqueAt === +now;
      return {
        icon: true,
        text: isNow ? t(`${kind}.now`, { time }) : t(`${kind}.in`, { time, span: span(now, mosqueAt, t) }),
        short: t(`${kind}.at`, { time })
      };
    }
    if (period.isEidMorning && eidPrayer && !eidPrayer.ok) {
      return { warn: true, text: t("eid_prayer.check") };
    }
    if (period.stop) {
      return { text: t(`break.${period.stop}`) };
    }
    if (period.isLate) {
      return { text: t("late.now"), short: t("late.short") };
    }
    return { text: t(period.current >= 0 || period.isEidMorning ? "now" : "next_prayer") };
  };
  var headline = (s) => {
    const { period, schedule, config, clock, t } = s;
    const until = {
      detail: t("until", { time: clock(period.to) }),
      shortDetail: t("until.short", { time: clock(period.to) })
    };
    if (period.stop) {
      return { name: t("no_prayer"), ...until };
    }
    if (period.current >= 0) {
      const from = { detail: t("from", { time: clock(period.from) }) };
      return { name: prayerName(s, period.current), ...config.end_times ? until : from };
    }
    if (s.eidWait) {
      return { name: t("eid.mubarak") };
    }
    if (period.isEidMorning) {
      return { name: t("eid_prayer"), ...config.end_times ? until : {} };
    }
    return { name: prayerName(s, DHUHR), detail: t("at", { time: clock(schedule.dhuhr) }) };
  };
  var timeLeft = ({ now, period, config, t }) => {
    const left = { span: span(now, period.to, t) };
    if (period.stop) {
      return t("time.left", left);
    }
    if (period.current < 0 && !period.isEidMorning) {
      return t("time.in", left);
    }
    return config.end_times ? t("time.ends", left) : "";
  };
  var middleOfNight = ({ schedule, period }) => {
    const from = period.isNight ? dayBefore(schedule.maghrib) : schedule.maghrib;
    const to = period.isNight ? schedule.fajr : schedule.nextFajr;
    return new Date((+from + +to) / 2);
  };
  var nextSehri = ({ now, fast, config, calendar, schedule, period }) => {
    if (!config.ramadan) {
      return null;
    }
    if (period.isNight) {
      return fast ? schedule.fajr : null;
    }
    const isFastTomorrow = now >= schedule.maghrib && calendar.fast(addDays(schedule.day, 1));
    return isFastTomorrow ? schedule.nextFajr : null;
  };
  var eidMorningNote = ({ now, clock, eidPrayer, t }) => {
    if (!eidPrayer || !eidPrayer.ok) {
      return t("eid.until_noon");
    }
    return eidPrayer.at < now ? t("eid.prayed", { time: clock(eidPrayer.at) }) : t("eid.at_mosque");
  };
  var fajrNote = ({ clock, eid, eidPrayer, schedule, t }) => {
    if (eid && eid.day === 1 && eidPrayer && eidPrayer.ok) {
      const time = clock(eidPrayer.at);
      return { text: t("eid.then", { time }), short: t("eid.then.short", { time }) };
    }
    const hasBreak = schedule.breaks.after_sunrise > 0;
    return { text: hasBreak ? t("fajr.then_break", { time: clock(schedule.opens) }) : t("then.sunrise") };
  };
  var ishaNote = (s) => {
    const middle = middleOfNight(s);
    const time = s.clock(middle);
    return s.now >= middle ? { text: s.t("isha.was_best", { time }) } : { text: s.t("isha.best", { time }), short: s.t("best", { time }) };
  };
  var thenPrayer = (s, index) => s.t("then", { prayer: prayerName(s, index) });
  var asrNote = (s) => s.schedule.breaks.before_sunset ? s.t("best", { time: s.clock(s.schedule.late) }) : thenPrayer(s, MAGHRIB);
  var breakNote = (s) => {
    const { clock, period, schedule, eid, eidPrayer, t } = s;
    if (period.stop === "sunrise" && eid && eid.day === 1) {
      return eidPrayer && eidPrayer.ok ? t("eid.at", { time: clock(eidPrayer.at) }) : t("eid.next");
    }
    return t("next", { prayer: prayerName(s, DHUHR), time: clock(schedule.dhuhr) });
  };
  var nextOnly = (s) => {
    const { current } = s.period;
    if (current < 0) {
      return "";
    }
    return current === FAJR ? s.t("then.sunrise") : thenPrayer(s, current === ISHA ? FAJR : current + 1);
  };
  var advice = (s) => {
    const { period, clock, schedule, t } = s;
    if (period.isEidMorning) {
      return { text: eidMorningNote(s), short: t("eid_prayer") };
    }
    if (period.stop) {
      return { text: breakNote(s) };
    }
    if (period.current < 0) {
      const time = clock(schedule.noon);
      return { text: t("ishraq", { time }), short: t("ishraq.short", { time }) };
    }
    if (period.current === FAJR) {
      return fajrNote(s);
    }
    if (period.current === ISHA) {
      return ishaNote(s);
    }
    if (period.isLate && period.current !== DHUHR) {
      return { text: t("late.note"), short: t("late.short") };
    }
    return { text: period.current === ASR ? asrNote(s) : thenPrayer(s, period.current + 1) };
  };
  var sehriNote = ({ clock, fast, period, isMoonAsked, t }, sehri) => {
    if (period.current !== MAGHRIB) {
      return t("sehri.ends", { time: clock(sehri) });
    }
    if (fast) {
      return t("fast.completed");
    }
    return isMoonAsked ? t("then", { prayer: t("prayer.isha") }) : t("fast.first");
  };
  var progress = (s) => {
    const { now, clock, fast, schedule, period, config, t } = s;
    const { fajr, maghrib } = schedule;
    const right = timeLeft(s);
    const ofPeriod = percent2(now, period.from, period.to);
    if (fast && now >= fajr && now < maghrib) {
      const done = percent2(now, fajr, maghrib);
      const left = { span: span(now, maghrib, t) };
      return {
        bar: { value: done, fast: true },
        under: {
          text: t("fast.done", { percent: Math.round(done) }),
          right: t("iftar.in", { time: clock(maghrib), ...left }),
          shortRight: t("iftar.in.short", left),
          tone: "fast"
        },
        goal: { name: t("iftar"), at: maghrib }
      };
    }
    const sehri = nextSehri(s);
    if (sehri && sehri - now <= SEHRI_NOTICE) {
      return {
        bar: { value: ofPeriod, fast: true },
        under: { text: t("sehri.time"), right: t("sehri.left", { span: span(now, sehri, t) }), tone: "fast" },
        goal: { name: t("sehri.end"), at: sehri }
      };
    }
    if (s.eidWait) {
      return {
        bar: { value: percent2(now, period.from, s.eidWait), fast: false },
        under: {
          text: t("eid.at_mosque"),
          short: t("eid_prayer"),
          right: t("time.in", { span: span(now, s.eidWait, t) })
        },
        goal: { name: t("eid_prayer"), at: s.eidWait }
      };
    }
    const bar = { value: ofPeriod, fast: false };
    if (sehri) {
      return { bar, under: { text: sehriNote(s, sehri), right } };
    }
    const note = config.end_times ? advice(s) : { text: nextOnly(s) };
    return { bar, under: { ...note, right } };
  };
  var nextDhuhr = (s) => ({ name: prayerName(s, DHUHR), at: s.schedule.dhuhr });
  var dial = (s, goal) => {
    const { now, clock, period, schedule, config, t } = s;
    const awaited = goal || period.current < 0 && !period.stop && !period.isEidMorning && nextDhuhr(s);
    if (awaited) {
      return {
        title: t("time.to", { name: awaited.name }),
        left: span(now, awaited.at, t),
        note: t("at", { time: clock(awaited.at) })
      };
    }
    const { name } = headline(s);
    if (period.stop || config.end_times) {
      return { title: name, left: span(now, period.to, t), note: t("until", { time: clock(period.to) }) };
    }
    const from = period.current >= 0 ? period.from : schedule.opens;
    return { title: "", left: name, note: t("from", { time: clock(from) }) };
  };

  // src/cards/prayer/model.js
  var DHUHR2 = 1;
  var iqamahToday = ({ config, iqamah, schedule, fast }) => {
    if (!config.iqamah) {
      return [];
    }
    return schedule.prayers.map(({ id, from, to }) => {
      const usual = id === "dhuhr" && schedule.isFriday ? iqamah.jummah : iqamah[id];
      const inRamadan = fast ? iqamah[`r_${id}`] : "";
      const at2 = iqamahAt(inRamadan || usual, schedule.day, from);
      return at2 && { at: at2, ok: at2 >= from && at2 < to };
    });
  };
  var eidPrayerToday = ({ eid, iqamah, schedule }) => {
    const at2 = eid && eid.day === 1 ? iqamahAt(iqamah[eid.id], schedule.day, schedule.sunrise) : null;
    return at2 && { at: at2, ok: at2 >= schedule.opens && at2 < schedule.noon };
  };
  var mosqueTime = ({ period, calls, eidPrayer }) => {
    const call = period.isNight ? null : calls[period.current];
    if (call && call.ok) {
      return call.at;
    }
    return period.isEidMorning && eidPrayer && eidPrayer.ok ? eidPrayer.at : null;
  };
  var awaitedEid = ({ config, now, period, eidPrayer }) => {
    const isAhead = period.isEidMorning && eidPrayer && eidPrayer.ok && now < eidPrayer.at;
    return isAhead && config.look !== "bar" ? eidPrayer.at : null;
  };
  var boxState = ({ period, now, eidWait }, prayer, index) => {
    if (index === period.current) {
      return period.isLate ? "late" : "now";
    }
    if (period.current < 0 && index === DHUHR2 && !eidWait) {
      return "now";
    }
    return !period.isNight && prayer.to <= now ? "past" : "";
  };
  var shownEnd = ({ config, period }) => config.end_times || period.stop ? period.to : null;
  var aboutPrayer = ({ period, schedule }) => {
    if (period.stop === "sunrise") {
      return "sunrise";
    }
    return period.current >= 0 ? schedule.prayers[period.current].id : "dhuhr";
  };
  var moonTonight = ({ config, now, schedule, calendar, t }) => {
    const isWanted = config.ask_moon && (config.hijri || config.ramadan) && now >= schedule.maghrib;
    const moon = isWanted ? calendar.moon(schedule.day) : null;
    return moon && { ...moon, ...moonWords(moon, config.spelling, t) };
  };
  var prayerModel = ({
    config,
    times,
    now: exact,
    calendar,
    iqamah = {},
    clock,
    t = english,
    admin = false
  }) => {
    const now = new Date(Math.floor(exact / MIN) * MIN);
    const schedule = buildSchedule(config, times, now);
    const { day } = schedule;
    const eid = config.ramadan ? calendar.eid(day) : null;
    const fast = config.ramadan ? calendar.fast(day) : 0;
    const isEidDay = !!eid && eid.day === 1;
    const period = findPeriod(schedule, now, { isEidDay, endTimes: config.end_times });
    const situation = { config, now, clock, calendar, schedule, period, eid, fast, iqamah, t };
    situation.calls = iqamahToday(situation);
    situation.eidPrayer = eidPrayerToday(situation);
    situation.mosqueAt = mosqueTime(situation);
    situation.eidWait = awaitedEid(situation);
    const moon = moonTonight(situation);
    situation.isMoonAsked = !!moon && !moon.answered && admin;
    const line2 = topLine2(situation);
    if (moon && moon.answered) {
      line2.said = { text: moon.text, short: moon.short, change: admin };
    }
    const hijri = config.hijri ? calendar.of(day) : null;
    const { fajr, sunrise, dhuhr, asr, maghrib, isha, opens, noon, nextFajr } = schedule;
    const { bar, under, goal } = progress(situation);
    return {
      now,
      day,
      cur: period.current,
      stop: period.stop,
      last: period.isLate,
      line: line2,
      big: headline(situation),
      ends: shownEnd(situation),
      bar,
      under,
      dial: dial(situation, goal),
      eidWait: situation.eidWait,
      moon: situation.isMoonAsked ? moon : null,
      eid: eid && { ...eid, name: t(`eid.${eid.id}`) },
      fast,
      starts: { fajr, sunrise, dhuhr, asr, maghrib, isha, opens, noon, nextFajr },
      prayers: schedule.prayers,
      hijri: hijri && {
        day: hijri.day,
        month: monthName(hijri.month, config.spelling, t),
        year: hijri.year
      },
      boxes: schedule.prayers.map((prayer, index) => ({
        id: prayer.id,
        name: prayerName(situation, index),
        time: prayer.from,
        iqamah: situation.calls[index] || null,
        state: boxState(situation, prayer, index)
      })),
      about: aboutPrayer(situation)
    };
  };
  var iqamahHint = (value, { day, name, from, to }, { clock, t }) => {
    const at2 = iqamahAt(value, day, from);
    if (!at2) {
      return { at: null };
    }
    const time = clock(at2);
    if (at2 < from) {
      return { at: at2, ok: false, text: t("mosque.before", { time, prayer: name }) };
    }
    if (at2 >= to) {
      return { at: at2, ok: false, text: t("mosque.too_late", { time, prayer: name }) };
    }
    return { at: at2, ok: true, text: value[0] === "+" ? t("mosque.today", { time }) : "" };
  };

  // src/cards/prayer/parts.js
  var MOSQUE = '<svg class="ms" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c.6 2.2 5.5 4 5.5 8.3 0 .9-.2 1.7-.6 2.4H7.100a5 5 0 0 1-.6-2.400C6.500 6 11.400 4.200 12 2zM3 9l1.500-2L6 9v5h12V9l1.500-2L21 9v12h-6v-3a3 3 0 0 0-6 0v3H3z"/></svg>';
  var shortable = (tag, className, text2, short) => `<${tag} class="${className}"${short ? ` data-s="${esc(short)}"` : ""}>${esc(text2)}</${tag}>`;
  var iqamahText = (inner, { canEdit, warn = false }) => {
    const className = warn ? "iq no" : "iq";
    return canEdit ? `<button type="button" class="${className}" data-act="iqamah">${inner}</button>` : `<span class="${className}">${inner}</span>`;
  };
  var lineView3 = (line2, { canEdit, t }) => {
    if (line2.said) {
      return toldView(line2.said, line2.said.change, t);
    }
    if (line2.icon) {
      return iqamahText(MOSQUE + shortable("span", "t", line2.text, line2.short), { canEdit });
    }
    if (line2.warn) {
      return iqamahText(esc(line2.text), { canEdit, warn: true });
    }
    return shortable("span", "t", line2.text, line2.short);
  };
  var eidTag = (eid, t) => {
    if (!eid) {
      return "";
    }
    return shortable(
      "span",
      "tag",
      eid.day > 1 ? t("eid.day", { eid: eid.name, day: eid.day }) : eid.name,
      t("eid.short")
    );
  };
  var headlineView = ({ name, detail, shortDetail }) => `<div class="nm">${esc(name)}${detail ? shortable("small", "", detail, shortDetail) : ""}</div>`;
  var hijriView = (hijri, kind) => hijri ? `<div class="hj ${kind}"><b>${hijri.day}</b><span>${esc(hijri.month)}</span><small>${hijri.year}</small></div>` : "";
  var topView = (model, options, date = "") => `<div class="top">
    <div class="say"><div class="ln">${eidTag(model.eid, options.t)}${lineView3(model.line, options)}</div>${headlineView(model.big)}</div>
    ${hijriView(model.hijri, date)}
  </div>`;
  var progressLabel = ({ bar }, t) => t(bar.fast ? "bar.fast" : "bar.time", { percent: Math.round(bar.value) });
  var barView2 = (model, { t }) => {
    const { value, fast } = model.bar;
    const kind = fast ? "fst" : "";
    return `<div class="bar ${kind}" role="img" aria-label="${progressLabel(model, t)}"><i class="${kind}" style="width:${value.toFixed(1)}%"></i></div>`;
  };
  var underView = ({ under }) => `<div class="un">${shortable("span", "", under.text, under.short)}${shortable("em", under.tone === "fast" ? "fst" : "", under.right, under.shortRight)}</div>`;
  var timeView = (time, clock, isFull) => isFull ? shortable("b", "", clock(time), clock(time, true)) : `<b>${clock(time, true)}</b>`;
  var boxIqamah = (iqamah, { config, clock, canEdit, t, hasFullTimes }) => {
    if (iqamah && iqamah.ok) {
      const short = clock(iqamah.at, true);
      const time = hasFullTimes ? shortable("span", "", clock(iqamah.at), short) : short;
      return iqamahText(MOSQUE + time, { canEdit });
    }
    if (iqamah) {
      return iqamahText(t("check"), { canEdit, warn: true });
    }
    return config.iqamah ? '<span class="iq">–</span>' : "";
  };
  var boxView = (box, options) => {
    const { clock, t, hasFullTimes } = options;
    const isJummah = box.name === t("prayer.jummah");
    const shortName = isJummah ? t("prayer.jummah.short") : box.name;
    return `<div class="bx p-${box.id} ${box.state}">
    <button type="button" class="go" data-more="${box.id}" aria-label="${esc(box.name)} ${clock(box.time)}"></button>
    ${shortable("span", "", box.name, shortName)}${timeView(box.time, clock, hasFullTimes)}${boxIqamah(box.iqamah, options)}
  </div>`;
  };
  var boxesView = (model, options) => model.boxes.map((box) => boxView(box, options)).join("");

  // src/cards/prayer/panel.js
  var RAMADAN5 = 9;
  var YEAR = 385;
  var STEP4 = 5;
  var MAX_AFTER = 120;
  var LAST_TIME = 1435;
  var EIDS2 = ["fitr", "adha"];
  var WITH_NOTE = ["ramadan", "eid"];
  var clamp2 = (value, max) => Math.max(0, Math.min(max, value));
  var afterStart = (minutes) => `+${clamp2(minutes, MAX_AFTER)}`;
  var isAfterStart = (value) => value.startsWith("+");
  var normalRows = ({ model, clock, t }) => {
    const daily = model.prayers.map(({ id, from, to }) => ({
      key: id,
      name: t(`prayer.${id}`),
      from,
      to,
      day: model.day,
      sub: t("mosque.starts", { time: clock(from) })
    }));
    const dhuhr = daily[PRAYERS2.indexOf("dhuhr")];
    return [...daily, { ...dhuhr, key: "jummah", name: t("mosque.friday"), sub: t("mosque.friday.note") }];
  };
  var ramadanRows = ({ model, config, t }) => {
    const isRamadan = Boolean(model.fast);
    return ["fajr", "maghrib"].map((id) => {
      const { from, to } = model.prayers[PRAYERS2.indexOf(id)];
      return {
        key: `r_${id}`,
        usual: id,
        // used until it is changed
        name: t(`prayer.${id}`),
        from,
        to,
        day: model.day,
        sub: isRamadan ? "" : t("mosque.in_month", { month: monthName(RAMADAN5, config.spelling, t) }),
        isLater: !isRamadan
        // today's times say little about that day
      };
    });
  };
  var nextEid = (id, { model, calendar }) => {
    for (let i = 0; i < YEAR; i++) {
      const day = addDays(model.day, i);
      const eid = calendar.eid(day);
      if (eid && eid.id === id && eid.day === 1) {
        return day;
      }
    }
    return null;
  };
  var eidRows = (context) => EIDS2.map((id) => {
    const { t } = context;
    const { sunrise, dhuhr } = context.model.starts;
    const next = nextEid(id, context);
    const day = next || context.model.day;
    const date = next?.toLocaleDateString(t.language.locale, {
      weekday: "short",
      day: "numeric",
      month: "short"
    });
    return {
      key: id,
      name: t(`eid.${id}`),
      from: at(day, minutesOf(sunrise)),
      to: at(day, minutesOf(dhuhr)),
      day,
      sub: date ? t("mosque.eid_on", { date }) : t("eid_prayer"),
      isEid: true
    };
  });
  var ROWS = { normal: normalRows, ramadan: ramadanRows, eid: eidRows };
  var firstTab = ({ model }) => {
    if (model.eid) {
      return "eid";
    }
    return model.fast ? "ramadan" : "normal";
  };
  var pressButton = (label, { action, key = "", value, pressed }) => `<button type="button" data-do="${action}"${key && ` data-k="${key}"`} data-v="${value}" aria-pressed="${pressed}">${label}</button>`;
  var IqamahPanel = class extends Dialog {
    /** context(): { values, model, calendar, clock, config, t, speak }. save(key, value) keeps one change. */
    constructor(root, context, save) {
      const { t, speak } = context();
      super(root, t("mosque.title"));
      speak(this.element);
      this.t = t;
      this.context = context;
      this.save = save;
      this.tab = firstTab(context());
      this.element.addEventListener("click", (event) => this._openPicker(event.target));
      this.element.addEventListener("input", (event) => this._type(event.target));
    }
    rows() {
      const context = this.context();
      return ROWS[this.tab](context);
    }
    valueOf(row) {
      const { values } = this.context();
      return values[row.key] || values[row.usual] || "";
    }
    // ---- drawing ----
    html() {
      const { t } = this;
      const { config } = this.context();
      return `<div class="dh"><i>${MOSQUE}</i><span>${esc(t("mosque.title"))}</span>${closeButton(t)}</div>
      ${config.ramadan ? this._tabs(config) : ""}
      ${saveError(this.error, t)}
      <div class="rws">${this.rows().map((row) => this._row(row)).join("")}</div>
      ${WITH_NOTE.includes(this.tab) ? `<p class="rest">${esc(t(`mosque.rest.${this.tab}`))}</p>` : ""}`;
    }
    _tabs(config) {
      const { t } = this;
      const labels2 = {
        normal: t("mosque.normal"),
        ramadan: monthName(RAMADAN5, config.spelling, t),
        eid: t("eid.short")
      };
      const buttons = Object.entries(labels2).map(
        ([tab, label]) => pressButton(label, { action: "tab", value: tab, pressed: this.tab === tab })
      );
      return `<div class="md tabs" role="group" aria-label="${esc(t("mosque.days"))}">${buttons.join("")}</div>`;
    }
    _row(row) {
      const { t } = this;
      const value = this.valueOf(row);
      const isAfter = isAfterStart(value);
      const timeOnly = row.isEid || row.key === "jummah" && !isAfter;
      const name = esc(row.name);
      const step = (direction, sign, label, disabled) => `<button type="button" data-do="step" data-k="${row.key}" data-v="${direction}" aria-label="${esc(t(label, { name: row.name }))}"${disabled ? " disabled" : ""}>${sign}</button>`;
      return `<div class="rw ${timeOnly ? "one" : ""}">
      <div><b>${name}</b><small>${esc(row.sub)}</small></div>
      ${timeOnly ? "<span></span>" : this._kinds(row, value)}
      <div class="st">${step(-1, "−", "mosque.earlier", !value)}${isAfter ? `<span>${esc(t("span.minutes", { n: value.slice(1) }))}</span>` : this._time(row, value)}${step(1, "+", "mosque.later")}</div>
      ${this._note(row)}
    </div>`;
    }
    _kinds(row, value) {
      const { t } = this;
      const isAfter = isAfterStart(value);
      const kind = (id, label, pressed) => pressButton(label, { action: "kind", key: row.key, value: id, pressed });
      return `<div class="md" role="group" aria-label="${esc(row.name)}">${kind("fixed", t("mosque.fixed"), Boolean(value) && !isAfter)}${kind("after", t("mosque.after"), isAfter)}</div>`;
    }
    // The time as text, in the clock of the card. The field of the device lies over it.
    _time(row, value) {
      const time = value ? hhmm(parseTime(value)) : "";
      return `<span class="tm"><span>${this._timeText(row, value)}</span><input type="time" data-k="${row.key}" value="${time}" aria-label="${esc(this.t("mosque.choose", { name: row.name }))}"></span>`;
    }
    _timeText(row, value) {
      return value ? this.context().clock(at(row.day, parseTime(value))) : this.t("mosque.not_set");
    }
    _note(row) {
      const { values } = this.context();
      const value = values[row.key];
      if (!value) {
        return row.usual ? `<p>${esc(this.t("mosque.same"))}</p>` : "";
      }
      if (row.isLater) {
        return "";
      }
      const hint = iqamahHint(value, row, this.context());
      if (hint.ok && (row.isEid || !hint.text)) {
        return "";
      }
      return `<p class="${hint.ok ? "" : "no"}">${esc(hint.text)}</p>`;
    }
    // ---- changes ----
    act({ do: action, k: key, v: value }) {
      if (action === "tab") {
        this.tab = value;
        this.element.scrollTop = 0;
        this.paint();
        return;
      }
      const row = this.rows().find((candidate) => candidate.key === key);
      const next = action === "kind" ? this._otherKind(row, value) : this._step(row, Number(value));
      if (next) {
        this._change(key, next);
      }
    }
    _minutes(row, value) {
      return minutesOf(iqamahHint(value, row, this.context()).at);
    }
    // The same moment, written as a time or as minutes after the start
    _otherKind(row, kind) {
      const value = this.valueOf(row);
      const isChosen = this.context().values[row.key] && kind === "after" === isAfterStart(value);
      if (isChosen) {
        return null;
      }
      const minutes = value ? this._minutes(row, value) : minutesOf(row.from) + 30;
      return kind === "after" ? afterStart(minutes - minutesOf(row.from)) : hhmm(clamp2(Math.round(minutes / STEP4) * STEP4, LAST_TIME));
    }
    // Minutes go one by one; a time goes to the next full five minutes
    _step(row, direction) {
      const value = this.valueOf(row);
      if (!value) {
        return hhmm(Math.round((minutesOf(row.from) + 30) / STEP4) * STEP4);
      }
      if (isAfterStart(value)) {
        return afterStart(Number(value.slice(1)) + direction);
      }
      const minutes = this._minutes(row, value) / STEP4;
      const next = direction > 0 ? Math.floor(minutes) + 1 : Math.ceil(minutes) - 1;
      return hhmm(clamp2(next * STEP4, LAST_TIME));
    }
    _change(key, value) {
      const saved2 = this.saving(this.save(key, value));
      this.paint();
      return saved2;
    }
    _openPicker(target) {
      if (!target.matches("input") || !target.showPicker) {
        return;
      }
      try {
        target.showPicker();
      } catch {
      }
    }
    // The picker of the device stays open while the time turns, so only the text of the row changes here
    _type(input) {
      const row = this.rows().find((candidate) => candidate.key === input.dataset.k);
      const canBeEmpty = row?.isEid || row?.usual;
      if (!row || !input.value && !canBeEmpty) {
        return;
      }
      this.saving(this.save(row.key, input.value));
      input.previousElementSibling.textContent = this._timeText(row, this.valueOf(row));
      const line2 = input.closest(".rw");
      line2.querySelectorAll("p").forEach((note) => note.remove());
      line2.insertAdjacentHTML("beforeend", this._note(row));
    }
  };
  var openPanel = (root, context, save) => Dialog.isOpen(root) ? null : new IqamahPanel(root, context, save).open();

  // src/cards/prayer/prayer.css
  var prayer_default = 'ha-card {\n  --z: 1;\n  --accent: #5cb868;\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n  gap: calc(12px * var(--z));\n  height: 100%;\n  position: relative;\n  overflow: hidden;\n  padding: calc(15px * var(--z)) calc(17px * var(--z));\n  background: var(--c-card);\n  color: var(--c-ink);\n  border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--c-line));\n  border-radius: var(--ha-card-border-radius, 12px);\n  box-shadow: var(--ha-card-box-shadow, none);\n  font-family: var(\n    --ha-font-family-body,\n    var(--paper-font-body1_-_font-family, Roboto, system-ui, sans-serif)\n  );\n  font-size: 14px;\n  line-height: 1.35;\n  font-variant-numeric: tabular-nums;\n  container: card/inline-size;\n  cursor: pointer;\n}\nha-card > * {\n  position: relative;\n  flex: none;\n}\nha-card.compact {\n  --z: 0.86;\n}\nha-card.large {\n  --z: 1.28;\n}\n.z {\n  display: flex;\n  flex-direction: column;\n  justify-content: space-between;\n  flex: 1 1 auto;\n  max-height: calc(350px * var(--z));\n  gap: calc(12px * var(--z));\n}\n@container card (min-width:480px) {\n  .auto {\n    --z: 1.16;\n  }\n}\n@container card (max-width:290px) {\n  .auto {\n    --z: 0.9;\n  }\n  .z {\n    margin-inline: -7px;\n  }\n  .z .top {\n    gap: 5px;\n  }\n  .bx {\n    letter-spacing: -0.02em;\n  }\n  .compact .z {\n    margin-inline: -9px;\n  }\n  .compact .ps {\n    gap: 2px;\n  }\n  .z .ps {\n    gap: 3px;\n  }\n  .bx .ms {\n    display: none;\n  }\n}\nh3 {\n  margin: 0;\n  font-size: max(13px, calc(15px * var(--z)));\n  font-weight: 600;\n  line-height: 1.3;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.top {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  height: calc(72px * var(--z));\n}\n.say {\n  flex: 1 1 auto;\n  min-width: 0;\n  white-space: nowrap;\n}\n.ln {\n  display: flex;\n  align-items: center;\n  gap: 7px;\n  height: 22px;\n  font-size: max(12px, calc(13px * var(--z)));\n  color: var(--c-dim);\n}\n.ln > * {\n  flex: none;\n}\n.ln > .t,\n.ln > .iq,\n.ln > .told {\n  flex: 0 1 auto;\n  min-width: 0;\n  display: flex;\n  align-items: center;\n}\n.ln > .t {\n  display: block;\n}\n.ln .t {\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.nm {\n  font-size: calc(29px * var(--z));\n  font-weight: 600;\n  letter-spacing: -0.01em;\n  line-height: 1.18;\n  height: calc(35px * var(--z));\n  display: flex;\n  align-items: baseline;\n}\n.nm small {\n  font-size: calc(16px * var(--z));\n  font-weight: 500;\n  letter-spacing: 0;\n  color: var(--c-dim);\n  margin-inline-start: 0.4em;\n}\n.nm.s1 {\n  font-size: calc(24px * var(--z));\n}\n.nm.s2 {\n  font-size: calc(20px * var(--z));\n}\n.nm.s2 small {\n  font-size: calc(13px * var(--z));\n}\n.ln.s {\n  font-size: 11px;\n  gap: 4px;\n}\n.ln.s .tag {\n  font-size: 11px;\n  padding: 0 6px;\n}\n.nm.s4 {\n  font-size: 14.5px;\n}\n.nm.s4 small {\n  font-size: 11px;\n  margin-inline-start: 0.3em;\n}\n.nm.s3 {\n  font-size: 16px;\n}\n.nm.s3 small {\n  font-size: 12px;\n}\n.stop .nm,\n.stop .ln {\n  color: var(--amber);\n}\n.late .ln {\n  color: var(--amber);\n}\n.iq {\n  color: var(--teal);\n  font-weight: 600;\n}\n.iq.no {\n  color: var(--amber);\n}\nbutton.iq {\n  position: relative;\n  white-space: nowrap;\n}\nbutton.iq::after {\n  content: "";\n  position: absolute;\n  inset: -11px -6px;\n}\n.ms {\n  flex: none;\n  width: 12px;\n  height: 12px;\n  vertical-align: -1.5px;\n  margin-inline-end: 4px;\n}\n.tag {\n  padding: 0 9px;\n  border-radius: 7px;\n  background: var(--eidb);\n  color: var(--eid);\n  font-size: 12px;\n  line-height: 20px;\n  font-weight: 600;\n}\n.ln.s .ms {\n  display: none;\n}\n.ln.s .told button {\n  margin-inline-start: 1px;\n}\n.hj {\n  flex: none;\n  min-width: calc(70px * var(--z));\n  padding: calc(6px * var(--z)) 9px;\n  border-radius: 12px;\n  background: color-mix(in srgb, #4db6ac 22%, transparent);\n  color: var(--teal2);\n  text-align: center;\n  line-height: 1.2;\n  font-size: max(11px, calc(12px * var(--z)));\n  font-weight: 600;\n}\n.hj b {\n  display: block;\n  font-size: calc(27px * var(--z));\n  font-weight: 600;\n  line-height: 1.05;\n}\n.hj small {\n  display: block;\n  font-size: max(11px, calc(11px * var(--z)));\n  font-weight: 400;\n}\n.fasting .hj {\n  background: color-mix(in srgb, #9575cd 26%, transparent);\n  color: var(--fast);\n}\n.bl {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n.bar {\n  height: 7px;\n  border-radius: 9px;\n  background: var(--c-tile);\n  overflow: hidden;\n}\n.bar i {\n  display: block;\n  height: 100%;\n  border-radius: 9px;\n  background: var(--accent);\n}\n.stop .bar i,\n.late .bar i {\n  background: #eda63a;\n}\n.bar.fst i.fst {\n  background: #9575cd;\n}\n.un {\n  display: flex;\n  justify-content: space-between;\n  gap: 10px;\n  height: max(18px, calc(19px * var(--z)));\n  font-size: max(12px, calc(13px * var(--z)));\n  color: var(--c-dim);\n  white-space: nowrap;\n}\n.un em {\n  font-style: normal;\n  font-weight: 500;\n  color: var(--green);\n}\n.un em.fst {\n  color: var(--fast);\n  font-weight: 600;\n}\n.stop .un em:not(.fst),\n.late .un em:not(.fst) {\n  color: var(--amber);\n}\n.ps {\n  display: grid;\n  grid-template-columns: repeat(5, minmax(0, 1fr));\n  gap: calc(6px * var(--z));\n}\n.bx {\n  position: relative;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  padding: calc(7px * var(--z)) 1px;\n  border-radius: 10px;\n  background: var(--c-tile);\n  font-size: max(11px, min(calc(12px * var(--z)), 3.8cqi));\n  color: var(--c-dim);\n  white-space: nowrap;\n}\n.bx > .go {\n  position: absolute;\n  inset: 0;\n  border-radius: inherit;\n}\n.bx b {\n  font-size: max(12.5px, min(calc(14px * var(--z)), 4.4cqi));\n  font-weight: 600;\n  color: var(--c-ink);\n}\n.bx .iq {\n  font-size: max(11px, min(calc(11.5px * var(--z)), 3.6cqi));\n  display: flex;\n  align-items: center;\n}\n.bx button.iq::after {\n  inset: -3px -2px -5px;\n}\n.bx .ms {\n  width: 9px;\n  height: 9px;\n  margin-inline-end: 3px;\n  vertical-align: 0;\n}\n.bx.past {\n  background: none;\n  box-shadow: inset 0 0 0 1px var(--c-line);\n}\n.bx.past b {\n  color: var(--c-dim);\n  font-weight: 500;\n}\n.bx.now {\n  background: color-mix(in srgb, #81c784 16%, transparent);\n  color: var(--green);\n}\n.bx.now b {\n  color: color-mix(in srgb, #81c784 40%, var(--c-ink));\n}\n.lt .bx.now b {\n  color: color-mix(in srgb, #2e7d32 60%, var(--c-ink));\n}\n.bx.late {\n  background: var(--amberb);\n}\n.bx.late,\n.bx.late b {\n  color: var(--amber);\n}\n.bk {\n  position: absolute !important;\n  inset: 0;\n  pointer-events: none;\n}\n.bk svg {\n  position: absolute;\n  left: 0;\n  bottom: 0;\n  width: 100%;\n  height: auto;\n  aspect-ratio: 336/62;\n  transform: scale(1.75);\n  transform-origin: 78% 100%;\n  color: color-mix(in srgb, var(--c-card) 87%, color-mix(in srgb, var(--sky) 70%, var(--c-dim)));\n}\n.adha {\n  --eid: #a9dcc0;\n  --eidb: color-mix(in srgb, #2c8a5f 32%, transparent);\n  --sky: #4bb586;\n}\n.lt.adha {\n  --eid: color-mix(in srgb, #0f5b3b 92%, var(--c-ink));\n  --eidb: color-mix(in srgb, #2c8a5f 17%, transparent);\n  --sky: #3d9a6c;\n}\n.sky .bx {\n  background: color-mix(in srgb, var(--c-ink) 7%, var(--c-card));\n  box-shadow: inset 0 0 0 1px var(--c-line);\n}\n.sky .bx.now {\n  background: color-mix(in srgb, #81c784 20%, var(--c-card));\n}\n.sky .bx.late {\n  background: var(--amberb);\n}\n.sky .bar {\n  background: color-mix(in srgb, var(--c-ink) 15%, var(--c-card));\n}\n.lo {\n  gap: calc(6px * var(--z));\n  padding-block: 8px;\n}\n.lo .z {\n  gap: 4px;\n}\n.lo .bx {\n  padding-block: 2px;\n  line-height: 1.25;\n}\n.lo .top {\n  height: calc(60px * var(--z));\n}\n.top.low.low.low {\n  height: auto;\n}\n.hide {\n  display: none !important;\n}\n.none {\n  display: grid;\n  gap: 6px;\n  cursor: default;\n  align-content: center;\n}\n.none b {\n  font-size: 16px;\n  font-weight: 600;\n}\n.none span {\n  color: var(--c-dim);\n}\n@container card (max-width:225px) {\n  .z .bx [data-s] {\n    font-size: 10px;\n  }\n}\n@container card (max-width:186px) {\n  .z .hj {\n    display: none;\n  }\n  .z .ps {\n    gap: 2px;\n  }\n  .z .bx b,\n  .z .bx .iq {\n    font-size: 11px;\n    letter-spacing: -0.03em;\n  }\n}\n\n.dh .ms {\n  width: 17px;\n  height: 17px;\n  margin: 0;\n  vertical-align: 0;\n}\n.md {\n  display: flex;\n  background: var(--c-tile);\n  border-radius: 10px;\n  padding: 2px;\n}\n.md button {\n  padding: 9px 10px;\n  border-radius: 8px;\n  color: var(--c-dim);\n  font-size: 13px;\n  font-weight: 500;\n  white-space: nowrap;\n}\n.md [aria-pressed="true"] {\n  background: color-mix(in srgb, var(--c-ink) 14%, var(--c-card));\n  color: var(--c-ink);\n}\n.lt .md [aria-pressed="true"] {\n  background: var(--c-card);\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);\n}\n.tabs button {\n  flex: 1;\n}\n.rw {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) auto auto;\n  gap: 3px 12px;\n  align-items: center;\n  padding: 6px 0;\n  border-top: 1px solid var(--c-line);\n}\n.rw:first-child {\n  border-top: 0;\n}\n.rw b {\n  display: block;\n  font-weight: 600;\n}\n.rw small {\n  display: block;\n  font-size: 11.5px;\n  color: var(--c-dim);\n}\n.rw p {\n  grid-column: 1/-1;\n}\n.rest {\n  padding-top: 10px;\n  border-top: 1px solid var(--c-line);\n}\n.st {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  white-space: nowrap;\n}\n.st button {\n  width: 42px;\n  height: 40px;\n  border-radius: 11px;\n  background: color-mix(in srgb, #4db6ac 22%, transparent);\n  color: var(--teal2);\n  font-size: 20px;\n  line-height: 1;\n}\n.st button:disabled {\n  opacity: 0.35;\n  cursor: default;\n}\n.lt .st button:disabled {\n  opacity: 0.72;\n}\n.st > span {\n  min-width: 84px;\n  text-align: center;\n  font-weight: 600;\n}\n.tm {\n  position: relative;\n  height: 40px;\n  display: grid;\n  place-items: center;\n  border-radius: 11px;\n  background: var(--c-tile);\n  box-shadow: inset 0 0 0 1px var(--c-line);\n}\n.tm:focus-within {\n  box-shadow: inset 0 0 0 2px var(--c-link);\n}\n.tm input {\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  height: 100%;\n  margin: 0;\n  padding: 0 4px;\n  border: 0;\n  border-radius: inherit;\n  background: var(--c-card);\n  color: var(--c-ink);\n  font: inherit;\n  font-size: 16px;\n  text-align: center;\n  opacity: 0;\n  cursor: pointer;\n  color-scheme: dark;\n  -webkit-appearance: none;\n  appearance: none;\n}\n.lt .tm input {\n  color-scheme: light;\n}\n.tm input::-webkit-calendar-picker-indicator {\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  height: 100%;\n  margin: 0;\n  padding: 0;\n  opacity: 0;\n  cursor: pointer;\n}\n@media (max-width: 480px) {\n  .rw {\n    grid-template-columns: minmax(0, 1fr) auto;\n  }\n  .rw .md {\n    grid-row: 2;\n    grid-column: 1;\n    justify-self: start;\n  }\n  .rw .st {\n    grid-row: 1/3;\n    grid-column: 2;\n  }\n  .rw.one .st {\n    grid-row: 1;\n  }\n  .st button {\n    width: 44px;\n    height: 44px;\n  }\n}\n@media (max-width: 350px) {\n  .rw {\n    column-gap: 6px;\n  }\n  .st {\n    gap: 2px;\n  }\n  .st button {\n    width: 38px;\n  }\n  .st > span {\n    min-width: 76px;\n  }\n  .md button {\n    padding-inline: 7px;\n  }\n}\n\n/* Urdu */\n:lang(ur) {\n  --letters: "Noto Naskh Arabic", "Geeza Pro", "SF Arabic", "Segoe UI", Roboto, system-ui, sans-serif;\n}\nha-card:lang(ur),\ndialog:lang(ur) {\n  --numbers: Roboto, system-ui, sans-serif;\n  font-family: var(--letters);\n}\nha-card:lang(ur) :is(.hj b, .hj small, .bx b, .bx .iq) {\n  font-family: var(--numbers);\n}\n/* the word "check" in the place of a time: simple letters, because its line is low */\nha-card:lang(ur) .bx .iq.no {\n  font-family: var(--letters);\n}\nha-card:lang(ur) .nm {\n  letter-spacing: 0;\n}\n/* room for the marks over and under the letters, which would be cut */\nha-card:lang(ur) .ln .t {\n  padding-block: 8px;\n  margin-block: -8px;\n}\n\n/* Nastaliq: its words fall from the upper right to the lower left, so every line needs more height */\nha-card.nastaliq {\n  --nastaliq: "Noto Nastaliq Urdu", "Jameel Noori Nastaleeq", "Urdu Typesetting", var(--letters);\n  font-family: var(--nastaliq);\n}\nha-card.nastaliq .z {\n  gap: calc(9px * var(--z));\n}\nha-card.nastaliq .top {\n  height: calc(84px * var(--z));\n}\nha-card.nastaliq .ln {\n  height: calc(30px * var(--z));\n  line-height: calc(30px * var(--z));\n}\nha-card.nastaliq .ln .t {\n  padding-block: 12px;\n  margin-block: -12px;\n}\nha-card.nastaliq .nm {\n  height: calc(52px * var(--z));\n  line-height: calc(46px * var(--z));\n  font-size: calc(24px * var(--z));\n}\nha-card.nastaliq .nm small {\n  font-size: calc(14.5px * var(--z));\n}\nha-card.nastaliq .nm.s1 {\n  font-size: calc(21px * var(--z));\n}\nha-card.nastaliq .nm:is(.s2, .s3, .s4) {\n  font-size: calc(18px * var(--z));\n}\nha-card.nastaliq .nm:is(.s2, .s3, .s4) small {\n  font-size: calc(12.5px * var(--z));\n}\nha-card.nastaliq .tag {\n  line-height: 26px;\n}\nha-card.nastaliq .bl {\n  gap: 4px;\n}\nha-card.nastaliq .un {\n  height: calc(31px * var(--z));\n  line-height: calc(31px * var(--z));\n  font-size: max(11.5px, calc(12.5px * var(--z)));\n}\nha-card.nastaliq .hj span {\n  position: relative; /* fit.js puts it in the middle */\n}\nha-card.nastaliq .hj {\n  line-height: calc(24px * var(--z));\n  padding-block: calc(5px * var(--z));\n}\nha-card.nastaliq .hj :is(b, small) {\n  line-height: 1.05;\n}\nha-card.nastaliq .bx {\n  padding-block: calc(3px * var(--z)) calc(7px * var(--z));\n}\nha-card.nastaliq .bx > span:first-of-type {\n  line-height: calc(29px * var(--z));\n}\nha-card.nastaliq .bx :is(b, .iq) {\n  line-height: 1.35;\n}\n/* "No prayer" begins with a high letter */\nha-card.nastaliq.stop .nm {\n  font-size: calc(20.5px * var(--z));\n}\nha-card.nastaliq.stop .ln {\n  position: relative;\n  top: calc(-4px * var(--z));\n}\ndialog.nastaliq :is(.dh span, .st > span, .tm > span, .dn, .md button, .rw b, .rw small, p) {\n  font-family: "Noto Nastaliq Urdu", "Jameel Noori Nastaleeq", "Urdu Typesetting", var(--letters);\n  line-height: 2;\n}\ndialog.nastaliq :is(.dn, .md button) {\n  padding-block: 3px;\n}\n';

  // src/cards/prayer/looks.css
  var looks_default = '/* The looks of the prayer card. Without one of these classes it has a bar and five boxes (prayer.css). */\nha-card:not(.look-bar) .z {\n  max-height: calc(430px * var(--z));\n}\n.festive {\n  --accent: var(--sky);\n}\n\n/* The Hijri date on one line */\n.hj.chip {\n  align-self: flex-start;\n  display: flex;\n  gap: 0.35em;\n  min-width: 0;\n  padding: 3px 9px;\n  border-radius: 8px;\n  line-height: 1.4;\n}\n.hj.chip b {\n  font-size: inherit;\n  line-height: inherit;\n}\n.hj.chip small {\n  display: none;\n}\n\n/* The prayers under each other: always in the ring and the table, and in every other look when the card is narrow.\n   fit.js sets the class, and takes it away in a box that is too low. */\n.list {\n  --row: 26px;\n}\n.list .ps {\n  display: flex;\n  flex-direction: column;\n  gap: 0;\n  flex: 1 0 calc(var(--row) * 5 * var(--z));\n  min-height: 0;\n}\n.list .bx {\n  flex: 1 1 0;\n  min-height: 0;\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) auto minmax(3.6em, auto);\n  gap: 8px;\n  padding: 0 8px;\n  border-radius: 8px;\n  font-size: max(12.5px, calc(13.5px * var(--z)));\n  line-height: 1.3;\n}\n.list .bx:not(.now, .late) {\n  background: none;\n  box-shadow: none;\n}\n.list .bx > span:first-of-type {\n  justify-self: start;\n  color: var(--c-ink);\n}\n.list .bx.past > span:first-of-type {\n  color: inherit;\n}\n.list .bx b {\n  font-size: inherit;\n}\nha-card.list .z .bx :is([data-s], b, .iq) {\n  font-size: inherit;\n  letter-spacing: inherit;\n}\n.list .bx > .iq {\n  justify-content: flex-end;\n}\n.list .bx button.iq::after {\n  inset: -2px -8px;\n}\n.festive .bx.now {\n  background: color-mix(in srgb, var(--accent) 22%, transparent);\n}\n.festive .bx.now,\n.festive .bx.now > span:first-of-type,\n.festive .bx.now b {\n  color: var(--eid);\n}\n.festive:not(.stop, .late) .bar:not(.fst) i {\n  background: var(--accent);\n}\n\n/* ---- the path of the sun ---- */\n.sun {\n  position: relative;\n  height: calc(80px * var(--z));\n}\n.sun svg {\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  height: 100%;\n  fill: none;\n  overflow: visible;\n}\n[dir="rtl"] .sun svg {\n  transform: scaleX(-1);\n}\n.sun path {\n  stroke-width: 2;\n  vector-effect: non-scaling-stroke;\n  stroke: color-mix(in srgb, var(--c-ink) 22%, transparent);\n}\n.sun .day {\n  stroke: #f0a92b;\n}\n.sun .horizon {\n  stroke-width: 1;\n}\n.sun i {\n  --size: 11px;\n  position: absolute;\n  width: var(--size);\n  height: var(--size);\n  margin: calc(var(--size) / -2);\n  border-radius: 50%;\n}\n.sun .dot {\n  background: var(--c-card);\n  border: 2px solid var(--c-dim);\n}\n.sun .dot.past {\n  opacity: 0.75;\n}\n.sun .dot.now {\n  background: var(--accent);\n  border-color: var(--accent);\n}\n.sun .dot.late {\n  background: #eda63a;\n  border-color: #eda63a;\n}\n.sun .dot.eid {\n  background: var(--sky);\n  border-color: var(--sky);\n}\n.sun .orb {\n  --size: 17px;\n  background: #f6b73c;\n  box-shadow: 0 0 0 5px color-mix(in srgb, #f6b73c 28%, transparent);\n}\n.sun .orb.moon {\n  background: #8c9fd8;\n  box-shadow: 0 0 0 5px color-mix(in srgb, #8c9fd8 28%, transparent);\n}\n.look-sun:not(.list) .bx:not(.now, .late) {\n  background: none;\n  box-shadow: none;\n}\n\n/* ---- the line of the day ---- */\n.look-line {\n  --hue-fajr: #6f8fe8;\n  --hue-dhuhr: #f0b93a;\n  --hue-asr: #ef8f4a;\n  --hue-maghrib: #d9688a;\n  --hue-isha: #6a63c9;\n}\n.p-fajr {\n  --hue: var(--hue-fajr);\n}\n.p-dhuhr {\n  --hue: var(--hue-dhuhr);\n}\n.p-asr {\n  --hue: var(--hue-asr);\n}\n.p-maghrib {\n  --hue: var(--hue-maghrib);\n}\n.p-isha {\n  --hue: var(--hue-isha);\n}\n.p-eid {\n  --hue: var(--sky);\n}\n.strip {\n  --label: 64px;\n  position: relative;\n}\n.strip span {\n  position: relative;\n  display: block;\n  width: var(--label);\n  height: 17px;\n  inset-inline-start: clamp(0px, calc(var(--at) - var(--label) / 2), calc(100% - var(--label)));\n  text-align: center;\n  font-size: 12px;\n  font-weight: 600;\n  line-height: 14px;\n}\n.strip div {\n  position: relative;\n  height: calc(12px * var(--z));\n  border-radius: 5px;\n  background: var(--c-tile);\n  overflow: hidden;\n}\n.strip div i {\n  position: absolute;\n  inset-block: 0;\n  border-radius: 3px;\n  background: var(--hue);\n  background-clip: content-box;\n  padding-inline: 1px;\n  opacity: 0.4;\n}\n.strip div .on {\n  opacity: 1;\n}\n.strip .mark {\n  position: absolute;\n  inset-inline-start: var(--at);\n  top: 14px;\n  bottom: -3px;\n  width: 3px;\n  margin-inline-start: -1.5px;\n  border-radius: 2px;\n  background: var(--c-ink);\n  box-shadow: 0 0 0 1px var(--c-card);\n}\n.look-line:not(.list) .bx {\n  border-top: 3px solid var(--hue);\n  border-radius: 4px 4px 10px 10px;\n}\n.look-line.list .bx > span:first-of-type::before {\n  content: "";\n  display: inline-block;\n  width: 8px;\n  height: 8px;\n  margin-inline-end: 7px;\n  border-radius: 3px;\n  background: var(--hue);\n}\n.look-line .bx.now {\n  background: color-mix(in srgb, var(--hue) 24%, transparent);\n}\n.look-line .bx.now,\n.look-line .bx.now > span:first-of-type,\n.look-line .bx.now b {\n  color: var(--c-ink);\n}\n\n/* ---- the ring ---- */\n.rg {\n  display: flex;\n  align-items: center;\n  gap: calc(14px * var(--z));\n  flex: 1 0 auto;\n}\n.look-ring:not(.plain) .top {\n  height: 24px;\n}\n.look-ring:not(.plain) .nm,\n.look-ring.plain :is(.dial, .note) {\n  display: none;\n}\n.look-ring .rg .ps {\n  align-self: stretch;\n}\n.look-ring.list .rg .ps {\n  flex: 1 1 0;\n  min-height: calc(var(--row) * 5 * var(--z));\n}\n.look-ring.narrow.list .rg {\n  flex-direction: column;\n}\n.look-ring.narrow.list .rg .ps {\n  flex: 1 0 auto;\n}\n.look-ring.plain .rg .ps {\n  flex: 1;\n}\n.dial {\n  position: relative;\n  flex: none;\n  width: calc(130px * var(--z));\n  aspect-ratio: 1;\n  margin-inline: auto;\n}\n.dial svg {\n  display: block;\n  fill: none;\n  transform: rotate(-90deg);\n}\n.dial .track {\n  stroke: var(--c-tile);\n}\n.dial .rest {\n  stroke: var(--accent);\n  stroke-linecap: round;\n}\n.stop .dial .rest,\n.late .dial .rest {\n  stroke: #eda63a;\n}\n.dial .rest.fst {\n  stroke: #9575cd;\n}\n.dial div {\n  position: absolute;\n  inset: 0;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  line-height: 1.25;\n  white-space: nowrap;\n}\n.dial div > * {\n  width: max-content;\n}\n.dial span {\n  font-size: calc(14.5px * var(--z));\n  font-weight: 600;\n}\n.dial:lang(ur) span {\n  margin-bottom: 3px; /* its letters go lower */\n}\n.dial b {\n  font-size: calc(23px * var(--z));\n  font-weight: 600;\n}\n.dial small {\n  font-size: calc(12px * var(--z));\n  color: var(--c-dim);\n}\n.un.note {\n  justify-content: center;\n}\n.eid-morning .un.note {\n  color: var(--eid);\n  font-weight: 600;\n}\n.un.note span {\n  flex: none;\n}\n\n/* ---- the table ---- */\n.look-table:not(.plain) .top {\n  height: calc(56px * var(--z));\n}\n.look-table .nm:not(.s1, .s2, .s3, .s4) {\n  font-size: calc(23px * var(--z));\n}\n.look-table .nm {\n  height: calc(30px * var(--z));\n}\n.look-table.list .ps {\n  flex-basis: calc((18px + var(--row) * 5) * var(--z));\n}\n.look-table.list :is(.bx, .hd) {\n  display: grid;\n  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1fr);\n  gap: 6px;\n  padding: 0 8px;\n}\n.look-table.list .ps.two :is(.bx, .hd) {\n  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);\n}\n.look-table .hd {\n  flex: 0 0 calc(18px * var(--z));\n  align-items: center;\n  font-size: max(11px, calc(12px * var(--z)));\n  line-height: 1.2;\n  color: var(--c-dim);\n}\n.look-table.list .bx {\n  border-top: 1px solid var(--c-line);\n  border-radius: 0;\n}\n.look-table.list .bx:is(.now, .late) {\n  border-color: transparent;\n  border-radius: 8px;\n}\n.look-table.list .bx > :is(b, .iq),\n.look-table .hd span + span {\n  justify-self: end;\n}\n.look-table.plain :is(.hd, .eid-row) {\n  display: none;\n}\n\n/* ---- the sky ---- */\n.look-sky {\n  --sky-top: #1f5a92;\n  --sky-low: #346f9f;\n  --orb: #ffe08a;\n}\n.sky-fajr {\n  --sky-top: #26345f;\n  --sky-low: #97605a;\n  --orb: #ffe0a8;\n}\n.sky-sunrise {\n  --sky-top: #3d5a93;\n  --sky-low: #955c37;\n  --orb: #ffd98a;\n}\n.sky-asr {\n  --sky-top: #33678f;\n  --sky-low: #8d6a34;\n  --orb: #ffd166;\n}\n.sky-maghrib {\n  --sky-top: #45397a;\n  --sky-low: #a94f40;\n  --orb: #ffb066;\n}\n.sky-isha {\n  --sky-top: #0d1430;\n  --sky-low: #2b3768;\n  --orb: #dfe6ff;\n}\n.look-sky.eid-morning {\n  --sky-top: #64438a;\n  --sky-low: #a35f35;\n  --orb: #ffe6b0;\n}\n.look-sky .heaven {\n  overflow: hidden;\n  background: linear-gradient(var(--sky-top), var(--sky-low) 78%);\n}\n.heaven .orb {\n  position: absolute;\n  inset-inline-end: calc(36px * var(--z)); /* under the date, where no text comes */\n  top: calc(52px * var(--z));\n  width: calc(30px * var(--z));\n  height: calc(30px * var(--z));\n  border-radius: 50%;\n  background: var(--orb);\n  box-shadow: 0 0 0 8px color-mix(in srgb, var(--orb) 26%, transparent);\n}\n.heaven .hills {\n  height: 46%;\n  aspect-ratio: auto;\n  transform: none;\n  color: #0b1424;\n  fill: currentColor;\n}\n.look-sky.sky .bk:not(.heaven) svg {\n  color: #0b1424;\n  opacity: 0.4;\n}\n/* White text in both themes. The card itself keeps its own colour, which tells the theme. */\n.look-sky .z {\n  --c-ink: #fff;\n  --c-dim: rgba(255, 255, 255, 0.92);\n  --c-tile: rgba(0, 0, 0, 0.28);\n  --c-line: rgba(255, 255, 255, 0.28);\n  --teal: #fff;\n  --teal2: #fff;\n  --green: #fff;\n  --amber: #ffe9bd;\n  --fast: #fff;\n  --eid: #fff;\n  --eidb: rgba(0, 0, 0, 0.3);\n  color: #fff;\n}\n.look-sky .hj.hj {\n  background: rgba(0, 0, 0, 0.3);\n}\n.look-sky .bar.bar {\n  background: rgba(0, 0, 0, 0.35);\n}\n.look-sky.look-sky .z .bar i {\n  background: #fff;\n}\n.look-sky .ps .bx {\n  background: rgba(0, 0, 0, 0.34);\n  box-shadow: none;\n}\n.look-sky .ps .bx:is(.now, .late),\n.look-sky .ps .bx:is(.now, .late) :is(span, b, .iq) {\n  color: #1b1c1e;\n}\n.look-sky .ps .bx.now {\n  background: #fff;\n}\n.look-sky .ps .bx.late {\n  background: #ffe2a3;\n}\n.look-sky.list .ps {\n  padding: 4px;\n  border-radius: 12px;\n  background: rgba(0, 0, 0, 0.34);\n}\n.look-sky.list .ps .bx:not(.now, .late) {\n  background: none;\n}\n\n/* ---- Nastaliq needs higher lines; in the small room of the ring the letters are simple ---- */\n.nastaliq.list {\n  --row: 35px;\n}\nha-card.nastaliq.look-ring:not(.plain) .top {\n  height: calc(34px * var(--z));\n}\nha-card.nastaliq.look-table:not(.plain) .top {\n  height: calc(84px * var(--z));\n}\nha-card.nastaliq.look-table .nm {\n  height: calc(52px * var(--z));\n  font-size: calc(22px * var(--z));\n}\nha-card.nastaliq .hj.chip {\n  padding-block: 0;\n}\nha-card.nastaliq .hj.chip :is(b, span) {\n  position: static;\n  line-height: inherit;\n}\nha-card.nastaliq.list .bx {\n  padding-block: 0;\n}\nha-card.nastaliq.list .bx > span:first-of-type {\n  line-height: 26px;\n}\n.nastaliq.look-table.list {\n  --row: 40px;\n}\n.nastaliq .strip span,\n.nastaliq .dial,\n.nastaliq .hd {\n  font-family: var(--letters);\n}\n';

  // src/cards/prayer/looks/line.js
  var DAY_MINUTES6 = 1440;
  var EID_MINUTES = 30;
  var share = (minutes) => `${(minutes / DAY_MINUTES6 * 100).toFixed(2)}%`;
  var stretch = (name, from, to) => {
    if (to < from) {
      return stretch(name, from, DAY_MINUTES6) + stretch(name, 0, to);
    }
    return `<i class="${name}" style="inset-inline-start:${share(from)};width:${share(to - from)}"></i>`;
  };
  var prayerStretch = ({ id, from, to }, isNow) => stretch(`p-${id} ${isNow ? "on" : ""}`, minutesOf(from), minutesOf(to));
  var eidStretch = ({ eidWait }) => {
    if (!eidWait) {
      return "";
    }
    const start = minutesOf(eidWait);
    return stretch("p-eid on", start, start + EID_MINUTES);
  };
  var stripView = (model, { clock, t }) => {
    const now = share(minutesOf(model.now));
    const prayers = model.prayers.map((prayer, index) => prayerStretch(prayer, index === model.cur)).join("");
    return `<div class="strip" role="img" aria-label="${progressLabel(model, t)}" style="--at:${now}">
    <span>${clock(model.now, true)}</span>
    <div>${prayers}${eidStretch(model)}</div>
    <i class="mark"></i>
  </div>`;
  };
  var lineLook = (model, options) => ({
    top: topView(model, options),
    progress: `<div class="bl">${stripView(model, options)}${underView(model)}</div>`,
    prayers: `<div class="ps">${boxesView(model, options)}</div>`
  });

  // src/cards/prayer/looks/ring.js
  var SIZE2 = 128;
  var WIDTH3 = 9;
  var RADIUS2 = (SIZE2 - WIDTH3) / 2 - 1;
  var LENGTH3 = 2 * Math.PI * RADIUS2;
  var circle2 = (name, dashes2 = "") => `<circle class="${name}" cx="${SIZE2 / 2}" cy="${SIZE2 / 2}" r="${RADIUS2}" stroke-width="${WIDTH3}"${dashes2}/>`;
  var dialView = (model, { t }) => {
    const { title, left, note } = model.dial;
    const rest = LENGTH3 * (1 - model.bar.value / 100);
    return `<div class="dial" role="img" aria-label="${progressLabel(model, t)}">
    <svg viewBox="0 0 ${SIZE2} ${SIZE2}" aria-hidden="true">
      ${circle2("track")}${circle2(model.bar.fast ? "rest fst" : "rest", ` stroke-dasharray="${rest.toFixed(1)} ${LENGTH3.toFixed(1)}"`)}
    </svg>
    <div><span>${esc(title)}</span><b>${esc(left)}</b><small>${esc(note)}</small></div>
  </div>`;
  };
  var ringLook = (model, options) => {
    const { under, eidWait, big } = model;
    const note = eidWait ? { text: big.name } : under;
    const list = options.config.prayer_row ? `<div class="ps">${boxesView(model, options)}</div>` : "";
    return {
      top: `${topView(model, options, "chip")}<div class="rg">${dialView(model, options)}${list}</div>`,
      progress: `<div class="un note">${shortable("span", "", note.text, note.short)}</div>`,
      prayers: ""
    };
  };

  // src/cards/prayer/looks/sky.js
  var HILLS = `<svg class="hills" viewBox="0 0 376 112" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 40C70 14 130 30 200 36S320 14 376 30V112H0z" opacity=".28"/>
  <path d="M0 62C90 40 170 66 250 54s90-6 126-2v60H0z" opacity=".34"/>
</svg>`;
  var skyBackground = (hasSkyline) => `<div class="bk heaven"><i class="orb"></i>${hasSkyline ? "" : HILLS}</div>`;

  // src/cards/prayer/looks/sun.js
  var LAST_MINUTE = 1439;
  var EDGE2 = 1.5;
  var NIGHT_PRAYER = 1.3;
  var SPREAD = 31;
  var HORIZON2 = 70;
  var RISE = 58;
  var NIGHT_DEPTH = 0.42;
  var heightAt = (place) => {
    const height = Math.cos(place * Math.PI / 2);
    return HORIZON2 - RISE * (height < 0 ? height * NIGHT_DEPTH : height);
  };
  var pointAt = (place) => ({ x: 50 + place * SPREAD, y: heightAt(place) });
  var between3 = (minute, [fromMinute, from], [toMinute, to]) => from + (to - from) * (minute - fromMinute) / Math.max(1, toMinute - fromMinute);
  var pathOf2 = ({ fajr, sunrise, maghrib, isha }) => {
    const [rise, set] = [sunrise, maghrib].map(minutesOf);
    const outside = (minute) => Math.min(NIGHT_PRAYER, Math.abs((minute - rise) / (set - rise) * 2 - 1));
    const dawn = minutesOf(fajr);
    const night = minutesOf(isha) < set ? LAST_MINUTE : minutesOf(isha);
    const stops = [
      [0, -EDGE2],
      [dawn, -outside(dawn)],
      [rise, -1],
      [set, 1],
      [night, outside(night)],
      [LAST_MINUTE, EDGE2]
    ];
    return (minute) => {
      const next = Math.max(
        1,
        stops.findIndex(([start]) => minute <= start)
      );
      return between3(minute, stops[next - 1], stops[next]);
    };
  };
  var curve = (from, to) => {
    const steps2 = 40;
    const points = Array.from({ length: steps2 + 1 }, (_, step) => {
      const { x, y: y2 } = pointAt(from + (to - from) * step / steps2);
      return `${x.toFixed(1)} ${y2.toFixed(1)}`;
    });
    return `M${points.join("L")}`;
  };
  var PATH = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
  <path class="night" d="${curve(-EDGE2, EDGE2)}"/>
  <path class="day" d="${curve(-1, 1)}"/>
  <path class="horizon" d="M0 ${HORIZON2}H100"/>
</svg>`;
  var dot = (name, place) => {
    const { x, y: y2 } = pointAt(place);
    return `<i class="${name}" style="inset-inline-start:${x.toFixed(1)}%;top:${y2.toFixed(1)}%"></i>`;
  };
  var sunView = (model, { t }) => {
    const placeOf2 = pathOf2(model.starts);
    const now = minutesOf(model.now);
    const isDay = model.now >= model.starts.sunrise && model.now < model.starts.maghrib;
    const prayers = model.boxes.map(({ time, state }) => dot(`dot ${state}`, placeOf2(minutesOf(time))));
    const eid = model.eidWait ? dot("dot eid", placeOf2(minutesOf(model.eidWait))) : "";
    return `<div class="sun" role="img" aria-label="${progressLabel(model, t)}">
    ${PATH}${prayers.join("")}${eid}${dot(isDay ? "orb" : "orb moon", placeOf2(now))}
  </div>`;
  };
  var sunLook = (model, options) => ({
    top: topView(model, options, "chip"),
    progress: `<div class="bl">${sunView(model, options)}${underView(model)}</div>`,
    prayers: `<div class="ps">${boxesView(model, options)}</div>`
  });

  // src/cards/prayer/looks/table.js
  var headView2 = ({ config, t }) => `<div class="hd"><span></span><span>${t("table.begins")}</span>${config.iqamah ? `<span>${t("table.iqamah")}</span>` : ""}</div>`;
  var eidRow = ({ eidWait }, { config, clock, t }) => {
    if (!eidWait) {
      return "";
    }
    const time = clock(eidWait);
    const cells = config.iqamah ? `<b></b><span class="iq">${MOSQUE}${time}</span>` : `<b>${time}</b>`;
    return `<div class="bx now eid-row"><span>${esc(t("eid_prayer"))}</span>${cells}</div>`;
  };
  var tableLook = (model, options) => {
    const rows = boxesView(model, { ...options, hasFullTimes: true });
    return {
      top: topView(model, options, "chip"),
      progress: underView(model),
      prayers: `<div class="ps ${options.config.iqamah ? "" : "two"}">${headView2(options)}${eidRow(model, options)}${rows}</div>`
    };
  };

  // src/cards/prayer/skyline.js
  var dome = (x, width, ground2) => {
    const half = width / 2;
    const base = ground2 - width * 0.42;
    const shoulder = ground2 - width * 0.85;
    const neck = ground2 - width * 0.95;
    const tip = ground2 - width * 1.28;
    return `<path d="M${x - half} ${ground2}V${base}C${x - width * 0.62} ${shoulder} ${x - width * 0.12} ${neck} ${x} ${tip}C${x + width * 0.12} ${neck} ${x + width * 0.62} ${shoulder} ${x + half} ${base}V${ground2}z"/>`;
  };
  var minaret = (x, height, ground2) => {
    const top = ground2 - height;
    const balcony = ground2 - height * 0.72;
    return `<path d="M${x - 4} ${ground2}V${top}H${x + 4}V${ground2}zM${x - 7} ${balcony}h14v4h-14zM${x - 5.5} ${top}h11L${x} ${top - 16}z"/>`;
  };
  var SHAPES = [
    minaret(214, 46, 62),
    minaret(318, 46, 62),
    dome(266, 40, 54),
    dome(238, 20, 55),
    dome(294, 20, 55),
    minaret(20, 32, 62),
    dome(46, 20, 57),
    dome(72, 26, 57),
    minaret(98, 26, 62),
    dome(140, 18, 58),
    dome(166, 14, 58),
    '<path d="M0 54h336v8H0z"/>'
  ];
  var SKYLINE = `<div class="bk"><svg viewBox="0 0 336 62" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g fill="currentColor">${SHAPES.join("")}</g></svg></div>`;

  // src/cards/prayer/view.js
  var barLook = (model, options) => ({
    top: topView(model, options, options.config.look === "sky" ? "chip" : ""),
    progress: `<div class="bl">${barView2(model, options)}${underView(model)}</div>`,
    prayers: `<div class="ps">${boxesView(model, options)}</div>`
  });
  var LOOKS3 = { bar: barLook, sky: barLook, sun: sunLook, line: lineLook, ring: ringLook, table: tableLook };
  var backgroundView = ({ eid }, { look, skyline }) => `${look === "sky" ? skyBackground(eid && skyline) : ""}${eid && skyline ? SKYLINE : ""}`;
  var prayerView = (model, options) => {
    const { config, t } = options;
    const { top, progress: progress2, prayers } = LOOKS3[config.look](model, options);
    return `${backgroundView(model, config)}
  <div class="z ${config.size === "auto" ? "auto" : ""}">
    ${config.title ? `<h3>${esc(config.title)}</h3>` : ""}
    ${top}
    ${config.progress_bar ? progress2 : ""}
    ${config.prayer_row ? prayers : ""}
  </div>
  ${model.moon ? askView(model.moon.title, t) : ""}`;
  };
  var missingView = ({ sensors, missing, source }, t) => {
    const message = (title, text2) => `<div class="none"><b>${esc(title)}</b><span>${esc(text2)}</span></div>`;
    if (Object.keys(sensors).length) {
      return message(t("missing.some"), t("missing.waiting", { names: missing.join(t("comma")) }));
    }
    return message(t("missing.all"), t(source === "auto" ? "missing.auto" : "missing.sensors"));
  };

  // src/cards/prayer/card.js
  var DAYS_BACK = 40;
  var DAYS_AHEAD2 = 390;
  var readTimes = (hass, sensors) => {
    const times = {};
    for (const id of TIMES) {
      const state = sensors[id] && hass.states[sensors[id]];
      const minutes = state ? parseTime(state.state) : null;
      if (minutes !== null) {
        times[id] = minutes;
      }
    }
    return times;
  };
  var cardClasses = (model, config) => [
    config.size,
    `look-${config.look}`,
    `sky-${model.about}`,
    model.stop && "stop",
    model.last && "late",
    model.fast && "fasting",
    model.eid && model.eid.id,
    model.eid && config.look !== "bar" && "festive",
    model.eidWait && "eid-morning",
    model.eid && config.skyline && "sky"
  ].filter(Boolean).join(" ");
  var DayhousePrayerCard = class extends DayhouseCard {
    static getConfigElement() {
      return document.createElement("dayhouse-prayer-card-editor");
    }
    static getStubConfig(hass) {
      return Object.keys(findSensors(hass)).length ? {} : { source: "sensors" };
    }
    get css() {
      return prayer_default + looks_default;
    }
    getCardSize() {
      return this.config && !this.config.prayer_row ? 3 : 4;
    }
    getGridOptions() {
      return { columns: 12, min_columns: 6, rows: "auto", min_rows: 2 };
    }
    normalize(config) {
      return normalize4(config);
    }
    stores(config) {
      return {
        moon: usesHijri(config) && MOON_KEY,
        iqamah: config.iqamah && config.iqamah_on_card && IQAMAH_KEY
      };
    }
    fit(card) {
      fit3(card);
    }
    render() {
      const { config, hass } = this;
      this._sensors = sensorsOf2(config, hass);
      const times = readTimes(hass, this._sensors);
      const language = languageFor(config.language, hass);
      const t = translator(language);
      const speak = (element) => speakIn(element, language, config.letters);
      speak(this.card);
      const missing = TIMES.filter((id) => times[id] === void 0).map((id) => t(`prayer.${id}`));
      if (missing.length) {
        this._model = null;
        return {
          html: missingView({ sensors: this._sensors, missing, source: config.source }, t),
          className: this._withLetters(config.size, language)
        };
      }
      const now = /* @__PURE__ */ new Date();
      const today = midnight(now);
      const clock = makeClock(hass, config.clock, t);
      const values = inUse(config, this.stored("iqamah"));
      const calendar = calendarFor(this, {
        today,
        from: addDays(today, -DAYS_BACK),
        to: addDays(today, DAYS_AHEAD2)
      });
      const model = prayerModel({
        config,
        times,
        now,
        calendar,
        clock,
        t,
        iqamah: values,
        admin: this.isAdmin
      });
      this._model = model;
      this._context = { model, calendar, clock, config, values, t, speak };
      const canEdit = this.isAdmin && this.has("iqamah");
      return {
        html: prayerView(model, { config, clock, canEdit, t }),
        className: this._withLetters(cardClasses(model, config), language)
      };
    }
    // Drawing sets the classes of the card anew
    _withLetters(classes, { letters }) {
      return letters ? `${classes} ${this.config.letters}` : classes;
    }
    click(button, action) {
      if (action === "iqamah") {
        this._openPanel();
      } else if (action === "moon") {
        answerMoon(this, this._context.calendar, this._model.day, button.dataset.v, this._context.t);
      } else if (this._model) {
        const id = button ? button.dataset.more : this._model.about;
        this.showMore(this._sensors[id]);
      }
    }
    _openPanel() {
      const context = () => {
        this.draw();
        return this._context;
      };
      const save = (key, value) => this.save("iqamah", (saved2) => changeIqamah(this.config, saved2, key, value));
      this.openWindow(openPanel(this.shadowRoot, context, save), isLight(this.card));
    }
  };

  // src/cards/prayer/editor-data.js
  var DAILY = [...PRAYERS2, "jummah"];
  var IQAMAH_FIELDS = [
    ...DAILY.map((key) => ({ group: "iqamah_times", key, id: key })),
    { group: "ramadan_iqamah", key: "fajr", id: "r_fajr" },
    { group: "ramadan_iqamah", key: "maghrib", id: "r_maghrib" }
  ];
  var EID_FIELDS = [
    { key: "fitr", label: "Eid ul-Fitr prayer" },
    { key: "adha", label: "Eid ul-Adha prayer" }
  ];
  var SIMPLE_KEYS = Object.keys(DEFAULTS4).filter((key) => typeof DEFAULTS4[key] !== "object");
  var FIRST_TIMES = {
    fajr: "06:00",
    dhuhr: "13:30",
    asr: "16:30",
    maghrib: "18:30",
    isha: "20:00",
    jummah: "13:30"
  };
  var FIRST_MINUTES = 10;
  var MAX_MINUTES = 120;
  var LETTERS_HELP = "Phones and tablets without Nastaliq show the simple letters";
  var withSeconds = (value) => `${value}:00`;
  var iqamahToFields = (id, value) => {
    if (!value) {
      return { [`${id}_kind`]: "same" };
    }
    if (value[0] === "+") {
      return { [`${id}_kind`]: "after", [`${id}_min`]: Number(value.slice(1)) };
    }
    return { [`${id}_kind`]: "fixed", [`${id}_time`]: withSeconds(value) };
  };
  var iqamahFromFields = (data, { id, key }) => {
    const kind = data[`${id}_kind`];
    if (kind === "same") {
      return "";
    }
    if (kind === "after") {
      const minutes = Math.round(Number(data[`${id}_min`] ?? FIRST_MINUTES)) || 0;
      return `+${Math.max(0, Math.min(MAX_MINUTES, minutes))}`;
    }
    const time = parseTime(data[`${id}_time`]);
    return time === null ? FIRST_TIMES[key] : hhmm(time);
  };
  var toForm4 = (raw) => {
    const config = normalize4(raw);
    const data = {};
    for (const key of SIMPLE_KEYS) {
      data[key] = config[key];
    }
    data.move_date = String(config.move_date);
    for (const key of TIMES) {
      data[`s_${key}`] = config.entities[key];
    }
    for (const { group: group2, key, id } of IQAMAH_FIELDS) {
      Object.assign(data, iqamahToFields(id, config[group2][key]));
    }
    for (const { key } of EID_FIELDS) {
      if (config.eid_prayer[key]) {
        data[`e_${key}`] = withSeconds(config.eid_prayer[key]);
      }
    }
    return { ...data, ...config.no_prayer };
  };
  var simpleValue = (data, key) => {
    if (key === "move_date") {
      return Number(data[key]) || 0;
    }
    return typeof DEFAULTS4[key] === "string" ? String(data[key] ?? "") || DEFAULTS4[key] : data[key];
  };
  var chosenSensors = (data) => Object.fromEntries(TIMES.filter((key) => data[`s_${key}`]).map((key) => [key, data[`s_${key}`]]));
  var groupsFromForm = (data) => {
    const groups = { iqamah_times: {}, ramadan_iqamah: {}, eid_prayer: {}, no_prayer: {} };
    for (const fields of IQAMAH_FIELDS) {
      const { group: group2, key } = fields;
      setUnlessDefault(groups[group2], key, iqamahFromFields(data, fields), DEFAULTS4[group2][key]);
    }
    for (const { key } of EID_FIELDS) {
      const time = parseTime(data[`e_${key}`]);
      setUnlessDefault(groups.eid_prayer, key, time === null ? "" : hhmm(time), "");
    }
    for (const [key, fallback] of Object.entries(DEFAULTS4.no_prayer)) {
      setUnlessDefault(groups.no_prayer, key, Number(data[key] ?? fallback), fallback);
    }
    return groups;
  };
  var toConfig4 = (data, raw) => {
    const config = { ...raw };
    for (const key of SIMPLE_KEYS) {
      setUnlessDefault(config, key, simpleValue(data, key), DEFAULTS4[key]);
    }
    setUnlessDefault(config, "entities", chosenSensors(data), {});
    for (const [group2, values] of Object.entries(groupsFromForm(data))) {
      setUnlessDefault(config, group2, values, {});
    }
    return config;
  };
  var ramadanWord = (data) => data.spelling === "ramzan" ? "Ramzan" : "Ramadan";
  var SAME_AS_NORMAL = ["same", "As on a normal day"];
  var iqamahRow = (data, id, label, extraChoices = []) => {
    const kind = data[`${id}_kind`];
    const choices = [...extraChoices, ["fixed", "Fixed time"], ["after", "Minutes after"]];
    const fields = [field.pick(`${id}_kind`, label, choices)];
    if (kind === "after") {
      fields.push(field.minutes(`${id}_min`, "Minutes", MAX_MINUTES));
    } else if (kind !== "same") {
      fields.push(field.time(`${id}_time`, "Time"));
    }
    return field.row(...fields);
  };
  var languageSchema = (data, hass) => {
    const { letters } = languageFor(data.language, hass);
    return [
      field.pick("language", "Language", [
        ["auto", "Same as Home Assistant"],
        ...LANGUAGES.map(({ code, name }) => [code, name])
      ]),
      ...letters ? [field.pick("letters", "Letters", Object.entries(letters), LETTERS_HELP)] : []
    ];
  };
  var languageSummary = ({ language }) => LANGUAGES.find(({ code }) => code === language)?.name || "Same as Home Assistant";
  var timesSchema = (data) => [
    field.pick("source", "Take the times from", [
      ["auto", "Islamic Prayer Times integration"],
      ["sensors", "My own sensors"]
    ]),
    ...data.source === "sensors" ? TIMES.map((key) => field.timeSensor(`s_${key}`, NAMES2[key])) : [],
    field.pick("clock", "Clock", [
      ["auto", "Same as Home Assistant"],
      ["12", "12 hour"],
      ["24", "24 hour"]
    ])
  ];
  var iqamahSchema = (data) => {
    const show = field.on("iqamah", "Show iqamah times");
    if (!data.iqamah) {
      return [show];
    }
    return [
      show,
      ...DAILY.map((key) => iqamahRow(data, key, key === "jummah" ? "Jummah (Fridays)" : NAMES2[key])),
      field.on(
        "iqamah_on_card",
        "Change them on the card",
        "Admins tap an iqamah time to change it, for everyone in the house"
      )
    ];
  };
  var ramadanSchema = (data) => {
    const word = ramadanWord(data);
    const iqamahRows = [
      iqamahRow(data, "r_fajr", `Fajr iqamah in ${word}`, [SAME_AS_NORMAL]),
      iqamahRow(data, "r_maghrib", `Maghrib iqamah in ${word}`, [SAME_AS_NORMAL])
    ];
    return [
      ...data.iqamah ? iqamahRows : [],
      field.row(...EID_FIELDS.map(({ key, label }) => field.time(`e_${key}`, label))),
      field.on("skyline", "Skyline picture on Eid")
    ];
  };
  var hijriSchema2 = (data) => [
    ...months(data),
    field.on("hijri", "Show the Hijri date"),
    field.pick("spelling", "Spelling", [
      ["ramadan", "Ramadan"],
      ["ramzan", "Ramzan"]
    ]),
    field.on("ramadan", `Show ${ramadanWord(data)} and Eid`, "Starts and ends by itself, from the Hijri date"),
    ...data.ramadan ? ramadanSchema(data) : []
  ];
  var endSchema = (data) => {
    const show = field.on("end_times", "Show when each prayer ends");
    if (!data.end_times) {
      return [show];
    }
    return [
      show,
      field.minutes("after_sunrise", "No prayer after sunrise"),
      field.minutes("before_dhuhr", "No prayer before Dhuhr"),
      field.minutes("before_sunset", "Only today's Asr before sunset")
    ];
  };
  var LOOKS4 = [
    ["bar", "Bar and boxes"],
    ["sun", "Path of the sun"],
    ["line", "Line of the day"],
    ["ring", "Ring with the time left"],
    ["table", "Table"],
    ["sky", "Sky of the prayer"]
  ];
  var PROGRESS_NAMES = {
    bar: "Progress bar",
    sun: "Path of the sun",
    line: "Line of the day",
    ring: "Note under the ring",
    table: "Time left",
    sky: "Progress bar"
  };
  var PRAYERS_NAMES = { ring: "List of all prayers", table: "Table of all prayers" };
  var lookSchema4 = ({ look }) => [
    field.pick("look", "Look", LOOKS4),
    field.text("title", "Title (empty for none)"),
    field.pick("size", "Size", [
      ["auto", "Automatic"],
      ["compact", "Compact"],
      ["large", "Large"]
    ]),
    field.on("prayer_row", PRAYERS_NAMES[look] || "Row of all prayers"),
    field.on("progress_bar", PROGRESS_NAMES[look])
  ];
  var CLOCK_WORDS = { auto: "clock as in Home Assistant", 12: "12 hour", 24: "24 hour" };
  var MONTH_WORDS2 = {
    calculated: "Calculated",
    saudi: "Saudi calendar",
    pakistan: "Pakistan announcements"
  };
  var SIZE_WORDS = { auto: "Automatic", compact: "Compact", large: "Large" };
  var iqamahSummary = (data) => {
    if (!data.iqamah) {
      return "Off";
    }
    return data.iqamah_on_card ? "On, admins change the times on the card" : "On";
  };
  var SECTIONS4 = [
    {
      id: "times",
      icon: "clock",
      title: "Prayer times",
      summary: (data) => `${data.source === "auto" ? "Islamic Prayer Times" : "My own sensors"}, ${CLOCK_WORDS[data.clock]}`,
      schema: timesSchema
    },
    {
      id: "language",
      icon: "globe",
      title: "Language",
      summary: languageSummary,
      schema: languageSchema
    },
    { id: "iqamah", icon: "mosque", title: "Mosque iqamah", summary: iqamahSummary, schema: iqamahSchema },
    {
      id: "hijri",
      icon: "moon",
      title: "Hijri date and Ramadan",
      summary: (data) => `${MONTH_WORDS2[data.month_start]}, ${ramadanWord(data)} ${data.ramadan ? "on" : "off"}`,
      schema: hijriSchema2
    },
    {
      id: "end",
      icon: "hourglass",
      title: "Prayer end times",
      summary: (data) => data.end_times ? "On" : "Off",
      schema: endSchema
    },
    {
      id: "look",
      icon: "palette",
      title: "Look",
      summary: ({ look, size }) => `${Object.fromEntries(LOOKS4)[look]}, ${SIZE_WORDS[size].toLowerCase()} size`,
      schema: lookSchema4
    }
  ];

  // src/cards/prayer/editor.js
  var DayhousePrayerCardEditor = class extends SectionEditor {
    sections() {
      return SECTIONS4;
    }
    toForm(config) {
      return toForm4(config);
    }
    toConfig(values, config) {
      return toConfig4(values, config);
    }
    found(hass, raw) {
      const config = normalize4(raw);
      const sensors = sensorsOf2(config, hass);
      const count = TIMES.filter((id) => sensors[id] && hass.states[sensors[id]]).length;
      const ok = count === TIMES.length;
      if (config.source === "sensors") {
        return { ok, text: ok ? "All six sensors are set." : `Choose the sensors: ${count} of 6 are set.` };
      }
      return {
        ok,
        text: ok ? "Found <b>Islamic Prayer Times</b>. All six times are filled in." : "The <b>Islamic Prayer Times</b> integration was not found. Add it in Home Assistant, or choose your own sensors here."
      };
    }
  };

  // src/shared/register.js
  var define = (tag, elementClass) => {
    if (!customElements.get(tag)) {
      customElements.define(tag, elementClass);
    }
  };
  var registerCard = ({ type, name, description, card, editor }) => {
    define(`${type}-editor`, editor);
    define(type, card);
    window.customCards = window.customCards || [];
    if (!window.customCards.some((known) => known.type === type)) {
      window.customCards.push({ type, name, description, preview: true });
    }
  };

  // src/index.js
  registerCard({
    type: "dayhouse-prayer-card",
    name: "Dayhouse: Prayer times",
    description: "The prayer now and when it ends, mosque iqamah, Hijri date, Ramadan and Eid.",
    card: DayhousePrayerCard,
    editor: DayhousePrayerCardEditor
  });
  registerCard({
    type: "dayhouse-calendar-card",
    name: "Dayhouse: Calendar",
    description: "A month with your calendars, holidays, Hijri dates, Ramadan and Eid.",
    card: DayhouseCalendarCard,
    editor: DayhouseCalendarCardEditor
  });
  registerCard({
    type: "dayhouse-house-card",
    name: "Dayhouse: Energy house",
    description: "A house with the power of your solar panels, battery, grid and appliances now.",
    card: DayhouseHouseCard,
    editor: DayhouseHouseCardEditor
  });
  registerCard({
    type: "dayhouse-graph-card",
    name: "Dayhouse: Energy graph",
    description: "Your solar, home, battery and grid power over the day, with zoom, past days and months.",
    card: DayhouseGraphCard,
    editor: DayhouseGraphCardEditor
  });
  window.dayhouseCardsVersion = version;
})();
