---
sidebar_position: 5
description: Run a Control4 driver dozens of times at random with its traffic broken on purpose, and find the bugs that only show up when things go wrong.
---

# fuzz

**Requires:** CLI v2.0.0 or later · **Plans:** [All plans](/platform/plans)

Run your driver dozens of times at random with its network broken on
purpose, and find the bugs that only show up when things go wrong: an error
in a response handler, a reconnect loop that leaks timers, a command the
driver silently ignores.

Your own tests check the scenarios you thought of. `fuzz` makes up the ones
you didn't, and checks that nothing breaks. It doesn't check that the driver
does the _right_ thing, only that it never crashes, leaks or goes quiet. Use
both. [How Driverforge tests a driver](/test/overview) compares the two.

## Usage

```bash
driverforge fuzz [options]
```

Run it from a driver project. Fuzzing runs the driver on your machine under
Harness, the Driverforge test engine for Control4 drivers, so it needs no
controller. It needs a
local Lua 5.1 or LuaJIT with Harness installed, once. The first time you run
it without them, it walks you through the setup steps for your machine, listing only what it
lacks and running each command once you say yes, then fuzzes. On a
Mac with nothing installed:

```bash
brew install luajit luarocks libzip expat openssl@3
driverforge harness install
```

On Linux the first line is the `apt` or `apk` equivalent.
[`driverforge harness install`](/cli/harness) installs Harness for the Lua
fuzz uses, and fuzz finds it without any change to your shell.

## What a run does

Each run loads the driver into a project with the system devices every
real Control4 project has (Digital Media, the Recently Played agent and a
room), then takes 50 random steps (`--steps`). Each step does one of these:

- **Sends a proxy command.** A command your proxy's published spec documents,
  with random parameter values, including edge cases like `0`, `-1` and
  `65535`.
- **Runs your driver's programming** the way a dealer or Composer does:
  presses an action, runs a command, changes a property or tests a
  conditional from your `driver.xml`. Values are mostly ones the UI offers
  (a list item, a number in range) and sometimes ones past its edges.
  Read-only and label properties are left alone.
- **Moves the clock** by up to two minutes, so timers and retries fire.
- **Breaks a web request your driver made:** drops it, fails it, answers with
  garbage, an error status or an empty body, or answers a minute late.
- **Breaks a connection your driver opened:** drops it, refuses it, or sends
  it garbage.

Then the run fails everything still outstanding, lets the timers run, and
checks what's left.

The proxy commands come from the [proxy rules](/test/checks#proxies) the build
checks against, so fuzzing sends them when the definitions have rules for your
proxy (see [Proxy rules](/test/proxy-rules)). Without them, runs still exercise your
`driver.xml` programming, move the clock and break the traffic your driver
starts itself, and the output says why no proxy command was sent.

## Reading the output

Fuzz shows its progress while it runs and clears it when it ends. Then
**What fuzzing covered** says what fuzzing actually exercised: the proxy
commands it sent and how many of the documented ones they reached, how often
your `driver.xml` programming ran, and how many web requests and connections
were broken. If fuzzing couldn't send anything, it says so, and why, rather
than passing quietly.

The findings come last, so they're on screen when fuzz ends (see
[Fixing a finding](#fixing-a-finding)). When nothing fails, the last line is
the verdict:

```
✓ Fuzz passed: 20 runs of 50 steps
```

Replaying a run with `--seed` adds **What happened**: every step of the run
as a sentence, with each failure at the step it happened:

```
step 15: failed GET https://api.example.com/state: connection reset
step 16: moved the clock 2 min
step 16: ✗ ReceivedAsync raised: src/driver.lua:13: attempt to perform arithmetic on local 'level' (a nil value)
```

## Findings

Errors, which fail fuzz:

| Code                    | Meaning                                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `fuzz_driver_error`     | An error escaped one of your driver's callbacks                                                                    |
| `fuzz_timers_piling`    | Timers keep accumulating after the run settles, or multiply until the run stops: something is leaking              |
| `fuzz_setup_incomplete` | The driver couldn't start, because Harness doesn't provide something it needs. Not a bug in your driver: see below |

Warnings, which don't:

| Code                              | Meaning                                                            |
| --------------------------------- | ------------------------------------------------------------------ |
| `fuzz_command_unanswered`         | A command got no notification and no logged failure: it went quiet |
| `fuzz_notification_param_missing` | A notification was sent without a parameter its spec requires      |
| `fuzz_condition_not_boolean`      | `TestCondition` returned something other than `true` or `false`    |

## Fixing a finding

Every run is seeded, so a failure replays exactly. **Fuzz results** says how
many runs found problems and lists the findings last. Each finding appears
once, under the first run that found it, with the command that replays that
run step by step and how many other runs found it too. Runs that found nothing
new are counted at the end, with their seeds.

1. Replay it to see every step: `driverforge fuzz --seed N`.
2. Turn the steps into a failing unit test. Your tests run under the same
   Harness, so the steps translate directly.
3. Fix the driver, then fuzz again without a seed.

Mocks and extensions you add for your tests in
[`spec/harness_ext.lua`](/test/harness#mocking-a-call) load
for fuzzing too, so they let it reach further into your driver. When fuzzing
reports `fuzz_setup_incomplete`, it names what Harness refused, such as a
device or variable your driver looks up at start-up: add it there.

## In CI {#ci}

Fuzz in CI with random seeds, as you would locally. A failure prints the seed
that reproduces it, so a red pipeline is a bug you can replay on your machine
with `--seed`, not a flaky test. See [Building in CI](/ship/building-in-ci) for
installing Lua and Harness on a runner.

## Options

| Option                 | Description                                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------- |
| `--runs`               | Runs to make (default 20)                                                                               |
| `--steps`              | Steps in each run (default 50)                                                                          |
| `--seed`               | Replay one run by its seed                                                                              |
| `--lua`                | Lua 5.1 interpreter with Harness installed (default: `DRIVERFORGE_LUA`, then `lua5.1`, `luajit`, `lua`) |
| `--warnings-as-errors` | Fail on warnings too, such as commands that got no answer                                               |
| `--c4zproj`            | Path to the driver manifest (found automatically when omitted)                                          |

## For coding agents

Under a coding agent, or with `DRIVERFORGE_OUTPUT=json`, fuzz writes one JSON
document shaped like a build's [`checks`](/test/checks#for-coding-agents),
with `fuzz` holding `runs`, `steps`, `failed_seeds`, the `trace` of a
replay's steps (with `--seed`), and `coverage`: `started`, `commands_sent`,
`commands_covered`, `commands_documented`, `programming_exercised`,
`programming_covered`, `http_faults`, `connection_faults` and `clock_moves`.
When no proxy command was sent, `coverage.no_commands` says why.
