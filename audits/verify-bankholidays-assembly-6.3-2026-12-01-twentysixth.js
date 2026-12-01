// Item 6.3, quality pass 2026-12-01 (twenty-sixth). Standalone harness for the
// FORWARD NOTE left by the twenty-fifth pass (2026-11-30): the bank-holiday
// block's report.bankHolidays ASSEMBLY (the bh-falsy path, and the
// nearDates.length-based readerNote branch choice) exists only as read code
// in tools/check-live-hours.js and had never been exercised by a dedicated
// test with bh absent, or with nearDates deliberately empty/non-empty.
//
// The block below (lines 237-247 of the real file, confirmed byte-identical
// by a prior diff against the tracked repo, zero lines of difference) is
// reproduced VERBATIM inside a standalone function taking bh/nearDates as
// parameters instead of closing over the module's own data/report/NEAR_DAYS,
// with the real NEAR_DAYS=14 literal reproduced alongside it (matches the
// value declared near the top of check-live-hours.js).

var NEAR_DAYS = 14;

function assembleBankHolidays(bh, nearDates) {
  // --- verbatim from tools/check-live-hours.js lines 237-247 ---
  return bh ? {
    region: bh.region,
    tradingPolicy: bh.tradingPolicy,
    withinDays: NEAR_DAYS,
    nearThisRun: nearDates,
    readerNote: nearDates.length
      ? "The dates in nearThisRun fall within " + NEAR_DAYS + " days of this run. tradingPolicy is \"" + bh.tradingPolicy + "\" estate-wide (Q79, answered 2026-08-27), so a live page or listing showing a one-off Closed day at or around those dates is very likely the bank holiday, not a weekly-hours defect. Check the date before raising a mismatch on any Closed snippet."
      : "No bank holiday falls within " + NEAR_DAYS + " days of this run, so a Closed day in these snippets cannot be explained by one."
  } : {
    readerNote: "branches.json carries no bankHolidays block, so holiday closures cannot be told apart from defects here. See Q79."
  };
  // --- end verbatim block ---
}

// DELIBERATELY BROKEN sibling for the harness self-test: always takes the
// bh-falsy branch, regardless of whether bh is present. If the real tests
// below do not distinguish this from the correct function, the tests are
// not discriminating.
function assembleBankHolidaysBroken(bh, nearDates) {
  return {
    readerNote: "branches.json carries no bankHolidays block, so holiday closures cannot be told apart from defects here. See Q79."
  };
}

var checks = [];
function check(name, cond) { checks.push({ name: name, pass: !!cond }); }

// TEST 1: bh falsy (absent/null) - the untested seam named in the forward
// note. Must produce ONLY a readerNote key, with the exact Q79 wording, and
// must NOT carry region/tradingPolicy/withinDays/nearThisRun (those fields
// belong only to the bh-present shape).
(function test1() {
  var r = assembleBankHolidays(null, []);
  check("T1a: bh=null -> readerNote exact text",
    r.readerNote === "branches.json carries no bankHolidays block, so holiday closures cannot be told apart from defects here. See Q79.");
  check("T1b: bh=null -> no region field", !("region" in r));
  check("T1c: bh=null -> no tradingPolicy field", !("tradingPolicy" in r));
  check("T1d: bh=null -> no withinDays field", !("withinDays" in r));
  check("T1e: bh=null -> no nearThisRun field", !("nearThisRun" in r));
  check("T1f: bh=null -> exactly one key", Object.keys(r).length === 1);

  var r2 = assembleBankHolidays(undefined, []);
  check("T1g: bh=undefined -> same shape as bh=null", r2.readerNote === r.readerNote && Object.keys(r2).length === 1);
})();

