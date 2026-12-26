[All cards](../README.md)

# Energy graph

![Solar and home over a day, with peak hours, a power cut and a time without data](images/energy-graph.png)

The power of your day as lines: solar, home, battery, grid, battery level, voltages and appliances. Zoom with the slider, the buttons or two fingers, go back to other days, or see days and months as bars.

## Start

When you add the card, it takes the sensors of an Energy house card on the same dashboard, or of the Energy dashboard.

```yaml
type: custom:dayhouse-graph-card
solar_power:
  - sensor.solar_power_1
  - sensor.solar_power_2
battery_power: sensor.battery_power
grid_power: sensor.grid_power
```

The sensors, `battery_invert`, `grid_invert`, `appliances`, `peak`, `peak_start` and `peak_end` are the same as on the energy house.

## Zoom, other days and months

![Left: the last three hours. Right: twelve months as bars](images/energy-graph-zoom.png)

- **Zoom:** move the ends of the slider, tap a button like 3h, or use two fingers.
- **Read a value:** move the mouse over the graph, or hold a finger on it.
- **Other days:** use the arrows, or tap the title to choose a date.
- **Months:** tap a month to see its days, and a day to open it.

## More lines

![The window with every line and tool](images/energy-graph-lines.png)

"+ More" has every line, the shading and the tools. Each person's choice is remembered on their own device.

## Settings

Every setting is on the card's settings screen. The names below are for YAML.

| Setting         | Default         | What it does                                                                                                                 |
| --------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `lines`         | `[solar, home]` | Lines at first: `solar`, `home`, `battery`, `grid`, `level`, `voltage`, `grid_voltage`, or the sensor of an appliance        |
| `remember`      | `true`          | Remembers what each person chooses under "More", on their device                                                             |
| `totals`        | `true`          | The energy beside each line, for the part of the day that is shown                                                           |
| `power_cuts`    | `true`          | Shades power cuts, from `grid_connected` or else `grid_voltage`                                                              |
| `data_gaps`     | `true`          | Shades times without data                                                                                                    |
| `slider`        | `true`          | The day in small under the graph, with a window to move                                                                      |
| `range_buttons` | `true`          | Buttons for the last hours and the parts of the day                                                                          |
| `pinch`         | `true`          | Zoom with two fingers                                                                                                        |
| `every_reading` | `3`             | Draws every reading when this many hours or less are shown. Otherwise averages of five minutes. `0` is never, `24` is always |
| `past_days`     | `true`          | Arrows and a date to go back to other days                                                                                   |
| `bars`          | `true`          | Months and days as bars                                                                                                      |
| `title`         | `Today`         | The title of today                                                                                                           |
| `highest`       | `true`          | Marks the highest point of solar with its time                                                                               |
| `sun_path`      | `false`         | The path of the sun, with sunrise and sunset                                                                                 |

## Good to know

Home Assistant keeps every reading for ten days, unless you changed that. Older days are drawn from averages of an hour. The bars use the meters of the Energy dashboard. Without those, they come from the average power of solar and home.
