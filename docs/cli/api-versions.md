---
sidebar_position: 23
description: Print the Control4 OS version each DriverWorks call was introduced in, as JSON.
---

# api-versions

**Requires:** CLI v2.0.0 or later · **Plans:** [All plans](/platform/plans)

Find out which Control4 OS a DriverWorks call first appeared in, before you
write code that depends on it. A call that's newer than the oldest controller
your driver supports works on yours and fails on a customer's, at the moment it
runs. `api-versions` prints the whole table as JSON: every documented `C4:`
call with the OS version that introduced it, not just the calls your driver
makes.

It's the same table the build's [OS compatibility check](/test/checks#os-compatibility)
reads, and that [Harness](/cli/harness) uses in your unit tests, so a script
or editor tool built on it agrees with the build. To check the calls your
driver already makes, you don't need it: every
[`driverforge build`](/cli/build) runs the OS check against the
`<minimum_os_version>` in `driver.xml`.

## Usage

```bash
driverforge api-versions
```

`api-versions` has no flags of its own.

## Where the table comes from

| Where you run it        | Table                                                                                                    |
| ----------------------- | -------------------------------------------------------------------------------------------------------- |
| Inside a driver project | The Control4 definitions version the project pins as `definitionsVersion` in `.driverforge/config.json` |
| Outside a project       | The latest Control4 definitions                                                                          |

Offline with no Control4 definitions cached, `api-versions` fails with the
error code `definitions_unavailable` and says why. Run it once online, or in a
project whose pinned definitions are cached, and it works offline from then on.

To move a project's pin to the latest definitions, run
[`driverforge upgrade`](/cli/upgrade).

## Output

The output is always JSON on stdout, in a terminal too. Shortened here:

```json
{
  "source": "https://github.com/snap-one/docs-driverworks-api",
  "revision": "f1c788c8b3d9a48ef2fd32324c35d26808a5d74a",
  "versions": {
    "C4:AddDevice": "3.2.0",
    "C4:AddTimer": "1.6.0",
    "C4:SendToProxy": "1.6.0"
  },
  "no_stated_version": ["C4:AllowExecute", "C4:CreateSSHClient"]
}
```

| Field               | Description                                                    |
| ------------------- | -------------------------------------------------------------- |
| `source`            | The DriverWorks documentation repository the table was built from |
| `revision`          | The commit of that repository                                  |
| `versions`          | Each call, such as `C4:SendToProxy`, mapped to the OS version it was introduced in |
| `no_stated_version` | Documented calls whose pages give no version                   |

The OS check doesn't check calls in `no_stated_version`, and reports them in
one `os_version_unknown` warning.

Without definitions, the build's OS check still reports the driver's minimum OS,
but doesn't check its DriverWorks calls against it. It warns
`api_versions_unavailable` with the reason.

## Examples

```bash
# The OS version a single call needs
driverforge api-versions | jq -r '.versions["C4:SendToProxy"]'

# Every call introduced after OS 3.3.0
driverforge api-versions | jq -r '.versions | to_entries[]
  | select(.value | split(".") | map(tonumber) > [3,3,0]) | .key'

# The table for a project in another directory
driverforge api-versions --project-dir ../pool-pump
```

## Global flags

Every `driverforge` command also accepts these global flags: `--verbose`/`-v`, `--project-dir`, `--no-tui`, `--no-update-check`, and `--help`/`-h`. See the [overview](/cli/overview#global-flags) for details.
