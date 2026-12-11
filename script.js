// Grading scales: [label, grade point, minimum % for that grade]. Edit to match your college.
const SCALES={
 std:[["A+",10,90],["A",9,85],["A-",8,80],["B+",7,75],["B",6,70],["B-",5,60],["C",4,50],["D",3,40],["F",0,0]],
 us4:[["A",4,93],["A-",3.7,90],["B+",3.3,87],["B",3,83],["B-",2.7,80],["C+",2.3,77],["C",2,73],["C-",1.7,70],["D+",1.3,67],["D",1,63],["D-",0.7,60],["F",0,0]],
 custom:[["A",10,90],["B",8,70],["C",6,50],["F",0,0]]};
const NAMES={std:'Standard 10-point',us4:'US 4.0 scale',custom:'My own scale'};
// A scale is a list of [grade label, grade points, minimum %]. Add a preset above, or let users build their own.
let scale='std',mode='g',editing=false,cmax=10,customSaved=false; // mode: g = letter grade, p = grade point, m = marks
try{const c=JSON.parse(localStorage.getItem('gpa-custom'));if(Array.isArray(c)&&c.length){SCALES.custom=c;customSaved=true}const s=localStorage.getItem('gpa-scale');if(SCALES[s])scale=s}catch(e){}
const saveLS=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
try{const v=parseFloat(localStorage.getItem('gpa-cmax'));if(v>0)cmax=v}catch(e){}
let _gr=null;const dirty=()=>{_gr=null};
const GR=()=>_gr||(_gr=(()=>{const a=SCALES[scale].map(r=>[String(r[0]),parseFloat(r[1]),parseFloat(r[2])]).filter(r=>!isNaN(r[1])&&!isNaN(r[2])).sort((x,y)=>y[2]-x[2]||y[1]-x[1]);if(!a.some(r=>r[2]<=0))a.push(["F",0,0]);return a})());
const MAXGP=()=>Math.max(1,...GR().map(x=>x[1]));
const MX=p=>p==='c'?cmax:MAXGP(); // CGPA tab has its own 'out of' value
const gradeOf=pct=>GR().find(x=>pct>=x[2]-1e-9)||GR().at(-1);
const $=id=>document.getElementById(id),r2=x=>(Math.round(x*100+1e-9)/100).toFixed(2);
const ic=n=>`<svg class="i"><use href="#i-${n}"/></svg>`;
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const tier=v=>v>=9?'Outstanding':v>=8?'Excellent':v>=7?'Very good':v>=6?'Good':v>0?'Keep going':'';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/'/g,'&#39;');
const fmt=n=>Number.isInteger(n)?String(n):String(+n.toFixed(2));

let uid=0;
const sampleS=()=>[["Data Structures",4,9],["Database Systems",4,8],["Computer Networks",3,7],["Operating Systems",4,9],["Software Engineering",3,6]].map(([n,c,g])=>({id:++uid,n,c,g}));
const sampleM=()=>[["Biology for Engineers",3,50,23,100],["Basic Electronics Engineering",4,38,27,100],["Engineering Mechanics",3,58,24,100],["Mathematics III",4,50,29,100],["Thermodynamics",4,54,29,100],["Engineering Mechanics Lab",1,29,18,50],["Internship",4,54,26,100],["Machine Drawing",2,27,13,40]].map(([n,c,e,i,m])=>({id:++uid,n,c,e,i,m}));
const sampleC=()=>[7.54,8.21,7.44,8.56,7.12].map(s=>({id:++uid,s,c:18}));
const S=sampleS(),M=sampleM(),C=sampleC();
const L={s:S,m:M,c:C};
try{const d=JSON.parse(localStorage.getItem('gpa-data'));if(d){const fx=(a,f)=>Array.isArray(a)?a.slice(0,200).map(r=>({id:++uid,...f(r||{})})):null;
  const s=fx(d.S,r=>({n:String(r.n||''),c:r.c??'',g:r.g??8})),m=fx(d.M,r=>({n:String(r.n||''),c:r.c??'',e:r.e??'',i:r.i??'',m:r.m??100})),c=fx(d.C,r=>({s:r.s??'',c:r.c??''}));
  if(s)S.splice(0,S.length,...s);if(m)M.splice(0,M.length,...m);if(c)C.splice(0,C.length,...c)}}catch(e){}
