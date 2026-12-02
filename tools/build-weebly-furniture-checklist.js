/*
  build-weebly-furniture-checklist.js

  Generates WEEBLY_FURNITURE_CHECKLIST.md at the repo root: a per-site
  correction checklist for the estate-wide Weebly furniture sweep Rishi
  answered for on Q39 ("One Weebly furniture sweep across all 14 sites in
  a single supervised session, working from a per-site correction
  checklist this repo generates from branches.json. The faults are three
  repeating kinds, the correct values are already held here, and a
  checklist means the session is mechanical rather than investigative.")

  Q39's note explicitly invites an unattended run to build this: "The
  checklist in options 1 and 2 is work an unattended run can do, because
  it is a repo file composed from branches.json and needs no Weebly
  access. Say the word and a later run can build it." It had not been
  built as of the 2026-09-15 cross-reference addendum on Q39. This script
  is that build.

  WHAT THIS DOES: for every trading branch, prints the CORRECT values
  (trading name, full street, locality, postcode, region, phone, NHS
  mailbox, general email) read live from branches.json, so the paster
  never has to guess or re-derive a fact this repo already holds right.

  WHAT THIS DOES NOT DO: it does not know what the live Weebly furniture
  currently says on every page of every site - no generator or checker in
  this repo can reach hand-pasted Weebly chrome (that is the entire
  premise of Q36/Q37/Q39/Q41/Q43). Where a specific wrong value HAS been
  read live and recorded during the audit, it is quoted below the correct
  value with its source question id and the date it was last reconfirmed,
  so the paster can search-and-replace with confidence. Where a site has
  not yet been read for furniture faults, it says so plainly rather than
  implying it is clean - "not yet read" is not "verified correct".

  Run: node tools/build-weebly-furniture-checklist.js
  Out: WEEBLY_FURNITURE_CHECKLIST.md
*/

var fs = require("fs");
var path = require("path");

