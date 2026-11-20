#!/usr/bin/env node
// Unity Factory code gate (PreToolUse on Edit|Write|MultiEdit).
//
// On a feat/<issue>-<slug> branch of a factory repo, code stays locked until the issue carries
// both spec-approved and plan-approved. A feat/* branch that names no issue is locked too.
// Which paths count as code comes from gated_paths in .github/factory.yml (Unity projects use
// Assets/**); by default everything except docs/, *.md, .github/ and .claude/.
//
// Not gated, by decision: fix/* and every other branch. Fails open when git or gh cannot
// answer, so offline work is never stuck; reviewers are the backstop.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { git, isGated, readConfig, readStdinJson } from "../scripts/factory-config.mjs";

const CACHE_SECONDS = 120;

function deny(reason) {
  console.log(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: `Unity Factory gate: ${reason}`,
    },
  }));
  process.exit(0);
}

// Label names on the issue, cached briefly; null if gh cannot answer.
function issueLabels(root, issue) {
  const key = createHash("sha1").update(`${root}#${issue}`).digest("hex").slice(0, 16);
  const cacheDir = process.env.CLAUDE_PLUGIN_DATA || tmpdir();
  const cache = join(cacheDir, `factory-gate-${key}.json`);
  try {
    if ((Date.now() - statSync(cache).mtimeMs) / 1000 < CACHE_SECONDS) return JSON.parse(readFileSync(cache, "utf8"));
  } catch {}
  let labels;
  try {
    const out = execFileSync("gh", ["issue", "view", String(issue), "--json", "labels", "--jq", "[.labels[].name]"],
      { cwd: root, encoding: "utf8", timeout: 8000, stdio: ["ignore", "pipe", "ignore"] });
    labels = JSON.parse(out || "[]");
  } catch {
    return null;
  }
  try {
    mkdirSync(cacheDir, { recursive: true });
    writeFileSync(cache, JSON.stringify(labels));
  } catch {}
  return labels;
}

const data = readStdinJson();
const filePath = data && data.tool_input && data.tool_input.file_path;
if (!filePath) process.exit(0);

const cwd = data.cwd || process.cwd();
let path = isAbsolute(filePath) ? filePath : resolve(cwd, filePath);
let probe = dirname(path);
while (probe && !existsSync(probe) && dirname(probe) !== probe) probe = dirname(probe);
const top = git(probe, "rev-parse", "--show-toplevel");
if (!top) process.exit(0);

// git may report a resolved root (symlinks, drive-letter case); resolve the file the same way.
const root = realpathSync(top);
path = join(realpathSync(probe), relative(probe, path));
const config = readConfig(root, "origin/dev");
if (!config) process.exit(0);
const rel = relative(root, path);
if (rel.startsWith("..") || !isGated(rel, config)) process.exit(0);

const branch = git(root, "rev-parse", "--abbrev-ref", "HEAD") || "";
if (!branch.startsWith("feat/")) process.exit(0);
const match = branch.match(/^feat\/(\d+)-/);
if (!match) {
  deny(`branch '${branch}' names no issue. Run /unity-factory:spec <issue>, which creates feat/<issue>-<slug>, ` +
    "or ask the user to waive the factory for this task (the PR is then an override).");
}
const issue = match[1];
const labels = issueLabels(root, issue);
if (labels === null) process.exit(0);
if (!labels.includes("spec-approved")) {
  deny(`issue #${issue} has no spec-approved label, so the spec is not approved. Do not edit ${rel} yet; ` +
    `finish /unity-factory:spec ${issue} and wait for a tech lead from .github/factory.yml.`);
}
if (!labels.includes("plan-approved")) {
  deny(`issue #${issue} has spec-approved but no plan-approved label. Run /unity-factory:plan ${issue} and wait ` +
    `for a tech lead to approve it before editing ${rel}.`);
}
