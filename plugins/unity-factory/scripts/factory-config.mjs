// Shared helpers for the Unity Factory scripts and hooks: read .github/factory.yml and match paths.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const CONFIG_PATH = ".github/factory.yml";

// Used when a repo sets no gated_paths: everything except these is gated.
export const DEFAULT_UNGATED = ["docs/**", "**/*.md", ".github/**", ".claude/**"];

const KEYS = ["tech_leads", "backup_approvers", "gated_paths"];

// Tiny parser for the keys we use; accepts inline [a, b] or block "- a" lists.
export function parseConfig(text) {
  const out = { tech_leads: [], backup_approvers: [], gated_paths: [] };
  let current = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.split("#")[0].trimEnd();
    if (!line.trim()) continue;
    const key = line.match(/^([A-Za-z_]+)\s*:\s*(.*)$/);
    if (key && !/^[\s-]/.test(line)) {
      current = KEYS.includes(key[1]) ? key[1] : null;
      const rest = key[2].trim();
      if (current && rest.startsWith("[")) {
        for (const v of rest.replace(/^\[|\]$/g, "").split(",")) if (v.trim()) out[current].push(clean(v, current));
      } else if (current && rest) {
        out[current].push(clean(rest, current));
      }
      continue;
    }
    const item = line.match(/^\s*-\s*(.+)$/);
    if (item && current) out[current].push(clean(item[1], current));
  }
  return out;
}

function clean(value, key) {
  value = value.trim().replace(/^['"]|['"]$/g, "");
  return key === "gated_paths" ? value : value.replace(/^@/, "");
}

export function git(root, ...args) {
  try {
    return execFileSync("git", ["-C", root, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

// Config from a git ref (e.g. origin/dev) if given and present, else the working tree. null if absent.
export function readConfig(root, ref) {
  if (ref) {
    const text = git(root, "show", `${ref}:${CONFIG_PATH}`);
    if (text !== null) return parseConfig(text);
  }
  try {
    return parseConfig(readFileSync(join(root, CONFIG_PATH), "utf8"));
  } catch {
    return null;
  }
}

export function globToRegex(glob) {
  let out = "";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*") {
      if (glob[i + 1] === "*") {
        if (glob[i + 2] === "/") {
          out += "(?:.*/)?";
          i += 2;
        } else {
          out += ".*";
          i += 1;
        }
      } else {
        out += "[^/]*";
      }
    } else if (c === "?") {
      out += "[^/]";
    } else {
      out += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
    }
  }
  return new RegExp(`^${out}$`);
}

export function matchesAny(path, globs) {
  return globs.some((g) => globToRegex(g).test(path));
}

// True if the code gate protects this repo-relative path (forward slashes).
export function isGated(relPath, config) {
  const path = relPath.replace(/\\/g, "/");
  const gated = (config && config.gated_paths) || [];
  if (gated.length) return matchesAny(path, gated);
  return !matchesAny(path, DEFAULT_UNGATED);
}

export function readStdinJson() {
  try {
    return JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return null;
  }
}
