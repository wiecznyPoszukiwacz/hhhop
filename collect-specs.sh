#!/usr/bin/env bash
#
# collect-specs.sh — collect hhhop spec directories from ~/projects into validate/.
#
# Finds every *.hhhop file under the projects root (excluding this repo itself,
# node_modules and .git), then copies only the .hhhop files of each containing
# directory into validate/, preserving the path relative to the projects root,
# e.g. validate/sa_products/liber/spec/liber.hhhop.
#
# Usage: ./collect-specs.sh [projects-root]
#   projects-root  defaults to ~/projects

set -euo pipefail

ROOT="${1:-"$HOME/projects"}"
SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEST="$SELF_DIR/validate"
copied=0

mkdir -p "$DEST"

# unique directories containing .hhhop files, outside this repo
while IFS= read -r dir; do
    rel="${dir#"$ROOT"/}"
    mkdir -p "$DEST/$rel"
    cp -p "$dir"/*.hhhop "$DEST/$rel/"
    n=$(find "$dir" -maxdepth 1 -name '*.hhhop' | wc -l)
    copied=$((copied + n))
    printf '%s -> validate/%s (%d files)\n' "$rel" "$rel" "$n"
done < <(
    find "$ROOT" -name '*.hhhop' \
        -not -path "$SELF_DIR/*" \
        -not -path '*/node_modules/*' \
        -not -path '*/.git/*' \
        -print0 2>/dev/null |
    xargs -0 -n1 dirname | sort -u
)

printf 'Done: %d .hhhop files copied to %s\n' "$copied" "$DEST"
