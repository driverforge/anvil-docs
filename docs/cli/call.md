---
description: Run a Control4 callback or any global function in a driver on your development controller with driverforge call.
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# call

**Requires:** CLI v2.0.0 or later · **Plans:** [All plans](/platform/plans)

Make the driver on your development controller do something without anyone
touching Navigator: run a Control4 callback, or any global function the driver
defines, with the arguments you choose.

## Usage

```bash
driverforge call <function> [arguments] [--driver <file.c4z>] [--driver-id <id>]
```

`<function>` is a Control4 callback such as `ExecuteCommand`,
`ReceivedFromProxy`, `UIRequest`, `OnTimerExpired` or `OnDriverLateInit`, or a
global function the driver defines. A callback runs the driver's own handler,
exactly as when Control4 calls it.

`[arguments]` is one JSON array, passed in order. Control4 passes command
parameters as strings, so quote a number that stands for one (`"50"`). An
argument can't be `null`. Leave it out to call the function with no
arguments.

The function name must be a Lua identifier. Lua's own functions, such as
`print` or `require`, are refused. A function the driver doesn't define is
recorded as not implemented.

The call runs through the driver's SDK, which records it as an
[event](/debug/events) with its arguments and result. The command returns as
soon as the controller accepts the call, with a trace ID to read what happened.

## Prerequisites

- You're [signed in](/cli/login) (`driverforge login`)
- A development controller is [selected](/cli/device), or named with `--device`
- The driver is [deployed](/cli/deploy) to it, with an SDK that supports calls
- The [Anvil Agent](/get-started/anvil-agent) is installed and running on the controller

## Options

| Option        | Description                                                         |
| ------------- | ------------------------------------------------------------------- |
| `--driver`    | The installed driver's filename, including `.c4z`: the `driver` field of any telemetry entry. Defaults to the project's driver, named from the build configuration |
| `--driver-id` | The driver's instance ID in the Control4 project: `instances` in a [`deploy`](/cli/deploy) result. Defaults to its one installed instance; with more than one, the command fails with `input_required` and lists them in `details.driver_ids` |
| `--configuration`, `-c` | Build configuration the driver was deployed with, which names its file when `--driver` isn't given |
| `--device`    | Controller to run on (name, hostname, or id); overrides the selected one |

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

Read what the driver did with the trace ID:

```bash
driverforge events --correlation-id 4f2a9c1b0d3e4f5a6b7c8d9e0f1a2b3c
driverforge logs --correlation-id 4f2a9c1b0d3e4f5a6b7c8d9e0f1a2b3c
```

## Examples

Send a command, as a programming action would:

```bash
driverforge call ExecuteCommand '["START",{"ID":"7"}]'
```

Send a proxy command on binding 5001, naming the driver and instance, as you
would outside its project or with more than one installed:

```bash
driverforge call ReceivedFromProxy '[5001,"ON",{}]' --driver poolpump.c4z --driver-id 42
```

Run a timer's handler now instead of waiting for it:

```bash
driverforge call OnTimerExpired '[3]'
```

To run the same calls as a repeatable test with checks on each, write a
[scenario](/test/scenarios).

## Troubleshooting

- **`bad_request`**: the function name isn't a Lua identifier, or the
  arguments aren't a JSON array without nulls.
- **`not_installed`**: `--driver` and `--driver-id` don't name the same
  installed driver. Check the filename and instance ID in Composer.
- **Agent unreachable or out of date**: the Anvil Agent isn't running, or is
  too old to take calls. See the [agent docs](/get-started/anvil-agent) and
  [`driverforge upgrade`](/cli/upgrade).

## Global flags

Every `driverforge` command also accepts these global flags: `--verbose`/`-v`, `--project-dir`, `--no-tui`, `--no-update-check`, and `--help`/`-h`. See the [overview](/cli/overview#global-flags) for details.
