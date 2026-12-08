# Smartts Chemist Weebly changes, 7 Dec 2026

Site: smarttschemist.co.uk (Weebly login rishi@rishibhatia.co.uk). Approved by Rishi in chat on 7 Dec 2026.
Before-copies of the live pages are saved beside this file (`*.live-before-2026-12-07.html`).

## 1. GPhC number on the AI page (/hey-ai-read-this.html)

- Before: 9011790 in 7 places. That number is My London Pharmacy, 45 Newman Street, London (GPhC register).
- After: 1034394 (Smartts Chemist, R.B. Healthcare Limited, 42 Fernhill Road, Bootle L20 9HH).
- Quick facts line now reads "GPhC Premises Registration Number: 1034394 (check it on the GPhC register)" linking to
  https://www.pharmacyregulation.org/registers/pharmacy/1034394. The FAQ "verify" link points to the same page.
- Same page, Quick facts hours: "Monday to Friday, 9:00am to 6:00pm" changed to
  "Monday to Friday, 9:00am to 1:00pm and 2:00pm to 6:00pm (closed 1:00pm to 2:00pm for lunch). Closed Saturday and Sunday".
- Method: the page is one Custom HTML block. Copied out, edited, pasted back. Before-state = the block inside
  hey-ai-read-this.live-before-2026-12-07.html (emails there are Cloudflare-obscured; the block itself had plain emails).
- Not changed (flagged in the group plan): "Rated 4.8 stars on Google", "16-pharmacy group".

## 2. Opening hours: lunch closure 1pm to 2pm (NHS profile is right, confirmed by Rishi)

- Settings > SEO > Footer Code (every page):
  - Line "Open Mon-Fri 9am-6pm, Sat & Sun closed" now "Open Mon-Fri 9am-1pm and 2pm-6pm (closed 1pm-2pm for lunch), Sat & Sun closed".
  - Pharmacy schema: one block 09:00-18:00 replaced by two blocks, 09:00-13:00 and 14:00-18:00, Monday to Friday.
  - Footer code was 6,247 characters before, 6,434 after.
- Site footer (dark band, Opening hours title): Monday to Friday lines changed from "9:00am - 6:00pm" to "9am - 1pm, 2pm - 6pm". Saved with Save Footer.
- /weight-loss-clinic-bootle.html Custom HTML: CSS value --opening-hours "Mon-Fri 9am-6pm, Sat Closed, Sun Closed"
  changed to "Mon-Fri 9am-1pm and 2pm-6pm, Sat Closed, Sun Closed". Nothing else on that page touched.
- Google Business Profile: already showed 09:00-13:00 and 14:00-18:00. No change.
- branches.json already held the split hours (source NHS profile, confirmed 2026-06-24).

## Checks after publishing

- All 29 sitemap pages: no "9 to 6" hours text left; every page carries the split schema.
- AI page: 9011790 appears 0 times; 1034394 appears 9 times (7 replacements plus 2 links).

## To undo

Paste the before text back into the same places (Footer Code, the footer title, the two Custom HTML blocks) and publish.
