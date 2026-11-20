#!/usr/bin/env bash
# Unity Factory formatter: keeps C# files free of trailing whitespace and ending in one newline.
# Fast and dependency-free; anything heavier belongs in review, not in a per-edit hook.
file="${1:-}"
case "$file" in
  *.cs) ;;
  *) exit 0 ;;
esac
[ -f "$file" ] || exit 0
sed -i -e 's/[ \t]*$//' "$file"
[ -n "$(tail -c1 "$file")" ] && printf '\n' >> "$file"
exit 0
