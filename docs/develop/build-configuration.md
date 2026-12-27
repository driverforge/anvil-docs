---
sidebar_position: 4
---

# Build configuration

`driverforge` gives your driver an opt-in **build configuration** system: committed Lua
config files, with a named override swapped in at build time. It's a lot like
Release/Debug builds in C++ or .NET: one default, plus named variants you select
when you build.

It's entirely optional. A driver can inline its settings (including its Anvil
[project token](/platform/project-tokens)) directly and never use any of this.

## `config.lua`: your default

Your driver's configuration lives in `src/config.lua`, a Lua file that sets
values on a global `CONFIG` table. A driver that talks to a vendor's cloud API
might point at the vendor's staging service while you develop:

```lua title="src/config.lua"
CONFIG = {}
CONFIG.C4_CONFIGURATION = "debug"
CONFIG.API_URL = "https://staging.api.vendor.example"
CONFIG.POLL_SECONDS = 5
```

The driver loads it with `require('config')` and reads the values wherever it
needs them:

```lua title="src/driver.lua"
require("config")

function RefreshStatus()
  local url = CONFIG.API_URL .. "/devices/status"
  -- ...
end

function OnDriverLateInit()
  C4:SetTimer(CONFIG.POLL_SECONDS * 1000, RefreshStatus, true)
end
```

This is the default configuration: the one a plain `driverforge build` uses
as-is. Because it's a normal file on disk, your editor, linters, and the driver
all resolve it without a build step.

## `config.<name>.lua`: named overrides

To vary the values per build, add an override named `src/config.<name>.lua`.
For the build you ship, point at production and poll less often:

```lua title="src/config.release.lua"
CONFIG = {}
CONFIG.C4_CONFIGURATION = "release"
CONFIG.API_URL = "https://api.vendor.example"
CONFIG.POLL_SECONDS = 60
```

Then build with that configuration:

```bash
driverforge build --configuration release   # or: -c release
```

The build swaps `config.release.lua` in as `config.lua` **for that build
only**, in a temporary work directory, so your source tree is never touched.
If `src/config.<name>.lua` doesn't exist, the build stops and tells you.

The override replaces `config.lua` whole rather than being merged into it, so
give it a value for every setting, as above.

There's no separate default/`debug` file: the default configuration **is**
`config.lua`, so there's no `--configuration debug`.

## Mock addresses {#mock-addresses}

A configuration can point the driver at a [device mock](/test/device-mocks)
instead of the real device or service. Write `${mock.<name>.host}` where the
address goes, naming a mock from the repo's
[`.driverforge/test.json`](/test/scenarios#test-settings):

```lua title="src/config.mock.lua"
CONFIG = {}
CONFIG.C4_CONFIGURATION = "mock"
CONFIG.API_URL = "http://${mock.vendor.host}:8080"
CONFIG.POLL_SECONDS = 15
```

`driverforge build`, `deploy` and `run` fill it in with the address
the controller reaches the mock at:

- for a mock given by `port`, your machine's address on the route to the
  selected controller;
- for a mock given by `url`, the host of that URL.

The value is filled in for the build only, so the source file is never
changed and the committed file is the same for everyone. A placeholder naming
a mock that isn't in `test.json` fails the build with `invalid_config`.

`config.<name>.lua` replaces `config.lua` whole, so the mock configuration is
a full copy of `config.lua` with only the address changed. When you add a
setting to `config.lua`, add it to `config.mock.lua` too.

## Everything is committed and safe to commit

`config.lua` and its overrides are committed, real files: nothing is generated
and nothing is gitignored. That's safe because **config files hold no secrets**:
your Anvil project token is a publishable value inlined directly in the driver
(see [Project tokens](/platform/project-tokens)), not stored in config.

This is deliberate. `config.lua` has to exist on disk for `require('config')`,
your IDE, and your linter. Making it a real committed file, rather than a
gitignored artifact that only appears after a build, keeps the project honest:
what you see is what ships.

## Setting it up

It's opt-in. [`driverforge init`](/cli/init) offers to set it up for you: it creates
`src/config.lua` plus a `src/config.release.lua` override and wires
`require('config')` into your driver. Decline, and you can inline your settings
directly instead.

## Naming

A plain build (the default configuration) keeps the driver's naked name
(`my-driver.c4z`). A named configuration is suffixed so builds coexist:
`driverforge build --configuration release` produces `my-driver-release.c4z` and adds a
`(release)` suffix to the device name in Composer.

That default is right for dev variants, but a release configuration usually
wants the naked name: the artifact you ship shouldn't be decorated. A
configuration can opt out of the suffixes with `suffix: false` in the project
config (below) or per-invocation with `--no-suffix`.

## Per-configuration defaults

If your project is [initialised](/cli/init), the committed
`.driverforge/config.json` can attach defaults to a configuration, keyed by its
name, so one flagless command produces the right artifact:

```json
"configurations": {
  "release": { "encrypt": true, "suffix": false }
}
```

| Key       | Effect                                                                                                                                                    |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `encrypt` | Default for script encryption: `true` always encrypts this configuration, `false` never does. Unset follows `driver.xml` as authored                       |
| `suffix`  | `false` builds the naked driver name: no `-<name>` artifact suffix and no `(name)` device-name suffix. Unset/`true` keeps the standard suffixing          |

With that entry, `driverforge build -c release` alone produces an encrypted
`my-driver.c4z`: no remembering `--encrypt` for the build that matters most.
The defaults also apply when [`deploy`](/cli/deploy) builds that configuration, so shipping produces the same artifact as building.

**Precedence: flag → project config → authored source.** Explicit flags always
win: `--encrypt=false` overrides `"encrypt": true`, and `--no-suffix=false`
forces the suffix back on over `"suffix": false`. With no config file (or no
entry for the configuration), nothing changes: the block is a defaults
overlay, never a requirement.

**The config file never defines what configurations exist.** That stays with
the `config.<name>.lua` files: an entry here with no matching file is inert,
and `-c <name>` without the file still stops the build.

:::caution[Suffix opt-out shares the default build's output path]
A `suffix: false` configuration writes `dist/my-driver.c4z`: the same path as
a plain `driverforge build`. That's the point for a release configuration (the
shipped artifact gets the real name), but the two builds overwrite each other
in `dist/`.
:::

## Related

- [`driverforge build`](/cli/build): the `--configuration` flag
- [`driverforge init`](/cli/init): opt into a build config
- [Project tokens](/platform/project-tokens): why the token is safe to inline
