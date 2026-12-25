#!/usr/bin/env bash
# Copies rules/*.md into <target>/.claude/rules.
#
#   scripts/install-rules.sh [--target <directory>] [--dry-run]
#
# --target   where the .claude folder lives. Default: the current directory.
#            Use your home directory to install for every project.
# --dry-run  print what would happen and change nothing.
#
# It never overwrites silently: a file that exists and differs is first kept
# as <name>.bak-<timestamp>.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SOURCE_DIR="$(cd "$SCRIPT_DIR/../rules" && pwd)"
TARGET="$PWD"
IS_DRY_RUN=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --target)
      [[ $# -ge 2 ]] || { echo "error: --target needs a directory" >&2; exit 2; }
      TARGET="$2"
      shift 2
      ;;
    --dry-run)
      IS_DRY_RUN=true
      shift
      ;;
    -h|--help)
      sed -n '2,11p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *)
      echo "error: unknown argument: $1" >&2
      exit 2
      ;;
  esac
done

[[ -d "$TARGET" ]] || { echo "error: target is not a directory: $TARGET" >&2; exit 2; }

DESTINATION="$TARGET/.claude/rules"
STAMP="$(date +%Y%m%d%H%M%S)"
# In a dry run nothing is done, and every result line says so.
RESULT_PREFIX=""
if [[ "$IS_DRY_RUN" == true ]]; then
  RESULT_PREFIX="dry run, not done: "
fi

run() {
  if [[ "$IS_DRY_RUN" == true ]]; then
    echo "would run: $*"
  else
    "$@"
  fi
}

run mkdir -p "$DESTINATION"

for source in "$SOURCE_DIR"/*.md; do
  name="$(basename "$source")"
  [[ "$name" == "README.md" ]] && continue
  destination="$DESTINATION/$name"

  if [[ -f "$destination" ]] && cmp -s "$source" "$destination"; then
    echo "unchanged: $destination"
    continue
  fi
  if [[ -f "$destination" ]]; then
    run cp "$destination" "$destination.bak-$STAMP"
    echo "${RESULT_PREFIX}kept a backup: $destination.bak-$STAMP"
  fi
  run cp "$source" "$destination"
  echo "${RESULT_PREFIX}installed: $destination"
done

cat <<EOF

core.md has no path filter, so Claude Code loads it in every session.
The other rules load only when a matching file is read or edited.
EOF
