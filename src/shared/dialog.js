// A window over the page, drawn again when something changes.
// Buttons carry data-do (what they do) and may carry data-k and data-v; "close" is handled here.
import { english } from "../languages/index.js";
import { esc } from "./theme.js";

const sameButton = (a, b) => ["do", "k", "v"].every((name) => a[name] === b[name]);

const isOutside = (event, element) => {
  const box = element.getBoundingClientRect();
  return (
    event.clientX < box.left ||
    event.clientX > box.right ||
    event.clientY < box.top ||
    event.clientY > box.bottom
  );
};

export const closeButton = (t = english) =>
  `<button type="button" class="dn" data-do="close">${esc(t("done"))}</button>`;
export const doneButton = closeButton();
export const saveError = (error, t = english) =>
  error ? `<p class="no" role="alert">${esc(t("not_saved", { error }))}</p>` : "";

/** A window gives html(), and handles its buttons in act({ do, k, v }). */
export class Dialog {
  error = "";
  t = english;

  static isOpen(root) {
    return Boolean(root.querySelector("dialog[open]"));
  }

  constructor(root, label) {
    root.querySelectorAll("dialog").forEach((closed) => closed.remove()); // one that has just been closed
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
}
