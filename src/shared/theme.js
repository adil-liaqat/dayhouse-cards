// Colours follow the Home Assistant theme.
const BRIGHTNESS = [0.299, 0.587, 0.114]; // how bright red, green and blue look

// Numbers of a computed colour, 0 to 255: "rgb(1, 2, 3)" or "color(srgb 0.1 0.2 0.3)"
const channels = (color) => {
  const scale = color.startsWith("color(") ? 255 : 1;
  return (color.match(/[\d.]+/g) || []).slice(0, 3).map((value) => Number(value) * scale);
};

// Whether the theme has dark text, which means a light card
export const isLight = (element) => {
  const text = channels(getComputedStyle(element).color);
  const brightness = text.reduce((sum, value, index) => sum + value * BRIGHTNESS[index], 0);
  return text.length === 3 && brightness < 128;
};

export const esc = (text) => String(text ?? "").replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

export const fire = (element, type, detail) =>
  element.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
