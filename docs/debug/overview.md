---
description: "Reading what a Control4 driver did: the events, logs and errors the Driverforge SDK records, and where to read them, in Anvil, the CLI or your coding agent."
---

# Overview

Once a driver is running on a controller, Driverforge shows you what it is doing.
The [Driverforge SDK](/get-started/sdk) inside the driver automatically
captures logs, events and errors, and you read them back in Anvil, from the
CLI, or through your coding agent. Together,
what a driver reports is its **telemetry**.

## Events, logs and errors

- **[Events](/debug/events):** every call Control4 makes into your driver,
  such as `ExecuteCommand`, `OnPropertyChanged` or `ReceivedFromProxy`, with
  the arguments it passed, how long your handler took, and whether it
  succeeded. The SDK records these by itself, with no code from you.
- **[Logs](/debug/logs):** what your driver logs, kept across driver reloads
  and Composer refreshes. A line logged inside a handler links to that event.
- **[Errors](/debug/errors):** every error your driver throws, with its stack
  trace, [grouped](/debug/error-grouping) so the same failure shows once with a
  count. [Source maps](/debug/source-maps) point a stack trace at your original
  files.

[Logs vs events](/debug/logs-vs-events) covers which to reach for when.

## Where to read them

- **In Anvil:** the [Events](/debug/events), [Logs](/debug/logs) and
  [Errors](/debug/errors) pages stream new entries as they arrive.
- **From the terminal:** [`driverforge events`](/cli/events),
  [`logs`](/cli/logs) and [`errors`](/cli/errors) read the same telemetry,
  follow it live, and can wait for a particular entry to arrive. Scope a read
  to the version you just deployed, and an entry from an older build never
  gets mistaken for one from yours.
- **Through a coding agent:** the Driverforge
  [skills](/coding-agents/skills/overview) teach an agent the debugging loop:
  deploy, trigger the behaviour, read what the driver did, then fix and go
  again. The agent reads telemetry through the CLI's
  [agent mode](/coding-agents/agent-mode) or the
  [MCP server](/coding-agents/mcp/overview).

## What the SDK records

[Automatic capture](/debug/automatic-capture) covers every standard Control4
handler. A few places can't be wrapped automatically, such as timer callbacks
and URL responses; [manual capture](/debug/manual-capture) covers those, and
[log forwarding](/debug/log-forwarding) sends your existing logger's output to
Anvil.

## When nothing arrives

Start with [Troubleshooting](/debug/troubleshooting). The most common causes
are a controller older than Control4 OS 3.3.1, and an agent that isn't
installed or signed in.
