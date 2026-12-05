#!/usr/bin/env node
/*
  tools/check-postcodes.js - repo-wide postcode integrity.

  Why this exists
  ---------------
  Worklist item 1.3 was a one-off sweep for the McCanns Sandringham postcode
  error (CH49 1SX, a Wirral postcode, where the correct value is L17 4JP).
  The sweep found the repo clean, but nothing stopped the error class coming
  back. check-nap.js compares the postcode in three specific slots on the
  173 generated pages (JSON-LD, the contact-line, the map query) against
  branches.json; it says nothing about a postcode appearing anywhere else,
  and it does not look outside the three page directories at all. That
  leaves the Weebly paste blocks in modules/service/weebly-paste - copy that
  is pasted straight onto the public site - checked by nothing.

  This checker turns the one-off sweep into a standing one. Read-only.

  Rules
  -----
  0. MALFORMED  every live branch's OWN postalCode field in branches.json must
                be shaped like a real UK postcode. Found on the item 1.3
                quality pass (thirteenth), 2026-09-05: PC_RE and PC_RE_LOOSE
                both require a full outward-plus-inward pair, so a truncated
                or otherwise malformed postalCode value can never be
                re-extracted from branches.json's own text either, and every
                rule below it then disagrees with every real page, pack and
                paste block that still (correctly) carries the full postcode -
                rule 1 fails each of them as UNKNOWN, one at a time, and rule
                2's own MISSING message arrives last, reading backwards ("appears
                nowhere in the repo") when the postcode in fact appears
                everywhere except under the malformed key. This rule runs
                first and names the one real defect before it can cause that
                cascade.
  1. UNKNOWN    every postcode in the repo must belong to a branches.json
                entry. The only exception is a NAMED historical value quoted
                in one of the narrative files that document the audit, and a
                named value that has left the repo fails as a stale exemption.
  2. MISSING    every live branch postcode must appear in a file that is NOT
                one of those narrative files, so a branch cannot silently lose
                its address and have the audit's own prose cover for it.
  3. FOREIGN    a file that belongs to one branch must not carry another
                branch's postcode. This is the McCanns Sandringham failure
                shape exactly: a real, valid postcode on the wrong branch.
  4. DISPOSED   a disposed branch's postcode must not appear in generated
                pages, packs or paste blocks.
  5. UNOWNED    a file carrying a postcode whose owning branch cannot be
                worked out is reported, so the tool states what it did not
                check rather than passing over it in silence.
  6. MISATTRIB  a line that names exactly one branch must carry that branch's
                postcode and no other branch's. Rule 3 matches ONE owner per
                FILENAME, so a MULTI-branch file is reported UNOWNED by rule 5
                and then checked by nothing but rule 1, which only asks whether
                a postcode is real - not whether it is on the right branch.
                That is the item 1.3 failure shape exactly.
  7. DUPLICATE  two different live branches in branches.json must not share a
                postcode, unless named in DELIBERATE_SHARED_POSTCODES. Rules 1
                to 6 all check whether a PAGE agrees with branches.json; this
                is the only rule that checks branches.json against itself, so
                a data-entry duplicate at the source - which every generator
                would then propagate consistently and every other rule would
                therefore read as clean - has a check at all.

  Run:  node tools/check-postcodes.js  [--verbose]
  Exit 0 = clean, 1 = failures. Warnings alone do not fail the run.
*/
"use strict";

var fs = require("fs");
var path = require("path");

var ROOT = path.join(__dirname, "..");
var VERBOSE = process.argv.indexOf("--verbose") !== -1;
var data = JSON.parse(fs.readFileSync(path.join(ROOT, "branches.json"), "utf8"));
var branches = data.branches;

// Two separate ideas, kept separate on purpose.
//
// NARRATIVE_FILES are the surfaces allowed to QUOTE a postcode that is not in
// branches.json, because they record the audit itself: the worklist item names
// the wrong postcode, the log explains it, the status page renders both, and
// this checker carries it as the historical example in the comment above. A
// file listed here that quotes nothing today is fine; it is a documentation
// surface, not a claim. A file listed here that has gone is a failure, the
// same convention as EXTRA_HTML in check-em-dashes.js.
//
// NARRATIVE_POSTCODES are the specific historical values those files may
// quote. Until the item 1.3 quality pass on 2026-08-11 there was no such list.
// The exemption was whole-file, so ANY postcode typed into any of the listed
// files passed rule 1 in silence - including a wrong one written into
// status/index.html, which is the page a human reads to see where the audit
// has got to, and into QUESTIONS.json, which is where a question quotes a
// value back to Rishi for a decision. The exemption now names the value it
// excuses, and a named value that appears nowhere in the repo FAILS as a stale
// exemption, the same convention as KNOWN in check-seo-lengths.js and
// KNOWN_DRIFT in check-cdn-pins.js, so the list cannot rot.
var NARRATIVE_FILES = [
  "AGENT_LOG.md",
  "AGENT_WORKLIST.md",
  "QUESTIONS.json",
  "CHANGELOG.md",
  "README.md",
  "CLAUDE.md",
  "tools/check-postcodes.js"
];
// status/index.html was removed from this list 2026-09-01: the file it named
// was retired per Q42 (see check-seo-pattern.js's KNOWN_NON_PAGE_BUILDER note).
//
// compliance/WEIGHT_LOSS_LIVE_PAGE_ASSESSMENT.md is deliberately NOT on this
// list, and must stay off it. The item 1.3 twelfth and seventeenth quality
// passes (2026-09-04, 2026-09-11) proved rule 6 (MISATTRIB) specifically
// against this file, on the basis that it is "a real, tracked, non-narrative,
// non-declaring file that discusses named branches" - see the long comment
// above rule 6 below and the MISATTRIB_KNOWN entry keyed to this same file.
// Adding it here would silence rule 6 for it entirely (line ~764 skips
// narrative and declaring files by design), which is the opposite of what
// those two passes established. See UNKNOWN_KNOWN just below for the narrow
// fix that keeps rule 6 live on this file while still letting it quote one
// specific historical postcode under rule 1.

