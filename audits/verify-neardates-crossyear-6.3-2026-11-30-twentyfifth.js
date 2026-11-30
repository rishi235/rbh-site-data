"use strict";
/*
  Item 6.3, twenty-fifth quality pass, 2026-11-30.

  Closes the twenty-fourth pass's own forward note on tools/check-live-hours.js:
  "the one remaining untested seam in this file is the bank-holiday nearDates
  labelling block ... never exercised with more than one dates<YYYY> array
  present at once, so a cross-year boundary run (a date in dates2026 and a
  date in a future dates2027 both within NEAR_DAYS) has not been proven to
  surface both in nearThisRun rather than only the first key iterated."

  METHOD (same convention as the twenty-fourth pass's hostPages harness):
  the nearDates-collection block is copied VERBATIM from
  tools/check-live-hours.js (the exact lines between "var nearDates = []"
  and the closing of the bh-present branch, reproduced below unmodified
  except for being wrapped in a function taking bh/runDay as parameters
  instead of reading module-level `data`/`report.date`). NEAR_DAYS is the
  same literal the real file declares. Run from a disposable scratch copy
  (git archive HEAD into a native /tmp dir, outside the mounted connected
  folder); the tracked repo is never opened for writing by this harness.
*/

var NEAR_DAYS = 14; // verbatim from tools/check-live-hours.js line 73

// VERBATIM extraction of tools/check-live-hours.js lines ~219-236 (the
// nearDates-collection block), parametrised on bh/runDay instead of
// closing over module-level `data`/`report.date`.
function collectNearDates(bh, runDay) {
  var nearDates = [];
  if (bh) {
    Object.keys(bh).filter(function (k) { return /^dates\d{4}$/.test(k); }).forEach(function (key) {
      (bh[key] || []).forEach(function (d) {
        var diff = Math.abs((new Date(d + "T00:00:00Z") - runDay) / 86400000);
        if (diff <= NEAR_DAYS) nearDates.push(d);
      });
    });
  }
  return nearDates;
}

var fails = [];
function check(label, cond, detail) {
  if (cond) {
    console.log("PASS  " + label);
  } else {
    console.log("FAIL  " + label + (detail ? "  -  " + detail : ""));
    fails.push(label);
  }
}

// ---- TEST 1: real cross-year boundary, both keys present in natural key
// order (dates2026 then dates2027, same order Object.keys gives the real
// branches.json object today). runDay = 2026-12-20: within 14 days of
// 2026-12-25/2026-12-28 (dates2026) AND within 14 days of 2027-01-01
// (dates2027). Neither array alone explains both expected hits.
(function () {
  var bh = {
    region: "England and Wales",
    tradingPolicy: "closed",
    dates2026: ["2026-01-01", "2026-04-03", "2026-04-06", "2026-05-04", "2026-05-25", "2026-08-31", "2026-12-25", "2026-12-28"],
    dates2027: ["2027-01-01", "2027-03-26", "2027-03-29", "2027-05-03", "2027-05-31", "2027-08-30", "2027-12-27", "2027-12-28"]
  };
  var runDay = new Date("2026-12-20T00:00:00Z");
  var near = collectNearDates(bh, runDay);
  check("TEST1a: 2026-12-25 (dates2026) present", near.indexOf("2026-12-25") !== -1, JSON.stringify(near));
  check("TEST1b: 2026-12-28 (dates2026) present", near.indexOf("2026-12-28") !== -1, JSON.stringify(near));
  check("TEST1c: 2027-01-01 (dates2027, the next-year key) present", near.indexOf("2027-01-01") !== -1, JSON.stringify(near));
  check("TEST1d: exactly 3 dates found, no extras", near.length === 3, JSON.stringify(near));
})();

