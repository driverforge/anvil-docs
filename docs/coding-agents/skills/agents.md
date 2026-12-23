---
description: 'Which coding agents read the skills driverforge installs, where each one looks, and which have been tested.'
---

# Supported agents

The skills follow the open [Agent Skills](https://agentskills.io) specification
and use nothing specific to one tool, so any agent that reads skills from where
[`driverforge skills install`](/cli/skills#skills-install)
writes them can use them.

## Where each agent looks

`driverforge skills install` writes the skills to `.agents/skills/` at the root
of the Git repository, or to `~/.agents/skills/` with `--global`. For Claude
Code, which reads only its own directory, it also links each skill into
`.claude/skills/` (see [Claude Code](/cli/skills#claude-code)).

| Agent          | Project skills                       | Your skills (`--global`)               | Tested  |
| -------------- | ------------------------------------ | -------------------------------------- | ------- |
| Claude Code    | `.claude/skills/`, linked by the CLI | `~/.claude/skills/`, linked by the CLI | Yes     |
| Codex          | `.agents/skills/`                    | `~/.agents/skills/`                    | Not yet |
| GitHub Copilot | `.agents/skills/`                    | `~/.agents/skills/`                    | Not yet |
| Gemini CLI     | `.agents/skills/`                    | `~/.agents/skills/`                    | Not yet |
| OpenCode       | `.agents/skills/`                    | `~/.agents/skills/`                    | Not yet |
| Cursor         | Unconfirmed                          | Unconfirmed                            | Not yet |

- **Tested** means we have run the skills end to end in that agent: it found
  them, loaded the right one for the task, and followed it with the CLI.
- **Not yet** means the agent's own documentation says it reads skills from
  that directory, but we haven't run the skills in it. They should work; if
  they don't, [tell us](mailto:support@driverforge.com).
- **Unconfirmed** means we couldn't confirm from the agent's documentation
  where it reads skills. If it doesn't find them, point it at the skill's
  `SKILL.md` yourself, or copy the skills to where it looks.

## Using another agent

An agent that isn't listed can use the skills if it reads `SKILL.md` files.
Install them to wherever it looks with `--path`:

```bash
driverforge skills install --path ./path/the/agent/reads
```

Skills installed with `--path` are never linked for Claude Code, and
[`driverforge skills update --path`](/cli/skills#skills-update)
keeps them up to date.

An agent that can't read skills at all can still use the CLI: its
[agent mode](/coding-agents/agent-mode) needs no skills, and
[`llms.txt`](pathname:///llms.txt) gives it these docs as Markdown.
