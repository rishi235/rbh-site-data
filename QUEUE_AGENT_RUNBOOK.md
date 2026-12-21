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

## 9. Menu changes made in Weebly's page list do not show to visitors (20 Dec 2026)
- What happened: job 3 (vote: put the two Fishlocks branch pages under Contact Us). Claude Code moved them under Contact Us in Weebly's Pages list and turned off "Hide in navigation" (C-0423). Live, nothing changed for visitors.
- Root cause: the store sites show the RBH shared custom menu (built from weebly-menu/menu-core.html, pasted into each site's Settings > SEO > Header Code), which hides Weebly's own menu on desktop and phone. Weebly's Pages list only drives the hidden menu.
- Permanent fix (agent applies): any brief that adds, moves or renames a menu entry must change the site's custom menu in Header Code (with a full before-copy of the Header Code in AGENT_LOG.md), and may also set the Weebly Pages list to match. Check live that the visible custom menu (#rbhm) shows the change, not just that the link is in the page code.
- Pre-run check: before writing a menu brief, fetch the site's home page and check for the custom menu (id "rbhm" or the menu-core script). If present, write the brief against Header Code.

## 10. Saving Header Code in Weebly also re-saves the Site Description (20 Dec 2026)
- What happened: brief Q3c (Fishlocks custom menu) found that the Save button on Settings > SEO saves the Site Description box too, and each save adds a stray "&amp;" to it. The stored Fishlocks description already reads "Ainsdale &amp;amp;amp;amp; Eccleston" from earlier saves (it shows on none of the 55 pages).
- Root cause: Weebly escapes the description again on every save of that screen.
- Permanent fix (agent applies): every brief that saves Settings > SEO (Header Code, Footer Code, site title) must say: before saving, copy the Site Description box, and after saving, check it is unchanged; if Weebly has added "&amp;", put the copied text back before publishing. Cleaning the old garbled descriptions is a separate tidy-up, not done by any brief unless a queue row says so.
- Pre-run check: none; add the line to every Settings > SEO brief.

## 11. Google "Quota exceeded" on Request indexing is for the whole account, not one site (20 Dec 2026)
- What happened: at 17:45 on 20 Dec, Request indexing worked for Fishlocks, then showed "Quota exceeded ... daily quota" on Cherry Lane and again on Gordon Short. About 15 requests had been made across the store sites that day.
- Root cause: the daily limit behaves as shared across every property on the signed-in Google account, not about 10 per site as the task text assumes.
- Permanent fix (agent applies): when "Quota exceeded" shows on two different properties in one run, stop step 5a for the rest of the day, list the remaining addresses under "For you", and on the next day's first run request those addresses first, before any new ones. Not a failure; no fix email.
- Pre-run check: none; on "Quota exceeded" check one other property, then stop.

## 12. Background Claude Code runs and "links in the page content" checks (20 Dec 2026, 19:15 run)
- What happened (a): Start-Job inside the Windows PowerShell tool died as soon as the tool call returned, so claude -p never ran. (b) Brief Q4c told Claude Code the SWL Weight Loss Injections page already linked to the Mounjaro and Wegovy pages; the links the agent found were the menu's own (the mobile and desktop menus sit inside "wsite-content" on that theme). After the menu entries were hidden, the two pages had no link left except a blog post. Fixed the same run by brief Q4d (card headings linked, existing words only).
- Root cause: (a) the tool runs each call in its own short-lived PowerShell, which takes its jobs with it. (b) the check searched the whole page body, menus included.
- Permanent fix (agent applies): (a) launch long Claude Code runs with Start-Process powershell -File briefs\run-q<n>.ps1 -WindowStyle Hidden -PassThru (the script runs claude -p and writes briefs\run-q<n>-out.txt, ending with "exit <code>"), then poll the process id every minute with Start-Sleep 55 or less (the tool times out on longer sleeps). (b) before stating that a page links to another page, strip every <ul class="wsite-menu..."> and the nav blocks (id "navigation", "nav", "wsite-menu-default", "rbhm") from the HTML first, and count only what is left.
- Pre-run check: none; follow the method above.

## 13. Google Analytics booking and phone counts look empty in a test (20 Dec 2026)
- What happened: the 18 Dec check found no booking or phone counts, so job 9 looked broken.
- Root cause: the shared tracking only sends once the visitor accepts the cookie banner (consent mode). A test that does not press Accept sends nothing. Real visitors who accept are counted: 24 booking_created events from 14 to 20 Dec across Hirshmans, McCanns, Gordon Short, Fishlocks, SK, Scorah and Riddings.
- Permanent fix (agent applies): any tracking test must press Accept on the cookie banner first; check counts with Composio GOOGLE_ANALYTICS_RUN_REPORT (eventName in phone_tap, booking_created) per GA4 property, not by eye.
- Pre-run check: none.

## 14. Composio needs the account named (20 Dec 2026, 20:13 run)
- What happened: OUTLOOK_SEND_EMAIL and GOOGLESHEETS calls failed first time with "Multiple accounts connected".
- Permanent fix (agent applies): always pass account. Outlook: outlook_oftly-daver (sent the 20 Dec 20:55 run email). Google Sheets change log: googlesheets_hsi-woibe. Gemini: gemini_tonite-abner.
- Pre-run check: none; use these from the start.


## 14. Approval queue filter froze on "Awaiting approval" (20 Dec 2026)
- What happened: Rishi pressed "Awaiting approval" and still saw Approved items. Two items written by the 19:40 run (web-20261220-Q4-SWL-home-hidden, -injections-hidden) had "checks" as one text string instead of a list. The page called .find on it, threw an error, and the list stayed on whatever filter was showing before.
- Permanent fix (applied 20 Dec 22:15): both items now store checks as a list; the approval queue page now accepts either a list or text, so one odd item can no longer freeze the list.
- Rule for the agent: in every "posts" document, write "checks" as a JSON array of strings, one line per item, never one string.
- Pre-run check: none.

## 15. Google Request indexing quota is still used up on night runs (20 Dec 2026, 23:13 run)
- What happened: the 23:13 run (UK) pressed Request indexing on the Fishlocks home page (first in line from 20 Dec) and got "Quota exceeded ... try again tomorrow".
- Root cause: the Search Console daily quota resets at midnight Pacific time, which is 08:00 UK in winter (07:00 in summer), not at UK midnight. Every run between the quota running out and 08:00 UK will hit it.
- Permanent fix (agent applies): night runs (23:13, 01:13 and any hourly run before 08:00 UK) skip step 5a without trying, and add the changed pages to the waiting list instead. The first run at or after 08:00 UK (normally 10:13) requests the waiting list first, oldest first, then new pages. Not a failure; no fix email.
- Waiting list file: C:\dev\rbh-site-data\briefs\reindex-waiting.txt, one address per line, oldest first. Remove each line once "Indexing requested" shows.
- Pre-run check: before step 5a, if UK time is before 08:00, skip it and append the addresses to reindex-waiting.txt.
