---
sidebar_position: 5
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# deploy

**Requires:** CLI v0.6.0 or later · **Plans:** [All plans](/platform/plans)

Build and deploy your driver to a controller without leaving the terminal or
switching contexts.

## Usage

```bash
driverforge deploy [options]
```

`deploy` builds your driver (respecting `-c/--configuration`, including the
configuration's [defaults](/develop/build-configuration#per-configuration-defaults)
from the project config), then sends the
`.c4z` to the [Anvil Agent](/get-started/anvil-agent) on the controller over a secure
connection. The agent installs it and reloads the running driver for you. What
you deploy is always your current source: there is no stale artifact to forget
about.

Every deploy **bumps the driver's version** per the project's
[versioning scheme](/develop/versioning), so each deploy has a version of its
own. The bump is persisted back to your `driver.xml` after the build succeeds.

The command prints the version it deployed. Pass it to
[`driverforge logs --version`](/cli/logs#versions) (and `errors` and `events`)
to read back exactly what that deploy reported.

Navigators cache each driver's UI schema. After a first deploy or a structural
change to `driver.xml` (such as screens, tabs, properties, or actions), deploy
automatically refreshes them so they load the new UI. Use
`--refresh-navigators` to force the refresh when `driver.xml` is unchanged.

## Prerequisites

- The project is [initialised](/cli/init) (`driverforge init`)
- You're [signed in](/cli/login) (`driverforge login`)
- A target controller is [selected](/cli/device) (`driverforge device select`)
- The [Anvil Agent](/get-started/anvil-agent) is installed and running on the controller

## Options

| Option                  | Description                                                                  |
| ----------------------- | ---------------------------------------------------------------------------- |
| `--device`              | Controller to deploy to (name, hostname, or id); overrides the selected one |
| `--select`              | Re-select the target controller before deploying                             |
| `--configuration`, `-c` | Build configuration to build and deploy                                      |
| `--refresh-navigators`  | Refresh navigators even when `driver.xml` is unchanged                       |
| `--force`               | Deploy even when the controller doesn't meet the driver's minimum OS         |
| `--location`            | On a first deploy, the room to add the driver to (its name, path or id)      |
| `--name`                | On a first deploy, the installed driver's name. Default: `driver.xml`'s name |
| `--properties`          | On a first deploy, the properties to set, as a JSON object                   |
| `--no-checks`           | Skip the [driver checks](/cli/build#driver-checks) the build runs             |

## Output

In a terminal the output is for reading. Under a [coding agent](/coding-agents/agent-mode), or with `DRIVERFORGE_OUTPUT=json`, the result is one JSON document on stdout and progress is one JSON object per line on stderr.

<Tabs groupId="output">
<TabItem value="interactive" label="Interactive">

```text
┃ ✓ Deployed version 20261105.2
┃
┃ driver     poolpump
┃ version    20261105.2
┃ artifact   dist/poolpump.c4z
┃ controller Living Room
```

</TabItem>
<TabItem value="structured" label="Structured">

Progress is abbreviated: the build's own steps come first. `state` is `confirmed` once the driver restarts; `confirmed_with_errors` when its init handler threw (`report_url` links to the error); `unconfirmed` when the controller didn't report back in time. `instances` lists the device IDs of the driver's instances in the project: pass one as `--driver-id` to [`call`](/cli/call), [`set`](/cli/set) or [`state`](/cli/state).

stdout:

```json
{
  "build": {
    "driver": "poolpump",
    "configuration": "default",
    "version": "20261105.2",
    "artifact": "dist/poolpump.c4z",
    "dry_run": false,
    "encrypted": false,
    "unpacked": null,
    "sourcemap": null,
    "warnings": []
  },
  "device": {
    "id": "9e8d7c6b-5a4f-4e3d-a2c1-b0a9f8e7d6c5",
    "name": "Living Room"
  },
  "state": "confirmed",
  "version": "20261105.2",
  "instances": [42],
  "report_url": null,
  "warnings": []
}
```

stderr:

```json
{"progress": {"status": "running", "message": "Deploying to Living Room"}}
{"progress": {"status": "ok", "message": "Build complete"}}
{"progress": {"status": "running", "message": "Connecting to Living Room"}}
{"progress": {"status": "ok", "message": "Connected to Living Room (Anvil Agent 1.0.0)"}}
{"progress": {"status": "running", "message": "Uploading the driver"}}
{"progress": {"status": "running", "message": "Waiting for Director"}}
{"progress": {"status": "running", "message": "Restarting the driver"}}
{"progress": {"status": "ok", "message": "Deployed version 20261105.2"}}
```

</TabItem>
</Tabs>


## Examples

Build and deploy to the selected controller:

```bash
driverforge deploy
```

Build and deploy the `release` configuration to a specific controller:

```bash
driverforge deploy --configuration release --device "Plant Room"
```

Force a navigator refresh without changing the driver's structure:

```bash
driverforge deploy --refresh-navigators
```

## First deploy

The first time you deploy a new driver, it doesn't exist in the controller's
project yet, so the CLI adds it. In a terminal it walks you through choosing
where in the project to create the device, naming it, and setting any property
values the driver needs, then finishes the deploy. Every deploy after that
updates the driver in place automatically.

Pass `--location` and the first deploy needs no prompts. `--name` and
`--properties` are optional:

```bash
driverforge deploy --location "Plant Room" --name "Pool Pump" \
  --properties '{"Poll Interval": 30, "Volume Limit": "80", "Enabled": true}'
```

`--properties` takes a JSON object of property names to values. A value can be
a string, a number or a boolean, and each is checked against `driver.xml`: its
type, its list of values, and its range.

Under a [coding agent](/coding-agents/agent-mode), or with
`DRIVERFORGE_OUTPUT=json`, there are no prompts: a first deploy without
`--location` fails with `input_required` and lists the project's rooms in
`details.locations`, so the agent can choose one and deploy again.

Prefer to set it up by hand? Add the driver to a room once in Composer Pro and
run `driverforge deploy` again; the CLI picks up from there.

Once it's deployed, read what the driver reports, using the version it printed:

```bash
driverforge logs --version 2026110502
```

## Troubleshooting

- **Agent unreachable**: the Anvil Agent isn't installed, isn't running, or
  can't be reached at the controller's address. See the
  [agent docs](/get-started/anvil-agent).
- **Agent out of date**: the agent on the controller is too old to accept a
  deploy. Update it with the [`driverforge upgrade`](/cli/upgrade) picker.
- **`input_required` on a first deploy**: pass `--location` with one of the
  rooms in `details.locations`.
- **`usage_error` from `--properties`**: the value isn't a JSON object, a
  property doesn't exist or can't be set, or a value isn't allowed by
  `driver.xml`. The error lists the settable properties.
- **Deploy failed**: the controller rejected the driver or it errored on init.
  When the agent captures an Anvil error report, the CLI prints a link to it.

## Global flags

Every `driverforge` command also accepts these global flags: `--verbose`/`-v`, `--project-dir`, `--no-tui`, `--no-update-check`, and `--help`/`-h`. See the [overview](/cli/overview#global-flags) for details.
