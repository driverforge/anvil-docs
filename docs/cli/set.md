---
description: Change a driver's property, or point one of its network connections at a new address, on your development controller with driverforge set.
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# set

**Requires:** CLI v2.0.0 or later · **Plans:** [All plans](/platform/plans)

Change a property, or a network connection's address, on the driver on your
development controller, as a dealer would in Composer's Properties or
Connections tab.

## Usage

```bash
driverforge set --property <name> <value> [--driver <file.c4z>] [--driver-id <id>]
driverforge set --connection <name> <address> [--driver <file.c4z>] [--driver-id <id>]
```

Give exactly one of `--property` and `--connection`, then the new value.

**A property** is set to the value, and the driver's `OnPropertyChanged`
handler runs, as it does when someone changes it in Composer. An empty value
clears the property.

**A connection** is one `driver.xml` declares as a network connection
(`<type>4</type>`), named by its `connectionname` or binding ID. The driver
calls `C4:SetBindingAddress` to point it at the address, and each of the
connection's ports disconnects from the old one. The ports marked to
auto-connect reconnect to the new address; the driver reopens the rest as it
normally would. The port numbers stay the ones `driver.xml` declares.
`C4:SetBindingAddress` needs Control4 OS 2.8.0 or later.

The address holds across a redeploy and a controller restart, until it's
changed in Composer or set back to the address saved there. After a restart the
SDK points the connection back at it once the driver's `OnDriverLateInit` has
run, and records that as a `SetBindingAddress` event marked `restored`. It does
this only while the Anvil Agent is installed on the controller.

Either change is recorded as an [event](/debug/events): `OnPropertyChanged`
for a property, `SetBindingAddress` for a connection.

## Prerequisites

- You're [signed in](/cli/login) (`driverforge login`)
- A development controller is [selected](/cli/device), or named with `--device`
- The driver is [deployed](/cli/deploy) to it, with an SDK that supports calls
- The [Anvil Agent](/get-started/anvil-agent) is installed and running on the controller
- For `--connection`, run it from the driver's project, since the connection
  is looked up in its `driver.xml`

## Options

| Option         | Description                                                                 |
| -------------- | --------------------------------------------------------------------------- |
| `--property`   | The property to change, by its name in `driver.xml`                         |
| `--connection` | The network connection to point at an address, by its name or binding ID    |
| `--driver`     | The installed driver's filename, including `.c4z`: the `driver` field of any telemetry entry. Defaults to the project's driver, named from the build configuration |
| `--driver-id`  | The driver's instance ID in the Control4 project: `instances` in a [`deploy`](/cli/deploy) result. Defaults to its one installed instance; with more than one, the command fails with `input_required` and lists them in `details.driver_ids` |
| `--configuration`, `-c` | Build configuration the driver was deployed with, which names its file when `--driver` isn't given |
| `--device`     | Controller to run on (name, hostname, or id); overrides the selected one    |

## Output

<Tabs groupId="output">
<TabItem value="interactive" label="Interactive">

```text
Accepted for delivery. Trace ID: 4f2a9c1b0d3e4f5a6b7c8d9e0f1a2b3c
```

</TabItem>
<TabItem value="structured" label="Structured">

```json
{ "status": "accepted", "traceId": "4f2a9c1b0d3e4f5a6b7c8d9e0f1a2b3c" }
```

</TabItem>
</Tabs>

Read what the driver did with
`driverforge events --correlation-id <traceId>`.

## Examples

Change a property:

```bash
driverforge set --property "Poll Interval" 30
```

Clear it:

```bash
driverforge set --property "Poll Interval" ""
```

Point the driver's device connection at another address, such as a
[device mock](/test/device-mocks) on your machine:

```bash
driverforge set --connection "Device Control" 192.168.1.20
```

## Troubleshooting

- **`usage_error`, no such connection**: `driver.xml` has no network
  connection by that name or binding ID. The error lists the ones it has in
  `details.connections`. For an address the driver reads from a property, use
  `--property` instead.
- **`usage_error`, no network connection**: `driver.xml` declares no
  `<connection>` with `<type>4</type>`.
- **`not_installed`**: `--driver` and `--driver-id` don't name the same
  installed driver.
- **The connection change is recorded as an error**: the controller runs an
  OS older than 2.8.0, which has no `C4:SetBindingAddress`.

## Global flags

Every `driverforge` command also accepts these global flags: `--verbose`/`-v`, `--project-dir`, `--no-tui`, `--no-update-check`, and `--help`/`-h`. See the [overview](/cli/overview#global-flags) for details.
