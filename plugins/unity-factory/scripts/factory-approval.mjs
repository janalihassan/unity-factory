#!/usr/bin/env node
// Unity Factory: who may approve in this repo, and did they?
//
// Approvers for a repo are the union of:
//   - tech_leads and backup_approvers in .github/factory.yml on origin/dev
//     (read from dev, not the working tree, so a branch cannot name its own approver)
//   - the fallback: the org's admins for an organisation repo, the owner for a personal repo
//
// Usage (run from inside the repo; needs the gh CLI logged in):
//   factory-approval.mjs approvers                  list approvers; exit 1 if no leads are configured
//   factory-approval.mjs mentions                   "@lead1 @lead2" for the repo's tech leads
//   factory-approval.mjs check-label <issue> <label>
//       exit 0 if <label> is on the issue and was last added by an approver
//   factory-approval.mjs check-override <pr>
//       exit 0 if the PR has an approving review from an approver who is not its author
import { execFileSync } from "node:child_process";
import { CONFIG_PATH, parseConfig } from "./factory-config.mjs";

const CONFIG_REF = "origin/dev";

function run(cmd, args) {
  try {
    return { ok: true, out: execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }) };
  } catch (e) {
    return { ok: false, out: `${e.stderr || ""}${e.stdout || ""}`.trim() };
  }
}

function fail(message, code = 1) {
  console.log(message);
  process.exit(code);
}

// paginate=true: a list endpoint, every page. false: one object.
function ghJson(path, paginate = true) {
  const args = ["api", path, ...(paginate ? ["--paginate", "--jq", ".[] | tojson"] : [])];
  const res = run("gh", args);
  if (!res.ok) fail(`gh api ${path} failed: ${res.out}`);
  if (!paginate) return JSON.parse(res.out);
  return res.out.split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l));
}

function repo() {
  const res = run("gh", ["repo", "view", "--json", "nameWithOwner", "--jq", ".nameWithOwner"]);
  if (!res.ok) fail("Not in a GitHub repo (gh repo view failed).");
  return res.out.trim();
}

function loadConfig() {
  run("git", ["fetch", "-q", "origin", "dev"]);
  const res = run("git", ["show", `${CONFIG_REF}:${CONFIG_PATH}`]);
  return res.ok ? parseConfig(res.out) : null;
}

function fallbackApprovers(owner) {
  const account = ghJson(`users/${owner}`, false);
  if (account.type === "Organization") {
    return { isOrg: true, users: ghJson(`orgs/${owner}/members?role=admin&per_page=100`).map((m) => m.login) };
  }
  return { isOrg: false, users: [owner] };
}

const lower = (...lists) => new Set(lists.flat().map((u) => u.toLowerCase()));
const at = (users) => users.map((u) => `@${u}`).join(", ");

function main(argv) {
  const [cmd, a, b] = argv;
  if (!cmd) fail(USAGE, 2);

  const full = repo();
  const owner = full.split("/")[0];
  const cfg = loadConfig();
  const leads = cfg ? cfg.tech_leads : [];
  const backups = cfg ? cfg.backup_approvers : [];
  const { isOrg, users: fallback } = fallbackApprovers(owner);
  const allowed = lower(leads, backups, fallback);

  if (cmd === "approvers") {
    if (!leads.length) {
      console.log(`No tech_leads in ${CONFIG_PATH} on ${CONFIG_REF}. Run /unity-factory:bootstrap or add the file.`);
      fail(`Fallback approvers can still approve: ${fallback.join(", ")}`);
    }
    console.log(`tech_leads: ${leads.join(", ")}`);
    console.log(`backup_approvers: ${backups.join(", ") || "(none)"}`);
    console.log(`fallback (org admins or repo owner): ${fallback.join(", ")}`);
    return 0;
  }

  if (cmd === "mentions") {
    console.log((leads.length ? leads : fallback).map((u) => `@${u}`).join(" "));
    return 0;
  }

  if (cmd === "check-label" && a && b) {
    const issue = ghJson(`repos/${full}/issues/${a}`, false);
    const names = (issue.labels || []).map((l) => l.name);
    if (!names.includes(b)) fail(`#${a} does not carry '${b}'. One of these must add it: ${(leads.length ? leads : fallback).join(", ")}.`);
    const events = ghJson(`repos/${full}/issues/${a}/events?per_page=100`)
      .filter((e) => e.event === "labeled" && e.label && e.label.name === b);
    const last = events[events.length - 1];
    const who = last && last.actor ? last.actor.login : null;
    if (!who) fail(`Could not tell who added '${b}' to #${a}.`);
    if (!allowed.has(who.toLowerCase())) {
      fail(`'${b}' on #${a} was added by @${who}, who is not a tech lead, backup approver or fallback approver ` +
        `for this repo. Ask ${at(leads.length ? leads : fallback)} to remove and re-add it.`);
    }
    console.log(`'${b}' on #${a} was added by @${who}: approved.`);
    return 0;
  }

  if (cmd === "check-override" && a) {
    const pr = ghJson(`repos/${full}/pulls/${a}`, false);
    const author = pr.user.login.toLowerCase();
    const latest = {};
    for (const r of ghJson(`repos/${full}/pulls/${a}/reviews?per_page=100`)) {
      if (r.user && r.state !== "COMMENTED") latest[r.user.login] = r.state;
    }
    const ok = Object.entries(latest)
      .filter(([u, s]) => s === "APPROVED" && u.toLowerCase() !== author && allowed.has(u.toLowerCase()))
      .map(([u]) => u);
    if (!ok.length) {
      const pool = [...leads, ...backups].filter((u) => u.toLowerCase() !== author);
      // GitHub never lets authors approve their own PR, so a solo personal repo could never pass otherwise.
      if (!isOrg && !pool.length && author === owner.toLowerCase()) {
        console.log(`Override PR #${a}: solo personal repo, owner @${pr.user.login} is the only approver.`);
        return 0;
      }
      fail(`Override PR #${a} needs an approving review from an approver other than the author ` +
        `(@${pr.user.login}): ${at(pool.length ? pool : fallback)}.`);
    }
    console.log(`Override PR #${a} approved by @${ok[0]}.`);
    return 0;
  }

  fail(USAGE, 2);
}

const USAGE = `Usage:
  factory-approval.mjs approvers
  factory-approval.mjs mentions
  factory-approval.mjs check-label <issue> <label>
  factory-approval.mjs check-override <pr>`;

process.exit(main(process.argv.slice(2)) ?? 0);
