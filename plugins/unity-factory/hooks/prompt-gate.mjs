#!/usr/bin/env node
// Unity Factory prompt gate (UserPromptSubmit).
// In a repo on the factory line (it has .github/factory.yml), asks Claude to classify every
// message before acting, so a feature request goes to /unity-factory:spec instead of straight
// into code. Slash commands pass untouched. Never blocks a prompt.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { git, readStdinJson } from "../scripts/factory-config.mjs";

const RULE = `Unity Factory gate. Classify the user's message before doing anything else.
- Feature request (new gameplay, a new or changed screen, setting, flow, level or content; anything a player would see as new): do NOT plan or write code. Invoke the unity-factory:spec skill with the Skill tool first; if there is no issue yet, that skill helps create one. Say in one line that you are doing this.
- Bug fix of 50 changed lines or fewer: fast lane. Work on a fix/<issue>-<slug> branch from dev, keep it to 50 changed lines or fewer, and open the PR into dev with the fast-lane label and the issue in the Factory block.
- Refactor, performance, chore, test, build or style change: the factory has no workflow for these yet. Tell the user so before starting; unless they decide otherwise, the PR goes through the override path (/unity-factory:override).
- Question, investigation, docs-only change, or a message about work already in the factory (a spec, plan, build, review or ship in progress): answer or continue as usual.
Only the user can waive the factory, in this conversation, by saying to skip it for this task. Then the PR is filed as an override (/unity-factory:override).
Whatever the path, Unity C# follows the unity-factory:unity-standards skill.`;

const data = readStdinJson();
if (!data || String(data.prompt || "").trimStart().startsWith("/")) process.exit(0);
const root = git(data.cwd || process.cwd(), "rev-parse", "--show-toplevel");
if (!root || !existsSync(join(root, ".github", "factory.yml"))) process.exit(0);
console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext: RULE } }));
