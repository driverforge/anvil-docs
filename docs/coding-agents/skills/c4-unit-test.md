---
description: "The c4-unit-test agent skill: how a coding agent writes and runs fast unit tests for a Control4 driver under Harness."
---

# c4-unit-test

Fast unit tests for driver code, run with `busted` on your own machine.
[Harness](/cli/harness) answers the driver's C4 calls with mocked replies, so a
test runs in milliseconds with no controller.

- **Setting up.** Installs Harness with
  [`driverforge harness install`](/cli/harness), creates `spec/` with one test
  file per part of the driver, and runs the empty suite once to check the setup.
- **Writing tests.** Loads the driver into a fresh Harness for each test, drives
  it through the proxy and its connections, and checks what came back.
- **When to use it.** Adding or changing behaviour, and reproducing a bug before
  fixing it.

Harness isn't a controller and doesn't behave like one. Anything that depends
on how a controller really behaves is checked on one, with `c4-controller`. See
[How Driverforge tests a driver](/test/overview) for what each kind of test
catches.
