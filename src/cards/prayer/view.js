// The prayer card as HTML, from the model.
import { askView, toldView } from "../../shared/moon.js";
import { esc } from "../../shared/theme.js";
import { SKYLINE } from "./skyline.js";

export const MOSQUE =
  '<svg class="ms" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c.6 2.2 5.5 4 5.5 8.3 0 .9-.2 1.7-.6 2.4H7.100a5 5 0 0 1-.6-2.400C6.500 6 11.400 4.200 12 2zM3 9l1.500-2L6 9v5h12V9l1.500-2L21 9v12h-6v-3a3 3 0 0 0-6 0v3H3z"/></svg>';

// Text with a shorter version for narrow cards (see fit.js)
const shortable = (tag, className, text, short) =>
  `<${tag} class="${className}"${short ? ` data-s="${esc(short)}"` : ""}>${esc(text)}</${tag}>`;

// An iqamah is a button for admins when it can be changed on the card
const iqamahText = (inner, { canEdit, warn = false }) => {
  const className = warn ? "iq no" : "iq";
  return canEdit
    ? `<button type="button" class="${className}" data-act="iqamah">${inner}</button>`
    : `<span class="${className}">${inner}</span>`;
};

const lineView = (line, { canEdit, t }) => {
  if (line.said) {
    return toldView(line.said, line.said.change, t);
  }
  if (line.icon) {
    return iqamahText(MOSQUE + shortable("span", "t", line.text, line.short), { canEdit });
  }
  if (line.warn) {
    return iqamahText(esc(line.text), { canEdit, warn: true });
  }
  return shortable("span", "t", line.text, line.short);
};

const eidTag = (eid, t) => {
  if (!eid) {
    return "";
  }
  return shortable(
    "span",
    "tag",
    eid.day > 1 ? t("eid.day", { eid: eid.name, day: eid.day }) : eid.name,
    t("eid.short"),
  );
};

const headlineView = ({ name, detail, shortDetail }) =>
  `<div class="nm">${esc(name)}${detail ? shortable("small", "", detail, shortDetail) : ""}</div>`;

const hijriView = (hijri) =>
  hijri
    ? `<div class="hj"><b>${hijri.day}</b><span>${esc(hijri.month)}</span><small>${hijri.year}</small></div>`
    : "";

const progressView = ({ bar, under }, t) => {
  const fast = bar.fast ? "fst" : "";
  const label = t(bar.fast ? "bar.fast" : "bar.time", { percent: Math.round(bar.value) });
  return `<div class="bl">
    <div class="bar ${fast}" role="img" aria-label="${label}"><i class="${fast}" style="width:${bar.value.toFixed(1)}%"></i></div>
    <div class="un">${shortable("span", "", under.text, under.short)}${shortable("em", under.tone === "fast" ? "fst" : "", under.right, under.shortRight)}</div>
  </div>`;
};

const boxIqamah = (iqamah, { config, clock, canEdit, t }) => {
  if (iqamah && iqamah.ok) {
    return iqamahText(MOSQUE + clock(iqamah.at, true), { canEdit });
  }
  if (iqamah) {
    return iqamahText(t("check"), { canEdit, warn: true });
  }
  return config.iqamah ? '<span class="iq">–</span>' : "";
};

const boxView = (box, options) => {
  const { clock, t } = options;
  const isJummah = box.name === t("prayer.jummah");
  const shortName = isJummah ? t("prayer.jummah.short") : box.name;
  return `<div class="bx ${box.state}">
    <button type="button" class="go" data-more="${box.id}" aria-label="${esc(box.name)} ${clock(box.time)}"></button>
    ${shortable("span", "", box.name, shortName)}<b>${clock(box.time, true)}</b>${boxIqamah(box.iqamah, options)}
  </div>`;
};

// options: { config, clock, canEdit }. canEdit: an admin may change the iqamah times on the card.
export const prayerView = (model, options) => {
  const { config, t } = options;
  const boxes = () => `<div class="ps">${model.boxes.map((box) => boxView(box, options)).join("")}</div>`;
  return `${model.eid && config.skyline ? SKYLINE : ""}
  <div class="z ${config.size === "auto" ? "auto" : ""}">
    ${config.title ? `<h3>${esc(config.title)}</h3>` : ""}
    <div class="top">
      <div class="say"><div class="ln">${eidTag(model.eid, t)}${lineView(model.line, options)}</div>${headlineView(model.big)}</div>
      ${hijriView(model.hijri)}
    </div>
    ${config.progress_bar ? progressView(model, t) : ""}
    ${config.prayer_row ? boxes() : ""}
  </div>
  ${model.moon ? askView(model.moon.title, t) : ""}`;
};

// What people see before the six times are known. sensors: the ones that were found; missing: names of times.
export const missingView = ({ sensors, missing, source }, t) => {
  const message = (title, text) => `<div class="none"><b>${esc(title)}</b><span>${esc(text)}</span></div>`;
  if (Object.keys(sensors).length) {
    return message(t("missing.some"), t("missing.waiting", { names: missing.join(t("comma")) }));
  }
  return message(t("missing.all"), t(source === "auto" ? "missing.auto" : "missing.sensors"));
};
