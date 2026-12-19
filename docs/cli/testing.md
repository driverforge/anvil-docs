---
sidebar_position: 3
description: 'How Driverforge tests a Control4 driver: the checks every build runs, your own unit tests under Harness, fuzzing, and the controller, and what each one catches.'
---

# How Driverforge tests a driver

A Control4 driver fails in four kinds of way, and each needs a different test
to catch it. Driverforge gives you one for each, from the fastest to the
closest to real:

| Layer                         | Catches                                                                                                                     | Runs                                                  | Needs                                  |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------- |
| [Driver checks](/cli/checks)  | Code that can't work: a typo'd name, malformed `driver.xml`, a call your minimum OS lacks, a proxy command you don't handle | every `build`, in under a second, reading your source | nothing; sign-in for the proxy check   |
| Unit tests                    | Code that does the wrong thing in the scenarios you thought of                                                              | `busted`, under Harness, on your machine              | Lua 5.1 and Harness; tests you write   |
| [Fuzzing](/cli/fuzz)          | Code that breaks in the scenarios you didn't think of: errors, leaks, commands that go quiet                                | `driverforge fuzz`, under Harness, on your machine    | Lua 5.1 and Harness; no tests to write |
| [The controller](/cli/deploy) | What only real devices, real networks and the real Director do                                                              | `deploy` or `sync`, then [telemetry](/cli/logs)       | a controller with the Anvil Agent      |

## Driver checks: does the code make sense?

The [checks](/cli/checks) read your Lua and `driver.xml` without running
anything. They know what Control4 knows: which calls exist on which OS, what
each proxy's spec says the driver must handle and send, what `driver.xml` may
declare. That includes your proxy's contract: the commands its guide says the
driver must handle and the notifications it must send. So they catch a
mistake the moment you build, before it costs a deploy. They can't tell you
what the code does when it runs.

## Unit tests: does it do what I meant?

Harness is the Driverforge test engine for Control4 drivers: it runs your
driver on your machine and lets your tests control the C4 calls it makes, the
clock, timers, web requests, network connections and other devices. You write [busted](https://lunarmodules.github.io/busted/)
tests that drive it — send a proxy command, answer the device's HTTP request,
move the clock — and check what your driver did. They check that the driver
does the _right_ thing, in the cases you wrote down.

## Fuzzing: what about everything else?

[Fuzzing](/cli/fuzz) runs the same driver under the same Harness, but makes the
cases up: random proxy commands from your proxy's spec, random use of your
`driver.xml` programming, the clock jumping, web requests failing or answered
with garbage, connections dropping. It doesn't know what the right answer is,
so it checks what's always wrong: an error escaping a callback, timers piling
up, a command that gets no answer. You don't need any tests to start, and
every finding comes with a seed that replays it, so it becomes a unit test.

## The controller: does it work for real?

Nothing on your machine has the real device, the customer's network or every
detail of Director. [Deploy](/cli/deploy) or [sync](/cli/sync) to a controller
and read what the driver did with [`logs`](/cli/logs), [`errors`](/cli/errors)
and [`events`](/cli/events). When the controller shows something Harness got
wrong, mock it in
[`spec/harness_ext.lua`](/cli/harness#mocking-a-call), and both your tests and fuzzing
follow.

## One bug, through the layers

A driver for a pool pump polls the pump's status every 30 seconds, and every
5 seconds after a failed poll until the pump answers:

```lua
local function startPolling(interval)
  pollTimer = C4:SetTimer(interval, function() poll() end, true)
end

poll = function()
  C4:urlGet("http://pump.local/status", {}, false, function(_, body, code, _, err)
    if err or code ~= 200 then
      startPolling(RETRY_MS)
      return
    end
    -- update the Pump property from the status
  end)
end
```

The checks pass: every name exists and every call is available on the
driver's minimum OS. A unit test for the retry passes too:

```lua
it("retries 5 seconds after a failed poll", function()
  harness:Http():Fail("http://pump.local/status", "connection reset")
  harness:AdvanceClock(30000) -- the first poll fails
  harness:AdvanceClock(5000)
  assert.equals(1, #harness:Http():pending())
end)
```

Fuzzing fails every run:

```
Run with seed 318280244 · replay it step by step: driverforge fuzz --seed 318280244
  ✗ step 25: 518 timers were pending by step 25 and still multiplying, so the run stopped there · also in 19 other runs
```

`startPolling` starts a new repeating timer without cancelling the one that
was running. While the pump is unreachable, each failed poll adds a timer, and
each timer polls and fails again, so the timers multiply. The unit test only
checked that a retry happens, not what was left running. On a controller, a
pump that drops off the network for a few minutes would leave the driver
polling hundreds of times a second.

Replaying the seed shows how it builds up: a poll left unanswered times out,
one is answered with an error, and then the clock moving is enough.

```
step 5: left GET http://pump.local/status unanswered
step 7: answered GET http://pump.local/status with HTTP 500
...
step 25: moved the clock 30 s
step 25: ✗ 518 timers were pending by step 25 and still multiplying, so the run stopped there
```

Write the regression test from those steps: polls that keep failing should
leave one timer running.

```lua
it("keeps one poll timer while the pump is unreachable", function()
  for _ = 1, 6 do
    harness:Http():Fail("http://pump.local/status", "connection reset")
    harness:AdvanceClock(30000)
  end
  assert.equals(1, #harness:Timers())
end)
```

It fails until `startPolling` cancels the timer it replaces:

```lua
local function startPolling(interval)
  if pollTimer then
    pollTimer:Cancel()
  end
  pollTimer = C4:SetTimer(interval, function() poll() end, true)
end
```

With the fix, both tests pass and fuzzing passes all 20 runs. The bug stays
fixed because the test now covers it, and fuzzing goes on looking for the next
one.

## Tests and fuzzing share Harness

Your tests and fuzzing load the driver the same way, under the same Harness,
with the same [`spec/harness_ext.lua`](/cli/harness#mocking-a-call). A mock you
write for a test is there when fuzzing runs. So when your driver needs
something Harness doesn't provide, such as a device it looks up at start-up or
a call Harness has no built-in mock for, mocking it once lets your tests run
and lets fuzzing get past the point where it stopped. Fuzzing reports
`fuzz_setup_incomplete` when the driver couldn't start for that reason, and
names what was missing.

## What fuzzing doesn't check

Fuzzing doesn't know what your device should be doing, so it can't tell
whether your driver is right about it. It won't notice that the driver shows
the pump running after the pump reported it had stopped, or that a command set
the wrong level. Those are the behaviours your unit tests are for. Fuzzing
checks what's wrong for any driver: errors escaping a callback, timers piling
up, a command that gets no answer, a notification missing a parameter its
proxy requires.

## A routine that uses all four

- Build as you go: the checks run every time.
- Write a unit test for each behaviour you add or bug you fix.
- Fuzz before a release, and after changing reconnects, retries, state
  handling or `driver.xml`.
- In CI, run `build --dry-run`, your tests and `fuzz`: see the
  [CI/CD guides](/cicd/overview).
- Deploy to a dev controller and read the telemetry before shipping.

A coding agent with the Driverforge [skills](/coding-agents/skills/overview)
follows the same routine.
