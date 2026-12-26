// A clock that can be set. The cards ask for the time in the usual way, with new Date() and Date.now().
export const RealDate = Date;
let shift = 0;

export const setNow = (date) => {
  shift = date ? Number(date) - RealDate.now() : 0;
};

export const installClock = () => {
  window.Date = class extends RealDate {
    constructor(...parts) {
      if (parts.length) {
        super(...parts);
      } else {
        super(RealDate.now() + shift);
      }
    }
    static now() {
      return RealDate.now() + shift;
    }
  };
};
