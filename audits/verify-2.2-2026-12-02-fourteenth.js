/*
verify-2.2-2026-12-02-fourteenth.js

Item 2.2 (Fishlocks shared-domain split), fourteenth quality pass.

Fresh angle: tools/check-page-coverage.js's branch-landing rule (LANDING_DIR =
"modules/branch/pages") had never been proven by injection specifically
against this item's two pages, although it is the one checker that would
catch the branch-landing equivalent of the NOT_BUILT/ORPHAN_PAGE faults this
item's own history has found in other checkers' territory before (NAP,
sister-link targets, cost claim, brand spelling, and so on).

Self-contained: builds its own scratch mirror via `git archive HEAD`, never
touches the tracked working tree, restores each mutation before the next and
verifies byte-identity after every restore. Re-runnable standalone from the
repo root: node audits/verify-2.2-2026-12-02-fourteenth.js
*/

"use strict";

const { execSync, execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");

const REPO = path.resolve(__dirname, "..");

function sha256(p) {
  return crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
}

function run(cmd, cwd) {
  try {
    const out = execSync(cmd, { cwd: cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    return { code: 0, out: out };
  } catch (e) {
    return { code: e.status === null ? 1 : e.status, out: (e.stdout || "") + (e.stderr || "") };
  }
}

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "rbh-scratch-2.2-"));
console.log("Scratch dir: " + scratch);

execFileSync("sh", ["-c", "git archive HEAD | tar -x -C " + JSON.stringify(scratch)], { cwd: REPO });

const trackedSha = sha256(path.join(REPO, "branches.json"));
const scratchSha = sha256(path.join(scratch, "branches.json"));
console.log("Tracked branches.json sha256: " + trackedSha);
console.log("Scratch branches.json sha256: " + scratchSha);
console.log("Match: " + (trackedSha === scratchSha));
console.log("");

function checkerRun() {
  return run("node tools/check-page-coverage.js", scratch);
}

console.log("=== BASELINE (scratch, unmutated) ===");
let r = checkerRun();
console.log("exit=" + r.code);
console.log(r.out.trim());
console.log("");

const ainsdalePage = path.join(scratch, "modules/branch/pages/pharmacy-fishlocks-ainsdale.html");
const genFile = path.join(scratch, "tools/build-branch-landing-pages.js");
const genOriginal = fs.readFileSync(genFile);

let results = [];

// --- Case 1: PAGE_MISSING ---------------------------------------------------
console.log("=== CASE 1: delete pharmacy-fishlocks-ainsdale.html (expect PAGE_MISSING) ===");
const ainsdaleOriginal = fs.readFileSync(ainsdalePage);
fs.unlinkSync(ainsdalePage);
r = checkerRun();
console.log("exit=" + r.code);
console.log(r.out.trim());
const case1Caught = r.code === 1 && /PAGE_MISSING.*pharmacy-fishlocks-ainsdale\.html/.test(r.out);
console.log("CAUGHT: " + case1Caught);
fs.writeFileSync(ainsdalePage, ainsdaleOriginal);
console.log("Restored, byte-identical: " + (sha256(ainsdalePage) === crypto.createHash("sha256").update(ainsdaleOriginal).digest("hex")));
console.log("");
results.push(["Case 1 PAGE_MISSING", case1Caught]);

// --- Case 2: ORPHAN_PAGE + LANDING_NOT_BUILT --------------------------------
console.log("=== CASE 2: remove fishlocks_eccleston from BUILD list, leave page on disk (expect ORPHAN_PAGE + LANDING_NOT_BUILT) ===");
const genText = genOriginal.toString("utf8");
const mutated2 = genText.replace('  "fishlocks_eccleston",\n', "");
if (mutated2 === genText) throw new Error("Case 2 mutation did not apply - string not found");
fs.writeFileSync(genFile, mutated2);
r = checkerRun();
console.log("exit=" + r.code);
console.log(r.out.trim());
const case2Caught = r.code === 1 &&
  /ORPHAN_PAGE.*pharmacy-fishlocks-eccleston\.html/.test(r.out) &&
  /LANDING_NOT_BUILT: fishlocks_eccleston/.test(r.out);
console.log("CAUGHT: " + case2Caught);
fs.writeFileSync(genFile, genOriginal);
console.log("Restored, byte-identical: " + (sha256(genFile) === crypto.createHash("sha256").update(genOriginal).digest("hex")));
console.log("");
results.push(["Case 2 ORPHAN_PAGE+LANDING_NOT_BUILT", case2Caught]);

// --- Case 3: control, reorder BUILD list only -------------------------------
console.log("=== CASE 3 (control): reorder BUILD list, no membership change (expect clean) ===");
const mutated3 = genText.replace(
  '  "fishlocks_ainsdale",\n  "fishlocks_eccleston",\n',
  '  "fishlocks_eccleston",\n  "fishlocks_ainsdale",\n'
);
if (mutated3 === genText) throw new Error("Case 3 mutation did not apply - string not found");
fs.writeFileSync(genFile, mutated3);
r = checkerRun();
console.log("exit=" + r.code);
console.log(r.out.trim());
const case3Clean = r.code === 0;
console.log("STAYED CLEAN (correct - order is not a fact the checker cares about): " + case3Clean);
fs.writeFileSync(genFile, genOriginal);
console.log("Restored, byte-identical: " + (sha256(genFile) === crypto.createHash("sha256").update(genOriginal).digest("hex")));
console.log("");
results.push(["Case 3 control (reorder, stays clean)", case3Clean]);

console.log("=== FINAL scratch re-run (expect clean, same as baseline) ===");
r = checkerRun();
console.log("exit=" + r.code);
console.log(r.out.trim());
console.log("");

console.log("=== Tracked repo check (must be untouched throughout) ===");
const trackedShaAfter = sha256(path.join(REPO, "branches.json"));
console.log("Tracked branches.json sha256 unchanged: " + (trackedShaAfter === trackedSha));
const gitStatus = run("git status --porcelain modules core branches.json tools gbp-packs compliance", REPO);
console.log("git status --porcelain (expect only pre-existing untracked debris, if anything):");
console.log(gitStatus.out.trim() || "(empty)");

fs.rmSync(scratch, { recursive: true, force: true });
console.log("");
console.log("Scratch dir removed.");

console.log("");
console.log("=== SUMMARY ===");
let allPass = true;
results.forEach(function (row) {
  console.log("  " + (row[1] ? "PASS" : "FAIL") + "  " + row[0]);
  if (!row[1]) allPass = false;
});
console.log("");
console.log(allPass ? "All three cases behaved as expected." : "AT LEAST ONE CASE DID NOT BEHAVE AS EXPECTED.");
process.exit(allPass ? 0 : 1);
