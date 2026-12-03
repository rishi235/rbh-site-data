"use strict";
var fs = require("fs");
var path = require("path");
var assert = require("assert");

var ROOT = "/sessions/dazzling-blissful-fermic9a066/mnt/rbh-site-data";
var DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// human() and expectedRows() copied VERBATIM from tools/check-live-hours.js
// (lines 87-110).
function human(t) {
  var bits = String(t).split(":");
  var h = parseInt(bits[0], 10);
  var m = bits[1];
  var suffix = h >= 12 ? "pm" : "am";
  var h12 = h % 12;
  if (h12 === 0) h12 = 12;
  return h12 + (m === "00" ? "" : "." + m) + suffix;
}

function expectedRows(branch) {
  var oh = branch.openingHours || {};
  var rows = {};
  DAYS.forEach(function (day) {
    if ((oh.closedDays || []).indexOf(day) !== -1) { rows[day] = "Closed"; return; }
    var sessions = (oh.specification || []).filter(function (s) {
      return (s.dayOfWeek || []).indexOf(day) !== -1;
    });
    if (!sessions.length) { rows[day] = "Closed"; return; }
    sessions.sort(function (a, b) { return a.opens < b.opens ? -1 : 1; });
    rows[day] = sessions.map(function (s) { return human(s.opens) + " to " + human(s.closes); }).join(", ");
  });
  return rows;
}

var passed = 0, failed = 0;
function check(name, fn) {
  try { fn(); console.log("PASS:", name); passed++; }
  catch (e) { console.log("FAIL:", name, "-", e.message); failed++; }
}

// --- Verbatim confirmation against the real file: extract the two functions
// from the real source with a balanced-brace scanner and compare bodies with
// whitespace collapsed, rather than a fragile regex slice. ---
var src = fs.readFileSync(path.join(ROOT, "tools/check-live-hours.js"), "utf8");
function extractFunction(source, name) {
  var startIdx = source.indexOf("function " + name + "(");
  if (startIdx === -1) throw new Error(name + " not found");
  var braceOpen = source.indexOf("{", startIdx);
  var depth = 0, i = braceOpen;
  for (; i < source.length; i++) {
    if (source[i] === "{") depth++;
    else if (source[i] === "}") { depth--; if (depth === 0) break; }
  }
  return source.slice(startIdx, i + 1);
}
var realHuman = extractFunction(src, "human");
var realExpectedRows = extractFunction(src, "expectedRows");
check("human() copied verbatim from tools/check-live-hours.js", function () {
  assert.strictEqual(human.toString().replace(/\s+/g, " ").trim(), realHuman.replace(/\s+/g, " ").trim());
});
check("expectedRows() copied verbatim from tools/check-live-hours.js", function () {
  assert.strictEqual(expectedRows.toString().replace(/\s+/g, " ").trim(), realExpectedRows.replace(/\s+/g, " ").trim());
});

// --- Test 1: day in BOTH closedDays and specification (the first named edge case) ---
check("day in closedDays AND specification renders Closed, does not crash, specification silently ignored", function () {
  var b = { openingHours: {
    closedDays: ["Wednesday"],
    specification: [{ dayOfWeek: ["Wednesday"], opens: "09:00", closes: "13:00" }]
  }};
  var rows = expectedRows(b);
  assert.strictEqual(rows.Wednesday, "Closed");
});

// --- Test 2: session with opens >= closes (the second named edge case) ---
check("malformed session (closes before opens) does not throw, renders composed-but-wrong string", function () {
  var b = { openingHours: {
    closedDays: [],
    specification: [{ dayOfWeek: ["Thursday"], opens: "18:00", closes: "09:00" }]
  }};
  var rows;
  assert.doesNotThrow(function () { rows = expectedRows(b); });
  assert.strictEqual(rows.Thursday, "6pm to 9am");
});

// --- Test 3: opens == closes (zero-length session, a narrower variant of test 2) ---
check("zero-length session (opens equals closes) does not throw", function () {
  var b = { openingHours: {
    closedDays: [],
    specification: [{ dayOfWeek: ["Friday"], opens: "12:00", closes: "12:00" }]
  }};
  var rows;
  assert.doesNotThrow(function () { rows = expectedRows(b); });
  assert.strictEqual(rows.Friday, "12pm to 12pm");
});

