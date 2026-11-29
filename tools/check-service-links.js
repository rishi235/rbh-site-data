/*
  check-service-links.js  (added 2026-08-10 on the item 3.7 quality pass, Q16)

  Two rules, both about what a generated page sends a patient towards and what
  it promises them on the way.

  Why it exists. The Smartts switch page is the only generated page in the
  estate carrying a hand-written services grid: six tiles with hardcoded URLs
  and hardcoded sales copy, sitting in tools/build-switch-pages.js since the
  page was first built. Nothing checked either half. The grid was found
  pointing at weight-loss-clinic-bootle.html, an old live-only page that names
  three prescription-only medicines and claims a percentage weight loss, while
  the repo has generated a compliant replacement (weight-loss-clinic-smartts-
  bootle.html) since Phase 3. The same tile described the clinic as "Support
  that delivers results", which is an efficacy claim on a weight loss service.

  Advertising prescription-only medicines to the public is not permitted, and
  the house rule on weight loss copy is no medicine names and no efficacy
  claims. A checker that only reads titles and headings cannot see either
  problem, because both live in a link target and a nine-word tile.

  What FAILS the run:
    - RULE 1, stale target: a generated page links to a page on one of our own
      branch domains that this repo does not generate. Either the repo owns the
      page and the link should point at the generated slug, or the page is
      live-only and nothing here can keep it correct. Both need saying out loud.
    - RULE 1, cross-host target: the target page IS generated here, but for a
      different branch domain, so it is a live 404 on the site the link sits on.
      Added by the item 6.2 quality pass, 2026-08-14.
    - RULE 1, subpath: an estate link with a directory in its path. Weebly
      publishes every page at the site root, so a directory cannot resolve.
      Added by the item 6.2 quality pass, 2026-08-14.
    - RULE 1, unverifiable estate path: a link to an estate host with a path
      that is not a .html page, so there is no generated file it can be matched
      against. Riddings /clinic-prices, cross-linked from eight sites and dead
      on all eight, is this shape. Added by the item 6.2 quality pass.
    - RULE 1, disposed-branch target: an absolute link to a domain that used to
      be one of ours but belongs only to a now-disposed branch. Added by the
      item 6.2 quality pass (sixteenth), 2026-09-16 - see "DISPOSED-BRANCH
      HOSTS" below.
    - RULE 1 now also catches every one of the above when the href names the
      BARE domain (no "www.") rather than branches.json's own "www." form,
      normalised before any check runs. Added by the item 6.2 quality pass
      (twenty-second), 2026-11-20 - see "BARE-DOMAIN NORMALISATION" below.
    - RULE 2, claim: efficacy or results-claim wording in visible page copy.
    - RULE 2, claim (line wrap): the same, where the phrase is split across two
      adjacent hand-wrapped physical lines rather than sitting on one. Added
      by the item 6.2 quality pass (seventeenth), 2026-09-17 - see
      "LINE-WRAP CLAIMS" below.
    - RULE 3, medicine: a POM name from tools/pom-names.js in visible page
      copy, whole page, every generated page. Added by the item 3.9 quality
      pass, 2026-08-30, after an injected "Mounjaro" in the body of a
      Pharmacy First condition page passed all 36 checkers: the four
      copy checkers each read their own page family and
      check-pharmacy-first-symptoms rule 8 reads the symptoms block only,
      so general visible copy on the service pages was read by no medicine
      rule at all. The full five-group union appears on 0 of the 182
      generated pages, measured before the rule was added, so this is
      enforcement of the position every generator already declares, not
      new policy. If a page family's position is ever relaxed (the
      inner-page exemption in compliance/WEIGHT_LOSS_LIVE_PAGE_ASSESSMENT.md),
      record the page and name in KNOWN_POM with the question id rather
      than deleting the name from pom-names.js.

  RULE 1 reads all three link shapes the generators emit: absolute estate .html
  links, RELATIVE hrefs, and estate paths with no .html. Until 2026-08-13 it
  matched the first shape only, which was 6 of the 421 estate-internal links on
  the 177 pages. KNOWN keys are "<host>/<path>", one shape for every link, since
  a relative href resolves on the host of the page it sits on. Bare homepage
  links (a host with no path) are counted but never failed: a homepage always
  exists.

  RULE 1 RESOLVES BY HOST, NOT BY FILENAME, since 2026-08-14. It used to ask
  only whether a basename existed somewhere in the estate. Every generated page
  is published to exactly one Weebly site, at that site's root, so that question
  was the wrong one: fishlockpharmacy.co.uk does not serve riddingspharmacy.co.uk's
  pages. A relative cross-branch link passed the old rule and 404s live, which is
  the dead-cross-link class item 6.2 exists to catch, and all 244 relative links
  sat in that blind spot. Pages are attributed to a host by their
  "<brandSlug>-<townSlug>" suffix from branches.json, so the two Fishlocks
  branches, the two Scorahs and the two McCanns correctly share one host each and
  may link to one another. Proved by injection on 2026-08-14: a relative link to
  another branch's page, and a link with a directory in its path, both passed the
  old rule and both fail now. No defect was in the blind spot on the day it was
  closed: all 421 estate-internal links resolve on the host they land on.

  What is only REPORTED, not failed:
    - links to pages on our domains that are listed in KNOWN below, each with a
      reason and a question id, same convention as KNOWN_DRIFT in
      check-cdn-pins.js and KNOWN in check-seo-lengths.js.

  A KNOWN entry that no longer triggers FAILS the run, so the list cannot rot
  once a question is answered and the fix lands.

  EXTRA PUBLIC-COPY FILES, added on the item 6.2 quality pass (fourth),
  2026-08-31. Until this pass, RULE 1, RULE 2 and RULE 3 all read PAGE_DIRS
  only: the 177 generated pages. Six files carry live public copy without
  being a generated page - two hand-pasted Weebly embeds, two DRAFT-*.html
  content specs the weight loss and travel clinic generators cite as their
  approved-copy source, and two Cherry Lane "old page" replacement blocks -
  see tools/extra-public-copy-files.js, which check-em-dashes.js has scanned
  since the item 3.9 and 5.1 quality passes. RULE 2 (claims) and RULE 3 (POM
  medicine names) exist specifically to keep outcome promises and
  prescription-only medicine names out of public copy, and the item 3.9 pass
  already found DRAFT-weight-loss-copy.html carrying a stale &ndash; the
  generated pages had already been fixed for, so this is the same class of
  file this repo already knew carried risk, sitting outside the one checker
  built for exactly that risk. Zero hits on all six when this was added: the
  gap was latent, not a live breach. RULE 1 also now resolves the two Cherry
  Lane replacement files against their real branch host (both paste over a
  live URL naming Cherry Lane by branch, in modules/service/weebly-paste/),
  since both carry a real relative link this repo can and should verify; the
  other four files are store-agnostic (no single branch to resolve a relative
  href against) and carry no relative estate link today, only external CDN
  links, same-page anchors and tel: links, so RULE 1 reports a relative href
  on them as unattributable rather than silently passing, the same "stop
  rather than quietly weaken the rule" convention already used for a
  generated page with no matching branch host. A {{TOKEN}} placeholder is
  handled separately - see UNSTAMPED TOKENS below, added on the item 6.2
  quality pass (fourteenth), 2026-09-12, which narrowed what used to be a
  blanket skip.

  UNSTAMPED TOKENS, added on the item 6.2 quality pass (fourteenth),
  2026-09-12. Until this pass, a "{{" anywhere in a relative href was always
  skipped, on every file RULE 1 reads, on the reasoning that it must be an
  unstamped template placeholder rather than a real URL. That reasoning only
  holds for the two DRAFT-*.html content specs (see TOKEN_TEMPLATE_FILES),
  which are never pasted live. It does not hold for the 177 generated pages
  or the other four EXTRA_FILES - the two shared Weebly templates and the
  two Cherry Lane replacement blocks - which ARE live or near-live pasted
  copy and should never carry an unstamped token at all: a "{{" surviving
  there is a broken link a patient could click, not a placeholder. Nothing
  else in the repo would have caught it either: check-whatsapp-route.js's
  own RULE 5 scans PAGE_DIRS for exactly this "{{[A-Z0-9_]+}}" shape, but
  never EXTRA_FILES, so the two Cherry Lane files and the two shared Weebly
  templates sat outside both checkers' protection. Proved by injection: an
  unstamped token written into a real relative href on
  modules/service/weebly-paste/cherry-lane-old-pharmacy-first-replacement.html
  and into a generated Pharmacy First condition page both passed the old
  blanket skip and both fail now, naming the file and the raw href; the same
  injection on a DRAFT-*.html file's own existing {{TOKEN}} hrefs still
  correctly passes, so TOKEN_TEMPLATE_FILES is not a regression there.
  modules/switch/weebly.html and modules/emar/weebly carry no relative
  estate link at all today (only external CDN links and same-page anchors on
  emar/weebly), so the gap was latent on both, not a live breach - the same
  shape every 6.2 finding before this one has taken.

  UNSTAMPED TOKEN IN AN ABSOLUTE HREF, added on the item 6.2 quality pass
  (twenty-sixth), 2026-11-29. The check above was relative-href-only: an
  href matching the ABSOLUTE pattern (starting "//" or "http(s)://"), with a
  "{{" token sitting inside its HOST position, never reached it at all - see
  the "UNSTAMPED TOKEN, moved up to cover BOTH link shapes" comment beside
  linkCount++ below for the proof and the fix. Moved to run on every href
  before the absolute/relative split; TOKEN_TEMPLATE_FILES exemption
  unchanged.

  JS-INJECTED COPY, added on the item 6.2 quality pass (fifth), 2026-09-01.
  RULE 2 and RULE 3 read PAGE_DIRS and the six EXTRA_FILES, all of it static
  HTML on disk. modules/service/service.js's injectPFExtras() writes further
  patient-facing copy into every Pharmacy First page at RUNTIME, after the
  static HTML this repo generates has already loaded: a self-refer banner, an
  explainer-video card, a "prefer to walk in" card, and a client-side rebuild
  of any condition tile still reading "Page coming soon" into a real link.
  None of that text lives in any file the two rules were reading, so a claim
  or a medicine name written into one of those template strings would pass
  every checker in the repo. modules/switch/switch.js carries the same shape
  of injected copy (callback and switch-form field labels) and is scanned for
  the same reason, though it injects no link.

  The same service.js function also builds a link HREF at runtime
  (cslug + "-treatment-" + brandTown + ".html", from location.pathname and a
  hardcoded SLUGS table) rather than emitting a static href, so RULE 1 cannot
  see it as a link either. RULE 1 is deliberately NOT extended to these two
  JS files: a naive href-literal scan of the JS source itself produces false
  matches on the code's own string concatenation (a line reading
  href='" + telHref + "' is read by the same regex as a literal, malformed
  href value). The runtime link was checked by hand instead: brandTown always
  comes from the CURRENT page's own pathname, so the link can only ever
  resolve on that page's own host, and the SLUGS table's seven keys were
  checked against the condition-card text emitted by build-service-pages.js
  and against the filenames of all 98 generated condition pages and all 14
  generated overview pages - exact matches throughout. Only RULE 2 and RULE 3
  read EXTRA_JS_COPY_FILES; RULE 1 does not. Zero hits on either file when
  this was added, tested against every CLAIM_PATTERNS and POM_NAMES entry: the
  gap was latent, not a live breach, the same shape every 6.2 pass before this
  one has found.

  MISSING PAGE DIRECTORY, added on the item 6.2 quality pass (fifteenth),
  2026-09-15. EXTRA_FILES and EXTRA_JS_COPY_FILES have both carried a "file
  listed but not present" FAIL since the eighth quality pass (2026-09-04), but
  PAGE_DIRS itself - the three directories RULE 1, RULE 2 and RULE 3 all read
  the 177 generated pages from - never had the same fail-safe. A directory
  going missing entirely (modules/branch/pages, say) was silently treated as
  zero pages: pageCount, linkCount and every failure count simply came out
  smaller, with no FAIL, no WARN and no line naming what had vanished. Proved
  by injection: with modules/branch/pages renamed away entire on a scratch
  copy, this checker exited 0, "clean", 171 of 177 pages, no mention of the
  missing six or their links. tools/check-page-coverage.js correctly failed
  the identical injection (6 PAGE_MISSING plus its own DIR_MISSING), so the
  fault class was backstopped estate-wide, not a live breach - but every one
  of the 36 checkers in this repo is also run standalone, individually, on
  every quality pass, and a standalone run of this file would have reported
  false confidence with no warning at all. PAGE_DIRS now fails the run
  outright, naming every missing directory, before a single page is counted.

  LINE-WRAP CLAIMS, added on the item 6.2 quality pass (seventeenth),
  2026-09-17. RULE 2 and RULE 3 both scan one line at a time
  (visible.split(/\r?\n/).forEach(...)), which has been true since the rule
  was written on the item 3.7 quality pass, 2026-08-10, and was never tested
  against a claim phrase that does not sit on one physical line. Sixteen
  prior 6.2 passes grepped their own history for terms like "PAGE_DIRS",
  "disposed" and "{{" before starting; none had ever grepped for "line wrap"
  or "multi-line", and this is a real, demonstrated gap rather than a
  theoretical one: modules/service/weebly-paste/cherry-lane-old-weight-loss-
  replacement.html, one of the six EXTRA_FILES this checker already reads,
  carries a legitimate hand-wrapped <p> at its own lines 8-9 today
  ("Our weight loss clinic has moved to a new page with current information /
  about the pharmacist-led service..."), so a human editor wrapping prose
  across two lines in this exact file family is an established convention,
  not a hypothetical one.

  Proved by injection: a new paragraph added to that same file, wrapped the
  same way its own legitimate copy already is -
  "Our weight loss service genuinely delivers\n     results you can see for
  yourself." - split the fixed two-word claim phrase "delivers results"
  exactly at the line break. The pre-fix checker exited 0, "clean", no
  mention of the injected claim anywhere in the output: neither line alone
  contains both words, so CLAIM_PATTERNS' own /delivers results/i test found
  nothing on either line in isolation. A live-shaped efficacy claim on a
  weight loss page, invisible to the rule built specifically to catch it.

  FIX: after the existing per-line scan, RULE 2 also tests each pair of
  ADJACENT lines, whitespace-collapsed and rejoined with a single space, but
  only where NEITHER line already matched on its own - so a claim already
  caught per-line is never reported twice, and the check stays a pairwise
  bridge across exactly the wrap shape the evidence shows rather than a
  whole-file join. Whitespace collapse matters on its own: the wrapped
  continuation line's hand indentation put five spaces between "delivers"
  and "results" after a naive single-space join, which the fixed two-word
  pattern still would not have matched, so the join also had to fold
  whitespace down to one space before the fixed-phrase patterns could see it.
  Re-run against the same injection: FAIL "claim (line wrap)", naming both
  line numbers and the joined text. Re-run as a control against the restored,
  byte-identical file, and against the full corpus RULE 2 already reads (177
  generated pages, six EXTRA_FILES, two EXTRA_JS_COPY_FILES): identical clean
  output to the pre-fix checker, 6 known issues, same counts throughout - no
  new false positive anywhere in the real estate. RULE 3 (medicine names) is
  deliberately NOT given the same pairwise check: every name in
  tools/pom-names.js is a single word, and a hand line-wrap breaks at a space
  between words, never inside one, so a bare name cannot be split by this
  fault the way a two-or-more-word claim phrase can.

  LINE-WRAP ACROSS A BLANK LINE, added on the item 6.2 quality pass
  (twenty-fifth), 2026-11-24. The seventeenth pass's fix above bridges
  strictly ADJACENT physical lines (i, i+1). It does not bridge a claim split
  by a BLANK (whitespace-only) line sitting between the two halves, which is
  a different, realistic shape in this exact file family: HTML collapses any
  run of whitespace - including a blank line - to a single space when
  rendered, so a paster leaving a blank line in the middle of a <p> for their
  own editing readability changes nothing about what a patient sees, and is
  no less plausible than the adjacent-line wrap the seventeenth pass already
  found live in this same file's lines 8-9. check-gbp-packs.js's own
  paragraphsOf() already treats a blank line as nothing more than a
  continuation break within one logical paragraph for exactly this reason;
  this checker's line-wrap bridge had not been extended the same way.

  Proved by injection: the same claim phrase from the seventeenth pass,
  "Our weight loss service genuinely delivers\n\n     results you can see
  for yourself.", with one BLANK line between the two halves rather than an
  immediately adjacent one, added to the same file
  (modules/service/weebly-paste/cherry-lane-old-weight-loss-replacement.html).
  The pre-fix checker (seventeenth pass's own fix, unchanged) exited 0,
  "clean", no mention of the injected claim: the adjacent-pair bridge tests
  (delivers-line, blank-line) and (blank-line, results-line), and neither
  pair contains both halves of the phrase once the blank line sits between
  them. check-weight-loss-copy.js's own RULE 9 was checked separately and is
  not vulnerable to this shape at all: it runs CLAIM_PATTERNS against
  visible(), which collapses an entire page's whitespace - blank lines
  included - to one string before any pattern is tested, so a page-level
  split is invisible to it only in the sense that it is already fully
  joined. check-gbp-packs.js was checked the same way and is not vulnerable
  either, for the same paragraphsOf() reason given above.

  FIX: the per-line-pair loop no longer walks strictly adjacent indices (i,
  i+1). It first collects the indices of every NON-BLANK line in order, then
  pairs each one with the NEXT non-blank line in that list, however many
  blank lines sit between them in the file. A line that itself carries
  content is never skipped over - only runs of pure whitespace are bridged -
  so this is a direct generalisation of the seventeenth pass's bridge
  (j = i + 1 when there is no blank line between two non-blank lines,
  exactly reproducing the old behaviour) rather than a new mechanism.
  Whitespace collapse and the "neither line already matched on its own"
  guard are unchanged. Re-run against the blank-line injection: FAIL "claim
  (line wrap)", naming both the correct (non-adjacent) line numbers and the
  joined text. Re-run as a control against the restored, byte-identical
  file, and against the full corpus RULE 2 already reads (177 generated
  pages, six EXTRA_FILES including modules/emar/weebly, which alone carries
  25 blank lines among the six and is therefore the real-world case a
  blanket-widening risk would show up on first, two EXTRA_JS_COPY_FILES):
  identical clean output to the pre-fix checker, 6 known issues, same counts
  throughout (177 pages, 6 EXTRA_FILES, 2 EXTRA_JS_COPY_FILES, 1,000 links,
  423 estate links) - no new false positive anywhere in the real estate,
  including the one file with real blank lines in it. RULE 3 is unaffected,
  for the same single-word reasoning the seventeenth pass gives.

  Run:  node tools/check-service-links.js
*/
const fs = require("fs");
const path = require("path");

