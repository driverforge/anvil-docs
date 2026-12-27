---
description: Run a captured callback again on a development controller, with the arguments it was captured with or an edited copy, using driverforge replay.
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# replay

**Requires:** CLI v2.0.0 or later · **Plans:** [All plans](/platform/plans)

Run a callback the driver already handled again, with the same arguments,
on a development controller: reproduce a bug from a captured event, or check
a fix against the exact input that broke it.

## Usage

```bash
driverforge replay <traceId> --preview
driverforge replay <traceId> --confirm [--invocation <json>]
```

`<traceId>` is the 32-character trace ID of a captured [event](/debug/events),
as shown in Anvil or by [`driverforge events`](/cli/events). `ExecuteCommand`,
`ReceivedFromProxy` and `OnPropertyChanged` events can be replayed.

Choose one of `--preview` and `--confirm`:

- `--preview` shows where the replay would run and the arguments it would
  pass, without running anything.
- `--confirm` runs it. A replay calls the driver for real, so it can have real
  effects on the devices and services the driver controls, and the command
  won't run without it.

By default the callback runs on the controller the event came from. Pass
`--device` to run it on another controller in the organization; the driver
must have reported from that controller, so its instance there is known.

The replay runs on whatever version of the driver is installed now, not the
one that captured the event. Deploy the code you want to test first. The
replayed event carries `replayOf`, the trace ID it replays, so you can tell
the two apart.

## Prerequisites

- You're [signed in](/cli/login) (`driverforge login`) with access to the
  event's project
- The controller is a development controller with the
  [Anvil Agent](/get-started/anvil-agent) installed and running, and the
  driver installed with an SDK that supports calls

## Options

| Option         | Description                                                                                      |
| -------------- | ------------------------------------------------------------------------------------------------ |
| `--preview`    | Show the target and the captured arguments without replaying                                     |
| `--confirm`    | Run the replay                                                                                   |
| `--invocation` | With `--confirm`: an edited copy of the `defaults` object from `--preview`, to run instead       |
| `--device`     | Controller to replay on (name, hostname, or id). Default: the one the event came from            |
| `--org`        | Organization name, slug, or ID                                                                   |
| `--project`    | Project name, slug, or ID                                                                        |

## Output

`--preview` prints the target and what would run:

```json
{
  "controller": "000FFF9BB74C",
  "deviceId": 42,
  "defaults": {
    "kind": "call",
    "name": "ExecuteCommand",
    "args": ["START", { "ID": "7" }]
  }
}
```

`--confirm` queues the replay:

<Tabs groupId="output">
<TabItem value="interactive" label="Interactive">

```text
Replay queued. Trace ID: 9b8a7c6d5e4f3a2b1c0d9e8f7a6b5c4d
```

</TabItem>
<TabItem value="structured" label="Structured">

```json
{
  "status": "queued",
  "traceId": "9b8a7c6d5e4f3a2b1c0d9e8f7a6b5c4d",
  "replayOf": "4f2a9c1b0d3e4f5a6b7c8d9e0f1a2b3c"
}
```

</TabItem>
</Tabs>

`traceId` is the replay's own. Read what it did with
`driverforge events --correlation-id <traceId>`.

## Examples

See what a replay would run:

```bash
driverforge replay 4f2a9c1b0d3e4f5a6b7c8d9e0f1a2b3c --preview
```

Run it:

```bash
driverforge replay 4f2a9c1b0d3e4f5a6b7c8d9e0f1a2b3c --confirm
```

Run it with an argument changed:

```bash
driverforge replay 4f2a9c1b0d3e4f5a6b7c8d9e0f1a2b3c --confirm \
  --invocation '{"kind":"call","name":"ExecuteCommand","args":["START",{"ID":"8"}]}'
```

Run it on a different development controller:

```bash
driverforge replay 4f2a9c1b0d3e4f5a6b7c8d9e0f1a2b3c --confirm --device "Test Rack"
```

## Troubleshooting

- **`input_required`**: neither or both of `--preview` and `--confirm` were
  given. Pass one.
- **`bad_request`**: the trace ID isn't 32 hexadecimal characters, or
  `--invocation` isn't a JSON object or was given with `--preview`.
- **`entry_not_found`**: the event can't be replayed. Only `ExecuteCommand`,
  `ReceivedFromProxy` and `OnPropertyChanged` events from a known driver
  instance can.
- **`device_not_found`**: the driver hasn't reported from the `--device`
  controller, or no controller matches it. Pick a controller the driver runs
  on, or leave out `--device` to use the event's own.
- **`forbidden`**: you don't have access to the event's project. Ask an
  organization admin.
- **A replay is already waiting**: the controller hasn't picked up the last
  one yet. Wait for it to run or expire (30 seconds), then try again.
- **`invalid_response`**: the server didn't confirm the replay. Check Anvil
  for its event before running it again.

## Global flags

Every `driverforge` command also accepts these global flags: `--verbose`/`-v`, `--project-dir`, `--no-tui`, `--no-update-check`, and `--help`/`-h`. See the [overview](/cli/overview#global-flags) for details.
