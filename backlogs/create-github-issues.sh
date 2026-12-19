#!/usr/bin/env bash
set -euo pipefail

command -v gh >/dev/null || { echo "GitHub CLI (gh) is required."; exit 1; }
gh auth status >/dev/null
repo_flag=()
if [[ -n "${GH_REPO:-}" ]]; then repo_flag=(--repo "$GH_REPO"); fi

# Run from the directory containing this script, or pass a path to the backlog directory.
BACKLOG_DIR="${1:-$(cd "$(dirname "$0")" && pwd)}"

while IFS=, read -r id title epic priority kind deps issue_file; do
  [[ "$id" == "ID" ]] && continue
  [[ -z "$id" ]] && continue
  path="$BACKLOG_DIR/$issue_file"
  [[ -f "$path" ]] || { echo "Missing issue file: $path"; exit 1; }

  # Skip if an issue with this identifier already exists.
  if gh issue list "${repo_flag[@]}" --search "\"$id\"" --state all --json title --jq '.[].title' | grep -Fq "[$id]"; then
    echo "Skipping existing issue $id"
    continue
  fi

  gh issue create "${repo_flag[@]}" \
    --title "[$id] $title" \
    --body-file "$path" \
    --label "$priority,$kind,$epic"
  echo "Created $id"
done < "$BACKLOG_DIR/ISSUES_INDEX.csv"
