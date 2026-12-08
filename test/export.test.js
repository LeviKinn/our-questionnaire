/* Run: NODE_PATH=<folder containing node_modules/jsdom> node test/export.test.js */
const {JSDOM}=require("jsdom"),fs=require("fs"),path=require("path"),assert=require("assert");
const html=fs.readFileSync(path.join(__dirname,"..","src","app.html"),"utf8");
const dom=new JSDOM(html,{runScripts:"dangerously",url:"https://example.test/",pretendToBeVisual:true,
  beforeParse(w){w.__dl=[];w.URL.createObjectURL=b=>{w.__dl.push({blob:b});return"blob:x"};w.URL.revokeObjectURL=()=>{};
    w.HTMLAnchorElement.prototype.click=function(){w.__dl[w.__dl.length-1].name=this.download};
    w.fetch=()=>{throw new Error("no network allowed")}}});
const w=dom.window,d=w.document,$=s=>d.querySelector(s);
const btn=t=>[...d.querySelectorAll("button")].find(b=>b.textContent.trim().startsWith(t));
const txt=b=>new Promise(r=>{const f=new w.FileReader();f.onload=()=>r(f.result);f.readAsText(b)});
const type=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event("input",{bubbles:true}))};
(async()=>{
  assert(btn("Export JSON")&&btn("Export CSV"));
  type($("#form input[type=text]"),"Lévi, \"Q\"");
  // answer: q b1 option, red line, note with comma/quote/newline, star
  const q=d.querySelectorAll(".q")[0];
  q.querySelector(".opts .b").click();
  q.querySelector("input[type=checkbox]").click();
  type(q.querySelector("input[type=text]"),'wants "x", y');
  q.querySelector(".star").click();
  d.querySelectorAll(".q")[1].querySelector(".unk").click();
  assert(d.querySelectorAll(".q")[1].querySelector(".unk").classList.contains("on"));
  // rank question b6 saved as-is
  const rk=[...d.querySelectorAll(".q")].find(e=>e.textContent.includes("Conflict resolution, part 1"));
  [...rk.querySelectorAll(".b")].find(b=>b.textContent==="This order is right").click();
  // family field + wedding table
  const wq=[...d.querySelectorAll(".q")].find(e=>e.querySelector("textarea"));
  type(wq.querySelector("textarea"),"Hebrew: שלום, \"fam\"\nline2");
  const row=d.querySelector(".tbl tr:nth-child(2)");type(row.querySelectorAll("input[type=text]")[3],"our, choice");row.querySelector("input[type=checkbox]").click();
  btn("Export JSON").click();btn("Export CSV").click();
  assert.strictEqual(w.__dl.length,2);
  assert.strictEqual(w.__dl[0].name,"answers-L_vi_Q_.json");assert.strictEqual(w.__dl[1].name,"answers-L_vi_Q_.csv");
  const j=JSON.parse(await txt(w.__dl[0].blob));
  assert.strictEqual(j.name,'Lévi, "Q"');assert(!isNaN(Date.parse(j.date)));
  assert.strictEqual(j.questions.length,w.eval("Q.length"));
  const a=j.questions[0];
  assert.strictEqual(a.id,"b1");assert.strictEqual(a.answer,"Always");assert.strictEqual(a.redLine,true);assert.strictEqual(a.askRov,true);
  assert.strictEqual(a.note,'wants "x", y');assert(a.question&&a.section);
  assert.strictEqual(j.questions[1].unsure,true);assert.strictEqual(a.unsure,false);
  assert(j.questions.find(x=>x.id==="b6").answer.includes(" > "));
  assert.strictEqual(j.questions.find(x=>x.id==="w1").familyNote,'Hebrew: שלום, "fam"\nline2');
  assert.strictEqual(j.weddingTable[0].ourChoice,"our, choice");assert.strictEqual(j.weddingTable[0].askRov,true);
  const raw=Buffer.from(await new Promise(r=>{const f=new w.FileReader();f.onload=()=>r(f.result);f.readAsArrayBuffer(w.__dl[1].blob)}));
  assert.deepStrictEqual([...raw.subarray(0,3)],[0xEF,0xBB,0xBF],"UTF-8 BOM");
  const c="\uFEFF"+await txt(w.__dl[1].blob);
  assert.strictEqual(c.charCodeAt(0),0xFEFF);
  // small RFC4180 parser
  const rows=[];let r=[],f="",qt=false,s=c.slice(1);
  for(let i=0;i<s.length;i++){const ch=s[i];
    if(qt){if(ch==='"'){if(s[i+1]==='"'){f+='"';i++}else qt=false}else f+=ch}
    else if(ch==='"')qt=true;else if(ch===","){r.push(f);f=""}else if(ch==="\r"){}else if(ch==="\n"){r.push(f);rows.push(r);r=[];f=""}else f+=ch}
  assert.deepStrictEqual(rows[0],["section","id","question","answer","red line","note","ask the Rov","family note","I don't know yet"]);
  const n=j.questions.length;
  assert.deepStrictEqual(rows[1].slice(1),["b1",a.question,"Always","yes",'wants "x", y',"yes","","no"]);
  assert(rows.slice(1,n+1).every(x=>x.length===9),"every question row has 9 cells");
  assert.strictEqual(rows.find(x=>x[1]==="b2")[8],"yes");
  const w1=rows.find(x=>x[1]==="w1");assert.strictEqual(w1[7],'Hebrew: שלום, "fam"\nline2');
  const wi=rows.findIndex(x=>x[0].startsWith("Wedding table"));assert(wi===n+2);
  assert.deepStrictEqual(rows[wi+2],[j.weddingTable[0].aspect,"","","our, choice","yes"]);
  assert(!/api\.github|crypto\.subtle|Authorization/.test(html));
  console.log("OK: json + csv exports, questions:",n,"csv rows:",rows.length);
})().catch(e=>{console.error(e);process.exit(1)});
