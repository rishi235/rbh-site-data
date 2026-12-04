// Independent extraction for AGENT_WORKLIST.md item 3.6 (McCanns Chemist, Aigburth
// and Sandringham), sixth quality pass, 2026-08-31. Imports nothing from tools/,
// own regexes throughout, per repo convention (CLAUDE.md "independent extraction").
'use strict';
const fs = require('fs');
const path = require('path');

let checks = 0;
let failures = [];
function check(cond, label) {
  checks++;
  if (!cond) failures.push(label);
}

const branches = JSON.parse(fs.readFileSync('branches.json', 'utf8')).branches;
const live = branches.filter(b => !b.disposed);
const AIG = live.find(b => b.id === 'mccanns_aigburth');
const SAN = live.find(b => b.id === 'mccanns_sandringham');
if (!AIG || !SAN) throw new Error('McCanns branches not found or disposed');

const others = live.filter(b => b.id !== AIG.id && b.id !== SAN.id);

// Pages to check: 11 service-family pages + 1 switch page per branch, plus 1
// branch landing page per branch = 26 total.
const serviceDir = 'modules/service/pages';
const switchDir = 'modules/switch/pages';
const branchDir = 'modules/branch/pages';

const aigServicePages = fs.readdirSync(serviceDir).filter(f => f.endsWith('-mccanns-aigburth.html')).map(f => path.join(serviceDir, f));
const sanServicePages = fs.readdirSync(serviceDir).filter(f => f.endsWith('-mccanns-sandringham.html')).map(f => path.join(serviceDir, f));
const aigSwitch = path.join(switchDir, 'switch-prescriptions-mccanns-aigburth.html');
const sanSwitch = path.join(switchDir, 'switch-prescriptions-mccanns-sandringham.html');
const aigLanding = path.join(branchDir, 'pharmacy-mccanns-aigburth.html');
const sanLanding = path.join(branchDir, 'pharmacy-mccanns-sandringham.html');

check(aigServicePages.length === 11, `Aigburth service pages count = 11 (got ${aigServicePages.length})`);
check(sanServicePages.length === 11, `Sandringham service pages count = 11 (got ${sanServicePages.length})`);
check(fs.existsSync(aigSwitch), 'Aigburth switch page exists');
check(fs.existsSync(sanSwitch), 'Sandringham switch page exists');
check(fs.existsSync(aigLanding), 'Aigburth branch landing page exists');
check(fs.existsSync(sanLanding), 'Sandringham branch landing page exists');

const allBranchPages = [
  ...aigServicePages.map(p => ({ file: p, branch: AIG, family: 'service' })),
  ...sanServicePages.map(p => ({ file: p, branch: SAN, family: 'service' })),
  { file: aigSwitch, branch: AIG, family: 'switch' },
  { file: sanSwitch, branch: SAN, family: 'switch' },
  { file: aigLanding, branch: AIG, family: 'landing' },
  { file: sanLanding, branch: SAN, family: 'landing' },
];
check(allBranchPages.length === 26, `total McCanns pages = 26 (got ${allBranchPages.length})`);

// Load paste sheets for title/description (service+switch only; landing has its own sheet).
function parseSheet(file) {
  const text = fs.readFileSync(file, 'utf8');
  const blocks = text.split(/\r?\n\r?\n/);
  const byPermalink = {};
  for (const block of blocks) {
    const permMatch = block.match(/-\s*\*\*Page Permalink:\*\*\s*(.+)/);
    if (!permMatch) continue;
    const perm = permMatch[1].trim();
    const titleMatch = block.match(/-\s*\*\*Page Title:\*\*\s*(.+)/);
    const descMatch = block.match(/-\s*\*\*Page Description:\*\*\s*(.+)/);
    byPermalink[perm] = {
      title: titleMatch ? titleMatch[1].trim() : null,
      description: descMatch ? descMatch[1].trim() : null,
    };
  }
  return byPermalink;
}

const serviceSheet = parseSheet(path.join(serviceDir, 'SEO.md'));
const contraceptionSheet = parseSheet(path.join(serviceDir, 'CONTRACEPTION-SEO.md'));
const travelSheet = parseSheet(path.join(serviceDir, 'TRAVEL-CLINIC-SEO.md'));
const weightLossSheet = parseSheet(path.join(serviceDir, 'WEIGHT-LOSS-SEO.md'));
const switchSheet = parseSheet(path.join(switchDir, 'SEO.md'));
const landingSheet = parseSheet(path.join(branchDir, 'SEO.md'));

function resolveTitleDesc(sheet, permalink) {
  return sheet[permalink] || null;
}

// Five service pages are named after their own service and write to their own
// sheet rather than the shared SEO.md (CLAUDE.md "the fourth SEO field").
function sheetForServicePage(base) {
  if (base.startsWith('contraception-')) return contraceptionSheet;
  if (base.startsWith('travel-clinic-')) return travelSheet;
  if (base.startsWith('weight-loss-clinic-')) return weightLossSheet;
  return serviceSheet;
}

