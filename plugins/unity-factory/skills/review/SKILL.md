---
name: review
description: Factory stage 5. Review a built branch against its spec and plan for correctness, edge cases, security and simplicity, and fix what is found. Use after /unity-factory:build, or when the user says "review" with an issue number.
argument-hint: <issue number>
model: opus
effort: high
---

# Factory stage 5: Review (Opus, high effort)

Issue: `$ARGUMENTS`. If no issue number was given, ask for one.

## Steps

1. Check out `feat/<n>-<slug>`. Read the spec and plan in `docs/specs/` and `docs/plans/`.
2. Review the diff against the base branch through five lenses, most severe first:
   1. **Spec:** behaviour the spec requires that is missing or wrong.
   2. **Edge cases:** rows of the spec's edge-case table or alternate flows with no test, or a test that does not prove them.
   3. **Unity runtime:** allocations, `Find`/`GetComponent` or LINQ in `Update`; objects instantiated during play that should be pooled; events subscribed with no matching lifetime (static events not reset when a scene loads); physics bodies that can sleep through triggers; serialized fields renamed without re-entering their values; anything that breaks on the target platform from `unity-factory:unity-optimize`.
   4. **Standards:** run the checklist in `unity-factory:unity-standards` (structure, naming, events, UI screens, no comment noise, built-ins over hand-written code).
   5. **Simplicity and security:** run the `simplify` skill if it is available, otherwise look for duplication, dead code and needless abstraction; check for secrets (keystores, API keys) and unsafe save data handling.
   If the `code-review` skill is available, run it at `high` level as well.
3. List the findings for the user: file, line, failure scenario, fix.
4. Fix what the user agrees to fix, test-first, and run the checks again.
5. When nothing blocking remains, tell the user the next step is `/unity-factory:ship <n>`.

The Claude review that runs on the pull request in CI is a second, independent pass; this one happens before the PR exists so the PR starts clean.
