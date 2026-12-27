---
sidebar_label: Overview
description: Agent skills teach a coding agent to build, deploy, exercise and validate a Control4 driver with the driverforge CLI.
---

# Agent skills

A coding agent with a terminal can run the `driverforge` CLI the way you do:
build the driver, deploy it to a controller, read what it reported, and fix
what went wrong. Agent skills teach it to do that well.

A skill is a set of instructions an agent loads when the task calls for it.
Skills follow the open [Agent Skills](https://agentskills.io) specification, so
any agent that supports them can use them. [Supported agents](/coding-agents/skills/agents)
lists where each one looks and which have been tested.

## How it works

Two parts work together:

1. **The CLI speaks to agents** - When an agent runs it, `driverforge` drops its
   prompts, writes structured output, and fails with stable error codes and
   exit statuses. The agent always knows what happened and what to do next.
2. **Skills teach the routine** - Having the commands isn't the same as knowing
   how to use them. A skill gives the agent the loop, the decision rules, and
   the habits that make a session productive: reading only the version it just
   deployed, waiting for a match instead of sleeping and retrying, and asking
   you to press a button only when it can't cause the action itself.

## Shipped with the CLI

The skills ship inside the `driverforge` CLI, so the version you install always
matches the CLI it describes. One command installs them, and another brings
them up to date after you upgrade the CLI:

```bash
driverforge skills install
driverforge skills update
```

The skills cover the routine. For anything they don't, point your agent at
[`llms.txt`](pathname:///llms.txt), the index of these docs as Markdown (see
[Docs your agent can read](/coding-agents/overview#docs-your-agent-can-read)).

## The skills

The `driverforge` CLI ships eight skills. Install them with
[`driverforge skills install`](/cli/skills#skills-install), and your agent
loads each one when the task calls for it. You can also ask for one by name:
"review this PR with c4-pr-review".

| Skill                                                          | Use it to                                                              | It runs                                                     |
| -------------------------------------------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------- |
| [`c4-controller`](/coding-agents/skills/c4-controller)         | Develop and debug a driver on a real controller, reading its telemetry | `deploy`, `call`, `set`, `state`, `scenario`, `events`, `logs`, `errors` |
| [`c4-unit-test`](/coding-agents/skills/c4-unit-test)           | Write and run fast unit tests, with Harness answering the C4 calls     | `harness install`, `busted`                                 |
| [`c4-proxy-validate`](/coding-agents/skills/c4-proxy-validate) | Check the driver against each proxy's spec and its oldest supported OS | `build --dry-run`, `fuzz`                                   |
| [`c4-review-driver`](/coding-agents/skills/c4-review-driver)   | Review a whole driver before a release                                 | `build --dry-run`, `fuzz`, the repo's tests and linters     |
| [`c4-pr-review`](/coding-agents/skills/c4-pr-review)           | Review one pull request and post findings on it                        | `build --dry-run`, `fuzz`, the repo's tests, `gh` or `glab` |
| [`c4-device-mock`](/coding-agents/skills/c4-device-mock) | Build a mock of the device or service the driver talks to | the mock, `scenario run` |
| [`c4-new-driver`](/coding-agents/skills/c4-new-driver) | Build a new driver from a spec to a green pull request | `new`, `build`, `fuzz`, `deploy`, `scenario run` |
| [`c4-field-debug`](/coding-agents/skills/c4-field-debug) | Fix an error reported in Anvil and confirm it on the next version | `get`, `replay`, `call`, `deploy`, `errors` |

The skills work together. `c4-proxy-validate` adds a unit test for each fix
with `c4-unit-test`, the reviews run the same checks the validation does, and
anything that depends on how a real controller behaves goes back to
`c4-controller`.

## When you'll want the MCP server too

The CLI reads errors, events and logs as well, but the
[MCP server](/coding-agents/mcp/overview) can also look up an error by the
reference shown in Anvil, list your projects, and work in an agent without a
terminal. Use both.

## Source

The skills live in the CLI's source, which is public at
[`driverforge/cli`](https://github.com/driverforge/cli).

## Next steps

- [`c4-controller`](/coding-agents/skills/c4-controller): the routine for
  working on a driver on a real controller, in detail
- [`driverforge skills`](/cli/skills): installing and updating skills, and
  Claude Code
- [Agent mode](/coding-agents/agent-mode): how the CLI behaves for an agent, its output,
  error codes and exit statuses
