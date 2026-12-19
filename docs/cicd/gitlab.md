---
sidebar_position: 4
description: Build and ship Control4 drivers from a GitLab CI/CD pipeline with the driverforge CLI.
---

# GitLab CI/CD

There's no dedicated GitLab integration (yet), but `driverforge` is a
self-contained native binary, so running it in a GitLab pipeline is a short
`before_script`: download a pinned release, verify its checksum, put it on
`PATH`. The template below is the same install the
[GitHub Action](/cicd/github-actions) and [Buildkite plugin](/cicd/buildkite)
perform, written out as plain `.gitlab-ci.yml`. See
[Installing the CLI](/cli/installation) for the release channel it pulls from.

:::tip[Want a first-class GitLab component?]
Tell us: vote for it on our [roadmap](https://driverforge.canny.io) and we'll
prioritise accordingly.
:::

## Template

Copy this into `.gitlab-ci.yml` at the root of your driver repository:

```yaml
variables:
  DRIVERFORGE_VERSION: '%%CLI_VERSION%%' # pin — a new release shouldn't change your build unannounced

.install-driverforge:
  image: alpine:3.20
  # Cache the binary per version so repeat pipelines don't re-download. Keep it
  # out of .driverforge/: a restored cache would overwrite the committed config.json.
  cache:
    key: driverforge-$DRIVERFORGE_VERSION
    paths:
      - .cache/driverforge-cli/
  before_script:
    - apk add --no-cache curl
    - |
      if [ ! -x .cache/driverforge-cli/driverforge ]; then
        base="https://releases.driverforge.com/driverforge-releases/driverforge-cli/v${DRIVERFORGE_VERSION}"
        archive="driverforge_${DRIVERFORGE_VERSION}_linux_amd64.tar.gz"
        mkdir -p .cache/driverforge-cli
        curl -fsSL -o ".cache/driverforge-cli/${archive}" "${base}/${archive}"
        curl -fsSL -o .cache/driverforge-cli/checksums.txt "${base}/checksums.txt"
        (cd .cache/driverforge-cli && grep " ${archive}$" checksums.txt | sha256sum -c -)
        tar -xzf ".cache/driverforge-cli/${archive}" -C .cache/driverforge-cli driverforge
        rm ".cache/driverforge-cli/${archive}" .cache/driverforge-cli/checksums.txt
      fi
    - export PATH="$PWD/.cache/driverforge-cli:$PATH"
    - driverforge --version

build-driver:
  extends: .install-driverforge
  script:
    - driverforge build --configuration release --warnings-as-errors
  artifacts:
    paths:
      - dist/*.c4z
```

Every push builds the driver and collects the `.c4z` as a job artifact. The
checksum line fails the job if the download doesn't match the published
`checksums.txt`, exactly like the other integrations.

## Fuzz the driver {#fuzz}

[`driverforge fuzz`](/cli/fuzz) runs the driver dozens of times at random
with its traffic broken on purpose. It needs Lua 5.1 and Harness on the runner, so
give it its own job. A project created with
`driverforge new --set ci=gitlab` already has one, with its unit tests, in
`.gitlab-ci.yml`:

```yaml
fuzz-driver:
  extends: .install-driverforge
  script:
    - apk add --no-cache lua5.1 lua5.1-dev luarocks5.1 build-base libzip-dev expat-dev openssl-dev git unzip
    - driverforge harness install
    - driverforge fuzz
```

Seeds are random on every run, as they are locally. A failure prints the seed
that reproduces it, so a red job is a bug to replay with
`driverforge fuzz --seed N`, not a flaky test. Proxy commands are sent only
when the CLI is signed in; on a runner without sign-in, fuzzing still runs your
`driver.xml` programming and breaks your driver's own traffic, and its output
says no proxy commands were sent.

## Release builds on tags

For a tagged release that owns the exact driver version, stamps it, encrypts,
and ships the artifact under the plain driver name (no `-release` suffix), add
a second job reusing the same install:

```yaml
release-driver:
  extends: .install-driverforge
  rules:
    - if: $CI_COMMIT_TAG
  script:
    # e.g. tag v1.2.0 -> <version> 120
    - driverforge build -c release --encrypt --no-suffix --version "$(echo "$CI_COMMIT_TAG" | tr -d 'v.')"
  artifacts:
    paths:
      - dist/*.c4z
```

`--version` is mutually exclusive with `--increment`; see
[Versioning](/cli/versioning) for the schemes and
[Build configuration](/cli/build-configuration) for per-configuration
defaults (`encrypt`/`suffix` in `.driverforge/config.json`), which let the
release job shrink to `driverforge build -c release --version …`.

## Notes

- **Fail on warnings.** `--warnings-as-errors` promotes build warnings (such as
  a `require` with no `Module` line in the squishy manifest) to failures before
  packaging, so a warned build can't produce the artifact. See
  [`driverforge build`](/cli/build#warnings).
- **Pin the version.** `DRIVERFORGE_VERSION` names an immutable release path.
  A `latest/manifest.json` pointer exists if you must track the newest release,
  but a pinned version keeps builds reproducible.
- **Architecture**: the template downloads `linux_amd64`, which matches
  GitLab.com shared runners. On self-hosted arm64 runners swap in
  `linux_arm64`; darwin archives exist for macOS runners too.
- **Driver not at the repo root?** Pass `--project-dir path/to/driver` to
  `driverforge build`; see [`driverforge build`](/cli/build) for the full
  option list.
- **Shipping** (`driverforge deploy` / `driverforge sync`) needs network reach to the
  target controller, which hosted CI runners won't have; those commands are
  for [dev-loop use](/cli/deploy), not pipelines.
