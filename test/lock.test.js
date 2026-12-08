/* Run: NODE_PATH=<folder containing node_modules/jsdom> node test/lock.test.js
   Needs the local-only src/app.html. Uses a dummy password; the real one is never in this repo. */
const {JSDOM}=require("jsdom"),fs=require("fs"),path=require("path"),os=require("os"),assert=require("assert"),cp=require("child_process"),nodeCrypto=require("crypto");
const root=path.join(__dirname,"..");
const PASS="test-pass-123",out=path.join(os.tmpdir(),"oq-lock-test-"+process.pid+".html");
const r=cp.spawnSync(process.execPath,[path.join(root,"build.js"),path.join(root,"src","app.html"),out],{env:Object.assign({},process.env,{OQ_PASS:PASS}),encoding:"utf8"});
assert.strictEqual(r.status,0,r.stderr);
const built=fs.readFileSync(out,"utf8"),plain=fs.readFileSync(path.join(root,"src","app.html"),"utf8");
// build refuses to run without a password
const r2=cp.spawnSync(process.execPath,[path.join(root,"build.js"),path.join(root,"src","app.html"),out+".x"],{env:Object.assign({},process.env,{OQ_PASS:""}),encoding:"utf8"});
assert.notStrictEqual(r2.status,0);assert(!fs.existsSync(out+".x"));
const shell=built.replace(/<script id="d"[\s\S]*?<\/script>/,"");
// no question text, title hint or quote in the locked file
["Chuppah","Conflict resolution","Nusach","Rebbe","Our Questionnaire","Torah","Rov","Chalav","wedding","Export JSON","red line"].forEach(s=>assert(!shell.toLowerCase().includes(s.toLowerCase()),"leaked: "+s));
assert(!built.includes(PASS));
const D=JSON.parse(built.match(/<script id="d" type="application\/json">(.*?)<\/script>/s)[1]);
assert(D.i>=300000&&D.v===1);
// real app is self-contained and the lock page has no network use
assert(!/fetch\(|XMLHttpRequest|sendBeacon/.test(built));

const wait=ms=>new Promise(r=>setTimeout(r,ms));
function open(){
  return new JSDOM(built,{runScripts:"dangerously",url:"https://example.test/",pretendToBeVisual:true,beforeParse(w){
    Object.defineProperty(w,"crypto",{value:nodeCrypto.webcrypto,configurable:true});w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;
    w.__net=0;w.fetch=()=>{w.__net++;throw new Error("no network")}}}).window;
}
async function submit(w,pw,ms){const d=w.document;d.getElementById("p").value=pw;d.getElementById("f").dispatchEvent(new w.Event("submit",{cancelable:true}));await wait(ms||2500)}
(async()=>{
  // lock screen only
  let w=open();
  assert.strictEqual(w.document.title,"Private");assert(!w.document.getElementById("form"));
  // wrong password: friendly message, still locked
  await submit(w,"wrong-pass");
  assert(/did not work/.test(w.document.getElementById("m").textContent),w.document.getElementById("m").textContent);
  assert(!w.document.getElementById("form")&&!w.document.getElementById("b").disabled);
  // right password: app replaces the page and works
  await submit(w,PASS);
  const d=w.document;
  assert(d.getElementById("form")&&d.querySelectorAll(".q").length>40,"app rendered");
  assert.strictEqual(w.eval("Q.length"),51);
  assert(/Questionnaire/.test(d.title));
  d.querySelector(".q .opts .b").click();
  const ls=w.localStorage.getItem("oq_me_v1");assert(ls&&/"v":"Always"/.test(ls),"autosave works");
  assert(!JSON.stringify(Object.entries(w.localStorage)).includes(PASS),"password not stored");
  const btn=t=>[...d.querySelectorAll("button")].find(b=>b.textContent.trim().startsWith(t));
  assert(btn("Export JSON")&&btn("Compare")&&d.getElementById("cfile"));
  btn("Compare").click();assert(!d.getElementById("cmp").hidden);
  assert.strictEqual(w.__net,0);
  fs.unlinkSync(out);
  // pushed tree has no src/ (checked only inside a git work tree)
  const ig=fs.readFileSync(path.join(root,".gitignore"),"utf8");assert(/^src\/$/m.test(ig),"src/ ignored");
  const ls2=cp.spawnSync("git",["ls-files","src"],{cwd:root,encoding:"utf8"});
  if(ls2.status===0)assert.strictEqual(ls2.stdout.trim(),"","src/ must not be tracked");
  console.log("OK lock: build, no leaks, wrong pass, round trip, autosave, no src in git");
})().catch(e=>{console.error(e);process.exit(1)});
