---
description: "The c4-device-mock agent skill: how a coding agent builds a stateful mock of the device or cloud service a Control4 driver talks to, so the driver runs end to end on a development controller."
---

# c4-device-mock

A stateful mock of the device or cloud service the driver talks to, so the
driver runs end to end on your development controller before, or without, the
real thing.

- **Two kinds of fake device.** Failure cases belong in unit tests, where
  [Harness](/test/harness) plays the far end, with `c4-unit-test`. The mock is
  for the controller: [scenarios](/test/scenarios) and long unattended runs.
- **Building the mock.** Starts from the vendor's documentation, lists every
  request the driver makes and every message the device sends on its own, and
  writes a small server in the repo's `mock/` folder. Commands change the fake
  device as they change the real one, its clock moves time-based behaviour on,
  and a cloud service's sign-in is mocked too. Each behaviour is traced to the
  doc section it comes from, or marked as assumed.
- **The control convention.** Serves the
  [control endpoints](/test/device-mocks#control-endpoints) every scenario
  uses to reset the mock, read and change its state, move its clock and
  switch faults on, with a fault for each failure the driver must handle.
- **Pointing the driver at it.** Names the mock in `.driverforge/test.json`,
  then points the driver at it the way the driver already gets its address:
  a `set` step for a property or network connection, or a `config.mock.lua`
  [build configuration](/develop/build-configuration#mock-addresses) for a
  cloud API.
- **When to use it.** At the start of a new driver, when the device or
  service isn't available to test against, or when a scenario needs a device
  it can reset and break.

When the real device disagrees with the mock, the skill fixes the driver, then
the mock, and adds a unit test for the difference.