let _sv;const save=()=>{clearTimeout(_sv);_sv=setTimeout(()=>saveLS('gpa-data',JSON.stringify({S,M,C})),250)};
$('sem').innerHTML=Array.from({length:8},(_,i)=>`<option>Semester ${i+1}</option>`).join('');
$('sem').value='Semester 3';
try{const v=localStorage.getItem('gpa-sem');if(v&&[...$('sem').options].some(o=>o.value===v))$('sem').value=v}catch(e){}
const semLbl=()=>{$('s-lbl').textContent=$('sem').value+' SGPA'};semLbl();
$('sem').onchange=()=>{saveLS('gpa-sem',$('sem').value);semLbl()};

/* ---- animated numbers ---- */
function setNum(el,to,dec,from){
  const f=from!==undefined?from:(el._v||0);el._v=to;cancelAnimationFrame(el._r);
  if(RM.matches||f===to){el.textContent=to.toFixed(dec);return}
  const t0=performance.now();
  const step=t=>{const k=Math.min(1,(t-t0)/550),e=1-Math.pow(1-k,3);el.textContent=(f+(to-f)*e).toFixed(dec);if(k<1)el._r=requestAnimationFrame(step)};
  el._r=requestAnimationFrame(step);
}
const bump=el=>{el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')};
const last={},curv={s:0,c:0},CIRC=2*Math.PI*86;
function bars(p,items){
  const box=$(p+'-bars'),mx=MX(p);
  if(!items.length){box.dataset.k='';box.innerHTML=`<p class="muted">Add a ${p==='s'?'course':'semester'} to see the breakdown.</p>`;return}
  if(box.dataset.k!==String(items.length)){
    box.innerHTML=items.map(()=>'<div class="bar"><span class="bl"></span><div class="bt"><i></i></div><span class="bv"></span></div>').join('');box.dataset.k=items.length;void box.offsetWidth}
  items.forEach((it,i)=>{const row=box.children[i],f=row.querySelector('i'),rel=it.val/mx;
    row.querySelector('.bl').textContent=it.label;row.querySelector('.bl').title=it.label+(it.sub?' · '+it.sub:'');row.querySelector('.bv').textContent=it.txt;
    f.style.width=Math.min(100,rel*100)+'%';f.className=rel>=.85?'hi':rel<.6?'lo':''});
}
function insights(p,items){
  const el=$(p+'-ins');let h='';
  if(items.length>=2){
    const best=items.reduce((a,b)=>b.val>a.val?b:a),low=items.reduce((a,b)=>b.val<a.val?b:a);
    if(best.val!==low.val){h+=`<span class="ok">▲ Strongest: <b>${esc(best.label)}</b> ${esc(best.txt)}</span><span class="warn">▼ Focus on: <b>${esc(low.label)}</b> ${esc(low.txt)}</span>`}
    if(p==='c'){const d=items.at(-1).val-items.at(-2).val;if(Math.abs(d)>=0.005)h+=`<span class="${d>0?'ok':'warn'}">${d>0?'↗ Up':'↘ Down'} <b>${Math.abs(d).toFixed(2)}</b> from the previous semester</span>`}
  }
  el.innerHTML=h;
}
function out(p,cr,pts,replay,items){
  const avg=cr?+r2(pts/cr):0,mx=MX(p),rel=avg/mx,from=replay?0:undefined;last[p]=[cr,pts];curv[p]=avg;
  setNum($(p+'-out'),avg,2,from);setNum($(p+'-cr'),cr,Number.isInteger(cr)?0:1,from);setNum($(p+'-gp'),pts,2,from);setNum($(p+'-n'),items.length,0,from);
  const arc=$(p+'-arc');if(replay){arc.style.transition='none';arc.style.strokeDashoffset=CIRC;void arc.getBoundingClientRect();arc.style.transition=''}
  arc.style.strokeDashoffset=CIRC*(1-Math.min(1,rel));arc.style.opacity=avg>0?1:0;
  $(p+'-ring').dataset.lvl=rel>=.85?'hi':rel>=.6?'mid':'lo';
  $(p+'-of').textContent='out of '+fmt(mx);
  const t=tier(rel*10);$(p+'-tier').innerHTML=t?ic('award')+t:'';
  bars(p,items);insights(p,items);upFl();
}
/* ---- rendering ---- */
const gradeOpts=g=>{const v=parseFloat(g),gr=GR(),has=gr.some(x=>x[1]===v);
  return (isNaN(v)?'<option value="" selected>Select grade</option>':has?'':`<option value="${v}" selected>${fmt(v)} (not in scale)</option>`)+
   gr.map(([l,p])=>`<option value="${p}"${p===v?' selected':''}>${esc(l)} (${p.toFixed(1)})</option>`).join('')};
const tot=r=>(parseFloat(r.e)||0)+(parseFloat(r.i)||0);
function resHTML(r){
  const blank=r.e===''&&r.i==='',t=tot(r),mx=parseFloat(r.m);
  if(blank)return['','<b>–</b>'];
  if(!(mx>0)||t>mx)return['!',`<b>${fmt(t)}</b><span class="chip x">!</span>`];
  const[l,p]=gradeOf(t/mx*100);
  return[l,`<b>${fmt(t)}</b><span class="chip${p===0?' f':''}">${esc(l)}</span><small>${p.toFixed(1)}</small>`];
}
function render(fresh){
  const ra=(id,i)=>fresh==='all'?` class="tr enter" style="--d:${i*45}ms"`:fresh===id?' class="tr enter"':' class="tr"';
  const gc=r=>mode==='p'?`<input id="sp${r.id}" aria-label="Grade point" data-f="g" type="number" min="0" max="${MAXGP()}" step="0.01" inputmode="decimal" value="${esc(r.g)}">`:`<select id="sg${r.id}" aria-label="Grade" data-f="g">${gradeOpts(r.g)}</select>`;
  $('t-s').innerHTML=`<div class="tr th"><span class="n">#</span><span>Subject / Course Name</span><span>Credits</span><span>${mode==='p'?'Grade Point (0–'+fmt(MAXGP())+')':'Grade / Grade Points'}</span><span>Action</span></div>`+
   S.map((r,i)=>`<div${ra(r.id,i)} data-k="s" data-id="${r.id}"><span class="n">${i+1}</span>
    <input id="sn${r.id}" aria-label="Course name" data-f="n" value="${esc(r.n)}" placeholder="Course name">
    <input id="sc${r.id}" aria-label="Credits" data-f="c" type="number" min="0" step="0.5" inputmode="decimal" value="${esc(r.c)}">
    ${gc(r)}<button class="del" data-del aria-label="Delete course ${i+1}">${ic('trash')}</button></div>`).join('');
  const cell=(l,id,f,v,extra='')=>`<div class="cell" data-l="${l}"><input id="${id}" aria-label="${l}" data-f="${f}" type="number" min="0" step="${extra||'0.5'}" inputmode="decimal" value="${esc(v)}"></div>`;
  $('t-m').innerHTML='<div class="tr th"><span class="n">#</span><span>Subject / Course Name</span><span>Credits</span><span>ESE</span><span>IA</span><span>Max</span><span>Total · Grade</span><span>Action</span></div>'+
   M.map((r,i)=>{const h=resHTML(r);return `<div${ra(r.id,i)} data-k="m" data-id="${r.id}"><span class="n">${i+1}</span>
    <input id="mn${r.id}" aria-label="Course name" data-f="n" value="${esc(r.n)}" placeholder="Course name">
    ${cell('Credits','mc'+r.id,'c',r.c)}${cell('ESE','me'+r.id,'e',r.e)}${cell('IA','mi'+r.id,'i',r.i)}${cell('Max','mm'+r.id,'m',r.m)}
    <div class="rs" data-g="${esc(h[0])}">${h[1]}</div>
    <button class="del" data-del aria-label="Delete course ${i+1}">${ic('trash')}</button></div>`}).join('');
  $('t-c').innerHTML='<div class="tr th"><span class="n">#</span><span>Semester</span><span>SGPA</span><span>Credits</span><span>Grade Points<br>(SGPA × Credits)</span><span>Action</span></div>'+
   C.map((r,i)=>`<div${ra(r.id,i)} data-k="c" data-id="${r.id}"><span class="n">${i+1}</span><span class="lbl">Semester ${i+1}</span>
    <input id="cg${r.id}" aria-label="SGPA" data-f="s" type="number" min="0" max="${cmax}" step="0.01" inputmode="decimal" value="${esc(r.s)}">
    <input id="cc${r.id}" aria-label="Credits" data-f="c" type="number" min="0" step="0.5" inputmode="decimal" value="${esc(r.c)}">
    <span class="gp">${r2((parseFloat(r.s)||0)*(parseFloat(r.c)||0))}</span>
    <button class="del" data-del aria-label="Delete semester ${i+1}">${ic('trash')}</button></div>`).join('');
  const empty=(k,w)=>`<div class="empty">${ic('layers')}<b>No ${w} yet</b><span>Add your first one, or start from an example.</span><div><button class="btn o" type="button" data-add="${k}">+ Add</button><button class="btn g" type="button" data-ex="${k}">Load example</button></div></div>`;
  if(!S.length)$('t-s').innerHTML=empty('s','courses');if(!M.length)$('t-m').innerHTML=empty('m','courses');if(!C.length)$('t-c').innerHTML=empty('c','semesters');
  $('scale-list').innerHTML=GR().map(([l,p,m],i,a)=>`<b>${esc(l)}</b><span>${m>0?'from '+m+'%':'below '+(a[i-1]?a[i-1][2]:100)+'%'}</span><em>${p}</em>`).join('');
  calcS();calcC();
}

/* ---- calculations ---- */
const markRows=(sel,ids)=>document.querySelectorAll(sel+' .tr[data-id]').forEach(r=>r.classList.toggle('inv',ids.has(+r.dataset.id)));
function calcS(replay){
  let cr=0,pts=0,bad='',skipped=0;const items=[],badIds=new Set();
  const fail=(r,msg)=>{bad=msg;skipped++;badIds.add(r.id)};
  if(mode==='m'){
    M.forEach((r,k)=>{
      const c=parseFloat(r.c),mx=parseFloat(r.m),t=tot(r);
      if(r.e===''&&r.i==='')return;
      if(!(c>0))return fail(r,'Credits must be a number above 0.');
      if(!(mx>0))return fail(r,'Max marks must be above 0.');
      if(t>mx||t<0)return fail(r,'ESE + IA cannot be more than the Max marks.');
      const[l,p]=gradeOf(t/mx*100);cr+=c;pts+=c*p;items.push({label:r.n||'Course '+(k+1),val:p,txt:`${l} · ${fmt(p)}`,sub:fmt(c)+' credits'});
    });
    if(!M.length)bad='Add at least one course.';
  }else{
    S.forEach((r,k)=>{
      const c=parseFloat(r.c),g=parseFloat(r.g);
      if(!(c>0)){if(r.c!=='')fail(r,'Credits must be a number above 0.');return}
      if(!(g>=0&&g<=MAXGP()))return fail(r,`Grade point must be between 0 and ${fmt(MAXGP())}.`);
      const lb=mode==='g'?(GR().find(x=>x[1]===g)||[''])[0]:'';
      cr+=c;pts+=c*g;items.push({label:r.n||'Course '+(k+1),val:g,txt:lb?`${lb} · ${fmt(g)}`:fmt(g),sub:fmt(c)+' credits'});
    });
    if(!S.length)bad='Add at least one course.';
  }
  if(skipped)bad+=` Result counts only ${items.length} of ${items.length+skipped} courses.`;
  markRows('#t-s',mode==='m'?new Set():badIds);markRows('#t-m',mode==='m'?badIds:new Set());
  out('s',cr,pts,replay,items);$('s-err').textContent=bad;save();
}
function calcC(replay){
  let cr=0,pts=0,bad='',skipped=0;const items=[],badIds=new Set();
  C.forEach((r,k)=>{const c=parseFloat(r.c),s=parseFloat(r.s);
    if(c>0&&s>=0&&s<=cmax){cr+=c;pts+=c*s;items.push({label:'Semester '+(k+1),val:s,txt:s.toFixed(2),sub:fmt(c)+' credits'})}
    else if(r.c!==''||r.s!==''){bad=`Enter an SGPA from 0 to ${fmt(cmax)} and credits above 0.`;skipped++;badIds.add(r.id)}});
  if(!C.length)bad='Add at least one semester.';
  if(skipped)bad+=` Result counts only ${items.length} of ${items.length+skipped} semesters.`;
  markRows('#t-c',badIds);
  out('c',cr,pts,replay,items);$('c-err').textContent=bad;
  const gt=$('gl-t');if(!gt.dataset.touched){const a=cr?pts/cr:0;gt.value=a?Math.min(cmax,Math.ceil((a+0.05)*10)/10+0.2).toFixed(1):(cmax*.85).toFixed(1)}
  calcGoal();save();
}
function calcGoal(){
  const[cr,pts]=last.c||[0,0],t=parseFloat($('gl-t').value),nc=parseFloat($('gl-c').value),mx=cmax,o=$('gl-out');
  if(!(t>0)||!(nc>0)){o.textContent='Enter a target CGPA and the credits for your next semester.';return}
  const need=(t*(cr+nc)-pts)/nc;
  if(need<=0)o.innerHTML=`You are already above <b>${fmt(t)}</b>. Any SGPA next semester keeps you there.`;
  else if(need>mx+1e-9)o.innerHTML=`Not reachable in one semester. Even a perfect <b>${fmt(mx)}</b> gives a CGPA of <b>${r2((pts+mx*nc)/(cr+nc))}</b>.`;
  else o.innerHTML=`You need an SGPA of <b>${r2(need)}</b> next semester to reach a CGPA of <b>${fmt(t)}</b>.`;
}

/* ---- events ---- */
document.addEventListener('input',e=>{
  const row=e.target.closest('.tr[data-id]'),f=e.target.dataset.f;if(!row||!f)return;
  const k=row.dataset.k,r=L[k].find(x=>x.id==row.dataset.id);if(!r)return;
  r[f]=e.target.value;
  if(k==='s')calcS();
  else if(k==='m'){
    const rs=row.querySelector('.rs'),h=resHTML(r),prev=rs.dataset.g;
    rs.innerHTML=h[1];rs.dataset.g=h[0];
    if(prev!==undefined&&prev!==h[0]&&h[0]!=='!'&&h[0]!==''){const ch=rs.querySelector('.chip');ch&&ch.classList.add('pop')}
    const over=h[0]==='!';row.querySelectorAll('[data-f=e],[data-f=i],[data-f=m]').forEach(x=>x.classList.toggle('bad',over));
    calcS();
  }else{row.querySelector('.gp').textContent=r2((parseFloat(r.s)||0)*(parseFloat(r.c)||0));calcC()}
});
document.addEventListener('click',e=>{
  const d=e.target.closest('[data-del]');if(!d)return;
  const row=d.closest('.tr');if(row.classList.contains('out'))return;
  const arr=L[row.dataset.k],id=row.dataset.id,go=()=>{const i=arr.findIndex(x=>x.id==id);if(i>-1)arr.splice(i,1);render()};
  if(RM.matches)go();else{row.classList.add('out');setTimeout(go,240)}
});
$('s-add').onclick=()=>{const id=++uid;
  if(mode==='m')M.push({id,n:'',c:3,e:'',i:'',m:100});else S.push({id,n:'',c:3,g:mode==='p'?+(MAXGP()*.8).toFixed(1):GR()[Math.min(2,GR().length-1)][1]});
  render(id);const el=$((mode==='m'?'mn':'sn')+id);el&&el.focus()};
$('c-add').onclick=()=>{const id=++uid;C.push({id,s:'',c:18});render(id);$('cg'+id).focus()};
function clearList(arr){if(!arr.length)return;const snap=arr.splice(0);render();toast('List cleared',()=>{arr.push(...snap);render('all')})}
$('s-clear').onclick=()=>clearList(mode==='m'?M:S);
$('c-clear').onclick=()=>clearList(C);
$('s-calc').onclick=()=>{calcS(true);bump($('s-out'));if(curv.s/MAXGP()>=.85)confetti($('s-ring'))};
$('c-calc').onclick=()=>{calcC(true);bump($('c-out'));if(curv.c/MAXGP()>=.85)confetti($('c-ring'))};
$('scale').innerHTML=Object.keys(NAMES).map(k=>`<option value="${k}">${NAMES[k]}</option>`).join('');$('scale').value=scale;
function setScale(k){scale=k;dirty();saveLS('gpa-scale',k);$('scale').value=k;renderEditor();render()}
$('scale').onchange=e=>{editing=e.target.value==='custom';setScale(e.target.value)};
const clone=k=>JSON.parse(JSON.stringify(SCALES[k]));
const saveCustom=()=>{customSaved=true;saveLS('gpa-custom',JSON.stringify(SCALES.custom))};
$('sc-cust').onclick=()=>{if(scale!=='custom'){if(customSaved)toast('Opened your saved custom scale. Use "Start from a preset" to replace it.');else{SCALES.custom=clone(scale);saveCustom()}}editing=true;setScale('custom')};
$('sc-edit').onclick=()=>{editing=true;renderEditor();const f=$('sced-rows').querySelector('input');f&&f.focus()};
$('sced-done').onclick=()=>{editing=false;renderEditor();toast('Grading scale saved')};
function renderEditor(){
  const cust=scale==='custom';
  $('sced').hidden=!(cust&&editing);$('sc-cust').hidden=cust;$('sc-edit').hidden=!(cust&&!editing);
  if(!(cust&&editing))return;
  $('sced-rows').innerHTML='<b>Grade</b><b>Points</b><b>Min %</b><span></span>'+SCALES.custom.map((r,i)=>
   `<input aria-label="Grade name" data-i="${i}" data-c="0" value="${esc(r[0])}" maxlength="4"><input aria-label="Grade points" type="number" min="0" step="0.1" inputmode="decimal" data-i="${i}" data-c="1" value="${esc(r[1])}"><input aria-label="Minimum percentage" type="number" min="0" max="100" step="1" inputmode="decimal" data-i="${i}" data-c="2" value="${esc(r[2])}"><button class="del" data-sdel="${i}" aria-label="Remove grade ${esc(r[0])}">${ic('trash')}</button>`).join('');
}
$('sced-rows').addEventListener('input',e=>{const i=e.target.dataset.i;if(i===undefined)return;SCALES.custom[i][e.target.dataset.c]=e.target.value;saveCustom();dirty();render()});
$('sced-rows').addEventListener('click',e=>{const d=e.target.closest('[data-sdel]');if(!d||SCALES.custom.length<2)return;SCALES.custom.splice(+d.dataset.sdel,1);saveCustom();dirty();renderEditor();render()});
$('sced-add').onclick=()=>{SCALES.custom.push(["",0,0]);saveCustom();dirty();renderEditor();$('sced-rows').querySelector('input[data-c="0"][data-i="'+(SCALES.custom.length-1)+'"]').focus()};
$('sced-from').innerHTML='<option value="">Start from a preset…</option>'+['std','us4'].map(k=>`<option value="${k}">${NAMES[k]}</option>`).join('');
$('sced-from').onchange=e=>{if(!e.target.value)return;const prev=clone('custom');SCALES.custom=clone(e.target.value);e.target.value='';saveCustom();dirty();renderEditor();render();
  toast('Scale replaced',()=>{SCALES.custom=prev;saveCustom();dirty();renderEditor();render()})};
$('c-max').value=cmax;$('c-max').addEventListener('input',e=>{const v=parseFloat(e.target.value);if(v>0){cmax=v;saveLS('gpa-cmax',String(v));render()}});

let _tt;
function toast(msg,undo){const t=$('toast');t.innerHTML='<span></span>'+(undo?'<button type="button">Undo</button>':'');t.firstChild.textContent=msg;t.classList.add('show');clearTimeout(_tt);
  if(undo)t.querySelector('button').onclick=()=>{undo();t.classList.remove('show')};_tt=setTimeout(()=>t.classList.remove('show'),undo?6000:2200)}
function confetti(el){if(RM.matches)return;const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,cols=['#2fd6a3','#4aa3ff','#ffc169','#ff7a90','#a78bfa'];
  for(let i=0;i<30;i++){const s=document.createElement('span'),a=Math.random()*Math.PI*2,d=70+Math.random()*110;s.className='cf';
    s.style.cssText=`left:${cx}px;top:${cy}px;background:${cols[i%5]};--dx:${Math.cos(a)*d}px;--dy:${Math.sin(a)*d-40}px;--rot:${Math.random()*540-270}deg`;document.body.appendChild(s);setTimeout(()=>s.remove(),1300)}}
function copyRes(p){const L=p==='s'?'SGPA':'CGPA',[cr,pts]=last[p]||[0,0],txt=`${p==='s'?$('sem').value+' ':''}${L}: ${cr?r2(pts/cr):'0.00'} (out of ${fmt(MX(p))}) · ${fmt(cr)} credits · ${r2(pts)} grade points`;
  const ok=()=>toast('Result copied');
  const fb=()=>{const t=document.createElement('textarea');t.value=txt;document.body.appendChild(t);t.select();try{document.execCommand('copy');ok()}catch(e){toast(txt)}t.remove()};
  try{navigator.clipboard.writeText(txt).then(ok,fb)}catch(e){fb()}}
$('s-copy').onclick=()=>copyRes('s');$('c-copy').onclick=()=>copyRes('c');
const addFor={s:'s-add',m:'s-add',c:'c-add'};
document.addEventListener('click',e=>{
  const a=e.target.closest('[data-add]');if(a){$(addFor[a.dataset.add]).click();return}
  const x=e.target.closest('[data-ex]');if(x){const k=x.dataset.ex;({s:()=>S.splice(0,S.length,...sampleS()),m:()=>M.splice(0,M.length,...sampleM()),c:()=>C.splice(0,C.length,...sampleC())})[k]();render('all')}
});
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.target.tagName!=='INPUT'||e.isComposing)return;
  const row=e.target.closest('.tr[data-id]');if(!row)return;e.preventDefault();
  const f=e.target.dataset.f,nx=row.nextElementSibling;
  if(nx&&nx.dataset.id){const t=nx.querySelector(`[data-f="${f}"]`);t&&t.focus()}else $(row.dataset.k==='c'?'c-add':'s-add').click();
});
document.addEventListener('focusin',e=>{if(e.target.type==='number'&&e.target.closest('.tr'))setTimeout(()=>e.target.select(),0)});
['gl-t','gl-c'].forEach(id=>$(id).addEventListener('input',e=>{e.target.dataset.touched='1';calcGoal()}));
const vis={s:true,c:true};
function upFl(){const h=location.hash.slice(1),p=h==='cgpa'?'c':(h==='sgpa'||!hasV(h))?'s':null,fl=$('fl');
  fl.hidden=!(p&&matchMedia('(max-width:860px)').matches&&!vis[p]);if(p){$('fl-l').textContent=p==='s'?'SGPA':'CGPA';$('fl-v').textContent=curv[p].toFixed(2)}}
