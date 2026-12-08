# Our Questionnaire

A questionnaire for two people building a home together. Each person answers on their own device, then you export your answers and talk them through together.

One published file, `index.html` (locked, see below). No server, no account. Put it on any static host (GitHub Pages, Netlify Drop).

## How to use

1. Open the page. Type your name and answer. Answers save in this browser (localStorage) as you go.
2. Per question you can flag a **red line**, add a **note**, and star **Ask the Rov**. Section 5 "Our wedding day" has a family-custom field, and the page ends with an editable wedding table.
3. At the bottom press **Export JSON** or **Export CSV**. You get a file in your downloads:
   - `answers-<name>.json`: name, date, every question with its section, your answer, red line, note, Rov star and family note, plus the wedding table.
   - `answers-<name>.csv`: UTF-8 with BOM, so Excel opens it correctly. One row per question (section, id, question, answer, red line, note, ask the Rov, family note). The wedding table follows as a second block after a blank line. Commas, quotes and line breaks are escaped.
4. Rank questions are exported as `first > second > third`.

## Compare (offline, from files)

1. **She exports.** She answers, presses **Export JSON**, and sends you the `answers-<name>.json` file (message, email, anything).
2. **You import.** Open the **Compare** tab. Press **Import answers** and pick her file (or both files at once). Press **Use my current answers** to use your own as the other side.
3. **Read and talk.** You get counts (same / different / red line / waiting), agreement per section, a "things to talk through" list (red lines first), side-by-side answers with notes and family text, rank questions as ordered lists, the wedding table side by side, and a neutral talking point for each difference. Filters: all, differences, red lines, Rov-starred. **Print** gives a clean printout. **Copy Rov list** copies starred items with both answers.

Next to **☆ Ask the Rov** every question has **☆ I Don't Know Yet**. It autosaves and is exported (`unsure` in JSON, column "I don't know yet" in CSV). In Compare it shows as a badge on that person's side, has its own filter and summary count, and lists the item under "Still open". An item marked this way counts as waiting, never as same or different.

Imported files stay in memory only: not stored, not uploaded. **Clear imports** drops them. A file that is not an export from this app gets a friendly error. Unknown fields are ignored.

**Erase everything on this device** clears the saved answers. Export first if you want a copy.

## Password lock and rebuilding

The published `index.html` is a lock screen plus the whole app encrypted (PBKDF2-SHA256, 600000 iterations, random salt, then AES-256-GCM, random IV). The questions are not readable in the page source. The password is asked in the browser, used to decrypt in memory, and never stored (not in localStorage, not in a file).

The readable app lives only in `src/app.html` on the owner's computer. `src/` is in `.gitignore` and is never committed. To change the app or the password, edit `src/app.html` and rebuild:

```
# PowerShell
$env:OQ_PASS = "<the password>"; node build.js; Remove-Item Env:OQ_PASS
# bash
OQ_PASS='<the password>' node build.js
```

`build.js` needs only Node (built-in `crypto`). It reads the password from `OQ_PASS` and writes `index.html`. Commit `index.html`, never `src/`. Note: git history from before the lock still contains the readable app.

## Privacy

Nothing leaves the device unless you export a file. The page makes no network requests. Answers live in this browser only, so export a copy if you switch device or clear browser data.

## Test

`NODE_PATH=<folder containing node_modules/jsdom> node test/export.test.js` loads the page in jsdom, fills in answers (with commas, quotes, line breaks and Hebrew), clicks both export buttons and checks the JSON and CSV.

The tests read the local `src/app.html`, so they run only on the owner's computer. `node test/lock.test.js` builds with a dummy password, checks that the locked file leaks no question text, tests a wrong password and the decrypt round trip, and checks `src/` is not tracked.

`node test/compare.test.js` (same `NODE_PATH`) imports two sample exports and checks counts, rank handling, filters, Rov list, bad files, clearing, and that no network call is made.



ode test/collapse.test.js (same `NODE_PATH`) checks that sections start collapsed, the counts, Collapse all / Expand all, printing, and the Compare groups.
