# Queue agent runbook: known problems and permanent fixes

The website queue agent reads this file at the start of every run and adds to it whenever it hits a new problem.
Each entry: what happened, root cause, permanent fix, who applies it, how the agent checks it before each run.

## 1. Claude Code refused the Weebly browser (19 Dec 2026)
- What happened: claude -p was refused mcp__playwright-weebly-a because nobody was there to approve it. Job 24 failed at 01:13.
- Root cause: no project permission file in C:\dev\rbh-site-data\.claude.
- Permanent fix: .claude\settings.local.json allowing mcp__playwright-weebly-a, mcp__playwright-weebly-b, Bash(curl:*). Script to recreate it: fix-weebly-permissions.ps1.
- Who applies it: Rishi (the agent is not allowed to grant itself permissions). Applied 19 Dec 12:34.
- Pre-run check: file exists and contains mcp__playwright-weebly-a. Tested unattended 19 Dec: signed in, worked with no prompt.
- Lesson: the 01:13 run reported the failure and offered a choice instead of handing over the finished fix. Now every new problem gets a ready-made permanent fix, written here.
## 2. Loop found nothing to do while 29 jobs sat open (19 Dec 2026)
- What happened: every run from 19 Dec 10:13 stopped with "nothing READY". The queue had 29 open jobs, about 10 of them checks or link and title fixes the agent could do alone.
- Root cause: READY needed a written "approved" on each row, and audit and inbox rows never carry one. The loop was starved by its own rule, not blocked by any tool.
- Permanent fix: STANDING APPROVAL rule added to the scheduled task's instructions (decided by Rishi 20 Dec 2026). Read-only checks, and fixes with no new wording (dead or wrong links, QR codes, duplicate titles using existing text, sitemaps, publishing pages already built in rbh-site-data, branch data corrections), may run without a per-row approval. New wording still goes to the approval queue. Settings, redirects, hiding, compliance wording and anything needing a decision stay with Rishi.
- Who applies it: done by the agent on Rishi's instruction 20 Dec 2026.
- Pre-run check: if step 1 finds nothing READY while open queue rows exist, list each open job against the STANDING APPROVAL tests before stopping. Stopping with nothing READY is only correct when every open job fails at least one test for a reason you can name.

## 3. Google re-reads were left to Rishi, and Chrome was signed out of Search Console (20 Dec 2026)
- What happened: run emails asked Rishi to press Request indexing himself. When tried through Claude in Chrome on 20 Dec, Google asked for a passkey or password before opening Search Console.
- Root cause: the loop had no step to request indexing itself, and Google ends the Search Console sign-in on Chrome from time to time (about every 14 days, or sooner after a security check).
- Permanent fix: step 5a in the task instructions. The loop requests indexing through Claude in Chrome for every changed page. If Google shows a sign-in page it stops, lists the pages for Rishi and says Chrome needs signing in again. It never signs in itself.
- Who applies it: the instruction change is done (20 Dec). Signing Chrome in to Google with the passkey: Rishi, on the ProDesk, whenever the email says so.
- Pre-run check: before step 5a, open https://search.google.com/search-console in Claude in Chrome. If the address moves to accounts.google.com, skip 5a for this run and use the "For you" fallback.

## 4. Rishi had no way to approve a work queue job (20 Dec 2026)
- What happened: queue rows had no approve control, so jobs could only be approved by typing it in a chat. Nothing got approved, so the loop had nothing to start and nothing to draft.
- Permanent fix: a "Please action" button on every open queue row, writing to the page database collection "approvals". The loop reads it in step 1 and copies "Approved by Rishi <date>" into the row so the approval survives re-sorts.
- Who applies it: done 20 Dec.
- Pre-run check: db_list "approvals" on slug Tc4jpSHmQPu9mhiMKibuXS succeeds. If it errors, run the job list from row text only and follow PROBLEM HANDLING.

