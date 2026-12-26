// A drawing for an appliance, chosen by its name. On a 26 by 26 grid.
const AIR_CONDITIONER =
  '<rect x="1" y="4" width="24" height="10" rx="3"/><path d="M5 10h16M7 18q2 2 0 5M13 18q2 2 0 5M19 18q2 2 0 5"/>';
const PUMP = '<circle cx="11" cy="14" r="8"/><path d="M11 9v5l4 3M19 10h6v-6M4 24h15"/>';
const PLUG = '<path d="M9 2v6M17 2v6M5 8h16v4a8 8 0 0 1-16 0zM13 20v5"/>';

const ICONS = [
  { pattern: /\b(ac|a\/c|air.?con\w*|klima\w*)\b/i, drawing: AIR_CONDITIONER },
  { pattern: /motor|pump/i, drawing: PUMP },
];

export const applianceIcon = (name) => {
  const { drawing } = ICONS.find(({ pattern }) => pattern.test(name)) || { drawing: PLUG };
  return `<svg class="icon" viewBox="0 0 26 26" aria-hidden="true">${drawing}</svg>`;
};