var NARRATIVE_POSTCODES = {
  "CH49 1SX": "Item 1.3: the Wirral postcode found on McCanns Sandringham, whose correct value is L17 4JP. The audit files quote it to record the error that was fixed.",
  "SK7 1BJ": "Run 95 (item 1.4 quality pass, 2026-08-12): the foreign postcode injected into Cherry Lane's contraception page to prove check-nap's body-copy blind spot. audits/nap-check-2026-08-12.txt quotes it to record the test.",
  "PR9 0LH": "Run of 2026-08-30 (item 3.10 fifth quality pass): a guessed non-branch postcode used as a first-attempt negative-test value for the pass's independent extractor; it did not fire precisely because it belongs to no branch, and the audit file quotes it to record that test artefact. audits/riddings-build-check-2026-08-30.txt is the only legitimate carrier.",
  "PR7 5SX": "Run 209 (item 4.8 quality pass, 2026-08-14): the one-character-off variant of the Fishlocks Eccleston postcode PR7 5SZ, used as an injection value. Its harness was written into the repo root, so this checker failed on the harness rather than the pack and silently mis-attributed six injections as caught. AGENT_LOG.md quotes the value to record that method fault. Narrative surfaces only: a PR7 5SX typed into a page, pack or branches.json still fails, which matters because it is exactly the single-character error this checker exists to catch.",
  "L23 6TX": "Item 3.8 quality pass (ninth), 2026-09-02: a foreign postcode injected in place of SK Chemists Bootle's own L20 5DW on shingles-treatment-sk-chemists-bootle.html, to prove the FOREIGN rule and the JSON-LD address rule catch it independently. The page was restored by byte copy before the run ended, but AGENT_LOG.md's write-up quotes the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, which is the gap the 6.3 sixth quality pass (2026-09-03) found and closed.",
  "SK9 2TA": "Item 1.3 quality pass (tenth), 2026-09-03: Wilmslow Pharmacy's real historical postcode, used to re-prove rule 4 (DISPOSED) and rule 2's disposed-branch exemption on a scratch copy, neither individually re-tested since the original six-rule hardening on 2026-08-11. Wilmslow itself carries no branches.json entry today (removed entirely under the Q2 answer, 5 August 2026, rather than kept as a disposed:true record), so rule 4 has zero live branches to protect in the current file and the injection had to add a scratch-only disposed:true entry to exercise it at all. AGENT_LOG.md quotes the value to record that test.",
  "L23 3AZ": "Item 3.11 quality pass (ninth), 2026-09-03: a one-character-off variant of Gordon Short Chemist Crosby's own L23 3AT, injected into the map iframe query on the branch's pharmacy-first page to prove check-map-embeds.js's address rule and its contact-card/map agreement rule both catch it independently. The page was restored by byte copy and MD5-confirmed before the run ended, but AGENT_LOG.md and audits/gordon-short-item-3.11-quality-pass-2026-09-03-ninth.txt both quote the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap the 6.3 sixth quality pass closed for L23 6TX the day before. Found and fixed on the item 4.4 tenth quality pass, 2026-09-03.",
  "L9 8ZZ": "Item 3.13 quality pass (ninth), 2026-09-05: an invented, non-branch postcode written directly into a code comment in the first draft of that pass's own verification instrument (a RULE 8 map-query injection value for check-jsonld.js), never applied to a real page or branches.json. This repo's own check-postcodes.js caught it once the draft script existed in the working tree, and the pass fixed the instrument to use a real branch's real postcode (Gordon Shorts Crosby, L23 3AT) before committing. AGENT_LOG.md's and AGENT_WORKLIST.md's write-ups quote the invented value to record that self-correction, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap this list has closed for L23 6TX and L23 3AZ before it. Found and fixed on the item 6.2 quality pass (ninth), 2026-09-05.",
  "L4 7TH": "Item 3.9 quality pass (eleventh), 2026-09-05: a one-character-off variant of Coleman and Leighs Pharmacy's own L4 6TH, injected into the Google Maps iframe query on uti-treatment-colemanleigh-liverpool.html to prove check-jsonld.js's RULE 8 map-query rule catches it. The page was restored by byte copy before the pass ended, but AGENT_WORKLIST.md's write-up and audits/verify-3.9-2026-09-05-eleventh.js's own header comment both quote the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap this list has now closed four times (L23 6TX, L23 3AZ, L9 8ZZ, and this one). Found and fixed on the item 3.10 quality pass (eleventh), 2026-09-05.",
  "L9 9AA": "Item 3.12 quality pass (ninth), 2026-09-05: a one-character-off variant of Tiffenbergs Chemist Aintree's own L9 9DB, written into the visible contact-card address (map iframe left untouched) on uti-treatment-tiffenbergs-aintree.html to prove check-map-embeds.js's RULE 4 (map/contact-card agreement) catches it in isolation from RULE 3 (the address). The page was restored by byte copy and SHA256-confirmed identical before the pass ended, but audits/tiffenbergs-item-3.12-quality-pass-2026-09-05-ninth.txt and AGENT_WORKLIST.md's write-up both quote the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for.",
  "L21 8JG": "Item 3.8 quality pass (twelfth), 2026-09-05: a foreign postcode injected in place of SK Chemists Bootle's own L20 5DW into the JSON-LD address on shingles-treatment-sk-chemists-bootle.html, to prove tools/check-jsonld.js's RULE 5 (address) catches it directly on the official checker for the first time. The page was restored by byte copy and sha256-confirmed identical before the pass ended, but AGENT_WORKLIST.md's write-up and audits/verify-3.8-2026-09-05-twelfth.txt both quote the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for.",
  "L20 3ER": "Item 3.8 quality pass (twelfth), 2026-09-05: a fabricated address injected into the Google Maps iframe query on weight-loss-clinic-sk-chemists-bootle.html, with the JSON-LD block left untouched, to prove tools/check-jsonld.js's RULE 8 (map query) catches it in isolation from RULE 5 (the JSON-LD address). The page was restored by byte copy and sha256-confirmed identical before the pass ended, but AGENT_WORKLIST.md's write-up and audits/verify-3.8-2026-09-05-twelfth.txt both quote the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for.",
  "WA14 9ZZ": "Item 3.10 quality pass (thirteenth), 2026-09-07: a fabricated, non-branch postcode used in the first draft of that pass's RULE 4 (check-map-embeds.js agreement rule) injection against earache-treatment-riddings-timperley.html, never applied to a real page or branches.json. This repo's own check-postcodes.js caught it once the draft script existed in the working tree, and the pass fixed the injection to reuse Riddings' own real postcode (WA15 6BP) with a wrong street name instead before committing. AGENT_LOG.md's and AGENT_WORKLIST.md's write-ups quote the invented value to record that self-correction, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap this list has now closed six times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER). Found and fixed on the item 2.1 quality pass (fourteenth), 2026-09-07.",
  "ZZ99 9ZZ": "Item 4.9 quality pass (fourteenth), 2026-09-08: a fabricated, non-branch postcode used as injection 2 of that pass's tools/check-postcodes.js proof against gbp-packs/clear-aintree.md's own copy, to confirm the UNKNOWN rule catches a postcode-shaped value matching no branch at all (as distinct from injection 1's FOREIGN case). The pack was restored by byte copy and reconfirmed identical before the pass ended, but AGENT_LOG.md's and AGENT_WORKLIST.md's write-ups, plus audits/clear-aintree-postcode-check-4.9-fourteenth-2026-09-08.txt, all quote the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap this list has now closed seven times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ). Found and fixed on the item 4.12 quality pass (fourteenth), 2026-09-08.",
  "SK7 3AB": "Item 3.5 quality pass (fifteenth), 2026-09-08: a foreign postcode injected into the JSON-LD address.postalCode on impetigo-treatment-hirshmans-ainsdale.html, in place of Hirshmans Chemist Ainsdale's own PR8 3HW, to prove check-jsonld.js's rule 5 (address) catches it directly. The page was restored by byte copy and sha256-reconfirmed identical before the pass ended, but AGENT_LOG.md's write-up and audits/hirshmans-item-3.5-quality-pass-2026-09-08-fifteenth.txt both quote the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap this list has now closed eight times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ). Found and fixed on the item 3.7 quality pass (fourteenth), 2026-09-08.",
  "L17 7BX": "Item 3.6 quality pass (fifteenth), 2026-09-09: a one-character-off variant of McCanns Chemist Aigburth's own L17 7BP, injected into the Google Maps iframe query and directions button on that branch's own landing page, with the contact card left untouched, to prove check-map-embeds.js's RULE 3 (the address) and RULE 6 (directions/map agreement) both catch it. The page was restored by byte copy and sha256-reconfirmed identical before the pass ended, but audits/mccanns-map-embeds-3.6-fifteenth-2026-09-09.txt quotes the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap this list has now closed nine times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB). Found and fixed on the item 3.8 quality pass (fifteenth), 2026-09-09.",
  "L17 9BP": "Item 3.6 quality pass (fifteenth), 2026-09-09: a one-character-off variant of McCanns Chemist Aigburth's own L17 7BP, injected into the same branch's map query with the contact card left untouched, to prove check-map-embeds.js's RULE 4 (map/contact-card agreement) catches it in isolation from RULE 3. The page was restored by byte copy and sha256-reconfirmed identical before the pass ended, but audits/mccanns-map-embeds-3.6-fifteenth-2026-09-09.txt quotes the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap as L17 7BX above, found and fixed together on the item 3.8 quality pass (fifteenth), 2026-09-09.",
  "AA1 1AA": "Item 1.3 quality pass (sixteenth), 2026-09-09: a fabricated, non-branch postcode injected into a scratch copy of modules/emar/weebly to prove the EXTRA_FORCE_INCLUDE fix (see the comment above TEXT_EXT) makes that extension-less file visible to rule 1 (UNKNOWN) at all. The scratch injection was discarded and the tracked modules/emar/weebly was never touched, but this file's own header comment quotes the value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; written into the comment in the same commit as the fix it documents, rather than left to be found the next day, unlike every prior entry in this list.",
  "L1 1AA": "Item 5.2 quality pass (fifteenth), 2026-09-10: a fabricated, non-branch postcode used as the first attempt at the pass's RULE 8 (map query) injection against McCanns Chemist Aigburth's own branch landing page, not a real branch postcode and not in this list, so it correctly failed the full 36-checker suite when that suite was run. The pass fixed the injection to reuse McCanns Sandringham's own real postcode instead before finishing. AGENT_LOG.md's and AGENT_WORKLIST.md's write-ups, plus audits/verify-5.2-2026-09-10-fifteenth-output.txt, all quote the invented value to record that self-correction, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap this list has now closed eleven times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB, L17 7BX/L17 9BP, AA1 1AA). Found and fixed on the item 4.11 quality pass (sixteenth), 2026-09-10.",
  "L4 9SG": "Item 2.3 quality pass (seventeenth), 2026-09-12: a one-character-off variant of Cherry Lane Pharmacy Walton's own L4 8SG, injected into the Google Maps iframe query on uti-treatment-cherry-lane-walton.html (contact card left untouched) to prove check-map-embeds.js's RULE 3 (the address) and RULE 4 (map/contact-card agreement) both catch it together, the expected double-hit signature for this rule pair. The page was restored by byte copy and SHA256-reconfirmed identical before the pass ended, but AGENT_LOG.md, AGENT_WORKLIST.md and audits/cherry-lane-item-2.3-quality-pass-2026-09-12-seventeenth.txt all quote the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap this list has now closed twelve times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB, L17 7BX/L17 9BP, AA1 1AA, L1 1AA). Left unfixed by the item 3.2 and 3.1 quality passes the same day (both correctly judged it out of their own scope); found and fixed on the item 3.3 quality pass (seventeenth), 2026-09-12.",
  "L4 9ZZ": "Item 3.9 quality pass (seventeenth), 2026-09-14: a fabricated variant of Coleman and Leighs Pharmacy Walton's own L4 6TH (street and locality kept, postcode changed), injected into the Google Maps iframe query on pharmacy-first-coleman-leigh-walton.html with the contact card left untouched, to prove check-map-embeds.js's RULE 4 (map/contact-card agreement) catches it in isolation from RULE 3 (the address, proved separately in the same pass by repointing the map to Fishlocks Ainsdale's real address). The injection ran only against a git-archive scratch copy and the tracked page was never touched, but audits/verify-3.9-2026-09-14-seventeenth.js's own injection-2 source line quotes the value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap this list has now closed thirteen times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB, L17 7BX/L17 9BP, AA1 1AA, L1 1AA, L4 9SG). Found and fixed on the item 3.10 quality pass (eighteenth), 2026-09-14.",
  "L9 7AZ": "Item 3.13 quality pass (fifteenth), 2026-09-14: a one-character-off variant of Clear Chemist Aintree's own L9 7AS, injected into the visible contact-card address (map iframe left untouched) on travel-clinic-clear-aintree.html, to prove check-map-embeds.js's RULE 4 (map/contact-card agreement) catches it in isolation from RULE 3 (the address, proved separately in the same pass by repointing the map to Fishlocks Ainsdale's real postcode). The page was restored by byte copy and sha256-reconfirmed identical before the pass ended, but audits/verify-3.13-2026-09-14-fifteenth.js's own injection source line quotes the value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap this list has now closed fourteen times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB, L17 7BX/L17 9BP, AA1 1AA, L1 1AA, L4 9SG, L4 9ZZ). Found and fixed on the same item 3.13 quality pass (fifteenth), 2026-09-14, before committing.",
  "PR9 3HW": "Item 1.2 quality pass (twentieth), 2026-09-16: a one-character-off variant of Hirshmans Chemist Ainsdale's own PR8 3HW, injected into the JSON-LD address.postalCode on modules/service/pages/pharmacy-first-hirshmans-ainsdale.html, on a git-archive scratch copy outside the tracked tree, to prove check-jsonld.js's rule 5 (address) catches it. The injection was restored from a sha256-confirmed backup before the pass ended and the tracked page was never touched, but audits/hirshmans-ainsdale-item-1.2-quality-pass-2026-09-16-twentieth.txt quotes the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed (in that audit file) without being added here, the same gap this list has now closed fifteen times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB, L17 7BX/L17 9BP, AA1 1AA, L1 1AA, L4 9SG, L4 9ZZ, L9 7AZ). Found and fixed on the item 1.3 quality pass (twentieth), 2026-09-16.",
  "L20 1DN": "Item 1.2 quality pass (twentieth), 2026-09-16: a fabricated, Bootle-shaped postcode - matching neither Smartts Chemist Bootle's real L20 9HH nor SK Chemists Bootle's real L20 5DW - injected into the Google Maps iframe query on modules/service/pages/pharmacy-first-hirshmans-ainsdale.html, on the same git-archive scratch copy, to prove check-jsonld.js's rule 8 (map query) catches it independently of rule 5 (the JSON-LD address, proved separately in the same pass with PR9 3HW above; the JSON-LD address itself was confirmed still reading correctly throughout, per that pass's own write-up). Restored from a sha256-confirmed backup before the pass ended and the tracked page was never touched, but AGENT_LOG.md's write-up and audits/hirshmans-ainsdale-item-1.2-quality-pass-2026-09-16-twentieth.txt both quote the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap this list has now closed sixteen times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB, L17 7BX/L17 9BP, AA1 1AA, L1 1AA, L4 9SG, L4 9ZZ, L9 7AZ, PR9 3HW). Found and fixed on the same item 1.3 quality pass (twentieth), 2026-09-16.",
  "L9 9ZZ": "Item 3.13 quality pass (seventeenth), 2026-09-16: a one-character-off variant of Clear Chemist Aintree's own L9 7AS, used as the CONTROL injection on switch-prescriptions-clear-aintree.html's visible postcode text (check-nap.js/check-postcodes.js territory, not check-whatsapp-route.js's) to prove that pass's four WhatsApp-route injections did not cross-fire with an unrelated checker. The page was restored by byte copy and sha256-reconfirmed identical before the pass ended, but audits/clear-aintree-whatsapp-3.13-seventeenth-2026-09-16.txt quotes the injected value to record the control, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap this list has now closed seventeen times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB, L17 7BX/L17 9BP, AA1 1AA, L1 1AA, L4 9SG, L4 9ZZ, L9 7AZ, PR9 3HW, L20 1DN). Found and fixed on the item 6.7 quality pass (second), 2026-09-16, during that pass's own full-36-checker-suite re-run rather than left for the next day.",
  "L20 9ZZ": "Item 4.11 quality pass (nineteenth), 2026-09-16: a one-character-off variant of SK Chemists Bootle's own L20 5DW, used as the CONTROL injection on uti-treatment-sk-chemists-bootle.html's visible postcode text (check-nap.js/check-postcodes.js territory, not check-whatsapp-route.js's) to prove that pass's three WhatsApp-route injections did not cross-fire with an unrelated checker. The page was restored by byte copy and sha256-reconfirmed identical before the pass ended, but AGENT_LOG.md and audits/sk-chemists-bootle-whatsapp-4.11-nineteenth-2026-09-16.txt both quote the injected value to record the control, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap this list has now closed eighteen times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB, L17 7BX/L17 9BP, AA1 1AA, L1 1AA, L4 9SG, L4 9ZZ, L9 7AZ, PR9 3HW, L20 1DN, L9 9ZZ). Found and fixed on the item 5.1 quality pass (twentieth), 2026-09-16, a separate finding from that pass's own scope (check-cdn-pins.js's EXTRA_PASTE list), caught during this pass's own full-36-checker-suite re-run rather than left for the next day, matching the item 6.7 pass's own precedent for L9 9ZZ immediately above.",
  "L20 9XX": "Item 3.7 quality pass (twentieth), 2026-09-17: a one-character-off variant of Smartts Chemist Bootle's own L20 9HH, injected into the JSON-LD address.postalCode on a /tmp scratch copy of pharmacy-first-smartts-bootle.html (never the tracked page), to prove tools/check-jsonld.js's rule 5 (address) catches it. Restored from a saved .orig copy and diff-confirmed byte-identical before the pass ended, but audits/smartts-item-3.7-quality-pass-2026-09-17-twentieth.txt quotes the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed (in that audit file) without being added here, the same gap this list has now closed nineteen times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB, L17 7BX/L17 9BP, AA1 1AA, L1 1AA, L4 9SG, L4 9ZZ, L9 7AZ, PR9 3HW, L20 1DN, L9 9ZZ, L20 9ZZ). Found and fixed on the same item 3.7 quality pass (twentieth), 2026-09-17, before committing, rather than left for the next day.",
  "ZZ98 8ZZ": "Item 1.3 quality pass (twenty-second), 2026-09-17: a fabricated, non-branch postcode added to this very list, on a git-archive scratch copy, as TEST 2 of that pass's own proof that NARRATIVE_POSTCODES's \"no narrative file quotes it\" STALE message fires correctly (isolated from the sibling \"is now a real branches.json postcode\" message proved separately the same pass with SK Chemists Bootle's own L20 5DW). The scratch mutation was restored by byte copy and sha256-reconfirmed identical before the pass ended, so the value was never actually added here on the tracked repo at the time - but that pass's own write-up in AGENT_LOG.md, AGENT_WORKLIST.md's item 1.3 block and audits/mccanns-sandringham-postcode-check-2026-09-17-twentysecond.txt all quote the value in prose to record the test, which is exactly what NARRATIVE_POSTCODES exists for and is the same self-referential gap this list has now closed twenty times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB, L17 7BX/L17 9BP, AA1 1AA, L1 1AA, L4 9SG, L4 9ZZ, L9 7AZ, PR9 3HW, L20 1DN, L9 9ZZ, L20 9ZZ, L20 9XX). Found and fixed on the item 4.1 quality pass (twenty-first), 2026-09-17: a routine full-36-checker-suite re-run after that pass's own unrelated injection work (the KNOWN_CLINIC_QUALIFIER anti-rot proof against gbp-packs/fishlocks-ainsdale.md) found check-postcodes.js already failing on the tracked repo before any of this pass's own injections had been made, confirming the gap was inherited from run 79's commit rather than introduced by this pass.",
  "XX00 0XX": "Item 1.3 quality pass (twenty-second), 2026-09-17: a second fabricated, non-branch postcode, distinct in shape from ZZ98 8ZZ, used somewhere in that same pass's own instrumentation or write-up (audits/mccanns-sandringham-postcode-check-2026-09-17-twentysecond.txt quotes it directly). Not itself described in that pass's AGENT_LOG.md summary the way ZZ98 8ZZ was, so the exact role is not reconstructed here; grep-confirmed as appearing only in that one audit file and nowhere in branches.json or any live page. Same shape as ZZ98 8ZZ immediately above: a self-documenting test value committed to a narrative file without being added to this list. Found and fixed alongside ZZ98 8ZZ on the item 4.1 quality pass (twenty-first), 2026-09-17, during the same routine full-36-checker-suite re-run.",
  "ZZ97 6ZZ": "Item 4.8 quality pass (twenty-first, run 85), 2026-09-17: a fabricated, non-branch postcode used as TEST 1 (RULE 1, UNKNOWN) of that pass's check-postcodes.js proof against gbp-packs/fishlocks-eccleston.md, replacing the pack's own real PR7 5SZ to confirm the UNKNOWN rule catches a postcode-shaped value matching no branch at all. The pack was restored by byte copy and sha256-reconfirmed identical before the pass ended, but AGENT_LOG.md, AGENT_WORKLIST.md's item 4.8 block and audits/fishlocks-eccleston-postcode-4.8-twentyfirst-2026-09-17.txt all quote the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap this list has now closed twenty-one times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB, L17 7BX/L17 9BP, AA1 1AA, L1 1AA, L4 9SG, L4 9ZZ, L9 7AZ, PR9 3HW, L20 1DN, L9 9ZZ, L20 9ZZ, L20 9XX, ZZ98 8ZZ/XX00 0XX). Found and fixed on the item 3.3 quality pass (twenty-first, run 86), 2026-09-17, during that pass's own routine full-36-checker-suite re-run after its own check-pharmacy-first-safety-net.js injection work against Fishlocks' UTI pages.",
  "L9 9DC": "Item 4.15 quality pass (twentieth, run 106), 2026-09-18: a one-character-off variant of Tiffenbergs Chemist Aintree's own L9 9DB, used as TEST 1 (RULE 1, UNKNOWN) of that pass's check-postcodes.js proof against gbp-packs/tiffenbergs-aintree.md, injected into Post D's body to confirm the UNKNOWN rule catches a postcode-shaped value matching no branch at all. The pack was restored by byte copy and sha256-reconfirmed identical before the pass ended, but AGENT_LOG.md, AGENT_WORKLIST.md's item 4.15 block and audits/tiffenbergs-aintree-postcode-check-4.15-twentieth-2026-09-18.txt all quote the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; found and fixed in the same commit as the pass itself, before it could become the twenty-third instance of the same gap (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB, L17 7BX/L17 9BP, AA1 1AA, L1 1AA, L4 9SG, L4 9ZZ, L9 7AZ, PR9 3HW, L20 1DN, L9 9ZZ, L20 9ZZ, L20 9XX, ZZ98 8ZZ/XX00 0XX, ZZ97 6ZZ).",
  "L23 3AU": "Item 4.14 quality pass (twenty-first, run 107), 2026-09-18: a one-character-off variant of Gordon Short Chemist Crosby's own L23 3AT, injected into Post D's body (\"We also see travellers coming from as far as L23 3AU\") as TEST 1 (RULE 1, UNKNOWN) of that pass's check-postcodes.js proof against gbp-packs/gordon-short-crosby.md, to confirm the UNKNOWN rule catches a one-character-off variant matching no branch. The pack was restored by byte copy and sha256-reconfirmed identical before the pass ended, but AGENT_LOG.md, AGENT_WORKLIST.md's item 4.14 block and audits/gordon-short-item-4.14-quality-pass-2026-09-18-twentyfirst.txt all quote the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; unlike run 106's own L9 9DC entry immediately above, run 107 did not register this value before committing, so the tracked repo's own check-postcodes.js failed (3 UNKNOWN failures naming AGENT_LOG.md, AGENT_WORKLIST.md and the audit file) until this run's own baseline checker-suite pass caught it - the same gap this list has now closed twenty-three times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB, L17 7BX/L17 9BP, AA1 1AA, L1 1AA, L4 9SG, L4 9ZZ, L9 7AZ, PR9 3HW, L20 1DN, L9 9ZZ, L20 9ZZ, L20 9XX, ZZ98 8ZZ/XX00 0XX, ZZ97 6ZZ, L9 9DC). Found and fixed on item 6.8's quality pass (fifth), 2026-09-18, run 108, during that pass's own routine full-checker-suite baseline re-run rather than left for the next run to find.",
  "L20 3DA": "Item 3.2 quality pass (twenty-second), 2026-09-19: a fabricated, Bootle-shaped postcode - distinct from Smartts Chemist Bootle's own real L20 9HH - paired with Smartts's own real street name (42 Fernhill Road, Bootle) as RULE 4 (agreement)'s injection into pharmacy-scorah-hazel-grove.html's contact-card address, to prove check-map-embeds.js's agreement rule catches a contact card that disagrees with both the map iframe and branches.json even when the injected street name is a real one borrowed from a different branch. The page was restored by byte copy and sha256-reconfirmed identical before that pass ended, but audits/scorah-item-3.2-quality-pass-2026-09-19-twentysecond.txt quotes the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap this list has now closed twenty-four times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB, L17 7BX/L17 9BP, AA1 1AA, L1 1AA, L4 9SG, L4 9ZZ, L9 7AZ, PR9 3HW, L20 1DN, L9 9ZZ, L20 9ZZ, L20 9XX, ZZ98 8ZZ/XX00 0XX, ZZ97 6ZZ, L9 9DC, L23 3AU). Found and fixed on the item 6.3 quality pass (nineteenth), 2026-09-19, during this pass's own baseline full-checker-suite re-run, before any of this pass's own injection work began.",
  "L9 9DZ": "Item 4.15 quality pass (twenty-first, run 2026-10-02), 2026-10-02: a valid-shape, non-branch variant of Tiffenbergs Chemist Longmoor's own L9 9DB, used as ROUND 2's injection into a scratch copy of branches.json (postalCode changed, every page/pack left carrying the real L9 9DB untouched) to prove RULE 2 (MISSING) catches a branch postcode that is declared in branches.json but used nowhere else in the repo. The scratch mutation was restored by byte copy and sha256-reconfirmed identical before the pass ended, but audits/tiffenbergs-aintree-postcode-check-4.15-twentyfirst-2026-10-02.txt and AGENT_LOG.md both quote the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap this list has now closed twenty-five times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB, L17 7BX/L17 9BP, AA1 1AA, L1 1AA, L4 9SG, L4 9ZZ, L9 7AZ, PR9 3HW, L20 1DN, L9 9ZZ, L20 9ZZ, L20 9XX, ZZ98 8ZZ/XX00 0XX, ZZ97 6ZZ, L9 9DC, L23 3AU, L20 3DA). Found and fixed on this run's own baseline full-checker-suite re-run, 2026-10-02, before any of this run's own quality-pass work began on item 2.1.",
  "ZZ96 5ZZ": "Item 4.10 quality pass (twenty-first), 2026-10-04: a fabricated, non-branch postcode used as TEST 2 (UNKNOWN) of that pass's check-postcodes.js proof against gbp-packs/smartts-bootle.md, on a git-archive scratch copy, to confirm the UNKNOWN rule catches a postcode-shaped value matching no branch at all (distinct from TEST 1's FOREIGN case, which swapped in Coleman and Leighs' real L4 8SG). The scratch mutation was restored by byte copy and sha256-reconfirmed identical before the pass ended and the tracked gbp-packs/smartts-bootle.md was never touched, but AGENT_LOG.md, AGENT_WORKLIST.md's item 4.10 block and audits/smartts-bootle-postcode-check-4.10-twentyfirst-2026-10-04.txt all quote the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap this list has now closed twenty-six times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB, L17 7BX/L17 9BP, AA1 1AA, L1 1AA, L4 9SG, L4 9ZZ, L9 7AZ, PR9 3HW, L20 1DN, L9 9ZZ, L20 9ZZ, L20 9XX, ZZ98 8ZZ/XX00 0XX, ZZ97 6ZZ, L9 9DC, L23 3AU, L20 3DA, L9 9DZ). Found and fixed on this run's own baseline full-checker-suite re-run, 2026-10-04, during the step 6/7 verification before any new quality-pass work was taken this run.",
  "L9 8CD": "Item 1.3 quality pass (twenty-fourth), 2026-10-13: a fabricated, non-branch postcode used on a git-archive scratch copy to prove the twenty-second pass's own forward note - a NARRATIVE_POSTCODES key used as a raw dictionary lookup without being run through norm() first - was a real, provable gap, not merely theoretical. Registered here because the proof quoted it in this very file's own explanatory comment, above NARRATIVE_POSTCODES_NORM, which this checker self-scans; the value was never written to any page, pack, branches.json or any other tracked file. Found and fixed on the same item 1.3 quality pass (twenty-fourth), 2026-10-13, before committing, rather than left for the next run to find.",
  "ZZ11 1ZZ": "Item 4.14 quality pass (twenty-third, run 190), 2026-10-13: a fabricated, non-branch postcode used as the MISSING-rule injection, changing gordonshorts_crosby's own postalCode in a scratch branches.json from the real L23 3AT to ZZ11 1ZZ (no page, pack or paste block touched) to prove RULE 2 (MISSING) catches a branch postcode that is declared in branches.json but used nowhere else in the repo. The scratch mutation was restored before the pass ended and the tracked branches.json was never touched, but AGENT_WORKLIST.md's item 4.14 block and audits/gordon-short-item-4.14-quality-pass-2026-10-13-twentythird.txt both quote the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap this list has now closed twenty-seven times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB, L17 7BX/L17 9BP, AA1 1AA, L1 1AA, L4 9SG, L4 9ZZ, L9 7AZ, PR9 3HW, L20 1DN, L9 9ZZ, L20 9ZZ, L20 9XX, ZZ98 8ZZ/XX00 0XX, ZZ97 6ZZ, L9 9DC, L23 3AU, L20 3DA, L9 9DZ, ZZ96 5ZZ). Found and fixed on the item 3.1 quality pass (twenty-third), 2026-10-13, during this pass's own baseline full-checker-suite re-run, before any of this pass's own fresh-angle or live-half work began.",
  "CH1 2AB": "Item 4.7 quality pass (twenty-sixth), 2026-11-18: a fabricated, non-branch postcode used as a direct reconfirmation injection, replacing gbp-packs/mccanns-sandringham.md's own real L17 4JP on a git-archive scratch copy, to re-prove RULE 1 (UNKNOWN) catches a postcode-shaped value matching no branch. The scratch mutation was restored by byte copy and sha256-reconfirmed identical before the pass ended and the tracked gbp-packs/mccanns-sandringham.md was never touched, but that pass's own write-up, audits/mccanns-sandringham-item-4.7-quality-pass-2026-11-18-twentysixth.txt, quotes the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for. Unlike every prior entry in this list, the value was NOT registered here in the same pass or the next day's pass: at least 24 subsequent unattended runs (2026-11-18 through 2026-11-19) each independently re-ran the full checker suite, hit the resulting UNKNOWN failures across an ever-growing set of their own audit write-ups that in turn quoted the same standing failure back (reaching 38 failures across more than a dozen tracked audit files by the time this entry was added), and each one logged it as 'the standing CH1 2AB narrative-postcode baseline, not a defect' without applying this file's own stated remedy ('If the audit legitimately quotes it, add it to NARRATIVE_POSTCODES with a reason; otherwise correct it'). Found and actually fixed on the item 3.10 quality pass (thirty-fourth), 2026-11-19, closing the same gap this list has now closed twenty-eight times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB, L17 7BX/L17 9BP, AA1 1AA, L1 1AA, L4 9SG, L4 9ZZ, L9 7AZ, PR9 3HW, L20 1DN, L9 9ZZ, L20 9ZZ, L20 9XX, ZZ98 8ZZ/XX00 0XX, ZZ97 6ZZ, L9 9DC, L23 3AU, L20 3DA, L9 9DZ, ZZ96 5ZZ, L9 8CD/ZZ11 1ZZ), but open 24+ runs longer than any entry before it - worth carrying forward: logging a failure as 'standing, not a defect' is not the same as applying the one-line fix this file itself names, and repeating the dismissal across many runs is not a substitute for it.",
  "WA14 6BP": "Item 4.13 quality pass (twenty-eighth), 2026-11-21: a one-character-off variant of Riddings Pharmacy Timperley's own WA15 6BP, injected into the Google Maps iframe query on a scratch copy of pharmacy-first-riddings-timperley.html (contact card left untouched) to prove check-map-embeds.js's RULE 3 (the address) and RULE 4 (map/contact-card agreement) both catch it. The scratch mutation was restored by byte copy and sha256-reconfirmed identical before the pass ended and the tracked page was never touched, but that pass's own write-up in AGENT_LOG.md and audits/riddings-item-4.13-map-embeds-injection-2026-11-21.txt both quote the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap this list has now closed twenty-nine times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB, L17 7BX/L17 9BP, AA1 1AA, L1 1AA, L4 9SG, L4 9ZZ, L9 7AZ, PR9 3HW, L20 1DN, L9 9ZZ, L20 9ZZ, L20 9XX, ZZ98 8ZZ/XX00 0XX, ZZ97 6ZZ, L9 9DC, L23 3AU, L20 3DA, L9 9DZ, ZZ96 5ZZ, L9 8CD/ZZ11 1ZZ, CH1 2AB). Unlike the CH1 2AB gap, caught and fixed the very next run rather than left open for 24+ passes, by this run's own baseline full-checker-suite re-run before any of this run's own item 4.14 quality-pass work began.",
  "AB1 2CD": "Item 6.3 quality pass (twenty-third), run at 2026-11-24T08:12Z: a placeholder postcode used in the first draft of that pass's own test fixture for audits/verify-dayre-weds-6.3-2026-11-24-twentythird.js (the DAY_RE 'Weds' fix), deliberately removed from the fixture itself before the pass finished because the test needed no postcode at all - but that pass's own write-up in AGENT_LOG.md quotes the placeholder in prose to record the correction made, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap this list has now closed thirty times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB, L17 7BX/L17 9BP, AA1 1AA, L1 1AA, L4 9SG, L4 9ZZ, L9 7AZ, PR9 3HW, L20 1DN, L9 9ZZ, L20 9ZZ, L20 9XX, ZZ98 8ZZ/XX00 0XX, ZZ97 6ZZ, L9 9DC, L23 3AU, L20 3DA, L9 9DZ, ZZ96 5ZZ, L9 8CD/ZZ11 1ZZ, CH1 2AB, WA14 6BP). Found and fixed on this run's own baseline full-checker-suite re-run, 2026-11-24T08:42Z, before any of this run's own item 1.2 quality-pass work began.",
  "ZZ95 4ZZ": "Item 4.3 quality pass (twenty-sixth), run at 2026-11-24T23:12Z: a fabricated, non-branch postcode injected on an isolated git-archive scratch extraction in place of gbp-packs/hirshmans-ainsdale.md's own real PR8 3HW, to prove RULE 1 (UNKNOWN) catches a postcode-shaped value matching no branch, the first time this checker had been proven by injection against that specific pack file rather than only against the branch's generated page. The scratch copy and its backup were deleted in full afterwards and the tracked gbp-packs/hirshmans-ainsdale.md and branches.json were confirmed untouched (sha256 unchanged), but that pass's own write-up in AGENT_LOG.md, AGENT_WORKLIST.md's item 4.3 block and audits/hirshmans-ainsdale-item-4.3-postcode-pack-injection-2026-11-24-twentysixth.txt all quote the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for; the value was committed without being added here, the same gap this list has now closed thirty-one times before it (L23 6TX, L23 3AZ, L9 8ZZ, L4 7TH, L9 9AA, L21 8JG/L20 3ER, WA14 9ZZ, ZZ99 9ZZ, SK7 3AB, L17 7BX/L17 9BP, AA1 1AA, L1 1AA, L4 9SG, L4 9ZZ, L9 7AZ, PR9 3HW, L20 1DN, L9 9ZZ, L20 9ZZ, L20 9XX, ZZ98 8ZZ/XX00 0XX, ZZ97 6ZZ, L9 9DC, L23 3AU, L20 3DA, L9 9DZ, ZZ96 5ZZ, L9 8CD/ZZ11 1ZZ, CH1 2AB, WA14 6BP, AB1 2CD). Found and fixed on the item 5.4 quality pass (nineteenth), 2026-11-25, during this pass's own baseline full-checker-suite re-run before any of this pass's own live-half work began - caught the next run, not left open the 24+ runs CH1 2AB was.",
  "ZZ93 3ZZ": "Item 4.5 quality pass (thirty-first), unattended scheduled run, 2026-11-28: a fabricated, non-branch postcode injected on an isolated git-archive scratch extraction in place of gbp-packs/scorah-hazel-grove.md's own real SK7 6BG, to prove RULE 1 (UNKNOWN) catches a postcode-shaped value matching no branch, the first time this checker had been proven by injection against that specific pack file rather than only against the branch's generated pages. A second injection the same pass, Scorah Bramhall's own real SK7 3LQ substituted for the same slot, separately proved RULE 3 (FOREIGN). The scratch copy was deleted in full afterwards and the tracked gbp-packs/scorah-hazel-grove.md and branches.json were confirmed untouched (sha256 unchanged throughout and after), but that pass's own write-up in AGENT_LOG.md, AGENT_WORKLIST.md's item 4.5 block and audits/scorah-hazel-grove-item-4.5-postcode-pack-injection-2026-11-28.txt all quote the injected value to record the test, which is exactly what NARRATIVE_POSTCODES exists for. Registered in the same commit as the write-up this time, per the standing lesson recorded against CH1 2AB (open 24+ runs because the value was quoted in committed prose without being added here in the same pass)."
};

