---
sidebar_position: 25
description: Render a driver template into a directory, for testing a template you're writing.
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# template

**Requires:** CLI v2.0.0 or later · **Plans:** [All plans](/platform/plans)

See exactly what your driver template produces, without creating an Anvil
project each time. `template render` fills in the template's placeholders
with the name and answers you give, and writes the files to a directory you can
read, diff and build. Change the template, render it again, and compare.

It's for writing and testing [templates](/develop/templates): the starting points
`driverforge new` creates drivers from. It renders the template the same way
[`new`](/cli/new) does, but stops there: no Anvil project, no SDK, no
`.driverforge` configuration, and no sign-in needed. To start a real driver,
use `new`.

## template render

```bash
driverforge template render <out> [options]
```

Renders a driver template into the directory `<out>`.

| Option            | Description                                                                                   |
| ----------------- | --------------------------------------------------------------------------------------------- |
| `--repo`          | The template repository, with an optional ref (default: `driverforge/control4-templates`)     |
| `--template`      | The template directory within the repository                                                  |
| `--set key=value` | Set a variable the template declares. Repeatable                                              |
| `--values`        | A JSON file of answers. `--set` takes precedence over it                                      |
| `--name`          | The project name used for the built-in variables (default: the name of the `<out>` directory) |

### `--repo`

| Form                                     | Example                                        |
| ---------------------------------------- | ---------------------------------------------- |
| GitHub `owner/repo`, with `@ref`         | `acme/driver-templates@v2`                     |
| GitHub URL, with `/tree/<ref>`           | `https://github.com/acme/driver-templates/tree/v2` |
| Any other git URL, with `#ref`           | `https://gitlab.com/acme/templates.git#v2`     |
|                                          | `ssh://git@git.acme.com/drivers/templates.git` |
|                                          | `git@bitbucket.org:acme/templates.git#main`    |
|                                          | `git://git.acme.com/templates.git`             |
|                                          | `file:///home/me/templates#my-branch`          |

A ref is a branch or tag. GitHub `owner/repo` and `https://github.com/...` forms
are downloaded as an archive. Every other git URL is cloned with `git`, using
your own git credentials, so it works for GitLab, Bitbucket, self-hosted
servers and private repositories.

### Variables

`--name` is the name the [built-in placeholders](/develop/templates#placeholders)
are derived from: `--name my-pool-pump` gives `${slug}` = `my-pool-pump`, `${id}` =
`my_pool_pump` and `${title}` = `My Pool Pump`.

`--set` and `--values` answer the variables the template's
[`template.json`](/develop/templates#templatejson) declares. A `--values` file
holds the same answers as JSON:

```json
{ "vendor": "Acme", "ci": "gitlab" }
```

## Output

<Tabs groupId="output">
<TabItem value="interactive" label="Interactive">

```text
Rendered 14 files into /home/me/scratch
```

</TabItem>
<TabItem value="structured" label="Structured">

`files` lists each rendered file, relative to `dir`.

stdout:

```json
{
  "dir": "/home/me/scratch",
  "files": ["driver.xml", "driver.lua", "..."]
}
```

</TabItem>
</Tabs>

## Examples

```bash
# Driverforge's template, into ./scratch
driverforge template render scratch

# Your template from a branch, with its answers in a file
driverforge template render scratch --repo https://gitlab.com/acme/templates.git#my-branch \
  --template thermostat --values answers.json

# Override one answer from the file
driverforge template render scratch --repo acme/driver-templates@v2 \
  --template thermostat --values answers.json --set vendor=Acme
```

Build the result with [`driverforge build`](/cli/build) to check the template
produces a working driver.

## Global flags

Every `driverforge` command also accepts these global flags: `--verbose`/`-v`, `--project-dir`, `--no-tui`, `--no-update-check`, and `--help`/`-h`. See the [overview](/cli/overview#global-flags) for details.