if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{es.forEach(e=>{vis[e.target.id.slice(4)]=e.isIntersecting});upFl()},{threshold:.05});io.observe($('res-s'));io.observe($('res-c'))}
$('fl').onclick=()=>{const p=location.hash.slice(1)==='cgpa'?'c':'s';$('res-'+p).scrollIntoView({behavior:RM.matches?'auto':'smooth',block:'start'})};
addEventListener('resize',upFl);
function moveSeg(){
  const b=document.querySelector('#seg button[aria-pressed=true]'),i=document.querySelector('#seg i');
  if(!b||!b.offsetWidth)return;i.style.width=b.offsetWidth+'px';i.style.transform=`translateX(${b.offsetLeft-3}px)`;
}
function setMode(m){
  mode=m;
  document.querySelectorAll('#seg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));
  $('t-s').hidden=m==='m';$('t-m').hidden=m!=='m';$('mnote').hidden=m!=='m';
  moveSeg();render('all');
}
document.querySelectorAll('#seg button').forEach(b=>b.onclick=()=>{if(b.dataset.m!==mode)setMode(b.dataset.m)});
addEventListener('resize',moveSeg);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(moveSeg);

/* ---- theme ---- */
const root=document.documentElement,tb=$('theme'),mq=matchMedia('(prefers-color-scheme: dark)');
const cur=()=>root.dataset.theme||(mq.matches?'dark':'light');
let spin=0;
function paintTheme(){const d=cur()==='dark';tb.querySelector('use').setAttribute('href',d?'#i-sun':'#i-moon');tb.setAttribute('aria-label',d?'Switch to light mode':'Switch to dark mode')}
tb.onclick=()=>{const n=cur()==='dark'?'light':'dark';root.dataset.theme=n;try{localStorage.setItem('gpa-theme',n)}catch(e){}
  spin+=360;tb.querySelector('svg').style.transform=`rotate(${spin}deg)`;paintTheme()};
try{const t=localStorage.getItem('gpa-theme');if(t==='dark'||t==='light')root.dataset.theme=t}catch(e){}
mq.addEventListener&&mq.addEventListener('change',paintTheme);paintTheme();

/* ---- views ---- */
const V={home:["College Tools","Quick calculators for your semester and cumulative grade point averages."],
 sgpa:["SGPA Calculator","Calculate your Semester Grade Point Average (SGPA) from your course grades, grade points or marks."],
 cgpa:["CGPA Calculator","Calculate your Cumulative Grade Point Average (CGPA) from your semester SGPAs and credits."],
 about:["About","How the numbers are worked out."]};
const hasV=k=>Object.prototype.hasOwnProperty.call(V,k);
function show(){
  let p=location.hash.slice(1);if(!hasV(p))p='sgpa';
  Object.keys(V).forEach(k=>{$('v-'+k).hidden=k!==p});
  document.querySelectorAll('#tabs a').forEach(a=>a.dataset.v===p?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  for(const id of['h1t','sub']){const el=$(id);el.classList.remove('swap');void el.offsetWidth;el.classList.add('swap')}
  $('h1t').textContent=V[p][0];$('sub').textContent=V[p][1];
  if(p==='sgpa')moveSeg();upFl();
}
addEventListener('hashchange',show);
renderEditor();render('all');show();
