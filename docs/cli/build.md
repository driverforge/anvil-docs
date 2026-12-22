---
sidebar_position: 4
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# build

Bundle your Lua source and produce a `.c4z` driver package. Building is entirely
local: no account or controller required.

:::tip[Fast by design]
`driverforge` is a self-contained native binary. It runs the whole build in one
process (bundling, encryption, and packaging) instead of orchestrating the
chain of separate scripts and tools typically needed to package Control4
drivers. Builds finish in a fraction of the time, and produce a standard `.c4z`
that Composer and your controllers install and run exactly like any other.
:::

## Usage

```bash
driverforge build [options]
```

Run it from a driver project: a directory with `src/manifest.c4zproj` (the CLI
walks up from the current directory to find it, or point `--c4zproj` at a
manifest elsewhere). The driver name comes from the manifest; `driver.xml` and
the `squishy` build file live alongside it in `src/`.

## What it does

1. Reads `src/manifest.c4zproj` to determine the driver name and contents
2. Bundles the Lua modules described by your `squishy` file into a single
   `driver.lua`
3. Stamps `driver.xml` (modified time, plus the version when you ask for a
   bump) and, when configured, encrypts the driver script
4. Packages everything into a `.c4z` in `dist/`
5. Optionally emits a source map and/or an unpacked copy

## Options

