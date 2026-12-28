<img src="docs/images/icon.svg" width="96" height="96" alt="">

# Dayhouse Cards

Four cards for Home Assistant: prayer times, a calendar, an energy house and an energy graph. You install them together and add the ones you want. Every card has a settings screen, so no YAML is needed. They work in light and dark themes, on phones, tablets and desktops.

**[Try the demo](https://adil-liaqat.github.io/dayhouse-cards/)** in your browser, with sample data. No Home Assistant is needed.

## The cards

### [Prayer times](docs/prayer-times.md)

[![Prayer times](docs/images/prayer-times.png)](docs/prayer-times.md)

The prayer now and when it ends, the iqamah of your mosque, the Hijri date, Ramadan and Eid. **[Setup and settings](docs/prayer-times.md)**

### [Calendar](docs/calendar.md)

[![Calendar](docs/images/calendar.png)](docs/calendar.md)

A month, a week or a day with your calendars, holidays, Hijri dates, Ramadan and Eid. **[Setup and settings](docs/calendar.md)**

### [Energy house](docs/energy-house.md)

[![Energy house](docs/images/energy-house.png)](docs/energy-house.md)

Where your power comes from and goes to right now: solar, battery, grid, home, appliances, and your electric car or motorbike. **[Setup and settings](docs/energy-house.md)**

### [Energy graph](docs/energy-graph.md)

[![Energy graph](docs/images/energy-graph.png)](docs/energy-graph.md)

Your power over the day, with zoom, other days and months. **[Setup and settings](docs/energy-graph.md)**

## Install

Needs Home Assistant 2025.12 or newer.

1. In HACS, open the menu with the three dots and choose **Custom repositories**.
2. Paste `https://github.com/adil-liaqat/dayhouse-cards`, choose the type **Dashboard**, and add it.
3. Open **Dayhouse Cards** in HACS and download it. Reload the page.
4. On your dashboard, choose **Edit**, then **Add card**, and search for "Dayhouse".

Without HACS: copy `dist/dayhouse-cards.js` to `/config/www/`, and add `/local/dayhouse-cards.js` as a resource of the type JavaScript module.

## Try it without Home Assistant

Open the [demo page](https://adil-liaqat.github.io/dayhouse-cards/). It shows the newest code, which can be ahead of the release.

On your own computer: run `npm ci` and `npm run build`, then open `demo/index.html`.

## Add a language

The prayer card can speak any language. The phrases of a language are in one file.

1. Copy `src/languages/en.js`, for example to `fr.js`, and translate the phrases. The words in brackets, like `{time}`, are filled in by the card and can stand anywhere in the phrase.
2. Set its `code`, its `name` as its speakers write it, `ltr` or `rtl`, and the parts of its day for the 12 hour clock.
3. Add it to the list in `src/languages/index.js`.

`npm test` tells which phrases are missing. A missing phrase shows in English.

## Development

```bash
npm run lint     # formatting and code rules
npm run build    # src/ into dist/dayhouse-cards.js, and the demo
npm run check    # no private words or addresses in the files
npm test         # the logic, and the cards in Chromium and WebKit
npm run verify   # all of these
```

`npm run format` puts every file in the right format. `npm run pictures` takes the pictures in `docs/images` again, from the real cards with sample data.

| Folder                    | What is in it                                                                                                                                               |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared`              | What all cards use: the base class, times, the Hijri calendar, windows, the settings screen, values shared by the house                                     |
| `src/languages`           | The phrases of each language                                                                                                                                |
| `src/cards/<name>`        | One card. `config.js` has the settings, `model.js` what the card says, `view.js` the HTML, `fit.js` how text fits, and `editor-data.js` the settings screen |
| `src/cards/graph`         | The graph also has `history.js` and `meters.js` to load data, `readings.js` for the sums, `plot.js` and `bars.js` to draw, and `pointer.js` for fingers     |
| `src/cards/house/drawing` | The picture of the house: the camera, the house, the cables and the labels                                                                                  |
| `demo`                    | The demo page with a small stand-in for Home Assistant                                                                                                      |
| `docs`                    | A page for each card, and the pictures                                                                                                                      |
| `tests`                   | `*.test.mjs` for the logic, `browser/` for the cards in a real browser                                                                                      |

The models draw nothing and the views decide nothing, so the logic can be tested without a browser.

## Licence

MIT
