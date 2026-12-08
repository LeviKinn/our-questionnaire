/* Tests for git save + live compare. Mocked GitHub API, fake token, no network.
   Run: NODE_PATH=<dir with node_modules/jsdom> node test/gh.test.js   (jsdom is not a dependency of the app) */
const assert = require("assert"), fs = require("fs"), path = require("path");
const { JSDOM } = require("jsdom"), { webcrypto, createHash } = require("crypto");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const FAKE = "github_pat_FAKE_TOKEN_0000000000000000";
const PWD = "test-pass-123";
const wait = ms => new Promise(r => setTimeout(r, ms));

function mockGithub() {
  const files = {}; /* "answers/x.json" -> {text, sha} */
  const g = { files, calls: [], conflicts: 0, status304: 0, failAuth: false, version: 1 };
  const sha = t => createHash("sha1").update(t).digest("hex");
  g.put = (p, t) => { files[p] = { text: t, sha: sha(t + Math.random()) }; g.version++; };
  const etag = () => '"v' + g.version + '"';
  const res = (status, body, headers) => ({ status, ok: status >= 200 && status < 300, headers: { get: k => (headers || {})[k] || (headers || {})[k.toLowerCase()] || null }, json: async () => body, text: async () => (typeof body === "string" ? body : JSON.stringify(body)) });
  g.fetch = async (url, o = {}) => {
    const u = new URL(url), m = o.method || "GET", h = o.headers || {};
    g.calls.push({ m, url, h });
    if (u.host !== "api.github.com") throw new Error("unexpected host " + u.host);
    if (g.failAuth || h.Authorization !== "Bearer " + FAKE) return res(401, {});
    assert.strictEqual(u.searchParams.get("ref") || JSON.parse(o.body || "{}").branch, "initial-upload");
    const p = u.pathname.replace("/repos/LeviKinn/our-questionnaire/contents/", "");
    if (p === "answers" && m === "GET") {
      if (h["If-None-Match"] === etag()) { g.status304++; return res(304, "", {}); }
      const ls = Object.keys(files).map(k => ({ name: k.split("/")[1], path: k, type: "file", sha: files[k].sha }));
      ls.push({ name: "example.json", type: "file", sha: "x" }, { name: "notes.txt", type: "file", sha: "y" }, { name: "sub", type: "dir", sha: "z" });
      return res(200, ls, { ETag: etag() });
    }
    if (m === "GET") {
      const f = files[p];
      if (!f) return res(404, {});
      return h.Accept && h.Accept.includes("raw") ? res(200, f.text) : res(200, { sha: f.sha });
    }
    if (m === "PUT") {
      const b = JSON.parse(o.body);
      if (g.conflicts > 0) { g.conflicts--; return res(409, {}); }
      if (files[p] && b.sha !== files[p].sha) return res(409, {});
      if (!files[p] && b.sha) return res(422, {});
      g.put(p, Buffer.from(b.content, "base64").toString("utf8"));
      return res(200, { content: { sha: files[p].sha } });
    }
    return res(400, {});
  };
  return g;
}