// Twenty-fourth quality pass, item 1.3, 2026-10-13: every lookup against the
// dictionary above must compare NORMALIZED forms, the same discipline
// INTEREST already applies at its own construction below (norm(pc) rather
// than the raw key). A key written here exactly as norm() would produce it
// (uppercase, single internal space) works correctly either way, which is
// why this was invisible for twenty-three prior passes. Proved on a
// git-archive scratch copy, in two parts: (1) a key written with one extra
// internal space ("L9  8CD") and quoted elsewhere as plain English ("L9
// 8CD", the single-spaced form norm() and extract() both produce) made the
// unmodified rule 1 exemption at NARRATIVE_POSTCODES[pc] miss the match, so
// the genuinely-quoting file failed as UNKNOWN instead of being exempted;
// (2) the same non-normalized key, once it coincided with a real, live
// branch postcode (Clear Chemist Aintree's L9 7AS, written as lower-case
// "l9 7as"), still failed the run but with the WRONG diagnosis - "no
// narrative file quotes it" rather than the correct "now a real
// branches.json postcode (clearchemist_aintree)" - because byPostcode[],
// like narrativeQuotes[], is keyed by normalized postcodes and a raw,
// non-normalized key cannot match either. Both scratch injections were
// restored by byte copy before the pass ended; the tracked repo's own
// NARRATIVE_POSTCODES keys are all already normalized today, so this closes
// a latent gap, not a live breach. Fix: resolve every lookup through this
// normalized index instead of the raw NARRATIVE_POSTCODES object.
var NARRATIVE_POSTCODES_NORM = {};
Object.keys(NARRATIVE_POSTCODES).forEach(function (k) { NARRATIVE_POSTCODES_NORM[norm(k)] = k; });

