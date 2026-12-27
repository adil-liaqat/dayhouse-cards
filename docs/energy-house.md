[All cards](../README.md)

# Energy house

![A house with solar panels, battery and grid, and light that moves along the lines](images/energy-house.png)

A house with the power of your solar panels, battery, grid, appliances and electric vehicles now. Light travels along the lines the way the power goes, and faster with more power. A tap on a number opens its sensor.

## Start

When you add the card, it fills itself in from Home Assistant's Energy dashboard. Each part shows once it has a sensor, so a home without a battery or solar panels looks right too.

```yaml
type: custom:dayhouse-house-card
solar_power:
  - sensor.solar_power_1
  - sensor.solar_power_2
battery_level: sensor.battery_level
battery_power: sensor.battery_power
grid_power: sensor.grid_power
```

## What it tells you

![Left: the evening at peak hours. Right: a power cut](images/energy-house-evening.png)

The words say what happens now: charging, buying, selling, at peak, or no power. The battery changes colour at the two marks you choose, for example where large appliances stop and where the inverter turns off.

## Its look

![Two houses with another roof and other walls, in the light theme](images/energy-house-looks.png)

Choose the view, the roof, the walls and the kind of moving lines. The card follows your light or dark theme.

### Views

![The same house from the side and from the front](images/energy-house-views.png)

**In 3D** you see the house from its long side (`side`), or from a corner with the garage and the gable (`front`). Both show the same, and all other settings work in both.

![The five flat houses: colour picture, line drawing, look inside, blueprint and ring, and the 3D house to compare](images/energy-house-flat.png)

**Flat** there are five more, for a calmer or a smaller card:

| In the settings | `view`      | What it looks like                                                                                                                |
| --------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Colour picture  | `picture`   | A house from the front. The sun moves over the sky, the moon comes at night, and the cable of the grid runs under the ground      |
| Line drawing    | `line`      | A thin outline with each number at its place                                                                                      |
| Look inside     | `inside`    | The house cut open: battery and inverter, the living room, and the two appliances that use most. Vehicles stand in a garage below |
| Blueprint       | `blueprint` | The line drawing as a building plan, blue in every theme                                                                          |
| Ring            | `ring`      | No house. The ring around the home shows how much of its power comes from solar, battery and grid                                 |

They have the same numbers, warnings, moving lines and vehicles as the 3D house, and a tap opens the same sensors. In a small card the numbers move to the top, so they stay easy to read. The colour picture uses your roof and walls, and the look inside your roof. The settings for labels, inverter, battery, grid line and grid pole are for the 3D house.

### Inverter and battery

![The large inverter with the line of light and with the ten lamps, and the plain box with the dark battery](images/energy-house-battery.png)

**Inverter** (`inverter`):

- **Large** (`large`): a white box with a screen. Its four lights are solar, grid, battery and home, and each is grey while nothing flows there.
- **Medium** (`medium`): smaller, with a simple line on the screen.
- **Plain box** (`plain`).

The lamps above the screen of the two white ones are green when all is well. In a power cut the last one turns red.

**Battery** (`battery_look`):

- **Line of light** (`line`): a dark grey battery with one bright line, as high as the charge.
- **Ten lamps** (`lamps`): a white battery with a black panel. Each lamp is 10%.
- **Wide bar of light** (`bar`): a dark battery.

All three change colour at your two marks, and come in three sizes with **Size of the battery** (`battery_size`).

### Several groups of solar panels

![Four groups of panels with their power, from the side and from the front](images/energy-house-solar.png)

With two or more sensors under **Solar**, the roof has a group of panels for each of them, in the order of your list. Up to three are side by side, from four on they lie in two rows. A group that makes no power is grey, and a tap on a group opens its own sensor. With more than 12 sensors the roof stays one field.

- **Split the panels on the roof**: switch it off for one field of panels.
- **Show the power on each group**: writes the power on the panels. Where there is no room for the units, all numbers are in kW. They are hidden when there is no sun, and in a very small card with labels beside each part.

### Labels

![The house with a label beside each part, and with both kinds of labels](images/energy-house-labels.png)

With **Labels** you choose where the numbers are:

| In the settings  | `labels` | What it looks like                                                                                                              |
| ---------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------- |
| At the top       | `top`    | Large numbers over the house, each with a line to its part. Shows the most, also the voltages and where the power comes from    |
| Beside each part | `beside` | Small labels at the solar panels, battery, home and grid. The charge stands on the battery. In a low card the house gets larger |
| Both             | `both`   | The numbers at the top and the small labels. In a very small card, a label without room is left out                             |

### The line to the grid

![Two houses with an overhead wire, one of them during a power cut](images/energy-house-wire.png)

With **Grid line** the grid comes to the house under a **paved path**, or through an **overhead wire** from a pole beside the house.

![The six ends of the grid line](images/energy-house-poles.png)

**Grid pole** (`grid_pole`) is what stands at its end:

| In the settings         | `grid_pole`   | What it looks like                                                                        |
| ----------------------- | ------------- | ----------------------------------------------------------------------------------------- |
| Wooden pole with wires  | `wires`       | Two arms with white insulators, and wires to the street                                   |
| Pole with a transformer | `transformer` | One arm and a grey transformer                                                            |
| Steel tower             | `tower`       | A tower of a power line with three arms                                                   |
| Thin grey pole          | `simple`      | A plain pole                                                                              |
| Street cabinet          | `cabinet`     | A green cabinet at the end of the paved path. The overhead wire has the thin pole instead |
| No pole                 | `none`        | The path or the wire goes on, out of the picture                                          |

### Moving lines

![The house with comets, lightning, round beads and the calm line](images/energy-house-lines.png)

Light travels along the lines the way the power goes. Choose how it looks with **Moving lines**, or `line_style` in YAML:

