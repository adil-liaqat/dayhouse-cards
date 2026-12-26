// What the colours of the calendar mean.
export const TODAY = "#2a6fdb";
export const HOLIDAY = "#4db6ac";
export const FAST = "#9575cd";
export const EID_COLOR = { fitr: "#e0a030", adha: "#2c8a5f" };

// The colour of an event: an Eid, a holiday, or that of its calendar
export const eventColor = (event, config) => {
  if (event.eid) {
    return EID_COLOR[event.eid];
  }
  if (event.cal === config.holidays) {
    return HOLIDAY;
  }
  return config.calendars.find(({ entity }) => entity === event.cal)?.color;
};
