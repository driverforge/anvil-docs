---
description: Read the current properties and variables of a driver on your development controller as JSON with driverforge state.
---

# state

**Requires:** CLI v2.0.0 or later · **Plans:** [All plans](/platform/plans)

Read what the driver on your development controller holds right now: its
properties and its variables, as JSON.

## Usage

```bash
driverforge state [--driver <file.c4z>] [--driver-id <id>]
```

The driver's SDK reads its current properties and variables and sends them
back. Properties are listed by name. Variables are listed by variable ID, as
DriverWorks keeps them, each with its name and value. Anything whose name
looks secret, such as a password or token, reads `[redacted]`.

Use it to check what a [`call`](/cli/call) or [`set`](/cli/set) changed.
A [scenario](/test/scenarios) checks the same values with a `state`
expectation.

## Prerequisites

- You're [signed in](/cli/login) (`driverforge login`)
- A development controller is [selected](/cli/device), or named with `--device`
- The driver is [deployed](/cli/deploy) to it, with an SDK that supports state reads
- The controller runs Control4 OS 2.8.0 or later, which the variable read needs
- The [Anvil Agent](/get-started/anvil-agent) is installed and running on the controller

## Options

| Option        | Description                                                              |
| ------------- | ------------------------------------------------------------------------ |
| `--driver`    | The installed driver's filename, including `.c4z`: the `driver` field of any telemetry entry. Defaults to the project's driver, named from the build configuration |
| `--driver-id` | The driver's instance ID in the Control4 project: `instances` in a [`deploy`](/cli/deploy) result. Defaults to its one installed instance; with more than one, the command fails with `input_required` and lists them in `details.driver_ids` |
| `--configuration`, `-c` | Build configuration the driver was deployed with, which names its file when `--driver` isn't given |
| `--device`    | Controller to read from (name, hostname, or id); overrides the selected one |

## Output

The output is always JSON:

```json
{
  "properties": {
    "Poll Interval": "30",
    "API Key": "[redacted]"
  },
  "variables": {
    "1001": { "name": "PUMP_STATE", "value": "Running" },
    "1002": { "name": "SPEED", "value": "2" }
  }
}
```

## Examples

Read the driver's state:

```bash
driverforge state
```

Read one variable:

```bash
driverforge state | jq -r '.variables[] | select(.name == "PUMP_STATE") | .value'
```

## Troubleshooting

- **`driver_state_timeout`**: the driver didn't answer in time. Its SDK is
  likely too old to support state reads: update it and deploy again.
- **`not_installed`**: `--driver` and `--driver-id` don't name the same
  installed driver.

## Global flags

Every `driverforge` command also accepts these global flags: `--verbose`/`-v`, `--project-dir`, `--no-tui`, `--no-update-check`, and `--help`/`-h`. See the [overview](/cli/overview#global-flags) for details.
