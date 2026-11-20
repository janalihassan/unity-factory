---
name: build
description: Factory stages 3 and 4. Implement an approved plan in a Unity project test-first, then verify it in Play mode. Use after a plan has the plan-approved label, or when the user says "build" with an issue number.
argument-hint: <issue number>
context: fork
background: false
model: sonnet
effort: high
---

# Factory stages 3 and 4: Build and Verify (Sonnet, high effort)

Issue: `$ARGUMENTS`. If it is empty, stop and report that an issue number is required.

## Gate check (do this first)

Run the plugin's approval script (two folders up from this skill's base directory):

`node "<this skill's base directory>/../../scripts/factory-approval.mjs" check-label <n> plan-approved`

It passes only if `plan-approved` is on the issue and was added by one of this repo's tech leads or backup approvers (from `.github/factory.yml` on `dev`) or a fallback approver (org admins, or the owner of a personal repo). If it fails, stop and report its message. Do not build an unapproved plan.

If you do not know this skill's base directory, locate the script with: `find "${CLAUDE_CONFIG_DIR:-$HOME/.claude}/plugins" -name factory-approval.mjs -path '*unity-factory*' | head -1`.

## Before writing code

Load `unity-factory:unity-standards` (code style and architecture) and, when the plan touches scenes, prefabs or settings, `unity-factory:unity-editor-drive`. Every script you write follows unity-standards.

## Build

1. Check out `feat/<n>-<slug>` and pull. Read `CLAUDE.md`, `docs/specs/<n>-<slug>.md` and `docs/plans/<n>-<slug>.md`.
2. For each task in the plan, in order:
   1. **Logic** (state, rules, maths, saving, difficulty): write the failing EditMode test the plan names, run it and confirm it fails for the right reason (a compile error for a missing member counts). Then write the smallest code that makes it pass.
   2. **Scene, prefab, UI or settings work**: make the change in the open Editor through the Unity CLI (`unity-factory:unity-editor-drive`), never by hand-editing `.unity`, `.prefab` or `.asset` YAML. Save the scene.
   3. Run the EditMode tests (`.claude/hooks/fast-tests.sh`, or the full command in `CLAUDE.md`) and check the Editor console for errors.
   4. Commit, following the repo's commit convention from `CLAUDE.md` (Conventional Commits). Reference the issue as `#<n>` in the body or footer.
3. If a task turns out wrong or incomplete, stop and report it. Do not add scope the spec did not approve.

## Verify

1. Run the full EditMode suite. All must pass, and the console must show no new errors or warnings from project code.
2. Enter Play mode and check every acceptance criterion and edge case from the spec, following the Play-mode loop in `unity-factory:unity-editor-drive`:
   - prove frames advance before trusting anything you observe;
   - drive the game through its real entry points (button `onClick`, the manager's public methods) and read state back;
   - capture the Game view for anything visual;
   - read state with active-only lookups; `GameObject.Find` with a path also returns inactive objects.
3. For anything performance-related, measure with the Profiler before and after and report the numbers (`unity-factory:unity-optimize`).
4. Leave Play mode, save, and push the branch.

## Report

Return: tasks done, tests added, checks run with results, Play-mode checks with captures, anything from the spec you could not verify, and the next step: `/unity-factory:review <n>`.