// Known live findings, keyed by branch id. Each entry is sourced from a
// specific QUESTIONS.json id and the AGENT_WORKLIST.md pass that most
// recently reconfirmed it. Do not add an entry here without a source -
// this file's whole value is that nothing in it is guessed.
var KNOWN_FINDINGS = {
  cherrylane_liverpool: {
    site: "cherrylanepharmacy.co.uk",
    source: "Q36",
    items: [
      'Site footer publishes the NHS mailbox as "pharmacy.FA226@mhs.net" ' +
        '(m instead of n) - should read "pharmacy.FA226@nhs.net". Confirmed ' +
        "live on at least five pages as of 2026-09-15: contraception-cherry-" +
        "lane-walton.html, switch-prescriptions-cherry-lane-walton.html, " +
        "pharmacy-first-cherry-lane-walton.html, weight-loss-clinic-walton.html " +
        "(legacy stub) and weight-loss-clinic-cherry-lane-walton.html " +
        "(current generated page). A 2026-08-11 hand-fix on index.html and " +
        "contact-us.html removed the NHS mailbox from the footer entirely " +
        "rather than correcting it (those two pages now show only " +
        "Cherry@rbhealth.co.uk, no NHS mailbox at all) - make every page " +
        "consistent by publishing the correct NHS mailbox, not by removing it.",
      "Site-wide footer strip reads \"Open Mon-Fri 9am-6:30pm, Sat " +
        "9am-5pm, Sun closed\" with en dashes joining the day range and " +
        "each time range - should be plain hyphens, matching the Q7 fix " +
        "already applied to the generated pages and paste sheets. Confirmed " +
        "live 2026-10-20 (item 5.1, full-estate sweep). The homepage's own " +
        '"Blood Testing" services bullet, by contrast, has already been ' +
        're-pasted correctly on this site ("Obtain fast results for your ' +
        'blood tests. When was the last time you had yours checked?", split ' +
        "at a full stop, no dash) - do not re-introduce the en dash there.",
    ],
  },
  fishlocks_ainsdale: {
    site: "fishlockpharmacy.co.uk (shared with Eccleston)",
    source: "Q37",
    items: [
      'Weebly contact block heads its Ainsdale column "Fishlock Pharmacy, ' +
        'Ainsdale, Southport" - the word is "Fishlock", should be "Fishlocks".',
      'The legal line below reads "Fishlock Chemist (GPhC no. 1121085 and ' +
        '1034673)" - should be "Fishlocks Chemist".',
      'The same contact block prints the street as "17 Station Rd" - should ' +
        'be "17 Station Road" in full (branches.json, matches every ' +
        "generated page).",
      "A SEPARATE, CORRECT trust-bar footer block already exists on the " +
        'same pages, reading "Fishlocks Chemist - two local NHS pharmacies ' +
        'in Ainsdale & Eccleston" with the Ainsdale street given correctly ' +
        'in full - do not "fix" that block, it is already right. Check ' +
        "which block wins once the wrong contact block above is corrected.",
      "Homepage \"Our Services Include\" list, Blood Testing bullet, reads " +
        '"Get fast results for your blood tests - when was the last ' +
        'time you had yours checked?" with an en dash before "when" - ' +
        "should be a full stop, matching the Q7 fix (split at a full stop, " +
        "no dash). This homepage has no site-wide footer hours clause " +
        "(the shared trust-bar footer above is the only footer block, and " +
        "it carries no en dash). Confirmed live 2026-10-20 (item 5.1, " +
        "full-estate sweep).",
    ],
  },
  fishlocks_eccleston: {
    site: "fishlockpharmacy.co.uk (shared with Ainsdale)",
    source: "Q37",
    items: [
      'Weebly contact block heads its Eccleston column "Fishlock Pharmacy, ' +
        'Eccleston, Chorley" - should be "Fishlocks Chemist" (or "Fishlocks ' +
        'Pharmacy"), matching the Ainsdale column\'s own correction.',
      'The shared legal line "Fishlock Chemist (GPhC no. 1121085 and ' +
        '1034673)" covers both branches - fix once, fixes both.',
      "Shares the one homepage with Ainsdale, so the Blood Testing bullet's " +
        "en dash noted under fishlocks_ainsdale above covers both branches - " +
        "fix once, fixes both.",
    ],
  },
  mccanns_aigburth: {
    site: "mccannspharmacy.co.uk (shared with Sandringham)",
    source: "Q39",
    items: [
      'Weebly-native contact block and legal footer name the business ' +
        '"McCann\'s Pharmacy" (apostrophe form) throughout - should be ' +
        '"McCanns Chemist" (no apostrophe), matching branches.json and all ' +
        "26 generated pages for this brand. Reconfirmed live 2026-09-15 as " +
        '"McCann\'s Pharmacy - Aigburth" in the footer.',
      'The same furniture abbreviates the sister branch\'s street to "112 ' +
        'Aigburth Rd" - should be "112 Aigburth Road" in full (this is ' +
        "Aigburth's own address, so getting it right matters for this " +
        "branch's own page too).",
      "The Aigburth \"Opening Hours\" contact-page block uses spaced en " +
        "dashes throughout each day's time ranges (e.g. \"Monday 9am " +
        "- 1pm, 2pm - 6pm\") rather than hyphens - six lines, " +
        "twelve dashes. Different location from the Q7/5.1 fix (that " +
        "covered the switch pages and the generated-page footer, not this " +
        "Weebly-native contact block), so not yet corrected. Confirmed " +
        "live 2026-10-20 (item 5.1, full-estate sweep).",
      "The same contact block's own \"Address\" line prints this " +
        "branch's email in lowercase, \"aigburth@rbhealth.co.uk\" - " +
        "branches.json holds \"Aigburth@rbhealth.co.uk\" (capital A). " +
        "This shared page's site-wide footer carries no email at all for " +
        "either branch (phone only), so there is no second block to " +
        "disagree with here, unlike Smartts or Coleman and Leighs - the " +
        "one email shown is simply wrong against the data. Confirmed " +
        "live 2026-12-02 (item 5.3, Q8 quality pass).",
    ],
  },
  mccanns_sandringham: {
    site: "mccannspharmacy.co.uk (shared with Aigburth)",
    source: "Q39",
    items: [
      'Same wrong brand name as Aigburth: "McCann\'s Pharmacy" should be ' +
        '"McCanns Chemist". Reconfirmed live 2026-09-15 as "McCann\'s ' +
        'Pharmacy - Sandringham Medical Centre" in the footer.',
      'The medical centre name is misspelled "Sandrigham" - should be ' +
        '"Sandringham".',
      "The Sandringham \"Opening Hours\" contact-page block uses the same " +
        "spaced en dashes as Aigburth's (e.g. \"Monday 9am - 1pm, 2pm " +
        "- 6:00pm\") - same fault, same fix, separate block on the " +
        "same shared page. Confirmed live 2026-10-20 (item 5.1, " +
        "full-estate sweep).",
      "Same \"Address\" line email-case fault as Aigburth, same shared " +
        "page: \"sandringham@rbhealth.co.uk\" lowercase against " +
        "branches.json's \"Sandringham@rbhealth.co.uk\". Fix once on this " +
        "shared page, fixes both branches' lines. Confirmed live " +
        "2026-12-02 (item 5.3, Q8 quality pass).",
    ],
  },
  skchemists_bootle: {
    site: "skchemist.co.uk",
    source: "Q39 (addendum, item 4.11 eighteenth pass)",
    items: [
      "contactus.html's Feedback/Complaints paragraph is missing its phone " +
        'number entirely: "...give us a call on and speak to our pharmacist ' +
        'manager." - insert the branch phone, 0151 944 1013, before "and ' +
        'speak". Confirmed by screenshot and accessibility tree, not a ' +
        "text-extraction artefact - genuinely absent from the page.",
      "Homepage Blood Testing bullet (\"Get fast results for your blood " +
        "tests - when was the last time you had yours checked?\") and " +
        "the site-wide footer's opening-hours clause (\"Open Mon-Fri " +
        "9am-6pm, Sat & Sun closed\") both still carry the pre-Q7 en " +
        "dash - should be a full stop and plain hyphens respectively, " +
        "matching the Q7 fix. Confirmed live 2026-10-20 (item 5.1, " +
        "full-estate sweep), same pattern as Riddings and Tiffenbergs.",
      "The page's own \"Contact Us\" address block prints the branch " +
        "email in lowercase, \"sk@rbhealth.co.uk\" - branches.json holds " +
        "\"SK@rbhealth.co.uk\". The site-wide footer on the SAME page " +
        "correctly reads \"SK@rbhealth.co.uk\", so the two blocks " +
        "disagree with each other, the same address-block-only shape as " +
        "Smartts and Riddings. Confirmed live 2026-12-02 (item 5.3, Q8 " +
        "quality pass).",
    ],
  },
  hirshmans_ainsdale: {
    site: "hirshmanspharmacy.co.uk",
    source: "Q41",
    items: [
      "The contact-us page's TOP contact block publishes the NHS mailbox " +
        "pharmacy.FW378@nhs.net as the patient contact address, alongside " +
        "the generated footer strip's Hirshmans@rbhealth.co.uk, with " +
        "nothing distinguishing which is for what. Decision made: replace " +
        "the nhs.net address in the top block with Hirshmans@rbhealth.co.uk, " +
        "so the page publishes one route to the branch. Keep the NHS " +
        "mailbox in branches.json for NHS use, just stop advertising it to " +
        "patients.",
      "The contact-us page's MIDDLE address block also publishes the nhs.net " +
        "address a second time (so it appears twice on one page against the " +
        "correct address once) - apply the same fix there.",
      'The top contact block splits the address across a line break as ' +
        '"56-62 Sherwood House," / "Station Road" and omits the postcode ' +
        "PR8 3HW entirely - should read the full address on one line ending " +
        "PR8 3HW, matching branches.json.",
      'The phone is printed unspaced as "01704577376" - should read ' +
        '"01704 577376" (spaced), matching the footer, the GBP pack and ' +
        "branches.json.",
      'The locality is printed across two lines as "Ainsdale" then ' +
        '"Southport" - not factually wrong (Southport is the correct Royal ' +
        "Mail post town for PR8 3HW) but inconsistent with the single " +
        'source of truth, which holds addressLocality "Ainsdale" only. ' +
        "Pick one rendering and use it everywhere on the page.",
      "The OLD (pre-replacement) Pharmacy First page for this branch " +
        '(pharmacy-first-service-ainsdale.html) is a separate, worse case: ' +
        'its own contact section prints the phone as "017014577376" (12 ' +
        "digits, does not dial at all) and the street as \"64 Station Road\" " +
        '(wrong number - should be "17 Station Road"). This page is no ' +
        "longer Post A's target after the 2026-09-14 repoint, so it is now " +
        "orphaned rather than a hard stop, but it is still live and " +
        "indexed and should be corrected or retired in the same sweep.",
      "The same nhs.net-instead-of-general-email pattern was also found on " +
        "this branch's OLD site-wide footer block, appearing on the old " +
        "Pharmacy First page, switch page, travel page and weight loss " +
        "page alike - fixing the footer element once should clear all of " +
        "them, but check each page after the fix rather than assuming.",
      "Homepage Blood Testing bullet and the site-wide footer's opening-" +
        "hours clause (\"Open Mon-Fri 8:30am-1pm, 2pm-6pm, " +
        "Sat 9am-1pm, 2pm-5:30pm, Sun closed\") both still carry " +
        "the pre-Q7 en dash - this is the finding this item's twentieth " +
        "quality pass (2026-10-14) first identified on this site, " +
        "reconfirmed live 2026-10-20 (item 5.1, full-estate sweep).",
    ],
  },
  scorah_bramhall: {
    site: "scorah-chemists.co.uk (shared with Hazel Grove)",
    source: "Q43 (ANSWERED 2026-09-29 - see note below)",
    items: [
      'Site-wide footer strip reads "Bramhall: 61 North Park Road, ' +
        'Bramhall, SK7 3LQ" - the house number is truncated, should read ' +
        '"61-63 North Park Road" in full. This part is unambiguously wrong ' +
        "and safe to fix regardless of the county wording below. " +
        "Also found truncated the same way in the shared Pharmacy First " +
        "page's own Bramhall contact section, alongside an unspaced phone " +
        '"01614393744" (should read "0161 439 3744"). Confirmed live again ' +
        "2026-12-01 (item 4.4 quality pass): same truncation ALSO appears " +
        'inside a site-wide JSON-LD "@graph" schema block injected on every ' +
        "page of this domain (Posts A to D all checked), not only in " +
        "visible text - that block's Bramhall entry carries " +
        '"streetAddress":"61 North Park Road" and omits addressRegion ' +
        "entirely (Hazel Grove's entry in the same block is correct on " +
        "every other field and also has no addressRegion, so the missing " +
        "region looks like this schema block's own design rather than a " +
        "typo). This matters more than the visible-text version because " +
        "Google reads structured data for entity resolution before visible " +
        "copy (see CLAUDE.md's JSON-LD section) - worth fixing in the same " +
        "session as the visible text, not assumed covered by it.",
      'ANSWERED: the Weebly contact block above the footer reads "61-63 ' +
        'North Park Road, Bramhall, Cheshire SK7 3LQ" - branches.json and ' +
        'this branch\'s own generated-page JSON-LD both say "Greater ' +
        'Manchester". Rishi answered via the portal 2026-09-29: "Fix both ' +
        "on scorah-chemists.co.uk at the next supervised Weebly session, " +
        "and check the same two things on the other 13 sites while in " +
        "there. The truncated house number is a NAP mismatch against the " +
        "Google profile and against every generated page on the same " +
        "domain, and Cheshire has now been found twice, so it is likely a " +
        'pattern rather than one typo." Fix the house number and correct ' +
        'the county to "Greater Manchester" (this tool\'s whole premise is ' +
        "printing the value branches.json already holds right) at the next " +
        "supervised session, and sweep the other 13 sites for the same " +
        "two faults while in there, per that answer.",
      "Site-wide footer strip reads \"Bramhall opening hours: Mon-Fri " +
        "9am-6pm, Sat 9am-1pm, Sun closed\" with en dashes - " +
        "should be plain hyphens, matching the Q7 fix. This homepage has " +
        "no \"Our Services Include\" bullet list (older page template), " +
        "so the Blood Testing en-dash pattern found on most other sites " +
        "does not apply here. Confirmed live 2026-10-20 (item 5.1, " +
        "full-estate sweep).",
      "Site-wide footer's ownership line reads \"Scorah Chemist which is " +
        "owned by RB Healthcare Ltd\" - singular \"Chemist\", dropping the " +
        "trailing s. The trading name is \"Scorah Chemists\" (branches.json " +
        "brandLabel, pinned in tools/check-brand-spelling.js CANONICAL). " +
        "Exactly the rule 2 near-miss family that checker derives and would " +
        "catch instantly in any generated page or paste sheet; it is live-" +
        "only Weebly furniture, outside every checker's reach, which is why " +
        "this file exists. Found live on the Infected insect bite page " +
        "(insect-bite-treatment-scorah-bramhall.html), a page not " +
        "previously sampled by any pass of this item. Confirmed live " +
        "2026-11-22 (item 3.2, thirty-second-or-so quality pass).",
    ],
  },
  scorah_hazel: {
    site: "scorah-chemists.co.uk (shared with Bramhall)",
    source: "Q43 (ANSWERED 2026-09-29 - see note below)",
    items: [
      "The shared Pharmacy First page's Hazel Grove contact section prints " +
        'the phone and NHS email unspaced/uncapitalised: "Phone:01625872267" ' +
        '(should read "01625 872267", spaced, matching branches.json) and ' +
        '"Email:pharmacy.FKD04@nhs.net" run together with the label, no ' +
        "space after the colon.",
      "Same county fault as Bramhall applies here if this branch's own " +
        "furniture states a county - branches.json holds Greater " +
        'Manchester. ANSWERED (Q43, 2026-09-29): correct to "Greater ' +
        'Manchester" at the next supervised Weebly session, same sweep as ' +
        "Bramhall's. The site-wide JSON-LD \"@graph\" block confirmed live " +
        "2026-12-01 (item 4.4 quality pass) has no addressRegion field for " +
        "either branch, so there is no county value to correct there, only " +
        "the field to add if the next session chooses to.",
      "Shares the one homepage and footer with Bramhall, so the footer " +
        "en-dash finding noted under scorah_bramhall above (\"Hazel Grove " +
        "opening hours: Mon-Fri 9am-6pm, Sat & Sun closed\") " +
        "covers both branches - fix once, fixes both. Confirmed live " +
        "2026-10-20 (item 5.1, full-estate sweep).",
      "Shares the same footer ownership line as Bramhall, so the " +
        "\"Scorah Chemist\" (singular) near-miss noted under scorah_bramhall " +
        "above covers both branches - fix once, fixes both. Confirmed live " +
        "2026-11-22 (item 3.2, thirty-second-or-so quality pass).",
    ],
  },
  riddings_timperley: {
    site: "the live Riddings Timperley site (pre-Phase-3 paste)",
    source: "worklist item 4.3 quality-pass notes",
    items: [
      'The contact block reads "Timperley, Cheshire" - branches.json holds ' +
        'addressRegion "Greater Manchester". Same county fault as Scorah ' +
        "(Q43's reasoning was partly anchored on this branch too - " +
        'Rishi\'s reply named "Timperly and Bramhall" together). ANSWERED ' +
        '(Q43, 2026-09-29): correct to "Greater Manchester" at the next ' +
        "supervised Weebly session, same sweep as Scorah's.",
      "This branch's switch page is still sitting on a pre-Phase-3 paste " +
        "more broadly: the live page is at the old permalink switch-" +
        "prescriptions.html rather than the branch-specific URL, its H1 " +
        'carries no town words, it shows a "Download our app" block despite ' +
        "this branch's hasApp being false, and its footer line still uses " +
        "en dashes instead of the corrected copy. This is a stale-paste " +
        "issue rather than a hand-typed value error, but it sits on the " +
        "same page and is worth clearing in the same visit.",
      "The homepage's own Blood Testing bullet carries the same pre-Q7 " +
        "en dash (\"Get fast results for your blood tests - when was " +
        "the last time you had yours checked?\") - the specific line, not " +
        "named in this entry before. Confirmed live 2026-10-20 (item 5.1, " +
        "full-estate sweep).",
      "The Post A Pharmacy First page's own \"Contact Us\" address block " +
        "prints the branch email in lowercase, \"riddings@rbhealth.co.uk\" " +
        "- branches.json holds \"Riddings@rbhealth.co.uk\". The site-wide " +
        "footer on the SAME page correctly reads \"Riddings@rbhealth.co.uk\", " +
        "so the two blocks disagree with each other, the same address-" +
        "block-only shape as Smartts and SK Chemists. Confirmed live " +
        "2026-12-02 (item 5.3, Q8 quality pass).",
    ],
  },
  smartts_bootle: {
    site: "smarttschemist.co.uk",
    source: "item 5.1, twenty-second pass (full-estate sweep)",
    items: [
      "Homepage Blood Testing bullet (\"Blood Testing: Fast results for " +
        "your blood tests - when was the last time you had yours " +
        "checked?\") and the site-wide footer's opening-hours clause " +
        "(\"Open Mon-Fri 9am-6pm, Sat & Sun closed\") both carry " +
        "the pre-Q7 en dash - should be a full stop and plain hyphens " +
        "respectively, matching the Q7 fix. Confirmed live 2026-10-20.",
      "The Contact Us page's own \"Let's Chat\" quick-contact block " +
        "carries a THIRD, previously unread location: its Hours line " +
        "(\"Weekdays / 09:00 to 18:00\") separates the opening and " +
        "closing time with an en dash rather than the word \"to\" or a " +
        "plain hyphen - a different element again from the homepage " +
        "bullet and the site-wide footer already listed above, and from " +
        "the \"Opening Hours\" contact-page block the twenty-second " +
        "pass found on McCanns. Not read by any earlier pass, which had " +
        "never opened this branch's Contact Us page specifically. " +
        "Confirmed live 2026-11-19 (item 5.1, twenty-eighth pass).",
      "A FIFTH, previously unread location: the page's own \"Address\" " +
        "furniture block (separate from both the contact card above the " +
        "fold and the site-wide footer) prints the branch email in " +
        "lowercase, \"smartts@rbhealth.co.uk\", while the site-wide footer " +
        "on the SAME page correctly reads \"Smartts@rbhealth.co.uk\" " +
        "(matching branches.json) - the two blocks disagree with each " +
        "other on one page, not only against the data. This resolves the " +
        "2026-12-01 pass's own FINDING 5, which could not reproduce the " +
        "2026-11-22 pass's lowercase sighting on a single curl read and " +
        "left it \"noted, not asserted resolved\" - both blocks were read " +
        "together in one live browser render this time (Claude in Chrome, " +
        "not curl), which is what shows the disagreement; a read that " +
        "only captures one block will miss it. Confirmed live 2026-12-02 " +
        "(item 5.3, Q8 quality pass).",
    ],
  },
  colemanleigh_liverpool: {
    site: "colemanandleighspharmacy.co.uk",
    source: "item 5.1, twenty-second pass (full-estate sweep)",
    items: [
      "Homepage Blood Testing bullet (\"Blood Testing: Fast results for " +
        "your blood tests - when was the last time you had yours " +
        "checked?\") and the site-wide footer's opening-hours clause " +
        "(\"Open Mon-Fri 9am-6pm (closed 1-2pm), Sat & Sun " +
        "closed\") both carry the pre-Q7 en dash - should be a full stop " +
        "and plain hyphens respectively, matching the Q7 fix. The same " +
        "footer line also still reads \"Coleman & Leigh Pharmacy\" (the " +
        "pre-Q1 trading name, ampersand and singular \"Leigh\") rather " +
        "than \"Coleman and Leighs Pharmacy\" - a separate, already-known " +
        "brand-spelling issue, flagged here only for visibility, not " +
        "actioned by this entry. Confirmed live 2026-10-20.",
      "The Contact Us page's own \"Let's Chat\" quick-contact block " +
        "carries a FOURTH, previously unread location: its Hours line " +
        "(\"Weekdays / 09:00 to 18:00 (closed 1pm-2pm Lunch)\") " +
        "separates the opening and closing time with an en dash rather " +
        "than the word \"to\" or a plain hyphen - the same template " +
        "element the twenty-eighth pass found on Smartts and Gordon " +
        "Short. Not read by any earlier pass. Confirmed live 2026-11-19 " +
        "(item 5.1, twenty-ninth pass).",
      "The site-wide \"flu banner\" / switch-prompt widget (hand-pasted " +
        "into Weebly's site-wide Header Code from this repo's own " +
        "modules/switch/pages/banners/switch-prescriptions-coleman-leigh-" +
        "walton.txt) is running an OLDER paste than the tracked file: the " +
        "live banner reads \"Change to Coleman & Leigh Pharmacy in 30 " +
        "seconds\", while the tracked .txt's own BRAND constant already " +
        "reads \"Coleman and Leighs Pharmacy\" (confirmed by reading the " +
        "file directly - this is a live-paste-lag, not a repo defect). " +
        "Two HTML comments on the same live page (\"Google tag (gtag.js) " +
        "- Coleman & Leigh's own GA4\" and \"RBH SEO footer (Coleman & " +
        "Leigh)\") carry the same stale form but render to nobody and are " +
        "not indexed, so they are noted only for completeness when the " +
        "banner is next repasted. Not previously logged on this checklist " +
        "or anywhere else in the audit. Confirmed live 2026-12-01 (item " +
        "5.3, Q8 quality pass).",
      "A FIFTH location, found the next day: the page's own \"Address\" " +
        "furniture block prints the branch email in lowercase, " +
        "\"colemans@rbhealth.co.uk\", and the site-wide footer on the " +
        "SAME page repeats the same lowercase form - branches.json holds " +
        "\"Colemans@rbhealth.co.uk\" (capital C), so both blocks disagree " +
        "with the data here, not just one of them (contrast Smartts, " +
        "where only the address block is wrong and the footer is " +
        "correct). The same furniture block also prints the phone " +
        "unspaced, \"T: 0151 5253522\", while the \"Phone:\" line in the " +
        "contact card higher on the same page correctly reads " +
        "\"0151 525 3522\" (spaced, matching branches.json) - a second " +
        "same-page disagreement next to the first. Confirmed live " +
        "2026-12-02 (item 5.3, Q8 quality pass).",
    ],
  },
  gordonshorts_crosby: {
    site: "gordonshortchemist.co.uk",
    source: "item 5.1, twenty-second pass (full-estate sweep)",
    items: [
      "Homepage Blood Testing bullet (\"Blood Testing: Fast results for " +
        "your blood tests - when was the last time you had yours " +
        "checked?\") and the site-wide footer's opening-hours clause " +
        "(\"Open Mon-Fri 9am-6pm (closed 1-2pm), Sat " +
        "9am-5pm (closed 1-2pm), Sun closed\") both carry the " +
        "pre-Q7 en dash - should be a full stop and plain hyphens " +
        "respectively, matching the Q7 fix. Confirmed live 2026-10-20.",
      "The Contact Us page's own \"Let's Chat\" quick-contact block " +
        "carries a THIRD, previously unread location, and it repeats " +
        "the fault TWICE on one branch: both the weekday line " +
        "(\"Weekdays / 09:00 to 18:00\") and the Saturday line " +
        "(\"Saturday / 09:00 to 17:00\") separate their opening and " +
        "closing times with an en dash rather than the word \"to\" or a " +
        "plain hyphen - the same new location found the same day on " +
        "Smartts Chemist, confirming it is a shared template element " +
        "rather than a one-off. Not read by any earlier pass. Confirmed " +
        "live 2026-11-19 (item 5.1, twenty-eighth pass).",
      "A FOURTH location: the page's own \"Address\" furniture block " +
        "prints the branch email in lowercase, \"shorts@rbhealth.co.uk\", " +
        "and the site-wide footer on the SAME page repeats the same " +
        "lowercase form - branches.json holds \"Shorts@rbhealth.co.uk\" " +
        "(capital S), so both blocks disagree with the data here, the " +
        "same both-wrong shape as Coleman and Leighs rather than the " +
        "address-only shape seen at Smartts, Riddings and SK. The phone " +
        "in the same block is correctly spaced (\"T: 0151 924 3449\"), so " +
        "this branch's furniture fault is the email only. Confirmed live " +
        "2026-12-02 (item 5.3, Q8 quality pass).",
    ],
  },
  tiffenbergs_longmoor: {
    site: "tiffenbergschemist.co.uk",
    source: "item 5.1, twenty-second pass (full-estate sweep)",
    items: [
      "Homepage Blood Testing bullet (\"Blood Testing: Fast results for " +
        "your blood tests - when was the last time you had yours " +
        "checked?\") and the site-wide footer's opening-hours clause " +
        "(\"Open Mon-Fri 9am-6pm (closed 1-2pm), Sat & Sun " +
        "closed\") both carry the pre-Q7 en dash - this is the finding " +
        "this item's twentieth quality pass (2026-10-14) first identified " +
        "on this site but never added to this checklist. Confirmed live " +
        "2026-10-20 (item 5.1, full-estate sweep).",
      "The Contact Us page's own \"Let's Chat\" quick-contact block " +
        "carries a THIRD, previously unread location: its Hours line " +
        "(\"Weekdays / 09:00 to 18:00 (closed 1pm-2pm Lunch)\") " +
        "separates the opening and closing time with an en dash rather " +
        "than the word \"to\" or a plain hyphen - the same template " +
        "element the twenty-eighth pass found on Smartts and Gordon " +
        "Short, and the twenty-ninth pass also found on Coleman and " +
        "Leighs. Not read by any earlier pass. Confirmed live 2026-11-19 " +
        "(item 5.1, twenty-ninth pass).",
      "A FOURTH location, and the worst of this item's eleven branches " +
        "on this fault: the page's own \"Address\" furniture block " +
        "prints the branch email as \"tiffenbergs@rbhealth.co.uk\", and " +
        "the site-wide footer on the SAME page repeats it - wrong in TWO " +
        "ways against branches.json's \"Tiffenberg@rbhealth.co.uk\", not " +
        "only the lowercase first letter seen elsewhere but an added " +
        "trailing \"s\" that is not in the data at all (the trading name " +
        "is plural, \"Tiffenbergs Chemist\", but the mailbox local part " +
        "is singular, \"Tiffenberg\"). The phone in the same block is " +
        "correctly spaced (\"T: 0151 525 3462\"), so the fault here is " +
        "the email only, confirmed in both of the branch's own furniture " +
        "blocks. Confirmed live 2026-12-02 (item 5.3, Q8 quality pass).",
    ],
  },
};