// Files that DECLARE or DOCUMENT a postcode rather than USE it. This
// distinction is what makes rules 1 and 2 mean anything, and getting it wrong
// was caught while writing them: branches.json is the source of every
// postcode, so counting it as an appearance let rule 2 pass for a branch whose
// address had left every page and pack; and this file is itself scanned and is
// itself a narrative file, so writing a value into NARRATIVE_POSTCODES made
// that value appear in the repo and the stale-exemption rule could never fire.
// A postcode has to turn up somewhere a patient could read it before either
// rule is satisfied.
var SELF = "tools/check-postcodes.js";
var DECLARING = ["branches.json", SELF];

// Directories whose files are owned by a single branch, so rule 3 applies.
var OWNED_DIRS = [
  "modules/service/pages",
  "modules/switch/pages",
  "modules/branch/pages",
  "modules/service/weebly-paste",
  "gbp-packs"
];

var SKIP_DIRS = { ".git": 1, "node_modules": 1, ".vscode": 1 };
var TEXT_EXT = /\.(html|md|js|json|txt|css|ps1)$/i;

// Gitignore-derived debris skip list. Found on the 2026-10-19 quality-pass
// re-run of the full checker suite: of all 37 checkers, only this one
// failed, with 125 UNKNOWN/MISATTRIB findings, every single one of them
// against ".AGENT_LOG_fix_2.md" - a stray log-concatenation artefact from
// the run-194-documented FUSE unlink() bug on this mount (see .gitignore,
// "Lock-cleanup and git-lock debris"). That file is already gitignored, so
// it carries no real audit content and git itself has never tracked it, but
// this scanner walks the filesystem directly rather than through git and is
// therefore blind to .gitignore - it was reading probe/scratch debris as if
// it were public copy and flagging the random postcode-shaped text inside a
// pasted log dump as a real misattribution.
//
// The fix does not hand-list ".AGENT_LOG_fix_2.md": that is the same
// "a list of names is not a rule, it is a snapshot of what somebody could
// remember on the day they wrote it" trap this repo has hit repeatedly (see
// CLAUDE.md, the SEO-keywords and em-dash sections). .gitignore is the one
// place these debris patterns are already declared and actively maintained
// run over run, so the scanner now derives its own skip list from it. A new
// probe filename matching an existing .gitignore pattern is excluded
// automatically; a genuinely new debris shape is NOT in .gitignore yet and
// still surfaces here as a real failure, which is the correct prompt to add
// it there rather than to this checker.
var GITIGNORE_LINES = (function () {
  var p = path.join(ROOT, ".gitignore");
  if (!fs.existsSync(p)) return [];
  return fs.readFileSync(p, "utf8").split(/\r?\n/)
    .map(function (l) { return l.trim(); })
    .filter(function (l) { return l && l.charAt(0) !== "#"; });
})();

function globToRegExp(body) {
  var esc = body.replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, "[^/]*")
    .replace(/\?/g, "[^/]");
  return new RegExp("^" + esc + "$");
}

var GITIGNORE_RULES = GITIGNORE_LINES.map(function (pat) {
  var anchored = pat.charAt(0) === "/";
  var isDir = pat.charAt(pat.length - 1) === "/";
  var body = pat;
  if (anchored) body = body.slice(1);
  if (isDir) body = body.slice(0, -1);
  return { re: globToRegExp(body), anchored: anchored, isDir: isDir, body: body };
});

function isDebris(relPath) {
  var segments = relPath.split("/");
  var basename = segments[segments.length - 1];
  return GITIGNORE_RULES.some(function (rule) {
    if (rule.anchored) {
      if (rule.isDir) {
        return relPath === rule.body || relPath.indexOf(rule.body + "/") === 0;
      }
      return rule.re.test(relPath);
    }
    if (rule.isDir) return segments.indexOf(rule.body) !== -1;
    if (rule.body.indexOf("/") !== -1) {
      return relPath === rule.body || relPath.slice(-(rule.body.length + 1)) === "/" + rule.body;
    }
    return rule.re.test(basename);
  });
}

// Found on the item 1.3 quality pass (sixteenth), 2026-09-09. TEXT_EXT is an
// extension test, and modules/emar/weebly - one of the six files
// tools/extra-public-copy-files.js exists specifically to name, because it
// carries live estate copy without being a generated page - has NO extension
// at all (see CLAUDE.md, "The fifth public-copy file the pin checker didn't
// know about": check-em-dashes.js already had to learn this file was as
// public as modules/switch/weebly.html, twenty days after it should have).
// So every rule below (0 to 7) is structurally unable to see this one file:
// fs.readdirSync's own filter in scan() drops it before checkFile() ever
// runs, which is a different failure shape from every prior pass on this
// item - those all found a postcode PC_RE or PC_RE_LOOSE could not read
// inside a file that WAS being scanned; this is a file the scanner never
// visits at all. Proved by injection on a scratch copy outside the tracked
// tree: appended a line naming a real, foreign branch postcode (McCanns
// Chemist Aigburth's own L17 7BP, which belongs to no branch this file's
// content could legitimately discuss) to modules/emar/weebly. The
// unmodified checker reported the identical 927-files-scanned, 32-distinct-
// postcode, 0-failure baseline before and after the injection - not even a
// files-scanned count increase - proving the file was invisible to rule 1
// (UNKNOWN) rather than merely exempt from it. A second injection using the
// already-narrative-exempt ZZ99 9ZZ confirmed the same silent pass. Both
// injections discarded, scratch copy never touched the tracked repo. Fix:
// explicitly force-include every EXTRA_HTML_SEGMENTS path (the shared list
// check-em-dashes.js and check-cdn-pins.js already require) regardless of
// extension, rather than widening TEXT_EXT itself - widening the extension
// list would also start reading the dozens of extension-less lock-test and
// scratch artefacts this sandbox leaves lying around
// (.agent-lock.released-*, .locktest_probe, and similar), which are noise,
// not public copy. Re-verified after the fix on the same scratch copy, with
// a second, unambiguous injection: a fabricated, non-branch postcode
// ("AA1 1AA", belonging to no branches.json entry and not in
// NARRATIVE_POSTCODES) appended to modules/emar/weebly. Before the fix:
// 927 files scanned, 0 failures, identical whether the line was present or
// not. After the fix: 928 files scanned (one more - the file is now visible
// at all) and the injection fails as "UNKNOWN modules/emar/weebly: postcode
// AA1 1AA is in no branches.json entry". Restored by byte copy and
// sha256-reconfirmed identical both times (2f23a558...58272). Full checker
// suite re-run clean on the tracked repo afterwards. No postcode appears in
// modules/emar/weebly today, so this closes a latent gap, not a live
// breach.
var EXTRA_FORCE_INCLUDE = {};
require("./extra-public-copy-files.js").EXTRA_HTML_SEGMENTS.forEach(function (segs) {
  EXTRA_FORCE_INCLUDE[segs.join("/")] = 1;
});

var PC_RE = /\b([A-Z]{1,2}[0-9][A-Z0-9]?)\s?([0-9][A-Z]{2})\b/g;

