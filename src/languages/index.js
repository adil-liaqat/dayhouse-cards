// The languages a card can speak. To add one: copy en.js, translate its phrases, and put it in this list.
// The tests tell which phrases are missing.
import { en } from "./en.js";
import { ur } from "./ur.js";

export const LANGUAGES = [en, ur];
const find = (code) => LANGUAGES.find((language) => language.code === code);

// setting: the code of a language, or "auto" for that of Home Assistant
export const languageFor = (setting, hass) =>
  find(setting) || find((hass?.locale?.language || hass?.language || "").split("-")[0]) || en;

// Turns an element into the language: its direction, and the class of the chosen letters
export const speakIn = (element, language, letters) => {
  element.dir = language.direction;
  element.lang = language.code;
  for (const kind of Object.keys(language.letters || {})) {
    element.classList.toggle(kind, kind === letters);
  }
};

// A phrase, or its form for this number: one, other, and whatever else the language has
const formOf = (forms, number, code) => {
  if (typeof forms !== "object") {
    return forms;
  }
  return forms[new Intl.PluralRules(code).select(number)] ?? forms.other;
};

// Gives t("until", { time: "5:34 PM" }), which puts the values into the phrase
export const translator = (language) => {
  const t = (key, values = {}) => {
    const text = formOf(language.phrases[key] ?? en.phrases[key] ?? "", values.n, language.code);
    return text.replace(/\{(\w+)\}/g, (whole, name) => values[name] ?? whole);
  };
  t.language = language;
  return t;
};
export const english = translator(en);

export const dayPart = ({ day_parts: parts }, hour) => {
  const starts = Object.keys(parts).map(Number);
  return parts[Math.max(...starts.filter((start) => start <= hour))];
};
