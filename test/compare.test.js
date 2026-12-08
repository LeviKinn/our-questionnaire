/* Run: NODE_PATH=<folder containing node_modules/jsdom> node test/compare.test.js */
const {JSDOM}=require("jsdom"),fs=require("fs"),path=require("path"),assert=require("assert");
const html=fs.readFileSync(path.join(__dirname,"..","src","app.html"),"utf8");
let net=0;
const dom=new JSDOM(html,{runScripts:"dangerously",url:"https://example.test/",pretendToBeVisual:true,
  beforeParse(w){const t=()=>{net++;throw new Error("no network allowed")};w.fetch=t;w.XMLHttpRequest=t;w.WebSocket=t;w.EventSource=t;
    w.navigator.sendBeacon=t;w.print=()=>{w.__printed=1}}});
const w=dom.window,d=w.document,$=s=>d.querySelector(s);
const btn=t=>[...d.querySelectorAll("button")].find(b=>b.textContent.trim().startsWith(t));
const wait=()=>new Promise(r=>setTimeout(r,60));
const Q=w.eval("Q");
function file(name,obj){const s=typeof obj==="string"?obj:JSON.stringify(obj);return new w.File([s],name,{type:"application/json"})}
async function pick(files){Object.defineProperty($("#cfile"),"files",{value:files,configurable:true});$("#cfile").dispatchEvent(new w.Event("change"));await wait()}
function mk(name,over){ // export-shaped JSON via the app's own builder
  const m={name,a:{},t:[{a:"Chuppah location and style",l:"",p:"",o:"",r:false}],rov:{}};over(m);return w.eval("buildJson")(m,new Date(0))}