// The scanner, and the blind spot under all six rules. Found on the item 1.3
// quality pass 2026-08-14 (fifth pass). Every rule above sits on PC_RE, so a
// postcode PC_RE cannot see is invisible to rule 1, 2, 3, 4, 5 and 6 at once -
// including a wrong one on a live page. PC_RE is uppercase-only and allows AT
// MOST ONE whitespace character, so "pr8 3hw", "Pr8 3Hw", "PR8&nbsp;3HW",
// "PR8  3HW" and a postcode wrapped across two lines are all unread. Four
// earlier passes proved the guard by injecting values in the one typographic
// form the guard was already looking for.
//
// It is not theoretical. check-nap.js, the sibling checker on the same data,
// hit this exact fault and fixed it for itself (see its lines 53 and 421: a
// "branch's postcode typed 'sk7 3bl' or 'Sk7 3bl' passed unread"); nobody
// carried the lesson across to this file. check-nap.js still holds that
// literal string today, in a file that is neither narrative nor declaring.
// Typed uppercase it would fail rule 1 as UNKNOWN. Typed lowercase it passes
// here in silence.
//
// PC_RE_LOOSE is the same shape, case-insensitive, with the separator widened
// to a run of ordinary spaces, tabs, a non-breaking space, an &nbsp; entity or
// one line wrap - and now REQUIRED. Requiring it is what keeps the widening
// honest: without it a case-insensitive match reads CSS hex colours (f0f9ff,
// e3e6ea, d8e4ec) and short git hashes (fb0d4bf) as postcodes.
//
// Widened again on the item 1.3 quality pass 2026-08-30 (sixth pass): the
// separator now also reads the URL forms %20, %2B, a literal + and a hyphen,
// because a postcode travels inside links as well as prose. Proved first:
// a Google Maps directions link with ANOTHER BRANCH'S postcode in + form,
// written into gbp-packs/mccanns-sandringham.md - copy that is pasted into
// the Google Business Profile, links included - passed all 36 checkers in
// silence. The generated pages' maps URLs are guarded by check-map-embeds
// (value, encoding, agreement) and check-nap caught the %20 form in a paste
// block, but the packs and any future URL-carrying surface had nothing. The
// INTEREST bound below is what makes this widening safe: a hyphenated or
// plus-joined token only counts if it canonicalises to a postcode the repo
// already has a position on, so date ranges, CSS tokens and street-number
// ranges like 61-63 stay unread.
//
// Widened again on the item 1.3 quality pass 2026-08-30 (seventh pass): the
// separator is now OPTIONAL (0 or more), not required. Proved first: a
// lowercase, no-separator postcode ("l177bp", Aigburth's L17 7BP with no
// space) written on a line naming McCanns Chemist Sandringham in
// gbp-packs/mccanns-sandringham.md - the exact MISATTRIB shape rule 6 exists
// to catch - passed all 36 checkers in silence, because PC_RE is
// uppercase-only and PC_RE_LOOSE's separator group was written as {1,10}, so
// a fused lowercase pair matched neither. The strict PC_RE already reads a
// fused UPPERCASE postcode ("L177BP") via its own optional \s?; the loose
// pattern had no equivalent for mixed or lower case. The INTEREST bound is
// what keeps a zero-separator match safe: a fused token only counts if it
// canonicalises to a postcode the repo already has a position on, so it
// cannot start reading arbitrary six-character runs out of hex colours,
// hashes or slugs elsewhere in the file - the exact risk the comment above
// this one warns against, and the reason the separator was required in the
// first place. Negative-tested: the injection above now fails as MISATTRIB;
// reverted after proving it, then fixed; all 36 checkers and all six
// generators re-run clean afterwards.
// Widened again on the item 1.3 quality pass 2026-09-01 (eighth pass): the
// separator recognised only the literal named entity "&nbsp;" and a raw
// U+00A0 character, not the two numeric character references that mean the
// same thing, "&#160;" (decimal) and "&#xa0;" (hex, either case). Proved
// first: Aigburth's postcode, split as "L17&#160;7BP" and again as
// "L17&#xa0;7BP", written on a line naming McCanns Chemist Sandringham in
// gbp-packs/mccanns-sandringham.md - the same MISATTRIB shape as every
// earlier pass on this item - passed all 36 checkers in silence. This is not
// a new class of gap, it is the SAME one check-nap.js already closed for
// itself: that file's own unesc() (line 236) has decoded
// "&nbsp;|&#160;|&#xa0;" case-insensitively since the item 1.4 quality pass,
// 2026-08-14, and the comment introducing PC_RE_LOOSE's percent-encoding
// widening already named this exact failure mode ("nobody carried the
// lesson across to this file") without it being fixed here until now. Fix:
// both numeric forms added to the separator alternation, the hex form's
// letters written out in both cases because this regex carries no "i" flag
// (case is handled by writing [A-Za-z] explicitly in the postcode groups
// instead, so adding an "i" flag here would also loosen %2B/%20/&nbsp;
// matching in ways not audited). Negative-tested: the injection above now
// fails as both FOREIGN and MISATTRIB; reverted after proving it on a
// scratch copy outside the working tree, then applied here; all 36 checkers
// and all six generators re-run clean afterwards.
//
// Widened again on the item 1.3 quality pass 2026-09-02 (ninth pass): the
// named entity itself, "&nbsp;", was still written as four fixed lowercase
// letters, and the eighth pass's own comment above named the reason without
// closing it - no "i" flag was added because it would also loosen %2B, %20
// and the hex numeric form in ways not audited, but the entity's OWN case
// was never separately widened the way "&#xa0;" already had been (compare
// "[xX][aA]0" two lines up). So "&NBSP;", "&Nbsp;" and every other case
// variant of the named entity matched nothing. Proved first, file-wide, not
// just against the regex in isolation: Aigburth's postcode written as
// "L17&NBSP;7BP" on the McCanns Chemist Sandringham line of Post B in
// gbp-packs/mccanns-sandringham.md extracted as zero postcodes under the
// unmodified pattern - a node -e run against the mutated file found only the
// correct "L17 4JP" already on the page, so neither rule 3 nor rule 6 had
// anything to fire on, and the full 36-checker suite passed at exit 0 with
// the injected foreign postcode present. check-nap.js's unesc() has decoded
// &nbsp; case-insensitively (a whole-pattern "gi" flag on a separate,
// single-purpose regex) since the item 1.4 quality pass, 2026-08-14; this
// file never had an equivalent for the named entity specifically. Fix: the
// four letters of "nbsp" each written as an upper/lower pair, the same
// convention the hex form already used, so the numeric forms, "%2B", "%20",
// "+" and "-" stay exactly as case-sensitive as before. Negative-tested: the
// injection above now fails as FOREIGN (file-level, gbp-packs is an
// OWNED_DIRS directory) after the fix and passed silently before it;
// reverted by byte copy from a pre-mutation backup (sha256-verified
// identical), then the fix applied to the tracked checker and re-verified
// there too; all 36 checkers and all six generators re-run clean
// afterwards.
var PC_RE_LOOSE = /\b([A-Za-z]{1,2}[0-9][A-Za-z0-9]?)(?:&[nN][bB][sS][pP];|&#(?:160|[xX][aA]0);|%20|%2B|\+|-|[ \t ]|\r?\n[ \t]*){0,10}([0-9][A-Za-z]{2})\b/g;

function norm(pc) { return String(pc || "").toUpperCase().replace(/\s+/g, " ").trim(); }
function rel(p) { return path.relative(ROOT, p).replace(/\\/g, "/"); }

// postcode -> branch. Two entries can share a postcode: Clear Chemist Aintree
// and head office are both at Unit 20 Brookfield, L9 7AS. Prefer a live
// trading branch over a disposed one, and over head office, so the reported
// owner is the one a reader would expect.
function rank(b) { return (b.disposed ? 0 : 2) + (b.id === "rbh_head_office_aintree" ? 0 : 1); }
var byPostcode = {};
branches.forEach(function (b) {
  var pc = norm(b.postalCode);
  if (!pc) return;
  if (!byPostcode[pc] || rank(b) > rank(byPostcode[pc])) byPostcode[pc] = b;
});

// The one place a shared postcode is meant to happen, named so rule 7 below
// can tell it apart from a data-entry accident. rank() (above) exists only to
// pick a display owner when two entries share a value; it treats a deliberate
// co-location and a genuine duplication error identically, which is exactly
// the gap rule 7 closes.
var DELIBERATE_SHARED_POSTCODES = {
  "L9 7AS": {
    ids: ["clearchemist_aintree", "rbh_head_office_aintree"],
    reason: "Unit 20 Brookfield: Clear Chemist Aintree and head office are the same building by design, not a data error."
  }
};

// What the loose pass is allowed to report, and the boundary is deliberate.
// A loose match only counts if it canonicalises to a postcode this repo
// already has a position on: a branches.json value, live or disposed, or a
// named historical value. That set covers the whole of this item's risk. The
// dangerous error is a REAL postcode that sends a patient to the wrong place -
// another branch's, or CH49 1SX itself - and every one of those is in here.
//
// What is deliberately NOT covered: a postcode-shaped string that belongs to
// no branch and is not a named historical value, written in lower case. It
// stays out because matching that class case-insensitively flags "vitamin B12
// 3rd" in ordinary copy, and this repo has already learned where that road
// goes - three standing UNOWNED warnings were read as noise by three
// consecutive passes before rule 6 was written. A checker that cries wolf gets
// widened until it means nothing. Written in upper case that class still fails
// rule 1 today, which is where it should be caught.
var INTEREST = {};
Object.keys(byPostcode).forEach(function (pc) { INTEREST[pc] = 1; });
branches.forEach(function (b) { if (norm(b.postalCode)) INTEREST[norm(b.postalCode)] = 1; });
Object.keys(NARRATIVE_POSTCODES).forEach(function (pc) { INTEREST[norm(pc)] = 1; });

// The one place postcodes are read out of text, so widening it widens all six
// rules at once and none of them can drift apart again.
//
// Widened on the item 1.2 quality pass 2026-08-30 (sixth pass): the text is
// also read through a URL-decoded view. The 1.3 widening the run before put
// %20 and %2B in the SEPARATOR, but a postcode inside a fully encoded URL is
// PRECEDED by %20 or %2C too ("...Ainsdale%2C%20PR8%203HN..."), and the digit
// in that escape defeats the leading \b, so neither regex ever started
// matching - proved by injection on a Hirshmans map URL, where a foreign
// PR8 3HN in %20 form passed this checker at exit 0 while the plain-text form
// failed it. check-map-embeds catches this on generated pages; a pack's
// encoded maps link had nothing. Decoding the common escapes to spaces in a
// second view gives the boundary back; both views feed the same INTEREST
// bound, so nothing new can be misread.
//
// Widened on the item 1.3 quality pass 2026-11-30 (thirty-third pass): every
// prior widening (case, whitespace variants, &nbsp;, URL encoding, nested
// percent-encoding) still assumed the postcode's own LETTERS AND DIGITS sit
// next to each other in the text. Proved by injection that they need not:
// a zero-width space (U+200B) threaded between every character of a real,
// wrong postcode - visually and semantically identical to a reader or a
// browser, which renders a ZWSP as nothing - defeated PC_RE and PC_RE_LOOSE
// at once, on BOTH views, because neither regex's character classes admit
// an invisible code point inside the outward or inward groups themselves
// (only the separator between them was ever widened). Injected McCanns
// Aigburth's own postcode (L17 7BP), ZWSP-threaded, into the visible
// contact-line of McCanns Sandringham's branch landing page in place of its
// correct L17 4JP - exactly the FOREIGN failure shape rule 3 exists for -
// and the run stayed exit 0, 0 failures: the postcode was not merely
// unattributed, it was never extracted as a postcode at all, so rules 1,
// 2, 3, 5 and 6 all had nothing to see. A patient reading the page sees a
// plausible, wrong, unchecked address. Fix: strip the handful of
// zero-width/invisible code points a copy-paste from Word, a PDF or a rich
// text source can carry (ZWSP, ZWNJ, ZWJ, word joiner, the BOM/ZWNBSP) from
// the text before either view is built, not from inside the regex, so every
// existing widening keeps working unchanged. Stripping only ever removes
// characters that already render as nothing, so no legitimate postcode
// occurrence can be made to disappear or misread by this change.
//
// Widened on the item 1.3 quality pass 2026-12-01 (thirty-fourth pass): the
// thirty-third pass's own fix picked five zero-width/BOM code points from the
// "copy-paste from Word, a PDF or a rich text source" family it named, but
// left out the one member of that exact family that is not zero-width when
// it fails to break a line - the SOFT HYPHEN (U+00AD), which Word inserts at
// every optional hyphenation point and which every mainstream browser
// renders as nothing when the word it sits inside does not wrap. Proved by
// injection, on a scratch copy, the same FOREIGN failure shape and the same
// branch as the prior pass: McCanns Aigburth's own postcode (L17 7BP),
// soft-hyphen-threaded between every character, in place of McCanns
// Sandringham's correct L17 4JP in the visible contact-line of
// modules/branch/pages/pharmacy-mccanns-sandringham.html. Exit 0, 0
// failures, same file and postcode counts as baseline - stripInvisible()'s
// existing character class does not admit U+00AD, so the soft-hyphenated
// string was never extracted as a postcode at all, the identical blind spot
// the thirty-third pass fixed for ZWSP/ZWNJ/ZWJ/word-joiner/BOM, just one
// code point over. NEGATIVE CONTROL: the same character threaded through an
// ordinary word ("Liverpool") on the same page ran clean too, confirming the
// checker does not crash or otherwise choke on U+00AD generally - the gap is
// specific to it falling outside the stripped set. Fix: add U+00AD to the
// same stripped set, in the same place, for the same reason - it already
// renders as nothing to a reader, so stripping it cannot make a genuine
// postcode occurrence disappear or misread.
// Quality pass 2026-12-02 (thirty-fifth pass): LRM/RLM (U+200E/U+200F), the
// bidi directional-mark pair from the same invisible-character-from-a-
// copy-paste family as the six code points already stripped below, were
// not in the stripped set. Threading U+200E through McCanns Aigburth's
// postcode (L17 7BP) in place of McCanns Sandringham's correct L17 4JP in
// the live contact-line caught nothing before this fix (exit 0, same
// counts as baseline) - identical blind spot to the ZWSP/ZWNJ/ZWJ/word-
// joiner/BOM gap (33rd pass) and the soft-hyphen gap (34th pass), one
// code point pair further in the same family. Negative control (the same
// character threaded through Liverpool) stayed clean, confirming the gap
// is specific to falling outside this set, not general fragility. Added
// both U+200E and U+200F together since they are the same directional-
// mark pair and fixing one without the other would leave an identical
// gap one character over, as the soft-hyphen pass found for the earlier
// five.
// Quality pass 2026-12-03 (thirty-sixth pass): ALM (U+061C, Arabic Letter
// Mark), the singular Arabic counterpart to the LRM/RLM pair just fixed -
// same invisible-bidi-control family, same copy-paste origin, no
// right-to-left counterpart of its own because it is one already. Scratch-
// copy injection (McCanns Aigburth's own L17 7BP, U+061C-threaded, in
// place of McCanns Sandringham's correct L17 4JP in the live contact-line
// of modules/service/pages/pharmacy-first-mccanns-sandringham.html) caught
// nothing before this fix: exit 0, same 57-postcode/3-warning baseline as
// an uninjected run. Identical blind spot to the six code points already
// stripped and to the LRM/RLM pair (35th pass) - one more character one
// step along the same family. NEGATIVE CONTROL: the same character threaded
// through "Liverpool" on the same page stayed clean both before and after,
// confirming the checker does not choke on U+061C generally - the gap is
// specific to it falling outside the stripped set. Fix: add U+061C to the
// same stripped set, in the same place, for the same reason.
// Quality pass 2026-12-05 (thirty-seventh pass): U+2062 (INVISIBLE TIMES),
// one of the four invisible math-markup operators (U+2061-U+2064) that
// Word's own Equation Editor inserts around copied formulae - a different
// corner of the same "copy-paste from Word, a PDF or a rich-text source"
// family already named above, not another bidi mark. Scratch-copy
// injection (McCanns Aigburth's own L17 7BP, U+2062-threaded with no space,
// in place of McCanns Sandringham's correct L17 4JP in the live
// contact-line of modules/switch/pages/switch-prescriptions-mccanns-
// sandringham.html - a page not used by any of the six prior invisible-
// character passes) caught nothing before this fix: exit 0, same
// 57-postcode/3-warning baseline as an uninjected run. Identical blind spot
// to every code point already stripped - one more character, a new corner
// of the family. NEGATIVE CONTROL: the same character threaded through
// "Liverpool" on the same page stayed clean both before and after,
// confirming the gap is specific to U+2062 falling outside the stripped
// set, not general fragility. Fix: add U+2062 to the same stripped set, in
// the same place, for the same reason - it already renders as nothing to a
// reader, so stripping it cannot make a genuine postcode occurrence
// disappear or misread.
function stripInvisible(s) {
  return String(s).replace(/[​‌‍⁠­﻿‎‏؜⁢]/g, "");
}

function extract(text) {
  var found = {};
  var m;
  text = stripInvisible(text);
  var views = [text];
  // Iterate the decode to a fixed point (bounded) so a postcode hidden
  // behind MORE than one layer of percent-encoding still surfaces -
  // "%2520" is "%20" re-encoded, itself standing for a plain space.
  // Widened on the item 1.2 quality pass 2026-08-30 (seventh pass): proved
  // by injection that a foreign postcode joined by %2520 passed this
  // checker at exit 0, because the single-pass decode only ever stripped
  // one layer, so "%2520" never became "%20" and never became a space.
  // %25 decodes to a literal "%", which is correct URL decoding regardless
  // of postcodes; it just means a run of %25xx collapses one layer per
  // pass. Bounded at 5 passes, far more than any real URL needs, so a
  // pathological string cannot loop forever.
  var decoded = text;
  for (var i = 0; i < 5; i++) {
    var next = decoded.replace(/%(?:20|2C|2B|25)/gi, function (m2) {
      return m2.toLowerCase() === "%25" ? "%" : " ";
    });
    if (next === decoded) break;
    decoded = next;
  }
  if (decoded !== text) views.push(decoded);
  views.forEach(function (t) {
    PC_RE.lastIndex = 0;
    while ((m = PC_RE.exec(t)) !== null) found[norm(m[1] + " " + m[2])] = true;
    PC_RE_LOOSE.lastIndex = 0;
    while ((m = PC_RE_LOOSE.exec(t)) !== null) {
      var pc = norm((m[1] + " " + m[2]).toUpperCase());
      if (INTEREST[pc]) found[pc] = true;
    }
  });
  return Object.keys(found);
}

// Longest-suffix match on "<brandSlug>-<townSlug>" (as check-nap.js does),
// falling back to a brandSlug prefix for the paste blocks and packs, whose
// names are "cherry-lane-old-..." rather than "...-cherry-lane-walton".
function ownerOf(relPath) {
  var stem = path.basename(relPath).replace(/\.(html|md)$/, "");
  var best = null;
  branches.forEach(function (b) {
    if (!b.brandSlug || !b.townSlug) return;
    var suffix = b.brandSlug + "-" + b.townSlug;
    if (stem.endsWith(suffix) && (!best || suffix.length > best.key.length)) best = { b: b, key: suffix };
    if (stem === suffix && (!best || suffix.length > best.key.length)) best = { b: b, key: suffix };
  });
  if (best) return best.b;

  // Prefix fallback: for a filename with no suffix match, matched at
  // brandSlug length only. If two or more DISTINCT branches share a
  // brandSlug (Scorah, McCanns, Fishlocks), a bare "<brandSlug>-..."
  // filename cannot tell them apart, and picking one by branches.json
  // array order is a false confident answer rather than an honest "cannot
  // tell" - the exact shape rule 5's UNOWNED warning already exists to
  // report for modules/branch/pages/INDEX.md and SEO.md. Found on the item
  // 1.3 quality pass (twenty-third), 2026-09-18, closing the twenty-second
  // pass's own forward note. Proved on a scratch copy: a synthetic
  // modules/service/weebly-paste/mccanns-price-list.html, naming no branch
  // in its prose, carrying McCanns Aigburth's own real postcode (L17 7BP)
  // passed all 35 checkers in total silence - the old code resolved the
  // owner to mccanns_aigburth purely because it appears before
  // mccanns_sandringham in branches.json, not because the filename says
  // so. The identical filename carrying McCanns Sandringham's own real
  // postcode (L17 4JP) instead failed as FOREIGN, wrongly blaming
  // mccanns_aigburth for content that may have been entirely correct
  // Sandringham copy. Both are the same underlying defect: an ambiguous
  // filename was given a definite owner instead of none. No real tracked
  // file hits this path today (the two files that use the prefix fallback,
  // both under Cherry Lane, have a brandSlug no other branch shares), so
  // this closes a latent gap, not a live breach. Fix: collect every
  // distinct branch matching at the longest brandSlug length; exactly one
  // match keeps the old behaviour, two or more now return null so rule 5
  // reports UNOWNED instead of guessing.
  var prefixMatches = [];
  var prefixLen = 0;
  branches.forEach(function (b) {
    if (!b.brandSlug) return;
    if (stem.indexOf(b.brandSlug + "-") !== 0) return;
    if (b.brandSlug.length > prefixLen) {
      prefixLen = b.brandSlug.length;
      prefixMatches = [b];
    } else if (b.brandSlug.length === prefixLen && prefixMatches.indexOf(b) === -1) {
      prefixMatches.push(b);
    }
  });
  return prefixMatches.length === 1 ? prefixMatches[0] : null;
}

// Rule 6's informal-shorthand alias. See the comment above the rule 6 block
// in checkFile() for the full rationale and the item 1.3 twelfth-pass proof.
// Derived once per branch and cached, not recomputed per file.
var GENERIC_SUFFIX = /\s+(Chemists?|Pharmacy)$/i;
var aliasOf = (function () {
  var cache = {};
  return function (b) {
    if (Object.prototype.hasOwnProperty.call(cache, b.id)) return cache[b.id];
    var stem = (b.brandLabel || "").replace(GENERIC_SUFFIX, "").trim();
    var town = null;
    if (b.branchName && b.brandLabel && b.branchName !== b.brandLabel &&
        b.branchName.indexOf(b.brandLabel) === 0) {
      town = b.branchName.slice(b.brandLabel.length).trim();
    } else if (b.seoTown) {
      town = b.seoTown;
    }
    var alias = (stem && town) ? (stem + " " + town) : null;
    cache[b.id] = alias;
    return alias;
  };
})();

// Rule 6's second shorthand: the BARE brand word alone, with neither the
// generic suffix nor the town. Found on the item 1.3 quality pass
// (eighteenth), 2026-09-12. aliasOf() above drops the generic suffix but
// still requires the town to be present, so a line that names a branch by
// the brand word ON ITS OWN - "Smartts", "Riddings" - matches neither
// branchName (which still carries the generic word) nor alias (which still
// carries the town), and rule 6 never sees it at all. Not theoretical:
// compliance/WEIGHT_LOSS_LIVE_PAGE_ASSESSMENT.md line 174, a real, tracked,
// non-narrative sentence, already reads "Verified identical at Smartts,
// Riddings and SK Chemists" - bare style for two of its three branches.
// Proved by injection on a scratch copy: an equivalent sentence ("Smartts's
// own registered pharmacy address postcode is L23 3AT", Gordon Short
// Crosby's real postcode, wrong for Smartts Chemist Bootle's own L20 9HH)
// passed all 36 checkers in total silence.
//
// A bare single word needs two guards branchName and alias do not, both
// gated the same way every other exemption in this file is: named, reasoned,
// and checked for staleness rather than hand-picked once and forgotten.
//
// First, uniqueness among live branches. Scorah, McCanns and Fishlocks each
// name two branches, so a bare "Scorah" or "McCanns" is genuinely ambiguous
// - correctly unattributable to one branch, not a gap - and stemCounts below
// keeps those three out.
//
// Second, a minimum length of five characters, which is what keeps "SK" out.
// A two-letter stem would turn "ask", "task", "risk" and even "SK7" itself
// into a MISATTRIB candidate on every line that happens to carry any other
// branch's real postcode - the exact "cries wolf" failure the comment above
// INTEREST already warns against, one rule further along.
//
// Length and uniqueness are not enough by themselves, though: a repo-wide
// sweep comparing old (branchName/alias only) against new (plus the bare
// stem) matching, the same method the twelfth and seventeenth passes used,
// found clearchemist_aintree's bare stem, "Clear", is also an ordinary
// English word - it turned 52 routine sentences ("it is clear the customer
// is being offered...", "CLEAR means the reference permits it") into a false
// single-branch attribution, none of which name the branch at all. There is
// no shape-based rule that keeps "Clear" out while keeping "Riddings",
// "Smartts", "Tiffenbergs", "Hirshmans", "Gordon Short", "Cherry Lane" and
// "Coleman and Leighs" in - none of those seven are ordinary English words,
// "Clear" is the one that is - so BARE_STEM_EXCLUDE names it explicitly,
// with a reason, the same convention as NARRATIVE_POSTCODES and
// DELIBERATE_SHARED_POSTCODES elsewhere in this file. The staleness check
// below fails the run if the excluded key ever stops matching any live
// branch's stem, so the exclusion cannot rot into excusing something else.
//
// Re-verified after excluding "Clear": the same repo-wide sweep found 506
// lines moving from zero or ambiguous matches to exactly one, all of them
// genuine single-branch mentions (spot-checked across all eight affected
// branches), and 6 lines moving from one match to two or more - all six
// genuine multi-branch sentences the old match had been under-attributing to
// one branch by substring luck, the same "more correct, not a regression"
// shape the twelfth pass's alias widening and the seventeenth pass's
// case-insensitivity fix both already established. None of the 506 or the 6
// carries a postcode today, so this closes a latent gap rather than a live
// breach. Re-verified on the original injection: the Smartts sentence above
// now fails as MISATTRIB; reverted by byte copy and sha256-reconfirmed
// identical, then applied to the tracked checker and re-verified there too.
var BARE_STEM_EXCLUDE = {
  "clear": "clearchemist_aintree's bare stem is also an ordinary English word; " +
    "word-boundary matching on it flags routine prose (\"it is clear that...\"), not a branch mention."
};
var bareStemOf = (function () {
  var counts = {};
  branches.forEach(function (b) {
    var s = (b.brandLabel || "").replace(GENERIC_SUFFIX, "").trim().toLowerCase();
    if (s) counts[s] = (counts[s] || 0) + 1;
  });
  var cache = {};
  return function (b) {
    if (Object.prototype.hasOwnProperty.call(cache, b.id)) return cache[b.id];
    var stem = (b.brandLabel || "").replace(GENERIC_SUFFIX, "").trim();
    var key = stem.toLowerCase();
    var bare = (stem.length >= 5 && counts[key] === 1 && !BARE_STEM_EXCLUDE[key]) ? stem : null;
    cache[b.id] = bare;
    return bare;
  };
})();
function bareStemHit(lineLower, phrase) {
  if (!phrase) return false;
  var esc = phrase.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp("\\b" + esc + "\\b").test(lineLower);
}

// Rule 6's own known-exception list. Found while proving the bare-stem
// widening above on the tracked repo (not the scratch injection): rule 6
// has no way to parse negation or comparison, only "one branch named, one
// postcode present, they must match." A line can legitimately CONTRAST one
// branch's fact against another's, naming the branch that is NOT being
// described.
// compliance/WEIGHT_LOSS_LIVE_PAGE_ASSESSMENT.md:538 reads "The legacy
// page's own footer address (388 Longmoor Lane, Aintree, Liverpool L9 9DB)
// matches branches.json; unlike Hirshmans, no address error was found on
// this instance." - inside a paragraph that is entirely about Tiffenbergs
// Chemist Aintree's own, correct address (L9 9DB); "Hirshmans" is only a
// backward reference to a DIFFERENT branch's earlier, separate finding
// (Q85). Before the bare-stem widening this line matched zero branches and
// was silently skipped, which is why seventeen prior passes never surfaced
// it; the widening makes "Hirshmans" visible here for the first time and,
// with nothing else on this specific line to disambiguate it, rule 6 reads
// it as a misattribution. It is not one: no page, pack, paste block or
// patient-facing copy is affected, this is prose in an internal compliance
// file describing what a checker already correctly confirmed elsewhere.
// Keyed on the file, the wrongly-named branch and the postcode actually on
// the line, so this excuses only this exact combination - anything else
// naming Hirshmans against a real foreign postcode anywhere else still
// fails. The staleness check below fails the run if the sentence moves, is
// removed, or the postcode changes, so the exemption cannot silently start
// covering a different, real error.
var MISATTRIB_KNOWN = {
  "compliance/WEIGHT_LOSS_LIVE_PAGE_ASSESSMENT.md::hirshmans_ainsdale::L9 9DB":
    "Comparative reference (\"unlike Hirshmans\") inside a paragraph about " +
    "Tiffenbergs Chemist Aintree's own, correct address; not a misattribution."
};
var misattribKnownUsed = {};

// UNKNOWN_KNOWN: a narrow, per-(file, postcode) exemption from rule 1
// (UNKNOWN) for a file that is deliberately kept OUTSIDE NARRATIVE_FILES
// (see the comment above that list) so that rule 6 (MISATTRIB) keeps
// checking it. Without this, such a file has no way to legitimately quote a
// historical postcode already registered in NARRATIVE_POSTCODES: rule 1's
// "if (!b)" branch below only consults NARRATIVE_POSTCODES when isNarrative
// is true. Found run 185, 2026-09-20: Rishi's own commit 5c694665
// (2026-09-19) added prose to compliance/WEIGHT_LOSS_LIVE_PAGE_ASSESSMENT.md
// quoting Wilmslow's real historical postcode SK9 2TA (a value already
// registered in NARRATIVE_POSTCODES since the item 1.3 tenth quality pass,
// 2026-09-03, and already quoted without complaint in AGENT_LOG.md and other
// true narrative files) to describe what a live, non-RBH third-party page
// still shows for the disposed Wilmslow branch - see Q116. That postcode is
// not a claim about any branch this repo tracks and could not be, since
// Wilmslow carries no branches.json entry at all; failing the whole 37-file
// suite over a quote the checker's own NARRATIVE_POSTCODES list already
// recognises as legitimate is exactly the "right rule, wrong file-set" shape
// this repo's own history keeps finding. Keyed on file + postcode, not just
// postcode, so it excuses nothing else on this file and nothing on any other
// file; the staleness check below fails the run if the quote is removed or
// the postcode changes.
var UNKNOWN_KNOWN = {
  "compliance/WEIGHT_LOSS_LIVE_PAGE_ASSESSMENT.md::SK9 2TA":
    "Wilmslow's real historical postcode (disposed 1 July 2026, no " +
    "branches.json entry), quoted to record what the live, non-RBH-owned " +
    "simpleweightloss.co.uk still shows for that address. See Q116."
};
var unknownKnownUsed = {};

var failures = [];
var warnings = [];
var seenPostcodes = {};      // postcode -> [every file carrying it]
var seenAsUse = {};          // postcode -> [files that USE it: pages, packs, paste blocks]
var narrativeQuotes = {};    // postcode -> [narrative files quoting it, excluding this file]
var filesScanned = 0;

function fail(m) { failures.push(m); }
function warn(m) { warnings.push(m); }

function scan(dir) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
    var p = path.join(dir, e.name);
    var r = rel(p);
    if (e.isDirectory()) {
      if (!SKIP_DIRS[e.name] && !isDebris(r)) scan(p);
      return;
    }
    if (!EXTRA_FORCE_INCLUDE[r] && isDebris(r)) return;
    if (!TEXT_EXT.test(e.name) && !EXTRA_FORCE_INCLUDE[r]) return;
    checkFile(p);
  });
}

