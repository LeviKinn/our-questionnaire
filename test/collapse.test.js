/* Run: NODE_PATH=<folder containing node_modules/jsdom> node test/collapse.test.js */
const {JSDOM}=require("jsdom"),fs=require("fs"),path=require("path"),assert=require("assert");
const html=fs.readFileSync(path.join(__dirname,"..","src","app.html"),"utf8");
const wait=()=>new Promise(r=>setTimeout(r,30));
function open(store){
  const dom=new JSDOM(html,{runScripts:"dangerously",url:"https://example.test/",pretendToBeVisual:true,
    beforeParse(w){if(store)Object.keys(store).forEach(k=>w.localStorage.setItem(k,store[k]))}});
  return dom.window;
}
(async()=>{
  let w=open(),d=w.document;
  const $$=s=>[...d.querySelectorAll(s)],btn=t=>$$("button").find(b=>b.textContent.trim()===t);
  const Q=w.eval("Q"),secs=()=>$$("#form details.sec");
  assert.strictEqual(secs().length,6,"5 sections + wedding table");
  assert(secs().every(s=>!s.open),"form starts collapsed");
  assert.strictEqual($$("#form .q").length,Q.length,"all questions still render");
  const cnt=i=>secs()[i].querySelector(".sc").textContent;
  assert.strictEqual(cnt(0),"0 of 6 answered");assert.strictEqual(cnt(4),"0 of 27 answered");assert.strictEqual(cnt(5),"0 of 10 rows filled in");
  btn("Expand all").click();await wait();
  assert(secs().every(s=>s.open),"expand all");
  secs()[0].querySelector(".opts .b").click();
  assert.strictEqual(cnt(0),"1 of 6 answered");
  assert.strictEqual(JSON.parse(w.localStorage.getItem("oq_me_v1")).a.b1.v.length>0,true,"autosave");
  secs()[0].querySelectorAll(".q")[3].querySelector(".b").click();
  assert.strictEqual(cnt(0),"2 of 6 answered");
  const ti=secs()[5].querySelectorAll("input[type=text]")[1];ti.value="mine";ti.dispatchEvent(new w.Event("input"));
  assert.strictEqual(cnt(5),"1 of 10 rows filled in");
  // toggle one; nothing about the form is stored
  secs()[1].open=false;await wait();
  assert.strictEqual(w.localStorage.getItem("oq_sec_v1"),null,"form state not persisted");
  btn("Collapse all").click();await wait();assert(secs().every(s=>!s.open));
  // reopen the page: collapsed again, answers and counts restored
  w=open({oq_me_v1:w.localStorage.getItem("oq_me_v1")});d=w.document;
  assert(secs().every(s=>!s.open),"collapsed on every visit");assert.strictEqual(cnt(0),"2 of 6 answered");
  // within one visit, an opened section survives Erase re-render
  secs()[2].open=true;await wait();w.confirm=()=>true;btn("Erase everything on this device").click();
  assert.deepStrictEqual(secs().map(s=>s.open),[false,false,true,false,false,false]);
  // print opens everything, then restores
  w.dispatchEvent(new w.Event("beforeprint"));assert(secs().every(s=>s.open),"print expands all");
  w.dispatchEvent(new w.Event("afterprint"));assert.deepStrictEqual(secs().map(s=>s.open),[false,false,true,false,false,false]);  // compare tab
  w=open();d=w.document;
  const mk=(n,v)=>w.eval("buildJson")({name:n,a:{b1:{v}},t:[{a:"Seating",l:"x",p:"",o:"",r:false}],rov:{}},new Date(0));
  const pick=async arr=>{Object.defineProperty(d.querySelector("#cfile"),"files",{value:arr.map((o,i)=>new w.File([JSON.stringify(o)],"f"+i+".json")),configurable:true});d.querySelector("#cfile").dispatchEvent(new w.Event("change"));await wait();await wait()};
  btn("Compare").click();await pick([mk("A","Always"),mk("B","Always")]);
  const cs=()=>$$("#cout details.sec");assert.strictEqual(0,0);
  assert.strictEqual(cs().length,6,"5 groups + table");
  assert(/1 same/.test(cs()[0].querySelector("summary").textContent),"counts in header");
  assert(cs()[0].querySelector("summary .bar"),"bar in header");
  assert.strictEqual(cs()[5].querySelector(".sc").textContent,"1 row");
  btn("Collapse all").click();await wait();
  assert(cs().every(s=>!s.open));assert(/same/.test(cs()[0].querySelector("summary").textContent),"counts visible while collapsed");
  assert.strictEqual(secs().length,6);
  btn("All").click();assert(cs().every(s=>!s.open) ,"state kept on re-render");
  console.log("OK collapse");
})().catch(e=>{console.error(e);process.exit(1)});


