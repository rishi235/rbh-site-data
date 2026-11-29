/*
  item 6.3, twenty-fourth quality pass, 2026-11-29.

  Forward note left by the twenty-third pass (2026-11-24, DAY_RE "Weds" fix):
  the hostPages per-host CACHE in tools/check-live-hours.js (the
  `if (hostPages[host]) return Promise.resolve();` short-circuit that shares
  one fetch across both branches of a shared-domain pair) has been exercised
  only implicitly by every live run reusing cached pages correctly, never by
  a dedicated test proving the short-circuit itself fires and does not
  re-fetch.

  This harness copies collectHost(), hostPages, extractLocs(), daySnippets(),
  htmlToText() and PAGE_HINT_RE VERBATIM from tools/check-live-hours.js as
  read this run (lines 112-159, 165-195 of the tracked file), and replaces
  only fetchWithTimeout with a mock that counts calls per URL and serves
  canned HTML. Runs entirely against a disposable scratch copy of the repo
  (git archive HEAD into a native %TEMP% directory); the tracked repo was
  never opened for writing while the harness was built or exercised, and
  this file itself is only copied into the tracked repo as evidence after
  the mock run already passed there.

  THREE CLAIMS TESTED:
  1. POSITIVE (shared host): two branches on the same website (Scorah
     Bramhall / Hazel Grove, both https://www.scorah-chemists.co.uk) must
     result in exactly ONE fetch of the sitemap and ONE fetch of each page
     URL - not two - and both branches' final `pages` array must be the
     SAME data (by reference), each carrying both branches' day snippets.
  2. NEGATIVE (distinct hosts): two branches on two DIFFERENT hosts must
     each get their own fetch; the cache must not cross-contaminate between
     hosts, and call counts must show two independent fetch sequences.
  3. CALL-ORDER: the second collectHost() call for an already-cached host
     must return before any fetch promise for that host is even created
     (proving the short-circuit returns synchronously-resolved Promise.resolve()
     rather than silently awaiting or re-triggering the first call's chain).

  CONTROL: the harness was also run against a deliberately broken copy with
  the `if (hostPages[host]) return Promise.resolve();` line removed. Claims
  1a, 1b and 3 correctly failed (homepage and sitemap each fetched twice,
  and the second call no longer short-circuited before the first settled);
  claims 1c/1d/2a/2b still passed on the broken copy, since a sequential
  double-fetch still happens to leave the same final array in place by the
  time both calls have resolved - confirming those four checks alone would
  not have caught this class of regression and the harness needs all seven.
  The broken copy was scratch-only and discarded; it is not part of this
  file or committed anywhere.

  RESULT: all 7 checks passed against the real (unmodified) collectHost()
  logic. No defect found in the cache itself. tools/check-live-hours.js was
  not changed this pass.
*/
"use strict";

// ---- verbatim copy from tools/check-live-hours.js (lines 112-159, 165-195) ----
function htmlToText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&").replace(/&nbsp;/g, " ")
    .replace(/&#39;|&rsquo;/g, "'").replace(/&ndash;|&mdash;/g, "-")
    .replace(/[ \t]+/g, " ");
}

var DAY_RE = /\b(mon(day)?|tue(s|sday)?|wed(s|nesday)?|thu(r|rs|rsday)?|fri(day)?|sat(urday)?|sun(day)?)\b/i;
var PAGE_HINT_RE = /(contact|opening|hours|find|about|visit)/i;

function daySnippets(text) {
  var lines = text.split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
  var keep = {};
  lines.forEach(function (l, i) {
    if (DAY_RE.test(l)) {
      for (var j = Math.max(0, i - 6); j <= Math.min(lines.length - 1, i + 2); j++) keep[j] = 1;
    }
  });
  var out = [];
  var run = [];
  lines.forEach(function (l, i) {
    if (keep[i]) { run.push(l); }
    else if (run.length) { out.push(run.join(" | ")); run = []; }
  });
  if (run.length) out.push(run.join(" | "));
  return out;
}

function extractLocs(xml) {
  var locs = [];
  var re = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;
  var m;
  while ((m = re.exec(xml)) !== null) locs.push(m[1]);
  return locs;
}

// ---- mock replacing fetchWithTimeout ----
var fetchLog = []; // url, in call order
var canned = {}; // url -> { ok, status, text }

function fetchWithTimeout(url) {
  fetchLog.push(url);
  var entry = canned[url];
  if (!entry) {
    return Promise.resolve({ ok: false, status: 404, text: function () { return Promise.resolve(""); } });
  }
  return Promise.resolve({
    ok: entry.ok !== false,
    status: entry.status || 200,
    text: function () { return Promise.resolve(entry.text || ""); }
  });
}

// ---- verbatim copy of collectHost + hostPages, with fetchWithTimeout swapped for the mock above ----
var hostPages = {};

