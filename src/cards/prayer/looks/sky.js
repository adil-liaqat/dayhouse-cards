// The sky of the prayer now: the colours come from the class of the card (see looks.css).
const HILLS = `<svg class="hills" viewBox="0 0 376 112" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 40C70 14 130 30 200 36S320 14 376 30V112H0z" opacity=".28"/>
  <path d="M0 62C90 40 170 66 250 54s90-6 126-2v60H0z" opacity=".34"/>
</svg>`;

// On Eid the skyline of mosques stands in place of the hills
export const skyBackground = (hasSkyline) =>
  `<div class="bk heaven"><i class="orb"></i>${hasSkyline ? "" : HILLS}</div>`;
