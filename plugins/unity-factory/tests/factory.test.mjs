// Run: node --test plugins/unity-factory/tests/factory.test.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { isGated, parseConfig } from "../scripts/factory-config.mjs";

const hooks = join(dirname(fileURLToPath(import.meta.url)), "..", "hooks");

function guard(input) {
  const out = execFileSync("node", [join(hooks, "guard.mjs")], { input: JSON.stringify(input), encoding: "utf8" });
  return out.includes('"deny"');
}

test("parseConfig reads block and inline lists and strips @", () => {
  const cfg = parseConfig(`tech_leads:\n  - "@lead"\nbackup_approvers: [a, '@b']\n# comment\ngated_paths: [Assets/**]\nother: x`);
  assert.deepEqual(cfg.tech_leads, ["lead"]);
  assert.deepEqual(cfg.backup_approvers, ["a", "b"]);
  assert.deepEqual(cfg.gated_paths, ["Assets/**"]);
});

test("isGated uses gated_paths when set, the default otherwise", () => {
  const unity = { gated_paths: ["Assets/**"] };
  assert.equal(isGated("Assets/_Project/Scripts/Player.cs", unity), true);
  assert.equal(isGated("Assets\\_Project\\Scripts\\Player.cs", unity), true);
  assert.equal(isGated("docs/specs/1-x.md", unity), false);
  assert.equal(isGated("ProjectSettings/TagManager.asset", unity), false);
  assert.equal(isGated("src/app.ts", {}), true);
  assert.equal(isGated("README.md", {}), false);
  assert.equal(isGated(".claude/settings.json", {}), false);
});

test("guard blocks secrets, keystores, force pushes and Unity folder deletes", () => {
  assert.equal(guard({ tool_name: "Read", tool_input: { file_path: "D:\\proj\\.env" } }), true);
  assert.equal(guard({ tool_name: "Read", tool_input: { file_path: "/p/user.keystore" } }), true);
  assert.equal(guard({ tool_name: "Bash", tool_input: { command: "cat release.keystore" } }), true);
  assert.equal(guard({ tool_name: "Bash", tool_input: { command: "git push --force origin dev" } }), true);
  assert.equal(guard({ tool_name: "Bash", tool_input: { command: "rm -rf Assets" } }), true);
  assert.equal(guard({ tool_name: "Bash", tool_input: { command: "rm -rf ./ProjectSettings/" } }), true);
});

test("guard lets normal work through", () => {
  assert.equal(guard({ tool_name: "Read", tool_input: { file_path: "/p/.env.example" } }), false);
  assert.equal(guard({ tool_name: "Bash", tool_input: { command: "git push origin feat/3-loading" } }), false);
  assert.equal(guard({ tool_name: "Bash", tool_input: { command: "rm -rf Library Temp" } }), false);
  assert.equal(guard({ tool_name: "Edit", tool_input: { file_path: "Assets/_Project/Scripts/Player.cs" } }), false);
});
