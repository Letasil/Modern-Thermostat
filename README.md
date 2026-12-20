# Modern Thermostat Card

[![GitHub release](https://img.shields.io/github/v/release/Letasil/modern-thermostat?label=Latest%20Release)](https://github.com/Letasil/modern-thermostat/releases)

Modern Thermostat is a responsive Lovelace card for Home Assistant by [SmartSphere](https://www.smart-sphere.eu/). The trend chart, setpoint history, hover details, and nine language files are included.

## Features

- Standard display view with temperature, operating status, humidity and any available optional sensor values
- HVAC and setpoint controls in standard and compact modes; the trend button appears when its sensor is available
- Compact mode shows room name, status, current temperature, humidity when available, and its two controls
- Fixed-size glass pills for status and humidity; sensor visibility follows available values
- Centers the temperature between the header and controls and aligns available humidity to its top edge in standard and compact mode
- Available valve position, Pi heat demand, and battery percentage are shown automatically
- Built-in temperature trend toggled by a button when a configured trend sensor has a usable value; it joins the thermostat in one continuous card
- Trend line with threshold colors, fading fill, extrema, times, setpoint history, and localized hover
- Optional native Home Assistant window automation with independent delays, device feedback and recovery after restart
- Setpoint buttons send explicit user adjustments. Dashboard loading, reconnecting, and HVAC or window changes use the target reported by Home Assistant.
- Press and hold an individual reading to open its history. Holding the room name or icon opens the thermostat details.
- Expandable, localized editor sections with wide stacked window delay sliders
- German, English, Spanish, French, Dutch, Polish, Russian, Turkish, and Arabic translations
- Home Assistant light and dark theme support

## Native window automation

**New in 2.8.0 · Upgrade from the browser timer.** Close all windows, allow any existing pause to finish and reload all dashboard clients. Open the card editor as a Home Assistant administrator. Select the window contacts, turn on automatic shutoff and set both delays. Under **Window automation**, press **Save window automation to Home Assistant**, wait for the category confirmation, then save the dashboard card. Repeat the server save after changing contacts or delays.

<img src="assets/readme/window-automation.png" width="460" alt="German window automation editor with independent delays, category and save button">

- The card creates one native automation per climate entity and assigns it to the **Modern Thermostat** automation category. It creates the category if necessary. Saving again updates the same automation. The last saved settings for that thermostat apply to every dashboard.
- Home Assistant must support editing automations (normally `automation: !include automations.yaml`), categories and Input Select helpers. The helper `input_select.mt_window_<object_id>` records whether Modern Thermostat paused the device and which HVAC mode to restore. Do not edit or reuse this internal helper. It needs no initial value.
- Any open contact starts the opening delay. With no explicit contact, the automation reads supported window attributes and entity references from the climate entity. Restoration waits for every contact to report closed. Unknown or unavailable contacts cannot cause a restart. Reopening cancels a pending restoration.
- A thermostat already off before opening remains off. The automation restores only the operating mode. It never writes an old target temperature over a newer schedule. An externally selected active mode takes precedence when closing. Home Assistant cannot distinguish a second manual off command from a thermostat already off for ventilation.
- Each command is checked against the reported operating state. Up to three attempts are made with 10-second confirmation windows. A periodic check retries outstanding work when idle, including after a temporary outage. The helper survives a normal restart. Delays start again after a restart or automation reload. A device must report a supported mode for restoration.
- Existing cards retain their previous browser timer until you save the server automation. Once installed, the updated card suppresses local commands even if another dashboard has an old configuration. The server save is separate from dashboard edits. Loading a dashboard alone never creates or deletes automations.
- To disable, close all windows, wait for the pause to finish, switch off the option, press **Remove window automation from Home Assistant**, then save the card. Do this before removing a card or changing its thermostat. The idle helper is retained. The editor refuses to overwrite a modified or foreign automation. If a separate script already handles the same window, use only one controller.

[Window automation tests](tests/window-core.py) · [Test report](tests/README.md)

## UI previews

These previews show the standard card with its built-in trend, the compact layout, and the localized configuration editor. Values and available sensors vary with your Home Assistant entities and theme.

<table>
  <tr>
    <td width="50%" valign="top"><img width="491" height="396" alt="2026-11-20_19h38_46" src="https://github.com/user-attachments/assets/7691e9ee-e32f-40c9-bab9-70260462437d" /></td>
    <td width="50%" valign="top"><img width="426" height="579" alt="2026-11-20_20h21_10" src="https://github.com/user-attachments/assets/1f38e848-0d78-4f83-a04a-d03ac929c69b" /></td>
  </tr>
  <tr>
    <td align="center"><strong>Normal mode with trend</strong></td>
    <td align="center"><strong>Configuration</strong></td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%" valign="top"><img width="491" height="315" alt="2026-11-20_19h39_24" src="https://github.com/user-attachments/assets/7a3d12aa-61c9-43dc-91e9-1e9a7afe7064" /></td>
    <td width="50%" valign="top"><img width="493" height="278" alt="2026-11-20_20h18_40" src="https://github.com/user-attachments/assets/b0bd120f-1fb7-4406-9777-f16362949ec1" /></td>
  </tr>
  <tr>
    <td align="center"><strong>Edit HVAC mode</strong></td>
    <td align="center"><strong>Edit setup</strong></td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%" valign="top"><img width="498" height="199" alt="2026-11-20_19h35_32" src="https://github.com/user-attachments/assets/917610cb-68ee-4f66-adfd-510e65953705" /></td>
    <td width="50%" valign="top"><img width="496" height="216" alt="2026-11-20_19h38_21" src="https://github.com/user-attachments/assets/650e134b-e3ad-4709-87a1-1c17938ab501" /></td>
  </tr>
  <tr>
    <td align="center"><strong>Compact mode</strong></td>
    <td align="center"><strong>Normal mode</strong></td>
  </tr>
</table>

## Installation
> [!NOTE]
> HACS is a third-party community store and is not included in Home Assistant by default.

[![Open your Home Assistant instance and open this repository in HACS or the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=Letasil&repository=modern-thermostat&category=plugin)

### HACS custom repository

1. In HACS, add `https://github.com/Letasil/modern-thermostat` as a **Dashboard** custom repository.
2. Install the card.
3. Add `/local/community/modern-thermostat/modern-thermostat.js` as a JavaScript module resource if HACS has not added it automatically.
4. Reload the browser.

### Home Assistant Marketplace

The release publishes a standalone asset named exactly `modern-thermostat.js`, which Marketplace uses to install the dashboard resource. All nine translations are embedded as a fallback in that file; the repository and manual-install ZIP also keep the JSON language files.

### Manual installation

1. Download the `modern-thermostat-v2.6.2.zip` release asset.
2. Copy `modern-thermostat.js` and the complete `translations/` folder into `config/www/community/modern-thermostat/`.
3. Add the resource as a JavaScript module:

```yaml
resources:
  - url: /local/community/modern-thermostat/modern-thermostat.js?v=2.6.2
    type: module
```

## Configuration

### Minimal

```yaml
type: custom:modern-thermostat
entity: climate.xxxxxx
```

### Example with sensors and an externally managed window contact
Replace xxxxxx with the entity name

```yaml
type: custom:modern-thermostat
    entity: climate.xxxxxx
    name: Badezimmer
    step: 0.5
    show_hvac_modes: true
    show_window_status: true
    show_valve_position: false
    show_battery_warning: false
    battery_warning_level: 25
    window_entities:
      - binary_sensor.bathroom_window
      - binary_sensor.bathroom_skylight
    compact: false
    show_graph: true
    graph_entity: sensor.xxxxxx
    hours_to_show: 24
    graph_line_width: 2
    show_header: true
    show_target_humidity: true
    show_preset: true
    show_fan_mode: true
    show_swing_mode: true
    show_heating_demand: false
    show_humidity: true
    humidity_warning_level: 70
    manual_on_temperature_change: false
    show_control_mode: true
    window_close_delay: 0
    window_open_delay: 0
    humidity_entity: sensor.xxxxxx
    window_auto_off: false
```

When a Home Assistant script handles the window contact, keep `window_auto_off: false`. On window close, the script or device schedule determines the active target. Reload every dashboard client after upgrading so older tabs stop running the previous card. If an existing configuration sets `window_auto_off: true`, the option takes effect after this update.

The graphical editor groups settings under **Thermostat**, **Sensors**, **Display**, and **Window automation**. The Boost option uses the same dimensions as the other mode buttons and highlights when active. Its live remaining-time display appears when the climate entity exposes boost timing data. In standard mode, sensor pills appear when values are available. The Trend button opens or closes the built-in chart when the selected sensor has a usable value. Compact mode keeps room/status, temperature, available humidity, and HVAC/setpoint controls; normal mode retains its HVAC and setpoint buttons. The window feature is disabled by default. When enabled, it turns the thermostat off after the open delay only if Home Assistant reports that the climate entity supports the off mode or TURN_OFF feature. Otherwise, it skips the off command without changing the target temperature. It restores the previous HVAC mode after the close delay. Delay sliders use seconds from 0 to 3600. Window automation runs in the browser while the dashboard is open; use a Home Assistant automation if it must run independently.

### Options

| Option | Type | Default | Description |
|---|---|---:|---|
| `entity` | string | required | Climate entity |
| `name` | string | climate friendly name | Optional display name |
| `icon` | string | automatic | Optional MDI icon |
| `compact` | boolean | `false` | Compact layout with HVAC and setpoint controls |
| `step` | number | `0.5` | Setpoint adjustment step |
| `decimals` | number | `1` | Temperature decimal places |
| `humidity_entity` | string | — | Optional humidity fallback sensor |
| `humidity_warning_level` | number | `70` | Humidity warning threshold |
| `valve_position_entity` | string | — | Optional valve position sensor; climate attributes are also detected |
| `heating_demand_entity` | string | — | Optional Pi heat-demand sensor; shown when a value is available |
| `battery_entity` | string | — | Optional battery percentage sensor (0–100%) |
| `battery_warning_level` | number | `25` | Low-battery threshold in percent |
| `graph_entity` | string | — | Temperature sensor; the built-in trend appears when its value is available |
| `hours_to_show` | number | `24` | Trend time range |
| `graph_line_width` | number | `2` | Temperature trend line width |
| `window_entities` | list | — | Select one or more binary contacts in the sensor section. Any open contact indicates an open window. Automatic restoration waits until every contact reports closed. |
| `window_entity` | string | — | Existing single-contact configurations remain supported. |
| `window_server` | boolean | — | Managed by the editor. Suppresses the old browser timer. Setting this flag alone does not install an automation. |
| `window_auto_off` | boolean | `false` | Turn off while the configured window contact is open, only when the climate entity reports off/turn_off support |
| `window_open_delay_seconds` | number | `60` | Delay before turning off, from 0 to 3600 seconds |
| `window_close_delay_seconds` | number | `180` | Delay before restoring the previous HVAC mode, from 0 to 3600 seconds |

## Compatibility

The card uses Home Assistant climate entities and their available attributes. Sensor displays depend on a usable numeric state or supported numeric attribute. Missing or unavailable values are hidden.

## Release

The release workflow verifies the browser component and package before publishing a release commit. It also supports manual runs. It creates a draft release and a HACS-ready ZIP containing the card and all translations. Review the draft before publishing it.

See [CHANGELOG.md](CHANGELOG.md) and [GITHUB_RELEASE_NOTES.md](GITHUB_RELEASE_NOTES.md) for the version history and release details.

The temperature trend overlays the recorded thermostat setpoint as a dashed yellow step line. In heat/cool mode both target bounds are shown when available.
