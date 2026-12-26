// Tells when a finger moves sideways over an element. The end of a swipe is not a tap on what lies under it.
const MIN_DISTANCE = 45;
const MAX_TIME = 900; // milliseconds
const STEEPNESS = 1.7; // how much more sideways than up or down
const SCREEN_EDGE = 20; // a swipe from the edge of the screen belongs to the phone
const NO_TAP = 400; // milliseconds after a swipe

// isOn(): whether swipes are wanted now. swiped(direction): 1 to the left, -1 to the right.
export const watchSwipes = (element, isOn, swiped) => {
  let start = null;
  let lastSwipe = 0;
  const forget = () => {
    start = null;
  };
  const passive = { passive: true };

  element.addEventListener(
    "touchstart",
    ({ touches }) => {
      const [touch] = touches;
      const isWanted = isOn() && touches.length === 1 && touch.clientX > SCREEN_EDGE;
      start = isWanted ? { x: touch.clientX, y: touch.clientY, time: Date.now() } : null;
    },
    passive,
  );
  element.addEventListener("touchmove", ({ touches }) => touches.length > 1 && forget(), passive);
  element.addEventListener("touchcancel", forget, passive);
  element.addEventListener(
    "touchend",
    ({ changedTouches: [touch] }) => {
      const from = start;
      forget();
      if (!from || !touch || Date.now() - from.time > MAX_TIME) {
        return;
      }
      const sideways = touch.clientX - from.x;
      const upDown = touch.clientY - from.y;
      if (Math.abs(sideways) < MIN_DISTANCE || Math.abs(sideways) < STEEPNESS * Math.abs(upDown)) {
        return;
      }
      lastSwipe = Date.now();
      swiped(sideways < 0 ? 1 : -1);
    },
    passive,
  );
  const ignoreTap = (event) => {
    if (Date.now() - lastSwipe < NO_TAP) {
      event.stopImmediatePropagation();
      event.preventDefault();
    }
  };
  element.addEventListener("click", ignoreTap, true);
};