## 5. Weebly login A signed out, and night runs could not save before-copies or edit the repo (20 Dec 2026)
- What happened: the 10:13 run on 20 Dec started job 1 (NHS review links) through Claude Code. The playwright-weebly-a browser (RB Healthcare Weebly login: McCanns, Fishlocks, Hirshmans, SK, Riddings, Cherry Lane and the other login A sites) showed the Weebly sign-in page, so it stopped. It also could not download pages, run git, or read the OneDrive Weebly notes, because the permission file applied on 19 Dec allows only the two browsers and curl (the 19 Dec script also had Read, Edit, Write and WebFetch, but the applied file did not). Login B (Gordon Short and the other login B sites) was still signed in.
- Root cause: Weebly ends the sign-in on the Playwright browser profile from time to time, the same way Google does for Search Console (see entry 3). Nothing in the loop checked the sign-in before starting a job. The narrow permission file would have stopped before-copies and repo edits even with a good sign-in.
- Permanent fix: fixes\2026-12-20-weebly-a-sign-in.ps1. It rewrites the permission file with the full night-run set (browsers, curl, git status/diff/log/add/commit/pull, node, Read, Edit and Write inside rbh-site-data, WebFetch; rm, git push and any edit to .claude denied), then opens the login A Weebly browser for Rishi to sign in, and prints "Done" once a new sign-in is saved. Pre-run check below stops a run from starting login A or login B jobs while signed out.
- Who applies it: Rishi (permissions and sign-in). The agent prepared and syntax-checked the script; it cannot sign in or change permission files.
- Pre-run check: (a) settings.local.json contains "Edit(./**)". If not, do not start any job that must write AGENT_LOG.md or repo files through Claude Code; save before-copies yourself (Invoke-WebRequest into audits\before-<date>-q<n>\) and send the fix script again. (b) Before the first Weebly job on each login, run: claude -p "Open https://www.weebly.com/app/home/ in the playwright-<a or b> browser. Change nothing. Reply with exactly SIGNED-IN if you see the sites list, or SIGNED-OUT if you see a sign-in page." If SIGNED-OUT, skip that login's jobs, mark them "Blocked: Weebly login <A or B> signed out, fix ready: fixes\2026-12-20-weebly-a-sign-in.ps1" (for login B, the same steps with the weebly-b profile) and send the FIX email once per day.

## 6. Every queue job approved (20 Dec 2026, replaces entries 2 and 4)
- Decision by Rishi 20 Dec: being in the work queue is his approval. The standing-approval test (entry 2) and the "Please action" button and "approvals" collection (entry 4) are retired; the button is off the page.
- The loop now stops only for: new wording (approval queue first), a decision a row names as his, "after job N" order, sign-ins it cannot do, and the Do not do and NEVER lists (Google profiles, Patient Access, Clear Chemist, Appointedd, DNS).
- Pre-run check: if a run finds nothing READY, it must name the stop for every open row. Emails must never say a job is "not approved".

## 7. Votes and second opinions: Gemini model retired, Grok not connected (20 Dec 2026)
- What happened: the 13:13 run asked Gemini through Composio with model gemini-2.5-pro and got 404 "no longer available to new users". Grok has no Composio connection (toolkit grok, no active connection).
- Root cause: Google retired the 2.5 models for this account; Grok was never connected in Composio.
- Permanent fix: always call GEMINI_GENERATE_CONTENT with model "gemini-3.8-flash" (worked 20 Dec 13:25). If that 404s too, call GEMINI_LIST_MODELS and use the newest flash model. For Grok: with no connection, a vote has two answers (Claude and Gemini) and both must agree, as the task instructions say. Connecting Grok is optional and only Rishi can do it (Composio dashboard, connect the Grok app with an xAI API key).
- Who applies it: model choice is done by the agent (this entry). Grok connection: Rishi, optional, not blocking.
- Pre-run check: none needed; use gemini-3.8-flash from the start.
- Also noted: claude -p prints a harmless warning that "Write(./**)" in settings.local.json is not matched (Edit rules cover writing). Not a failure; ignore it.

## 8. Search Console direct inspect link gives Google 404 (20 Dec 2026)
- What happened: opening https://search.google.com/search-console/inspect?resource_id=...&id=... directly in Claude in Chrome showed Google's own 404 page (encoded or not).
- Root cause: Google no longer opens the inspect page from a typed link; it has to be started from inside the property.
- Permanent fix (agent applies, done 20 Dec 14:05): open https://search.google.com/search-console?resource_id=sc-domain:<domain>, click the "Inspect any URL" box at the top, type the full page address, press Enter, wait about 10 seconds, press REQUEST INDEXING, wait about 30 seconds, then look for the dialog "Indexing requested". All 11 store sites use sc-domain properties.
- Pre-run check: none; use this method from the start of step 5a.
