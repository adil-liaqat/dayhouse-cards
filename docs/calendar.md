[All cards](../README.md)

# Calendar

![A month with Hijri dates, a holiday and what comes next](images/calendar.png)

A month, a week or a day with your calendars, holidays, Hijri dates, Ramadan and Eid. Tap a day to see its events and, in Ramadan, Sehri and Iftar. Sehri and Iftar need the Islamic Prayer Times integration.

## Start

```yaml
type: custom:dayhouse-calendar-card
holidays: calendar.holidays
calendars:
  - calendar.family
  - entity: calendar.work
    color: "#64b5f6"
```

## Month, week and day

![The week as a list of days, and a day with its hours](images/calendar-week-day.png)

The card shows a month. Under **Month, week and day** you can add a week and a day, and choose the one it opens with. A switch under the title changes between them, and the arrows and a swipe go to the next month, week or day. The card has the same size in every view.

| View | `list`                                                                | `hours`                                                           |
| ---- | --------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Week | A row for each day with its events. Names stay readable on a phone    | Seven columns with the hours. Best on a wide card                 |
| Day  | Large lines with the time and the calendar, and what the next day has | The day from morning to evening, with a red line for the time now |

![The week with hours, and a day of Ramadan as a list](images/calendar-week-day-more.png)

In Ramadan the week shows Iftar, and the day shows Sehri and Iftar. With **Prayer times** the day shows the prayers between the hours of today. They need the Islamic Prayer Times integration.

```yaml
views: [month, week, day]
first_view: week
```

## Any month and year

![The window with the months of a year](images/calendar-months.png)

Tap the name of the month to go further: tap a month, or tap the year to see twelve years at once.

## Ramadan and Eid

![Left: Ramadan coloured in February. Right: Eid in March](images/calendar-ramadan.png)

Tap a day of Ramadan to see Sehri and Iftar of the whole month. When the moon was seen on another day than expected, admins move the month here.

![The window of a day in Ramadan with Sehri and Iftar](images/calendar-day.png)

## Lines, bars and one band

Under **Look** and **Hijri date and Ramadan** you can choose how the month looks: dots or colour bars for the events, lines between the weeks, and Ramadan as separate days or as one band. The names of the days can be thin, with that of today in blue, and the weekend can be grey. Each works with the others.

![Left: lines and colour bars. Right: Ramadan as one band](images/calendar-looks.png)

## Settings

Every setting is on the card's settings screen. The names below are for YAML.

| Setting                                            | Default              | What it does                                                                                                            |
| -------------------------------------------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `holidays`                                         | none                 | A calendar whose days are coloured                                                                                      |
| `calendars`                                        | none                 | Calendars whose days get a dot or a bar. Each can have a `color` and a `name` in YAML                                   |
| `views`                                            | `[month]`            | Any of `month`, `week` and `day`. With more than one there is a switch under the title                                  |
| `first_view`                                       | `month`              | The view the card opens with                                                                                            |
| `week_style`                                       | `list`               | `list` for a list of days, `hours` for seven columns                                                                    |
| `day_style`                                        | `hours`              | `hours`, or `list`                                                                                                      |
| `prayer_times`                                     | `false`              | Prayer times between the hours of today                                                                                 |
| `day_details`                                      | `true`               | Opens a day when it is tapped                                                                                           |
| `month_start`, `move_date`, `ask_moon`, `spelling` |                      | The same as on the prayer card. The answer on day 29, and a month moved by a day, count for both cards and for everyone |
| `hijri`                                            | `true`               | Shows Hijri dates                                                                                                       |
| `ramadan`                                          | `true`               | Colours Ramadan and Eid                                                                                                 |
| `ramadan_style`                                    | `days`               | `days` colours each day of Ramadan, `band` draws one band from the first fast to the last                               |
| `upcoming`                                         | `true`               | Shows what comes next under the month                                                                                   |
| `upcoming_count`, `upcoming_days`                  | `3`, `60`            | How many lines, and how many days ahead                                                                                 |
| `event_style`                                      | `dots`               | How the month shows events: `dots`, or `bars` for a bar under the day with a piece for each event                       |
| `week_lines`                                       | `false`              | A line above every week of the month                                                                                    |
| `weekday_names`                                    | `letter`             | `letter` for M, T, W, or `short` for Mon, Tue, Wed. In a card without room for these, it stays one letter               |
| `names_style`                                      | `plain`              | `plain` for small grey names of the days, or `today` for thin ones with the name of today in blue                       |
| `week_start`                                       | `auto`               | `monday`, `sunday`, `saturday`, or as in Home Assistant                                                                 |
| `weekend`                                          | `[saturday, sunday]` | The days of the weekend                                                                                                 |
| `highlight_weekend`                                | `true`               | A soft band behind the weekend. Off: the numbers of these days are in a softer colour                                   |
| `weekend_color`                                    | `violet`             | The colour of this band: `violet` or `grey`                                                                             |
| `soft_weekend`                                     | `false`              | The names and dates of the weekend are thin and grey                                                                    |
| `month_picker`                                     | `true`               | A tap on the name of the month opens a window to go to any month, up to 20 years back or ahead                          |
| `older_months`                                     | `true`               | The left arrow goes back before this month                                                                              |
| `swipe`                                            | `true`               | A swipe changes the month, week or day                                                                                  |
| `color_guide`                                      | `true`               | The meaning of the colours at the bottom                                                                                |
