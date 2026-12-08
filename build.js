/* Build the locked index.html from the plain app.
   Usage:  OQ_PASS=<password> node build.js [source.html] [output.html]
   Default source: src/app.html (local only, never committed). Default output: index.html.
   The password is read from the OQ_PASS environment variable only. It is never written anywhere. */
const crypto=require("crypto"),fs=require("fs"),path=require("path");
const pass=process.env.OQ_PASS;
if(!pass){console.error("Set the OQ_PASS environment variable to the password, then run node build.js");process.exit(1)}
const src=process.argv[2]||path.join(__dirname,"src","app.html");
const out=process.argv[3]||path.join(__dirname,"index.html");
if(!fs.existsSync(src)){console.error("Source not found: "+src+" (src/app.html is kept locally and is not in git)");process.exit(1)}
const ITER=600000;
const salt=crypto.randomBytes(16),iv=crypto.randomBytes(12);
const key=crypto.pbkdf2Sync(pass,salt,ITER,32,"sha256");
const c=crypto.createCipheriv("aes-256-gcm",key,iv);
const ct=Buffer.concat([c.update(fs.readFileSync(src)),c.final(),c.getAuthTag()]); // WebCrypto expects ciphertext||tag
const data=JSON.stringify({v:1,i:ITER,s:salt.toString("base64"),iv:iv.toString("base64"),c:ct.toString("base64")});

const LOCK=`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<title>Private</title>
<style>
:root{--bg:#fbf8f3;--card:#fff;--text:#2a2622;--muted:#6f675e;--line:#e3dcd0;--accent:#2f5d8a;--red:#b3261e}
@media (prefers-color-scheme:dark){:root{--bg:#1b1a18;--card:#252320;--text:#eee8df;--muted:#a79f94;--line:#3a3631;--accent:#7fb0e0;--red:#ff8a80;color-scheme:dark}}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--bg);color:var(--text);font:16px/1.5 Georgia,"Times New Roman",serif;padding:16px;box-sizing:border-box}
form{width:100%;max-width:340px;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:20px}
h1{font-size:1.4rem;margin:0 0 12px}
label{display:block;color:var(--muted);font-size:.9rem;margin-bottom:4px}
input,button{font:inherit;box-sizing:border-box;width:100%;border-radius:8px;padding:10px}
input{border:1px solid var(--line);background:transparent;color:var(--text)}
button{margin-top:12px;border:1px solid var(--accent);background:var(--accent);color:#fff;cursor:pointer}
button:disabled{opacity:.6}
#m{min-height:1.5em;margin:10px 0 0;font-size:.9rem;color:var(--red)}
</style>
</head>
<body>
<form id="f">
<h1>Private</h1>
<label for="p">Password</label>
<input id="p" type="password" autocomplete="current-password" autofocus>
<button id="b" type="submit">Unlock</button>
<p id="m" role="status"></p>
</form>
<script id="d" type="application/json">__DATA__</script>
<script>
(function(){
"use strict";
var D=JSON.parse(document.getElementById("d").textContent),f=document.getElementById("f"),p=document.getElementById("p"),b=document.getElementById("b"),m=document.getElementById("m");
function u8(s){var r=atob(s),a=new Uint8Array(r.length);for(var i=0;i<r.length;i++)a[i]=r.charCodeAt(i);return a}
f.addEventListener("submit",function(e){
  e.preventDefault();
  var pw=p.value;if(!pw)return;
  var s=window.crypto&&window.crypto.subtle;
  if(!s){m.textContent="This browser cannot unlock the page here. Open it over https in a current browser.";return}
  b.disabled=true;m.style.color="";m.textContent="Unlocking…";
  s.importKey("raw",new TextEncoder().encode(pw),"PBKDF2",false,["deriveKey"]).then(function(k0){
    return s.deriveKey({name:"PBKDF2",salt:u8(D.s),iterations:D.i,hash:"SHA-256"},k0,{name:"AES-GCM",length:256},false,["decrypt"])
  }).then(function(k){
    return s.decrypt({name:"AES-GCM",iv:u8(D.iv)},k,u8(D.c))
  }).then(function(pt){
    var html=new TextDecoder().decode(pt);pw=null;
    document.open();document.write(html);document.close();
  },function(){
    b.disabled=false;p.value="";pw=null;m.style.color="var(--red)";m.textContent="That password did not work. Please try again.";p.focus();
  });
});
})();
</script>
</body>
</html>
`;
fs.writeFileSync(out,LOCK.replace("__DATA__",()=>data));
console.log("Wrote "+out+" ("+Math.round(fs.statSync(out).size/1024)+" KB, PBKDF2-SHA256 x"+ITER+", AES-256-GCM)");