function checkFile(p) {
  var r = rel(p);
  var text = fs.readFileSync(p, "utf8");
  var list = extract(text);
  filesScanned++;
  if (!list.length) return;

  // Any file under audits/ is a narrative surface: it is the audit recording
  // itself, the same rationale as the listed files above. Found on the item
  // 4.3 quality pass 2026-08-12: run 95 wrote its injection value (SK7 1BJ)
  // into audits/nap-check-2026-08-12.txt AFTER running the checkers, so the
  // committed state was red and no run had seen it. Directory membership only
  // grants the right to QUOTE; the value must still be named in
  // NARRATIVE_POSTCODES, so a wrong postcode typed into an audit file still
  // fails.
  var isNarrative = NARRATIVE_FILES.indexOf(r) !== -1 || r.indexOf("audits/") === 0;
  var ownedDir = OWNED_DIRS.filter(function (d) { return r.indexOf(d + "/") === 0; })[0];
  var owner = ownedDir ? ownerOf(r) : null;

  if (ownedDir && !owner) warn("UNOWNED " + r + " carries " + list.join(", ") + " but no branch could be matched to the filename");

  list.forEach(function (pc) {
    (seenPostcodes[pc] = seenPostcodes[pc] || []).push(r);
    if (!isNarrative && DECLARING.indexOf(r) === -1) (seenAsUse[pc] = seenAsUse[pc] || []).push(r);
    if (isNarrative && r !== SELF) (narrativeQuotes[pc] = narrativeQuotes[pc] || []).push(r);
    var b = byPostcode[pc];

    if (!b) {
      if (isNarrative && NARRATIVE_POSTCODES_NORM[pc]) return;
      var unknownKey = r + "::" + pc;
      if (UNKNOWN_KNOWN[unknownKey]) { unknownKnownUsed[unknownKey] = true; return; }
      if (isNarrative) {
        fail("UNKNOWN  " + r + ": postcode " + pc + " is in no branches.json entry and is not a named historical value. " +
             "If the audit legitimately quotes it, add it to NARRATIVE_POSTCODES with a reason; otherwise correct it.");
        return;
      }
      fail("UNKNOWN  " + r + ": postcode " + pc + " is in no branches.json entry");
      return;
    }
    // Re-proven on the item 1.3 quality pass (tenth), 2026-09-03, not
    // individually re-tested since the original six-rule hardening on
    // 2026-08-11. Under the data-management convention this repo actually
    // follows (a disposal removes the branch from branches.json entirely -
    // Wilmslow, Q2, 5 August 2026 - rather than keeping the record with
    // disposed:true set), this rule has zero live branches to protect at any
    // moment when no disposal is mid-flight. It is not dead code: Wilmslow's
    // own history (see git log 3d1cc18, 1d8821c) shows the record DID sit in
    // branches.json with disposed:true for a period before full removal, so a
    // future disposal following the same pattern would need this rule live
    // during that window. Re-proven by injection on a scratch copy (a
    // disposed:true entry added there only, using Wilmslow's own real
    // historical postcode SK9 2TA, plus a synthetic OWNED_DIRS page carrying
    // it): fired correctly as DISPOSED, and rule 2 correctly did not demand
    // the same postcode be used anywhere once the branch was flagged
    // disposed. Scratch copy discarded; nothing in the tracked repo changed
    // by this proof.
    if (b.disposed && ownedDir) {
      fail("DISPOSED " + r + ": postcode " + pc + " belongs to disposed branch " + b.id);
      return;
    }
    if (owner && norm(owner.postalCode) !== pc) {
      fail("FOREIGN  " + r + ": owned by " + owner.id + " (" + norm(owner.postalCode) + ") but carries " + pc + " (" + b.id + ")");
    }
  });

  // Rule 6. Found on the item 1.3 quality pass 2026-08-13, from this
  // checker's own standing UNOWNED warnings rather than from the data.
  // modules/branch/pages/INDEX.md and SEO.md each carry SIX branches and six
  // postcodes, so ownerOf() can match no single owner, rule 3 is switched off
  // for them, and the only rule left is rule 1 - which asks whether a postcode
  // is REAL, not whether it is on the RIGHT branch. A real postcode against the
  // wrong branch is precisely the McCanns Sandringham error this item exists
  // to prevent, and it would have passed here in silence. It is not a
  // theoretical gap: both files hold the most confusable pair in the estate,
  // McCanns Aigburth L17 7BP and McCanns Sandringham L17 4JP - same brand,
  // same L17 district, five lines apart - and both files are public SEO
  // descriptions pasted into Weebly. Checked line by line, and ONLY where a
  // line names exactly one branch, so a page that merely mentions a
  // neighbouring branch is never accused. Narrative and declaring files are
  // exempt for the usual reason: they quote the wrong value on purpose.
  // Rule 6 also recognises the informal shorthand this repo's own narrative
  // prose actually uses for a branch, not just the literal branchName field.
  // Found on the item 1.3 quality pass (twelfth), 2026-09-04, proved first on
  // compliance/WEIGHT_LOSS_LIVE_PAGE_ASSESSMENT.md, a real, tracked,
  // non-narrative, non-declaring file that discusses named branches, and is
  // outside OWNED_DIRS so rules 3, 4 and 5 never apply to it at all. Injected
  // a line reading "Riddings Timperley's registered pharmacy address postcode
  // is L20 9HH" (Smartts Bootle's real postcode, wrong for Riddings, whose
  // own is WA15 6BP): passed all 36 checkers in total silence, because
  // "Riddings Timperley" does not contain this branch's branchName field,
  // "Riddings Pharmacy", as a substring. That shorthand is not an edge case:
  // it is the exact phrasing CLAUDE.md and this same compliance file already
  // use throughout for ten of the sixteen branches ("Scorah Bramhall",
  // "Fishlocks Ainsdale", "McCanns Sandringham", "Smartts Bootle", "Riddings
  // Timperley", "Gordon Short Crosby", "Cherry Lane Walton", "Coleman and
  // Leighs Walton", "Tiffenbergs Aintree", "Hirshmans Ainsdale") - none of
  // which contain their own branchName as a substring, so a wrong postcode on
  // any one of those exact lines, in any file outside OWNED_DIRS, had zero
  // rule covering it. aliasOf() derives the shorthand from data rather than a
  // hand-written list, the "shape, not list" convention this repo has needed
  // repeatedly (claim-patterns.js, the generator-less module-folder scan in
  // check-cdn-pins.js): brandLabel with its trailing generic word ("Chemist",
  // "Chemists" or "Pharmacy") dropped, plus the town word branchName itself
  // already carries for the six shared-brand branches (so mccanns_sandringham
  // correctly resolves to "Sandringham", the identifier this repo's own prose
  // and file paths use, and NOT "St Michael's", the current seoTown a page
  // title shows - seoTown moves, per item 5.7, and the branch's own
  // branchName is what stayed put), falling back to seoTown only for the ten
  // branches whose branchName carries no town of its own. Negative-tested:
  // the injection above now fails as MISATTRIB after the fix and passed
  // silently before it; reverted by byte copy from the pre-injection backup
  // (sha256-verified identical), then the fix applied to the tracked checker
  // and re-verified there too. Full 36-checker suite and all six generators
  // re-run clean afterwards. A repo-wide scan compared old (branchName-only)
  // against new (branchName-or-alias) matching on every line of every
  // in-scope file: 10 lines move from exactly one match to two or more, all
  // of them genuine multi-branch sentences the old substring-only match had
  // been under-counting by luck (e.g. "Fishlocks Ainsdale, Fishlocks
  // Eccleston, Clear Chemist Aintree and Smartts Bootle" matched only "Clear
  // Chemist" before), so the new behaviour - correctly refusing to attribute
  // an ambiguous line to a single branch - is more correct, not a regression;
  // confirmed none of the 10 carries a postcode today, so nothing on the
  // tracked repo was being protected by the old, wrong single-match reading.
  if (!isNarrative && DECLARING.indexOf(r) === -1) {
    text.split(/\r?\n/).forEach(function (line, idx) {
      // Found on the item 1.3 quality pass (seventeenth), 2026-09-11. Every
      // rule that reads a POSTCODE in this file has been made case-insensitive
      // over sixteen prior passes (PC_RE_LOOSE, the &nbsp; forms, the URL
      // escapes); the branch-NAME half of rule 6 never was. line.indexOf()
      // below is case-sensitive, so a line naming a branch in lower case, or
      // in the ALL-CAPS build-comment header style this repo's own generators
      // write ("CHERRY LANE PHARMACY -- Weight Loss Clinic..."), matches
      // neither branchName nor aliasOf(b), named.length comes out 0, and the
      // line is skipped before extract() is even called - not reported
      // UNOWNED, not reported ambiguous, simply never looked at. Proved on a
      // scratch copy outside the tracked tree: a line reading "riddings
      // timperley's registered address postcode is l20 5dw, not this
      // branch's own wa15 6bp" (Riddings Pharmacy Timperley's real postcode is
      // WA15 6BP; L20 5DW is SK Chemists Bootle's real postcode) appended to
      // compliance/WEIGHT_LOSS_LIVE_PAGE_ASSESSMENT.md - the same real,
      // tracked, non-narrative, non-declaring file the twelfth pass proved the
      // alias fix on - passed all 36 checkers in total silence, because
      // neither "Riddings Pharmacy" nor "Riddings Timperley" appears in the
      // line under a case-sensitive match. Fix: compare the line and every
      // candidate name in lower case for MATCHING purposes only; the message
      // still names the branch via its real-cased b.branchName, unchanged.
      // Verified repo-wide before applying: comparing old (case-sensitive) to
      // new (case-insensitive) matching on every line of every in-scope file
      // found 74 lines moving from zero matches to exactly one, all of them
      // the ALL-CAPS build-comment header this repo's own six generators
      // write at the top of every generated page and paste-pack file (e.g.
      // "FISHLOCKS CHEMIST AINSDALE - branch landing page") - genuine single-
      // branch lines the old case-sensitive match had been skipping entirely,
      // none carrying a postcode today, so tightening this is a correctness
      // improvement and not a coverage loss, the same shape of confirmation
      // the twelfth pass ran for the alias widening. Restored by byte copy
      // from the pre-injection backup and sha256-reconfirmed identical; the
      // injection now fails as MISATTRIB after the fix. Full 36-checker suite
      // and all six generators re-run clean afterwards.
      var lineLower = line.toLowerCase();
      var namedIds = {};
      var named = [];
      branches.forEach(function (b) {
        var alias = aliasOf(b);
        var hit = (b.branchName && lineLower.indexOf(b.branchName.toLowerCase()) !== -1) ||
                  (alias && lineLower.indexOf(alias.toLowerCase()) !== -1) ||
                  bareStemHit(lineLower, bareStemOf(b));
        if (hit && !namedIds[b.id]) { namedIds[b.id] = 1; named.push(b); }
      });
      if (named.length === 0) return;
      if (named.length === 1) {
        var b = named[0];
        var want = norm(b.postalCode);
        if (!want) return;
        extract(line).forEach(function (pc) {
          if (pc !== want && byPostcode[pc]) {
            var knownKey = r + "::" + b.id + "::" + pc;
            if (MISATTRIB_KNOWN[knownKey]) { misattribKnownUsed[knownKey] = true; return; }
            fail("MISATTRIB " + r + ":" + (idx + 1) + ": line names " + b.branchName +
                 " (" + want + ") but carries " + pc + " (" + byPostcode[pc].id + ")");
          }
        });
        return;
      }
      // Rule 6, multi-branch case (MISATTRIB). Found on the item 1.3 quality
      // pass (twenty-first), 2026-09-17. Every prior pass on rule 6 only ever
      // widened or re-proved the named.length === 1 branch above; the
      // `if (named.length !== 1) return;` guard silently gave up the moment a
      // line named TWO OR MORE branches, on the reasonable-looking grounds
      // that a multi-branch line is ambiguous about which one a postcode
      // belongs to. That reasoning holds only when the line's postcode
      // legitimately belongs to ONE of the named branches; it does not cover
      // a line naming two branches while carrying a THIRD, real branch's
      // postcode, which belongs to neither named branch and only feels
      // ambiguous - byPostcode[] resolves it exactly. Proved on a scratch
      // copy outside the tracked tree: "Smartts Chemist and Riddings Pharmacy
      // both confirmed their registered pharmacy postcode as L23 3AT during
      // the site visit" (Gordon Short Chemist Crosby's real postcode, correct
      // for neither Smartts Bootle's L20 9HH nor Riddings Timperley's own
      // WA15 6BP) appended to compliance/WEIGHT_LOSS_LIVE_PAGE_ASSESSMENT.md -
      // the same real, tracked, non-narrative, non-declaring file every
      // earlier rule-6 proof on this item has used - passed all 36 checkers
      // in total silence: rule 1 (UNKNOWN) does not fire because L23 3AT is a
      // real branches.json postcode, and rule 6 as written never even looked,
      // because named.length was 2. Fix: for a multi-branch line, any
      // postcode on it that belongs to a real, live branch NOT among the
      // named branches is a misattribution against all of them, checked
      // against the same namedIds set already built above (not recomputed).
      // A postcode that correctly belongs to one of the named branches keeps
      // passing, so "Smartts Chemist (L20 9HH) and Riddings Pharmacy
      // (WA15 6BP)" is unaffected. MISATTRIB_KNOWN is honoured on a key built
      // from the sorted named-id set, the same exemption convention as the
      // single-branch case, in case a genuine multi-branch comparison needs
      // excusing later.
      extract(line).forEach(function (pc) {
        var owner = byPostcode[pc];
        if (owner && !namedIds[owner.id]) {
          var label = named.map(function (nb) { return nb.branchName; }).join(" and ");
          var knownKey = r + "::[" + Object.keys(namedIds).sort().join(",") + "]::" + pc;
          if (MISATTRIB_KNOWN[knownKey]) { misattribKnownUsed[knownKey] = true; return; }
          fail("MISATTRIB " + r + ":" + (idx + 1) + ": line names " + label +
               " but also carries " + pc + " (" + owner.id + "), which is named on this line by neither branch");
        }
      });
    });
  }
}

