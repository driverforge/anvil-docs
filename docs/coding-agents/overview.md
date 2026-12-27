---
sidebar_position: 1
description: Give Claude Code, Cursor and other coding agents Driverforge's agent skills, the driverforge CLI and your drivers' Anvil telemetry.
---

# Overview

Coding agents such as Claude Code, Cursor, Gemini CLI and Codex can work on a
Control4 driver the way you do: change the code, deploy it, trigger it, read
what it reported, and fix what went wrong. Driverforge gives them three things:

- **[Agent skills](/coding-agents/skills/overview)**: a library of skills that
  teach the agent how Control4 driver work is done: the deploy, trigger and
  read loop, writing unit tests under Harness, checking a driver against its
  proxy and fuzzing it, and reviewing a driver or a pull request. They ship
  with the CLI: `driverforge skills install`.
- **The CLI's [agent mode](/coding-agents/agent-mode)**: when an agent runs
  `driverforge`, the CLI drops its prompts and prints structured output with
  stable error codes, so the agent can build, deploy and read telemetry
  itself.
- **The [MCP server](/coding-agents/mcp/overview)**: connects the agent to
  Anvil, so it can read your projects' errors, events and logs, even without
  a terminal.

## What an agent can do

With the skills installed, you can hand your agent whole jobs:

- "Build a driver for this pool pump. Its API is documented at …"
  ([Build a driver with a coding agent](/get-started/build-with-an-agent) walks
  through it.)
- "Set up Driverforge in this driver."
- "Find out what the pump's status endpoint really returns, then parse it."
- "Add a unit test for the retry, and fix the bug it finds."
- "Check this driver against the lock proxy and fuzz it before the release."
- "Review this pull request."
- "Look into POOLPUMP-4F2A9C1B and fix it."

The agent works from what the driver actually did on the controller, not from
your description of it. [Agent skills](/coding-agents/skills/overview#the-skills)
lists each skill and what it does.

## Skills, CLI or MCP server?

Use all three: the skills are what the agent knows, and the CLI and the MCP
server are how it acts. The CLI and the MCP server overlap on reading
telemetry, but each does something the other can't:

|                                                 | MCP server | CLI |
| ----------------------------------------------- | ---------- | --- |
| Read errors, events and logs                    | Yes        | Yes |
| Scope reads to a device and driver version      | Yes        | Yes |
| Wait for an entry after an action               | Yes        | Yes |
| Look up an error by its reference               | Yes        | No  |
| List your projects and fetch setup instructions | Yes        | No  |
| Workflow prompts (diagnose, observe, verify)    | Yes        | No  |
| Set up the SDK in a driver                      | No         | Yes |
| Build, test and deploy a driver                 | No         | Yes |
| Needs a terminal                                | No         | Yes |

An agent with only the MCP server can diagnose a problem; one with the CLI and
the skills can also ship the fix and confirm it worked.

## Docs your agent can read

Every page of these docs is also served as Markdown, at its own URL with `.md`
on the end: [`/cli/init.md`](pathname:///cli/init.md) for the
[`init` command](/cli/init), for example. The **Copy page** menu beside each
page's title copies that Markdown, opens it, or hands it to Claude or ChatGPT.

To point an agent at the docs as a whole, give it
[`llms.txt`](pathname:///llms.txt), an index of every page with a one-line
summary and a link to its Markdown. The agent reads the index, then fetches
only the pages it needs.

[`llms-full.txt`](pathname:///llms-full.txt) holds every page in one file. It's
meant for tools that index documentation; it's too large for many agents to
load in one go, so prefer `llms.txt` when you're giving an agent the docs
directly.
