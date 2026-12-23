---
sidebar_position: 4
description: The checks every driverforge build runs on a Control4 driver, what each one catches, and how to skip a finding.
---

# Driver checks

Every [`build`](/cli/build#driver-checks) checks the driver before packaging
it: against what its [proxies](#proxies) promise, the oldest
[Control4 OS](#os-compatibility) it supports, its own [driver.xml](#driverxml),
and for [names](#names) the Lua reads that nothing defines. The checks read
your source without running it and need no controller. [`fuzz`](/cli/fuzz)
runs the driver instead; [How Driverforge tests a driver](/test/overview) shows
how they fit together.

| Command                                             | Runs                                                                              |
| --------------------------------------------------- | --------------------------------------------------------------------------------- |
| [`driverforge build`](/cli/build#driver-checks)     | every check on this page, then the build                                          |
| [`driverforge build --dry-run`](/cli/build#dry-run) | the same checks and the whole build, keeping nothing: would this build right now? |
| [`driverforge fuzz`](/cli/fuzz)                     | the driver run dozens of times at random with its traffic broken on purpose       |

Run `build --dry-run` and `fuzz` before you ship.

## Errors and warnings {#severity}

In a terminal, the build's frame shows a `checks` row with the number of
errors or warnings, and the findings follow it, grouped by check and written
as `file(line): error code: message`.

Every finding is an **error** or a **warning**, the same in every command:

- **Errors** break the driver: Lua that won't parse, a name the Lua reads that
  nothing defines, malformed `driver.xml`, and errors [fuzzing](/cli/fuzz) finds. They fail
  the command that finds them. A build fails before packaging.
- **Warnings** silently do nothing, aren't done yet, or matter only on some
  controllers: proxy commands not handled yet, actions and commands without
  Lua behind them, properties and events the Lua uses that `driver.xml`
  doesn't declare, calls newer than your minimum OS. You can declare a proxy
  or an action before you implement it; the warnings list what's left.

Every proxy finding is a warning, so a build passes while a proxy is half
implemented. To require full conformance in CI, run
`driverforge build --dry-run --warnings-as-errors`.

## The checks

Every check reads all the `.lua` files under your source directory together,
including code that only one [build configuration](/develop/build-configuration)
uses. A file that doesn't parse is reported as `lua_parse_error`, and the
checks that read Lua wait until it parses.

A check is **skipped**, not failed, when the project hasn't declared what it
would check against. The output says what to declare so it runs.

### Proxies {#proxies}

**What it catches:** a driver that doesn't do what its proxy promises.

A proxy is the role your driver plays in Control4 (a light, a lock, a
receiver), and each one comes with a protocol: the commands Director sends the
driver and the notifications the driver sends back. If the driver ignores a
command, the button in the Control4 app does nothing. If it sends a
notification without a required parameter, the app shows the wrong state.

The check reads the proxies from the `<proxies>` in `driver.xml` and checks
your Lua against the published guide for each one. Every proxy finding is a
warning: you implement a proxy a command at a time, and the warnings are
what's left.

| Code                               | Meaning                                                                         |
| ---------------------------------- | ------------------------------------------------------------------------------- |
| `proxy_command_unhandled`          | `driver.xml` declares a capability that brings a command, and no Lua handles it |
| `proxy_notification_param_missing` | `C4:SendToProxy` sends a notification without a parameter its guide requires    |

No command is required of every driver. A capability is a promise, though. A
fan that declares it can reverse gets a direction control in the Control4 app,
and the proxy sends `SET_DIRECTION` when someone uses it:

```xml
<capabilities>
  <can_reverse>true</can_reverse>
</capabilities>
```

If no Lua handles `SET_DIRECTION`, the build warns `proxy_command_unhandled`
at the capability's line in `driver.xml`. The guide is why: "This command
would only be valid if the `can_reverse` capability is set to true in the
driver file." A capability set to `false`, `0` or left empty brings nothing,
and fuzzing doesn't send the commands it would bring. The check reads `driver.xml`, so
a capability you turn on at runtime with `DYNAMIC_CAPABILITIES_CHANGED` isn't
seen.

The check only flags what a guide makes mandatory. Your driver needn't send
every notification its proxy documents, and a notification no guide
documents, or a parameter its guide doesn't list, may be your own, so none of
those is a finding. A `C4:SendToProxy` to a binding below 1000 sends a command
over a connection rather than a notification, so it isn't checked.

The rules come from the **Control4 definitions**, generated from Snap One's
published guides and released on their own, with no sign-in needed. One
release covers every Control4 OS: it carries every message, whatever OS
introduced it. `.driverforge/config.json` pins a release as
`definitionsVersion`, which `driverforge init` sets to the latest, so a new
release can't change what an unchanged commit's checks report;
[`driverforge upgrade`](/cli/upgrade) offers newer ones. A project without a
pin uses the latest. Each release is downloaded once and kept in your user
cache directory.

Offline with nothing cached, the build warns `proxy_rules_unavailable`, says
why, and builds without the proxy check. The definitions don't have rules for
every proxy yet; the build says which proxies it couldn't check.

#### Supported proxies {#supported-proxies}

The proxy check, and the proxy commands [fuzzing](/cli/fuzz) sends, cover
these proxies. The name is the one `driver.xml` declares in `<proxy>`:

| Proxy           | Device                 | Snap One guide                                                                        |
| --------------- | ---------------------- | ------------------------------------------------------------------------------------- |
| `lock`          | Lock                   | [lock](https://snap-one.github.io/docs-driverworks-proxyprotocol-lock/)               |
| `light_v2`      | Light                  | [lightv2](https://snap-one.github.io/docs-driverworks-proxyprotocol-lightv2/)         |
| `thermostatV2`  | Thermostat             | [tstat](https://snap-one.github.io/docs-driverworks-proxyprotocol-tstat/)             |
| `blind`         | Blind (also `blindV2`) | [blind](https://snap-one.github.io/docs-driverworks-proxyprotocol-blind/)             |
| `fan`           | Fan                    | [fan](https://snap-one.github.io/docs-driverworks-proxyprotocol-fan/)                 |
| `tv`            | TV                     | [tv](https://snap-one.github.io/docs-driverworks-proxyprotocol-tv/)                   |
| `receiver`      | Receiver               | [receiver](https://snap-one.github.io/docs-driverworks-proxyprotocol-receiver/)       |
| `avswitch`      | A/V switch             | [avswitch](https://snap-one.github.io/docs-driverworks-proxyprotocol-avswitch/)       |
| `dvd`           | DVD player             | [dvd](https://snap-one.github.io/docs-driverworks-proxyprotocol-dvd/)                 |
| `media_player`  | Media player           | [mediaplayer](https://snap-one.github.io/docs-driverworks-proxyprotocol-mediaplayer/) |
| `discchanger`   | Disc changer           | [disc](https://snap-one.github.io/docs-driverworks-proxyprotocol-disc/)               |
| `projector`     | Projector              | [projector](https://snap-one.github.io/docs-driverworks-proxyprotocol-projector/)     |
| `satellite`     | Satellite receiver     | [satellite](https://snap-one.github.io/docs-driverworks-proxyprotocol-satellite/)     |
| `tuner`         | AV tuner               | [tuner](https://snap-one.github.io/docs-driverworks-proxyprotocol-tuner/)             |
| `tunerXM`       | XM receiver            | [xm](https://snap-one.github.io/docs-driverworks-proxyprotocol-xm/)                   |
| `pool`          | Pool                   | [pool](https://snap-one.github.io/docs-driverworks-proxyprotocol-pool/)               |
| `camera`        | Camera                 | [camera](https://snap-one.github.io/docs-driverworks-proxyprotocol-camera/)           |
| `keypad_proxy`  | Keypad                 | [keypad](https://snap-one.github.io/docs-driverworks-proxyprotocol-keypad/)           |
| `uibutton`      | UI button              | [uibutton](https://snap-one.github.io/docs-driverworks-proxyprotocol-uibutton/)       |
| `securitypanel` | Security panel         | [security](https://snap-one.github.io/docs-driverworks-proxyprotocol-security/)       |
| `security`      | Security partition     | [security](https://snap-one.github.io/docs-driverworks-proxyprotocol-security/)       |
| `amplifier`     | Amplifier              | [amplifier](https://snap-one.github.io/docs-driverworks-proxyprotocol-amplifier/)     |
| `cd`            | CD player              | [cd](https://snap-one.github.io/docs-driverworks-proxyprotocol-cd/)                   |
| `intercomproxy` | Intercom               | [intercom](https://snap-one.github.io/docs-driverworks-proxyprotocol-intercom/)       |

These aren't covered yet:

- **Media service** (`media_service`): Snap One doesn't publish a guide for it.
- **Audio switch** (`aswitch`): Snap One's guide documents only five of its
  commands and none of its notifications, which isn't enough to check against.
- **Mixer**: Snap One publishes a guide for it, but Driverforge has no rules
  for it yet.

Contact and relay drivers don't present a proxy, so there's nothing to check.

A driver with no `<proxies>` presents none, and the check passes. To skip a
`C4:SendToProxy` finding, see [Ignoring findings](#ignoring-findings).

### OS compatibility {#os-compatibility}

**What it catches:** a DriverWorks call that doesn't exist on the oldest
Control4 OS your driver says it runs on.

Control4 adds APIs with each OS release. A driver that calls a newer one works
on your controller and then fails on a customer's older one, at the moment the
call runs. The check reads every `C4:` call in your Lua and compares it with the
version the DriverWorks reference gives for it, against the
`<minimum_os_version>` in `driver.xml`:

```xml
<devicedata>
  <minimum_os_version>3.3.0</minimum_os_version>
  ...
</devicedata>
```

Every OS finding is a warning: the call works on newer controllers and fails
only on older ones.

| Code                    | Meaning                                                                                 |
| ----------------------- | --------------------------------------------------------------------------------------- |
| `api_requires_newer_os` | The call needs a newer OS than the minimum                                              |
| `minimum_os_below_sdk`  | The minimum is older than the Driverforge SDK can run on. Raise it to the version given |

Also: `os_version_unknown` (one warning listing the calls the reference
doesn't date, which weren't checked) and `older_os_possible` (every call is available on an older OS, so
you could lower the minimum and reach more controllers).

The Driverforge SDK built into your driver makes DriverWorks calls too, so
your driver can't run on an OS older than the SDK needs, whatever its own code
does. When the minimum is older than that, the check says so once, and checks
your own calls against the SDK's version instead.

Fix a finding by checking the API exists before calling it
(`if C4.GetDriverConfigInfoById then … end`), by using an older alternative, or
by raising the minimum. After confirming a call on the target controller, skip
it with an `ignore-os` comment (see [Ignoring findings](#ignoring-findings)).

**Skipped** until `driver.xml` declares a `<minimum_os_version>`.

Without Control4 definitions, for example offline before any have been cached,
the check still reports the driver's minimum OS, but doesn't check its
DriverWorks calls against it. It warns `api_versions_unavailable` with the
reason. See [`api-versions`](/cli/api-versions#where-the-table-comes-from).

### driver.xml {#driverxml}

**What it catches:** `driver.xml` that's malformed, or that disagrees with
the Lua.

`driver.xml` declares what Composer shows: properties, actions, commands,
events, programming conditionals and connections. The check holds it to the
[DriverWorks XML guide](https://snap-one.github.io/docs-driverworks-xml/), as
far as shipped drivers follow it, and holds the Lua to it. Malformed
declarations are errors. A property the Lua reads that `driver.xml` doesn't
declare is always `nil`, and an event it fires that isn't declared never
triggers programming: warnings.

**Errors: malformed `driver.xml`**

| Code                                                                                 | Meaning                                                                                                        |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `control_invalid`, `driver_type_invalid`                                             | `<control>` isn't `lua_gen` or `av_gen`, or `<driver>` isn't `DriverWorks`                                     |
| `script_encryption_invalid`, `script_jit_invalid`                                    | `<script>`'s `encryption` isn't 0, 1 or 2, or `jit` isn't 0 or 1                                               |
| `property_name_missing`, `property_duplicate`                                        | A property has no name, or two share one                                                                       |
| `property_type_missing`, `property_type_unknown`                                     | A property has no `<type>`, or one the guide doesn't list                                                      |
| `property_range_invalid`, `property_default_out_of_range`                            | A ranged property has no numeric minimum and maximum, a reversed range, or a default outside it                |
| `property_items_missing`, `property_default_not_item`                                | A `LIST` property has no items, or its default isn't exactly one of them                                       |
| `action_name_missing`, `action_name_duplicate`                                       | An action has no name, or two share one                                                                        |
| `action_command_missing`, `action_command_duplicate`                                 | An action has no `<command>`, so the Lua can't tell its button apart, or two share one                         |
| `command_name_missing`, `command_name_duplicate`                                     | A command has no name, or two share one                                                                        |
| `param_name_missing`, `param_type_unknown`                                           | An action or command parameter has no name, or an unknown type                                                 |
| `param_range_invalid`, `param_default_out_of_range`, `param_default_not_item`        | As for properties, on a parameter                                                                              |
| `param_variable_type_invalid`                                                        | A `VARIABLE_SELECTOR`'s `<variabletype>` isn't boolean, string, number, float, device, media, user or room     |
| `event_name_missing`, `event_name_duplicate`                                         | An event has no name, or two share one                                                                         |
| `event_id_missing`, `event_id_invalid`, `event_id_duplicate`                         | An event's id is missing, not a whole number, or reused                                                        |
| `conditional_name_missing`, `conditional_name_duplicate`                             | A conditional has no name, or two share one                                                                    |
| `conditional_id_missing`, `conditional_id_invalid`, `conditional_id_duplicate`       | A conditional's id is missing, not a whole number, or reused                                                   |
| `conditional_type_missing`, `conditional_type_unknown`                               | A conditional has no type, or not `SIMPLE`, `BOOL`, `NUMBER`, `STRING`, `LIST`, `ROOM` or `DEVICE`             |
| `conditional_text_missing`, `conditional_range_invalid`, `conditional_items_missing` | A `BOOL` without `<true_text>` and `<false_text>`, a `NUMBER` without a valid range, or a `LIST` without items |
| `conditional_sort_order_invalid`, `conditional_sort_order_duplicate`                 | A `<sort_order>` isn't a whole number, or two share one                                                        |
| `connection_id_missing`, `connection_id_invalid`                                     | A connection has no id, or not a whole number                                                                  |
| `connection_type_invalid`, `connection_facing_invalid`, `port_number_invalid`        | A connection's type isn't 1 to 7, its facing isn't 0 to 6, or a port isn't 1 to 65535                          |

**Warnings: the Lua uses something `driver.xml` doesn't declare.** Nothing
crashes (a read is `nil`, a call does nothing), but the usual cause is a typo
or a rename.

| Code                  | Meaning                                                                                                                                        |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `property_undeclared` | The Lua reads or updates a property `driver.xml` doesn't declare                                                                               |
| `event_undeclared`    | `C4:FireEvent` or `C4:FireEventByID` names an event that `<events>` doesn't declare and no `C4:AddEvent` adds                                  |
| `binding_undeclared`  | `C4:SendToProxy`, `SendToNetwork`, `SendToSerial`, `SendIR`, `NetConnect` or `NetDisconnect` uses a binding id no connection or proxy declares |

**Warnings: not implemented yet, or no effect**

| Code                                                                       | Meaning                                                                                                     |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `action_unhandled`                                                         | No Lua handles the action's command. Actions arrive as `ExecuteCommand("LUA_ACTION", { ACTION = command })` |
| `execute_command_missing`, `command_unhandled`                             | Commands are declared but no Lua defines `ExecuteCommand`, or none handles one of them                      |
| `custom_select_undefined`                                                  | A `CUSTOM_SELECT:<function>` parameter names a function no Lua defines                                      |
| `test_condition_missing`, `conditional_unhandled`                          | Conditionals are declared but no Lua defines `TestCondition`, or none handles one of them                   |
| `event_unfired`                                                            | No Lua fires the event                                                                                      |
| `event_description_name_missing`, `conditional_description_name_missing`   | The description lacks `NAME`, which Composer replaces with the device's room and name                       |
| `conditional_sort_order_missing`                                           | Some conditionals have a `<sort_order>` and others don't                                                    |
| `connection_id_duplicate`                                                  | Two connections share an id                                                                                 |
| `property_range_ignored`, `property_items_ignored`, and the `param_` forms | A range or items on a type that ignores them                                                                |

A command or conditional counts as handled when any Lua names it, as written,
with spaces as underscores, or in PascalCase (`GetAuthLink` for
`GET_AUTH_LINK`). When the Lua computes an event or binding id, the check
can't know it and doesn't guess. To skip a property, event or binding the Lua
uses, see [Ignoring findings](#ignoring-findings).

### Names {#names}

**What it catches:** a name that is read but never defined, usually a typo or a
missing `local`.

Lua treats any name it doesn't recognise as a global, so `if devcie.ready`
reads a global `devcie`, finds `nil`, and fails only when that line runs on the
controller. The check reports each read of a name with no local in scope and
no global that any Lua file assigns or the controller provides
(`name_undefined`), such as a `local` a refactor removed.

The controller provides Lua 5.1's standard library, LuaJIT's `bit` and `jit`,
and `C4`, `Properties`, `Variables`, `PersistData`, `C4Scheduler` and
`C4SystemEvents`. A read that only tests the value is fine: `if X then`,
`X or default`, `not X`, `X == nil` and `type(X)`. To skip a read, see
[Ignoring findings](#ignoring-findings).

## Ignoring findings {#ignoring-findings}

Fix a finding where you can. When one is wrong, or is in code you don't own,
skip it.

### Code you don't own

List vendored or generated code in `.driverforge/config.json`:

```json
{
  "checks": { "exclude": ["src/vendor", "src/**/generated_*.lua"] }
}
```

Paths are relative to the project root. `*` and `?` match within a folder or
file name, and `**` across folders. A folder excludes everything in it.

The checks still read excluded files, so the globals they define and the
commands they handle count for the rest of the driver. It doesn't report
findings in them, except:

- A file that doesn't parse is still an error, because the driver won't load.
- When excluded code makes an unguarded call newer than your
  `<minimum_os_version>`, the OS check warns once and names the call. The driver
  will fail on older controllers, so raise the minimum, or guard or ignore the
  call there.
- A pattern that matches no Lua file is a warning.

[Fuzzing](/cli/fuzz) runs the driver, so exclusions don't apply to it.

### A line or a file

| Comment                       | Skips                                                                                                                       |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `-- driverforge:ignore-os`    | a call newer than the minimum, or with no documented version. Names (`C4:GetDriverConfigInfoById`) narrow it to those calls |
| `-- driverforge:ignore-names` | an undefined name. Names (`hexdump`) narrow it to those names                                                               |
| `-- driverforge:ignore-xml`   | a property, event or binding id `driver.xml` doesn't declare                                                                |
| `-- driverforge:ignore-proxy` | a `C4:SendToProxy` finding                                                                                                  |

A comment skips the finding on its own line, or, on a line by itself, on the
next line of code. One comment can hold several, and anything after `--` is
the reason:

```lua
print(Properties["Debug Mode"], hexdump) -- driverforge:ignore-xml driverforge:ignore-names hexdump

-- driverforge:ignore-os C4:GetDriverConfigInfoById -- checked on 3.3.0
local info = C4:GetDriverConfigInfoById(id)
```

`driverforge:ignore-file-<check>` skips findings in the whole file. It goes
before the file's first line of code:

```lua
-- driverforge:ignore-file-names hexdump -- defined only in debug builds
```

The checks warn about an ignore comment that skips nothing (`ignore_unused`;
remove it), one with a typo (`ignore_unknown`), and an `ignore-file-` comment
after the first line of code (`ignore_misplaced`).

## API versions {#api-versions}

The OS check uses a table of the OS version each DriverWorks call was
introduced in, built from the DriverWorks reference. [`driverforge api-versions`](/cli/api-versions)
prints it as JSON, for Harness and other tooling: `versions` maps calls such as
`C4:SendToProxy` to a version, and `no_stated_version` lists documented calls
whose pages give none.

## For coding agents

Under a coding agent, or with `DRIVERFORGE_OUTPUT=json`, a build reports its
checks as `checks` in its result, with `valid`, `declared_proxies`,
`proxy_rules`, `issues` and `warnings`. A build that fails on them is a
`validation_failed` error whose `details.validation.issues` lists each problem
with its stable `code`, plus `file`, `line` and `name` where they apply. The
codes on this page are a published contract.
