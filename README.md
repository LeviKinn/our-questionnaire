# Our Questionnaire

A shared questionnaire for two people building a home together. Each person answers separately on their own device, then you share answers and compare.

One file, `index.html`. No server, no build, no account. Double-click it, or put it on any static host (GitHub Pages, Netlify Drop).

## How to use

1. Open `index.html`. Enter your name and answer. Each answer button, red-line box, note and "How my family does it" field saves to this browser (localStorage) as you go.
2. Section 5 "Our wedding day" and the editable wedding table are at the bottom of the My answers tab.
3. Go to **Share**:
   - **Export my answers** downloads a JSON file.
   - **Copy share code** gives text starting `OQ1.` to paste into WhatsApp.
   - **Copy share link** gives a link with your answers after the `#`. It works only if the page is hosted on a website. From a local file, send the code or file.
4. Your partner uses **Import**: choose the file, or paste the code or link. Opening a share link imports it after a confirm.
5. The **Compare** tab appears once both sets are loaded.

## Compare tab

- Counts: same, different, red line, waiting. Agreement bar per section.
- "Top things to talk through": red lines first, then differences.
- Filters: all, differences, red lines, notes.
- Side-by-side answers, notes and family customs.
- Per differing item: neutral opener, and an "Ask the Rov" star.
- **Printable summary** (use browser print or save as PDF). **Export Rov list** outputs starred items, both answers and ticked table rows as text to copy.

## Privacy

Nothing is uploaded and the page makes no network requests. Data lives in this browser only, plus whatever file, code or link you choose to send. A share link or code contains the answers themselves, so send it only to your partner. **Erase everything** on the Share tab clears this device.

Answers are per browser. Clearing site data or switching browser loses them, so export a copy.

## Notes

- Compared answers are matched by the option text. Both people need the same version of the page.
- The wedding table is per person. On import, empty cells in matching rows are filled from the partner's table, and their extra rows are added.
- Tested with jsdom: both people answering, code export/import, link import, compare, Rov list, print view, and zero network calls.
