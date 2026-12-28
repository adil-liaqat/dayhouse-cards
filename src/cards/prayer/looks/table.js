// A plain table: the prayer, when it begins, and its iqamah.
import { esc } from "../../../shared/theme.js";
import { boxesView, MOSQUE, topView, underView } from "../parts.js";

const headView = ({ config, t }) =>
  `<div class="hd"><span></span><span>${t("table.begins")}</span>${config.iqamah ? `<span>${t("table.iqamah")}</span>` : ""}</div>`;

const eidRow = ({ eidWait }, { config, clock, t }) => {
  if (!eidWait) {
    return "";
  }
  const time = clock(eidWait);
  const cells = config.iqamah ? `<b></b><span class="iq">${MOSQUE}${time}</span>` : `<b>${time}</b>`;
  return `<div class="bx now eid-row"><span>${esc(t("eid_prayer"))}</span>${cells}</div>`;
};

export const tableLook = (model, options) => {
  const rows = boxesView(model, { ...options, hasFullTimes: true });
  return {
    top: topView(model, options, "chip"),
    progress: underView(model),
    prayers: `<div class="ps ${options.config.iqamah ? "" : "two"}">${headView(options)}${eidRow(model, options)}${rows}</div>`,
  };
};
