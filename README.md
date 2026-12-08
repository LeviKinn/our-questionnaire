# Our Questionnaire

A questionnaire for two people building a home together. Each person answers on their own device, then you export your answers and talk them through together.

One file, `index.html`. No server, no build, no account. Open it, or put it on any static host (GitHub Pages, Netlify Drop).

## How to use

1. Open the page. Type your name and answer. Answers save in this browser (localStorage) as you go.
2. Per question you can flag a **red line**, add a **note**, and star **Ask the Rov**. Section 5 "Our wedding day" has a family-custom field, and the page ends with an editable wedding table.
3. At the bottom press **Export JSON** or **Export CSV**. You get a file in your downloads:
   - `answers-<name>.json`: name, date, every question with its section, your answer, red line, note, Rov star and family note, plus the wedding table.
   - `answers-<name>.csv`: UTF-8 with BOM, so Excel opens it correctly. One row per question (section, id, question, answer, red line, note, ask the Rov, family note). The wedding table follows as a second block after a blank line. Commas, quotes and line breaks are escaped.
4. Rank questions are exported as `first > second > third`.

**Erase everything on this device** clears the saved answers. Export first if you want a copy.

## Privacy

Nothing leaves the device unless you export a file. The page makes no network requests. Answers live in this browser only, so export a copy if you switch device or clear browser data.

## Test

`NODE_PATH=<folder containing node_modules/jsdom> node test/export.test.js` loads the page in jsdom, fills in answers (with commas, quotes, line breaks and Hebrew), clicks both export buttons and checks the JSON and CSV.
