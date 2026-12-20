# Changelog

All notable changes to **Modern Thermostat Card** are documented here.

Format: `major.minor.patch` — [Semantic Versioning](https://semver.org/)

---
## 2.8.0

- The thermostat can now pause and resume without an open dashboard. Home Assistant stores the previous HVAC mode, confirms device responses and retries interrupted commands.
- One automation per thermostat is assigned to the **Modern Thermostat** category. The editor creates the category and a persistent helper when needed.
- Existing contacts, delay settings and display options remain supported. An already switched-off thermostat stays off. Restoring the mode does not write a stale temperature over your schedule.

- One-time migration in the editor is required. See the [activation instructions](README.md#native-window-automation).

## 2.7.2

- Rapid temperature adjustments now send the final setpoint after a short pause and verify the reported target. Delayed echoes of earlier clicks no longer reset the adjustment.

## 2.7.1

- Reduce the setpoint trend line from 2 px to 1 px in both light and dark themes.

## 2.7.0

- The existing temperature trend now overlays the recorded thermostat setpoint as a dashed yellow step line, with separate bounds for heat/cool targets and colors for light and dark themes.

## 2.6.3

- Configure multiple window contacts. The automation turns the thermostat off after any selected contact opens and restores the previous HVAC mode only after all selected contacts report closed.
- Keep existing single-contact `window_entity` configurations compatible.

## 2.6.2

- Remove automatic temperature writes from dashboard startup, reconnects, and HVAC or window changes. Schedules and external scripts retain control of the setpoint.
- Honor the explicit window automation option. Leave `window_auto_off: false` for externally controlled windows. Reload all dashboards after upgrading.
- Use regular weight for humidity and status readings and keep the trend tooltip at its natural width at both chart edges.
- Credit SmartSphere in the README.

## 2.6.1

- Mode buttons fill each row from left to right, with extra rows above. The menu height follows its content. Status readings use the same secondary text color as the Trend button.

## 2.6.0

- Preserve the previous setpoint across connection loss, incomplete climate updates and off/on transitions. Automatic recovery only raises a reported minimum after the device reports valid limits.
- Show unconfirmed setpoints in red until Home Assistant reports the requested temperature, including during automatic recovery.
- Press and hold a reading to open its history. Entity readings use Home Assistant’s history view, and attribute readings show recorded values for the selected attribute. Mode labels and control tooltips are aligned across all nine languages.

## 2.5.4 - 2026-11-22

- Publish `modern-thermostat.js` as a standalone release asset with the exact filename Home Assistant Marketplace resolves.
- Embed all nine translations as a built-in fallback for Marketplace single-file installs while keeping the JSON language files for repository and manual installs.
- Validate embedded translations against the JSON sources and keep the manual ZIP contents at its root.

## 2.5.3 - 2026-11-21

- Persist the last confirmed setpoint per climate entity in browser storage so it survives dashboard and browser reloads.
- After the thermostat is switched back to an active HVAC mode, restore the saved setpoint if the integration replaced it with its minimum temperature.
- Apply the same recovery to window-contact automation and retry briefly until Home Assistant reports the restored target.
- Validate matching internal and repository versions, identical root/dist card files, and matching valid translation files before release.

## 2.5.2 - 2026-11-20

- Corrected the HACS dashboard layout: the card and all runtime translations are now under `dist/`, the default branch is available for review installs, and repository validation checks the same layout.
- Kept the built-in trend dependency-free, with threshold-colored temperature, setpoint history, extrema, times, and localized hover details.
- Preserved the last confirmed setpoint and restored it when an unsupported off request drops the target to the minimum value.
- Added availability-based sensor pills for humidity, valve position, Pi heat demand, and battery percentage; missing values remain hidden.
- Improved Boost sizing, active coloring, and remaining-time display when the entity exposes timing data.
- Refined standard and compact temperature/humidity alignment; compact mode keeps only the room/status, temperature, available humidity, and HVAC/setpoint controls.
- Localized editor labels, humidity units, and trend hover text across nine languages; stacked the window-delay sliders and removed the Design section.
- Added current README previews for standard mode, compact mode, and the configuration editor.

## 2.5.1 - 2026-11-14

- Fixed HACS/Marketplace installation by placing the card and translations in the repository root and declaring `content_in_root`.

## 2.5.0 - 2026-11-14

This release bundled the development changes since the published 2.4.0 release.

- Added a built-in, full-width temperature trend with mini-graph-card-style smoothing, threshold colors, fading fill, extrema, times, setpoint history, and localized hover. No external graph card is required.
- Highlighted the displayed setpoint while it differs from the climate entity's reported target.
- Added optional window-contact shutdown with separate adjustable open and close delays.
- Restored the optional Pi heat-demand display beside valve position and added battery-voltage display.
- Added translations for German, English, Spanish, French, Dutch, Turkish, Russian, Arabic, and Polish.
- Swapped the positions of Heat and Boost in the mode chooser when both are available.
- Fixed trend rendering, localized hover fallbacks, and kept the hover panel inside the graph frame.
