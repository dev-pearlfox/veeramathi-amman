# Rules: Sri Veeramathi Amman Thunai

How we work on this repo. These apply to every contributor, human or AI agent. Status: kept in step with `main` (the latest commit is in `git log -1`); what is still open is in `TASKS.md` (owner's local notes).
Hard rules first (breaking one needs the owner's explicit say-so), then conventions.

Companion docs: [README.md](./README.md), [ARCHITECTURE.md](./ARCHITECTURE.md), [DESIGN.md](./DESIGN.md),
`TASKS.md` (owner's local notes), [MEMORY.md](./MEMORY.md).

---

## Hard rules

1. **Heart Logic is protected.** The items in
   [function-expenses/HEART_LOGIC.md](./function-expenses/HEART_LOGIC.md) (the `.sticky-top-stack`, `transform:
   scale()` rules, fixed-px widths, `syncPillsCardCollapse`, SRI hashes, the title block) must not change without
   first saying "Warning: Heart Logic" and getting explicit permission. Each rule came from a real, measured bug;
   something that "looks simpler" brings the bug back. The Dashboard is not covered.
2. **Bump the cache-buster.** Every CSS / JS file is loaded as `file?v=YYYYMMDDx`. Change a file, bump its `?v=` on
   **every page** that loads it. A stale cached script once left a page showing only its header.
3. **Never rename keys in `income-categories.js`.** Keys are stored in `income_entries.kind`. Labels can change. A kind starting `fund:` is a fund collection (`fund_collections`): `summarize()` in `data.js` must keep skipping it, or fund money leaks into the function's வரவு.
4. **Passwords.** Never ask for, store, log or write a password. Never touch the owner's database. SQL changes are
   given to the owner to run in Supabase (copied to the clipboard; the owner pastes the result back). A SQL that deletes or merges rows makes a backup table first and
   refuses when payments are attached. Drop the backup tables only when the owner says the check is done.
5. **Do not commit or push unless asked.** Ask first when the work is ready. List what is uncommitted.
6. **No page loads code or fonts from another site.** The libraries are files in `vendor/`, the fonts are in `fonts/` (see their README.txt). They keep their SRI hash:
   bumping a version means regenerating the hash (command in HEART_LOGIC.md #11).
7. **No secrets and no real people's details in the repo.** It is PUBLIC. No real names, addresses or phone numbers in code, SQL, tests, docs or commit messages
   (use made-up ones such as 9000000000). `backups/`, `Invitation and address final source/`, `whatsapp-invitations/` (the WhatsApp sender: real numbers and a logged-in WhatsApp session), `audit-prompt/` and every PDF in `Invitation-softcopy/` are git-ignored.
   `node tests/no-personal-data.mjs` fails on a real-looking mobile number, a secret key or a member-list file in any tracked file: run it before every push. In tests and examples use only the made-up shapes listed at the top of that file. The one file that
   holds real names and the committee's printed contact numbers on purpose is `functions-dashboard/invitation-text.js` (the owner decided to keep it, 26 Dec; asked again 27 Dec and kept: it also holds the gift givers' names and towns, and all of it is printed in the booklet anyway).
   On 26 Dec a PDF that had been committed was wiped from the whole history with `git filter-repo` and a force-push, which changed EVERY commit ID. Do not rewrite
   history again without the owner, and never cite a commit by its ID in a doc for long: say what it did.
8. **No emojis** in code, commit messages, docs or replies.
9. **The receipt design is locked.** Any change to the pixels of the receipt needs the owner to see and approve the picture FIRST. Only then run
   `node tests/receipt-design-lock.mjs --accept` and commit (`function-expenses/RECEIPT_RULES.md`).
10. **Working notes stay local.** `TASKS.md`, `AUDIT_REPORT.md` and `HARDENING-PLAN.md` are in `.gitignore`: they live on the owner's Mac only and are never pushed (owner decision, 28 Dec).

## Working with the owner

- Requests come one small step at a time, often about phone layout. Do exactly that step.
- If a request is ambiguous, ask a short question before building.
- If asked for an explanation, explain in plain words first; do not change code.
- Report in plain language: what changed, what was tested, what was **not** tested, what is uncommitted.
- Say clearly when a check was only a simulation (headless Chrome with a fake database) and not a real device.
- When an image attachment does not arrive, say so and ask for typed numbers. Do not guess.
- Do not bring back an option the owner has declined (see MEMORY.md, "Decisions").
- Ask before assuming, one small step at a time. When there are several questions, ask them one by one.
- Another session can be working in the same files. Before a commit run `git status` and `git fetch`, stage ONLY your own files, and never add the
  private Invitation PDF. Say plainly in the report which uncommitted changes are not yours.

## Conventions

### Code
- **No build step.** Plain HTML, CSS, JS. Keep it that way.
- **Search before you add a listener or a helper.** Another file may already own the behaviour; two owners fight (`digits-only.js` owns the receipt number boxes, so
  `input-rules.js` leaves them alone: with both, the second never saw the letter and the red flash stopped).
- **One copy of anything shared.** Business rules and lists used by both sites live at the repo root
  (`function-rules.js`, `income-categories.js`, `expense-lines.js`, `money-format.js`). DRY, YAGNI, SOLID.
- **Keep files under 600 lines.** Split when a file grows past it and the pieces are cohesive; do not split just to
  hit a number. Known exceptions (owner, 27 Dec, left on purpose because a split risks the Heart Logic layout and the save code): `function-expenses/style.css`,
  `members.js`, `app.js` and `functions-dashboard/index.html`. Do not let them grow; put new code in a new file.
- **Content-Security-Policy (a `<meta>` tag in all 7 pages, the same wording).** No inline `<script>` and no `onclick=`-style handler (no exception). Put code in a `.js` file. A new outside site (a new API address; not a CDN or a font host, host those files here) must be added to the policy in ALL
  7 pages, and `tests/csp.mjs` must pass (it loads every page and fails on any blocked load). Styles may stay inline.
- **Comments say why.** A rule that came from a bug gets a comment where the code is, and an entry in HEART_LOGIC.md
  if it is protected.
- **Prefer small diffs** to rewrites.
- **Zen of Python** applies in any language: simple, explicit, flat.
- Edit with care on macOS: BSD `sed` needs `sed -i ''`. A small Python script is safer for multi-line edits.

### UI
- Match the site: cream surface, orange accent, Poppins, 16 px radius (DESIGN.md).
- Mobile first; check 360, 390 and 430 px wide and a laptop width (1280).
- Tamil text stays on the device font (Noto Sans Tamil is 28 percent wider and broke the fixed-px layout).
- A fixed phone number (210px name, 200px minimum receipt picture) lives in ONE place; do not copy it into a second file.
- Tables use literal px column widths. Header and body tables must share the exact same widths.

### Verifying a change
0. Before a push: `node tests/no-personal-data.mjs` (no browser needed) must pass.
1. `node --check` on every changed JS file, then the tests in `tests/` that touch what you changed (README, "Tests"). `node tests/receipt-design-lock.mjs` fails on ANY change to the receipt picture.
2. Measure layout in headless Chrome against a stripped copy with a fake Supabase (pages are login-gated). Measure
   first, then look at the screenshot.
3. Check the behaviour, not just the look (tick, save, redraw after switching tabs).
4. After a push: `sleep 40; gh run list --limit 1`, then `curl` the live file.
5. Say what was not covered: real phone, real database save, real print dialog.
6. Screenshots: a reused PNG file name has shown a stale copy in the image viewer; write each check to a NEW file name. `sips` cropping silently fails here, so
   crop inside Chrome.

### Commits
- Imperative, specific subject. Group by area: one commit for Accounts, one for the Invitation.
- Branch is `main`; GitHub Pages deploys it.

### Docs
- When a feature or a decision changes, update MEMORY.md; when something opens or closes, update TASKS.md.
- Update HEART_LOGIC.md only with the owner's permission and only for protected code.
