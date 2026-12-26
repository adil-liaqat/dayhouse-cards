// Small helpers for text that has to fit. Elements can carry a shorter text in data-s.
export const isCut = (element) => element.scrollWidth > element.clientWidth + 1;

export const useShortText = (element) => {
  if (element && element.dataset.s) {
    element.textContent = element.dataset.s;
  }
};

export const hide = (element) => {
  if (element) {
    element.classList.add("hide");
  }
};

let canvas = null;
// Where the letters of an element really are, as { top, bottom } in the window: some go far out of their line
export const inkOf = (element) => {
  canvas = canvas || document.createElement("canvas").getContext("2d");
  const { fontWeight, fontSize, fontFamily, direction } = getComputedStyle(element);
  canvas.font = `${fontWeight} ${fontSize} ${fontFamily}`;
  canvas.direction = direction;
  const ink = canvas.measureText(element.textContent);
  const mark = document.createElement("span"); // an empty box stands on the line of the letters
  mark.style.cssText = "display:inline-block;width:0;height:0";
  element.prepend(mark);
  const line = mark.getBoundingClientRect().bottom;
  mark.remove();
  return { top: line - ink.actualBoundingBoxAscent, bottom: line + ink.actualBoundingBoxDescent };
};