for (const { file, branch, family } of allBranchPages) {
  const html = fs.readFileSync(file, 'utf8');
  const base = path.basename(file, '.html');

  // 1. Exactly one H1.
  const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map(m => m[1].replace(/<[^>]+>/g, '').trim());
  check(h1s.length === 1, `${base}: exactly one H1 (got ${h1s.length})`);
  const h1 = h1s[0] || '';

  // 2. Own seoTown present in H1.
  check(h1.includes(branch.seoTown), `${base}: H1 carries own seoTown "${branch.seoTown}" -> "${h1}"`);

  // 3. Sister/other branch seoTown absent from H1 unless excused via own serviceAreaList.
  for (const other of live) {
    if (other.id === branch.id) continue;
    if (!other.seoTown) continue; // e.g. head office, not a trading branch page
    if (other.seoTown === branch.seoTown) continue;
    const excused = branch.serviceAreaList && branch.serviceAreaList.includes(other.seoTown);
    if (excused) continue;
    const re = new RegExp('\\b' + other.seoTown.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b');
    check(!re.test(h1), `${base}: H1 does not name unexcused branch seoTown "${other.seoTown}"`);
  }

  // 4. Own phone: visible text and tel: link.
  const phoneDigits = branch.phone.replace(/\D/g, '');
  const telHrefs = [...html.matchAll(/href="tel:(\+?\d+)"/g)].map(m => m[1].replace(/\D/g, ''));
  check(telHrefs.some(t => t.endsWith(phoneDigits) || phoneDigits.endsWith(t)), `${base}: own phone present as tel: link`);
  check(html.includes(branch.phone), `${base}: own phone visible as text "${branch.phone}"`);

  // 5. No other live branch's phone digits anywhere on the page.
  for (const other of live) {
    if (other.id === branch.id || !other.phone) continue;
    const otherDigits = other.phone.replace(/\D/g, '');
    check(!html.includes(other.phone) && !telHrefs.some(t => t === otherDigits), `${base}: does not carry ${other.branchName}'s phone`);
  }

  // 6. Own postcode present; no other branch's postcode present.
  check(html.includes(branch.postalCode), `${base}: own postcode "${branch.postalCode}" present`);
  for (const other of live) {
    if (other.id === branch.id || !other.postalCode) continue;
    check(!html.includes(other.postalCode), `${base}: does not carry ${other.branchName}'s postcode "${other.postalCode}"`);
  }

  // 7. JSON-LD block: parses, @type Pharmacy, name/address/telephone match.
  const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  check(!!ldMatch, `${base}: has a JSON-LD block`);
  if (ldMatch) {
    let ld;
    try { ld = JSON.parse(ldMatch[1]); } catch (e) { ld = null; }
    check(!!ld, `${base}: JSON-LD parses as valid JSON`);
    if (ld) {
      check(ld['@type'] === 'Pharmacy', `${base}: JSON-LD @type is Pharmacy (got ${ld['@type']})`);
      check(ld['@context'] === 'https://schema.org', `${base}: JSON-LD @context correct`);
      check(ld.name === branch.branchName, `${base}: JSON-LD name is own branchName "${branch.branchName}" (got "${ld.name}")`);
      check(ld.telephone === branch.phone, `${base}: JSON-LD telephone matches branches.json (got "${ld.telephone}")`);
      if (ld.address) {
        check(ld.address.streetAddress === branch.streetAddress, `${base}: JSON-LD streetAddress matches`);
        check(ld.address.addressLocality === branch.addressLocality, `${base}: JSON-LD addressLocality matches`);
        check(ld.address.postalCode === branch.postalCode, `${base}: JSON-LD postalCode matches`);
        check(ld.address.addressRegion === branch.addressRegion, `${base}: JSON-LD addressRegion matches`);
        check(ld.address.addressCountry === branch.addressCountry, `${base}: JSON-LD addressCountry matches`);
      } else {
        check(false, `${base}: JSON-LD has an address block`);
      }
    }
  }

  // 8. data-branch attribute, where present, matches branch identity rule.
  const dbMatch = html.match(/data-branch="([^"]*)"/);
  if (dbMatch) {
    check(dbMatch[1] === branch.branchName, `${base}: data-branch is own branchName "${branch.branchName}" (got "${dbMatch[1]}")`);
  } else if (family !== 'landing') {
    check(false, `${base}: has a data-branch attribute`);
  }

  // 9. Map iframe query decodes to this branch's own address.
  const mapMatch = html.match(/https:\/\/www\.google\.com\/maps\?q=([^"&]+)&output=embed/);
  check(!!mapMatch, `${base}: has a Google Maps embed with output=embed`);
  if (mapMatch) {
    const decoded = decodeURIComponent(mapMatch[1]);
    const expected = `${branch.streetAddress}, ${branch.addressLocality}, ${branch.postalCode}`;
    check(decoded === expected, `${base}: map query decodes to own address (got "${decoded}", expected "${expected}")`);
  }

  // 10. WhatsApp data-wa, where present, matches the estate constant and this
  // branch's own whatsapp field.
  const waMatch = html.match(/data-wa="(\d+)"/);
  if (waMatch) {
    check(waMatch[1] === '447521775631', `${base}: data-wa is the estate WhatsApp number`);
    if (branch.whatsapp) check(waMatch[1] === branch.whatsapp, `${base}: data-wa matches branch's own whatsapp field`);
  }

  // 11. No other live branch's ODS code or review URL on the page.
  for (const other of live) {
    if (other.id === branch.id) continue;
    if (other.odsCode) check(!html.includes(other.odsCode), `${base}: does not carry ${other.branchName}'s ODS code`);
    if (other.googleReviewUrl) check(!html.includes(other.googleReviewUrl), `${base}: does not carry ${other.branchName}'s Google review URL`);
  }

  // 12. Title/description from the relevant sheet.
  if (family === 'service' || family === 'switch') {
    const sheet = family === 'service' ? sheetForServicePage(base) : switchSheet;
    const entry = resolveTitleDesc(sheet, base);
    check(!!entry, `${base}: has a sheet entry keyed by permalink`);
    if (entry) {
      if (entry.title) {
        check(entry.title.length <= 65, `${base}: title <=65 chars (got ${entry.title.length}: "${entry.title}")`);
        check(entry.title.includes(branch.seoTown), `${base}: title carries own seoTown`);
      }
      if (entry.description) {
        check(entry.description.length >= 80 && entry.description.length <= 165, `${base}: description 80-165 chars (got ${entry.description.length})`);
        check(entry.description.includes(branch.seoTown), `${base}: description carries own seoTown`);
      }
    }
  } else if (family === 'landing') {
    const entry = resolveTitleDesc(landingSheet, base);
    check(!!entry, `${base}: has a landing sheet entry keyed by permalink`);
    if (entry && entry.title) check(entry.title.length <= 65, `${base}: landing title <=65 chars`);
    if (entry && entry.description) check(entry.description.length >= 80 && entry.description.length <= 165, `${base}: landing description 80-165 chars`);
  }
}

// 13. Widget diary policy: weightLoss and travelClinic ids shared across both
// McCanns branches; bloodPressure, contraception, pharmacyFirst unique per site,
// and none collide with any other live branch's per-site diary ids.
check(AIG.widgets.weightLoss === SAN.widgets.weightLoss, 'weightLoss widget id shared across both McCanns branches');
check(AIG.widgets.travelClinic === SAN.widgets.travelClinic, 'travelClinic widget id shared across both McCanns branches');
check(AIG.widgets.bloodPressure !== SAN.widgets.bloodPressure, 'bloodPressure widget id unique per McCanns branch');
check(AIG.widgets.contraception !== SAN.widgets.contraception, 'contraception widget id unique per McCanns branch');
check(AIG.widgets.pharmacyFirst !== SAN.widgets.pharmacyFirst, 'pharmacyFirst widget id unique per McCanns branch');
for (const w of ['bloodPressure', 'contraception', 'pharmacyFirst']) {
  for (const other of others) {
    if (!other.widgets || !other.widgets[w]) continue;
    check(other.widgets[w] !== AIG.widgets[w], `${w}: Aigburth id does not collide with ${other.branchName}`);
    check(other.widgets[w] !== SAN.widgets[w], `${w}: Sandringham id does not collide with ${other.branchName}`);
  }
}

// 14. Cross-town excuse directionality.
check(SAN.serviceAreaList.includes('Aigburth'), "Sandringham's serviceAreaList carries Aigburth (the excuse for the sister mention)");
check(!AIG.serviceAreaList.includes("St Michael's"), "Aigburth's serviceAreaList does not carry St Michael's (no excuse exists there)");

// 15. Branch landing pages cross-reference each other by the correct filename.
const aigLandingHtml = fs.readFileSync(aigLanding, 'utf8');
const sanLandingHtml = fs.readFileSync(sanLanding, 'utf8');
check(aigLandingHtml.includes('pharmacy-mccanns-sandringham.html'), 'Aigburth landing page links to the Sandringham landing page');
check(sanLandingHtml.includes('pharmacy-mccanns-aigburth.html'), 'Sandringham landing page links to the Aigburth landing page');

console.log(`McCanns item 3.6 independent extraction (sixth pass): ${checks} checks, ${failures.length} failures`);
if (failures.length) {
  console.log('FAILURES:');
  for (const f of failures) console.log(' - ' + f);
  process.exitCode = 1;
} else {
  console.log('All clean.');
}
