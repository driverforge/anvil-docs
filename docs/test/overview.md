---
sidebar_position: 3
description: 'How Driverforge tests a Control4 driver: the checks every build runs, your own unit tests, fuzzing, and the controller, and what each one catches.'
---

# How Driverforge tests a driver

Most Control4 drivers are only ever tested by hand: deploy to a controller,
press a button, read the Lua output, repeat. That's slow, it only covers what
you think to try, and the failures that matter most are the hardest to cause
on purpose: a device that stops answering, a network that drops mid-request,
a timer that fires at the wrong moment. Nothing runs in CI, because CI has no
controller.

Driverforge moves as much of that testing as it can onto your own machine,
where it's fast, repeatable and automatic, and keeps the controller for what
only a controller can tell you.

## Harness

What makes that possible is Harness
([`driverforge/control4-harness`](https://github.com/driverforge/control4-harness)),
the Driverforge test engine for Control4 drivers. It runs your driver's Lua on your machine and stands in for the controller around it:
it answers the Control4 calls your driver makes with mocked replies, and lets
a test play everything your driver talks to: the proxy, the clock and timers,
web services, network connections and other devices. Your driver doesn't know
the difference, so a test runs in milliseconds, needs no controller, and runs
the same in CI. [Harness](/test/harness) covers installing it and what it
stands in for.

## Four layers

A driver fails in four kinds of way, and each needs a different test to catch
it. Driverforge gives you one for each, from the fastest to the closest to
real:

| Layer                                    | Catches                                                                                                                     | Runs                                                   | Needs                                  |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | -------------------------------------- |
| [Driver checks](/test/checks)            | Code that can't work: a typo'd name, malformed `driver.xml`, a call your minimum OS lacks, a proxy command you don't handle | every `build`, in under a second, reading your source  | nothing                                |
| [Unit tests](/test/unit-tests)           | Code that does the wrong thing in the scenarios you thought of                                                              | `busted`, with Harness for the driver, on your machine | Lua 5.1 and busted; tests you write    |
| [Fuzzing](/test/fuzzing)                 | Code that breaks in the scenarios you didn't think of: errors, leaks, commands that go quiet                                | `driverforge fuzz`, under Harness, on your machine     | Lua 5.1 and Harness; no tests to write |
| [On a controller](/test/on-a-controller) | What only real devices, real networks and the real Director do                                                              | `deploy`; `call`, `set` or `scenario run`; then [telemetry](/cli/logs) | a controller with the Anvil Agent      |

## Driver checks: does the code make sense?

The [checks](/test/checks) read your Lua and `driver.xml` without running
anything. They know what Control4 knows: which calls exist on which OS, which
commands your capabilities commit you to and which parameters a notification
needs, what `driver.xml` may declare. So they catch a mistake the moment you build, before it costs a
deploy. They can't tell you what the code does when it runs.

## Unit tests: does it do what I meant?

[Unit tests](/test/unit-tests) are busted tests, with Harness to test the
driver itself. You write the cases, and the tests check the driver does
the _right_ thing in each.

## Fuzzing: what about everything else?

[Fuzzing](/test/fuzzing) runs the same driver under the same Harness, but makes
the cases up, and checks for what's always wrong: an error escaping a callback,
timers piling up, a command that gets no answer. Every finding replays from a
seed, so it becomes a unit test.

## On a controller: does it work for real?

Nothing on your machine has the real device or the customer's network.
[Deploy to your controller](/test/on-a-controller) and read what the driver
did, and when the controller shows something your tests didn't expect, put it
into a test.

## A routine that uses all four

- Build as you go: the checks run every time.
- Write a unit test for each behaviour you add or bug you fix.
- Fuzz before a release, and after changing reconnects, retries, state
  handling or `driver.xml`.
- In CI, run `build --dry-run`, your tests and `fuzz`: see
  [Building in CI](/ship/building-in-ci).
- Deploy to a dev controller and read the telemetry before shipping.

A coding agent with the Driverforge [skills](/coding-agents/skills/overview)
follows the same routine.
