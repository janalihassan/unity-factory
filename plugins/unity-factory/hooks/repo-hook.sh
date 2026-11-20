#!/usr/bin/env bash
# Unity Factory: runs the repo's own hook scripts when the repo provides them.
#   format: PostToolUse on edits -> .claude/hooks/format.sh <file>   (never blocks)
#   stop:   Stop                 -> .claude/hooks/fast-tests.sh      (blocks finishing while tests fail)
set -u

mode="${1:-}"
input="$(cat)"
root="$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0

field() {
  printf '%s' "$input" | node -e '
let s = "";
process.stdin.on("data", (d) => (s += d)).on("end", () => {
  let v;
  try { v = JSON.parse(s); } catch { v = {}; }
  for (const k of process.argv[1].split(".")) v = v && typeof v === "object" ? v[k] : "";
  process.stdout.write(v === undefined || v === null ? "" : String(v));
});' "$1"
}

case "$mode" in
  format)
    script="$root/.claude/hooks/format.sh"
    [ -f "$script" ] || exit 0
    file="$(field tool_input.file_path)"
    [ -n "$file" ] && [ -f "$file" ] || exit 0
    bash "$script" "$file" >&2 || true
    exit 0
    ;;
  stop)
    [ "$(field stop_hook_active)" = "true" ] && exit 0
    script="$root/.claude/hooks/fast-tests.sh"
    [ -f "$script" ] || exit 0
    # Only when code changed: tracked changes outside docs/ and *.md, or new untracked code files.
    changed="$(git -C "$root" diff --name-only HEAD -- . ':(exclude)docs/**' ':(exclude)*.md' 2>/dev/null)"
    untracked="$(git -C "$root" ls-files --others --exclude-standard -- . ':(exclude)docs/**' ':(exclude)*.md' 2>/dev/null)"
    [ -z "$changed$untracked" ] && exit 0
    if ! out="$(cd "$root" && bash "$script" 2>&1)"; then
      printf 'Unity Factory: fast tests fail. Fix them before finishing.\n%s\n' "$(printf '%s' "$out" | tail -n 40)" >&2
      exit 2
    fi
    exit 0
    ;;
esac
exit 0
