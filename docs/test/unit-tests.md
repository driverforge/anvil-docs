---
description: Write fast unit tests for a Control4 driver with busted, and use Harness to test the driver itself, with the controller, devices and clock under the test's control.
---

# Unit tests

Unit tests check that your driver does the right thing in the cases you write
down, in milliseconds, on your own machine. They're ordinary
[busted](https://lunarmodules.github.io/busted/) tests: busted is all you need
to run them.

Tests live in `spec/`, one `<area>_spec.lua` per part of the driver, and run
with `busted`. A driver created with [`driverforge new`](/cli/new) has `spec/`
already.

## Installing busted

busted runs on Lua 5.1, the Lua a Control4 controller runs. Install Lua 5.1
and LuaRocks, the Lua package manager, then busted with it:

```bash title="macOS"
brew install luajit luarocks
luarocks --local --lua-version 5.1 --lua-dir "$(brew --prefix luajit)" install busted
```

```bash title="Debian and Ubuntu"
sudo apt-get install -y lua5.1 luarocks
luarocks --local --lua-version 5.1 install busted
```

Homebrew has no Lua 5.1, so on macOS busted runs under LuaJIT, which runs the
same code. On Windows, use [WSL](https://learn.microsoft.com/windows/wsl/install).
busted lands in `~/.luarocks/bin`: add that to your `PATH`. A driver created
with `driverforge new` already installs and runs busted in its CI pipelines.

## Testing code that calls DriverWorks APIs

Most of a driver's code calls `C4:` to set timers, make web
requests, send to its proxy and read properties, and it only runs when the
controller calls into it. On your machine there is no `C4`, so the moment a
test loads `driver.lua` it fails:

```
src/driver.lua:12: attempt to index global 'C4' (a nil value)
```

Without Harness, every test has to build that world by hand: a fake `C4`
table, a fake for each call the code makes, a way to hold the timers and fire
them, and the replies a device would send:

```lua
_G.C4 = {
  SetTimer = function(_, delay, callback, repeating)
    table.insert(timers, { delay = delay, callback = callback })
    return { Cancel = function() end }
  end,
  urlGet = function(_, url, headers, async, callback)
    table.insert(requests, { url = url, callback = callback })
  end,
  GetDeviceID = function() return 1001 end,
  -- ...and every other call the driver makes
}
_G.Properties = { ["Poll Interval"] = "30" }
dofile("src/driver.lua")
OnDriverInit()
OnDriverLateInit()
```

Each fake has to return what a real controller would, which means looking up
every call's behaviour in the DriverWorks reference, and keeping that right as
the driver grows. busted's own spies and stubs don't help much: Lua has
nothing like the mocking ecosystem of Jest or Jasmine, so most of the time
goes into the fakes rather than the tests, and a fake that's subtly wrong
passes a test the controller would fail.

## Testing the driver with Harness

[Harness](/test/harness) is a test framework for busted that does that work
for you. It provides `C4` and the rest of the DriverWorks environment, with
the replies a controller gives and the OS version each call arrived in, so you
write no fakes:

- **Loads the whole driver** from `driver.lua` and `driver.xml`, the way a
  controller adds it, and runs `OnDriverInit` and `OnDriverLateInit`.
- **Answers every `C4:` call** with a built-in mock, records it, and fails
  the test on a call your driver's minimum Control4 OS doesn't have.
- **Hands the test the controls:** the proxy, the clock and timers, web
  requests, network connections and other devices, each one a call away.

Install it once with `driverforge harness install`, after
[its system packages](/test/harness#system-packages).

Each test loads a fresh copy of the driver, does what the controller would,
and checks what the driver did in return:

```lua title="spec/power_spec.lua"
local Harness = require("driverforge.harness")

describe("power", function()
  local harness, driver

  before_each(function()
    harness = Harness.new()
    driver = harness:Load({ driver = "src/driver.lua", xml = "src/driver.xml" })
  end)

  it("reports ON to the proxy when the device confirms", function()
    local proxy = harness:Proxy(5001)
    proxy:Send("ON", {})
    assert.same({ "STATE_CHANGED" }, proxy:ReceivedCommands())
  end)
end)
```

```bash
busted
```

There's no `C4` table to build: the test is only the behaviour. An error that
escapes one of your callbacks fails the test, and Harness runs as your
driver's [minimum Control4 OS](/test/harness#which-control4-os-it-runs-as).

## Playing what the driver talks to

A test plays everything the driver talks to. A pool pump driver that polls the
pump over HTTP, and retries 5 seconds after a failed poll:

```lua
it("retries 5 seconds after a failed poll", function()
  harness:Http():Fail("http://pump.local/status", "connection reset")
  harness:AdvanceClock(30000) -- the first poll fails
  harness:AdvanceClock(5000)
  assert.equals(1, #harness:Http():pending())
end)
```

- **Timers** fire only when the test moves the clock with
  `harness:AdvanceClock(ms)`, so a test never sleeps.
- **Web services** answer, fail or delay on cue with `harness:Http()`, and
  network, serial and TCP connections connect, drop or send garbage the same
  way. Test failure paths here rather than waiting for them on a controller.
- **Restarts and upgrades:** `harness:RestartHost()` reloads the driver as a
  controller restart does, and `driver:Update()` as an upgrade does, so you
  can test what survives in `PersistData`.

Then check what the driver did: the notifications it sent its proxy, every C4
call it made (`driver:Calls()`), what it logged, and what it saved. The
[Harness API](/harness/api-reference) lists every call.

## Use real values

When a test needs what a device or service really sends, copy a real payload
from Anvil rather than inventing one: an event's arguments from
[`driverforge events`](/cli/events), or a logged response from
[`driverforge logs`](/cli/logs). A hand-written value tests your assumptions,
not the device. Take out tokens, passwords and personal data before it goes
into a test.

## When Harness lacks a call

If your driver makes a `C4:` call Harness has no built-in mock for, the test
fails and names it. Add a mock to `spec/harness_ext.lua` so your tests can
carry on: see [Mocking a call](/test/harness#mocking-a-call).

When the call is in the DriverWorks reference, Harness should have it built
in, so let us know: [request the call](https://github.com/driverforge/control4-harness/issues/new?template=feature_request.md)
with a link to its reference section and the mock you wrote, or open a pull
request on
[`driverforge/control4-harness`](https://github.com/driverforge/control4-harness)
that adds it. See [Report a missing call](/test/harness#report-a-missing-call).

## Next

Unit tests cover the cases you thought of. [Fuzzing](/test/fuzzing) runs the
same driver under the same Harness and makes up the cases you didn't.