const REPO = path.join(__dirname, "..");

const PAGE_DIRS = [
  path.join(REPO, "modules", "switch", "pages"),
  path.join(REPO, "modules", "service", "pages"),
  path.join(REPO, "modules", "branch", "pages")
];

// The six non-generated public-copy files - see tools/extra-public-copy-files.js
// for what each one is and why it is checked here since 2026-08-31. One list,
// shared with check-em-dashes.js, so the two checkers cannot drift apart on
// what counts as public copy.
const EXTRA_FILES = require("./extra-public-copy-files.js").EXTRA_HTML_SEGMENTS
  .map(function (segs) { return path.join.apply(path, [REPO].concat(segs)); });

// The two EXTRA_FILES that carry a real, branch-specific relative link RULE 1
// can resolve: both Cherry Lane replacement blocks paste over a dead live URL
// naming Cherry Lane by branch. Keyed by the file's REPO-relative path (as
// rel() renders it) to the same "<brandSlug>-<townSlug>" key used to attribute
// a generated page to a host, so the host is read from branches.json rather
// than hardcoded a second time. The other four EXTRA_FILES are store-agnostic
// templates with no single branch to resolve against, so they are absent here
// on purpose, not by oversight.
const EXTRA_LINK_HOST_SLUG = {
  "modules/service/weebly-paste/cherry-lane-old-pharmacy-first-replacement.html": "cherry-lane-walton",
  "modules/service/weebly-paste/cherry-lane-old-weight-loss-replacement.html": "cherry-lane-walton"
};

