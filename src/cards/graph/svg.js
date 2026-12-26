// Short ways to write the shapes of the graph.
import { esc } from "../../shared/theme.js";

export const px = (value) => value.toFixed(1);
export const tint = (color, percent) => `color-mix(in srgb, ${color} ${percent}%, transparent)`;

const attributes = (values) =>
  Object.entries(values)
    .filter(([, value]) => value !== undefined && value !== "")
    .map(([name, value]) => ` ${name}="${typeof value === "number" ? px(value) : value}"`)
    .join("");

export const rect = ({ x, y, width, height, ...rest }) =>
  `<rect${attributes({ x, y, width, height, ...rest })}/>`;
export const line = (x1, y1, x2, y2, className) =>
  `<line${attributes({ x1, y1, x2, y2, class: className })}/>`;
export const path = (d, rest) => (d ? `<path d="${d}"${attributes(rest)}/>` : "");
export const text = (content, { x, y, ...rest }) =>
  `<text${attributes({ x, y, ...rest })}>${esc(content)}</text>`;

// Unbroken runs of [x, y]; a null value ends a run
export const runsOf = (points, toXY) => {
  const runs = [];
  let run = null;
  for (const [minute, value] of points) {
    if (value === null) {
      run = null;
    } else {
      if (!run) {
        run = [];
        runs.push(run);
      }
      run.push(toXY(minute, value));
    }
  }
  return runs;
};
const runPath = (run) => `M${run.map(([x, y]) => `${px(x)},${px(y)}`).join("L")}`;
export const linePath = (runs) => runs.map(runPath).join("");
export const areaPath = (runs, base) =>
  runs
    .map((run) => `${runPath(run)}L${px(run.at(-1)[0])},${px(base)}L${px(run[0][0])},${px(base)}Z`)
    .join("");
