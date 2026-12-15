/*
 * widget-sync.js - RB Healthcare
 *
 * Makes a generated service page show the booking widget held in branches.json,
 * on sites whose pages still load an old pinned copy of service.js
 * (rbh-site-data@76221ba) that has no widget switching of its own.
 *
 * Loaded once per site from Weebly Settings > SEO > Header Code, so the 32
 * affected pages (Smartts, Fishlocks, Tiffenbergs) do not need editing one by one.
 * Same logic as injectBookingWidget() in modules/service/service.js.
 * Does nothing on pages that already load the current service.js, on pages
 * without a #rbhsv-booking box, or on URLs that are not generated service pages.
 *
 * Added 15 Dec 2026.
 */
(function () {
  "use strict";

  var BRANCHES_JSON_URL = "https://cdn.jsdelivr.net/gh/rishi235/rbh-site-data@main/branches.json";
  var APPOINTEDD_SDK = "https://booking-tools-sdk.appointedd.com/appointedd-booking-tools-sdk-v1.js";

  var SERVICE_WIDGET_KEYS = {
    "pharmacy-first": "pharmacyFirst",
    "uti-treatment": "uti",
    "sore-throat-treatment": "soreThroat",
    "sinusitis-treatment": "sinusitis",
    "earache-treatment": "earache",
    "impetigo-treatment": "impetigo",
    "shingles-treatment": "shingles",
    "insect-bite-treatment": "insectBite",
    "contraception": "contraception",
    "weight-loss-clinic": "weightLoss",
    "travel-clinic": "travelClinic"
  };
  var NO_FALLBACK_SERVICE_KEYS = { "weightLoss": true, "travelClinic": true, "contraception": true };

  function currentServiceJsLoaded() {
    var s = document.getElementsByTagName("script");
    for (var i = 0; i < s.length; i++) {
      var src = s[i].src || "";
      if (src.indexOf("/modules/service/service.js") !== -1 && src.indexOf("@76221ba/") === -1) return true;
    }
    return false;
  }

  function render(mount, widgetId) {
    function doRender() {
      try {
        mount.innerHTML = "";
        window.Appointedd.renderWidget("rbhsv-booking", { widgetId: widgetId, enableLanguageSelector: false });
      } catch (e) { /* leave whatever the page rendered */ }
    }
    if (window.Appointedd && window.Appointedd.renderWidget) { doRender(); return; }
    var sc = document.createElement("script");
    sc.src = APPOINTEDD_SDK;
    sc.onload = doRender;
    document.head.appendChild(sc);
  }

  function run() {
    var mount = document.getElementById("rbhsv-booking");
    if (!mount || currentServiceJsLoaded()) return;
    var m = location.pathname.match(
      /^\/(pharmacy-first|uti-treatment|sore-throat-treatment|sinusitis-treatment|earache-treatment|impetigo-treatment|shingles-treatment|insect-bite-treatment|contraception|weight-loss-clinic|travel-clinic)-([a-z0-9-]+?)(?:\.html?)?\/?$/
    );
    if (!m || !window.fetch) return;
    var serviceKey = SERVICE_WIDGET_KEYS[m[1]];
    var brandTown = m[2];
    fetch(BRANCHES_JSON_URL)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.branches) return;
        var branch = null;
        for (var i = 0; i < data.branches.length; i++) {
          var b = data.branches[i];
          if (b.brandSlug && b.townSlug && b.brandSlug + "-" + b.townSlug === brandTown) { branch = b; break; }
        }
        if (!branch || !branch.widgets) return;
        var wanted = branch.widgets[serviceKey];
        if (!wanted && !NO_FALLBACK_SERVICE_KEYS[serviceKey]) wanted = branch.widgets.pharmacyFirst;
        if (!wanted) return;
        var iframe = mount.querySelector("iframe");
        if (iframe && ((iframe.src || "") + (iframe.id || "")).indexOf(wanted) !== -1) return;
        render(mount, wanted);
      })
      .catch(function () { /* keep the page's own widget */ });
  }

  function boot() { setTimeout(function () { try { run(); } catch (e) {} }, 600); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