// Files where an unstamped {{TOKEN}} in a relative href is a legitimate
// template placeholder, not a broken link, and is skipped rather than
// failed: the two DRAFT-*.html content specs, which are never pasted live
// and exist only as the copy source build-weight-loss-pages.js and
// build-travel-clinic-pages.js cite in their own headers - see "EXTRA
// PUBLIC-COPY FILES" above. Every other file RULE 1 reads - the 177
// generated pages, and the other four EXTRA_FILES, which ARE live or
// near-live pasted copy (the two shared Weebly templates and the two Cherry
// Lane replacement blocks) - should never carry an unstamped token in an
// href, so a "{{" surviving there is a broken link, not a placeholder.
// Added on the item 6.2 quality pass (fourteenth), 2026-09-12, after proving
// by injection that an unstamped-token href on modules/switch/weebly.html
// and on a Cherry Lane replacement file passed both this checker (RULE 1's
// blanket {{ skip applied regardless of file) and check-whatsapp-route.js's
// own RULE 5 (which scans PAGE_DIRS only, never EXTRA_FILES) - a live-pasted
// broken link reachable by no rule anywhere in the repo.
const TOKEN_TEMPLATE_FILES = new Set([
  "modules/service/DRAFT-weight-loss-copy.html",
  "modules/service/DRAFT-travel-clinic-copy.html"
]);

