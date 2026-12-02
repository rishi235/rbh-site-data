"use strict";
/*
  verify-fetcherror-6.3-2026-12-02-twentyseventh.js

  Item 6.3, twenty-seventh quality pass. Closes the twenty-sixth pass's own
  forward note on tools/check-live-hours.js: "the remaining untested seam in
  this file is the fetch/retry and error-capture path in collectHost() for a
  branch whose site returns a non-200 status or times out - every pass to
  date (including the live halves) has only exercised the success path
  against live sites that all currently respond, so the `error` field shape
  ... has never been proven against a real or synthetic failure."

  METHOD: collectHost(), hostPages, extractLocs(), daySnippets(),
  htmlToText(), PAGE_HINT_RE copied VERBATIM from tools/check-live-hours.js
  (diffed below) into this standalone harness, with only fetchWithTimeout
  replaced by a scripted mock (no real network access; this is a pure unit
  test of the error-capture logic, not a live fetch - no live site is
  touched by this harness). Run from a disposable native /tmp location,
  never inside the mounted connected folder.
*/

// ---- verbatim copy from tools/check-live-hours.js (functions this seam depends on) ----
var DAY_RE = /\b(mon(day)?|tue(s|sday)?|wed(s|nesday)?|thu(r|rs|rsday)?|fri(day)?|sat(urday)?|sun(day)?)\b/i;
var PAGE_HINT_RE = /(contact|opening|hours|find|about|visit)/i;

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

function makeCollectHost(fetchWithTimeout) {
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
  return { collectHost: collectHost, hostPages: hostPages };
}

function summarise(pages) {
  var snips = pages.reduce(function (n, p) { return n + (p.snippets ? p.snippets.length : 0); }, 0);
  var errs = pages.filter(function (p) { return p.error; }).length;
  return { snips: snips, errs: errs };
}

var checks = [];
function check(label, cond) { checks.push({ label: label, pass: !!cond }); }

(function test1() {
  function fetchWithTimeout(url) {
    if (url.indexOf("sitemap.xml") !== -1) {
      return Promise.resolve({ ok: false, status: 404, text: function () { return Promise.resolve(""); } });
    }
    return Promise.resolve({ ok: false, status: 503, text: function () { return Promise.resolve("<html>unreachable</html>"); } });
  }
  var h = makeCollectHost(fetchWithTimeout);
  global.__test1 = h.collectHost("https://example-down.test").then(function () {
    var pages = h.hostPages["example-down.test"];
    check("test1: exactly one page entry recorded", pages.length === 1);
    check("test1: error field is the literal 'HTTP 503' shape", pages[0].error === "HTTP 503");
    check("test1: errored entry carries NO snippets key at all", !("snippets" in pages[0]));
    var s = summarise(pages);
    check("test1: summary counts 1 fetch error, 0 snippet groups", s.errs === 1 && s.snips === 0);
  });
})();

var test2 = (function () {
  function fetchWithTimeout(url) {
    if (url.indexOf("sitemap.xml") !== -1) {
      return Promise.resolve({ ok: false, status: 404, text: function () { return Promise.resolve(""); } });
    }
    return Promise.reject(new Error("The operation was aborted"));
  }
  var h = makeCollectHost(fetchWithTimeout);
  return h.collectHost("https://example-timeout.test").then(function () {
    var pages = h.hostPages["example-timeout.test"];
    check("test2: exactly one page entry recorded", pages.length === 1);
    check("test2: rejected fetch captured as error: message text", pages[0].error === "The operation was aborted");
    check("test2: errored entry carries NO snippets key", !("snippets" in pages[0]));
  });
})();

