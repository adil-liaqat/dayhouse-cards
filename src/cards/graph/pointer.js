// Fingers and the mouse on the graph and its slider.
const HOLD = 160; // milliseconds before a resting finger reads values
const SIDEWAYS = 6; // pixels; moving this far sideways starts reading at once
const UP_DOWN = 8; // and this far up or down leaves the finger to the page
const CLOSE = { mouse: 10, touch: 24 }; // pixels around an end of the slider

const placeIn = (element, clientX) => {
  const { left, width } = element.getBoundingClientRect();
  return Math.max(0, Math.min(1, (clientX - left) / width));
};
const capture = (element, id) => {
  try {
    element.setPointerCapture(id);
  } catch {
    // the finger is gone already
  }
};

/**
 * Reading values: the mouse as it moves; a finger after a short hold or a move sideways, so the page still scrolls.
 * read(x): pixels from the left of the graph. leave(): the mouse has gone. lift(): the finger has.
 */
export const watchReading = (card, { read, leave, lift }) => {
  let finger = null;
  const xIn = (chart, clientX) => clientX - chart.getBoundingClientRect().left;
  const chartOf = (event) => event.target.closest?.(".chart");
  const forget = () => {
    clearTimeout(finger?.timer);
    finger = null;
  };
  const begin = () => {
    if (finger && !finger.isReading) {
      finger.isReading = true;
      capture(finger.chart, finger.id);
      read(xIn(finger.chart, finger.x));
    }
  };

  card.addEventListener("pointerdown", (event) => {
    const chart = chartOf(event);
    if (!chart || event.pointerType === "mouse") {
      return;
    }
    if (finger) {
      forget(); // a second finger: see watchPinch
      leave();
      return;
    }
    const { clientX: x, clientY: y, pointerId: id } = event;
    finger = { chart, id, x, startX: x, startY: y, isReading: false, timer: setTimeout(begin, HOLD) };
  });
  card.addEventListener("pointermove", (event) => {
    const chart = chartOf(event);
    if (event.pointerType === "mouse") {
      if (chart) {
        read(xIn(chart, event.clientX));
      } else {
        leave();
      }
      return;
    }
    if (event.pointerId !== finger?.id) {
      return;
    }
    finger.x = event.clientX;
    const [sideways, upDown] = [event.clientX - finger.startX, event.clientY - finger.startY].map(Math.abs);
    if (finger.isReading) {
      read(xIn(finger.chart, finger.x));
    } else if (sideways > SIDEWAYS && sideways > upDown) {
      begin();
    } else if (upDown > UP_DOWN) {
      forget();
    }
  });
  card.addEventListener("pointerup", (event) => {
    if (event.pointerId === finger?.id) {
      begin(); // a tap reads too
      forget();
      lift();
    }
  });
  card.addEventListener("pointercancel", forget);
  card.addEventListener("pointerleave", (event) => event.pointerType === "mouse" && leave());
  const keepPageStill = (event) => finger?.isReading && event.cancelable && event.preventDefault();
  card.addEventListener("touchmove", keepPageStill, { passive: false });
  card.addEventListener("contextmenu", (event) => finger && event.preventDefault());
};

/**
 * Two fingers on the graph. start(x) and move(x, stretch): x is the middle of the fingers in pixels from the left,
 * stretch how much further apart they are than at the start.
 */
export const watchPinch = (card, { isOn, start, move }) => {
  let pinch = null;
  const middle = ([a, b]) => (a.clientX + b.clientX) / 2;
  const distance = ([a, b]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  const options = { passive: false }; // the page must not zoom itself

  card.addEventListener(
    "touchstart",
    (event) => {
      const chart = event.target.closest?.(".chart");
      if (chart && event.touches.length === 2 && isOn()) {
        event.preventDefault();
        const { left } = chart.getBoundingClientRect();
        pinch = { left, distance: Math.max(1, distance(event.touches)) };
        start(middle(event.touches) - left);
      }
    },
    options,
  );
  card.addEventListener(
    "touchmove",
    (event) => {
      if (pinch && event.touches.length === 2) {
        event.preventDefault();
        move(middle(event.touches) - pinch.left, distance(event.touches) / pinch.distance);
      }
    },
    options,
  );
  const stop = () => {
    pinch = null;
  };
  card.addEventListener("touchend", stop);
  card.addEventListener("touchcancel", stop);
};

/**
 * The slider. grab(place, reach) says what is held: place is 0 to 1 of its width, reach how near an end counts.
 * drag(held, place) moves it.
 */
export const watchSlider = (card, { grab, drag }) => {
  const held = new Map(); // one for each finger, so two fingers can hold both ends
  card.addEventListener("pointerdown", (event) => {
    const slider = event.target.closest?.(".slider");
    if (!slider || event.button > 0) {
      return;
    }
    const reach = (event.pointerType === "mouse" ? CLOSE.mouse : CLOSE.touch) / slider.clientWidth;
    held.set(event.pointerId, { slider, what: grab(placeIn(slider, event.clientX), reach) });
    capture(slider, event.pointerId);
  });
  card.addEventListener("pointermove", (event) => {
    const { slider, what } = held.get(event.pointerId) || {};
    if (slider) {
      drag(what, placeIn(slider, event.clientX));
    }
  });
  const keepPageStill = (event) => event.target.closest?.(".slider") && event.preventDefault();
  card.addEventListener("touchstart", keepPageStill, { passive: false });
  const release = ({ pointerId }) => held.delete(pointerId);
  card.addEventListener("pointerup", release);
  card.addEventListener("pointercancel", release);
};