const rk=Q.find(q=>q.id==="b6").o;
const A=mk("Deeds",m=>{
  m.a.b1={v:"Always",r:false,n:"note A",f:""};      // same
  m.a.b2={v:"Always",r:false,n:"",f:""};           // diff
  m.a.b5={v:"Mostly",r:true,n:"",f:""};            // red
  m.a.b8={v:"Never okay",r:false,n:"",f:""};       // waiting (B blank)
  m.a.b6={v:rk.join("|"),r:false,n:"",f:""};       // rank diff
  m.a.b7={v:Q.find(q=>q.id==="b7").o.join("|"),r:false,n:"",f:""}; // rank same
  m.a.w1={v:"Indoors, in the hall",r:false,n:"",f:"Family does X"};
  m.rov.w1=true;
  m.t=[{a:"Chuppah location and style",l:"hall",p:"",o:"",r:true}];
});
const B=mk("Levi",m=>{
  m.a.b1={v:"Always",r:false,n:"",f:""};
  m.a.b2={v:"Usually",r:false,n:"",f:""};
  m.a.b5={v:"Mostly",r:false,n:"",f:""};
  m.a.b6={v:rk.slice().reverse().join("|"),r:false,n:"",f:""};
  m.a.b7={v:Q.find(q=>q.id==="b7").o.join("|"),r:false,n:"",f:"",u:true}; // unsure => waiting, not same
  m.t=[{a:"chuppah location and style ",l:"",p:"shul",o:"",r:false}];
});
A.extraField="ignored";A.questions.push({id:"zzz",answer:"x"});
(async()=>{
  assert(btn("Compare")&&$("#cfile")&&btn("Clear imports")&&btn("Use my current answers"),"UI present");
  btn("Compare").click();assert(!$("#cmp").hidden&&$("#form").hidden);
  // bad files
  await pick([file("bad.json","not json{")]);assert(/not a valid JSON/.test($("#cmsg").textContent),$("#cmsg").textContent);
  await pick([file("wrong.json",{hello:1})]);assert(/does not look like/.test($("#cmsg").textContent));
  await pick([file("arr.json","[1,2]")]);assert(/does not look like/.test($("#cmsg").textContent));
  assert.strictEqual(w.eval("sides.length"),0);
  // one at a time, then second
  await pick([file("a.json",A)]);assert.strictEqual(w.eval("sides.length"),1);
  await pick([file("b.json",B)]);assert.strictEqual(w.eval("sides.length"),2);
  await pick([file("c.json",B)]);assert(/Two people are already loaded/.test($("#cmsg").textContent));
  const out=$("#cout").textContent;
  const cnt=[...d.querySelectorAll(".cnt div")].map(x=>x.querySelector("b").textContent);
  const total=Q.length;
  // same: b1 ; diff: b2,b6 ; red: b5 ; waiting: all others (total-4, includes unsure b7); don't know yet: 1
  assert.deepStrictEqual(cnt,["1","2","1",String(total-4),"1"],cnt.join(","));
  assert(/Still open/.test(out)&&/I don't know yet/.test(d.getElementById("c-b7").textContent)&&/Waiting/.test(d.getElementById("c-b7").textContent));
  assert(/Don't know yet/.test(out));
  assert(/Deeds and Levi/.test(out));
  assert(/Things to talk through/.test(out));
  const tl=[...d.querySelectorAll("#cout .box")].find(b=>/Things to talk through/.test(b.textContent)&&b.querySelector("ol")).querySelector("ol").querySelectorAll("li");
  assert(/Red line/.test(tl[0].textContent)&&/Different/.test(tl[1].textContent),"red first");
  assert(d.querySelectorAll(".tp").length===3,"openers for red + 2 diffs");
  // rank as ordered list
  const b6=d.getElementById("c-b6");assert.strictEqual(b6.querySelectorAll("ol.ans").length,2);
  assert.strictEqual(b6.querySelector("ol.ans li").textContent,rk[0]);
  assert(d.getElementById("c-b1").textContent.includes("note A"));
  assert(d.getElementById("c-w1").textContent.includes("Family does X"));
  assert(/Wedding table/.test(out)&&/Our choice/.test(out)&&/shul/.test(out)&&/hall/.test(out),"table merged by aspect");
  // filters
  btn("Differences").click();assert.strictEqual(d.querySelectorAll("#cout .q").length,2);
  btn("Red lines").click();assert.strictEqual(d.querySelectorAll("#cout .q").length,1);
  btn("Don't know yet").click();assert.strictEqual(d.querySelectorAll("#cout .q").length,1);assert(d.getElementById("c-b7"));
  btn("Rov-starred").click();assert(d.getElementById("c-w1"));
  [...d.querySelectorAll("#cout .f")].find(b=>b.textContent==="All").click();assert.strictEqual(d.querySelectorAll("#cout .q").length,total+1);
  // rov list + print
  let copied="";Object.defineProperty(w.navigator,"clipboard",{value:{writeText:t=>{copied=t;return Promise.resolve()}},configurable:true});
  btn("Copy Rov list").click();await wait();
  assert(/Questions for the Rov/.test(copied)&&/Deeds: Indoors, in the hall/.test(copied)&&/Levi: \(no answer yet\)/.test(copied)&&/Wedding table: Chuppah/.test(copied),copied);
  btn("Print").click();assert(w.__printed);
  // clear
  btn("Clear imports").click();assert.strictEqual(w.eval("sides.length"),0);assert(!$("#cout .cnt"));
  // use my current answers
  btn("Questionnaire").click();
  d.querySelectorAll(".q")[0].querySelector(".opts .b").click();
  btn("Compare").click();btn("Use my current answers").click();
  assert.strictEqual(w.eval("sides.length"),1);btn("Use my current answers").click();assert(/already loaded/.test($("#cmsg").textContent));
  await pick([file("b.json",B)]);assert.strictEqual(w.eval("sides.length"),2);
  assert(/Me and Levi/.test($("#cout").textContent));
  // nothing stored from imports
  assert(!/Levi|Deeds/.test(JSON.stringify(Object.entries(w.localStorage))));
  assert.strictEqual(net,0,"no network");
  assert(!/api\.github|crypto\.subtle|Authorization|fetch\(|XMLHttpRequest|sendBeacon/.test(html));
  // export still there
  btn("Questionnaire").click();assert(btn("Export JSON")&&btn("Export CSV"));
  console.log("OK compare: counts",cnt.join("/"));
})().catch(e=>{console.error(e);process.exit(1)});


