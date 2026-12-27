---
description: "The c4-field-debug agent skill: how a coding agent goes from an error reference in Anvil to a fix confirmed on the next driver version."
---

# c4-field-debug

From an error reported in Anvil to a fix confirmed on the next version. Give
the agent an error reference such as `POOL-PUMP-4F2A9C1B`, or ask why a driver
is failing in the field.

- **Read the error.** [`driverforge get <ref>`](/cli/get#error-groups) for the
  error group: its stack trace, the versions and controllers it hit, and the
  callback it was raised in, with the arguments and last log line of the
  newest occurrence. The agent states the cause it suspects before changing
  any code.
- **Reproduce it.** With [`driverforge replay`](/cli/replay) when the event
  was captured on a development controller, with [`call`](/cli/call) or
  [`set`](/cli/set) and the captured arguments when it came from anywhere
  else, or in a unit test under Harness. If nothing reproduces it, the agent
  stops and reports what it tried rather than shipping a guess.
- **Test, then fix.** A unit test that fails the way the field did, then the
  fix, then the whole suite.
- **Confirm on the controller.** Deploys, fires the same callback again, and
  checks the new version raises no occurrence of the error.
- **The pull request.** The error reference, the cause, the test that
  reproduces it, and how the fix was confirmed.