| In the settings           | `line_style` | What it looks like                                                                 |
| ------------------------- | ------------ | ---------------------------------------------------------------------------------- |
| Glowing dashes            | `dashes`     | Short dashes of light                                                              |
| Narrow glowing dashes     | `narrow`     | The same, as narrow as the line itself                                             |
| Lit lines with white dots | `dots`       | The whole line is lit, with small white dots                                       |
| Comets                    | `comets`     | A bright head with a tail that fades                                               |
| Lightning                 | `lightning`  | A jagged bolt shoots along the line and fades where it arrives                     |
| Shooting light            | `shooting`   | The same with a smooth line                                                        |
| Round beads               | `beads`      | Glowing balls with a white centre                                                  |
| Calm line                 | `calm`       | Nothing travels. The line is thicker with more power, and its glow breathes slowly |

With **Faster lines with more power** switched off, all lines keep one speed, and the calm line one thickness. **Speed of the lines** then chooses how fast they move, from very slow to very fast. Lines stand still for people who have asked their device for less movement.

### Car and motorbike

![A car on the driveway before the open garage, and a car with a motorbike in front of the house](images/energy-house-vehicles.png)

Show an electric car, an electric motorbike, or both. Under **Car and motorbike** choose the sensor with the charging power, the one with the charge, or both. Pink light travels to the vehicle while it charges, a pink bar on it shows how full it is, and a label beside it has the numbers. A tap opens its sensor.

- **Where they stand**: on the driveway before the open garage, or in front of the house. **What fits best** takes the place that leaves the house larger.
- **Plugged in or at home**: a sensor of the plug, or a device tracker. When the vehicle is away, its place is empty and the label says so. While it charges it is always shown.
- **Take charging off the Home number**: turn this on when the power of your home counts the charger too, so the Home number is what the house itself uses.

## Settings

Every setting is on the card's settings screen. The names below are for YAML.

| Setting                                             | Default          | What it does                                                                                                      |
| --------------------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------- |
| `solar`, `battery`, `grid`                          | `true`           | Show or hide a part                                                                                               |
| `solar_power`                                       | none             | One power sensor for each group of panels                                                                         |
| `solar_split`                                       | `true`           | A group of panels on the roof for each sensor                                                                     |
| `solar_numbers`                                     | `false`          | The power of each group on its panels                                                                             |
| `battery_level`, `battery_power`, `battery_voltage` | none             | The charge in percent, the power, and the voltage                                                                 |
| `battery_invert`                                    | `false`          | `true` when a plus number means charging                                                                          |
| `big_loads_off`, `shutdown`                         | `60`, `20`       | Marks on the battery, in percent                                                                                  |
| `grid_power`, `grid_voltage`                        | none             | The power and the voltage                                                                                         |
| `grid_invert`                                       | `false`          | `true` when a plus number means selling                                                                           |
| `grid_connected`                                    | none             | A sensor that is off during a power cut                                                                           |
| `home_power`                                        | worked out       | The power of the home. Without it, the card adds up solar, battery and grid                                       |
| `appliances`, `totals`                              | none             | Sensors. Each can be an id, or an `entity` with a `name`                                                          |
| `peak`                                              | `false`          | Your power has peak hours                                                                                         |
| `peak_start`, `peak_end`                            | `17:00`, `21:00` | Times, or sensors and helpers that hold one                                                                       |
| `day_bar`                                           | `true`           | The day with its peak hours at the top                                                                            |
| `show_totals`                                       | `true`           | Totals under the house                                                                                            |
| `car`, `motorbike`                                  | `true`           | Show or hide a vehicle that has a sensor                                                                          |
| `car_power`, `motorbike_power`                      | none             | The charging power                                                                                                |
| `car_level`, `motorbike_level`                      | none             | The charge in percent                                                                                             |
| `car_home`, `motorbike_home`                        | none             | Plugged in or at home. Off, or another place, means away                                                          |
| `car_color`                                         | `white`          | `white`, `red`, `blue`, `grey` or `black`                                                                         |
| `vehicle_place`                                     | `auto`           | `auto`, `driveway` or `front`                                                                                     |
| `home_without_charging`                             | `false`          | Takes the charging power off the Home number                                                                      |
| `labels`                                            | `top`            | `top`, `beside` or `both`. See [Labels](#labels)                                                                  |
| `view`                                              | `side`           | `side`, `front`, `picture`, `line`, `inside`, `blueprint` or `ring`. See [Views](#views)                          |
| `roof`                                              | `charcoal`       | `charcoal`, `terracotta` or `slate`                                                                               |
| `walls`                                             | `blue`           | `blue`, `white` or `sand`                                                                                         |
| `inverter`                                          | `large`          | `large`, `medium` or `plain`. See [Inverter and battery](#inverter-and-battery)                                   |
| `battery_look`                                      | `line`           | `line`, `lamps` or `bar`                                                                                          |
| `battery_size`                                      | `medium`         | `small`, `medium` or `large`                                                                                      |
| `grid_line`                                         | `path`           | `path` for a paved path, `wire` for an overhead wire                                                              |
| `grid_pole`                                         | `wires`          | `wires`, `transformer`, `tower`, `simple`, `cabinet` or `none`. See [The line to the grid](#the-line-to-the-grid) |
| `line_style`                                        | `dashes`         | See [Moving lines](#moving-lines)                                                                                 |
| `arrows`                                            | `false`          | Arrow tips on the lines                                                                                           |
| `flow_speed`                                        | `true`           | Faster lines when more power flows, or a thicker `calm` line                                                      |
| `line_speed`                                        | `normal`         | The speed of all lines when `flow_speed` is `false`: `very_slow`, `slow`, `normal`, `fast` or `very_fast`         |
