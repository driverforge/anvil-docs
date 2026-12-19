---
sidebar_position: 5
description: Install Harness, the Driverforge test engine for Control4 drivers, which driverforge fuzz and your unit tests run a driver under.
---

# harness

Harness is the Driverforge test engine for Control4 drivers: it runs your
driver on your machine. [`fuzz`](/cli/fuzz) and your own unit tests run under
it. See [How Driverforge tests a driver](/cli/testing).

## harness install

```bash
driverforge harness install [options]
```

Installs Harness into your LuaRocks tree (`~/.luarocks`, or system-wide when
run as root), built for the Lua 5.1 or LuaJIT that fuzz uses. It runs LuaRocks
for you, with the library paths Harness's native modules need.

It needs Lua 5.1 or LuaJIT, LuaRocks and the zip, expat and OpenSSL libraries
first. When any is missing, it says what to install:

| System            | Install first                                                                                                           |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------- |
| macOS (Homebrew)  | `brew install luajit luarocks libzip expat openssl@3`                                                                   |
| Debian and Ubuntu | `sudo apt-get install -y lua5.1 liblua5.1-0-dev luarocks build-essential libzip-dev libexpat1-dev libssl-dev unzip git` |
| Alpine            | `apk add lua5.1 lua5.1-dev luarocks5.1 build-base libzip-dev expat-dev openssl-dev git unzip`                           |

Homebrew has no Lua 5.1, so on macOS Harness runs under LuaJIT, which runs the
same code.

| Option   | Description                                                                                     |
| -------- | ----------------------------------------------------------------------------------------------- |
| `--lua`  | Lua 5.1 interpreter to install for (default: `DRIVERFORGE_LUA`, then `lua5.1`, `luajit`, `lua`) |
| `--from` | Build from a Harness checkout (the directory with its rockspec) instead of downloading          |

Under a coding agent, or with `DRIVERFORGE_OUTPUT=json`, a missing
prerequisite is a `runtime_unavailable` error with what to install in
`details.steps`.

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

To mock a call, add it to `spec/harness_ext.lua` in your project. Harness
loads the file for your unit tests and for [`fuzz`](/cli/fuzz):

```lua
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
