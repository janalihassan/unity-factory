---
name: ship
description: Factory stage 6. Open the pull request for a reviewed branch with the factory block reviewers check, plus the release checklist. Use after /unity-factory:review, or when the user says "ship" or "open the PR" for a factory issue.
argument-hint: <issue number>
context: fork
background: false
model: sonnet
effort: high
---

# Factory stage 6: Ship (Sonnet, high effort)

Issue: `$ARGUMENTS`. If it is empty, stop and report that an issue number is required.

## Steps

1. Check out `feat/<n>-<slug>`, pull, and confirm the spec and plan files exist at `docs/specs/<n>-<slug>.md` and `docs/plans/<n>-<slug>.md`.
2. Check both gates with the plugin's approval script (two folders up from this skill's base directory). Both must pass; if either fails, stop and report its message:
   `node "<this skill's base directory>/../../scripts/factory-approval.mjs" check-label <n> spec-approved`
   `node "<this skill's base directory>/../../scripts/factory-approval.mjs" check-label <n> plan-approved`
   If you do not know this skill's base directory, locate the script with: `find "${CLAUDE_CONFIG_DIR:-$HOME/.claude}/plugins" -name factory-approval.mjs -path '*unity-factory*' | head -1`.
3. Run the full EditMode suite and check the Editor console shows no errors from project code. Stop and report if anything fails.
4. Push the branch.
5. Open the PR into `dev` with `gh pr create --base dev`. Never target `staging` or `main`: those only receive promotion PRs from `dev`. The body MUST start with this block, exactly, filled in: reviewers check it, and a later CI check will parse it:

```markdown
## Factory
- Issue: #<n>
- Spec: docs/specs/<n>-<slug>.md
- Plan: docs/plans/<n>-<slug>.md
- Path: factory

Closes #<n>

## What changed
<three to six bullets>

## How it was verified
<tests added, checks run, manual checks with screenshots or output>

## Release checklist
- [ ] Save data: <none, or which PlayerPrefs keys or save fields changed; a renamed key drops players' saved values>
- [ ] Serialized data: <none, or which renamed fields reset values in .asset/.prefab/.unity files and were re-entered>
- [ ] Scenes: <none, or scenes added to Build Profiles and the Loader enum>
- [ ] Assets: <none, or new sprites in a Sprite Atlas, import settings per unity-optimize>
- [ ] Target build: <platform and whether a build was made and run on a device>
- [ ] Performance: <not affected, or Profiler numbers before and after>
- [ ] Rollback: <how to undo this release>
```

6. Report the PR link. The next step belongs to people: a human reviewer approves the merge at gate 3.

Never merge the PR, never force-push to a shared branch and never deploy to production.
