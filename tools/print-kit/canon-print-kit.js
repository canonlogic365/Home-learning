/* Canon Print Kit v1.0
   Printable lessons and fresh practice sheets for the Home Learning Canon hub.
   - Print lesson: the full lesson as a black-and-white handout.
   - Print practice: new problems every time, from the lesson's own generators / question pools.
   - Answer key: matches the last practice sheet printed for that lesson (same sheet code).
   Every sheet has a Name / Date line. No colour is needed to read any sheet.
   The kit only reads lesson data. It never writes learner progress. */
(function(){
'use strict';
if(window.CanonPrint)return;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=(xs,rng=Math.random)=>{const a=[...xs];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const uniqBy=(xs,f)=>{const seen=new Set();return xs.filter(x=>{const k=f(x);if(seen.has(k))return false;seen.add(k);return true;});};
const LETTERS='ABCDEFGH';
const code4=()=>{const c='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<4;i++)s+=c[Math.floor(Math.random()*c.length)];return s;};
const arr=x=>Array.isArray(x)?x:(x==null?[]:[x]);
const str=x=>x==null?'':(typeof x==='string'?x:Array.isArray(x)?x.join(' '):String(x));

/* ---------- normalisers ---------- */
// any multiple-choice shape -> {q, answer, choices[], why}
function mcq(x){
  if(!x)return null;
  if(Array.isArray(x)){ // social: [question, answer, distractor, distractor, why]
    if(x.length<3)return null;
    const why=x.length>=5?x[x.length-1]:'';const ds=x.slice(2,x.length>=5?-1:undefined);
    return {q:x[0],answer:x[1],choices:shuffle([x[1],...ds]),why};
  }
  const q=x.prompt??x.q??x.question;if(!q)return null;
  const ans=x.answer;const ds=arr(x.distractors??x.wrong);
  if(ds.length)return {q,answer:ans,choices:shuffle([ans,...ds]),why:x.explanation??x.why??'',passages:x.passages};
  if(Array.isArray(x.choices)&&x.choices.length)return {q,answer:ans,choices:shuffle(x.choices),why:x.explanation??x.why??''};
  return {q,answer:ans,choices:null,why:x.explanation??x.why??''};
}

/* ---------- pictures (pure black outline, counts come straight from the model) ---------- */
function svgWrap(w,h,body,label,kind,count){
  return `<svg class="cp-pic" data-kind="${kind}" data-count="${count}" viewBox="0 0 ${w} ${h}" width="${Math.min(w,460)}" height="${Math.round(h*Math.min(w,460)/w)}" role="img" aria-label="${esc(label)}">${body}</svg>`;
}
const counter=(x,y,r)=>`<circle class="cp-c" cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#000" stroke-width="1.6"/>`;
function picture(model){
  if(!model||typeof model!=='object')return '';
  const a=+model.groups,b=+model.per_group,kind=model.kind;
  if(!(a>=0)||!(b>=0))return '';
  const t=a*b;
  if(kind==='groups'&&a>=1&&a<=10&&b<=10){
    const per=5,R=34,cols=Math.min(a,per),rows=Math.ceil(a/per),W=cols*(2*R+12)+8,H=rows*(2*R+12)+8;let body='';
    for(let g=0;g<a;g++){const cx=8+R+(g%per)*(2*R+12),cy=8+R+Math.floor(g/per)*(2*R+12);
      body+=`<circle class="cp-g" cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#000" stroke-width="2"/>`;
      const k=Math.ceil(Math.sqrt(b||1)),s=(2*R*0.62)/Math.max(k,1);
      for(let i=0;i<b;i++){const ix=i%k,iy=Math.floor(i/k),rr=Math.ceil(b/k);body+=counter(cx-(k-1)*s/2+ix*s,cy-(rr-1)*s/2+iy*s,Math.min(5,s*0.36));}}
    return svgWrap(W,H,body,`${a} groups with ${b} in each group`,'groups',t);
  }
  if(kind==='array'&&a>=1&&a<=10&&b>=1&&b<=10){
    const s=20,W=b*s+12,H=a*s+12;let body='';for(let r=0;r<a;r++)for(let c=0;c<b;c++)body+=counter(6+s/2+c*s,6+s/2+r*s,7);
    return svgWrap(W,H,body,`${a} rows of ${b}`,'array',t);
  }
  if(kind==='area'&&a>=1&&a<=10&&b>=1&&b<=10){
    const s=20,W=b*s+12,H=a*s+12;let body='';for(let r=0;r<a;r++)for(let c=0;c<b;c++)body+=`<rect class="cp-c" x="${6+c*s}" y="${6+r*s}" width="${s}" height="${s}" fill="none" stroke="#000" stroke-width="1.4"/>`;
    return svgWrap(W,H,body,`${a} by ${b} rectangle of unit squares`,'area',t);
  }
  if(kind==='share'&&a>=1&&a<=10&&t<=60){
    // all t counters to share, then a empty circles to share them into
    const s=20,per=10,rowsC=Math.max(1,Math.ceil(t/per)),R=26,W=Math.max(per*s,Math.min(a,5)*(2*R+10))+16,top=rowsC*s+18;
    let body='';for(let i=0;i<t;i++)body+=counter(8+s/2+(i%per)*s,8+s/2+Math.floor(i/per)*s,7);
    for(let g=0;g<a;g++){const cx=8+R+(g%5)*(2*R+10),cy=top+R+Math.floor(g/5)*(2*R+10);body+=`<circle class="cp-g" cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#000" stroke-width="2" stroke-dasharray="5 4"/>`;}
    const H=top+Math.ceil(a/5)*(2*R+10)+6;
    return svgWrap(W,H,body,`${t} counters to share into ${a} groups`,'share',t);
  }
  return '';
}

/* ---------- adapters: read the lesson the learner has open ---------- */
function peek(w,expr){try{return w.eval(`(()=>{try{return ${expr}}catch(e){return undefined}})()`);}catch(e){return undefined;}}
const ADAPTERS={
  math(w){
    const D=peek(w,'DATA'),U=w.ULE;if(!D||!D.standard)return null;
    const st=D.standard,c=(arr(D.activities).find(a=>a.type==='lesson')||{}).content||{};
    const lesson={subject:'Math',title:c.title||st.title,code:st.code,objective:st.student_objective,blocks:[
      {h:'Words to know',list:arr(st.vocabulary)},
      {h:'Picture it',p:[c.analogy]},
      {h:'How it works',p:[c.classroom_explanation]},
      c.guided_example&&{h:'Try it together',p:[c.guided_example.prompt],answerNote:c.guided_example.answer},
      {h:'Your turn',work:arr(c.independent_practice).map(x=>x.prompt)},
      {h:'Quick check',work:arr(c.quick_check).map(x=>x.prompt)},
      {h:'For the grown-up',grown:[c.parent_coaching_notes]}
    ].filter(Boolean)};
    function practice(){
      let pool=[];
      for(const a of arr(D.activities)){if(a.type!=='flashcards'||a.scope!=='core')continue;
        try{const p=U.pool({...a.content,standard_id:a.content.standard_id||st.id});pool.push(...p.map(x=>({q:x.prompt,answer:x.answer,model:x.model})));}catch(e){}}
      pool=uniqBy(shuffle(pool),x=>x.q);
      // at most 4 pictures per sheet, using friendly sizes (2 to 6), so a sheet stays about 2 pages
      const nice=x=>x.model&&x.model.groups>=2&&x.model.groups<=6&&x.model.per_group>=2&&x.model.per_group<=6&&picture(x.model);
      const pics=pool.filter(nice).slice(0,4),rest=pool.filter(x=>!pics.includes(x)).slice(0,12-pics.length);
      const items=shuffle([...pics.map(x=>({...x,pic:picture(x.model)})),...rest.map(x=>({...x,pic:''}))]).map(x=>({q:x.q,answer:x.answer,choices:null,pic:x.pic}));
      const bank=arr(D.diagnostic_bank),cats=[...new Set(bank.map(b=>b.category))];
      const mc=shuffle(cats).slice(0,4).map(cat=>mcq(shuffle(bank.filter(b=>b.category===cat))[0])).filter(Boolean);
      return {items:[...items,...mc],writing:null};
    }
    return {lesson,practice};
  },
  science(w){
    const M=peek(w,'M');if(!M||!M.title)return null;
    const lesson={subject:'Science',title:M.title,code:M.code,objective:M.official,blocks:[
      {h:'Picture it',p:[M.kid]},
      {h:'How your teacher says it',p:[M.teacher]},
      {h:'The pattern',p:[M.pattern]},
      {h:'Words to know',pairs:arr(M.vocab).map(v=>[v.term,v.meaning])},
      M.prediction&&{h:'Predict first',mc:[{q:M.prediction.prompt,choices:arr(M.prediction.choices)}]},
      {h:'Question decoder',p:[M.decoder]},
      {h:'Investigate',p:[M.lab]},
      {h:'Remember it',list:arr(M.mnemonics).map(m=>`${m.phrase}${m.use?' ('+m.use+')':''}`)},
      {h:'Explain out loud',work:[M.oral]},
      {h:'For the grown-up',grown:[M.parent,M.listen&&('Listen for: '+M.listen)]}
    ].filter(Boolean)};
    function practice(){
      const pool=uniqBy([...arr(M.practice_pool),...arr(M.practice),...arr(M.quick),...arr(M.bank)].map(mcq).filter(x=>x&&x.choices),x=>x.q);
      return {items:shuffle(pool).slice(0,10),writing:M.oral?{q:M.oral,lines:4}:null};
    }
    return {lesson,practice};
  },
  literacy(w){
    const l=peek(w,'lesson'),C=peek(w,'CURRICULUM');if(!l||!l.title)return null;
    const P=(C&&C.passages)||{};const pas=id=>P[id]?{title:P[id].title,genre:P[id].genre,sentences:arr(P[id].sentences)}:null;
    const pn=l.parentNotes&&typeof l.parentNotes==='object'?Object.values(l.parentNotes):[l.parentNotes||l.coach];
    const lesson={subject:'Reading & Writing',title:l.title,code:arr(l.teks).join(', '),objective:l.goal,passages:arr(l.teach).map(pas).filter(Boolean),blocks:[
      {h:'Picture it',p:[l.kid]},
      {h:'How your teacher says it',p:[l.teacher]},
      {h:'Steps to follow',list:arr(l.pattern)},
      {h:'Questions to ask yourself',list:arr(l.decoder)},
      {h:'Words to know',pairs:Object.entries(l.vocab||{})},
      {h:'Remember it',list:arr(l.mnemonics).map(m=>m.trick||m.phrase).concat(l.say?[]:[]).filter(Boolean)},
      l.recall&&{h:'Think about it',work:[l.recall]},
      l.write&&{h:'Write about it',work:[l.write],lines:5},
      {h:'For the grown-up',grown:pn}
    ].filter(Boolean)};
    function practice(){
      const pool=shuffle([...arr(l.guided),...arr(l.quick),...arr(l.quest)]).map(x=>({...mcq(x),pids:arr(x.passages)})).filter(x=>x.q&&x.choices);
      // keep the reading short: as few passages as possible while still giving at least 6 questions
      let used,pick;
      for(const cap of [3,4,5,99]){used=new Set();pick=[];
        for(const x of pool){const add=x.pids.filter(p=>!used.has(p));if(used.size+add.length>cap)continue;add.forEach(p=>used.add(p));pick.push(x);if(pick.length>=8)break;}
        if(pick.length>=6)break;}
      const order=[...used];
      const items=pick.sort((a,b)=>Math.min(...a.pids.map(p=>order.indexOf(p)))-Math.min(...b.pids.map(p=>order.indexOf(p)))).map(x=>({...x,read:x.pids.map(p=>P[p]?.title).filter(Boolean)}));
      return {passages:order.map(pas).filter(Boolean),items,writing:l.write?{q:l.write,lines:6}:null};
    }
    return {lesson,practice};
  },
  library(w){
    const H=w.__canonLib;const s=H&&H.skill();if(!s||!s.lesson)return null;
    const L=s.lesson,E=H.engine,grade=String(s.standard_id||'').includes('G04')?4:3;
    const subj=/\.SCI\./.test(s.standard_id)?'Science':/\.ELA/.test(s.standard_id)?'Reading & Writing':'Math';
    const pairs=x=>arr(x).map(v=>Array.isArray(v)?v:[v.term||v.word,v.meaning||v.def]);
    const dec=L.decoder;const texts=arr(L.flow).flatMap(f=>arr(f.texts)).filter(t=>t&&t.title&&arr(t.sents||t.sentences).length);
    const lesson={subject:subj,grade,title:L.topic||s.title,code:s.code,objective:s.student_objective,
      passages:uniqBy(texts,t=>t.title).slice(0,3).map(t=>({title:t.title,sentences:arr(t.sents||t.sentences)})),blocks:[
      {h:'Words to know',pairs:pairs(L.vocab)},
      {h:'Picture it',p:[L.kid]},
      {h:'How your teacher says it',p:[L.teacher]},
      {h:'The pattern',list:arr(L.pattern)},
      dec&&{h:'Question decoder',pairs:dec.words?dec.words:[],p:[dec.tip||(typeof dec==='string'?dec:'')]},
      {h:'Your turn',work:arr(L.practice).map(x=>x.prompt||x)},
      {h:'Quick check',work:arr(L.quick_check).map(x=>x.prompt||x)},
      {h:'For the grown-up',grown:[L.parent]}
    ].filter(Boolean)};
    const SEEN=/^\s*look at|this one|picture-phase|shaded wedge|in the picture|shown below|shown above/i;
    function practice(){
      let pool=[];
      for(const o of arr(s.ops)){try{pool.push(...E.pool({generator:o.generator,factor_min:0,factor_max:10,round_size:20}));}catch(e){}}
      pool=uniqBy(shuffle(pool.filter(q=>q&&q.prompt&&!SEEN.test(q.prompt))),q=>q.prompt);
      const model=q=>q.visual&&q.visual.type==='array'&&q.visual.rows>=2&&q.visual.rows<=6&&q.visual.cols>=2&&q.visual.cols<=6?{groups:q.visual.rows,per_group:q.visual.cols,kind:'array'}:null;
      const pics=pool.filter(model).slice(0,3),rest=pool.filter(q=>!pics.includes(q)).slice(0,12-pics.length);
      const toItem=q=>{const it=q.choices&&q.choices.length?{q:q.prompt,answer:q.answer,choices:shuffle(q.choices),why:q.visual&&q.visual.full||''}:{q:q.prompt,answer:q.answer,choices:null,why:q.visual&&q.visual.full||''};
        if(pics.includes(q))it.pic=picture(model(q));return it;};
      const items=shuffle([...pics,...rest]).map(toItem);
      const bank=arr(s.bank),cats=[...new Set(bank.map(b=>b.category))];
      const mc=shuffle(cats).slice(0,4).map(cat=>mcq(shuffle(bank.filter(b=>b.category===cat))[0])).filter(x=>x&&!SEEN.test(x.q));
      return {items:[...items,...mc],writing:null,thin:pool.length<10};
    }
    return {lesson,practice};
  },
  social(w){
    const l=peek(w,'L[current]');if(!l||!l.title)return null;
    const lesson={subject:'Social Studies',title:l.title,code:str(l.teks),objective:l.formal,blocks:[
      {h:'Picture it',p:[l.analogy]},
      {h:'Words to know',pairs:arr(l.vocab).map(v=>Array.isArray(v)?v:[v.term,v.meaning])},
      {h:'Example',p:[l.example]},
      l.workedSteps&&{h:'Step by step',list:arr(l.workedSteps).map(x=>x&&typeof x==='object'?Object.values(x).filter(v=>typeof v==='string').join(' : '):x)},
      l.recall&&{h:'Remember',work:[typeof l.recall==='object'?str(l.recall.prompt||l.recall.q||Object.values(l.recall)[0]):l.recall],lines:2},
      l.pred&&{h:'Predict first',work:[l.pred]},
      l.teach&&{h:'Teach it back',work:[l.teach],lines:4},
      l.enrich&&{h:'Go further',work:[l.enrich],lines:3},
      {h:'For the grown-up',grown:[l.coach]}
    ].filter(Boolean)};
    function practice(){
      const pr=arr(l.practice);const prItems=pr.length&&!Array.isArray(pr[0])&&typeof pr[0]==='string'?[pr]:pr;
      const pool=uniqBy([...prItems,...arr(l.quick),...arr(l.quest)].map(mcq).filter(x=>x&&x.choices),x=>x.q);
      const extra=[l.teach,l.enrich,l.accel].filter(Boolean);
      return {items:shuffle(pool).slice(0,10),writing:extra.length?{q:shuffle(extra)[0],lines:5}:null,thin:pool.length<8};
    }
    return {lesson,practice};
  }
};

/* ---------- sheet builder ---------- */
const CSS=`
#cp-sheet{display:none}
@media print{
  @page{size:auto;margin:0.55in 0.6in}
  html,body{background:#fff!important}
  body.cp-printing>*:not(#cp-sheet){display:none!important}
  body.cp-printing #cp-sheet{display:block!important}
}
#cp-sheet,#cp-sheet *{color:#000!important;background:#fff!important;box-shadow:none!important;text-shadow:none!important;-webkit-print-color-adjust:economy;print-color-adjust:economy}
#cp-sheet{font:12.5pt/1.45 "Segoe UI",Arial,Helvetica,sans-serif;max-width:7.3in;margin:0 auto}
#cp-sheet .cp-page{break-after:page;page-break-after:always}
#cp-sheet .cp-page:last-child{break-after:auto;page-break-after:auto}
#cp-sheet .cp-nd{display:flex;gap:24px;font-weight:700;margin:0 0 10px}
#cp-sheet .cp-nd span{flex:1;border-bottom:1.5px solid #000;padding-bottom:2px}
#cp-sheet .cp-nd span.cp-d{flex:0 0 2.2in}
#cp-sheet .cp-meta{font-size:9.5pt;letter-spacing:.04em;text-transform:uppercase;border-bottom:2px solid #000;padding-bottom:3px;display:flex;justify-content:space-between;gap:10px}
#cp-sheet h1{font-size:19pt;margin:8px 0 2px;line-height:1.2}
#cp-sheet .cp-obj{font-style:italic;margin:0 0 8px}
#cp-sheet h2{font-size:13.5pt;margin:14px 0 4px;border-bottom:1px solid #000;break-after:avoid;page-break-after:avoid}
#cp-sheet p{margin:4px 0}
#cp-sheet table.cp-voc{border-collapse:collapse;width:100%;font-size:11.5pt}
#cp-sheet table.cp-voc td{border:1px solid #000;padding:4px 7px;vertical-align:top}
#cp-sheet table.cp-voc td:first-child{font-weight:700;width:30%}
#cp-sheet .cp-q{break-inside:avoid;page-break-inside:avoid;margin:10px 0 12px}
#cp-sheet .cp-q b.cp-n{display:inline-block;min-width:1.6em}
#cp-sheet .cp-ch{list-style:none;padding:0;margin:4px 0 0 1.6em;display:grid;grid-template-columns:1fr 1fr;gap:3px 18px}
#cp-sheet .cp-ch li::before{content:"○ ";font-size:12pt}
#cp-sheet .cp-ch.cp-long{grid-template-columns:1fr}
#cp-sheet .cp-blank{display:inline-block;min-width:1.6in;border-bottom:1.5px solid #000;margin-left:.4em;height:1.1em;vertical-align:bottom}
#cp-sheet .cp-line{border-bottom:1px solid #000;height:.36in}
#cp-sheet .cp-work{border:1px dashed #000;min-height:.75in;margin-top:4px}
#cp-sheet .cp-pic{display:block;margin:6px 0 4px 1.6em;max-width:90%;height:auto}
#cp-sheet .cp-grown{border:1.5px dashed #000;padding:6px 10px;margin-top:6px;break-inside:avoid;page-break-inside:avoid}
#cp-sheet .cp-passage{border:1.5px solid #000;padding:6px 10px;margin:8px 0;break-inside:avoid;page-break-inside:avoid}
#cp-sheet .cp-passage h3{margin:0 0 3px;font-size:12.5pt}
#cp-sheet .cp-passage ol{margin:0;padding-left:1.7em}
#cp-sheet .cp-read{font-size:10.5pt;font-style:italic}
#cp-sheet .cp-key td{border:1px solid #000;padding:4px 7px;vertical-align:top}
#cp-sheet .cp-key{border-collapse:collapse;width:100%;font-size:11.5pt}
#cp-sheet .cp-foot{margin-top:14px;font-size:9pt;border-top:1px solid #000;padding-top:3px}
#cp-sheet .cp-ans{font-size:10.5pt;margin-left:1.6em}
`;
function header(kind,doc,code){
  return `<div class="cp-nd"><span>Name:</span><span class="cp-d">Date:</span></div>
  <div class="cp-meta"><span>Grade ${esc(doc.grade||3)} · ${esc(doc.subject)}${doc.code?' · TEKS '+esc(doc.code):''}</span><span>${esc(kind)}${code?' · Sheet '+esc(code):''}</span></div>
  <h1>${esc(doc.title)}</h1>${doc.objective?`<p class="cp-obj">${esc(doc.objective)}</p>`:''}`;
}
const lines=n=>Array.from({length:n},()=>'<div class="cp-line"></div>').join('');
function passageHTML(p){return `<div class="cp-passage"><h3>${esc(p.title)}${p.genre?` <small>(${esc(p.genre)})</small>`:''}</h3><ol>${p.sentences.map(s=>`<li>${esc(s)}</li>`).join('')}</ol></div>`;}
function choicesHTML(ch){const long=ch.some(c=>String(c).length>28);return `<ol class="cp-ch${long?' cp-long':''}">${ch.map((c,i)=>`<li>${LETTERS[i]}. ${esc(c)}</li>`).join('')}</ol>`;}
function lessonHTML(doc){
  let h=`<section class="cp-page">${header('Lesson',doc)}`;
  if(doc.passages&&doc.passages.length)h+=`<h2>Read</h2>${doc.passages.map(passageHTML).join('')}`;
  for(const b of doc.blocks){
    const ps=arr(b.p).filter(Boolean),ls=arr(b.list).filter(Boolean),pairs=arr(b.pairs).filter(x=>x&&x[0]),work=arr(b.work).filter(Boolean),grown=arr(b.grown).filter(Boolean),mc=arr(b.mc);
    if(!ps.length&&!ls.length&&!pairs.length&&!work.length&&!grown.length&&!mc.length)continue;
    h+=`<h2>${esc(b.h)}</h2>`;
    ps.forEach(p=>h+=`<p>${esc(str(p))}</p>`);
    if(b.answerNote)h+=`<p class="cp-ans"><i>Check:</i> ${esc(b.answerNote)}</p>`;
    if(ls.length)h+=`<ul>${ls.map(x=>`<li>${esc(str(x))}</li>`).join('')}</ul>`;
    if(pairs.length)h+=`<table class="cp-voc">${pairs.map(([t,m])=>`<tr><td>${esc(t)}</td><td>${esc(m)}</td></tr>`).join('')}</table>`;
    mc.forEach(q=>h+=`<div class="cp-q">${esc(q.q)}${choicesHTML(q.choices)}</div>`);
    work.forEach((w,i)=>h+=`<div class="cp-q"><b class="cp-n">${work.length>1?(i+1)+'.':''}</b>${esc(str(w))}${b.lines?lines(b.lines):'<div class="cp-work"></div>'}</div>`);
    if(grown.length)h+=`<div class="cp-grown">${grown.map(g=>`<p>${esc(str(g))}</p>`).join('')}</div>`;
  }
  return h+`<div class="cp-foot">Home Learning Canon · printed lesson</div></section>`;
}
function practiceHTML(doc,sheet){
  let h=`<section class="cp-page">${header('Practice',doc,sheet.code)}`;
  if(sheet.thin)h+=`<p class="cp-read">This lesson has a small question bank, so the questions and choices are reshuffled each time.</p>`;
  if(sheet.passages&&sheet.passages.length)h+=`<h2>Read first</h2>${sheet.passages.map(passageHTML).join('')}<h2>Answer</h2>`;
  sheet.items.forEach((q,i)=>{
    h+=`<div class="cp-q"><b class="cp-n">${i+1}.</b>${esc(str(q.q))}`;
    if(q.read&&q.read.length)h+=` <span class="cp-read">(Use: ${esc(q.read.join(', '))})</span>`;
    if(q.pic)h+=q.pic;
    h+=q.choices?choicesHTML(q.choices):`<div style="margin-left:1.6em">Answer:<span class="cp-blank"></span></div>${q.pic?'':''}`;
    h+=`</div>`;
  });
  if(sheet.writing)h+=`<div class="cp-q"><b class="cp-n">${sheet.items.length+1}.</b>${esc(str(sheet.writing.q))}${lines(sheet.writing.lines||5)}</div>`;
  return h+`<div class="cp-foot">Home Learning Canon · practice sheet ${esc(sheet.code)} · answer key prints separately</div></section>`;
}
function keyHTML(doc,sheet){
  let h=`<section class="cp-page">${header('Answer key',doc,sheet.code)}<table class="cp-key"><tbody>`;
  sheet.items.forEach((q,i)=>{
    const letter=q.choices?LETTERS[q.choices.findIndex(c=>String(c)===String(q.answer))]+'. ':'';
    h+=`<tr><td style="width:2.4em"><b>${i+1}</b></td><td><b>${esc(letter)}${esc(str(q.answer))}</b>${q.why?`<br><span class="cp-read">${esc(q.why)}</span>`:''}</td></tr>`;
  });
  if(sheet.writing)h+=`<tr><td><b>${sheet.items.length+1}</b></td><td>Open answer. Look for a clear idea, a detail from the lesson, and a reason.</td></tr>`;
  return h+`</tbody></table><div class="cp-foot">Answer key for sheet ${esc(sheet.code)} only. A new practice sheet has new answers.</div></section>`;
}

/* ---------- printing (in place: no pop-ups, works offline and in Safari) ---------- */
function ensureStyle(doc){if(!doc.getElementById('cp-style')){const s=doc.createElement('style');s.id='cp-style';s.textContent=CSS;doc.head.appendChild(s);}}
function printHTML(html,title){
  const d=document;ensureStyle(d);
  let el=d.getElementById('cp-sheet');if(el)el.remove();
  el=d.createElement('div');el.id='cp-sheet';el.innerHTML=html;d.body.appendChild(el);
  const oldTitle=d.title;d.title=title;d.body.classList.add('cp-printing');
  let done=false;const cleanup=()=>{if(done)return;done=true;d.body.classList.remove('cp-printing');d.title=oldTitle;};
  window.addEventListener('afterprint',cleanup,{once:true});
  setTimeout(()=>{try{window.print();}finally{setTimeout(cleanup,800);}},60);
}

/* ---------- state: last sheet per lesson, so the key always matches ---------- */
const lastSheets={};
const KEY='canon_print_last_v1';
try{Object.assign(lastSheets,JSON.parse(sessionStorage.getItem(KEY)||'{}'));}catch(e){}
function remember(id,v){lastSheets[id]=v;try{sessionStorage.setItem(KEY,JSON.stringify(lastSheets));}catch(e){}}

function build(source){
  const a=source&&ADAPTERS[source.kind]&&ADAPTERS[source.kind](source.win);
  if(!a)return null;const id=`${source.kind}:${a.lesson.code}:${a.lesson.title}`;return {...a,id};
}
const fname=(doc,kind)=>`${doc.title} - ${kind}`.replace(/[\\/:*?"<>|]+/g,'-');
const api={
  version:'1.0',adapters:ADAPTERS,picture,lessonHTML,practiceHTML,keyHTML,
  lesson(source){const b=build(source);if(!b)return false;printHTML(lessonHTML(b.lesson),fname(b.lesson,'lesson'));return true;},
  practice(source,withKey){const b=build(source);if(!b)return false;const s=b.practice();s.code=({math:'MA',science:'SC',literacy:'RW',social:'SS',library:'LB'}[source.kind]||'PR')+'-'+code4();remember(b.id,{doc:b.lesson,sheet:s});
    printHTML(practiceHTML(b.lesson,s)+(withKey?keyHTML(b.lesson,s):''),fname(b.lesson,'practice '+s.code));return s.code;},
  key(source){const b=build(source);if(!b)return false;const r=lastSheets[b.id];if(!r)return null;printHTML(keyHTML(r.doc,r.sheet),fname(r.doc,'answer key '+r.sheet.code));return r.sheet.code;},
  lastCode(source){const b=build(source);return b&&lastSheets[b.id]?lastSheets[b.id].sheet.code:null;},
  describe(source){const b=build(source);return b?{title:b.lesson.title,code:b.lesson.code,subject:b.lesson.subject}:null;}
};
window.CanonPrint=api;

/* ---------- toolbar (hub: in the subject bar; library: under the lesson tabs) ---------- */
const KINDS={'Math Studio':'math','Science Studio':'science','Literacy Studio':'literacy','Social Studies Studio':'social'};
function hubSource(){
  const st=document.getElementById('studios');if(!st||st.hidden)return null;
  const f=[...st.querySelectorAll('iframe')].find(x=>!x.hidden);if(!f)return null;
  const kind=KINDS[f.title];if(!kind)return null;
  try{return {kind,win:f.contentWindow};}catch(e){return null;}
}
function libSource(){const H=window.__canonLib;if(!H||!H.skill())return null;return {kind:'library',win:window};}
function mount(host,getSource,where){
  if(!host||document.getElementById('cp-btn'))return;
  const st=document.createElement('style');st.textContent=`
  #cp-wrap{position:relative;margin-left:auto}
  #cp-wrap[hidden]{display:none!important}
  #cp-wrap.cp-row{display:flex;justify-content:flex-end;margin:-8px 0 12px}
  #cp-btn{white-space:nowrap}
  #cp-menu{position:absolute;right:0;top:calc(100% + 6px);z-index:50;width:min(320px,92vw);background:#fff;color:#14202b;border:2px solid #14202b;border-radius:12px;padding:10px;box-shadow:0 10px 30px #0004;display:grid;gap:8px;text-align:left}
  #cp-menu[hidden]{display:none}
  #cp-menu button{width:100%;text-align:left;background:#eef2f6;color:#14202b;border:1px solid #9aa9b7;border-radius:9px;padding:10px 12px;font:inherit;font-weight:700;cursor:pointer;min-height:44px}
  #cp-menu button:disabled{opacity:.5;cursor:not-allowed}
  #cp-menu small{display:block;font-weight:500;font-size:12px;color:#44515e}
  #cp-menu .cp-t{font-size:13px;font-weight:800;margin:0 2px}
  #cp-menu label{display:flex;gap:8px;align-items:center;font-size:13px;margin:0 2px;font-weight:600}
  #cp-menu input{width:auto}
  @media print{#cp-wrap{display:none!important}}`;
  document.head.appendChild(st);
  const wrap=document.createElement('div');wrap.id='cp-wrap';
  wrap.innerHTML=`<button id="cp-btn" type="button" aria-haspopup="true" aria-expanded="false" title="Print this lesson or a practice sheet">🖨 Print</button>
  <div id="cp-menu" role="menu" hidden><div class="cp-t" id="cp-title">This lesson</div>
  <button type="button" data-cp="lesson">Print lesson<small>The full lesson, black and white</small></button>
  <button type="button" data-cp="practice">Print practice sheet<small>New problems every time you print</small></button>
  <button type="button" data-cp="key">Print answer key<small id="cp-keynote">Print a practice sheet first</small></button>
  <label><input type="checkbox" id="cp-withkey"> Add the answer key as the last page</label></div>`;
  if(where==='after'){wrap.classList.add('cp-row');host.after(wrap);}else host.appendChild(wrap);
  const btn=wrap.querySelector('#cp-btn'),menu=wrap.querySelector('#cp-menu');
  const close=()=>{menu.hidden=true;btn.setAttribute('aria-expanded','false');};
  const show=()=>{const s=getSource();wrap.hidden=!s;if(!s)close();return s;};
  const refresh=()=>{const s=show();if(!s)return;
    const d=api.describe(s);wrap.querySelector('#cp-title').textContent=d?`${d.subject} · ${d.title}`:'Open a lesson first';
    menu.querySelectorAll('button').forEach(b=>b.disabled=!d);
    const c=d&&api.lastCode(s);menu.querySelector('[data-cp=key]').disabled=!c;wrap.querySelector('#cp-keynote').textContent=c?`For sheet ${c}`:'Print a practice sheet first';};
  btn.onclick=e=>{e.stopPropagation();if(menu.hidden){refresh();menu.hidden=false;btn.setAttribute('aria-expanded','true');}else close();};
  menu.onclick=e=>{const b=e.target.closest('button[data-cp]');if(!b)return;const s=getSource();if(!s)return;close();
    if(b.dataset.cp==='lesson')api.lesson(s);else if(b.dataset.cp==='practice')api.practice(s,wrap.querySelector('#cp-withkey').checked);else api.key(s);};
  document.addEventListener('click',e=>{if(!wrap.contains(e.target))close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
  setInterval(show,700);show();
}
function start(){
  if(document.getElementById('subjectNav')&&document.getElementById('studios'))mount(document.getElementById('subjectNav'),hubSource,'inside');
  else if(window.__canonLib)mount(window.__canonLib.nav,libSource,'after');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
