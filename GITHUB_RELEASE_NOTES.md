# Modern Thermostat v2.8.0

## Window automation in Home Assistant

- The thermostat can now pause and resume without an open dashboard. Home Assistant stores the previous HVAC mode, confirms device responses and retries interrupted commands.
- One automation per thermostat is assigned to the **Modern Thermostat** category. The editor creates the category and a persistent helper when needed.
- Existing contacts, delay settings and display options remain supported. An already switched-off thermostat stays off. Restoring the mode does not write a stale temperature over your schedule.

### One-time activation

After updating, reload every dashboard client. With windows closed and the thermostat back in its usual mode, open **Window automation** in the card editor as an administrator. Enable the option, press **Save window automation to Home Assistant**, wait for the category confirmation, then save the card. Repeat the server save after changes. Existing browser-based setups remain local until you do this.

### Einmalige Aktivierung

Nach dem Update alle Dashboard-Clients neu laden. Bei geschlossenen Fenstern und regulärem Heizbetrieb als Administrator im Karteneditor unter **Fensterautomation** die Funktion aktivieren und **Fensterautomatik in Home Assistant speichern** drücken. Die Bestätigung der Kategorie abwarten, dann die Karte speichern. Nach Änderungen erneut in Home Assistant speichern.

[Instructions and screenshot](https://github.com/Letasil/Modern-Thermostat/blob/v2.8.0/README.md) · [Test report](https://github.com/Letasil/Modern-Thermostat/blob/v2.8.0/tests/README.md) · [SmartSphere](https://www.smart-sphere.eu/)