// JS files that inject patient-facing copy into a page's DOM at runtime,
// rather than emitting it as static HTML - see "JS-INJECTED COPY" above.
// Scanned by RULE 2 and RULE 3 only; never by RULE 1, for the reason given
// there. modules/emar/emar.js is deliberately excluded: it drives the
// Borough Care eMAR screens, not public marketing copy, the same boundary
// check-whatsapp-route.js already draws around it.
const EXTRA_JS_COPY_FILES = [
  path.join(REPO, "modules", "service", "service.js"),
  path.join(REPO, "modules", "switch", "switch.js")
];

// Link targets on our own domains that this repo does not generate, accepted
// for now with a reason. Key is "<host><path>".
const KNOWN = {
  "www.smarttschemist.co.uk/weight-loss-clinic-bootle.html":
    "Q16: old live-only weight loss page naming Wegovy, Mounjaro and Orlistat with a 22.5% claim and a price. "
    + "The compliant replacement weight-loss-clinic-smartts-bootle.html is generated here but the tile still "
    + "points at the old page. Repointing it needs the new page pasted live first, so it is Rishi's call.",
  "www.smarttschemist.co.uk/pharmacy-first-service-bootle.html":
    "Q8/Q16: old live-only Pharmacy First page. Same class as the 11 GBP pack links held under item 5.3, which is "
    + "blocked because the repo change is tied to a Weebly paste.",
  "www.smarttschemist.co.uk/blood-testing.html":
    "Q16: live-only service page. Blood tests are not a branches.json widget, so no generator owns this page.",
  "www.smarttschemist.co.uk/vaccinations.html":
    "Q16: live-only service page, used by both the Vaccinations tile and the Travel Clinic tile. The repo does "
    + "generate travel-clinic-smartts-bootle.html, so the Travel Clinic tile has a generated page to point at.",
  "www.smarttschemist.co.uk/medical-cannabis.html":
    "Q16: live-only service page. No generator owns it; wording is held to eligibility only."
};

// Claim strings accepted for now with a reason, same convention as KNOWN.
// Key is "<relative file path>::<the offending phrase>".
const KNOWN_CLAIM = {
  "modules/switch/pages/switch-prescriptions-smartts-bootle.html::Support that delivers results.":
    "Q16: the Weight Loss Clinic tile on the Smartts switch page promises an outcome, which the house rule on "
    + "weight loss copy does not allow. It is hardcoded in the CONFIG block of tools/build-switch-pages.js and is "
    + "the only claim of its kind in the estate. Not rewritten autonomously because it is patient-facing "
    + "regulatory copy, which is Rishi's call; the replacement wording is offered in Q16."
};

// Results and efficacy wording. Deliberately narrow: it targets promises about
// outcome, not ordinary service description. The list moved into
// tools/claim-patterns.js on the item 3.6 quality pass, 2026-08-11, so that
// this checker (which reads the 177 generated pages) and
// check-seo-keywords.js (which reads the Meta Keywords lines on the paste
// sheets) apply one list rather than two copies of it.
const CLAIM_PATTERNS = require("./claim-patterns.js").CLAIM_PATTERNS;
// Stop outright on an empty list, the same convention as the POM_NAMES guard
// below, added on the item 6.2 quality pass (thirteenth), 2026-09-10. Proved
// by injection first: emptying CLAIM_PATTERNS on a scratch copy left RULE 2
// silently checking nothing, and this checker only happened to still fail
// because the live KNOWN_CLAIM entry for Smartts Bootle's weight loss tile
// went stale and tripped the separate "stale KNOWN key" guard - a real
// defence, but one that depends on KNOWN_CLAIM staying non-empty, which is
// exactly the state it will be in the day the Q16 fix lands and that entry
// is removed. check-seo-keywords.js, check-gbp-packs.js and
// check-weight-loss-copy.js all had no guard at all and stayed at exit 0
// with "0 failures"/"OK" on the same injection, the same shape the item 6.2
// twelfth pass found across three of five POM_NAMES consumers. This guard is
// the direct, unconditional protection for this checker; the matching guards
// added to the other three are the same fix applied where it was missing
// outright.
if (!CLAIM_PATTERNS.length) {
  console.log("check-service-links");
  console.log("  FAIL empty CLAIM_PATTERNS list from tools/claim-patterns.js");
  process.exit(1);
}

// RULE 3 names: one list, defined once in tools/pom-names.js. The run stops
// outright on an empty union so a silently empty list can never present
// itself as a clean estate (the run-151 lesson).
const pom = require("./pom-names.js");
const POM_NAMES = pom.union(pom.WEIGHT_LOSS, pom.PHARMACY_FIRST,
  pom.CONTRACEPTION, pom.TRAVEL_VACCINES, pom.ANTIMALARIALS);
if (!POM_NAMES.length) {
  console.log("check-service-links");
  console.log("  FAIL empty POM name union from tools/pom-names.js");
  process.exit(1);
}

// Accepted medicine mentions, "<relative file path>::<name>" -> reason with
// a question id. Empty today: no generated page names any medicine.
const KNOWN_POM = {};

function rel(p) { return path.relative(REPO, p).replace(/\\/g, "/"); }

// Blank out HTML comments, keeping line numbers intact, so build notes that
// discuss the rules are not read as breaches of them.
function blankComments(text) {
  return text.replace(/<!--[\s\S]*?-->/g, function (block) {
    return block.replace(/[^\n]/g, " ");
  });
}

