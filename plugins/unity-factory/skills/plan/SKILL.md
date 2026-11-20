---
name: plan
description: Factory stage 2. Turn an approved spec into an ordered implementation plan where every edge case and alternate flow maps to a task and a test. Use after a spec has the spec-approved label, or when the user says "plan" with an issue number.
argument-hint: <issue number>
model: opus
effort: high
---

# Factory stage 2: Plan (Opus, high effort)

Issue: `$ARGUMENTS`. If no issue number was given, ask for one.

## Gate check (do this first)

Run the plugin's approval script (two folders up from this skill's base directory):

`node "<this skill's base directory>/../../scripts/factory-approval.mjs" check-label <n> spec-approved`

It passes only if `spec-approved` is on the issue and was added by one of this repo's tech leads or backup approvers (from `.github/factory.yml` on `dev`) or a fallback approver (org admins, or the owner of a personal repo). If it fails, stop and show the user its message. Do not plan an unapproved spec.

## Steps

1. Check out `feat/<n>-<slug>` and read `docs/specs/<n>-<slug>.md`.
2. Research the code the change touches. Plan mode is the right place for this; work read-only until the plan is written.
3. Run the edge-case loop again against the code you found: happy path, alternate flows, error paths, edge cases, then challenge the list. If you find a case the spec missed, add it to the spec's table and say so to the user, because it changes what gate 1 approved.
4. Write `docs/plans/<n>-<slug>.md` with the template below. If the `superpowers:writing-plans` skill is available, follow its task granularity.
5. Check the coverage table: every row of the spec's "Edge cases and error paths" table and every alternate flow must appear with a task and a test name. Fix gaps before going on.
6. Commit, push and notify this repo's tech leads on the issue (mentions from `factory-approval.mjs mentions`):
   `gh issue comment <n> --body "<mentions> Plan ready for gate 2: <link>. Approve by adding the plan-approved label."`
7. Stop. Tell the user the next step is one of this repo's tech leads adding `plan-approved`, then `/unity-factory:build <n>`.

## Plan template

```markdown
# Plan: <Feature name> (#<issue>)

Spec: docs/specs/<n>-<slug>.md

## Approach
Two or three sentences on how, and why this way.

## Tasks
1. **<task>** — files: `...` — test: `<test name>`
2. ...

## Coverage
| Spec case or flow | Task | Test |
| --- | --- | --- |
| ... | 1 | ... |

## Risks and rollback
- Migrations, feature flags, data backfills, and how to undo each.
```

Never write application code in this stage.
