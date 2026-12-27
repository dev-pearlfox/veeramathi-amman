#!/bin/sh
# Builds the folder that is put on the internet: only what the three sites need to run.
# Notes (*.md), database files (*.sql), tests, scripts, workflows and developer tools stay in the repo and out of the site.
#   sh scripts/build-site.sh            -> _site/
#   sh scripts/build-site.sh some/dir   -> some/dir/
# Cloudflare Pages: build command "sh scripts/build-site.sh _site", output folder "_site".
# tests/site-bundle.mjs checks that nothing the pages load is missing and nothing private is left in.
set -eu
out="${1:-_site}"
cd "$(dirname "$0")/.."
case "$out" in ""|/|.|..|./|../|"$(pwd)") echo "refusing to empty that folder: $out" >&2; exit 1 ;; esac
rm -rf "$out"
mkdir -p "$out"
# exactly the files git tracks (never a stray local file), copied with their folders
git ls-files -z | tar --null -T - -cf - | tar -xf - -C "$out"
rm -rf "$out/tests" "$out/scripts" "$out/.github" "$out/functions-dashboard/supabase" "$out/audit-prompt" "$out/whatsapp-invitations"
find "$out" -type f \( -name '*.md' -o -name '*.sql' -o -name '*.py' -o -name '*.mjs' -o -name '*.yml' -o -name '*.txt' -o -name '*.csv' -o -name '.gitignore' \) -delete
echo "built $out: $(find "$out" -type f | wc -l | tr -d ' ') files"