const data = JSON.parse(fs.readFileSync(path.join(REPO, "branches.json"), "utf8"));
const estateHosts = new Set();
const hostOfSlug = new Map();   // "<brandSlug>-<townSlug>" -> host
data.branches.forEach(function (b) {
  if (b.disposed || !b.website) return;
  const host = b.website.replace(/^https?:\/\//, "").replace(/\/+$/, "").toLowerCase();
  estateHosts.add(host);
  if (b.brandSlug && b.townSlug) hostOfSlug.set((b.brandSlug + "-" + b.townSlug).toLowerCase(), host);
});

// DISPOSED-BRANCH HOSTS, added on the item 6.2 quality pass (sixteenth),
// 2026-09-16. A disposed branch's domain is excluded from estateHosts above by
// the same `if (b.disposed ...) return;` guard, which is correct for every
// rule that reads "is this one of our current branch domains" - but it has a
// side effect nothing tested until this pass: once a host drops out of
// estateHosts, RULE 1's absolute-link branch treats ANY link to it as
// "external, out of scope by design" and skips it without a second look,
// forever, with no rule anywhere in this checker ever looking at it again.
// A cross-link some other branch's page still carries to a domain the group
// no longer owns - exactly the shape the 1 July 2026 Wilmslow disposal needed
// cleaning up by hand (Q2/Q3) - is invisible to RULE 1 from the moment of
// disposal onward, not just on the day it happens. Proved by injection on a
// scratch copy: marked gordonshorts_crosby disposed, removed its own
// generated pages (the correct disposal order, per every build-*.js's own
// `if (b.disposed) throw ...` guard), then added an absolute link from a
// Riddings page to www.gordonshortchemist.co.uk/pharmacy-first-gordon-short-
// crosby.html - the pre-fix checker exited 0, "clean", no mention of Gordon
// Short or the injected link anywhere in the output. Zero live branches are
// disposed today (Wilmslow was removed from branches.json entirely rather
// than marked disposed, so this exact code path has never fired against real
// data), so this is a latent gap, not a live breach - the same shape every
// 6.2 finding before this one has taken.
//
// disposedHosts is deliberately its own set, not folded into estateHosts:
// RULE 1 needs to tell "current branch domain" and "former branch domain"
// apart to report the right failure text. A host is only treated as disposed
// if NO live branch also publishes there, so a future sister-branch disposal
// (one of a shared-domain pair going while the other stays, which has not
// happened yet but which the Scorah/Fishlocks/McCanns pairing makes possible)
// correctly leaves the still-live sister's domain alone. Proved by injection,
// both directions: marking scorah_hazel disposed while scorah_bramhall (same
// host) stayed live and scorah_hazel's own pages were left in place correctly
// hit the PRE-EXISTING "page(s) not attributable to a branch host" fail
// (unrelated to this fix); with scorah_hazel's pages then removed too, a
// cross-link from Bramhall's own landing page to the now-gone Hazel Grove page
// was still caught, correctly, by the existing "stale target" rule rather than
// misclassified as "disposed-branch target", because www.scorah-chemists.co.uk
// is still a live estate host via Bramhall.
const disposedHostsRaw = new Set();
data.branches.forEach(function (b) {
  if (!b.disposed || !b.website) return;
  const host = b.website.replace(/^https?:\/\//, "").replace(/\/+$/, "").toLowerCase();
  disposedHostsRaw.add(host);
});
const disposedHosts = new Set(Array.from(disposedHostsRaw).filter(function (h) { return !estateHosts.has(h); }));

// BARE-DOMAIN NORMALISATION, added on the item 6.2 quality pass (twenty-second),
// 2026-11-20. Every host in branches.json's own `website` field carries a
// leading "www." (verified: all 13 live and all disposed-or-removed hosts),
// and estateHosts/disposedHosts above are built from that string verbatim,
// lowercased, with nothing stripped. RULE 1's absolute-link branch then asks
// `estateHosts.has(host)` / `disposedHosts.has(host)` against the RAW href
// host, so a link that names the bare domain - "https://cherrylanepharmacy.
// co.uk/..." rather than "https://www.cherrylanepharmacy.co.uk/..." - matches
// neither set and falls straight into "external, out of scope by design" at
// the `if (!estateHosts.has(host)) continue;` line below, however broken the
// path on it is. Proved by injection on a scratch copy: an absolute link to
// "cherrylanepharmacy.co.uk/this-page-does-not-exist.html" added to a Riddings
// page passed this checker clean (link counted, but not counted as an estate
// link, and no failure); the identical broken target written as "www.
// cherrylanepharmacy.co.uk/..." correctly FAILED as "stale target". Same
// false-negative shape item 6.2's sixteenth pass found for a disposed host,
// one layer earlier: a broken or cross-branch link is invisible to every rule
// below it the moment the href's host string does not exact-match what
// branches.json happens to carry. A bare-domain href resolves live on the
// same site as its "www." counterpart (standard DNS/webserver redirect
// behaviour), so this is a real gap in what gets CHECKED, not a claim that any
// bare-domain link found so far is itself broken - a full-estate sweep (pages,
// the six EXTRA_FILES, both EXTRA_JS_COPY_FILES) found zero bare-domain
// estate-host hrefs today, so the gap was latent, not a live breach, the same
// shape every 6.2 finding before this one has taken.
//
// FIX: every absolute href's host is normalised to branches.json's own
// "www."-form before any of RULE 1's existing checks run, so a bare-domain
// link to one of our hosts is treated exactly as its "www." form would be -
// same KNOWN-key shape, same disposed/cross-host/subpath/stale-target
// classification, same reported host string. bareToCanonicalHost is built
// from BOTH estateHosts and disposedHostsRaw (not just the live set), so a
// bare link to a disposed branch's old domain is caught by the
// "disposed-branch target" rule rather than slipping through normalisation
// first and being missed a different way. A host with no "www."-form match
// anywhere in branches.json (any genuinely external site) is left untouched
// and falls through to "external, out of scope by design" exactly as before.
// Verified by injection: the bare-domain injection above, re-run after this
// fix, now FAILS as "stale target" with an identical message to the "www."
// control; the full 1,000-link clean-tree baseline (177 pages, 6 EXTRA_FILES,
// 2 EXTRA_JS_COPY_FILES, 423 estate links, 6 KNOWN issues) is byte-identical
// before and after, so the fix changes nothing anywhere it was already right.
const bareToCanonicalHost = new Map();
Array.from(estateHosts).concat(Array.from(disposedHostsRaw)).forEach(function (h) {
  const bare = h.replace(/^www\./, "");
  if (!bareToCanonicalHost.has(bare)) bareToCanonicalHost.set(bare, h);
});
// PORT-SUFFIXED HOST NORMALISATION, added on the item 6.2 quality pass
// (twenty-third), 2026-11-22. normaliseHost() above strips a leading "www."
// before the bare-domain lookup, but did nothing about a trailing ":<port>"
// on the href's own host - and `abs[1]` captures everything up to the next
// "/", '"', "?" or "#", which includes a port if the href carries one. An
// absolute href naming "www.cherrylanepharmacy.co.uk:443" therefore normalised
// to itself (bareToCanonicalHost has no key for a port-suffixed string),
// never matched estateHosts or disposedHosts, and fell straight into
// "external, out of scope by design", however broken the path on it was -
// the same false-negative shape as the bare-domain gap immediately above,
// one layer further down the same normalisation step. PROVED BY INJECTION on
// a scratch copy (git archive HEAD, never the tracked repo): an absolute link
// to "https://www.cherrylanepharmacy.co.uk:443/this-page-does-not-exist.html"
// added to a Fishlocks Ainsdale page passed the pre-fix checker clean (link
// counted, but not counted as an estate link, no failure, estateLinkCount
// unchanged at 423); after the fix the identical link correctly FAILS as
// "stale target". A legitimate port-suffixed link to a page that DOES exist
// (the same branch's own homepage, "https://www.fishlockpharmacy.co.uk:443/")
// was proved NOT to be a new false positive: it is counted as an estate link
// and passes clean, same as its unport-suffixed form. No generator or page in
// the estate emits a port in any href today (full-estate grep found none), so
// this was a latent gap, not a live breach, the same shape every 6.2 finding
// before this one has taken. FIX: the port is stripped before the "www."-bare
// lookup, inside normaliseHost() itself, so every existing caller (both the
// disposedHosts.has() and estateHosts.has() checks) benefits with no other
// change; the full clean-tree baseline (177 pages, 6 EXTRA_FILES, 2
// EXTRA_JS_COPY_FILES, 1,000 links, 423 estate links, 6 KNOWN issues) is
// byte-identical before and after, since no live href carries a port.
//
// Item 6.2 quality pass (twenty-fourth), 2026-11-22. One more shape in the
// same normalisation family: a trailing root dot on the hostname
// ("www.fishlockpharmacy.co.uk.", a valid FQDN form meaning exactly the same
// host) was stripped nowhere, so a dead link written with it fell through to
// "external, out of scope by design" exactly as the bare-domain and
// port-suffixed gaps did before their own fixes. PROVED BY INJECTION on a
// scratch copy (git archive HEAD to /tmp, tracked repo never opened for
// writing): a trailing-dot absolute link to a non-existent page on our own
// host, appended to pharmacy-fishlocks-ainsdale.html, raised linkCount
// 1000 -> 1001 but left estateLinkCount at 423 and the run clean - counted,
// not checked. FIX: the trailing dot is stripped inside normaliseHost()
// itself, before the port strip, so every existing caller benefits with no
// other change. No live href in the estate carries a trailing dot today
// (full-estate grep found none), so this was a latent gap, not a live
// breach, the same shape every 6.2 finding before this one has taken.
function normaliseHost(h) {
  const noPort = h.replace(/:\d+$/, "").replace(/\.+$/, "");
  return bareToCanonicalHost.get(noPort.replace(/^www\./, "")) || noPort;
}

// PAGE_DIRS itself must exist in full before anything is counted from it. Added
// on the item 6.2 quality pass (fifteenth), 2026-09-15, after the same "stop
// rather than quietly weaken the rule" convention already applied to
// EXTRA_FILES and EXTRA_JS_COPY_FILES (both FAIL outright if a listed file is
// missing) was found NEVER to have been applied to PAGE_DIRS itself, the list
// RULE 1, RULE 2 and RULE 3 all depend on for the 177 generated pages. Until
// this pass, `if (!fs.existsSync(dir)) return;` inside the loop below meant an
// entire missing page directory was silently treated as zero pages: pageCount,
// linkCount and every failure count would simply be smaller, with no FAIL, no
// WARN and no line in the output naming what went missing. Proved by injection
// on a scratch copy (renamed modules/branch/pages away entire, restored
// afterwards): this checker exited 0, "clean", scanning 171 of the estate's
// 177 pages with no indication six pages and their links had vanished from
// coverage, while a sibling, tools/check-page-coverage.js, correctly failed
// the same injection with 7 failures (6 PAGE_MISSING plus its own DIR_MISSING)
// naming every missing page - so the fault class was backstopped estate-wide,
// but this checker's own silence was still real: a script run standalone (as
// every one of the 36 checkers is, individually, on every quality pass) would
// have reported false confidence with no warning at all. Now FAILS outright,
// naming every missing directory, before a single page is counted.
const missingPageDirs = PAGE_DIRS.filter(function (dir) { return !fs.existsSync(dir); });
if (missingPageDirs.length) {
  console.log("check-service-links");
  console.log("  FAIL  page director(y/ies) in PAGE_DIRS but not present: " + missingPageDirs.map(rel).join(", "));
  process.exit(1);
}

// Every page this repo generates, mapped to the ONE host that publishes it.
// Longest slug first, so scorah-hazel-grove is not swallowed by a shorter match.
const slugs = Array.from(hostOfSlug.keys()).sort(function (a, b) { return b.length - a.length; });
const generated = new Map();    // "<basename>.html" -> host
const unattributed = [];
PAGE_DIRS.forEach(function (dir) {
  fs.readdirSync(dir).filter(function (f) { return f.endsWith(".html"); }).forEach(function (f) {
    const name = f.toLowerCase();
    const slug = slugs.find(function (s) { return name.replace(/\.html$/, "").endsWith("-" + s); });
    if (!slug) { unattributed.push(name); return; }
    generated.set(name, hostOfSlug.get(slug));
  });
});
// A page nothing can attribute to a host cannot be checked at all, so it must
// stop the run rather than quietly weaken the rule for every other page.
if (unattributed.length) {
  console.log("check-service-links");
  console.log("  FAIL  page(s) not attributable to a branch host: " + unattributed.join(", "));
  process.exit(1);
}

const failures = [];
const knownHits = {};
const knownClaimHits = {};
const knownPomHits = {};
let pageCount = 0;
let extraCount = 0;
let linkCount = 0;
let estateLinkCount = 0;

// Shared by generated pages and the six EXTRA_FILES since the item 6.2
// quality pass (fourth), 2026-08-31 - previously this was the inline body of
// the PAGE_DIRS loop below. selfHost is the host a RELATIVE href on this file
// resolves on; pass null when the file is store-agnostic and cannot be
// attributed to one branch, in which case RULE 1 still checks any ABSOLUTE
// estate-host href, still skips a relative {{TOKEN}} placeholder (not a real
// URL - build-weight-loss-pages.js and build-travel-clinic-pages.js stamp a
// real value in per store), but reports any OTHER relative href as
// unattributable rather than silently passing it, the same "stop rather than
// quietly weaken the rule" convention already used below for a generated page
// with no matching branch host. RULE 2 and RULE 3 are unaffected by selfHost,
// since neither needs a host.
function scanFile(file, selfHost) {
  const visible = blankComments(fs.readFileSync(file, "utf8"));
  scanLinks(file, selfHost, visible);
  scanCopy(file, visible);
}

// RULE 2 and RULE 3 only, shared between generated/EXTRA_FILES pages (via
// scanFile above) and EXTRA_JS_COPY_FILES (called directly, skipping RULE 1 -
// see "JS-INJECTED COPY" in the header comment for why).
function scanCopy(file, visible) {
  const lines = visible.split(/\r?\n/);
  const claimHitLine = new Set();

  // RULE 2 - claims in visible copy
  lines.forEach(function (line, i) {
    // One report per line: a single sentence can trip two patterns at once
    // ("lose up to 22.5% of your body weight" trips both), and reporting it
    // twice makes the output read as two defects.
    const pair = CLAIM_PATTERNS.find(function (p) { return p[0].test(line); });
    if (!pair) return;
    claimHitLine.add(i);
    const claimKey = Object.keys(KNOWN_CLAIM).find(function (k) {
      const parts = k.split("::");
      return parts[0] === rel(file) && line.indexOf(parts[1]) !== -1;
    });
    if (claimKey) { knownClaimHits[claimKey] = (knownClaimHits[claimKey] || 0) + 1; return; }
    failures.push({
      file: rel(file),
      rule: "claim",
      text: "line " + (i + 1) + " (" + pair[1] + "): " + line.trim().slice(0, 160)
    });
  });

  // RULE 2, LINE WRAP - added on the item 6.2 quality pass (seventeenth),
  // 2026-09-17. See "LINE-WRAP CLAIMS" in the header comment above. The
  // per-line scan above cannot see a claim phrase a hand editor has wrapped
  // across two adjacent physical lines - a real, demonstrated formatting
  // convention in this exact file family (cherry-lane-old-weight-loss-
  // replacement.html's own legitimate <p> at lines 8-9 wraps mid-sentence).
  // Tests each adjacent line PAIR, whitespace-collapsed and joined by a
  // single space, and only when NEITHER line alone already matched, so a
  // claim already caught per-line is never reported twice. Deliberately
  // pairwise rather than joining the whole file into one string:
  // CLAIM_PATTERNS' own [^.\n]{0,30/40} gaps already bound how far a match
  // can reach, but bridging only ADJACENT lines keeps the check to the exact
  // wrap shape the evidence shows, not every line in the file against every
  // other. Whitespace is collapsed to a single space before testing, since
  // the hand indentation on the wrapped continuation line (five spaces in
  // the live example) would otherwise put more than one space between the
  // two halves of a fixed two-word phrase like "delivers results" and the
  // pattern would not match.
  const nonBlank = [];
  lines.forEach(function (line, i) { if (line.trim() !== "") nonBlank.push(i); });
  for (let k = 0; k < nonBlank.length - 1; k++) {
    const i = nonBlank[k], j = nonBlank[k + 1];
    if (claimHitLine.has(i) || claimHitLine.has(j)) continue;
    const joined = (lines[i] + " " + lines[j]).replace(/\s+/g, " ");
    const pair = CLAIM_PATTERNS.find(function (p) { return p[0].test(joined); });
    if (!pair) continue;
    const claimKey = Object.keys(KNOWN_CLAIM).find(function (k2) {
      const parts = k2.split("::");
      return parts[0] === rel(file) && joined.indexOf(parts[1]) !== -1;
    });
    if (claimKey) { knownClaimHits[claimKey] = (knownClaimHits[claimKey] || 0) + 1; continue; }
    failures.push({
      file: rel(file),
      rule: "claim (line wrap)",
      text: "lines " + (i + 1) + "-" + (j + 1) + " (" + pair[1] + "): " + joined.trim().slice(0, 160)
    });
  }

  // RULE 3 - POM medicine name in visible copy, whole page
  lines.forEach(function (line, i) {
    const hit = pom.findMedicine(line, POM_NAMES);
    if (!hit) return;
    const pomKey = rel(file) + "::" + hit;
    if (KNOWN_POM[pomKey]) { knownPomHits[pomKey] = (knownPomHits[pomKey] || 0) + 1; return; }
    failures.push({
      file: rel(file),
      rule: "medicine",
      text: "line " + (i + 1) + ": names \"" + hit + "\" in visible copy"
    });
  });
}

function scanLinks(file, selfHost, visible) {
  {
    // RULE 1 - link targets
    //
    // WIDENED on the item 6.2 quality pass, 2026-08-13. The rule used to match
    // one link shape only: an ABSOLUTE link, to an estate host, ending .html.
    // The generators emit three shapes, and that pattern read 6 of the 421
    // estate-internal links on the 177 generated pages. The other 415 were
    // covered by no rule at all:
    //   - 244 RELATIVE hrefs (contraception-*.html, earache-treatment-*.html
    //     and the rest of the service cross-links). These are the exact class
    //     item 6.2 is about, a dead cross-link or a stale permalink, and the
    //     Riddings switch permalink found live by the 6.2 sweep is this shape.
    //   - 171 bare-host homepage links (https://www.cherrylanepharmacy.co.uk
    //     with no path). Legitimate, but they were not counted either, so the
    //     "estate link" tally under-reported the estate by a factor of 70.
    //   - extensionless estate paths. None in the repo today, but /clinic-prices
    //     is precisely the shape the 6.2 sweep found broken live on 8 sites,
    //     and the old pattern could not have seen it if a generator emitted it.
    // No defect was in the blind spot on the day it was widened: all 244
    // relative targets resolve to pages this repo generates. The gap was the
    // finding, the same shape as the check-em-dashes.js gap on 2026-08-12.
    let m;
    // BOTH quote styles since 2026-08-30 (third 6.2 quality pass). Every href
    // the generators emit today is double-quoted (1,705 of 1,705), but the rule
    // read double quotes only, so a single-quoted href - hand-added, or emitted
    // by a future generator change - was read by no rule at all. Proved by
    // injection before the widening: a single-quoted link to a dead estate page
    // and a single-quoted cross-host link both passed this checker; the same
    // target double-quoted failed. Clean-tree counts are identical before and
    // after (177 pages, 987 links, 421 estate, 6 known), so the rule is not
    // weaker anywhere it was already strong.
    const re = /href\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
    while ((m = re.exec(visible))) {
      const href = (m[1] !== undefined ? m[1] : m[2]).trim();
      if (!href || /^(mailto:|tel:|javascript:|data:|#)/i.test(href)) continue;
      linkCount++;

      // UNSTAMPED TOKEN, moved up to cover BOTH link shapes - added on the item
      // 6.2 quality pass (twenty-sixth), 2026-11-29. Until this pass the "{{"
      // check sat inside the relative-href branch only (see "UNSTAMPED TOKENS"
      // in the header comment above), so an href that happened to match the
      // ABSOLUTE pattern below (anything starting "//" or "http(s)://") never
      // reached it at all: a token sitting inside the HOST position of an
      // otherwise absolute-shaped href (e.g. "https://{{BRAND_HOST}}/page.html")
      // is captured whole by abs[1], fails every known-host lookup the same way
      // a genuinely external domain would, and falls straight into "external,
      // out of scope by design" below - silently, the same false-negative shape
      // every host-normalisation gap in this rule has taken since 2026-08-14.
      // PROVED BY INJECTION on a scratch copy (git archive HEAD to a disposable
      // native-machine temp directory, tracked repo never opened for writing):
      // an absolute-shaped href carrying an unstamped "{{BRAND_HOST}}" token in
      // the host position, appended to modules/switch/weebly.html (a live-pasted
      // shared paste template, not one of the two TOKEN_TEMPLATE_FILES), passed
      // the pre-fix checker clean - linkCount rose 1000 to 1001, estateLinkCount
      // stayed at 423, 6 known issues, exit 0, no mention of the injected href
      // anywhere in the output. FIX: the check now runs on every href, before
      // the absolute/relative split, so it catches an unstamped token regardless
      // of which shape it sits inside. Re-run against the same injection: FAIL
      // "unreplaced token", naming the file and the raw href, identical wording
      // to the pre-existing relative-href case. NEGATIVE CONTROL: the identical
      // absolute-token shape injected into DRAFT-weight-loss-copy.html (one of
      // the two TOKEN_TEMPLATE_FILES) stays clean, confirming the exemption
      // still applies regardless of which shape the file's own placeholder
      // takes. Restored, sha256-reconfirmed identical both files both directions
      // throughout. Full clean-tree baseline unchanged (177 pages, 6 EXTRA_FILES,
      // 2 EXTRA_JS_COPY_FILES, 1,000 links, 423 estate links, 6 known issues),
      // so the fix changes nothing anywhere it was already right. No live href
      // in the estate carries a token inside an absolute-shaped URL today (full-
      // estate grep found none), so this was a latent gap, not a live breach,
      // the same shape every 6.2 finding before this one has taken.
      if (href.indexOf("{{") !== -1) {
        if (TOKEN_TEMPLATE_FILES.has(rel(file))) continue; // legitimate template placeholder
        failures.push({
          file: rel(file),
          rule: "unreplaced token",
          text: "href \"" + href + "\" still carries an unstamped template placeholder"
        });
        continue;
      }

      // Host, then path up to any query string or fragment. NOT anchored at the
      // end: an absolute URL carrying a query (fonts.googleapis.com/css2?family=)
      // must still be recognised as absolute, or it falls through to the
      // relative branch and is reported against a host it never had.
      const abs = href.match(/^(?:https?:)?\/\/([^\/"?#]+)([^"?#]*)/i);
      let host;
      let pth;

      if (abs) {
        host = normaliseHost(abs[1].toLowerCase());
        if (disposedHosts.has(host)) {
          // A domain that used to be one of ours. RULE 1's own "cross-host
          // target" and "stale target" rules below cannot see this shape,
          // since both only run once a link has already been accepted as
          // pointing at a CURRENT estate host - see "DISPOSED-BRANCH HOSTS"
          // above for how this was found and proved.
          const disposedPth = (abs[2] || "/").replace(/^\/+/, "");
          const disposedKey = host + (disposedPth ? "/" + disposedPth.toLowerCase() : "");
          if (KNOWN[disposedKey]) { knownHits[disposedKey] = (knownHits[disposedKey] || 0) + 1; continue; }
          failures.push({
            file: rel(file),
            rule: "disposed-branch target",
            text: "links to " + disposedKey + ", a branch domain no longer in the group (marked disposed in branches.json)"
          });
          continue;
        }
        if (!estateHosts.has(host)) continue;   // external, out of scope by design
        pth = abs[2] || "/";
      } else {
        // Relative href: resolves on the host of the page it sits on, which is
        // why selfHost, not the estate as a whole, is the right question to ask.
        // Same-page anchors and query strings are stripped first. The "{{"
        // token check used to live here, relative-only; moved up to run on
        // every href before the absolute/relative split - see the comment
        // above linkCount++ (item 6.2 quality pass, twenty-sixth, 2026-11-29).
        if (!selfHost) {
          failures.push({
            file: rel(file),
            rule: "unattributed relative link",
            text: "relative href \"" + href + "\" but this file has no single branch host to check it against"
          });
          continue;
        }
        host = selfHost;
        pth = href.split("?")[0].split("#")[0];
        if (!pth) continue;                     // same-page anchor only
      }
      estateLinkCount++;

      pth = pth.replace(/^\/+/, "");
      if (pth === "") continue;                 // homepage, always exists

      const key = host + "/" + pth.toLowerCase();

      // Weebly publishes every page at the site root, so a directory in the
      // path cannot resolve, whatever the filename on the end of it is.
      if (pth.indexOf("/") !== -1) {
        if (KNOWN[key]) { knownHits[key] = (knownHits[key] || 0) + 1; continue; }
        failures.push({
          file: rel(file),
          rule: "subpath",
          text: "links to " + key + ", and Weebly publishes at the site root, so a directory cannot resolve"
        });
        continue;
      }

      const owner = generated.get(pth.toLowerCase());
      if (owner === host) continue;             // generated for this host, resolves
      if (KNOWN[key]) { knownHits[key] = (knownHits[key] || 0) + 1; continue; }

      // Generated here but for another branch domain: the file exists, the link
      // still 404s, and only a host-aware rule can tell the two apart.
      if (owner !== undefined) {
        failures.push({
          file: rel(file),
          rule: "cross-host target",
          text: "links to " + key + ", but that page is generated for " + owner + ", so it 404s on " + host
        });
        continue;
      }

      // An estate path with no .html is a page this repo cannot own or keep
      // correct, so it needs a reason on the record rather than silence.
      const rule = /\.html$/i.test(pth) ? "stale target" : "unverifiable estate path";
      failures.push({
        file: rel(file),
        rule: rule,
        text: "links to " + key + ", which this repo does not generate"
      });
    }
  }
}

// PAGE_DIRS is already confirmed to exist in full by the missingPageDirs guard
// above, which runs and can exit the process before this second pass over the
// same list, so no existsSync guard is repeated here.
PAGE_DIRS.forEach(function (dir) {
  fs.readdirSync(dir).filter(function (f) { return f.endsWith(".html"); }).forEach(function (f) {
    const file = path.join(dir, f);
    pageCount++;
    // The host this page is published to. A relative href on it resolves here
    // and nowhere else, which is what makes a cross-branch link a live 404.
    const selfHost = generated.get(f.toLowerCase());
    scanFile(file, selfHost);
  });
});

// The six non-generated public-copy files - see tools/extra-public-copy-files.js
// and the header comment above. A listed file that no longer exists fails the
// run rather than being skipped quietly, the same convention as the
// unattributed-page check above and as check-em-dashes.js's own copy of this
// list.
const missingExtra = [];
EXTRA_FILES.forEach(function (file) {
  if (!fs.existsSync(file)) { missingExtra.push(rel(file)); return; }
  extraCount++;
  const slug = EXTRA_LINK_HOST_SLUG[rel(file)];
  const selfHost = slug ? (hostOfSlug.get(slug) || null) : null;
  scanFile(file, selfHost);
});
if (missingExtra.length) {
  console.log("check-service-links");
  console.log("  FAIL  file(s) listed in tools/extra-public-copy-files.js but not present: "
    + missingExtra.join(", "));
  process.exit(1);
}

// The two JS files that inject patient-facing copy at runtime - see
// "JS-INJECTED COPY" above. RULE 2 and RULE 3 only, via scanCopy() directly
// (not scanFile(), which would also run RULE 1's href scan against the JS
// source and misread its own string concatenation as a link). A listed file
// that no longer exists fails the run, the same convention as EXTRA_FILES.
let jsCopyCount = 0;
const missingJsCopy = [];
EXTRA_JS_COPY_FILES.forEach(function (file) {
  if (!fs.existsSync(file)) { missingJsCopy.push(rel(file)); return; }
  jsCopyCount++;
  const visible = blankComments(fs.readFileSync(file, "utf8"));
  scanCopy(file, visible);
});
if (missingJsCopy.length) {
  console.log("check-service-links");
  console.log("  FAIL  file(s) listed in EXTRA_JS_COPY_FILES but not present: "
    + missingJsCopy.join(", "));
  process.exit(1);
}

// A KNOWN entry that no longer fires means the fix landed; the entry must go.
const stale = Object.keys(KNOWN).filter(function (k) { return !knownHits[k]; })
  .concat(Object.keys(KNOWN_CLAIM).filter(function (k) { return !knownClaimHits[k]; }))
  .concat(Object.keys(KNOWN_POM).filter(function (k) { return !knownPomHits[k]; }));

console.log("check-service-links");
console.log("  " + pageCount + " generated page(s), " + extraCount
  + " non-generated public-copy file(s), " + jsCopyCount + " JS copy source(s), " + linkCount + " link(s), "
  + estateLinkCount + " of them to our own " + estateHosts.size + " branch domains");
Object.keys(knownHits).forEach(function (k) {
  console.log("  KNOWN " + k + " (" + knownHits[k] + " reference(s)): " + KNOWN[k]);
});
Object.keys(knownClaimHits).forEach(function (k) {
  console.log("  KNOWN CLAIM " + k.split("::")[1] + " in " + k.split("::")[0] + ": " + KNOWN_CLAIM[k]);
});
Object.keys(knownPomHits).forEach(function (k) {
  console.log("  KNOWN POM " + k.split("::")[1] + " in " + k.split("::")[0] + ": " + KNOWN_POM[k]);
});

if (stale.length) {
  console.log("");
  console.log("FAILURES - KNOWN entries that no longer apply (remove them):");
  stale.forEach(function (k) { console.log("  FAIL  stale KNOWN key: " + k); });
}

if (failures.length) {
  console.log("");
  console.log("FAILURES (" + failures.length + "):");
  failures.forEach(function (f) {
    console.log("  FAIL  [" + f.rule + "] " + f.file + ": " + f.text);
  });
  console.log("");
  console.log("Fix at source in the generator, then regenerate. A tile that promises an");
  console.log("outcome, or points at a page this repo cannot keep compliant, is the two");
  console.log("ways a weight loss service ends up advertising what it must not.");
}

if (failures.length || stale.length) process.exit(1);

console.log("");
console.log("check-service-links: clean, "
  + (Object.keys(knownHits).length + Object.keys(knownClaimHits).length + Object.keys(knownPomHits).length)
  + " known issue(s) awaiting a decision.");
