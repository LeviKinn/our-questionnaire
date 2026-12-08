# Our Questionnaire

A shared questionnaire for two people building a home together. Each person answers separately on their own device, then you share answers and compare.

One file, `index.html`. No server, no build, no account. Double-click it, or put it on any static host (GitHub Pages, Netlify Drop).

## How to use

1. Open the page. Type your name and answer. Everything saves in this browser (localStorage) as you go. Section 5 "Our wedding day" and the editable wedding table are at the bottom.
2. Press **Save my answers**. You get `answers-<name>.json` with all answers, red lines, notes, wedding table and Rov stars.
3. Compare, in either way:
   - **Published (automatic):** upload the file into the `answers/` folder on GitHub (**Add file > Upload files**, or commit with git), then add its file name to `answers/index.json`, for example `{"files":["answers-levi.json","answers-deeds.json"]}`. The Compare tab fetches `answers/index.json` and each listed file from the same site, so anyone who opens the live page sees the comparison. A page cannot list a folder, which is why the index is needed.
   - **Manual fallback:** in the **Compare** tab, use **Load answers** and pick one or two JSON files (or add them one at a time). One file that is not yours is compared with your answers. Two files are compared with each other. Manually loaded files override published ones.

`answers/example.json` is an example only. It is not listed in the index, so it is not compared unless you load it by hand.

**This repository is public. Every file in `answers/` can be read by anyone.** Publish only answers you are happy to make public. For privacy, skip publishing and send the file to your partner, then load it by hand.

## Compare tab

- Counts: same, different, red line, waiting. Agreement bar per section.
- "Top things to talk through": red lines first, then differences.
- Filters: all, differences, red lines, notes.
- Side-by-side answers, notes and family customs.
- Per differing item: neutral opener, and an "Ask the Rov" star.
- **Printable summary** (use browser print or save as PDF). **Export Rov list** outputs starred items, both answers and ticked table rows as text to copy.

## Privacy

Nothing is uploaded by the page. The only requests it makes are same-site reads of `answers/index.json` and the files it lists. Data lives in this browser, plus any file you save, send or publish. **Erase everything** on the My answers tab clears this device. Answers are per browser, so save a copy.

## Notes

- Compared answers are matched by the option text. Both people need the same version of the page.
- The wedding table is per person; the print view shows both.
- Tested with jsdom: two sample files, manual load, published load, bad-file errors, compare, Rov list, print view, only same-site requests.