// Sites with no confirmed furniture finding yet, so the checklist does
// not imply they are clean - only that nobody has read them for this yet.
var UNREAD_NOTE =
  "Not yet read for furniture faults on this audit. Verify every value " +
  "above (trading name, street, postcode, phone, NHS mailbox) against the " +
  "live site's contact block and footer during the sweep, the same three " +
  "fault kinds found elsewhere: a wrong or abbreviated trading name, an " +
  "abbreviated street, and a mistyped address or mailbox.";

function fmtBranch(b, data) {
  var lines = [];
  lines.push("### " + b.branchName + " (`" + b.id + "`)");
  lines.push("");
  lines.push("Correct values (from branches.json, lastUpdated " + data.lastUpdated + "):");
  lines.push("");
  lines.push("| Field | Value |");
  lines.push("|---|---|");
  lines.push("| Trading name | " + b.branchName + " |");
  if (b.brandLabel !== b.branchName) {
    lines.push("| Brand (shared with sister branch) | " + b.brandLabel + " |");
  }
  lines.push(
    "| Address | " +
      b.streetAddress +
      ", " +
      b.addressLocality +
      ", " +
      b.postalCode +
      " |"
  );
  lines.push("| County (addressRegion) | " + b.addressRegion + " |");
  lines.push("| Phone | " + (b.phone || "-") + " |");
  lines.push("| NHS mailbox | " + (b.nhsEmail || "-") + " |");
  lines.push("| General email | " + (b.email || "-") + " |");
  lines.push("| Website | " + (b.website || "-") + " |");
  lines.push("");

  var known = KNOWN_FINDINGS[b.id];
  if (known) {
    lines.push("**Known live faults (" + known.site + ", source " + known.source + "):**");
    lines.push("");
    known.items.forEach(function (item) {
      lines.push("- " + item);
    });
  } else {
    lines.push("**" + UNREAD_NOTE + "**");
  }
  lines.push("");
  return lines.join("\n");
}

