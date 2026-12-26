// A settings screen made of sections that open and close. The fields inside are Home Assistant's own (ha-form).
import css from "./editor.css";
import { icon } from "./icons.js";
import { isSame } from "./settings.js";
import { esc, fire } from "./theme.js";

// ha-form is loaded by Home Assistant only when one of its own editors opens
const loadForm = async () => {
  if (customElements.get("ha-form") || !window.loadCardHelpers) {
    return;
  }
  try {
    const helpers = await window.loadCardHelpers();
    const card = await helpers.createCardElement({ type: "entities", entities: [] });
    await card?.constructor.getConfigElement?.();
  } catch {
    // the form loads with the dialog
  }
};

const sectionView = ({ id, icon: name, title }) =>
  `<section data-id="${id}">
    <button type="button" aria-expanded="false">
      ${icon(name)}<span class="w"><b>${esc(title)}</b><small></small></span>${icon("chevron", "ar")}
    </button>
  </section>`;

/**
 * A card's settings screen gives:
 * - sections(): [{ id, icon, title, summary(data), schema(data, hass) }]
 * - toForm(config): the form values, and toConfig(values, config): the configuration again
 * - found(hass, config): { ok, text (HTML) } for the strip at the top
 * - pressed(button), when that strip has a button
 */
export class SectionEditor extends HTMLElement {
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
    root.innerHTML = `<style>${css}</style><div class="found" role="status"></div>${sections.map(sectionView).join("")}`;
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
    const { ok, text } = this.found(this._hass, this._config);
    const strip = this.shadowRoot.querySelector(".found");
    strip.innerHTML = `<span>${text}</span>`;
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
    form.computeLabel = (field) => field.label || "";
    form.computeHelper = (field) => field.help || "";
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
}
