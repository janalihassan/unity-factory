---
name: learn
description: Factory stage 7. Write the retro for a merged PR or an incident and open a small PR that updates CLAUDE.md or skills with the lessons. Use after a factory PR merges, after an incident, or when the user says "retro" or "learn".
argument-hint: <merged PR number or incident issue number>
context: fork
background: false
model: haiku
effort: high
---

# Factory stage 7: Learn (Haiku, high effort)

Target: `$ARGUMENTS`. If it is empty, stop and report that a PR or issue number is required.

## Steps

1. Read the PR or issue with `gh pr view <n> --comments` or `gh issue view <n> --comments`, plus its spec and plan if they exist.
2. Find what went wrong or took longest: review findings, failed checks, reverted commits, questions asked twice, an incident's root cause.
3. Write a retro of at most ten lines as a comment on the PR or issue: what happened, why, and what changes.
4. For each lesson Claude could have used, propose a one-line rule for `CLAUDE.md` (or a change to a repo skill). Open a small PR into `dev` with those edits on a branch `learn/<n>` (from `origin/dev`), using the fast lane: add the `fast-lane` label and link the PR or issue in the factory block:

```markdown
## Factory
- Issue: #<n>
- Path: fast-lane
```

5. Report the retro and the PR link.
