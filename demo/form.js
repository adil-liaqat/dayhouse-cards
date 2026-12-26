// Simple versions of Home Assistant's ha-card and ha-form, only as far as the settings screens need them.
const STYLES = `
ha-form > *, ha-form .row > * { margin-bottom: 12px; }
ha-form .row { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 0 12px; margin: 0; }
ha-form .box { display: block; padding: 7px 12px; border-radius: 8px 8px 0 0;
  border-bottom: 1px solid var(--secondary-text-color);
  background: color-mix(in srgb, var(--primary-text-color) 6%, transparent); }
ha-form .box span, ha-form .several > span { display: block; font-size: 13px; color: var(--secondary-text-color); }
ha-form .box :is(input, select) { width: 100%; padding: 2px 0; border: 0; background: none; color: inherit;
  font: inherit; font-size: 16px; outline-offset: 6px; }
ha-form option { color: #111; background: #fff; }
ha-form .switch { display: flex; align-items: center; gap: 12px; min-height: 44px; }
ha-form .switch span { flex: 1; }
ha-form .switch input { width: 44px; height: 24px; accent-color: var(--primary-color); }
ha-form .several label { display: flex; align-items: center; gap: 8px; min-height: 36px; }
ha-form .several input { width: 20px; }
ha-form small { display: block; font-size: 13px; color: var(--secondary-text-color); }`;

const element = (tag, className, ...children) => {
  const node = document.createElement(tag);
  node.className = className;
  node.append(...children);
  return node;
};
const input = (type, properties) => Object.assign(document.createElement("input"), { type, ...properties });
const shortTime = (value) => String(value || "").slice(0, 5); // Home Assistant's times have seconds

class DemoForm extends HTMLElement {
  set hass(hass) {
    this._hass = hass;
  }
  set data(data) {
    this._data = data;
    this._refresh();
  }
  get schema() {
    return this._schema;
  }
  set schema(schema) {
    this._schema = schema;
    this._build();
  }

  _build() {
    if (!this._data) {
      return;
    }
    this.replaceChildren(...this._schema.map((field) => this._field(field)));
    if (!this._hasStyles) {
      this._hasStyles = true;
      const styles = element("style", "");
      styles.textContent = STYLES;
      this.getRootNode().append(styles);
    }
  }
  // New values from outside; the field in use is left alone
  _refresh() {
    const focused = this.getRootNode().activeElement;
    for (const control of this.querySelectorAll("[data-n]")) {
      if (control !== focused) {
        this._show(control, this._data[control.dataset.n]);
      }
    }
  }
  _show(control, value) {
    if (control.dataset.option) {
      control.checked = (value || []).includes(control.dataset.option);
    } else if (control.type === "checkbox") {
      control.checked = Boolean(value);
    } else {
      control.value = control.type === "time" ? shortTime(value) : (value ?? "");
    }
  }
  _change(name, value) {
    const detail = { value: { ...this._data, [name]: value } };
    this.dispatchEvent(new CustomEvent("value-changed", { detail, bubbles: true, composed: true }));
  }

  _entityOptions({ domain }) {
    const domains = [domain].flat();
    return Object.entries(this._hass.states)
      .filter(([id]) => domains.includes(id.split(".")[0]))
      .map(([id, state]) => ({ value: id, label: state.attributes.friendly_name || id }));
  }

  _field(field) {
    if (field.type === "grid") {
      return element("div", "row", ...field.schema.map((child) => this._field(child)));
    }
    const [kind] = Object.keys(field.selector);
    const settings = field.selector[kind];
    const title = element("span", "", this.computeLabel(field));
    const help = this.computeHelper(field);
    if (settings.multiple) {
      return element("div", "several", title, this._several(field, kind, settings));
    }
    const control = this._control(field, kind, settings);
    control.dataset.n = field.name;
    this._show(control, this._data[field.name]);
    if (kind === "boolean") {
      if (help) {
        title.append(element("small", "", help));
      }
      return element("label", "switch", title, control);
    }
    return element("label", "box", title, control, ...(help ? [element("small", "", help)] : []));
  }
  _several({ name }, kind, settings) {
    const options = kind === "select" ? settings.options : this._entityOptions(settings);
    const rows = options.map(({ value, label }) => {
      const box = input("checkbox", { checked: (this._data[name] || []).includes(value) });
      box.dataset.n = name;
      box.dataset.option = value;
      box.addEventListener("change", (event) => {
        event.stopPropagation();
        const others = (this._data[name] || []).filter((chosen) => chosen !== value);
        this._change(name, box.checked ? [...others, value] : others);
      });
      return element("label", "", box, ` ${label}`);
    });
    return element("div", "", ...rows);
  }
  _control({ name }, kind, settings) {
    if (kind === "select" || kind === "entity") {
      const options =
        kind === "select"
          ? settings.options
          : [{ value: "", label: "Choose" }, ...this._entityOptions(settings)];
      const select = element("select", "", ...options.map(({ value, label }) => new Option(label, value)));
      select.addEventListener("change", () => this._change(name, select.value));
      return select;
    }
    const readers = {
      boolean: (control) => control.checked,
      number: ({ value }) => (value === "" ? undefined : Number(value)),
      time: ({ value }) => (value ? `${value}:00` : undefined),
      text: ({ value }) => value,
    };
    const control = input({ boolean: "checkbox", number: "number", time: "time" }[kind] || "text");
    const eventName = kind === "boolean" ? "change" : "input";
    control.addEventListener(eventName, () => this._change(name, (readers[kind] || readers.text)(control)));
    return control;
  }
}

export const installForm = () => {
  if (!customElements.get("ha-card")) {
    customElements.define("ha-card", class extends HTMLElement {});
    customElements.define("ha-form", DemoForm);
  }
};
