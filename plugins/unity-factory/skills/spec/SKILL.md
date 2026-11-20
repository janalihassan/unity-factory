---
name: spec
description: Factory stage 1. Turn a GitHub Projects issue into a spec with acceptance criteria, alternate flows and edge cases, ready for a tech lead to approve. Use when starting any new feature, or when the user says "spec", "write a spec" or gives an issue to build.
argument-hint: <issue number>
model: opus
effort: high
---

# Factory stage 1: Spec (Opus, high effort)

Issue: `$ARGUMENTS`. If no issue number was given, ask for one. Every feature starts from a GitHub Projects issue; if none exists, help the user create it with `gh issue create` first.

## Steps

1. Read the issue: `gh issue view <n> --json number,title,body,labels,comments`.
2. Read `CLAUDE.md` and the code the feature touches, so questions are grounded in what exists.
3. Ask the user the questions the issue leaves open, a few at a time. Offer options with trade-offs where a choice is needed. If the `superpowers:brainstorming` skill is available, follow it for this step.
4. Create the branch `feat/<n>-<short-slug>` from `origin/dev`. If the repo has no `dev` branch, stop and tell the user to run `/unity-factory:bootstrap` first.
5. Write `docs/specs/<n>-<short-slug>.md` with the template below.
6. Run the edge-case loop below until a full pass adds nothing new.
7. If a real design choice was made, also write `docs/adr/<NNNN>-<slug>.md` (context, options, decision, consequences).
8. Commit the spec, push the branch, and notify this repo's tech leads on the issue. Get their mentions from the plugin's approval script (two folders up from this skill's base directory):
   `node "<this skill's base directory>/../../scripts/factory-approval.mjs" mentions`
   Then: `gh issue comment <n> --body "<mentions> Spec ready for gate 1: <link to the spec file on the branch>. Approve by adding the spec-approved label."`
9. Stop. Tell the user the next step is one of this repo's tech leads (listed in `.github/factory.yml`) adding `spec-approved`, then `/unity-factory:plan <n>`.

## Edge-case loop

Go through each pass and add what you find to the spec. Repeat until a full pass adds nothing:

1. Happy path, step by step.
2. Alternate flows: another role, entry point or device; a saved draft; a retry; a cancel and resume.
3. Error paths: what every validation, permission check and external call does when it fails.
4. Edge cases: empty, invalid, huge or duplicate input; limits and time zones; double submits and concurrent edits; offline, timeouts and partial failures; old data after a migration.
5. Game cases: pause, resume and the app going to the background mid-action; the Android back button; restart and returning to the menu mid-action (what must be cleared or reset); two events in the same frame (two hits, a hit and a pickup); a tap on a UI button that must not also act in the game; the slowest target device and frame rate; every screen size and notch from the project's platform profile; save data from an older version.
6. Challenge: argue against your own list as a hostile QA engineer would, and add what is missing.

## Spec template

```markdown
# <Feature name> (#<issue>)

## Problem
Who has the problem, and what happens today.

## Goal
What is true when this ships. One or two sentences.

## Out of scope
What this does not do.

## User flows
### Happy path
1. ...
### Alternate flows
- ...

## Acceptance criteria
- [ ] Given ..., when ..., then ...

## Edge cases and error paths
| Case | Expected behaviour |
| --- | --- |
| ... | ... |

## Open questions
- ...
```

Never write application code in this stage.
