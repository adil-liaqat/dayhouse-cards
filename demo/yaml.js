// Writes a card's configuration as the YAML that Home Assistant would show.
const needsQuotes = (key, value) => key !== "type" && typeof value === "string" && /[:+]|^\d/.test(value);
const scalar = (key, value) => (needsQuotes(key, value) ? `"${value}"` : String(value));

const listItem = (item, indent) => {
  if (typeof item !== "object") {
    return `${indent}- ${item}`;
  }
  const lines = Object.entries(item).map(([key, value]) => `${key}: ${scalar(key, value)}`);
  return `${indent}- ${lines.join(`\n${indent}  `)}`;
};

export const toYaml = (config, indent = "") =>
  Object.entries(config)
    .map(([key, value]) => {
      if (Array.isArray(value)) {
        const items = value.map((item) => `\n${listItem(item, `${indent}  `)}`);
        return `${indent}${key}:${items.join("") || " []"}`;
      }
      if (value && typeof value === "object") {
        return `${indent}${key}:\n${toYaml(value, `${indent}  `)}`;
      }
      return `${indent}${key}: ${scalar(key, value)}`;
    })
    .join("\n");