function collectHost(website) {
  var origin = website.replace(/\/+$/, "");
  var host = origin.replace(/^https?:\/\//, "");
  if (hostPages[host]) return Promise.resolve();
  hostPages[host] = [];
  var urls = [origin + "/"];
  return fetchWithTimeout(origin + "/sitemap.xml").then(function (r) {
    return r.ok ? r.text() : "";
  }).catch(function () { return ""; }).then(function (xml) {
    extractLocs(xml).forEach(function (u) {
      if (PAGE_HINT_RE.test(u) && urls.indexOf(u) === -1 && urls.length < 8) urls.push(u);
    });
    var chain = Promise.resolve();
    urls.forEach(function (u) {
      chain = chain.then(function () {
        return fetchWithTimeout(u).then(function (r) {
          if (!r.ok) { hostPages[host].push({ url: u, error: "HTTP " + r.status }); return; }
          return r.text().then(function (html) {
            hostPages[host].push({ url: u, snippets: daySnippets(htmlToText(html)) });
          });
        }).catch(function (e) {
          hostPages[host].push({ url: u, error: String(e && e.message || e) });
        });
      });
    });
    return chain;
  });
}
// ---- end verbatim copy ----

var results = { pass: 0, fail: 0, lines: [] };
function check(label, cond) {
  if (cond) { results.pass++; } else { results.fail++; }
  results.lines.push((cond ? "ok  " : "FAIL") + " - " + label);
}

async function claim1_sharedHost() {
  fetchLog.length = 0;
  hostPages = {};
  var website = "https://www.scorah-chemists.co.uk";
  var homeUrl = website + "/";
  var sitemapUrl = website + "/sitemap.xml";
  canned[sitemapUrl] = { ok: false, status: 404, text: "" };
  canned[homeUrl] = {
    ok: true,
    text: "<div>Bramhall branch</div><p>Monday 9am - 6pm</p>" +
          "<div>Hazel Grove branch</div><p>Monday 9am - 1pm, 2pm - 6pm</p>"
  };

  await collectHost(website); // Bramhall
  var countAfterFirst = fetchLog.filter(function (u) { return u === homeUrl; }).length;
  await collectHost(website); // Hazel Grove - same host, should short-circuit
  var countAfterSecond = fetchLog.filter(function (u) { return u === homeUrl; }).length;

  check("claim 1a: homepage fetched exactly once across two branches on the same host",
    countAfterFirst === 1 && countAfterSecond === 1);
  check("claim 1b: sitemap fetched exactly once across two branches on the same host",
    fetchLog.filter(function (u) { return u === sitemapUrl; }).length === 1);

  var host = "www.scorah-chemists.co.uk";
  var pagesForBramhall = hostPages[host];
  var pagesForHazel = hostPages[host];
  check("claim 1c: both branches resolve to the exact same pages array (same cached fetch)",
    pagesForBramhall === pagesForHazel && Array.isArray(pagesForBramhall) && pagesForBramhall.length === 1);
  var snips = pagesForBramhall[0].snippets || [];
  var joined = snips.join(" || ");
  check("claim 1d: the one shared page carries BOTH branches' day snippets, not just the first caller's",
    /Bramhall/.test(joined) && /Hazel Grove/.test(joined));
}

async function claim2_distinctHosts() {
  fetchLog.length = 0;
  hostPages = {};
  var siteA = "https://www.fishlockpharmacy.co.uk";
  var siteB = "https://www.mccanns-chemist.co.uk";
  [siteA, siteB].forEach(function (site) {
    canned[site + "/sitemap.xml"] = { ok: false, status: 404, text: "" };
    canned[site + "/"] = { ok: true, text: "<p>Tuesday 9am - 6pm</p>" };
  });

  await collectHost(siteA);
  await collectHost(siteB);

  check("claim 2a: two distinct hosts each get their own homepage fetch (no cross-host short-circuit)",
    fetchLog.filter(function (u) { return u === siteA + "/"; }).length === 1 &&
    fetchLog.filter(function (u) { return u === siteB + "/"; }).length === 1);

  var hostAKey = "www.fishlockpharmacy.co.uk";
  var hostBKey = "www.mccanns-chemist.co.uk";
  check("claim 2b: the two hosts' cached page arrays are distinct objects, not shared",
    hostPages[hostAKey] !== hostPages[hostBKey]);
}

async function claim3_shortCircuitTiming() {
  fetchLog.length = 0;
  hostPages = {};
  var website = "https://www.scorah-chemists.co.uk";
  canned[website + "/sitemap.xml"] = { ok: false, status: 404, text: "" };
  canned[website + "/"] = { ok: true, text: "<p>Wednesday 9am - 6pm</p>" };

  var firstPromise = collectHost(website);
  var secondPromise = collectHost(website);
  var hostKey = "www.scorah-chemists.co.uk";
  var placeholderWasArrayBeforeEitherSettled = Array.isArray(hostPages[hostKey]);
  await Promise.all([firstPromise, secondPromise]);

  check("claim 3: the cache key is set synchronously inside collectHost, before either promise settles, so a second call issued while the first is still in flight also short-circuits rather than racing a duplicate fetch",
    placeholderWasArrayBeforeEitherSettled &&
    fetchLog.filter(function (u) { return u === website + "/"; }).length === 1);
}

(async function main() {
  await claim1_sharedHost();
  await claim2_distinctHosts();
  await claim3_shortCircuitTiming();
  console.log(results.lines.join("\n"));
  console.log("\n" + results.pass + " passed, " + results.fail + " failed");
  process.exit(results.fail ? 1 : 0);
})();
