---
sidebar_position: 5
description: Install Harness, the Driverforge test engine for Control4 drivers, which driverforge fuzz and your unit tests run a driver under.
---

# harness

**Requires:** CLI v2.0.0 or later · **Plans:** [All plans](/platform/plans)

Harness is the Driverforge test engine for Control4 drivers: it runs your
driver on your machine. [`fuzz`](/cli/fuzz) and your own unit tests run under
it. See [Harness](/test/harness).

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

When your driver makes a call Harness has no built-in mock for, add one to
`spec/harness_ext.lua`. [Harness](/test/harness#mocking-a-call) covers how.