// --- Test 4: a legitimate split day still sorts and joins correctly (control, matches real data shape) ---
check("legitimate split day (lunch closure) still composes in opening-time order", function () {
  var b = { openingHours: {
    closedDays: [],
    specification: [
      { dayOfWeek: ["Monday"], opens: "14:00", closes: "18:00" },
      { dayOfWeek: ["Monday"], opens: "09:00", closes: "13:00" }
    ]
  }};
  var rows = expectedRows(b);
  assert.strictEqual(rows.Monday, "9am to 1pm, 2pm to 6pm");
});

// --- Test 5: a day entirely absent from both lists renders Closed (the rule-6 gap this
// file has no guard against, by design - check-opening-hours.js rule 6 guards branches.json
// itself, estate-wide, so expectedRows() never sees this in practice either) ---
check("day in neither list renders Closed (known, guarded upstream by check-opening-hours.js rule 6, not here)", function () {
  var b = { openingHours: { closedDays: [], specification: [] } };
  var rows = expectedRows(b);
  assert.strictEqual(rows.Sunday, "Closed");
});

// --- Harness self-test: a deliberately broken sibling that checks specification BEFORE
// closedDays. If closedDays and specification clash (test 1's shape), this broken version
// would wrongly report the specification's hours instead of Closed - proving test 1 actually
// discriminates correct from broken behaviour, not passing unconditionally. ---
function expectedRowsBroken(branch) {
  var oh = branch.openingHours || {};
  var rows = {};
  DAYS.forEach(function (day) {
    var sessions = (oh.specification || []).filter(function (s) {
      return (s.dayOfWeek || []).indexOf(day) !== -1;
    });
    if (sessions.length) {
      sessions.sort(function (a, b) { return a.opens < b.opens ? -1 : 1; });
      rows[day] = sessions.map(function (s) { return human(s.opens) + " to " + human(s.closes); }).join(", ");
      return;
    }
    rows[day] = "Closed";
  });
  return rows;
}
check("HARNESS SELF-TEST: broken sibling (checks specification before closedDays) fails test 1's own shape", function () {
  var b = { openingHours: {
    closedDays: ["Wednesday"],
    specification: [{ dayOfWeek: ["Wednesday"], opens: "09:00", closes: "13:00" }]
  }};
  var brokenRows = expectedRowsBroken(b);
  assert.notStrictEqual(brokenRows.Wednesday, "Closed");
  assert.strictEqual(brokenRows.Wednesday, "9am to 1pm");
  // and confirm it's indistinguishable from the real function on a clean case (not a strawman)
  var clean = { openingHours: { closedDays: [], specification: [{ dayOfWeek: ["Monday"], opens: "09:00", closes: "18:00" }] } };
  assert.strictEqual(expectedRowsBroken(clean).Monday, expectedRows(clean).Monday);
});

// --- Cross-check against REAL branches.json: confirm the two named edge cases cannot
// currently occur on the live estate (guarded upstream by check-opening-hours.js rules 4/5,
// confirmed here independently by direct inspection of the real data) ---
var data = JSON.parse(fs.readFileSync(path.join(ROOT, "branches.json"), "utf8"));
check("REAL DATA: no trading branch has a day in both closedDays and specification", function () {
  data.branches.forEach(function (b) {
    var oh = b.openingHours;
    if (!oh) return;
    (oh.closedDays || []).forEach(function (d) {
      var clash = (oh.specification || []).some(function (s) { return (s.dayOfWeek || []).indexOf(d) !== -1; });
      assert.ok(!clash, b.id + ": " + d + " clashes");
    });
  });
});
check("REAL DATA: no trading branch has a session that does not close after it opens", function () {
  data.branches.forEach(function (b) {
    var oh = b.openingHours;
    if (!oh) return;
    (oh.specification || []).forEach(function (s) {
      assert.ok(s.closes > s.opens, b.id + ": " + s.opens + "-" + s.closes);
    });
  });
});

console.log("\n" + passed + " passed, " + failed + " failed");
process.exit(failed ? 1 : 0);
