// The parts that the looks of the prayer card are made of, as HTML.
import { toldView } from "../../shared/moon.js";
import { esc } from "../../shared/theme.js";

export const MOSQUE =
  '<svg class="ms" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c.6 2.2 5.5 4 5.5 8.3 0 .9-.2 1.7-.6 2.4H7.100a5 5 0 0 1-.6-2.400C6.500 6 11.400 4.200 12 2zM3 9l1.500-2L6 9v5h12V9l1.500-2L21 9v12h-6v-3a3 3 0 0 0-6 0v3H3z"/></svg>';

// Text with a shorter version for narrow cards (see fit.js)
export const shortable = (tag, className, text, short) =>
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

// The Hijri date: a tile, or a small chip on one line
const hijriView = (hijri, kind) =>
  hijri
    ? `<div class="hj ${kind}"><b>${hijri.day}</b><span>${esc(hijri.month)}</span><small>${hijri.year}</small></div>`
    : "";

export const topView = (model, options, date = "") => `<div class="top">
    <div class="say"><div class="ln">${eidTag(model.eid, options.t)}${lineView(model.line, options)}</div>${headlineView(model.big)}</div>
    ${hijriView(model.hijri, date)}
  </div>`;

// How much of the time, or of the fast, has passed: for screen readers
export const progressLabel = ({ bar }, t) =>
  t(bar.fast ? "bar.fast" : "bar.time", { percent: Math.round(bar.value) });

export const barView = (model, { t }) => {
  const { value, fast } = model.bar;
  const kind = fast ? "fst" : "";
  return `<div class="bar ${kind}" role="img" aria-label="${progressLabel(model, t)}"><i class="${kind}" style="width:${value.toFixed(1)}%"></i></div>`;
};

export const underView = ({ under }) =>
  `<div class="un">${shortable("span", "", under.text, under.short)}${shortable("em", under.tone === "fast" ? "fst" : "", under.right, under.shortRight)}</div>`;

const timeView = (time, clock, isFull) =>
  isFull ? shortable("b", "", clock(time), clock(time, true)) : `<b>${clock(time, true)}</b>`;

const boxIqamah = (iqamah, { config, clock, canEdit, t, hasFullTimes }) => {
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

// hasFullTimes: with AM and PM when they fit
const boxView = (box, options) => {
  const { clock, t, hasFullTimes } = options;
  const isJummah = box.name === t("prayer.jummah");
  const shortName = isJummah ? t("prayer.jummah.short") : box.name;
  return `<div class="bx p-${box.id} ${box.state}">
    <button type="button" class="go" data-more="${box.id}" aria-label="${esc(box.name)} ${clock(box.time)}"></button>
    ${shortable("span", "", box.name, shortName)}${timeView(box.time, clock, hasFullTimes)}${boxIqamah(box.iqamah, options)}
  </div>`;
};

export const boxesView = (model, options) => model.boxes.map((box) => boxView(box, options)).join("");
