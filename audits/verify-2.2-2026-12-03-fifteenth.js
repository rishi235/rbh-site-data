/*
  verify-2.2-2026-12-03-fifteenth.js

  Item 2.2 (Fishlocks shared-domain split), fifteenth quality pass,
  Cowork scheduled run (audit-backlog-worker), 2026-12-03.

  Fresh angle: thirteen prior passes proved NAP, SISTERLINK/OUTBOUND link
  targets, SISTERLABEL text, the Pharmacy First cost claim, WhatsApp-by-design
  absence, hasApp gating, check-jsonld's five fields, opening hours,
  check-pharmacy-first-eligibility's age cohort and check-brand-spelling.js
  against these two pages by direct injection. The fourteenth pass closed
  check-page-coverage.js's branch-landing rule. Nothing had injection-tested
  check-map-embeds.js (added 2026-08-11) against these two pages specifically,
  although CLAUDE.md's "The map at the bottom of every page, and the button
  that drives to it" section names the six branch landing pages as the only
  ones carrying a "Get directions" button, and this item owns two of the six.

  Self-contained: builds its own scratch mirror via `git archive HEAD`, never
  touches the tracked working tree. Re-runnable standalone from the repo root:
    node /path/to/this/file.js
*/
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const REPO = process.cwd();
const SCRATCH = "/tmp/scratch-2.2-fifteenth";

function sha256(p) {
  return crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
}

function log(msg) {
  console.log(msg);
}

// --- build isolated scratch copy ---
execSync(`rm -rf ${SCRATCH} && mkdir -p ${SCRATCH}`);
execSync(`git archive HEAD | tar -x -C ${SCRATCH}`, { cwd: REPO });

const AINS = path.join(SCRATCH, "modules/branch/pages/pharmacy-fishlocks-ainsdale.html");
const ECC = path.join(SCRATCH, "modules/branch/pages/pharmacy-fishlocks-eccleston.html");
const ainsOrig = fs.readFileSync(AINS, "utf8");
const eccOrig = fs.readFileSync(ECC, "utf8");
const ainsOrigSha = sha256(AINS);
const eccOrigSha = sha256(ECC);

log(`Scratch built. Ainsdale sha256=${ainsOrigSha}`);
log(`Scratch built. Eccleston sha256=${eccOrigSha}`);

function runChecker() {
  try {
    const out = execSync(`node ${path.join(SCRATCH, "tools/check-map-embeds.js")}`, { encoding: "utf8" });
    return { code: 0, out };
  } catch (e) {
    return { code: e.status, out: (e.stdout || "") + (e.stderr || "") };
  }
}

function restore() {
  fs.writeFileSync(AINS, ainsOrig);
  fs.writeFileSync(ECC, eccOrig);
}

const results = [];

// TEST A: RULE 6 - Ainsdale directions destination swapped to Eccleston's address
fs.writeFileSync(
  AINS,
  ainsOrig.replace(
    "destination=17%20Station%20Road%2C%20Ainsdale%2C%20PR8%203HN",
    "destination=Unit%203%20The%20Carrington%20Centre%2C%20New%20Mill%20Street%2C%20Eccleston%2C%20PR7%205SZ"
  )
);
let r = runChecker();
results.push({ test: "A: directions swapped to sister branch (Ainsdale)", caught: r.code !== 0, out: r.out });
restore();

// TEST B: RULE 3/4/6 - Ainsdale map iframe query swapped to an unrelated address
fs.writeFileSync(
  AINS,
  ainsOrig.replace(
    'src="https://www.google.com/maps?q=17%20Station%20Road%2C%20Ainsdale%2C%20PR8%203HN&output=embed"',
    'src="https://www.google.com/maps?q=159%20College%20Road%2C%20Liverpool%2C%20L23%203AT&output=embed"'
  )
);
r = runChecker();
results.push({ test: "B: map iframe query swapped (Ainsdale)", caught: r.code !== 0, out: r.out });
restore();

// TEST C: CONTROL - unrelated hero bullet text edit, no address/map/directions touched
fs.writeFileSync(
  AINS,
  ainsOrig.replace("Local Ainsdale team who know their patients", "Friendly Ainsdale team who know their patients")
);
r = runChecker();
results.push({ test: "C: CONTROL unrelated copy edit (Ainsdale)", caught: r.code !== 0, out: r.out });
restore();

// TEST D: RULE 6 repeated on the Eccleston sister page
fs.writeFileSync(
  ECC,
  eccOrig.replace(
    "destination=Unit%203%20The%20Carrington%20Centre%2C%20New%20Mill%20Street%2C%20Eccleston%2C%20PR7%205SZ",
    "destination=17%20Station%20Road%2C%20Ainsdale%2C%20PR8%203HN"
  )
);
r = runChecker();
results.push({ test: "D: directions swapped to sister branch (Eccleston)", caught: r.code !== 0, out: r.out });
restore();

// final sha256 confirmation both files back to original
const ainsFinalSha = sha256(AINS);
const eccFinalSha = sha256(ECC);

log("\n=== RESULTS ===");
for (const res of results) {
  log(`${res.test}: ${res.caught ? "CAUGHT" : "MISSED"}`);
}
log(`\nAinsdale restored sha256 match: ${ainsFinalSha === ainsOrigSha}`);
log(`Eccleston restored sha256 match: ${eccFinalSha === eccOrigSha}`);

// final clean re-run on scratch
const finalRun = runChecker();
log(`\nFinal clean re-run on scratch exit code: ${finalRun.code}`);
log(finalRun.out);

const allCaught = results.filter((r) => r.test.startsWith("C:")).every((r) => !r.caught) &&
  results.filter((r) => !r.test.startsWith("C:")).every((r) => r.caught);
const shasOk = ainsFinalSha === ainsOrigSha && eccFinalSha === eccOrigSha;
log(`\nOVERALL: ${allCaught && shasOk && finalRun.code === 0 ? "PASS" : "FAIL"}`);
