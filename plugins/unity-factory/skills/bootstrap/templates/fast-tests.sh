#!/usr/bin/env bash
# Unity Factory fast tests: EditMode tests, only when C# under Assets/ changed against dev.
# Runs through the open Editor (seconds); the full suite runs in /unity-factory:build's Verify step.
set -u
cd "$(git rev-parse --show-toplevel)" || exit 0

changed="$( {
  git diff --name-only origin/dev...HEAD 2>/dev/null
  git diff --name-only HEAD
  git ls-files --others --exclude-standard
} | grep -E '^Assets/.*\.cs$')"
[ -z "$changed" ] && exit 0

if ! ls Assets/_Project/Tests/EditMode/*.cs >/dev/null 2>&1; then
  echo "no tests yet"
  exit 0
fi

if ! command -v unity >/dev/null 2>&1; then
  echo "Unity CLI not installed; EditMode tests skipped"
  exit 0
fi

if ! unity status --project-path . --format json 2>/dev/null | grep -q '"state": *"ready"'; then
  echo "Unity Editor not reachable (closed, compiling, or no Pipeline package); EditMode tests skipped"
  exit 0
fi

out="$(unity command test run --mode editor --result-only --timeout 300 --project-path . 2>&1)"
if printf '%s' "$out" | grep -q '"status": *"Failed"'; then
  printf '%s\n' "$out" | grep -B2 -A4 '"Failed"' | head -40
  exit 1
fi
exit 0
