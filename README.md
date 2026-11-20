# Unity Factory

A Claude Code plugin that runs Unity projects through one production line: **spec → plan → build → review → ship → learn**, with approval gates, platform optimisation profiles and the Unity coding standards built in.

Pairs with [`unity-template`](https://github.com/janalihassan/unity-template), the Unity 6 project every new game starts from.

## Install

In Claude Code:

```
/plugin marketplace add janalihassan/unity-factory
/plugin install unity-factory@janalihassan
```

Projects created by the bootstrap carry `.claude/settings.json` that registers this marketplace and enables the plugin, so anyone opening the project is prompted to install it.

Requirements: Node 18+ (hooks and scripts), Git Bash on Windows, the `gh` CLI, the Unity CLI (`unity`) for Editor automation.

## Start a game

```
/unity-factory:bootstrap
```

It asks the game name, the GitHub owner (your account or an organisation), the target platforms and slowest device, 2D or 3D, orientation, input, the tech lead(s) and backup approvers, and whether to use a staging branch. It then creates the repo from `unity-template`, sets up `dev`/`main`(/`staging`), applies the matching optimisation profile in the Editor, and opens one PR with the factory files.

## The line

| Stage | Command | Model | Output | Gate |
| --- | --- | --- | --- | --- |
| Spec | `/unity-factory:spec <issue>` | Opus | `docs/specs/<n>-<slug>.md` | a tech lead adds `spec-approved` |
| Plan | `/unity-factory:plan <issue>` | Opus | `docs/plans/<n>-<slug>.md` | a tech lead adds `plan-approved` |
| Build + Verify | `/unity-factory:build <issue>` | Sonnet | EditMode tests first, Editor changes via CLI, Play-mode checks | |
| Review | `/unity-factory:review <issue>` | Opus | findings, fixes | |
| Ship | `/unity-factory:ship <issue>` | Sonnet | PR into `dev` with the Factory block | a person approves the merge |
| Learn | `/unity-factory:learn <pr>` | Haiku | retro + `CLAUDE.md`/skill updates | |

Small fixes (50 changed lines or fewer) take the **fast lane**: a `fix/<issue>-<slug>` branch and the `fast-lane` label. Anything else that skips the line is an **override** (`/unity-factory:override <pr>`), with written reasoning, a logged issue and an approver other than the author.

## Approvers

`.github/factory.yml` in each project:

```yaml
tech_leads:
  - lead-username
backup_approvers:
  - backup-username
gated_paths: [Assets/**]
```

Approvals are read from `dev`, so a branch cannot name its own approver. Fallback approvers: the org's admins for an organisation repo, the owner for a personal repo (on a solo repo the owner may approve their own override, since GitHub never lets authors approve their own PRs).

## Hooks

| Hook | What it does |
| --- | --- |
| prompt gate | In a factory repo, sends feature requests to `/unity-factory:spec` before any code. |
| code gate | On `feat/<issue>-<slug>`, blocks edits under `gated_paths` until the issue has both approval labels. Fails open offline. |
| guard | Blocks reading secrets and keystores, force-pushing shared branches, admin merges, and deleting `Assets`, `Packages` or `ProjectSettings`. |
| repo hooks | Runs the project's `.claude/hooks/format.sh` after edits and `fast-tests.sh` (EditMode tests through the open Editor) before finishing. |

## Unity skills

| Skill | Covers |
| --- | --- |
| `unity-standards` | Project structure, code style, managers and events, input, per-screen UI, ScriptableObjects, saving, object pooling, scene `Loader`, audio, physics, review checklist. |
| `unity-optimize` | Common rules plus Mobile 2D, Mobile 3D, PC/console 3D and WebGL profiles, and how to measure. |
| `unity-editor-drive` | Driving the Editor through the Unity CLI and Pipeline package, Play-mode verification, Editor pitfalls. |
| `unity-assets` | Bringing in sprite, audio and font packs: trimming, import settings, pivots, 9-slice, TMP fonts, audio clean-up. |
| `unity-android-build` | Android settings, APK/AAB builds, first Gradle build on slow networks, sharing a project. |

## Development

```
node --test plugins/unity-factory/tests/factory.test.mjs
```

The approval and gate logic is adapted from a team software-factory workflow and ported to Node so it runs anywhere Claude Code does.
