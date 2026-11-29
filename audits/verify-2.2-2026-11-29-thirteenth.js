/*
  Item 2.2, thirteenth quality pass, 2026-11-29.

  FRESH ANGLE: twelve prior passes proved NAP, the SISTERLINK/OUTBOUND link
  targets, the SISTERLABEL text, the Pharmacy First cost claim, the
  WhatsApp-by-design absence, hasApp gating, check-jsonld's fields and
  opening hours against these two branch landing pages by direct injection,
  but tools/check-brand-spelling.js had never been proven against them
  specifically, despite its own SCAN_DIRS and SHORT_SCAN_DIRS both naming
  modules/branch/pages. CLAUDE.md's "Which pharmacy does a page say it is"
  section names Fishlocks Ainsdale/Eccleston as one of exactly three
  shared-brand, shared-domain pairs where brandLabel and branchName diverge -
  precisely the copy-paste-risk field that section warns about - so this is
  a real gap in coverage, not a hypothetical one.

  Two things proved, against an ISOLATED SCRATCH COPY built with
  `git archive HEAD | tar -x`, never against the tracked working tree:

    1. RULE 2 (near-miss variant): "Fishlocks Chemist" -> "Fishlock Chemist"
       (missing final s) in the hero-help-row line of the Ainsdale page.
    2. RULE 6 (Q14 shortened-brand leak outside the SEO title): "Fishlocks
       Chemist" -> "Fishlocks" (shop-type word dropped) in the same line,
       on both the Ainsdale and the Eccleston page.

  Plus one negative control (a benign reword of unrelated prose on the
  Ainsdale page, touching no brand token) confirming rule 2/6 do not
  overreach.

  Run:  node audits/verify-2.2-2026-11-29-thirteenth.js
  Exits 1 if any expectation is not met.
*/
"use strict";

var fs = require("fs");
var path = require("path");
var os = require("os");
var cp = require("child_process");

var ROOT = path.join(__dirname, "..");
var failures = [];

function sh(cmd, opts) {
  return cp.execSync(cmd, Object.assign({ cwd: ROOT, encoding: "utf8" }, opts || {}));
}

var scratch = fs.mkdtempSync(path.join(os.tmpdir(), "rbh-scratch-2.2-"));
var tarPath = path.join(scratch, "repo.tar");
sh('git archive HEAD -o "' + tarPath + '"');
cp.execSync('tar -xf "' + tarPath + '"', { cwd: scratch });

function runChecker() {
  try {
    var out = cp.execSync("node tools\\check-brand-spelling.js", { cwd: scratch, encoding: "utf8" });
    return { code: 0, out: out };
  } catch (e) {
    return { code: e.status, out: (e.stdout || "") + (e.stderr || "") };
  }
}

function sha256(p) {
  return require("crypto").createHash("sha256").update(fs.readFileSync(p)).digest("hex");
}

function tryCase(label, file, mutator, expectFail, expectSubstring) {
  var full = path.join(scratch, file);
  var orig = fs.readFileSync(full, "utf8");
  var origHash = sha256(full);
  var mutated = mutator(orig);
  if (mutated === orig) {
    failures.push(label + ": mutation did not apply, pattern not found in source");
    return;
  }
  fs.writeFileSync(full, mutated);
  var result = runChecker();
  fs.writeFileSync(full, orig);
  var restoredHash = sha256(full);
  var restoredOk = restoredHash === origHash;
  if (!restoredOk) failures.push(label + ": file did NOT restore byte-identical");

  var caught = result.code !== 0 && result.out.indexOf(expectSubstring) !== -1;
  console.log("--- " + label + " ---");
  console.log("expectFail=" + expectFail + " actualExitCode=" + result.code +
    " caughtExpectedMessage=" + caught + " restoredByteIdentical=" + restoredOk);
  if (expectFail && !caught) {
    failures.push(label + ": expected FAIL with '" + expectSubstring + "' but checker did not catch it (exit " + result.code + ")");
  }
  if (!expectFail && result.code !== 0) {
    failures.push(label + ": expected clean pass but checker failed: " + result.out);
  }
}

tryCase(
  "Ainsdale RULE 2 near-miss variant (Fishlocks -> Fishlock)",
  path.join("modules", "branch", "pages", "pharmacy-fishlocks-ainsdale.html"),
  function (s) { return s.replace(/(<div class="hero-help-row">)Fishlocks(\s+Chemist<\/div>)/, "$1Fishlock$2"); },
  true,
  'reads "Fishlock Chemist"'
);

tryCase(
  "Ainsdale RULE 6 shortened-brand leak (Fishlocks Chemist -> Fishlocks)",
  path.join("modules", "branch", "pages", "pharmacy-fishlocks-ainsdale.html"),
  function (s) { return s.replace(/(<div class="hero-help-row">)Fishlocks Chemist(<\/div>)/, "$1Fishlocks$2"); },
  true,
  'without its shop-type word'
);

tryCase(
  "Eccleston RULE 6 shortened-brand leak (Fishlocks Chemist -> Fishlocks)",
  path.join("modules", "branch", "pages", "pharmacy-fishlocks-eccleston.html"),
  function (s) { return s.replace(/(<div class="hero-help-row">)Fishlocks Chemist(<\/div>)/, "$1Fishlocks$2"); },
  true,
  'without its shop-type word'
);

tryCase(
  "Ainsdale CONTROL benign reword (no brand token touched)",
  path.join("modules", "branch", "pages", "pharmacy-fishlocks-ainsdale.html"),
  function (s) { return s.replace("has more than one branch.", "operates more than one branch."); },
  false,
  ""
);

var finalScratch = runChecker();
console.log("--- final scratch re-run after all restores ---");
console.log("exitCode=" + finalScratch.code);
if (finalScratch.code !== 0) failures.push("scratch copy not clean after final restore: " + finalScratch.out);

console.log("");
if (failures.length) {
  failures.forEach(function (f) { console.log("FAIL: " + f); });
  console.log("\nverify-2.2-2026-11-29-thirteenth: " + failures.length + " problem(s).");
  process.exit(1);
}
console.log("verify-2.2-2026-11-29-thirteenth: all expectations met, tracked repo never written to.");
process.exit(0);
