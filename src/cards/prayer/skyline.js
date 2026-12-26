// A mosque skyline for Eid, drawn from domes and minarets.
const dome = (x, width, ground) => {
  const half = width / 2;
  const base = ground - width * 0.42;
  const shoulder = ground - width * 0.85;
  const neck = ground - width * 0.95;
  const tip = ground - width * 1.28;
  return `<path d="M${x - half} ${ground}V${base}C${x - width * 0.62} ${shoulder} ${x - width * 0.12} ${neck} ${x} ${tip}C${x + width * 0.12} ${neck} ${x + width * 0.62} ${shoulder} ${x + half} ${base}V${ground}z"/>`;
};

const minaret = (x, height, ground) => {
  const top = ground - height;
  const balcony = ground - height * 0.72;
  return `<path d="M${x - 4} ${ground}V${top}H${x + 4}V${ground}zM${x - 7} ${balcony}h14v4h-14zM${x - 5.5} ${top}h11L${x} ${top - 16}z"/>`;
};

const SHAPES = [
  minaret(214, 46, 62),
  minaret(318, 46, 62),
  dome(266, 40, 54),
  dome(238, 20, 55),
  dome(294, 20, 55),
  minaret(20, 32, 62),
  dome(46, 20, 57),
  dome(72, 26, 57),
  minaret(98, 26, 62),
  dome(140, 18, 58),
  dome(166, 14, 58),
  '<path d="M0 54h336v8H0z"/>',
];

export const SKYLINE = `<div class="bk"><svg viewBox="0 0 336 62" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g fill="currentColor">${SHAPES.join("")}</g></svg></div>`;
