# Modern Thermostat · Window automation checks

![Native automation editor](../assets/readme/window-automation.png)

The browser suite uses the card with simulated Home Assistant states. Run `python3 tests/browser.py` with Google Chrome available as `google-chrome`. It includes existing thermostat, compact view, history, boost, setpoint, graph, contact and editor regression checks plus native provisioning, category reuse, multiple dashboards, removal and permission checks.

Run `python tests/window-core.py` from the repository root in an environment with Home Assistant Core and its frontend dependencies, PyYAML and Node.js. The test uses a temporary configuration and a loopback HTTP server. Set MT_PORT to choose another port. The client extracts the provisioning functions from the shipped JS module. The test sends their requests to real Core APIs. No dashboard or live device is required.

| Environment | Result |
| --- | --- |
| Chrome 159, Edge 159, Firefox 162 on macOS | 145 checks per browser. Chrome and Edge also checked editor width at 390, 520 and 820 pixels. |
| Core 2025.1.0, 2026.12.2 and 2026.12.0b7 | Creation, re-saving, one category, entity registry assignment, removal, both off services, explicit and built-in contacts, unknown states, changed target, interrupted windows, unavailable mode, service failure, unconfirmed command, delayed off response, reload and restart passed. |

The tests use simulated climate services and contacts. They do not measure radio connectivity, valve motion, the user's live configuration or physical phones. The editor screenshot uses a stand-in Home Assistant switch.
