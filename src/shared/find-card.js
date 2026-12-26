// Finds a card on the dashboard that is open now, to take its settings.
const dashboardPath = () => {
  const [, path] = location.pathname.split("/");
  return path === "lovelace" ? null : path;
};

const findIn = (value, type) => {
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

// The configuration of the first card of this type, or null
export const findCard = async (hass, type) => {
  try {
    const dashboard = await hass.callWS({ type: "lovelace/config", url_path: dashboardPath() });
    return findIn(dashboard, type);
  } catch {
    return null;
  }
};
