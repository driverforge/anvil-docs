---
description: Fuzz a Control4 driver with driverforge fuzz to find the bugs nobody thought to test for, and turn each finding into a unit test.
---

# Fuzzing

Fuzzing finds the bugs nobody thought to write a test for. It runs your driver
under the same Harness as your [unit tests](/test/unit-tests), but makes the
cases up: random proxy commands from your proxy's spec, random use of your
`driver.xml` programming, the clock jumping, web requests failing or answered
with garbage, connections dropping.

```bash
driverforge fuzz
```

It doesn't know what the right answer is, so it checks what's always wrong: an
error escaping a callback, timers piling up, a command that gets no answer. You
don't need any tests to start, and every finding comes with a seed that
replays it. [`driverforge fuzz`](/cli/fuzz) covers what each run does, the
output and the options.

## From a finding to a fixed bug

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

## When fuzzing can't start the driver

Fuzzing loads the driver the way your tests do, with the same
`spec/harness_ext.lua`. When it reports `fuzz_setup_incomplete`, the driver
needed something Harness doesn't provide, such as a device it looks up at
start-up or a call with no built-in mock, and the report names it. Mock it
once and both your tests and fuzzing get past it: see
[One setup for tests and fuzzing](/test/harness#one-setup-for-tests-and-fuzzing).

## What fuzzing doesn't check

Fuzzing doesn't know what your device should be doing, so it can't tell
whether your driver is right about it. It won't notice that the driver shows
the pump running after the pump reported it had stopped, or that a command set
the wrong level. Those are the behaviours your unit tests are for. Fuzzing
checks what's wrong for any driver: errors escaping a callback, timers piling
up, a command that gets no answer, a notification missing a parameter its
proxy requires.
