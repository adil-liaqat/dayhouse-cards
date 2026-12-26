// The light on the cables moves faster with more power. A running animation only changes its rate, so the
// dashes never jump when a reading changes.
export const USUAL_SPEED = 20; // pixels a second at rate 1 (see the animations in house.css)
const SPEED = { min: 9, perKilowatt: 11, max: 60 };
const LARGE_DASHES = 28 / 32; // their pattern is longer
const STEP = 0.05; // small changes are not worth an update

const speedFor = (power) => Math.min(SPEED.max, SPEED.min + SPEED.perKilowatt * Math.abs(power || 0));

// Without the power: how much faster than usual all lines are
const STEADY = { very_slow: 0.4, slow: 0.65, normal: 1, fast: 1.6, very_fast: 2.5 };

const setRate = (element, rate) => {
  const rounded = Math.round(rate / STEP) * STEP;
  if (element.dataset.rate !== String(rounded)) {
    element.dataset.rate = rounded;
    element.getAnimations().forEach((animation) => animation.updatePlaybackRate(rounded));
  }
};

/**
 * power: { solar, battery, home, grid, … } in kW. byPower: whether more power is faster; else all lines move at
 * lineSpeed, one of LINE_SPEEDS in config.js
 */
export const setFlowSpeed = (svg, power, scale, { byPower, lineSpeed }) => {
  const steady = STEADY[lineSpeed];
  for (const line of svg.querySelectorAll(".flow")) {
    const speed = byPower ? speedFor(power[line.dataset.flow]) : USUAL_SPEED * steady;
    const pattern = line.classList.contains("large") ? LARGE_DASHES : 1;
    const size = line.classList.contains("scaled") ? 1 : scale; // these are drawn larger, so they go further
    setRate(line, ((speed * size) / USUAL_SPEED) * pattern);
  }
  for (const line of svg.querySelectorAll(".breath")) {
    setRate(line, byPower ? 1 : steady);
  }
};
