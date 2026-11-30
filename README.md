# Kutullo Pulse (by Kutullo Angel Media)

One installable app with Bolo TV, Afrikabelo and Bolo TV Pulse inside, plus Community Watch (RCOS) and Civic Pulse (Mothelo Collective).

## What changed in this version
- Renamed to **Kutullo Pulse**. Bolo TV is a brand inside the app (strip under the header).
- **Text size**: tap **Aa** at the top: Small, Standard (default), Large, Extra large. Remembered on the phone.
- **Install** is now a floating button at the bottom right, above the tab bar. Tap x to hide it for a day.

## Updating GitHub
Upload ALL files in this zip to the same folder (replace existing). Everything is flat, no folders.
To see the new name and icon on a phone that already installed the old app: remove the old app, clear the site data for your GitHub address in Chrome, open the link and install again.

## Go-live items
- watch.js / civic.js: set LEAD_ENDPOINT, WHATSAPP, EMAIL and switch SAMPLE_DATA to false when real data is ready.
- Mothelo Collective contact details in civic.js.

## Navigation

Bottom bar (4 large slots): **Home**, **Watch**, **Civic**, **Saved**.
Afrikabelo and Bolo TV Pulse are the "All sources / Afrikabelo / Bolo TV Pulse" buttons at the top of Home.
Deep links: `?tab=home|afrikabelo|pulse|watch|civic|saved`.

## Files

| File | What it is |
|---|---|
| `index.html` | Page shell: header, source buttons, bottom bar, the two panel containers |
| `app.js` | Core app: blog feeds, reader, saved stories, tab switching (built from `app.src.js` for old browsers) |
| `ui-kit.js` | Shared accessible parts: big buttons, forms, bottom sheets, segmented control, lead sending. No brand content |
| `watch.js` | **Community Watch** tab (RCOS): its own settings, mock data, storage and leads |
| `civic.js` | **Civic Pulse** tab (Mothelo Collective): its own settings, mock data, storage and leads |
| `tabs.css` | Design system: large type, high contrast, big tap targets |
| `styles.css` | Original look of the news feed |
| `sw.js`, `manifest.webmanifest` | Offline support and install |

## Independence of RCOS and Mothelo

`watch.js` and `civic.js` never reference each other, use different storage keys
(`rcos.*` / `mothelo.*`, `bolo.leads.rcos.*` / `bolo.leads.mothelo.*`), show different branding and send
leads to different places. Only the neutral `ui-kit.js` is shared.

## Before you go live (important)

1. **Sample data.** Both tabs show a yellow "SAMPLE DATA" strip. Reports, notices, events and poll results
   are examples. Set `SAMPLE_DATA: false` in `watch.js` / `civic.js` only once real content is connected.
2. **Leads.** With `LEAD_ENDPOINT: ""` the forms work but only save the lead **on the visitor's own phone**
   (and tell them "Preview mode"). To receive leads, create a form endpoint (Formspree, a Google Apps Script
   web app, Netlify Forms, a webhook) and paste its URL into `LEAD_ENDPOINT` in each file.
   Use a separate endpoint for RCOS and for Mothelo. Each lead is sent as JSON with a reference number.
3. **Mothelo contact details.** Add `WHATSAPP` (e.g. `"27821234567"`) and `EMAIL` in `civic.js`. They are blank
   because the company profile still says "[add number]". RCOS details come from the brochure.
4. **Real content.** `API` in each file is a mock backend (`listReports`, `createReport`, `listNews`,
   `listEvents`, `vote`, `submitLead`...). Replace the bodies with real calls and keep the same return shapes.
   Community reports need a moderation step before real use.
5. **Civic news.** The "From our newsroom" list is live (it searches your two blogs for "politics";
   change `LIVE_NEWS_QUERY`). The curated notices are samples. The Helen Zille card is only a layout preview.
6. **POPIA.** The forms collect names and phone numbers with a consent tick box. Add a link to your privacy policy.

## Accessibility choices

Headings 24px+, body text 16px+ (mostly 18px), dark text on light backgrounds, buttons at least 56px tall,
visible focus outlines, icons paired with words, state never shown by colour alone.

## Updating

Change any file, then raise `VERSION` in `sw.js` (for example `bolo-v7`) so phones pick up the update.
Android APK steps (PWABuilder, Play Store) are unchanged: host the app, then package it at pwabuilder.com.
