// Every language has every phrase, with the same values in it, and can be chosen.
import assert from "node:assert/strict";
import test from "node:test";
import { dayPart, LANGUAGES, languageFor, translator } from "../src/languages/index.js";
import { makeClock, span } from "../src/shared/time.js";

const [english, ...others] = LANGUAGES;
const formsOf = (phrase) => (typeof phrase === "object" ? Object.values(phrase) : [phrase]);
const valuesOf = (text) => [...new Set(text.match(/\{\w+\}/g) || [])].sort().join(" ");

for (const language of others) {
  test(`${language.code}: every phrase is translated, and has the same values in it`, () => {
    const missing = Object.keys(english.phrases).filter((key) => !language.phrases[key]);
    const unknown = Object.keys(language.phrases).filter((key) => !english.phrases[key]);
    assert.deepEqual(missing, [], "not translated");
    assert.deepEqual(unknown, [], "not used by any card");
    for (const [key, phrase] of Object.entries(language.phrases)) {
      const expected = valuesOf(formsOf(english.phrases[key])[0]);
      formsOf(phrase).forEach((form) => assert.equal(valuesOf(form), expected, `${key}: ${form}`));
      assert.ok(typeof phrase === "string" || phrase.other, `${key} needs the form "other"`);
    }
  });

  test(`${language.code}: a name, a direction, dates and the parts of the day`, () => {
    assert.ok(language.name);
    assert.ok(["ltr", "rtl"].includes(language.direction));
    assert.doesNotMatch(new Date(2026, 11, 23).toLocaleDateString(language.locale), /Invalid/);
    for (let hour = 0; hour < 24; hour++) {
      assert.ok(dayPart(language, hour), `hour ${hour}`);
    }
  });
}

test("the language is the chosen one, else that of Home Assistant, else English", () => {
  const code = (setting, hass) => languageFor(setting, hass).code;
  assert.equal(code("ur", { language: "en" }), "ur");
  assert.equal(code("auto", { locale: { language: "ur" } }), "ur");
  assert.equal(code("auto", { language: "ur-PK" }), "ur");
  assert.equal(code("auto", { language: "tlh" }), "en");
  assert.equal(code("auto", undefined), "en");
});

test("phrases with values, numbers and times", () => {
  const urdu = translator(languageFor("ur"));
  assert.equal(urdu("until", { time: "5:34" }), "5:34 تک");
  assert.equal(urdu("no such phrase in Urdu or English") ?? "", "");
  const from = new Date(2026, 11, 23, 12);
  const after = (minutes) => span(from, new Date(Number(from) + minutes * 60000), urdu);
  assert.equal(after(12), "12 منٹ");
  assert.equal(after(65), "1 گھنٹہ 5 منٹ");
  assert.equal(after(130), "2 گھنٹے 10 منٹ");
  const clock = makeClock({}, "12", urdu);
  const texts = [5, 12, 15, 18, 22].map((hour) => clock(new Date(2026, 11, 23, hour, 30)));
  assert.deepEqual(texts, ["صبح 5:30", "دوپہر 12:30", "سہ پہر 3:30", "شام 6:30", "رات 10:30"]);
  assert.equal(makeClock({}, "24", urdu)(new Date(2026, 11, 23, 15, 30)), "15:30");
});