// Rule 0. MALFORMED. Runs before the scan so it is reported first, ahead of
// any cascade it would otherwise cause. See the header comment for the full
// rationale and the item 1.3 (thirteenth pass) proof: a postalCode value that
// does not match a full UK postcode shape (outward plus inward) can never be
// re-extracted from branches.json's own text by PC_RE or PC_RE_LOOSE, so
// every other rule below disagrees with every real page, pack and paste
// block that still (correctly) carries the branch's real address, and rule
// 2's own MISSING message ends up reading backwards. Proved by injection on a
// scratch copy: gordonshorts_crosby's real "L23 3AT" truncated to "L23"
// produced 47 UNKNOWN failures (one per file still correctly reading
// "L23 3AT") plus a MISSING message reading "appears nowhere in the repo"
// even though the postcode appeared in all 47 - restored, not applied to the
// tracked repo, no live branch is malformed today.
branches.forEach(function (b) {
  if (b.disposed) return;
  var raw = b.postalCode;
  if (!raw) return; // the "NO POSTCODE" warning below already covers an empty field
  var pc = norm(raw);
  if (!/^[A-Z]{1,2}[0-9][A-Z0-9]?\s[0-9][A-Z]{2}$/.test(pc)) {
    fail("MALFORMED branches.json: " + b.id + "'s postalCode \"" + raw +
      "\" is not shaped like a UK postcode, so no rule below can match it against " +
      "any page, pack or paste block. Correct the value at source.");
  }
});

