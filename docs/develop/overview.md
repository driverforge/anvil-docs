---
description: "Developing a Control4 driver with Driverforge: the driver project, building it, and getting each change onto your controller in seconds."
---

# Overview

Developing a driver is a loop: change the code, build it, put it on a
controller, and see what it does. The `driverforge` CLI does each step from
your terminal, so a change reaches your development controller in seconds,
without opening Composer.

## The driver project

A driver project is a directory holding your driver's Lua and its
`driver.xml`. Driverforge works with the layout Control4's own packaging tools
use, so an existing driver builds as it is.

- **Starting a new driver?** [`driverforge new`](/cli/new) creates the project
  from a [template](/develop/templates), with the SDK already in place.
- **Already have one?** [`driverforge init`](/cli/init) sets it up: it adds the
  [Driverforge SDK](/get-started/sdk), links the driver to its Anvil
  [project](/platform/projects), and records your choices in `.driverforge/`.

## Building

[`driverforge build`](/cli/build) bundles your Lua, encrypts it, and packages
the driver as a `.c4z`, in one step on your own machine. It runs the
[driver checks](/test/checks) as it goes. Two things you can set up once:

- **[Versioning](/develop/versioning):** the CLI raises the driver's version
  for you on every deploy, and on a build when you ask, by date
  (`2026070501`) or as a plain counter.
- **[Build configurations](/develop/build-configuration):** settings chosen
  when you build. Your everyday builds can talk to the vendor's staging API,
  while `driverforge build -c release` swaps in the production endpoint.

## Getting it onto a controller

Your controllers are registered to your [organization](/platform/organizations)
as **devices** when the [Anvil agent](/get-started/anvil-agent) is installed on
them. Choose the one to deploy to once, and the CLI remembers it:
[Choosing a controller](/develop/choosing-a-controller) explains how.

Then:

- **[`deploy`](/cli/deploy)** builds the driver, sends it to the agent's
  [deploy server](/develop/deploy-server) over your local network, and loads
  it.
- **[`sync`](/cli/sync)** swaps new Lua into the driver that's already running,
  without a full reload, for the quickest edit-and-try loop.

Once it's running, [Debug](/debug/overview) covers reading what it did.
