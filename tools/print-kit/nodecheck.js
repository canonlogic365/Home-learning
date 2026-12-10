// Offline check of the Social Studies adapter for a hub file (no browser needed).
// Usage: node nodecheck.js <hub.html>
const fs=require('fs');const html=fs.readFileSync(process.argv[2],'utf8');
const m=html.indexOf('<script type="application/json" id="module-data">');const e=html.indexOf('</script>',m);
const d=JSON.parse(html.slice(html.indexOf('>',m)+1,e));const soc=d.social;const i=soc.indexOf('id="curriculum"');const j=soc.indexOf('>',i)+1;
const L=JSON.parse(soc.slice(j,soc.indexOf('</script>',j)));
global.window=global;global.document={readyState:'complete',getElementById:()=>null,createElement:()=>({innerHTML:'',querySelector:()=>null})};global.sessionStorage={getItem:()=>null,setItem:()=>{}};
require(__dirname+'/canon-print-kit.js');const P=window.CanonPrint;let bad=0;
L.forEach((l,k)=>{const A=P.adapters.social({eval:()=>l});const sh=A.practice();sh.code='T';
 const hs=[P.lessonHTML(A.lesson),P.practiceHTML(A.lesson,sh),P.keyHTML(A.lesson,sh)];const issues=[];
 if(sh.items.length<6)issues.push('few '+sh.items.length);
 sh.items.forEach(q=>{if(!q.choices.map(String).includes(String(q.answer)))issues.push('answer missing')});
 hs.forEach(h=>{if(/undefined|\[object|>null</.test(h))issues.push('bad text')});
 if(issues.length){bad++;console.log(l.id,issues.join(';'));}});
console.log('social lessons',L.length,'with issues',bad);
