#!/usr/bin/env node
// Unity Factory guard (PreToolUse).
// Blocks reading or writing secrets (including Android keystores) and commands that can
// damage shared branches. Any other call passes through to the normal permission flow.
import { readStdinJson } from "../scripts/factory-config.mjs";

const SECRET_PATH = new RegExp(
  "(^|[/\\\\])(" +
    "\\.env(\\.[\\w.-]+)?" +
    "|id_(rsa|ed25519|ecdsa|dsa)" +
    "|[^/\\\\]*\\.(pem|p12|pfx|key|keystore|jks)" +
    "|credentials\\.json" +
    "|[^/\\\\]*service[-_]?account[^/\\\\]*\\.json" +
    ")$",
);
const SAFE_ENV = /\.env\.(example|sample|template|dist)$/;

const READERS = "(cat|less|more|head|tail|bat|grep|egrep|rg|awk|sed|strings|xxd|od|base64|cp|scp|rsync)";
const SECRET_ARG = "[^|;&]*?(?<![\\w.-])(\\.env(?!\\.(example|sample|template|dist))(\\.[\\w.-]+)?|id_(rsa|ed25519|ecdsa|dsa)|[\\w./-]*\\.(pem|keystore|jks))(?![\\w.-])";
const SHARED_BRANCH = "\\b(main|master|dev|develop|staging|production|prod)\\b";

const BASH_RULES = [
  [new RegExp(`(^|[\\s;&|(])${READERS}\\s${SECRET_ARG}`), "reads a secrets file (.env, a private key or a keystore)"],
  [new RegExp(`\\bgit\\s+push\\b(?=.*(\\s--force\\b|\\s-f\\b|\\s--force-with-lease\\b|\\s\\+\\S))(?=.*${SHARED_BRANCH})`), "force-pushes a shared branch"],
  [/\bgh\s+pr\s+merge\b[^|;&]*--admin\b/, "merges with an admin bypass of branch rules"],
  [/\bgh\s+api\b(?=[^|;&]*rulesets)(?=[^|;&]*(-X|--method)[\s=]*(DELETE|PUT|PATCH)\b)/i, "changes or deletes a repository ruleset"],
  [/\brm\s+-[a-zA-Z]*[rR][a-zA-Z]*\s+(-[a-zA-Z]+\s+)*(\/|~|\$HOME)(\/?\*?)?(\s|$)/, "recursively deletes the root or home directory"],
  [/\brm\s+-[a-zA-Z]*[rR][a-zA-Z]*\s+(-[a-zA-Z]+\s+)*["']?(\.\/)?(Assets|ProjectSettings|Packages)\/?["']?(\s|$)/, "deletes a Unity project's Assets, ProjectSettings or Packages folder"],
];

function deny(reason) {
  console.log(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: `Unity Factory guard: this ${reason}. Ask a person to run it themselves if it is really needed.`,
    },
  }));
  process.exit(0);
}

const data = readStdinJson();
if (!data) process.exit(0);
const tool = data.tool_name || "";
const input = data.tool_input || {};

if (["Read", "Edit", "Write", "MultiEdit"].includes(tool)) {
  const path = String(input.file_path || "");
  if (SECRET_PATH.test(path) && !SAFE_ENV.test(path)) deny("touches a secrets file");
}

if (tool === "Bash" || tool === "PowerShell") {
  const command = String(input.command || "");
  for (const [pattern, reason] of BASH_RULES) {
    if (pattern.test(command)) deny(reason);
  }
}
process.exit(0);
