/* Run: NODE_PATH=<folder containing node_modules/jsdom> node test/options.test.js */
const {JSDOM}=require("jsdom"),fs=require("fs"),path=require("path"),assert=require("assert");
const html=fs.readFileSync(path.join(__dirname,"..","src","app.html"),"utf8");
const dom=new JSDOM(html,{runScripts:"dangerously",url:"https://example.test/",pretendToBeVisual:true});
const w=dom.window,d=w.document,Q=w.eval("Q"),NS="Not sure, can't say yet";
assert.strictEqual(d.querySelectorAll("#form .q").length,Q.length,"all questions render");
Q.forEach(q=>{const o=q.o;assert.strictEqual(new Set(o).size,o.length,q.id+" duplicate options");
  assert(!o.includes("Let a rov guide us"),q.id+" old rov option");
  if(!q.rk)assert(o.includes(NS),q.id+" lacks Not sure");});
assert.strictEqual(Q.filter(q=>q.rk).length,2);
// old export mapping
const old=w.eval("buildJson")({name:"Old",a:{k2:{v:"Let a rov guide us"},w1:{v:"Let a rov guide us"},b1:{v:"Working on it"}},t:[],rov:{}},new Date(0));
const p=w.eval("parseExport")(old);
assert.strictEqual(p.a.k2.v,NS);assert.strictEqual(p.a.w1.v,NS);assert.strictEqual(p.a.b1.v,"Working on it");
const other=w.eval("parseExport")(w.eval("buildJson")({name:"New",a:{b1:{v:"Sometimes"},k2:{v:NS}},t:[],rov:{}},new Date(0)));
const c=w.eval("compareSides")(p,other);
assert.strictEqual(c.find(i=>i.q.id==="b1").status,"diff","obsolete text differs from new text");
assert.strictEqual(c.find(i=>i.q.id==="k2").status,"same","mapped old rov equals new NS");
// saved local state mapping
const s=w.eval("sanitize")({a:{k2:{v:"Let a rov guide us"}},t:[],rov:{}});assert.strictEqual(s.a.k2.v,NS);
// exports still work
const m={name:"X",a:{k2:{v:NS,r:true}},t:[],rov:{k2:true}};
assert(w.eval("buildCsv")(m).includes('"'+NS+'"'));
assert.strictEqual(w.eval("buildJson")(m).questions.find(q=>q.id==="k2").askRov,true);
console.log("OK options:",Q.length,"questions");
