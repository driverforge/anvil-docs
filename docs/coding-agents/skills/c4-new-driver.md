---
description: "The c4-new-driver agent skill: how a coding agent builds a new Control4 driver from a spec to a reviewed, green pull request, in stages with a gate after each."
---

# c4-new-driver

A new driver, from the device's documentation to a pull request that's green
and ready for you to review. The agent works in stages, and doesn't start the
next one until the last one's gate passes.

- **Before starting.** Asks once for everything it needs: the protocol or API
  documentation, the proxies the driver presents, the oldest Control4 OS it
  must run on, a development controller, and the template to start from.
- **The plan file.** Keeps `.agent/plan.md` in the repo with the spec, each
  gate's status, decisions and open questions, and commits it with the work,
  so a new session picks up from the first gate that hasn't passed.
- **The stages.** Spec, a mock with `c4-device-mock`, the scaffold from
  [`driverforge new`](/cli/new), code and unit tests with `c4-unit-test` and
  `c4-proxy-validate`, [scenarios](/test/scenarios) against the mock on the
  controller with `c4-controller`, the real device if there is one, docs, a
  review with `c4-review-driver` in a fresh session, and the pull request.
- **Handing over.** Watches CI until it's green, adds the manual checks to the
  pull request's description, marks it ready for review and stops. Approving
  and merging are yours.

A gate that fails three times in a row stops the work, with what was tried
written in the plan file, and the agent asks you.
