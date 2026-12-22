---
description: "The c4-proxy-validate agent skill: how a coding agent checks a Control4 driver against its proxies and oldest supported OS, and fuzzes it."
---

# c4-proxy-validate

Checks that the driver does what each proxy it presents promises. The Control4
app, programming and other drivers talk to the proxy (a light, a thermostat, a
lock) and expect the driver behind it to handle the commands and send the
notifications the proxy's guide documents. A driver that gets one wrong looks
fine until someone uses that control.

- **The declared proxies.** Confirms `driver.xml` declares the proxies the
  driver should present.
- **The proxy rules.** Runs [`driverforge build --dry-run`](/test/checks#proxies)
  and fixes each finding from the guide section it cites, adding a unit test for
  each fix with `c4-unit-test`.
- **The oldest OS.** Fixes every [OS compatibility](/test/checks#os-compatibility)
  finding against the `<minimum_os_version>` in `driver.xml`.
- **Fuzzing.** Runs [`driverforge fuzz`](/cli/fuzz). For each finding it
  replays the run from its seed, writes a failing unit test from the steps, then
  fixes the driver. Before reporting a pass, it reads the coverage to confirm
  the fuzzer actually sent proxy commands.

It never reports a check as passed when the check couldn't run, for example
offline with no Control4 definitions cached.
