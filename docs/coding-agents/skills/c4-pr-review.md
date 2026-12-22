---
description: "The c4-pr-review agent skill: a coding agent's review of one pull request or merge request on a Control4 driver."
---

# c4-pr-review

A review of one pull request or merge request, from you or from a reviewer
agent in CI.

1. Checks out the head commit. The review applies to that commit only.
2. Re-runs the checks rather than trusting CI: `build --dry-run`, the repo's
   tests, `fuzz` and its linters.
3. Reads the diff against the repo's agent instructions, looking for code and
   docs that disagree, the same rule written twice, and behaviour no test
   covers.
4. Posts each finding on its line, labelled must-fix or nit, with the forge's
   own tool (`gh` on GitHub, `glab` on GitLab), and approves only the commit it
   checked.

On a re-review, it starts from its previous findings. In CI it needs the CLI
and the repo's test tools on the runner, but no controller. A fuzz failure
quotes the seed that reproduces it.