scan(ROOT);

// Rule 2: every live branch postcode must be USED somewhere - on a page, in a
// pack, in a paste block. Declaring it in branches.json and narrating it in
// AGENT_LOG.md is not an address anybody can be sent to.
branches.forEach(function (b) {
  if (b.disposed) return;
  var pc = norm(b.postalCode);
  if (!pc) { warn("NO POSTCODE in branches.json for " + b.id); return; }
  if (!seenPostcodes[pc]) {
    fail("MISSING  postcode " + pc + " (" + b.id + ") appears nowhere in the repo");
    return;
  }
  if (!seenAsUse[pc]) {
    fail("MISSING  postcode " + pc + " (" + b.id + ") is only declared or narrated (" +
      seenPostcodes[pc].join(", ") + "): no page, pack or paste block carries this branch's address");
  }
});

// Rule 7. DUPLICATE. Two different live trading branches must not share a
// postalCode in branches.json itself. Found on the item 1.3 quality pass
// (eleventh), 2026-09-03. Every rule above this one checks whether a PAGE
// agrees with branches.json; none checks whether branches.json agrees with
// itself. rank() (above) already anticipates two entries sharing a postcode,
// but only to pick which one a message should name - it does not care whether
// the sharing is the one deliberate case (Clear Chemist Aintree and head
// office, same building, DELIBERATE_SHARED_POSTCODES) or a data-entry
// accident. Proved by injection on a scratch copy, not the tracked repo:
// McCanns Sandringham's own postalCode set to McCanns Aigburth's real
// L17 7BP, all six generators re-run so all 15 of Sandringham's own pages,
// its JSON-LD and its map queries consistently carried the wrong postcode -
// the unmodified checker (rules 1-6) reported zero failures and zero
// warnings, because every regenerated file matched the wrong data it was
// built from and no rule ever looks at branches.json's own postalCode column
// for internal agreement. This is the same failure shape item 1.3 exists to
// stop - a real postcode on the wrong branch - just one layer further back,
// at the source the other six rules all trust rather than on a page that
// might disagree with it.
var livePostcodeGroups = {};
branches.forEach(function (b) {
  if (b.disposed) return;
  var pc = norm(b.postalCode);
  if (!pc) return;
  (livePostcodeGroups[pc] = livePostcodeGroups[pc] || []).push(b.id);
});
Object.keys(livePostcodeGroups).forEach(function (pc) {
  var ids = livePostcodeGroups[pc].slice().sort();
  if (ids.length < 2) return;
  var allowed = DELIBERATE_SHARED_POSTCODES[pc];
  var excused = allowed && allowed.ids.length === ids.length &&
    allowed.ids.slice().sort().every(function (id, i) { return id === ids[i]; });
  if (excused) return;
  fail("DUPLICATE branches.json: postcode " + pc + " is shared by live branches " + ids.join(", ") +
    ", with no DELIBERATE_SHARED_POSTCODES entry excusing it. If the branches genuinely occupy the " +
    "same building, add an entry naming both ids and why; otherwise correct the wrong branch's postalCode.");
});
// Staleness half, same convention as NARRATIVE_POSTCODES below: an entry that
// no longer matches branches.json - because a branch was renamed, disposed,
// or the address changed - must not keep excusing whatever branches.json now
// says, or the excuse silently widens to cover a future accident it was never
// written to permit.
Object.keys(DELIBERATE_SHARED_POSTCODES).forEach(function (pc) {
  var allowed = DELIBERATE_SHARED_POSTCODES[pc];
  var actual = (livePostcodeGroups[pc] || []).slice().sort();
  var wanted = allowed.ids.slice().sort();
  var matches = actual.length === wanted.length && wanted.every(function (id, i) { return id === actual[i]; });
  if (!matches) {
    fail("STALE    DELIBERATE_SHARED_POSTCODES names " + pc + " as shared by " + wanted.join(", ") +
      ", but branches.json's live branches at that postcode are now [" + actual.join(", ") +
      "]. Update or remove the entry.");
  }
});

// Rule 1, second half: the exemption list cannot rot. A named historical value
// that has left the repo has done its job and the entry must go, and a
// narrative file that has been deleted or renamed must not sit here unnoticed.
// Measured against the narrative files ONLY, and never against this file, or
// the entry would keep itself alive just by being written down here.
Object.keys(NARRATIVE_POSTCODES).forEach(function (rawPc) {
  var pc = norm(rawPc);
  if (!narrativeQuotes[pc]) {
    fail("STALE    NARRATIVE_POSTCODES names " + rawPc + " but no narrative file quotes it. Remove the entry.");
    return;
  }
  if (byPostcode[pc]) {
    fail("STALE    NARRATIVE_POSTCODES names " + rawPc + ", which is now a real branches.json postcode (" +
      byPostcode[pc].id + "). Remove the entry: it is excusing a value that no longer needs excusing.");
  }
});

NARRATIVE_FILES.forEach(function (f) {
  if (!fs.existsSync(path.join(ROOT, f))) {
    fail("STALE    NARRATIVE_FILES names " + f + ", which is not in the repo. Remove the entry or restore the file.");
  }
});

// BARE_STEM_EXCLUDE staleness, same convention as the two checks above: an
// excluded key that no longer matches any live branch's bare stem is
// excusing nothing and must not sit here unnoticed, in case a future rename
// lets it silently start excusing a different branch's word by coincidence.
Object.keys(BARE_STEM_EXCLUDE).forEach(function (key) {
  var stillMatches = branches.some(function (b) {
    if (b.disposed) return false;
    return (b.brandLabel || "").replace(GENERIC_SUFFIX, "").trim().toLowerCase() === key;
  });
  if (!stillMatches) {
    fail("STALE    BARE_STEM_EXCLUDE names \"" + key + "\", which is no live branch's bare stem any more. Remove the entry.");
  }
});

// MISATTRIB_KNOWN staleness, same convention: an entry that never fired this
// run is excusing nothing and must not sit here unnoticed.
Object.keys(MISATTRIB_KNOWN).forEach(function (key) {
  if (!misattribKnownUsed[key]) {
    fail("STALE    MISATTRIB_KNOWN names \"" + key + "\", which did not fire this run. Remove the entry.");
  }
});

// UNKNOWN_KNOWN staleness, same convention: an entry that never fired this
// run is excusing nothing and must not sit here unnoticed.
Object.keys(UNKNOWN_KNOWN).forEach(function (key) {
  if (!unknownKnownUsed[key]) {
    fail("STALE    UNKNOWN_KNOWN names \"" + key + "\", which did not fire this run. Remove the entry.");
  }
});

if (VERBOSE) {
  console.log("Postcodes found:");
  Object.keys(seenPostcodes).sort().forEach(function (pc) {
    var b = byPostcode[pc];
    console.log("  " + pc + "  " + (b ? b.id : "(not in branches.json)") + "  " + seenPostcodes[pc].length + " file(s)");
  });
  console.log("");
}

warnings.forEach(function (w) { console.log("WARN  " + w); });
failures.forEach(function (f) { console.log(f); });

console.log("\n" + filesScanned + " text files scanned, " +
  Object.keys(seenPostcodes).length + " distinct postcode(s), " +
  branches.filter(function (b) { return !b.disposed; }).length + " live branches: " +
  failures.length + " failure(s), " + warnings.length + " warning(s).");
process.exit(failures.length ? 1 : 0);
