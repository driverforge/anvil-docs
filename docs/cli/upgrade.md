---
sidebar_position: 21
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# upgrade

**Requires:** CLI v0.6.0 or later · **Plans:** [All plans](/platform/plans)

See, and interactively apply, everything upgradable in the current context:
the `driverforge` CLI itself, the [Anvil Agent](/get-started/anvil-agent) on the selected
controller, the [Driverforge SDK](/get-started/sdk) embedded in the current project,
and the Control4 definitions it pins.

## Usage

```bash
driverforge upgrade
```

## The picker

`driverforge upgrade` shows one row per component: **driverforge CLI**,
**Anvil Agent** (the [selected controller](/cli/device)), **Driverforge SDK** and
**Control4 definitions** (the current project). Each row shows current → latest versions and status. The CLI's version
check here is always live, never the daily cached answer behind the passive
[update notice](/get-started/staying-up-to-date#update-notices).

Available upgrades are selectable when their prerequisites are met. **Nothing is
pre-selected**: confirming the selection starts the upgrades. For SDK changes,
the CLI also offers an optional git branch and commit, as described below.

| Key | Action |
|-----|--------|
| `space` | Select / deselect a row |
| `enter` | Upgrade the selected rows |
| `r` | Open the highlighted row's release notes |
| `q` | Quit |

What confirming does, per row:

- **Anvil Agent**: upgrades the agent on the selected controller directly
  (download, SHA-256 verify, deploy under the installed filename, restart, and
  confirm it came back up via a health poll).
- **Driverforge SDK**: re-embeds the latest Driverforge SDK in the current project
  (`src/vendor/driverforge-sdk.lua`, and `.driverforge/config.json` is bumped to
  match). With a dirty git tree, the update remains visible but cannot be
  selected: commit or stash your changes, then re-run.
- **Control4 definitions**: pins the latest release in `.driverforge/config.json`
  as `definitionsVersion`. The definitions are the proxy rules and DriverWorks
  API versions the [driver checks](/test/checks) and [fuzzing](/cli/fuzz) use.
  Releases are dated, like `2026121501 (15 Dec 2026)`, and each one covers
  every Control4 OS, so a new release isn't for a new OS: it's a correction or
  a newly covered proxy. It can add warnings, which is why the project pins one.
- **driverforge CLI**: verifies and replaces the installed binary when its
  location is writable. The new version runs on your next command. If it cannot
  update itself, the CLI provides the upgrade command for your installation.

`r` on the SDK row opens that release's notes on GitHub
(`github.com/driverforge/control4-sdk/releases`).

:::note
An agent too old to report its installed filename can't self-upgrade. Update it
once in Composer Pro ([instructions](/get-started/install-the-agent#updating)); after that
`driverforge upgrade` can take over.
:::

## SDK branch and commit prompts

When an SDK upgrade will change files in a git repository with an existing
commit, it offers the same git workflow as [`init`](/cli/init):

1. **Create a git branch for these changes?** Accept to choose a branch name.
   The default is `driverforge-sdk-<version>`, for example `driverforge-sdk-0.9.2`.
   If that name already exists, the suggestion gets a numeric suffix such as
   `-2`. Decline to apply the update on your current branch without committing.
2. **Commit message** appears if you choose a branch. The default is
   `chore: update Driverforge SDK to <version>`. Accept or edit it to commit the
   update, or clear it to leave the changes uncommitted on the new branch.

If the SDK bundle and configuration already match the target release, the CLI
reports that there is nothing to update and skips both prompts. Projects outside
git, or without an initial commit, also skip the branch and commit prompts.

## Non-interactive behaviour

Piped, under `CI`, or with `--no-tui`, `driverforge upgrade` is report-only: it
prints the status table and never mutates. There is **no non-interactive way to
upgrade an agent**; this is deliberate. Upgrades act on a connected controller
and are always an interactive choice.

## Output

In a terminal the output is for reading. Under a [coding agent](/coding-agents/agent-mode), or with `DRIVERFORGE_OUTPUT=json`, the result is one JSON document on stdout and progress is one JSON object per line on stderr.

<Tabs groupId="output">
<TabItem value="interactive" label="Interactive">

```text
COMPONENT                   CURRENT   LATEST   STATUS
driverforge CLI             1.0.0     1.0.0    ✓ up to date
Anvil Agent (Living Room)   1.0.0     1.0.1    ⬆ update available  → driverforge upgrade
Driverforge SDK             1.0.0     1.0.0    ✓ up to date
```

</TabItem>
<TabItem value="structured" label="Structured">

The table is what prints when `upgrade` isn't attached to a terminal; in a terminal it's [the picker](#the-picker). Under a coding agent, `upgrade` only reports: it never shows the picker or applies an upgrade. A component's `status` is `up_to_date`, `update_available`, `blocked` (available, but `note` says why it can't be applied yet), `unknown` (couldn't check) or `not_applicable`.

stdout:

```json
{
  "components": [
    {
      "name": "driverforge CLI",
      "detail": null,
      "current": "1.0.0",
      "latest": "1.0.0",
      "status": "up_to_date",
      "note": "up to date",
      "command": null,
      "release_notes_url": null
    },
    {
      "name": "Anvil Agent",
      "detail": "Living Room",
      "current": "1.0.0",
      "latest": "1.0.1",
      "status": "update_available",
      "note": "update available",
      "command": "driverforge upgrade",
      "release_notes_url": null
    },
    {
      "name": "Driverforge SDK",
      "detail": null,
      "current": "1.0.0",
      "latest": "1.0.0",
      "status": "up_to_date",
      "note": "up to date",
      "command": null,
      "release_notes_url": null
    }
  ]
}
```

</TabItem>
</Tabs>


## Examples

```bash
driverforge upgrade
```

## Global flags

Every `driverforge` command also accepts these global flags: `--verbose`/`-v`, `--project-dir`, `--no-tui`, `--no-update-check`, and `--help`/`-h`. See the [overview](/cli/overview#global-flags) for details.
