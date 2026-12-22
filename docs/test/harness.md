---
description: Driverforge Harness is a test framework that runs a whole Control4 driver on your own machine for busted tests and fuzzing, answering its Control4 calls with mocked replies.
---

# Harness

Driverforge Harness is a test framework that runs your whole driver on your
machine and stands in for the controller around it, so a driver can be tested
without one. Your [unit tests](/test/unit-tests) use it from busted to test
the driver itself rather than only its plain Lua, and
[fuzzing](/test/fuzzing) runs on it.

## Installing it

Harness runs on macOS and Linux; on Windows, use it under
[WSL](https://learn.microsoft.com/windows/wsl/install). Setting up takes three
steps: the system packages, Harness itself, then busted to run your tests.

### System packages

Harness is a Lua library with native modules, so it needs:

- **Lua 5.1 or LuaJIT**, the Lua a Control4 controller runs, and its headers
- **LuaRocks**, the Lua package manager, which installs Harness
- **a C compiler, git and unzip**, to build and fetch it
- **libzip, expat and OpenSSL**, the libraries Harness reads `.c4z` files,
  parses `driver.xml` and does a controller's encryption with

Install them all at once:

| System            | Command                                                                                                                 |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------- |
| macOS (Homebrew)  | `brew install luajit luarocks libzip expat openssl@3`                                                                   |
| Debian and Ubuntu | `sudo apt-get install -y lua5.1 liblua5.1-0-dev luarocks build-essential libzip-dev libexpat1-dev libssl-dev unzip git` |
| Alpine            | `apk add lua5.1 lua5.1-dev luarocks5.1 build-base libzip-dev expat-dev openssl-dev git unzip`                           |

Homebrew has no Lua 5.1, so on macOS Harness runs under LuaJIT, which runs the
same code. The C compiler, git and unzip come with the Xcode Command Line
Tools (`xcode-select --install`).

### Harness

```bash
driverforge harness install
```

The CLI finds your Lua 5.1 or LuaJIT and runs LuaRocks for you, installing
Harness into `~/.luarocks`. If anything from step 1 is missing, it stops and
says what. [`harness install`](/cli/harness) has its options.

### busted

Your [unit tests](/test/unit-tests) run with
[busted](https://lunarmodules.github.io/busted/). Install it for the same Lua:

| System | Command                                                                                 |
| ------ | --------------------------------------------------------------------------------------- |
| macOS  | `luarocks --local --lua-version 5.1 --lua-dir "$(brew --prefix luajit)" install busted` |
| Linux  | `luarocks --local --lua-version 5.1 install busted`                                     |

It lands in `~/.luarocks/bin`: add that to your `PATH`, then run `busted` in
your driver project. [Fuzzing](/test/fuzzing) doesn't need busted.

### In CI

A CI runner needs the same three steps. A driver created with
[`driverforge new`](/cli/new) has them in its pipelines already, and
[Building in CI](/ship/building-in-ci) covers each platform. On Ubuntu:

```bash
sudo apt-get update
sudo apt-get install -y lua5.1 liblua5.1-0-dev luarocks libzip-dev libexpat1-dev libssl-dev
driverforge harness install
luarocks --local --lua-version 5.1 install busted
~/.luarocks/bin/busted
```

## What it stands in for

Load a driver and Harness runs it the way a controller adds it to a project:

```lua
local Harness = require("driverforge.harness")

local harness = Harness.new()
local driver = harness:Load({ driver = "src/driver.lua", xml = "src/driver.xml" })
```

`Load` reads the bindings, properties, commands and conditionals in your
`driver.xml`, runs your Lua, then calls `OnDriverInit` and
`OnDriverLateInit`. From there a test plays everything the driver talks to:

- **The controller.** Every `C4:` call your driver makes gets the reply a
  controller would give, and Harness records it.
- **The proxy and other drivers.** Send proxy commands, fire device and
  system events, and read the notifications your driver sent back.
- **The clock.** Timers fire only when a test moves the clock, so a test that
  waits an hour takes a millisecond.
- **The network.** Answer, fail or delay web requests, and connect, drop or
  feed network, serial, TCP and MQTT connections.
- **Restarts and upgrades.** Reload the driver as a controller restart or a
  driver update does, and see what it kept.

The [Harness API](/harness/api-reference) lists every call.

## Which Control4 OS it runs as

Harness runs as the `<minimum_os_version>` in `src/driver.xml`, so a call
newer than that is missing, as it would be on that controller, and the test
fails. To test a driver's own runtime OS check, pass a version:
`Harness.new({ osVersion = "3.3.0" })`.

## Mocking a call {#mocking-a-call}

Harness has built-in mocks for the DriverWorks calls drivers make, such as
`C4:SetTimer`, `C4:urlGet` and `C4:SendToProxy`. When your driver calls one it
has no built-in mock for, the call fails with a message that says which case
it is:

- **The call is in the DriverWorks reference, but Harness doesn't have a
  built-in mock for it yet.** The method exists on a controller, so mock it
  yourself (below).
- **Harness can't find the call.** It isn't in the DriverWorks reference and
  Harness has no built-in mock for it, so either the name is wrong or the
  method exists on controllers without being documented. Check the name first:
  when it's close to one Harness knows, the message suggests it ("Did you mean
  `C4:SetTimer`?"). If the name is right and a real controller has the method,
  mock it.

To mock a call, add it to `spec/harness_ext.lua` in your project:

```lua title="spec/harness_ext.lua"
return function(Harness)
  Harness.Mock("C4:GetZigbeeEUID", function(harness, driver)
    return "000D6F0000ABCDEF"
  end)
end
```

The function receives the Harness, the driver that made the call and the
call's arguments, and returns what the controller would. Harness records every
call either way, so a test can check what the driver called. To mock a call
for one test only, use `harness:Mock("C4:Method", function(harness, driver, ...) end)`.

A mocked call is missing when your test runs on a Control4 OS older than
the one the DriverWorks reference gives for it, as it would be on that
controller. For a call the reference doesn't list, pass the first OS that has
it as a third argument, such as `Harness.Mock("C4:Method", fn, "3.3.0")`.

### Report a missing call {#report-a-missing-call}

Harness is open source, at
[`driverforge/control4-harness`](https://github.com/driverforge/control4-harness).
When a call in the DriverWorks reference has no built-in mock, it's a gap in
Harness, and fixing it there saves every driver from mocking it again:

- **Report it:** open a
  [feature request](https://github.com/driverforge/control4-harness/issues/new?template=feature_request.md)
  naming the call, with a link to its DriverWorks reference section and the
  mock from your `spec/harness_ext.lua`.
- **Add it yourself:** open a pull request with the built-in mock and a test.
  [CONTRIBUTING](https://github.com/driverforge/control4-harness/blob/main/CONTRIBUTING.md)
  covers how pull requests are reviewed and the contributor agreement.

Keep your own mock until a Harness release includes the call.

## One setup for tests and fuzzing

Your tests and [`driverforge fuzz`](/cli/fuzz) load the driver the same way,
under the same Harness, with the same `spec/harness_ext.lua`. A mock you write
for a test is there when fuzzing runs. So when your driver needs something
Harness doesn't provide, such as a device it looks up at start-up or a call
with no built-in mock, mocking it once lets your tests run and lets fuzzing
get past the point where it stopped. Fuzzing reports `fuzz_setup_incomplete`
when the driver couldn't start for that reason, and names what was missing.
