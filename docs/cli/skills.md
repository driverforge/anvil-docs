---
sidebar_position: 24
description: Install and update the agent skills that teach a coding agent the driverforge development cycle.
---

# skills

Agent skills teach a coding agent the `driverforge` development cycle: deploy
the driver, trigger it, then read its telemetry. They ship inside the CLI, so an
installed skill describes the CLI that installed it.

## skills list

```bash
driverforge skills list
```

Lists the skills this CLI ships:

| Skill               | What it teaches                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------------------------- |
| `c4-controller`     | Develop, test and debug a driver by deploying it and reading its Anvil telemetry                        |
| `c4-pr-review`      | Review one pull request: re-run the checks, read the change against the repo's rules, post findings     |
| `c4-proxy-validate` | Check a driver against the spec of every proxy it presents and its oldest supported OS, then fuzz it    |
| `c4-review-driver`  | Review a whole driver before release, with every finding labelled must-fix or nit                       |
| `c4-unit-test`      | Write and run unit tests with busted and [Harness](/cli/harness), which answers C4 calls with mocked replies |

[Available skills](/coding-agents/skills/available) covers the driver
development cycle that `c4-controller` teaches in depth.

## skills install

```bash
driverforge skills install [skill...] [options]
```

Installs the named skills, or all of them when you name none.

By default they go into `.agents/skills` at the root of the current Git
repository. Codex, GitHub Copilot, Gemini CLI, OpenCode and Cursor read skills
from there. Commit the directory, and everyone working on the driver gets the
same skills.

| Option     | Description                                                                          |
| ---------- | ------------------------------------------------------------------------------------ |
| `--global` | Install for the current user, into `~/.agents/skills`, for every project            |
| `--path`   | Install into this directory instead                                                  |
| `--force`  | Replace a directory of the same name that `driverforge` didn't write                 |

Installing again replaces a copy `driverforge` wrote earlier. A directory of the
same name that `driverforge` didn't write is left alone unless you pass
`--force`.

### Claude Code

Claude Code reads skills only from `.claude/skills`. When a `.claude` directory
already exists at the same root (the repository, or `~` with `--global`), each
skill is also linked there, with a relative symlink to its `.agents` copy:

```text
.claude/skills/<name>  ->  ../../.agents/skills/<name>
```

`driverforge` never creates `.claude`, so create it first if you use Claude
Code. `--path` installs aren't linked.

## skills update

```bash
driverforge skills update [skill...] [options]
```

Run it after you [upgrade the CLI](/cli/upgrading). It updates the skills
`driverforge` installed, or only the ones you name, to the versions the CLI now
ships.

With no option it updates both standard locations: `.agents/skills` at the root
of the current Git repository, and `~/.agents/skills`.

| Option     | Description                                   |
| ---------- | --------------------------------------------- |
| `--global` | Update only the skills in `~/.agents/skills`  |
| `--path`   | Update only the skills in this directory      |

`update` keeps the [Claude Code](#claude-code) links in `.claude/skills` in
place.

## Examples

```bash
# Install every skill into the repository, for the whole team
driverforge skills install

# Install one skill for yourself, in every project
driverforge skills install c4-unit-test --global

# After upgrading driverforge
driverforge skills update
```

For the JSON these commands return under a coding agent, and the errors they
can fail with, see [Agents using the CLI](/coding-agents/skills/cli#installing-skills).

## Global flags

Every `driverforge` command also accepts these global flags: `--verbose`/`-v`, `--project-dir`, `--no-tui`, `--no-update-check`, and `--help`/`-h`. See the [overview](/cli/overview#global-flags) for details.