function buildMarkdown(data) {
var trading = data.branches.filter(function (b) {
  return !b.disposed && b.id !== "rbh_head_office_aintree";
});

var md = [];
md.push("# Weebly furniture correction checklist");
md.push("");
md.push(
  "Generated by tools/build-weebly-furniture-checklist.js from branches.json " +
    "(lastUpdated " + data.lastUpdated + "). Do not hand-edit - re-run the " +
    "generator after any branches.json change or any new furniture finding " +
    "is logged."
);
md.push("");
md.push(
  "Built for the estate-wide Weebly furniture sweep Rishi approved on Q39: " +
    'one supervised session across all trading sites, "working from a ' +
    'per-site correction checklist this repo generates from branches.json", ' +
    "so the session is mechanical rather than investigative."
);
md.push("");
md.push(
  "**What this file is not**: a live audit. No generator or checker in " +
    "this repo can read hand-pasted Weebly chrome, which is the entire " +
    "reason this checklist has to exist and be worked through by eyes in " +
    "the Weebly editor. Sites marked with a known fault below have been " +
    "read live and the fault confirmed with a source and date. Sites " +
    "marked \"not yet read\" have not been checked at all - that is not " +
    "the same as clean."
);
md.push("");
md.push(
  "Three repeating fault kinds seen so far (Q39): a wrong or abbreviated " +
    "trading name, an abbreviated street, and a mistyped address or " +
    "mailbox. A few sites have also shown unspaced phone numbers, split " +
    "address lines, or a county name that disagrees with branches.json - " +
    "check those too while in each site."
);
md.push("");
md.push("---");
md.push("");

trading.forEach(function (b) {
  md.push(fmtBranch(b, data));
});

md.push("---");
md.push("");
md.push(
  "## Sites confirmed with at least one live furniture fault: " +
    Object.keys(KNOWN_FINDINGS).length +
    " of " +
    trading.length +
    " trading branches"
);
md.push("");
var unread = trading.filter(function (b) {
  return !KNOWN_FINDINGS[b.id];
});
if (unread.length === 0) {
  md.push(
    "Every trading branch has now had at least one live furniture fault " +
      "confirmed and logged above - there is no branch left in the " +
      "\"not yet read\" state this file otherwise warns about."
  );
} else {
  md.push(
    "Not yet read for this fault family (separate, already-tracked " +
      "findings may exist for some of these on other subjects, such as " +
      "stale trading-name pastes on generated pages, which is a different " +
      "class of fault to the hand-typed furniture this checklist covers): " +
      unread
        .map(function (b) {
          return b.branchName + " (`" + b.id + "`)";
        })
        .join(", ") +
      "."
  );
}
md.push("");
md.push(
  "This list and the count above are both derived from KNOWN_FINDINGS at " +
    "generation time, not hand-maintained - a branch moves out of \"not " +
    "yet read\" the moment a finding is added for it and this generator " +
    "is re-run, with nothing else to update. An earlier version of this " +
    "paragraph named specific sites by hand and went stale within days as " +
    "findings were added for them without the sentence being revisited " +
    "(found and fixed on the item 5.3 quality pass, 2026-12-02 - the " +
    "same \"a list of names is not a rule\" shape this repo's other " +
    "checkers have hit repeatedly, this time in a generator's own prose " +
    "rather than in a checker's logic)."
);
md.push("");
md.push(
  "After the sweep: update this file's KNOWN_FINDINGS (in the generator, " +
    "not by hand) to remove cleared items, or clear the whole entry once a " +
    "site reads clean, and re-run the generator so the checklist stops " +
    "listing a fault that has already been fixed."
);
md.push("");

return md.join("\n");
}

// CLI entry point only - lets tools/check-weebly-furniture-freshness.js
// require() buildMarkdown() and KNOWN_FINDINGS below to prove the checked-in
// file still matches what this generator would produce right now, without
// re-running (or duplicating) this script's own write-to-disk behaviour.
if (require.main === module) {
  var data = JSON.parse(
    fs.readFileSync(path.join(__dirname, "..", "branches.json"), "utf8")
  );
  var trading = data.branches.filter(function (b) {
    return !b.disposed && b.id !== "rbh_head_office_aintree";
  });
  var md = buildMarkdown(data);

  fs.writeFileSync(
    path.join(__dirname, "..", "WEEBLY_FURNITURE_CHECKLIST.md"),
    md
  );

  console.log(
    "Generated WEEBLY_FURNITURE_CHECKLIST.md: " +
      trading.length +
      " branches, " +
      Object.keys(KNOWN_FINDINGS).length +
      " with confirmed findings."
  );
}

module.exports = { buildMarkdown: buildMarkdown, KNOWN_FINDINGS: KNOWN_FINDINGS };
