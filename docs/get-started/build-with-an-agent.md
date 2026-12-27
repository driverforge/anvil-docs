---
description: Why a coding agent builds better Control4 drivers with Driverforge, and how to have one build a driver from the device's documentation, tested against a mock and on your controller, and handed to you as a pull request.
---

# Build a driver with a coding agent

Give a coding agent the device's documentation and tell it what the driver
should do. With Driverforge, it builds the driver, runs it, watches what it
does, and fixes what's wrong, first against a mock of the device on your
machine and then on your development controller. You get a pull request with
its tests passing, and you're asked things only when the agent needs an
answer.

## Why an agent needs Driverforge

A coding agent can already write a Control4 driver: Lua, a `driver.xml`, the
proxy commands it has read about. What it can't do alone is find out whether
the driver works. It never sees the driver run, so its code is only checked
when you install it and try it yourself. Every bug it couldn't see becomes a
round trip through you: you install, you test, you describe what went wrong,
and the agent guesses at a fix.

Driverforge gives the agent what it needs to check its own work:

| Without Driverforge                                                                                                     | With Driverforge                                                                                                                                                                    |
| ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Uses Control4 APIs from memory, which can be wrong, out of date or not on your oldest OS.                               | Looks each API up in Snap One's DriverWorks documentation, synced daily, and is told whether it exists on the driver's [oldest OS](/coding-agents/mcp/tools#the-drivers-oldest-os). |
| Finds out it missed a proxy command, used an undefined name or wrote invalid XML when the driver fails on a controller. | Every build runs [driver checks](/test/checks) for proxy commands, OS compatibility, `driver.xml` and names, and an error stops the build before the driver reaches a controller.   |
| Can't run the code, so it's never exercised before you install it.                                                      | Runs [unit tests](/test/overview) on your machine with Harness standing in for the controller, and [fuzzes](/cli/fuzz) the driver with its network broken on purpose.               |
| Has no device to talk to unless you have one connected.                                                                 | Builds a [mock of the device](/test/device-mocks), including the failures in its documentation, and tests against it.                                                               |
| Hands you a package to install and asks you to press buttons and report back.                                           | [Deploys](/cli/deploy) to your controller in seconds and drives the driver itself with [`call`](/cli/call), [`set`](/cli/set) and [scenarios](/test/scenarios).                     |
| Learns what happened from your description.                                                                             | Reads the driver's [events](/debug/events), [logs](/debug/logs) and [errors](/debug/errors) from Anvil, scoped to the version it just deployed, with stack traces.                  |
| Decides for itself when the driver is done.                                                                             | Follows a fixed process: a check after every stage, and a review in a fresh session before the pull request.                                                                        |

The difference is the feedback loop. Without Driverforge, you are the agent's
only way to see the driver run. With it, the agent changes the code, builds,
tests, deploys, triggers and reads the result itself, as many times as it
takes. Problems are caught while the agent is still working, not after it
hands the driver to you. What reaches you has already run against the mock
and on your controller.

Three parts make this work:

- **The [agent skills](/coding-agents/skills/overview)** teach the agent the
  process and the habits: which stage comes next, how to tell it's done, and
  how to read only the telemetry from its own deploy.
- **The `driverforge` CLI** builds, checks, tests and deploys, and in
  [agent mode](/coding-agents/agent-mode) gives the agent structured results
  and stable error codes, so it always knows what happened.
- **The [MCP server](/coding-agents/mcp/overview)** gives it the DriverWorks
  documentation and your drivers' telemetry in Anvil.

## What you need

- A development controller on **Control4 OS 3.3.1 or newer**, with the
  [Anvil Agent installed](/get-started/install-the-agent) and signed in
- The [`driverforge` CLI](/get-started/install-the-cli), version 2.0.0 or newer
- A coding agent that runs commands in a terminal, such as Claude Code, Codex,
  Gemini CLI or Cursor. [Supported agents](/coding-agents/skills/agents) lists
  the ones that have been tested.
- The device's protocol or API documentation: a link, a PDF, or your own notes

## 1. Sign in and choose your controller

```bash
driverforge login
driverforge device select
```

The agent deploys to the controller you select here, and triggers and reads
the driver there.

## 2. Install the skills

```bash
driverforge skills install --global
```

This gives every project on your machine Driverforge's
[agent skills](/coding-agents/skills/overview), which teach an agent how
Control4 driver work is done. The agent loads each one when the task calls
for it. If you use Claude Code, they're also linked into `~/.claude/skills`,
where it looks for them.

After you upgrade the CLI, bring them up to date with
`driverforge skills update --global`. To share the same skills with everyone
working on a driver, [install them in its repository](/cli/skills) and commit
them.

## 3. Connect the MCP server

The [MCP server](/coding-agents/mcp/overview) lets the agent search Snap
One's DriverWorks documentation and read your drivers' telemetry in Anvil.
For Claude Code:

```bash
claude mcp add --scope user --transport http driverforge https://mcp.driverforge.com/mcp
```

[MCP server setup](/coding-agents/mcp/setup) has the command for other agents.
The agent asks you to sign in the first time it uses the server.

## 4. Brief the agent

Make a directory for the driver, start a Git repository in it, and start your
agent there:

```bash
mkdir pool-pump && cd pool-pump
git init
claude
```

Then tell it what to build. A good brief says:

- **Where the documentation is.** The agent works from it, so link the full
  reference rather than a summary.
- **What the driver is for.** What a homeowner should be able to see and do,
  and what matters most.
- **How it appears in Control4.** The proxies it presents, such as `light_v2`
  or `thermostatV2`. If no proxy fits, say so: the driver can still offer
  commands, variables and events for Control4 programming.
- **The oldest Control4 OS it must run on.**

For example:

> Build a Control4 driver for our pool pump controller. Its local REST API is
> documented at https://example.com/pump-api. Dealers should be able to see the
> pump's status and speed, start and stop it, change the speed and run the
> cleaning cycle from Control4 programming. There's no standard Control4 proxy
> for a pool pump, so expose the status and speed as variables and the controls
> as commands. It must run on OS 3.3.1 and later.

If something it needs is missing, the agent asks for all of it at once before
it starts.

## What the agent does

The agent works in stages, and doesn't start a stage until the one before it
has passed its check:

1. **Spec.** Lists every command, state and event the driver supports, each
   traced to the documentation.
2. **Mock.** Builds a [mock of the device](/test/device-mocks) that answers
   like the real one, and can be told to fail in the ways the documentation
   describes.
3. **Scaffold.** Creates the project with [`driverforge new`](/cli/new).
4. **Code and unit tests.** Writes the driver with
   [unit tests](/test/overview) under Harness, then checks it against each
   proxy's rules and [fuzzes](/cli/fuzz) it.
5. **On your controller.** Points the driver at the mock, deploys it, and runs
   a [scenario](/test/scenarios) for each flow in the spec. It triggers the
   driver itself with [`call`](/cli/call) and [`set`](/cli/set), so it only
   asks you to press something when it can't cause the action any other way.
6. **The real device**, if you have one: runs the main scenarios against it,
   and fixes the driver and the mock wherever they differ.
7. **Docs.** Writes the driver's documentation and changelog.
8. **Review.** Reviews the whole driver in a fresh session that hasn't seen
   the build, and fixes what it finds.
9. **Pull request.** Opens one, waits for CI to pass, lists the checks it
   couldn't do itself, and stops.

Each stage's check is something the agent can run, not a judgement it makes
about its own code. Progress is kept in `.agent/plan.md` in the repository, so you can stop
whenever you like: a new session picks up where the last one stopped. If a
stage's check fails three times in a row, the agent stops, writes down what it
tried, and asks you. [`c4-new-driver`](/coding-agents/skills/c4-new-driver)
covers the stages in more detail.

## Your part

- **Answer its questions** at the start, and any it can't settle from the
  documentation.
- **Keep your controller available** while it works on it.
- **Review the pull request**, do the manual checks it lists, and merge it.
  Approving and merging are always yours.

When the agent does something you'd rather it didn't, tell it. If you correct
it the same way twice, it offers to add the rule to the repository's agent
instructions, so later sessions follow it without being told.

## Next steps

- **Already have a driver?** Ask your agent to "set up Driverforge in this
  driver", or follow the [Quick start](/get-started/quick-start) yourself.
- See [what else an agent can do](/coding-agents/overview), from debugging a
  driver in the field to reviewing a pull request.
- Read how a driver is [tested](/test/overview), the same checks the agent
  runs.
