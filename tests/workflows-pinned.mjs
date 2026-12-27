// Every GitHub Action in the workflows must be pinned to a full 40-character commit hash (a tag like @v4 can be moved by whoever owns
// that action, and the backup job holds our secrets). Dependabot (.github/dependabot.yml) proposes newer hashes. No browser needed.
import { readFileSync, readdirSync } from "node:fs";

const USES = /^\s*(?:-\s*)?uses:\s*(\S+)/;
const PINNED = /^[\w.-]+\/[\w.-]+(?:\/[\w./-]+)?@[0-9a-f]{40}$/;
export const unpinned = (text) => text.split("\n").map((l) => (USES.exec(l) || [])[1]).filter((u) => u && !u.startsWith("./") && !PINNED.test(u));

let passed = 0, failed = 0;
const check = (ok, label) => { ok ? passed++ : failed++; console.log((ok ? "PASS " : "FAIL ") + label); };

const sha = "a".repeat(40);
check(unpinned(`- uses: actions/checkout@v4\n  uses: actions/x@main\n- uses: a/b@${sha.slice(1)}`).length === 3, "self-proof: tags, branches and short hashes are caught");
check(unpinned(`- uses: actions/checkout@${sha} # v4.4.0\n- uses: ./local-action\n- uses: a/b/sub@${sha}`).length === 0, "self-proof: full hashes, local actions and sub-actions pass");

const dir = ".github/workflows";
for (const file of readdirSync(dir).filter((f) => /\.ya?ml$/.test(f))) {
  const bad = unpinned(readFileSync(`${dir}/${file}`, "utf8"));
  check(bad.length === 0, `${file}: every action is pinned to a commit hash${bad.length ? " -> " + bad.join(", ") : ""}`);
}
try { readFileSync(".github/dependabot.yml", "utf8"); check(true, "dependabot.yml exists (keeps the pins fresh)"); } catch { check(false, "dependabot.yml exists"); }
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
