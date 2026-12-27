---
sidebar_position: 0
---

# Overview

The Driverforge CLI (`driverforge`) is a single, dependency-free binary for Control4 driver
development. It builds and packages drivers locally, and, once you're signed in,
deploys them straight to a controller through the Anvil Agent, no manual
Composer import required.

## What it does

- **Build drivers**: Bundle Lua source with squish and produce a `.c4z`
  package, with optional script encryption and source maps
- **Deploy**: Build your driver and push it to a controller through the Anvil
  Agent, watching it reload, without switching to Composer
- **Manage context**: Sign in once, then choose the organization and the target
  controller the deploy commands act on
- **Read telemetry**: Read your driver's logs, errors and events for the
  version you just deployed, or wait for the next one to arrive
- **Upgrade the agent**: Update the Anvil Agent running on a controller to the
  latest release

## Quick Start

First, [install the CLI](/get-started/install-the-cli) if you haven't already.

Building is entirely local and needs no account. Deploying does: it acts on a
real controller, so you sign in and pick a target first.

```bash
# 1. Build a .c4z from the current project
driverforge build

# 2. Sign in (opens your browser) and choose an organization
driverforge login

# 3. Set up the project for Anvil (SDK, project link, versioning scheme)
driverforge init

# 4. Pick the controller to deploy to
driverforge device select

# 5. Build and deploy in one step
driverforge deploy
```

## Commands

**Set up**

- [`driverforge init`](/cli/init): Add Anvil to an existing driver project

**Build & package**

- [`driverforge build`](/cli/build): Bundle and package your driver
- [Source maps](/debug/source-maps): Generate source maps for readable stack traces (`driverforge build -s`)

**Test**

- [How Driverforge tests a driver](/test/overview): The checks, unit tests, fuzzing and the controller, and what each catches
- [Driver checks](/test/checks): What every build checks, and how to skip a finding
- [`driverforge fuzz`](/cli/fuzz): Run your driver dozens of times at random with its traffic broken on purpose
- [`driverforge harness install`](/cli/harness): Install Harness, which fuzzing and your unit tests run under
- [`driverforge api-versions`](/cli/api-versions): Print the DriverWorks API versions the OS check uses
- [`driverforge call`](/cli/call): Run a callback or function in the driver on your development controller
- [`driverforge set`](/cli/set): Change a property or a connection's address on the driver on your development controller
- [`driverforge state`](/cli/state): Read the driver's current properties and variables as JSON
- [`driverforge replay`](/cli/replay): Run a captured callback again on a development controller
- [`driverforge scenario`](/cli/scenario): Run and record multi-step scenarios against the driver on your development controller

**Deploy**

- [`driverforge deploy`](/cli/deploy): Build and deploy your driver to a controller (full reload)

**Account & context**

- [`driverforge login`](/cli/login): Sign in to Driverforge
- [`driverforge logout`](/cli/logout): Sign out and remove stored credentials
- [`driverforge whoami`](/cli/whoami): Show the signed-in user
- [`driverforge org`](/cli/org): Choose the active organization
- [`driverforge device`](/cli/device): Choose the target controller

**Read telemetry**

- [`driverforge logs`](/cli/logs): Read or stream your driver's logs, scoped to a controller and version
- [`driverforge errors`](/cli/errors): Read or stream your driver's error occurrences
- [`driverforge events`](/cli/events): Read or stream the events your driver handled
- [`driverforge get`](/cli/get): Fetch one log, error or event in full

**Maintenance**

- [`driverforge upgrade`](/cli/upgrade): Show and apply available upgrades (CLI, agent, SDK)
- [`driverforge version`](/cli/version): Print the CLI version (and the selected controller's versions)
- [`driverforge completion`](/cli/completion): Generate a shell autocompletion script

**Coming soon**

- [`driverforge run`](/cli/run): Run your driver locally against a real controller, with no build or deploy between changes, and an optional debugger

Run `driverforge <command> --help` (or `driverforge help <command>`) for the full flags and
usage of any command.

## Global Flags

These apply to every command:

| Flag                | Description                                                                                              |
| ------------------- | -------------------------------------------------------------------------------------------------------- |
| `--verbose`, `-v`   | Verbose output                                                                                           |
| `--project-dir`     | Driver project directory (default: current directory)                                                    |
| `--no-tui`          | Disable the interactive TUI and print plain output (also applied automatically when piped or under `CI`) |
| `--no-update-check` | Don't check for a newer `driverforge` release after the command runs                                     |
| `--help`, `-h`      | Show help for the command                                                                                |

Running under a coding agent? See [Coding agents](/coding-agents/agent-mode) for how the CLI
adapts its output.

`driverforge --version` (on the bare command) prints the CLI version and exits; see
[`driverforge version`](/cli/version) for the richer report that includes the
selected controller.
