// Every card is imported here; the build makes one file of them for HACS.
import { version } from "../package.json";
import { DayhouseCalendarCard } from "./cards/calendar/card.js";
import { DayhouseCalendarCardEditor } from "./cards/calendar/editor.js";
import { DayhouseGraphCard } from "./cards/graph/card.js";
import { DayhouseGraphCardEditor } from "./cards/graph/editor.js";
import { DayhouseHouseCard } from "./cards/house/card.js";
import { DayhouseHouseCardEditor } from "./cards/house/editor.js";
import { DayhousePrayerCard } from "./cards/prayer/card.js";
import { DayhousePrayerCardEditor } from "./cards/prayer/editor.js";
import { registerCard } from "./shared/register.js";

registerCard({
  type: "dayhouse-prayer-card",
  name: "Dayhouse: Prayer times",
  description: "The prayer now and when it ends, mosque iqamah, Hijri date, Ramadan and Eid.",
  card: DayhousePrayerCard,
  editor: DayhousePrayerCardEditor,
});
registerCard({
  type: "dayhouse-calendar-card",
  name: "Dayhouse: Calendar",
  description: "A month with your calendars, holidays, Hijri dates, Ramadan and Eid.",
  card: DayhouseCalendarCard,
  editor: DayhouseCalendarCardEditor,
});
registerCard({
  type: "dayhouse-house-card",
  name: "Dayhouse: Energy house",
  description: "A house with the power of your solar panels, battery, grid and appliances now.",
  card: DayhouseHouseCard,
  editor: DayhouseHouseCardEditor,
});
registerCard({
  type: "dayhouse-graph-card",
  name: "Dayhouse: Energy graph",
  description: "Your solar, home, battery and grid power over the day, with zoom, past days and months.",
  card: DayhouseGraphCard,
  editor: DayhouseGraphCardEditor,
});
window.dayhouseCardsVersion = version;
