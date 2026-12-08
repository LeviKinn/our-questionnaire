# Our Questionnaire

A shared questionnaire for two people building a home together. Each person answers separately on their own device, then you share answers and compare.

One file, `index.html`. No server, no build, no account. Double-click it, or put it on any static host (GitHub Pages, Netlify Drop).

## How to use

1. Open the page. Type your name and answer. Everything saves in this browser (localStorage) as you go. Section 5 "Our wedding day" and the editable wedding table are at the bottom.
2. Type the shared password twice (at least 10 characters) and press **Save my answers (encrypted)**. You get `answers-<name>.json`. Your name is readable in it. Answers, red lines, notes, wedding table and Rov stars are encrypted.
3. Open the **Compare** tab and **type the shared password at the prompt**. It is kept in memory for that visit only. Then compare in either way:
   - **Published (automatic):** upload the file into the `answers/` folder on GitHub (**Add file > Upload files**, or commit with git), then add its file name to `answers/index.json`, for example `{"files":["answers-levi.json","answers-deeds.json"]}`. The Compare tab fetches `answers/index.json` and each listed file from the same site, so you and your partner see the comparison after unlocking. A page cannot list a folder, which is why the index is needed.
   - **Manual fallback:** in the **Compare** tab, use **Load answers** and pick one or two JSON files (or add them one at a time). One file that is not yours is compared with your answers. Two files are compared with each other. Manually loaded files override published ones. Older plain (unencrypted) files also load.

`answers/example.json` is an example only. It is not listed in the index, so it is not compared unless you load it by hand.

**This repository is public, so anyone can download the files in `answers/`.** They are encrypted (PBKDF2-SHA256, 300000+ iterations, random salt, then AES-GCM with a random IV), which protects against casual viewers. It is not perfect: someone can download the files and guess passwords offline, so **use a long phrase** (four or more random words), not a short or common word. Anyone who knows the password can read every file, and the names in the files and file names are not encrypted.

**The password is not in the code, the README or the repository.** You choose it and type it in at the prompt. If you forget it, the files cannot be recovered. Do not commit unencrypted files to `answers/`.

## Compare tab

- Counts: same, different, red line, waiting. Agreement bar per section.
- "Top things to talk through": red lines first, then differences.
- Filters: all, differences, red lines, notes.
- Side-by-side answers, notes and family customs.
- Per differing item: neutral opener, and an "Ask the Rov" star.
- **Printable summary** (use browser print or save as PDF). **Export Rov list** outputs starred items, both answers and ticked table rows as text to copy.

## Privacy

Nothing is uploaded by the page. The password is never stored (not in localStorage, not in a file). The only requests it makes are same-site reads of `answers/index.json` and the files it lists. Data lives in this browser, plus any file you save, send or publish. **Erase everything** on the My answers tab clears this device. Answers are per browser, so save a copy.

## Notes

- Compared answers are matched by the option text. Both people need the same version of the page.
- The wedding table is per person; the print view shows both.
- Tested with jsdom: encrypt/decrypt round trip with a dummy password, wrong password, tampered file, plain legacy file, manual load, published load, compare, Rov list, print view, only same-site requests.