// ---- TEST 2: same data, but with dates2027 declared BEFORE dates2026 in
// the object literal, to prove the result does not depend on Object.keys
// iteration/declaration order (a correct forEach-over-all-keys should be
// order-independent; a buggy "stop after first key" implementation would
// instead surface only whichever key happens to iterate first).
(function () {
  var bh = {
    dates2027: ["2027-01-01", "2027-03-26", "2027-03-29", "2027-05-03", "2027-05-31", "2027-08-30", "2027-12-27", "2027-12-28"],
    dates2026: ["2026-01-01", "2026-04-03", "2026-04-06", "2026-05-04", "2026-05-25", "2026-08-31", "2026-12-25", "2026-12-28"],
    region: "England and Wales",
    tradingPolicy: "closed"
  };
  var runDay = new Date("2026-12-20T00:00:00Z");
  var near = collectNearDates(bh, runDay);
  check("TEST2a: order-reversed object still finds 2026-12-25", near.indexOf("2026-12-25") !== -1, JSON.stringify(near));
  check("TEST2b: order-reversed object still finds 2026-12-28", near.indexOf("2026-12-28") !== -1, JSON.stringify(near));
  check("TEST2c: order-reversed object still finds 2027-01-01", near.indexOf("2027-01-01") !== -1, JSON.stringify(near));
  check("TEST2d: exactly 3 dates found, no extras", near.length === 3, JSON.stringify(near));
})();

// ---- TEST 3: three-year span (dates2025 near + dates2026 near + dates2027
// far), proving the loop is not merely "handles exactly two keys" but
// genuinely iterates every dates<YYYY> key present, and correctly EXCLUDES
// a date in a third array that is outside NEAR_DAYS.
(function () {
  var bh = {
    dates2025: ["2025-12-28"],
    dates2026: ["2026-01-02", "2026-12-25"],
    dates2027: ["2027-01-01"]
  };
  var runDay = new Date("2026-01-01T00:00:00Z"); // within 14d of 2025-12-28 and 2026-01-02; NOT within 14d of 2026-12-25 or 2027-01-01
  var near = collectNearDates(bh, runDay);
  check("TEST3a: 2025-12-28 (dates2025, prior year) present", near.indexOf("2025-12-28") !== -1, JSON.stringify(near));
  check("TEST3b: 2026-01-02 (dates2026, same run year) present", near.indexOf("2026-01-02") !== -1, JSON.stringify(near));
  check("TEST3c: 2026-12-25 (far, dates2026) correctly EXCLUDED", near.indexOf("2026-12-25") === -1, JSON.stringify(near));
  check("TEST3d: 2027-01-01 (far, dates2027) correctly EXCLUDED", near.indexOf("2027-01-01") === -1, JSON.stringify(near));
  check("TEST3e: exactly 2 dates found", near.length === 2, JSON.stringify(near));
})();

// ---- TEST 4 (negative control / harness self-test): a deliberately BROKEN
// version of the same block that stops after the first matching key
// (Object.keys(...).slice(0,1).forEach(...) instead of the full filtered
// list) must be caught failing TEST1/TEST2's multi-year assertions, so the
// above tests are proven to actually discriminate correct from broken
// behaviour rather than passing unconditionally.
function collectNearDatesBROKEN(bh, runDay) {
  var nearDates = [];
  if (bh) {
    // BUG: .slice(0, 1) - only the first dates<YYYY> key found is read.
    Object.keys(bh).filter(function (k) { return /^dates\d{4}$/.test(k); }).slice(0, 1).forEach(function (key) {
      (bh[key] || []).forEach(function (d) {
        var diff = Math.abs((new Date(d + "T00:00:00Z") - runDay) / 86400000);
        if (diff <= NEAR_DAYS) nearDates.push(d);
      });
    });
  }
  return nearDates;
}
(function () {
  var bh = {
    dates2026: ["2026-12-25", "2026-12-28"],
    dates2027: ["2027-01-01"]
  };
  var runDay = new Date("2026-12-20T00:00:00Z");
  var near = collectNearDatesBROKEN(bh, runDay);
  // The broken version should MISS 2027-01-01 (second key never reached).
  check("TEST4 (harness self-test): broken single-key version correctly caught missing the second key", near.indexOf("2027-01-01") === -1 && near.length === 2, JSON.stringify(near));
})();

console.log("");
if (fails.length) {
  console.log(fails.length + " check(s) FAILED: " + fails.join(", "));
  process.exit(1);
} else {
  console.log("All checks passed.");
  process.exit(0);
}
