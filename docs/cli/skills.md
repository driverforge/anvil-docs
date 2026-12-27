---
sidebar_position: 24
description: Install and update the agent skills that teach a coding agent to develop, test and review Control4 drivers with driverforge.
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# skills

**Requires:** CLI v0.9.0 or later · **Plans:** [All plans](/platform/plans)

Teach your coding agent to work on Control4 drivers the way you would. A skill
is a set of instructions the agent loads when the task calls for it: how to
deploy a change and read what the driver reported, write unit tests, check the
driver against its proxies, or review a pull request. Install them once, commit
them, and every agent working on the driver follows the same routine.

The skills ship inside the CLI, so an installed skill always describes the CLI
that installed it. After you [upgrade the CLI](/get-started/staying-up-to-date), run
`driverforge skills update`.

## skills list

```bash
driverforge skills list
```

Lists the skills this CLI ships:

| Skill                                                          | Use it to                                                              |
| -------------------------------------------------------------- | ---------------------------------------------------------------------- |
| [`c4-controller`](/coding-agents/skills/c4-controller)         | Develop and debug a driver on a real controller, reading its telemetry |
| [`c4-unit-test`](/coding-agents/skills/c4-unit-test)           | Write and run fast unit tests, with Harness answering the C4 calls     |
| [`c4-proxy-validate`](/coding-agents/skills/c4-proxy-validate) | Check the driver against each proxy's spec and its oldest supported OS |
| [`c4-review-driver`](/coding-agents/skills/c4-review-driver)   | Review a whole driver before a release                                 |
| [`c4-pr-review`](/coding-agents/skills/c4-pr-review)           | Review one pull request and post findings on it                        |

[Agent skills](/coding-agents/skills/overview#the-skills) covers what each one
teaches.

## skills install

```bash
driverforge skills install [skill...] [options]
```

Installs the named skills, or all of them when you name none.

By default they go into `.agents/skills` at the root of the current Git
repository. Codex, GitHub Copilot, Gemini CLI and OpenCode read skills from
there; [Supported agents](/coding-agents/skills/agents) lists where each agent
looks and which have been tested. Commit the directory, and everyone working on
the driver gets the same skills.

| Option     | Description                                                                                                  |
| ---------- | ------------------------------------------------------------------------------------------------------------ |
| `--global` | Install for the current user, into `~/.agents/skills`, for every project                                     |
| `--path`   | Install into this directory instead, relative to the current directory                                       |
| `--force`  | Replace a directory of the same name that `driverforge` didn't write, or whatever is at the Claude Code link |

Installing again replaces a copy `driverforge` wrote earlier. A directory of the
same name that `driverforge` didn't write is left alone, and the install fails
with `skill_conflict`, unless you pass `--force`.

### Claude Code

Claude Code reads skills only from `.claude/skills`. When a `.claude` directory
already exists at the same root (the repository, or `~` with `--global`), each
skill is also linked there, with a relative symlink to its `.agents` copy:

```text
.claude/skills/<name>  ->  ../../.agents/skills/<name>
```

- **`.claude` is never created.** If you use Claude Code, create `.claude`
  before you install.
- **`--path` installs aren't linked.**
- **Something else at the link path** fails the install with `skill_conflict`.
  Pass `--force` to replace it with the link.

## skills update

```bash
driverforge skills update [skill...] [options]
```

Updates the skills `driverforge` installed, or only the ones you name, to the
versions this CLI ships. Run it after every CLI upgrade.

With no option it updates both standard locations: `.agents/skills` at the root
of the current Git repository, and `~/.agents/skills`.

| Option     | Description                                  |
| ---------- | -------------------------------------------- |
| `--global` | Update only the skills in `~/.agents/skills` |
| `--path`   | Update only the skills in this directory     |

`update` keeps the [Claude Code](#claude-code) links in place: a missing link is
created where `.claude` exists. Something else at a link path gets a warning and
is left alone; `update` never replaces it.

A skill the CLI has since renamed is replaced by its successor (an installed
`anvil-driver-dev-cycle` becomes `c4-controller`), and a copy you had edited is
saved beside it first. With no `driverforge`-installed skills in
the directories it searched, `update` fails with `skill_not_installed`.

## Output

<Tabs groupId="output">
<TabItem value="interactive" label="Interactive">

```text
✓ Installed c4-controller to /home/me/pool-pump/.agents/skills/c4-controller
✓ Linked .claude/skills/c4-controller for Claude Code
– c4-unit-test is up to date in /home/me/pool-pump/.agents/skills/c4-unit-test
```

</TabItem>
<TabItem value="structured" label="Structured">

`install` and `update` return one entry per skill. `action` is `installed`,
`updated`, `unchanged` or `replaced`. `linked` is the Claude Code link, present
whenever one applies, including when it already existed. `replaces` names a
renamed skill this one replaced.

stdout:

```json
{
  "cli_version": "1.3.0",
  "dir": "/home/me/pool-pump/.agents/skills",
  "skills": [
    {
      "name": "c4-controller",
      "path": "/home/me/pool-pump/.agents/skills/c4-controller",
      "action": "installed",
      "files": 10,
      "linked": ".claude/skills/c4-controller"
    }
  ]
}
```

`skills list` returns `cli_version` and `skills`, each with its `name` and
`description`.

</TabItem>
</Tabs>

| Error code            | Meaning                                                                         |
| --------------------- | ------------------------------------------------------------------------------- |
| `skill_not_found`     | No skill of that name ships with this CLI. `skills list` shows the ones that do |
| `skill_conflict`      | Something `driverforge` didn't write is in the way. See `--force`               |
| `skill_not_installed` | `update` found no skills installed by `driverforge`                             |

## Examples

```bash
# Install every skill into the repository, for the whole team
driverforge skills install

# Install one skill for yourself, in every project
driverforge skills install c4-unit-test --global

# After upgrading driverforge
driverforge skills update
```

## Global flags

Every `driverforge` command also accepts these global flags: `--verbose`/`-v`, `--project-dir`, `--no-tui`, `--no-update-check`, and `--help`/`-h`. See the [overview](/cli/overview#global-flags) for details.