| Option                  | Description                                                                                                                                                                 |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--configuration`, `-c` | Build a named configuration: swaps `src/config.<name>.lua` in as `config.lua` for this build. Omit to build the default `config.lua` as-is                                  |
| `--increment`, `-i`     | Bump the version per the project's [versioning scheme](/develop/versioning) before building. Requires an [initialised](/cli/init) project                                       |
| `--version`             | Stamp an exact `<version>` for this build, persisted to `driver.xml` on success. Works without init; mutually exclusive with `--increment`                                  |
| `--c4zproj`             | Path to the `.c4zproj` manifest (default `src/manifest.c4zproj`)                                                                                                            |
| `--output-dir`, `-o`    | Directory for the built `.c4z` (default `dist/`)                                                                                                                            |
| `--sourcemap`, `-s`     | Also emit a Lua source map (`dist/<driver>.lua.map`)                                                                                                                        |
| `--unpack`, `-u`        | Also leave an unpacked copy of the package in `dist/`                                                                                                                       |
| `--encrypt`             | Force script encryption on for this build (`--encrypt=false` forces it off). Default follows the configuration's entry in the project config, then `driver.xml`             |
| `--no-suffix`           | Build a named configuration under the naked driver name: no `-<name>` artifact or `(name)` device-name suffix (`--no-suffix=false` forces suffixing back on)                |
| `--allow-execute`       | Development build: append `C4:AllowExecute(true)` to the built driver script, enabling Director's Lua command window. Applied to the artifact only, never written to source |
| `--dry-run`             | Run the checks and the whole build without keeping anything: no artifact, no version bump. See [Dry run](#dry-run)                                                          |
| `--no-checks`           | Skip the [driver checks](#driver-checks) the build runs                                                                                                                     |
| `--warnings-as-errors`  | Fail the build (before packaging) when any warning fires. Recommended for CI, where a warned build must not produce an artifact; see [Warnings](#warnings)                  |

Shipping is its own command now: [`driverforge sync`](/cli/sync) and [`driverforge deploy`](/cli/deploy) each build first, so there is no `build --sync` or `build --deploy`.

## Warnings

While bundling, the build checks every `require` in the files your squishy
manifest names (the `Main` file plus every `Module`). A require whose target
exists as a Lua file in your source tree but has no `Module` line in
`src/squishy` produces a warning naming the module and the require that needs
it:

```
⚠ driver.lua:12 requires "lib.actions", but squishy has no Module entry for it — the module will not be bundled
```

Without that entry the module is left out of the packaged `driver.lua`, so the
build succeeds and the driver dies at that require on the controller. The fix
is the missing line in `src/squishy`:

```
Module "lib.actions" "lib/actions.lua"
```

Only requires that resolve to a file under `src/` are checked: `<name>.lua`
(dots in the module name act as path separators) or `<name>/init.lua`. A
require with no matching local file, such as `require('openssl')`, is assumed
to come from the controller's runtime and never warns.

### Driver checks {#driver-checks}

Every build, including the one [`sync`](/cli/sync), [`deploy`](/cli/deploy) and
[`run`](/cli/run) start with, checks the driver: its
[proxies](/test/checks#proxies),
[OS compatibility](/test/checks#os-compatibility),
[driver.xml](/test/checks#driverxml) and [names](/test/checks#names).
They read the Lua without running it. The frame gets a `checks` row, and the
findings are listed after it.

An [error](/test/checks#severity) fails the build before packaging, so a driver
that would break on the controller never reaches it:

```
✗ src/driver.lua(54): error name_undefined: "dit" isn't defined here: no local in scope or global anywhere has that name, so it reads as nil
```

A warning doesn't: an action you've declared but not implemented yet, a
proxy command not handled yet, or a call newer than your minimum OS.

The proxy check uses rules Driverforge serves to signed-in accounts. Signed
out or offline with none cached, the build warns and goes ahead without it.
Fuzzing runs the driver and takes a while, so it is
[`driverforge fuzz`](/cli/fuzz)'s; run it before you ship.
[Exclusions and ignore comments](/test/checks#ignoring-findings) skip
findings, configured with `checks.exclude` in `.driverforge/config.json`.
`--no-checks` skips the checks. [How Driverforge tests a driver](/test/overview)
shows where the checks fit with unit tests and fuzzing.

Under a coding agent, or with `DRIVERFORGE_OUTPUT=json`, the findings are the
build result's `checks`, with `issues` and `warnings`. A build that fails on
them is a `validation_failed` error. See [Driver checks](/test/checks) for
every code.

### Dry run {#dry-run}

`driverforge build --dry-run` answers "would this build right now?". It runs
the checks and the whole build in a temporary directory, then throws the
result away: no `.c4z` in `dist/`, no version bump written to `driver.xml`
(`--increment` and `--version` show the version it would stamp), and no
postpackage commands. It fails wherever a real build would, including on what
the checks can't see, such as a file the manifest lists that doesn't exist.

Prepackage commands do run, because they can make files the build needs. Any
side effect they have happens on a dry run too.

Under a coding agent, a dry run's result has `"dry_run": true` and
`"artifact": null`.

### Failing on warnings

Warnings are advisory by default: the build completes and packages the
artifact. Pass `--warnings-as-errors` to fail the build before packaging when
any warning fires. Use it in CI, where a warned build must not produce an
artifact; the [GitHub Action](/ship/github-actions#fail-on-warnings),
[Buildkite plugin](/ship/buildkite#fail-on-warnings) and
[GitLab template](/ship/gitlab) recipes show it wired in.

## Output

A build writes to `dist/` (or the directory you pass with `-o/--output-dir`):

```
dist/
├── my-driver.c4z         # packaged driver
├── driver.lua.map        # source map (with --sourcemap, when the driver is squished)
└── my-driver/            # unpacked copy (with --unpack)
```

### Build configurations

`driverforge build` uses your committed `src/config.lua` as the driver's configuration.
Pass `--configuration <name>` (or `-c <name>`) to swap a committed
`src/config.<name>.lua` override in for the build instead, for example
`--configuration release`. It's an opt-in system; see
[Build configuration](/develop/build-configuration) for the full picture.

**Naming.** A plain build (the default configuration) keeps the driver's naked
name (`my-driver.c4z`). A named configuration is suffixed so builds coexist:
`driverforge build --configuration release` produces `my-driver-release.c4z` and adds a
`(release)` suffix to the device name in Composer. A release configuration can
opt out of the suffixes (`--no-suffix`, or `"suffix": false` in the project
config) to ship under the naked name; see
[Per-configuration defaults](/develop/build-configuration#per-configuration-defaults).

**Per-configuration defaults.** An [initialised](/cli/init) project can set
encryption and naming defaults per configuration in `.driverforge/config.json`,
so `driverforge build -c release` alone produces the final release artifact. Flags
always override the config. See
[Per-configuration defaults](/develop/build-configuration#per-configuration-defaults).

### Versioning

A plain build never touches the driver's `<version>`: what's authored is what
ships. Pass `--increment` to bump it per the project's versioning scheme, or
`--version` to stamp an exact value. See [Versioning](/develop/versioning) for the
schemes and the full picture of when versions change.

### What it prints

<Tabs groupId="output">
<TabItem value="interactive" label="Interactive">

```text
┃ ✓ Build complete
┃
┃ driver   poolpump
┃ version  20261105.2
┃ artifact dist/poolpump.c4z
```

</TabItem>
<TabItem value="structured" label="Structured">

Progress is abbreviated here: each build step reports `running`, then `ok` or `skipped`. A build warning is reported as a `warning` progress line and listed again in the result's `warnings`.

stdout:

```json
{
  "driver": "poolpump",
  "configuration": "default",
  "version": "20261105.2",
  "artifact": "dist/poolpump.c4z",
  "encrypted": false,
  "unpacked": null,
  "sourcemap": null,
  "warnings": []
}
```

stderr:

```json
{"progress": {"status": "running", "message": "Building (default)"}}
{"progress": {"status": "running", "message": "Resolve project"}}
{"progress": {"status": "ok", "message": "Resolve project (4ms)"}}
{"progress": {"status": "running", "message": "Squish Lua"}}
{"progress": {"status": "ok", "message": "Squish Lua (38ms)"}}
{"progress": {"status": "running", "message": "Package .c4z"}}
{"progress": {"status": "ok", "message": "Package .c4z (12ms)"}}
{"progress": {"status": "ok", "message": "Build complete"}}
```

</TabItem>
</Tabs>

## Examples

Basic build:

```bash
driverforge build
```

Check the driver would build, without writing anything:

```bash
driverforge build --dry-run
```

Release build (swaps in `config.release.lua`) with a version bump and a source map:

```bash
driverforge build --configuration release -i -s
```

Full release artifact (encrypted, naked name) with no config file, using
flags alone (or set these once per configuration in the
[project config](/develop/build-configuration#per-configuration-defaults) and drop
the flags):

```bash
driverforge build -c release --encrypt --no-suffix
```

Build with the manifest and output directory somewhere non-standard:

```bash
driverforge build --c4zproj packaging/manifest.c4zproj -o build/out
```

## Source maps

Build with `--sourcemap` to emit a `.map` alongside the package so Anvil can map
error stack traces back to your original source files instead of the bundled
output. See [`driverforge sourcemap`](/debug/source-maps) for the details.

```bash
driverforge build --sourcemap
```

## Global flags

Every `driverforge` command also accepts these global flags: `--verbose`/`-v`, `--project-dir`, `--no-tui`, `--no-update-check`, and `--help`/`-h`. See the [overview](/cli/overview#global-flags) for details.
