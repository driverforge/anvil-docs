---
description: Run multi-step scenarios against a driver on your development controller, and record them from a session you went through by hand, with driverforge scenario.
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# scenario

**Requires:** CLI v2.0.0 or later · **Plans:** [All plans](/platform/plans)

Run [scenarios](/test/scenarios), scripts that drive a driver through a
multi-step flow on your development controller and check what happened at
each step, or record one from a flow you went through by hand.

## Usage

```bash
driverforge scenario run [file...] [options]
driverforge scenario record [options]
```

### scenario run

Runs the scenario files given, or every file in the project's `scenarios/`
folder, against the driver on the selected controller: the deployed driver,
or your local code while [`driverforge run`](/cli/run) is running. Each `call`
and `set` step really calls the driver, with real effects on the devices and
services it controls.

The CLI works out what to run against from the project, so a scenario needs
no per-developer settings:

- **The driver** is the file a deploy of the project installs. If you
  deployed with a build configuration, pass the same `-c`, since the
  configuration names the file.
- **The instance** is the one installed on the controller. With several
  installed, the run fails with `input_required` and lists them in
  `details.driver_ids`: choose one with `--driver-id`, or set `driverId` in
  [`.driverforge/test.json`](/test/scenarios#test-settings).

### scenario record

Writes a scenario from the calls made to the driver in a window of time: go
through a flow once in the Control4 app, or drive it with `driverforge call`
and `set`, then record it. It keeps the calls the scenario has to make again
to behave the same:

- each `ExecuteCommand`, `ReceivedFromProxy` and `UIRequest` becomes a `call`
  step, and each property change a `set` step, so the scenario starts from the
  property values you had;
- each call to one of the driver's own functions becomes a `call` step;
- each connection pointed at a new address becomes a `set` step, named as the
  project's `driver.xml` names it. Record from the driver's project for these;
  outside it they're skipped.

Callbacks those calls set off again by themselves, such as timers and network
replies, are left out. A gap between calls becomes a `wait`.

Values likely to change between runs, such as IDs and session tokens, become
variables with the recorded value as the default. Read the file before you run
it, and add the expectations that make it a test.

## Prerequisites

- You're [signed in](/cli/login) (`driverforge login`)
- A development controller is [selected](/cli/device), or named with `--device`
- The driver is [deployed](/cli/deploy) to it, with an SDK that supports calls
- The [Anvil Agent](/get-started/anvil-agent) is installed and running on the controller
- Any [device mocks](/test/device-mocks) the scenarios use are running

## Options

### scenario run

| Option                  | Description                                                                                        |
| ----------------------- | -------------------------------------------------------------------------------------------------- |
| `--configuration`, `-c` | Build configuration the driver was deployed with, which names its file                             |
| `--driver`              | Installed driver filename, including `.c4z`. Default: the project's                                |
| `--driver-id`           | The driver's instance ID in the Control4 project. Default: the only one installed                  |
| `--mock`                | A device mock's control URL, as `name=url`. Repeatable; overrides `test.json`                      |
| `--var`                 | A scenario variable, as `name=value`. Repeatable; overrides the scenario's `vars`                  |
| `--version`             | Driver version to read telemetry for. Default: the version that handles the first call             |
| `--device`              | Controller to run on (name, hostname, or id); overrides the selected one                           |
| `--org`                 | Organization name, slug, or ID                                                                     |
| `--project`             | Project name, slug, or ID                                                                          |

### scenario record

| Option           | Description                                                              |
| ---------------- | ------------------------------------------------------------------------ |
| `--since`        | Start of the window: a duration ago (`10m`) or a time. Default: `15m`    |
| `--until`        | End of the window: a duration ago or a time. Default: now                |
| `--version`      | Driver version to record. Default: the newest in the window              |
| `--name`         | The scenario's name. Default: `Recorded session`                         |
| `--output`, `-o` | File to write. Default: stdout                                           |
| `--device`       | Controller the session ran on. Default: the selected one                 |
| `--org`          | Organization name, slug, or ID                                           |
| `--project`      | Project name, slug, or ID                                                |

## Output

`scenario run` reports each step as it finishes, and exits `1` when any
scenario fails.

<Tabs groupId="output">
<TabItem value="interactive" label="Interactive">

```text
Pause and resume  scenarios/pause-resume.yaml
✓ 1. Reset the mock service  0.1s
✗ 2. Play an episode  30.4s
    mock.received[0]: no request matched
    driverforge get 4f2a9c1b0d3e4f5a6b7c8d9e0f1a2b3c
– 3. wait 90s (skipped)

✗ 0 of 1 scenarios passed
```

</TabItem>
<TabItem value="structured" label="Structured">

```json
{
  "passed": false,
  "scenarios": [
    {
      "file": "scenarios/pause-resume.yaml",
      "name": "Pause and resume",
      "passed": false,
      "elapsed_ms": 98412,
      "target": {
        "device": "Test Rack",
        "controller": "000FFF000001",
        "driver": "example-media.c4z",
        "driver_id": 412,
        "driver_version": "17"
      },
      "steps": [
        {
          "index": 2,
          "name": "Play an episode",
          "action": "call",
          "status": "failed",
          "elapsed_ms": 30410,
          "trace_id": "4f2a9c1b0d3e4f5a6b7c8d9e0f1a2b3c",
          "checks": [
            { "check": "status", "passed": true },
            {
              "check": "mock.received[0]",
              "passed": false,
              "message": "no request matched",
              "expected": { "method": "GET", "path": "/v1/episodes/e-1042/stream" },
              "actual": [{ "method": "GET", "path": "/v1/episodes/e-1042" }]
            }
          ]
        }
      ]
    }
  ]
}
```

</TabItem>
</Tabs>

[Results](/test/scenarios#results) explains each field.

`scenario record` writes the scenario to the file named by `-o`, or to stdout:

```text
✓ Recorded 6 calls from version 2026110502 into scenarios/browse.yaml
```

## Examples

Run every scenario in `scenarios/`:

```bash
driverforge scenario run
```

Run one, setting a variable:

```bash
driverforge scenario run scenarios/browse.yaml --var station=s-12
```

Run against a driver deployed with the `mock` configuration:

```bash
driverforge scenario run -c mock
```

Record the last ten minutes:

```bash
driverforge scenario record --since 10m --name "Browse and play" -o scenarios/browse.yaml
```

## Troubleshooting

- **`input_required`**: more than one instance of the driver is installed.
  Pass `--driver-id` with one of `details.driver_ids`, or set `driverId` in
  `.driverforge/test.json`.
- **`not_installed`**: the project's driver isn't on the controller. Deploy
  it, or pass `--driver`, and `-c` if you deployed with a configuration.
- **`scenario_failed`**: a scenario ran and an expectation didn't hold. The
  failing checks are in the output.
- **`scenario_invalid`**: a file can't be read or doesn't validate, such as an
  unknown key or a variable with no value.
- **`invalid_config`**: `.driverforge/test.json` can't be read.
- **`entry_not_found`** from `record`: none of the calls in the window can be
  sent again. Only callbacks the driver implements, from a known instance,
  are recorded.

## Global flags

Every `driverforge` command also accepts these global flags: `--verbose`/`-v`, `--project-dir`, `--no-tui`, `--no-update-check`, and `--help`/`-h`. See the [overview](/cli/overview#global-flags) for details.
