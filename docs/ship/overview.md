---
description: "Shipping a Control4 driver with Driverforge: release builds in your CI/CD pipeline, and moving from driverpackager."
---

# Overview

A driver you ship to customers should be built the same way every time, from
a known commit, with the same checks and tests it passed in development.
Driverforge runs the same `driverforge` CLI you develop with in your CI/CD
pipeline, so the release build is the build you tested.

## Release builds in CI/CD

[Building in CI](/ship/building-in-ci) covers running the CLI in a pipeline: install a pinned
release on the runner, then build, test and package the driver on every push,
tag or release. A [build configuration](/develop/build-configuration) such as
`release` swaps in your production settings, and
[versioning](/develop/versioning) raises the driver's version for each build.

There are ready-made integrations for
[GitHub Actions](/ship/github-actions) and [Buildkite](/ship/buildkite), and a
worked [GitLab](/ship/gitlab) template you can adapt to any runner. If you
package drivers with driverpackager today,
[Migrating from driverpackager](/ship/migrating-from-driverpackager) maps each
of its inputs to the `driverforge` equivalent.
