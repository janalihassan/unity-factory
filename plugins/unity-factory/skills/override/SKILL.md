---
name: override
description: File a factory override on a pull request that did not come through the factory, with complete reasoning, a tech-lead approval and a logged record. Use only when the user explicitly asks to override the factory for a PR.
argument-hint: <PR number>
disable-model-invocation: true
model: opus
effort: high
---

# Factory override

PR: `$ARGUMENTS`. If no PR number was given, ask for one.

An override is an exception that a tech lead must approve and that is logged as an issue. Your job is to make the author's reasoning complete and honest, not to make the override easy.

## Steps

1. Read the PR: `gh pr view <n> --json title,body,author,files,labels`.
2. Ask the author, one at a time, and write down their answers in their words:
   1. Why could this not go through the factory? ("No time" is not a reason on its own: what made the deadline, and what did it cost to skip?)
   2. What was skipped: spec, plan, tests, Claude review?
   3. What is the risk and blast radius if this is wrong? Who and what does it affect?
   4. How was it tested?
   5. Which follow-up issue brings this work back onto the line? Create it with `gh issue create` if it does not exist.
3. The "why" answer must be at least 300 characters of real reasoning. If it is thinner, say what is missing and ask again.
4. Update the PR body so it contains this section, filled in, and keep the rest of the body:

```markdown
## Override (required when Path is override)
- Why the factory was not used: <answer>
- What was skipped (spec, plan, tests, Claude review): <answer>
- Risk and blast radius: <answer>
- How it was tested: <answer>
- Follow-up issue to bring it back onto the line: #<issue>
```

5. Add the label: `gh pr edit <n> --add-label factory-override`.
6. Log the override as its own issue, so it stays on record even if the PR body is edited later:
   ```bash
   gh issue create --title "Override: <PR title> (#<n>)" --label factory-override --body "<body>"
   ```
   The body: a link to the PR, the author, today's date, and the five answers exactly as written in the PR.
7. Comment on the PR with a link to that issue.
8. Request review from this repo's approvers. List them with the plugin's approval script (two folders up from this skill's base directory): `node "<this skill's base directory>/../../scripts/factory-approval.mjs" approvers`. Add every tech lead and backup approver except the author: `gh pr edit <n> --add-reviewer <username>`. If the author is the only lead and there is no backup: on an organisation repo add an org admin instead; on a solo personal repo there is nobody else, and `check-override` accepts the owner's own override.
9. Tell the author that an approver other than them must approve the PR before merge; `factory-approval.mjs check-override <n>` confirms it. Every override in this repo is listed by `gh issue list --label factory-override --state all`, for the retro.
