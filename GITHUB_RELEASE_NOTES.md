# modern-thermostat V2.6.2

- Remove automatic temperature writes from dashboard startup, reconnects, and HVAC or window changes. Schedules and external scripts retain control of the setpoint.
- Honor the explicit window automation option. Leave `window_auto_off: false` for externally controlled windows. Reload all dashboards after upgrading.
- Use regular weight for humidity and status readings and keep the trend tooltip at its natural width at both chart edges.
- Credit SmartSphere in the README.
