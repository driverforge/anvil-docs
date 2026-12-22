---
description: Test a Control4 driver on a real controller with driverforge deploy and its telemetry, and feed what the controller shows back into your unit tests.
---

# On a controller

Nothing on your machine has the real device, the customer's network or every
detail of Director. The last test is the driver running on your development
controller, with the real device on the other end.

Put the driver on the controller:

```bash
driverforge deploy
```

Make it do something, then read what it did:

```bash
driverforge events --version latest --follow
driverforge logs --version latest --since 5m
driverforge errors --version latest
```

`--version latest` reads the highest driver version the controller has
reported, which is the one you just deployed, since every build gets a
higher version.

[`sync`](/cli/sync) is quicker while you iterate: it swaps new Lua into the
running driver without a full reload. [Debug](/debug/overview) covers reading
events, logs and errors in depth, in Anvil or from the terminal.

## When the controller disagrees with Harness

When the controller shows something your unit tests didn't expect, such as a
reply shaped differently or a call that behaves another way, put what it
really did into a test:

- Copy the real payload from the event or log into the test, rather than the
  value you assumed. See [Use real values](/test/unit-tests#use-real-values).
- If Harness's mock of a call was wrong or missing, mock it the way the
  controller behaved, in
  [`spec/harness_ext.lua`](/test/harness#mocking-a-call). Your tests and
  fuzzing both pick it up.

The next time the same thing happens, a test catches it on your machine.
