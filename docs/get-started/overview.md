---
sidebar_position: 1
slug: /
description: "Driverforge builds, tests and deploys Control4 drivers, and shows you what they do on a real controller: the pieces, the words you'll meet, and where to start."
---

import Screenshot from '@site/src/components/Screenshot';

# Overview

Driverforge is a set of tools for building Control4 drivers. The `driverforge`
CLI creates, builds, tests and deploys a driver from your terminal, and
[Anvil](https://dev.driverforge.com) shows you what the driver does once it's
running on a controller: every call Control4 makes into it, everything it
logs, and every error it throws.

Coding agents such as Claude Code use both, the way you do. Give one the
device's documentation and it can
[build the whole driver](/get-started/build-with-an-agent): it tests the
driver against a mock of the device and on your controller, and hands it to
you as a pull request with its tests passing.

<Screenshot name="dashboard" alt="Anvil project dashboard" />

## Why Driverforge

Developing Control4 drivers can feel like working in the dark:

- **Getting a change onto a controller is slow.** Package the driver, open
  Composer, update it, wait for it to reload, then work out whether the change
  did anything.
- **Events are opaque.** Proxies call your driver's code, but it can be hard to
  know which commands arrive, what data comes with them, and which ones your
  driver needs to handle.
- **Errors vanish.** An uncaught error is a line in the Lua output that's easy
  to miss and gone after the next driver reload.
- **Testing means a controller.** Without one there's nowhere to run the
  driver, so most code is only ever tried by hand.

Driverforge deploys a change in seconds from the terminal, records what the
driver did so you can read it back, and tests a driver on your own machine
before it reaches a controller. A coding agent can do all of that by itself,
so it can check its own work against what the driver actually did.

## The pieces

![Anvil architecture: Your driver → Anvil Agent → Anvil](/img/anvil-architecture.svg)

- **The `driverforge` CLI** runs on your machine. It creates driver projects,
  builds and packages them, tests them, deploys them to your controller, and
  reads back what they reported.
- **The [Anvil agent](/get-started/anvil-agent)** is a driver you install once
  on your development controller. It receives the drivers you deploy, and
  sends their telemetry to Anvil.
- **The [Driverforge SDK](/get-started/sdk)** is a small Lua library inside your
  driver. It records the driver's events, logs and errors and hands them to
  the agent.
- **[Anvil](https://dev.driverforge.com)** is the web app where the telemetry
  lands, and where you manage your organization, projects and controllers.

## Words you'll meet

| Word                                         | What it means                                                                                                                                 |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| **Driver**                                   | A Control4 driver: Lua code and a `driver.xml`, packaged as a `.c4z` file.                                                                    |
| **Controller**, or **device**                | A Control4 controller. Once the Anvil agent is installed on it, it's registered to your organization as a [device](/platform/devices).       |
| **[Organization](/platform/organizations)**  | Your workspace in Driverforge. It holds your projects, members, devices and plan.                                                            |
| **[Project](/platform/projects)**            | Where one driver's telemetry lives, usually one per driver. A driver names its project with a [project token](/platform/project-tokens).    |
| **Telemetry**                                | What a driver reports: [events](/debug/events), [logs](/debug/logs) and [errors](/debug/errors).                                             |
| **Event**                                    | One call Control4 made into your driver, such as `ExecuteCommand` or `ReceivedFromProxy`, with its arguments, duration and result.          |
| **[Template](/develop/templates)**           | A starting point for a new driver project.                                                                                                    |
| **[Build configuration](/develop/build-configuration)** | A named set of settings chosen when you build, such as staging or production API endpoints.                                                          |
| **[Harness](/cli/harness)**                  | The test engine that runs a driver on your own machine, answering its Control4 calls with mocked replies.                                    |

## Where to start

- **Want a coding agent to build the driver?**
  [Build a driver with a coding agent](/get-started/build-with-an-agent).
- **Starting a new driver yourself?** [Start a driver from a template](/get-started/start-from-a-template).
- **Adding Driverforge to a driver you already have?** Follow the
  [Quick start](/get-started/quick-start), or ask your agent to "set up
  Driverforge in this driver".

Then, as you need them:

- **[Develop](/develop/overview):** build a driver and get it onto a
  controller.
- **[Test](/test/overview):** catch problems on your own machine, before a
  controller sees them.
- **[Debug](/debug/overview):** read what a driver did, and find out why.
- **[Ship](/ship/overview):** build releases in CI and keep your tools current.
- **[Coding agents](/coding-agents/overview):** Driverforge's agent skills
  teach an agent to do all of the above, with you or by itself.
- **[Platform](/platform/overview):** Anvil, and your organization, projects
  and plan.
- **[Reference](/cli/overview):** every CLI command, the SDK API and the agent's
  settings.

## Requirements

Driverforge needs **Control4 OS 3.3.1 or newer** on the controller running
your driver.

On older controllers the SDK disables itself at load, so a driver that ships
with it is safe to install anywhere; it simply produces no telemetry where it
cannot be delivered. See
[SDK installation](/get-started/add-the-sdk#control4-os-331-or-newer).
