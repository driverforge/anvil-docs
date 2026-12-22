---
description: "The c4-review-driver agent skill: a full, evidence-backed review of a Control4 driver before a release."
---

# c4-review-driver

A full review of a driver before a release, in a fresh session that hasn't seen
it being written. Every finding has a file and line, is labelled must-fix or
nit, and comes with its evidence: a command and its output, or the doc section
it relies on.

The agent runs the checks itself first (`build --dry-run`, the repo's tests,
`fuzz` and its linters), then reviews each dimension separately so none gets
skimmed: features, validation, state after a reboot or reconnect, polling and
timers, auth and secrets, saved data and upgrades, error handling and Anvil
instrumentation, memory and CPU, `driver.xml` consistency, style, docs,
changelog, tests, and packaging. A "Review dimensions" section in the repo's
agent instructions adds your own.