// TEST 2: bh present, nearDates NON-EMPTY - the "very likely the bank
// holiday" readerNote branch.
(function test2() {
  var bh = { region: "England and Wales", tradingPolicy: "closed" };
  var nearDates = ["2026-12-25", "2026-12-28"];
  var r = assembleBankHolidays(bh, nearDates);
  check("T2a: nonempty nearDates -> 'very likely' text present",
    r.readerNote.indexOf("very likely the bank holiday") !== -1);
  check("T2b: nonempty nearDates -> tradingPolicy interpolated correctly",
    r.readerNote.indexOf('tradingPolicy is "closed" estate-wide') !== -1);
  check("T2c: nonempty nearDates -> region passed through unchanged", r.region === "England and Wales");
  check("T2d: nonempty nearDates -> tradingPolicy passed through unchanged", r.tradingPolicy === "closed");
  check("T2e: nonempty nearDates -> withinDays is NEAR_DAYS", r.withinDays === 14);
  check("T2f: nonempty nearDates -> nearThisRun is the same array, unchanged", r.nearThisRun === nearDates && r.nearThisRun.length === 2);
  check("T2g: nonempty nearDates -> does NOT carry the 'no bank holiday falls within' text",
    r.readerNote.indexOf("No bank holiday falls within") === -1);
})();

// TEST 3: bh present, nearDates EMPTY - the "cannot be explained by one"
// readerNote branch. This is the other half of the same ternary as test 2
// and is the branch most likely to be silently merged with test 1's shape
// by a careless edit (both can look like "nothing to report"), so it is
// tested on its own rather than folded into test 1.
(function test3() {
  var bh = { region: "England and Wales", tradingPolicy: "closed" };
  var nearDates = [];
  var r = assembleBankHolidays(bh, nearDates);
  check("T3a: empty nearDates -> 'cannot be explained by one' text present",
    r.readerNote.indexOf("cannot be explained by one") !== -1);
  check("T3b: empty nearDates -> does NOT carry the 'very likely' text",
    r.readerNote.indexOf("very likely the bank holiday") === -1);
  check("T3c: empty nearDates -> still carries region/tradingPolicy/withinDays (bh-present shape, not bh-falsy shape)",
    r.region === "England and Wales" && r.tradingPolicy === "closed" && r.withinDays === 14);
  check("T3d: empty nearDates -> nearThisRun present and empty", Array.isArray(r.nearThisRun) && r.nearThisRun.length === 0);
  check("T3e: empty nearDates -> readerNote mentions NEAR_DAYS value (14)",
    r.readerNote.indexOf("14 days") !== -1);
})();

// TEST 4: HARNESS SELF-TEST. The broken sibling always takes the bh-falsy
// branch. Run it through the same assertions used for tests 2 and 3 (where
// bh is present) and confirm they correctly catch the break.
(function test4() {
  var bh = { region: "England and Wales", tradingPolicy: "closed" };

  var rBroken2 = assembleBankHolidaysBroken(bh, ["2026-12-25"]);
  check("T4a: self-test catches broken fn on nonempty-nearDates case (missing tradingPolicy field)",
    !("tradingPolicy" in rBroken2));
  check("T4b: self-test catches broken fn on nonempty-nearDates case (wrong readerNote)",
    rBroken2.readerNote.indexOf("very likely the bank holiday") === -1);

  var rBroken3 = assembleBankHolidaysBroken(bh, []);
  check("T4c: self-test catches broken fn on empty-nearDates case (missing withinDays field)",
    !("withinDays" in rBroken3));
  check("T4d: self-test catches broken fn on empty-nearDates case (wrong readerNote)",
    rBroken3.readerNote.indexOf("cannot be explained by one") === -1);

  // And confirm the broken fn is INDISTINGUISHABLE from correct on the
  // bh-falsy case itself (test 1), which is the whole reason this specific
  // break was chosen - it is not a strawman that fails everywhere.
  var rCorrect1 = assembleBankHolidays(null, []);
  var rBroken1 = assembleBankHolidaysBroken(null, []);
  check("T4e: self-test - broken fn matches correct fn on the bh=null case (same shape)",
    rCorrect1.readerNote === rBroken1.readerNote && Object.keys(rCorrect1).length === Object.keys(rBroken1).length);
})();

var failed = checks.filter(function (c) { return !c.pass; });
checks.forEach(function (c) {
  console.log((c.pass ? "PASS" : "FAIL") + "  " + c.name);
});
console.log("");
console.log(checks.length + " checks, " + failed.length + " failed.");
process.exit(failed.length ? 1 : 0);
