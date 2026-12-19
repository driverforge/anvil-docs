---
sidebar_position: 2
description: Build and ship Control4 drivers from a GitHub Actions workflow with the driverforge GitHub Action.
---

# GitHub Action

Run `driverforge` in a GitHub Actions workflow with **`driverforge/driverforge-github-action`**.

## Set up the environment

Reference the action with no `command` to install `driverforge` and leave it on
`PATH` for the rest of the job:

```yaml
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: driverforge/driverforge-github-action@v1
        with:
          version: '%%CLI_VERSION%%' # pinned, or 'latest'
      - run: driverforge build -c release
```

## Run a target directly

Pass a `command` and the action runs it for you in one step: a drop-in for a
dedicated packaging action:

```yaml
steps:
  - uses: actions/checkout@v4
  - uses: driverforge/driverforge-github-action@v1
    with:
      command: build
      project-dir: ./driver
      configuration: release
      increment: true
```

## Release builds

A release pipeline usually owns the exact version and ships the artifact under
the plain driver name. `driver-version` stamps the `<version>` your release
computed, `encrypt` turns script encryption on, and `no-suffix` drops the
`-<configuration>` artifact suffix and the `(configuration)` device-name
decoration:

```yaml
steps:
  - uses: actions/checkout@v4
  - uses: driverforge/driverforge-github-action@v1
    with:
      command: build
      project-dir: ./driver
      configuration: release
      driver-version: '2026071501'
      encrypt: true
      no-suffix: true
```

## Fail on warnings

`driverforge build` warns when a bundled file requires a local module the squishy
manifest doesn't declare; the packaged driver would load and then die on the
controller ([details](/cli/build#warnings)). In a pipeline, promote warnings to
failures with the `warnings-as-errors` input:

```yaml
steps:
  - uses: actions/checkout@v4
  - uses: driverforge/driverforge-github-action@v1
    with:
      command: build
      configuration: release
      warnings-as-errors: true
```

A warned build then fails before packaging, so it can't produce an artifact.

## Fuzz the driver {#fuzz}

[`driverforge fuzz`](/cli/fuzz) runs the driver dozens of times at random
with its traffic broken on purpose. It needs Lua 5.1 and Harness on the runner, so
give it its own job. A project created with [`driverforge new`](/cli/new)
already has one, with its unit tests, in `.github/workflows/driver.yml`
(unless you chose another CI system when it asked):

```yaml
jobs:
  fuzz:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: driverforge/driverforge-github-action@v1
        with:
          version: '%%CLI_VERSION%%'
      - name: Install Lua 5.1 and Harness
        run: |
          sudo apt-get update
          sudo apt-get install -y lua5.1 liblua5.1-0-dev luarocks libzip-dev libexpat1-dev libssl-dev
          driverforge harness install
      - name: Fuzz
        run: driverforge fuzz
```

Seeds are random on every run, as they are locally. A failure prints the seed
that reproduces it, so a red job is a bug to replay with
`driverforge fuzz --seed N`, not a flaky test. Proxy commands are sent only
when the CLI is signed in; on a runner without sign-in, fuzzing still runs your
`driver.xml` programming and breaks your driver's own traffic, and its output
says no proxy commands were sent.

## Inputs

| Input                | Description                                                                                                                                                                                                                |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `version`            | The `driverforge` release to install: a pinned version (e.g. `%%CLI_VERSION%%`) or `latest` (the default). Pin it for reproducible builds.                                                                                 |
| `command`            | The `driverforge` command to run (e.g. `build`). Omit to only install the CLI onto `PATH`.                                                                                                                                 |
| `project-dir`        | Driver project directory. Defaults to the workspace root; `driverforge` walks up to find `src/manifest.c4zproj`.                                                                                                           |
| `configuration`      | Build configuration to apply; swaps in `config.<name>.lua` (e.g. `release`, `debug`).                                                                                                                                      |
| `increment`          | Bump the driver version before building, per the project's [versioning scheme](/cli/versioning). Requires an initialised project.                                                                                          |
| `driver-version`     | Stamp an exact driver `<version>` for this build: the value your release pipeline owns. Works without init; mutually exclusive with `increment`.                                                                           |
| `encrypt`            | Encrypt the driver script for this build. Defaults to the configuration's entry in the [project config](/cli/build-configuration#per-configuration-defaults), then the driver's `driver.xml`; set `false` to force it off. |
| `no-suffix`          | Build a named configuration under the naked driver name: no `-<name>` artifact or `(name)` device-name suffix. Set `false` to force suffixing back on.                                                                     |
| `sourcemap`          | Emit a Lua source map alongside the `.c4z`.                                                                                                                                                                                |
| `unpack`             | Also leave an unpacked copy of the driver in `dist/`.                                                                                                                                                                      |
| `warnings-as-errors` | Fail the build before packaging if it emits any warning; see [Fail on warnings](#fail-on-warnings).                                                                                                                        |
| `args`               | Additional raw flags passed straight through to `driverforge`, for anything not covered above.                                                                                                                             |
| `github-token`       | Reserved for future use. Release binaries download from public storage, so no token is required today.                                                                                                                     |

To ship after building, set `command: deploy` or `command: sync` instead of
`build`: [`driverforge deploy`](/cli/deploy) and [`driverforge sync`](/cli/sync) are their
own commands that build first, so there is no `deploy`/`sync` input on a
`build`.

## Outputs

| Output             | Description                                            |
| ------------------ | ------------------------------------------------------ |
| `version`          | The resolved `driverforge` version that was installed. |
| `driverforge-path` | Absolute path to the installed `driverforge` binary.   |

## How it works

The action detects the runner's OS and architecture, downloads the pinned
`driverforge` release, verifies its checksum, and adds it to `PATH`. It caches the
binary in the runner's tool-cache directory (`driverforge/<version>/<arch>`), so
repeat runs on the same version don't re-download. If you set `command`, it
then runs `driverforge <command>` with the inputs above.

The built `.c4z` lands in your project's `dist/` directory; upload it with
`actions/upload-artifact` or attach it to a release as a later step.
