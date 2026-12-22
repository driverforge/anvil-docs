---
sidebar_position: 3
description: Choose the Control4 controller the driverforge CLI deploys to and reads telemetry from, and switch between controllers.
---

# Choosing a controller

When you deploy, the CLI needs to know which controller to send the driver to.
Every controller with the [Anvil agent](/get-started/anvil-agent) installed is
registered to your organization as a **device**, so you choose from those:

```bash
driverforge device list
```

```text
   NAME         HOST          STATUS
*  Living Room  192.168.1.40  ACTIVE
   Office       192.168.1.52  ACTIVE
```

Pick one, by name or from a picker if you leave the name off:

```bash
driverforge device select "Living Room"
```

```text
Using device: Living Room
```

The CLI remembers your choice. From then on [`deploy`](/cli/deploy),
[`sync`](/cli/sync) and [`upgrade`](/cli/upgrade) act on that controller, and
[`logs`](/cli/logs), [`errors`](/cli/errors) and [`events`](/cli/events) read
from it, until you choose another. Selecting a controller also pins its TLS
certificate, so later deploys check they're talking to the same controller.
You need to be [signed in](/get-started/sign-in).

## Deploying to a different controller

To deploy to another controller once, without changing your choice, name it:

```bash
driverforge deploy --device Office
```

To change your choice as part of a deploy, pass `--select` and pick again:

```bash
driverforge deploy --select
```

With no `--device` and nothing chosen yet, `deploy` shows the picker. It never
picks a controller for you: deploying to the wrong one is risky, so the choice
is always yours.

## Reading telemetry from a controller

[`logs`](/cli/logs), [`errors`](/cli/errors) and [`events`](/cli/events) read
from your chosen controller too, but never show a picker. To read from another
one, pass `--device` or set `DRIVERFORGE_DEVICE`:

```bash
driverforge logs --device Office --tail 50
```

With no controller chosen they use your organization's only controller, and
stop with a list to choose from when there are several.

## In your prompt

Using the [Spaceship prompt](/cli/spaceship)? A small zsh section shows the
chosen controller in your shell prompt, so you always know what a deploy will
target.
