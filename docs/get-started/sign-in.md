---
sidebar_position: 2
---

# Sign in

The Driverforge CLI authenticates you with Driverforge so it can act on your behalf:
listing your organizations, talking to your controllers, and deploying drivers.
You sign in once with [`driverforge login`](/cli/login); the CLI stores the credentials
locally and refreshes them automatically, so you rarely think about it again until
you [`driverforge logout`](/cli/logout).

## Do I have to log in?

Sign in to get the most out of Driverforge. Everything that involves a
controller or the telemetry it reports goes through your account: creating a
project, deploying a build, choosing which organization and controller to act
on, and reading the events, logs and errors your driver sends to Anvil. That's
the loop you and your coding agent work in: deploy a change, make the driver do
something, and read what it reported.

Building a driver doesn't need an account. With nothing to sign up for, you can
[build](/cli/build) and package a driver, encrypt it, run the
[build checks](/test/checks), and test it with [Harness](/cli/harness) and
[`fuzz`](/cli/fuzz).

## How it works

`driverforge login` uses the OAuth 2.0 device authorization grant: it shows a short
code, opens your browser to confirm it, and waits while you authorize; your
password is never entered into or seen by the CLI. Credentials are stored locally
and refreshed automatically.

## Commands

- [`driverforge login`](/cli/login): sign in to Driverforge
- [`driverforge logout`](/cli/logout): sign out and remove stored credentials
- [`driverforge whoami`](/cli/whoami): show the currently signed-in user
