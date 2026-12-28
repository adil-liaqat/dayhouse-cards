[All cards](../README.md)

# Prayer times

![The prayer now, when it ends, and the iqamah of the mosque](images/prayer-times.png)

Shows the prayer now and when it ends, the times when no prayer is allowed, the iqamah of your mosque, the Hijri date, and Ramadan and Eid.

## Start

**Before you start:** add the [Islamic Prayer Times](https://www.home-assistant.io/integrations/islamic_prayer_times/) integration. The card finds its sensors by itself. You can also choose six sensors of your own.

```yaml
type: custom:dayhouse-prayer-card
```

## Looks

![The path of the sun, the line of the day, the ring, the table and the sky](images/prayer-times-looks.png)

Under **Look** the card has six looks. In YAML it is `look`:

| `look`  | What it shows                                                                              |
| ------- | ------------------------------------------------------------------------------------------ |
| `bar`   | A bar that fills up, and a row of five boxes. This is the default                          |
| `sun`   | The path of the sun, with each prayer where the sun is at that time                        |
| `line`  | The whole day as one line, where each prayer has its own colour                            |
| `ring`  | A ring that gets shorter as the time runs out, beside a list of the prayers                |
| `table` | A plain table with the start and the iqamah of each prayer                                 |
| `sky`   | The sky of the prayer now: dawn, noon, afternoon, sunset or night. The same in both themes |

On a narrow card, the new looks show the prayers under each other.

![The ring, the table and the sky on the morning of Eid](images/prayer-times-eid.png)

On the morning of Eid, the new looks say Eid Mubarak and count down to the Eid prayer.

## Ramadan and Eid

![Left: a day in Ramadan with the fast and Iftar. Right: Eid with its prayer](images/prayer-times-ramadan.png)

In Ramadan the card shows how much of the fast is done, and Iftar and Sehri. On Eid it shows the Eid prayer, with a mosque skyline behind it.

On day 29, before Ramadan, Eid and Dhul Hijjah, admins are asked if the moon was seen. One answer counts for the whole house, and for the calendar card too.

## Iqamah

Each prayer has a time, like 13:15, or minutes after its start, like +5. Friday, Ramadan and Eid can have their own. With `iqamah_on_card`, admins change the times on the card and everyone in the house sees them.

## Language

![The card in Urdu, with simple letters and in Nastaliq](images/prayer-times-urdu.png)

Under **Language** the card speaks English or Urdu, اردو. **Same as Home Assistant** takes the language of your profile, and English when the card does not have it. In Urdu the whole card runs from right to left, also the window of the iqamah times. The settings screen is in English.

Urdu has two kinds of **letters**: simple ones, which every device has, and Nastaliq, as in books. Apple devices have Nastaliq; others need a font like Noto Nastaliq Urdu, and show the simple letters without it.

Is your language missing? [Add it](../README.md#add-a-language): it is one file with phrases.

## Settings

Every setting is on the card's settings screen. The names below are for YAML.

| Setting          | Default          | What it does                                                                                                  |
| ---------------- | ---------------- | ------------------------------------------------------------------------------------------------------------- |
| `source`         | `auto`           | `auto` uses the integration, `sensors` uses `entities` (`fajr`, `sunrise`, `dhuhr`, `asr`, `maghrib`, `isha`) |
| `clock`          | `auto`           | `12`, `24`, or as in Home Assistant                                                                           |
| `language`       | `auto`           | `en` for English, `ur` for Urdu, or as in Home Assistant                                                      |
| `letters`        | `simple`         | For Urdu: `simple` or `nastaliq`                                                                              |
| `iqamah`         | `false`          | Shows the iqamah times of `iqamah_times`                                                                      |
| `iqamah_times`   | minutes after    | For each prayer and `jummah`: a time (`"13:30"`) or minutes after the start (`"+10"`)                         |
| `iqamah_on_card` | `false`          | Admins change the times on the card, for everyone in the house                                                |
| `month_start`    | `calculated`     | How Hijri months start: `calculated`, `saudi` or `pakistan`                                                   |
| `move_date`      | `0`              | Days added to the Hijri date, from `-2` to `2`                                                                |
| `ask_moon`       | `true`           | Asks admins on day 29 if the moon was seen, before Ramadan, Eid and Dhul Hijjah                               |
| `hijri`          | `true`           | Shows the Hijri date                                                                                          |
| `spelling`       | `ramadan`        | `ramadan` or `ramzan`                                                                                         |
| `ramadan`        | `true`           | Shows the fast, Iftar, Sehri and Eid                                                                          |
| `ramadan_iqamah` | `maghrib: "+20"` | `fajr` and `maghrib` in Ramadan                                                                               |
| `eid_prayer`     | not set          | Times for `fitr` and `adha`                                                                                   |
| `skyline`        | `true`           | A mosque skyline on Eid                                                                                       |
| `end_times`      | `true`           | Shows when each prayer ends                                                                                   |
| `no_prayer`      | `20`, `10`, `20` | Minutes `after_sunrise`, `before_dhuhr` and `before_sunset`                                                   |
| `look`           | `bar`            | `bar`, `sun`, `line`, `ring`, `table` or `sky`, see [Looks](#looks)                                           |
| `prayer_row`     | `true`           | Shows the five prayers                                                                                        |
| `progress_bar`   | `true`           | Shows the bar, the sun or the line with the time left; in the ring the note under it                          |
| `title`, `size`  |                  | `size` is `auto`, `compact` or `large`                                                                        |

## Good to know

**Privacy:** the card uses the internet only with `month_start: pakistan`. It then reads announced dates from three public websites (`raw.githubusercontent.com`, `legerise.github.io` and `pakistan-hijri.github.io`) and sends nothing about you. They are not official.

**Dates:** calculated dates can be a day away from the moon sighting in your country. Follow your local mosque when they differ.