function boot(g, { token = FAKE, store = {} } = {}) {
  const dom = new JSDOM(html, {
    runScripts: "dangerously", url: "https://levikinn.github.io/our-questionnaire/", pretendToBeVisual: true,
    beforeParse(w) {
      Object.defineProperty(w, "crypto", { value: webcrypto });
      w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder; w.scrollTo = () => {};
      w.fetch = (u, o) => (/^https:\/\/api\.github\.com\//.test(u) ? g.fetch(u, o) : g.site(u));
      if (token) w.localStorage.setItem("oq_tok_v1", token);
      for (const k in store) w.localStorage.setItem(k, store[k]);
    }
  });
  const w = dom.window, ev = s => w.eval(s);
  return { dom, w, ev, gs: () => w.document.querySelector("#gs").textContent, live: () => w.document.querySelector("#live").textContent, cmp: () => w.document.querySelector("#cmp").textContent };
}
/* two people's encrypted files built with the page's own code */
async function fileFor(p, name, pick) {
  const a = {}; p.ev("Q").slice(0, 6).forEach((q, i) => { a[q.id] = { v: pick(q, i), r: false, n: "", f: "" }; });
  p.ev("me=" + JSON.stringify({ name, a, t: [], rov: {}, at: 1 }));
  return JSON.stringify(await p.ev("encryptPayload(me,'" + PWD + "')"));
}

let n = 0; const ok = m => console.log("ok " + (++n) + " " + m);
(async () => {
  /* 1. save: creates the file, content is encrypted, token never leaves the Authorization header */
  let g = mockGithub(), p = boot(g);
  p.ev("PW='" + PWD + "';me.name='Levi';me.a.b1={v:'Always',r:false,n:'secret note',f:''}");
  p.ev("DEB=20;save()"); await wait(400);
  const saved = g.files["answers/levi.json"];
  assert(saved, "file created"); assert(!saved.text.includes("secret note"), "ciphertext only");
  assert(/Saved to git at \d\d:\d\d/.test(p.gs()), p.gs());
  const env = JSON.parse(saved.text); assert.strictEqual(env.enc, "AES-GCM"); assert.strictEqual(env.name, "Levi");
  assert(!JSON.stringify(g.calls.map(c => c.url)).includes(FAKE) && !html.includes(FAKE) && !p.gs().includes(FAKE));
  ok("autosave (debounced) writes encrypted answers/levi.json and shows Saved to git");

  /* 2. second save has the sha of the first */
  p.ev("me.a.b1.v='Usually';save()"); await wait(400);
  assert(JSON.parse(saved.text) && g.files["answers/levi.json"].text !== saved.text);
  assert(/Saved to git/.test(p.gs())); ok("second save updates with the current sha");

  /* 3. conflict: one 409 then success; two 409s -> error text, no token in it */
  g.conflicts = 1; await p.ev("pushNow()"); assert(/Saved to git/.test(p.gs()), p.gs());
  const puts = g.calls.filter(c => c.m === "PUT").length;
  g.conflicts = 5; await p.ev("pushNow()"); assert(/^Error: GitHub reported a conflict/.test(p.gs()), p.gs());
  assert.strictEqual(g.calls.filter(c => c.m === "PUT").length, puts + 2, "exactly one retry");
  assert(!p.gs().includes(FAKE)); ok("409 refetches sha and retries once; second failure shows an error");
  g.conflicts = 0;

  /* 4. bad token -> clear error */
  g.failAuth = true; await p.ev("pushNow()"); assert(/Error: GitHub did not accept the token/.test(p.gs()), p.gs());
  g.failAuth = false; ok("401 shows a token error");

  /* 5. no password / no name / no token: nothing is sent */
  g.calls.length = 0; let q = boot(g);
  q.ev("me.name='Levi'"); await q.ev("pushNow()"); assert(/password/i.test(q.gs())); assert.strictEqual(g.calls.length, 0);
  q.ev("PW='" + PWD + "';me.name=''"); await q.ev("pushNow()"); assert(/name/i.test(q.gs())); assert.strictEqual(g.calls.length, 0);
  let nt = boot(g, { token: "" }); nt.ev("me.name='Levi';PW='" + PWD + "'"); await nt.ev("pushNow()");
  assert(/device only/.test(nt.gs())); assert.strictEqual(g.calls.length, 0); ok("no token, no name or no password: no requests");

  /* 6. folder listing + 7. ETag */
  g = mockGithub();
  const A = boot(g), B = boot(g);
  g.put("answers/levi.json", await fileFor(A, "Levi", (q, i) => q.o[0]));
  g.put("answers/deeds.json", await fileFor(A, "Deeds", (q, i) => q.o[i % 2]));
  B.ev("PW='" + PWD + "';me.name='Zed'");
  let ch = await B.ev("pollGit(true)");
  assert.strictEqual(ch, true); assert.strictEqual(B.ev("remote.map(r=>r.name).sort().join()"), "Deeds,Levi");
  ok("folder listing skips example.json, notes.txt, dirs; decrypts both");
  const before = g.calls.length;
  ch = await B.ev("pollGit(false)");
  const last = g.calls[g.calls.length - 1];
  assert.strictEqual(ch, false); assert.strictEqual(g.calls.length, before + 1); assert.strictEqual(last.h["If-None-Match"], '"v' + g.version + '"');
  assert.strictEqual(g.status304, 1); assert(/Live, updated \d\d:\d\d:\d\d/.test(B.live()) || B.ev("tabNow") === 1);
  ok("unchanged poll sends If-None-Match, gets 304, fetches no files");

  /* 8. poll picks up a change, rerenders Compare, keeps the filter */
  B.ev("tab(2)"); await B.ev("tick()"); /* tick rerenders only on change */
  B.ev("flt='diff'"); const cnt0 = B.cmp();
  g.put("answers/deeds.json", await fileFor(A, "Deeds", (q, i) => q.o[q.o.length - 1]));
  const callsBefore = g.calls.length;
  await B.ev("tick()");
  const fileGets = g.calls.slice(callsBefore).filter(c => c.url.includes("answers/deeds.json")).length;
  assert.strictEqual(fileGets, 1, "only the changed file re-read");
  assert.strictEqual(B.ev("flt"), "diff"); assert.notStrictEqual(B.cmp(), cnt0);
  assert(/Live, updated \d\d:\d\d:\d\d/.test(B.live()), B.live());
  ok("poll re-reads only the changed file, Compare updates, filter kept, Live line shown");

  /* 9. pause toggle */
  B.w.document.querySelector("#live button").click(); assert(/paused/.test(B.live()));
  const c2 = g.calls.length; await B.ev("tick()"); assert.strictEqual(g.calls.length, c2); ok("pause stops polling");
  B.w.document.querySelector("#live button").click(); await wait(100);

  /* 10. wrong password: locks out, shows message, no file content shown */
  const Wr = boot(g); Wr.ev("tab(2)");
  const inp = Wr.w.document.querySelector("#cmp input[type=password]"); inp.value = "wrong-password-xx";
  Wr.w.document.querySelector("#cmp button.pri").click(); await wait(600);
  assert(Wr.cmp().includes("Wrong password")); assert.strictEqual(Wr.ev("PW"), ""); ok("wrong password rejected on unlock");
  /* wrong password appearing during a poll (partner re-encrypted) */
  B.ev("PW='" + PWD + "'"); await B.ev("pollGit(true)"); B.ev("PW='nope-nope-nope'");
  g.put("answers/deeds.json", await fileFor(A, "Deeds", q => q.o[0])); await B.ev("tick()");
  assert.strictEqual(B.ev("PW"), ""); assert(B.cmp().includes("Wrong password")); ok("wrong password during poll locks Compare");

  /* 11. no token: static fallback via index.json, says editing needs a token */
  g.site = async u => {
    if (u === "answers/index.json") return { ok: true, json: async () => ({ files: ["levi.json", "deeds.json"] }) };
    const k = "answers/" + u.split("/").pop(); return g.files[k] ? { ok: true, text: async () => g.files[k].text } : { ok: false };
  };
  const S = boot(g, { token: "" }); S.ev("PW='" + PWD + "';me.name='Zed';tab(2)"); g.calls.length = 0;
  await S.ev("refreshRemote()"); S.ev("renderCmp()");
  assert.strictEqual(g.calls.length, 0, "no GitHub API calls"); assert.strictEqual(S.ev("remote.length"), 2);
  assert(/Editing and live updates need a token/.test(S.live())); ok("no token: compares static files, notes editing needs a token");

  /* 12. forget token */
  A.ev("PW='" + PWD + "'"); A.w.document.querySelector("#gitbox").querySelectorAll("button")[2].click();
  assert.strictEqual(A.w.localStorage.getItem("oq_tok_v1"), null); assert.strictEqual(A.ev("TOK"), ""); ok("Forget token clears it");

  /* 13. settings validation + token stored only in localStorage */
  const V = boot(g, { token: "" }), box = V.w.document.querySelector("#gitbox"), ins = box.querySelectorAll("input");
  ins[0].value = "bad repo"; box.querySelectorAll("button")[0].click(); assert(/owner\/name/.test(V.gs()));
  ins[0].value = "LeviKinn/our-questionnaire"; ins[2].value = FAKE; box.querySelectorAll("button")[0].click();
  assert.strictEqual(V.w.localStorage.getItem("oq_tok_v1"), FAKE); assert.strictEqual(ins[2].value, ""); assert(!V.w.document.body.innerHTML.includes(FAKE));
  ok("settings validated; token stored in localStorage only and never rendered");

  for (const x of [A, B, Wr, S, V, p, q, nt]) x.w.close();
  console.log("all " + n + " passed");
})().catch(e => { console.error("FAIL", e); process.exit(1); });
