// Adds the cards to Home Assistant once, even when the file is loaded twice.
const define = (tag, elementClass) => {
  if (!customElements.get(tag)) {
    customElements.define(tag, elementClass);
  }
};

export const registerCard = ({ type, name, description, card, editor }) => {
  define(`${type}-editor`, editor);
  define(type, card);
  window.customCards = window.customCards || [];
  if (!window.customCards.some((known) => known.type === type)) {
    window.customCards.push({ type, name, description, preview: true });
  }
};