var test3 = (function () {
  var sitemapXml =
    "<urlset>" +
    "<url><loc>https://example-mixed.test/contact-us</loc></url>" +
    "<url><loc>https://example-mixed.test/opening-hours</loc></url>" +
    "<url><loc>https://example-mixed.test/find-us</loc></url>" +
    "</urlset>";
  function fetchWithTimeout(url) {
    if (url.indexOf("sitemap.xml") !== -1) {
      return Promise.resolve({ ok: true, status: 200, text: function () { return Promise.resolve(sitemapXml); } });
    }
    if (url === "https://example-mixed.test/") {
      return Promise.resolve({
        ok: true, status: 200,
        text: function () { return Promise.resolve("<html><body><p>Monday 9am to 6pm</p></body></html>"); }
      });
    }
    if (url === "https://example-mixed.test/contact-us") {
      return Promise.resolve({ ok: false, status: 500, text: function () { return Promise.resolve("<html>500</html>"); } });
    }
    if (url === "https://example-mixed.test/opening-hours") {
      return Promise.reject(new Error("timeout"));
    }
    if (url === "https://example-mixed.test/find-us") {
      return Promise.resolve({
        ok: true, status: 200,
        text: function () { return Promise.resolve("<html><body><p>Saturday 9am to 1pm</p></body></html>"); }
      });
    }
    return Promise.reject(new Error("unexpected url in test3: " + url));
  }
  var h = makeCollectHost(fetchWithTimeout);
  return h.collectHost("https://example-mixed.test").then(function () {
    var pages = h.hostPages["example-mixed.test"];
    check("test3: all 4 urls recorded despite 2 failures among them", pages.length === 4);
    var byUrl = {};
    pages.forEach(function (p) { byUrl[p.url] = p; });
    check("test3: home page succeeded with a snippet", byUrl["https://example-mixed.test/"].snippets && byUrl["https://example-mixed.test/"].snippets.length === 1);
    check("test3: contact-us HTTP 500 captured correctly", byUrl["https://example-mixed.test/contact-us"].error === "HTTP 500");
    check("test3: opening-hours rejection captured correctly", byUrl["https://example-mixed.test/opening-hours"].error === "timeout");
    check("test3: find-us (the URL AFTER both failures in fetch order) still succeeded with its own snippet, proving the chain does not abort or cross-contaminate after an earlier failure", byUrl["https://example-mixed.test/find-us"].snippets && byUrl["https://example-mixed.test/find-us"].snippets.length === 1);
    var s = summarise(pages);
    check("test3: summary line counts exactly 2 fetch errors and 2 snippet groups (1 each from the 2 successes)", s.errs === 2 && s.snips === 2);
  });
})();

var test4 = (function () {
  function fetchWithTimeout(url) {
    if (url.indexOf("sitemap.xml") !== -1) {
      return Promise.resolve({ ok: false, status: 404, text: function () { return Promise.resolve("<html>not found</html>"); } });
    }
    return Promise.resolve({ ok: true, status: 200, text: function () { return Promise.resolve("<html><body>no weekday mention</body></html>"); } });
  }
  var h = makeCollectHost(fetchWithTimeout);
  return h.collectHost("https://example-nositemap.test").then(function () {
    var pages = h.hostPages["example-nositemap.test"];
    check("test4: sitemap 404 does not throw and does not add a page entry for the sitemap itself", pages.length === 1);
    check("test4: the single entry is the home page, succeeded (no error)", pages[0].url === "https://example-nositemap.test/" && !pages[0].error);
  });
})();

var test5 = (function () {
  function fetchWithTimeout(url) {
    if (url.indexOf("sitemap.xml") !== -1) {
      return Promise.reject(new Error("DNS lookup failed"));
    }
    return Promise.resolve({ ok: true, status: 200, text: function () { return Promise.resolve("<html><body>fine</body></html>"); } });
  }
  var h = makeCollectHost(fetchWithTimeout);
  return h.collectHost("https://example-sitemaprejects.test").then(function () {
    var pages = h.hostPages["example-sitemaprejects.test"];
    check("test5: sitemap rejection does not propagate/throw and no error is recorded against it", pages.length === 1);
    check("test5: falls back to the home page alone, succeeded", pages[0].url === "https://example-sitemaprejects.test/" && !pages[0].error);
  });
})();

var test6 = (function () {
  function makeBrokenCollectHost(fetchWithTimeout) {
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
    return { collectHost: collectHost, hostPages: hostPages };
  }
  function fetchWithTimeout(url) {
    if (url.indexOf("sitemap.xml") !== -1) {
      return Promise.resolve({ ok: false, status: 404, text: function () { return Promise.resolve(""); } });
    }
    return Promise.resolve({ ok: false, status: 503, text: function () { return Promise.resolve("<html>unreachable, no weekday text</html>"); } });
  }
  var h = makeBrokenCollectHost(fetchWithTimeout);
  return h.collectHost("https://example-broken.test").then(function () {
    var pages = h.hostPages["example-broken.test"];
    check("test6 (self-test): broken sibling fails to record an error field for the HTTP 503 case (proves test1 discriminates)", !(pages.length === 1 && pages[0].error === "HTTP 503"));
    var s = summarise(pages);
    check("test6 (self-test): broken sibling's summary line shows 0 fetch errors where the real logic shows 1 (proves the counting assertion in test1/test3 is not vacuously true)", s.errs === 0);
  });
})();

Promise.all([global.__test1, test2, test3, test4, test5, test6]).then(function () {
  var failed = checks.filter(function (c) { return !c.pass; });
  checks.forEach(function (c) {
    console.log((c.pass ? "PASS" : "FAIL") + " - " + c.label);
  });
  console.log("");
  console.log(checks.length + " checks, " + failed.length + " failed.");
  process.exitCode = failed.length ? 1 : 0;
}).catch(function (e) {
  console.error("HARNESS ERROR:", e);
  process.exitCode = 2;
});
