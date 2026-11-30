/* Spinpick wheel engine. Page config in window.WHEEL = {key, title, entries[]} */
{
const C=Object.assign({key:'main',title:'Spin the wheel',entries:['Yes','No']},window.WHEEL||{});
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem('sp_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('sp_'+k,JSON.stringify(v))}catch(e){}}};
const PALETTES={
  carnival:['#e63946','#f4a261','#ffd23f','#2a9d8f','#3d5a80','#ff70a6','#6a4c93','#8ac926'],
  candy:['#ffadad','#ffd6a5','#fdffb6','#caffbf','#9bf6ff','#a0c4ff','#bdb2ff','#ffc6ff'],
  ocean:['#03045e','#0077b6','#00b4d8','#90e0ef','#023e8a','#48cae4','#0096c7','#ade8f4'],
  sunset:['#ff4800','#ff6d00','#ff9100','#ffb600','#e85d04','#dc2f02','#f48c06','#ffd000'],
  forest:['#2d6a4f','#40916c','#52b788','#74c69d','#1b4332','#95d5b2','#081c15','#b7e4c7'],
  mono:['#111111','#f5f5f5','#3a3a3a','#e0e0e0','#5c5c5c','#cfcfcf','#262626','#bdbdbd'],
};
const S={
  angle:store.get('angle_'+C.key,Math.random()*Math.PI*2),
  entries:null,title:C.title,spinning:false,idle:true,
  dur:store.get('dur',6),sound:store.get('sound',true),confetti:store.get('confetti',true),autoRemove:store.get('autoRemove',false),
  palette:store.get('palette','carnival'),results:store.get('results_'+C.key,[]),last:null,
};

/* ---------- entries ---------- */
const ta=$('entries');
function parse(){return ta.value.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,1000)}
function setEntries(list,save=true){ta.value=list.join('\n');sync(save)}
function sync(save=true){
  S.entries=parse();$('count').textContent=S.entries.length;
  if(save)store.set('entries_'+C.key,ta.value);
  $('spinBtn').disabled=S.entries.length<1;
  $('wheelTitle').textContent=S.title;
  draw();
}
function fromHash(){
  const m=location.hash.match(/^#w=([\w-]+)$/);if(!m)return null;
  try{const b=m[1].replace(/-/g,'+').replace(/_/g,'/');const j=JSON.parse(decodeURIComponent(escape(atob(b))));if(Array.isArray(j.e))return j}catch(e){}
  return null;
}
const shared=fromHash();
if(shared){ta.value=shared.e.join('\n');S.title=shared.t||S.title;$('sharedNote').hidden=false}
else ta.value=store.get('entries_'+C.key,C.entries.join('\n'));
S.title=shared?S.title:store.get('title_'+C.key,C.title);
$('titleInput').value=S.title;
ta.addEventListener('input',()=>sync());
$('titleInput').addEventListener('input',e=>{S.title=e.target.value.slice(0,60)||C.title;store.set('title_'+C.key,S.title);$('wheelTitle').textContent=S.title});

/* ---------- canvas ---------- */
const cv=$('wheel'),ctx=cv.getContext('2d');
let size=0,dpr=1;
function resize(){dpr=Math.min(window.devicePixelRatio||1,2);size=cv.clientWidth;cv.width=cv.height=Math.round(size*dpr);draw()}
new ResizeObserver(resize).observe(cv);
const lum=h=>{const n=parseInt(h.slice(1),16),r=(n>>16)/255,g=(n>>8&255)/255,b=(n&255)/255;const f=c=>c<=.03928?c/12.92:((c+.055)/1.055)**2.4;return .2126*f(r)+.7152*f(g)+.0722*f(b)};
function colorFor(i,n){
  const P=PALETTES[S.palette]||PALETTES.carnival;let c=P[i%P.length];
  if(i===n-1&&n>1&&n%P.length===1)c=P[(i+1)%P.length];
  return c;
}
let bulbPhase=0;
function draw(){
  if(!size)return;
  const W=cv.width,R=W/2,r=R*0.9,n=Math.max(S.entries?S.entries.length:0,1),seg=Math.PI*2/n;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,W);
  ctx.translate(R,R);
  // rim
  ctx.beginPath();ctx.arc(0,0,R*0.985,0,Math.PI*2);ctx.fillStyle='#1d1b2c';ctx.fill();
  // bulbs
  const nb=Math.max(16,Math.min(40,Math.round(size/22)));
  for(let k=0;k<nb;k++){const a=k/nb*Math.PI*2,x=Math.cos(a)*R*0.945,y=Math.sin(a)*R*0.945,on=S.spinning?((k+Math.floor(bulbPhase))%2===0):true;
    ctx.beginPath();ctx.arc(x,y,R*0.018,0,Math.PI*2);ctx.fillStyle=on?'#fff6c9':'#8a7a3a';ctx.shadowColor=on?'#ffe066':'transparent';ctx.shadowBlur=on?R*0.03:0;ctx.fill();ctx.shadowBlur=0}
  if(!S.entries||!S.entries.length){ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fillStyle='#ddd';ctx.fill();return}
  const fam=getComputedStyle(document.body).fontFamily,maxW=r*0.8-r*0.14;
  ctx.font=`700 100px ${fam}`;let longest=0;for(const t of S.entries)longest=Math.max(longest,ctx.measureText(t).width);
  const fit=longest?100*maxW/longest:r;
  const fs=Math.max(9*dpr,Math.min(r*0.11,seg*r*0.62,Math.max(fit,r*0.045)));
  for(let i=0;i<n;i++){
    const a0=S.angle+i*seg,a1=a0+seg,col=colorFor(i,n);
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r,a0,a1);ctx.closePath();ctx.fillStyle=col;ctx.fill();
    if(n<=120){ctx.strokeStyle='rgba(0,0,0,.18)';ctx.lineWidth=Math.max(1,dpr);ctx.stroke()}
    if(fs<7*dpr&&n>200)continue;
    ctx.save();ctx.rotate(a0+seg/2);
    ctx.fillStyle=lum(col)>0.45?'#1d1b2c':'#ffffff';
    ctx.font=`700 ${fs}px ${fam}`;ctx.textAlign='right';ctx.textBaseline='middle';
    let t=S.entries[i];
    if(ctx.measureText(t).width>maxW){while(t.length>1&&ctx.measureText(t+'…').width>maxW)t=t.slice(0,-1);t+='…'}
    ctx.fillText(t,r*0.93,0);ctx.restore();
  }
  // inner shine
  const g=ctx.createRadialGradient(0,0,r*0.2,0,0,r);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,.12)');
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fillStyle=g;ctx.fill();
}
const TOP=-Math.PI/2;
const norm=a=>((a%(Math.PI*2))+Math.PI*2)%(Math.PI*2);
function indexAt(angle){const n=S.entries.length,seg=Math.PI*2/n;return Math.floor(norm(TOP-angle)/seg)%n}

/* ---------- sound ---------- */
let ac=null;
function audio(){if(!S.sound)return null;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();return ac}catch(e){return null}}
let lastTick=0;
function tick(){
  const a=audio();if(!a)return;const now=a.currentTime;if(now-lastTick<0.028)return;lastTick=now;
  const o=a.createOscillator(),g=a.createGain();o.type='triangle';o.frequency.value=1500+Math.random()*200;
  g.gain.setValueAtTime(0.12,now);g.gain.exponentialRampToValueAtTime(0.001,now+0.045);o.connect(g).connect(a.destination);o.start(now);o.stop(now+0.05);
}
function fanfare(){
  const a=audio();if(!a)return;const now=a.currentTime;
  [523.25,659.25,783.99,1046.5].forEach((f,i)=>{const o=a.createOscillator(),g=a.createGain();o.type='square';o.frequency.value=f;const t=now+i*0.09;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.07,t+0.02);g.gain.exponentialRampToValueAtTime(0.001,t+(i===3?0.6:0.2));o.connect(g).connect(a.destination);o.start(t);o.stop(t+0.65)});
}

/* ---------- pointer flick ---------- */
const ptr=$('pointer');let flick=0;
function kick(){flick=Math.min(flick+14,24)}

/* ---------- spin ---------- */
function rand(n){const u=new Uint32Array(1);crypto.getRandomValues(u);return u[0]/4294967296*n}
let raf=0;
function spin(power=1){
  if(S.spinning)return;sync(false);
  const n=S.entries.length;if(!n)return;
  S.idle=false;S.spinning=true;document.body.classList.add('spinning');
  $('spinBtn').disabled=true;closeModal();
  audio();
  const seg=Math.PI*2/n,win=Math.floor(rand(n)),u=0.12+rand(0.76);
  const dur=Math.max(1.5,S.dur*(0.85+0.3*Math.min(power,1.5)/1.5))*1000;
  const start=S.angle,turns=Math.max(3,Math.round(S.dur*1.1))+rand(1);
  let end=TOP-(win+u)*seg;
  const minEnd=start+turns*Math.PI*2;
  end+=Math.ceil((minEnd-end)/(Math.PI*2))*Math.PI*2;
  const t0=performance.now();let lastIdx=indexAt(start);
  cancelAnimationFrame(raf);
  const step=now=>{
    const t=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-t,4);
    S.angle=start+(end-start)*e;
    const idx=indexAt(S.angle);if(idx!==lastIdx){lastIdx=idx;tick();kick()}
    bulbPhase+=0.25;flick*=0.82;ptr.style.transform=`translateX(-50%) rotate(${-flick}deg)`;
    draw();
    if(t<1)raf=requestAnimationFrame(step);else done(win);
  };
  raf=requestAnimationFrame(step);
}
function done(win){
  S.spinning=false;document.body.classList.remove('spinning');ptr.style.transform='translateX(-50%)';
  store.set('angle_'+C.key,norm(S.angle));
  const name=S.entries[indexAt(S.angle)];
  S.last=name;
  S.results.unshift({n:name,t:Date.now()});S.results=S.results.slice(0,200);store.set('results_'+C.key,S.results);drawResults();
  $('spinBtn').disabled=false;draw();
  fanfare();if(S.confetti)confetti();
  $('live').textContent='The winner is '+name;
  showWinner(name);
  if(S.autoRemove)setTimeout(()=>removeEntry(name),50);
}
function removeEntry(name){const L=ta.value.split('\n');const i=L.findIndex(l=>l.trim()===name);if(i>=0){L.splice(i,1);ta.value=L.join('\n');sync()}}

/* ---------- idle drift ---------- */
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let lastIdle=performance.now();
function idleLoop(now){if(S.idle&&!S.spinning&&!reduce&&!document.hidden){S.angle+=(now-lastIdle)/1000*0.12;draw()}lastIdle=now;requestAnimationFrame(idleLoop)}
requestAnimationFrame(idleLoop);

/* ---------- input: click, flick, keys ---------- */
let drag=null;
cv.addEventListener('pointerdown',e=>{if(S.spinning)return;drag={x:e.clientX,y:e.clientY,t:performance.now()};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointerup',e=>{if(!drag||S.spinning)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y,dt=performance.now()-drag.t,dist=Math.hypot(dx,dy);drag=null;
  if(dist<8)spin(1);else spin(Math.min(2,dist/Math.max(dt,16)))});
$('spinBtn').addEventListener('click',()=>spin(1));
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();spin(1);return}
  if(e.key==='Escape'){closeModal();return}
  if(e.code==='Space'&&!/INPUT|TEXTAREA|SELECT|BUTTON|A/.test(document.activeElement.tagName)){e.preventDefault();spin(1)}
});

/* ---------- winner modal ---------- */
function showWinner(name){$('winName').textContent=name;$('modal').hidden=false;$('winSpin').focus()}
function closeModal(){$('modal').hidden=true;$('teamsBox').hidden=true;$('winBox').hidden=false}
$('winClose').addEventListener('click',closeModal);
$('winRemove').addEventListener('click',()=>{if(S.last)removeEntry(S.last);closeModal()});
$('winSpin').addEventListener('click',()=>{closeModal();setTimeout(()=>spin(1),60)});
$('modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal()});

/* ---------- confetti ---------- */
const fx=$('fx'),fctx=fx.getContext('2d');
function confetti(){
  if(reduce)return;
  fx.width=innerWidth;fx.height=innerHeight;const P=PALETTES[S.palette]||PALETTES.carnival;
  const box=cv.getBoundingClientRect(),cx=box.left+box.width/2,cy=box.top+box.height/2;
  const parts=Array.from({length:180},()=>({x:cx,y:cy,vx:(Math.random()-.5)*16,vy:-Math.random()*16-4,s:4+Math.random()*6,r:Math.random()*6,vr:(Math.random()-.5)*.3,c:P[Math.floor(Math.random()*P.length)]}));
  const t0=performance.now();
  const f=now=>{fctx.clearRect(0,0,fx.width,fx.height);const el=now-t0;
    for(const p of parts){p.vy+=0.38;p.vx*=0.99;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;fctx.save();fctx.translate(p.x,p.y);fctx.rotate(p.r);fctx.fillStyle=p.c;fctx.globalAlpha=Math.max(0,1-el/2600);fctx.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);fctx.restore()}
    if(el<2600)requestAnimationFrame(f);else fctx.clearRect(0,0,fx.width,fx.height)};
  requestAnimationFrame(f);
}

/* ---------- tabs ---------- */
for(const b of document.querySelectorAll('[role=tab]'))b.addEventListener('click',()=>{
  for(const x of document.querySelectorAll('[role=tab]')){const on=x===b;x.setAttribute('aria-selected',on);$(x.getAttribute('aria-controls')).hidden=!on}
});

/* ---------- entry tools ---------- */
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rand(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
$('bShuffle').addEventListener('click',()=>setEntries(shuffle(parse())));
$('bSort').addEventListener('click',()=>setEntries(parse().sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}))));
$('bClear').addEventListener('click',()=>{setEntries([]);ta.focus()});
$('bReset').addEventListener('click',()=>{setEntries(C.entries);S.title=C.title;$('titleInput').value=C.title;store.set('title_'+C.key,C.title);sync()});
$('bNums').addEventListener('click',()=>{let a=Math.round(+$('nMin').value),b=Math.round(+$('nMax').value);if(!isFinite(a)||!isFinite(b))return;if(a>b)[a,b]=[b,a];if(b-a>999)b=a+999;const L=[];for(let i=a;i<=b;i++)L.push(String(i));setEntries(L)});
$('bTeams').addEventListener('click',()=>{
  const n=Math.max(2,Math.min(20,Math.round(+$('nTeams').value)||2)),L=shuffle(parse());if(L.length<2)return;
  const T=Array.from({length:n},()=>[]);L.forEach((x,i)=>T[i%n].push(x));
  $('teamsList').innerHTML=T.map((t,i)=>`<div class="team" style="--c:${colorFor(i,n)}"><h3>Team ${i+1}</h3><ul>${t.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`).join('');
  $('winBox').hidden=true;$('teamsBox').hidden=false;$('modal').hidden=false;
  if(S.confetti)confetti();
});
$('teamsCopy').addEventListener('click',()=>copy([...document.querySelectorAll('#teamsList .team')].map(t=>t.querySelector('h3').textContent+'\n'+[...t.querySelectorAll('li')].map(l=>'- '+l.textContent).join('\n')).join('\n\n')));
$('teamsClose').addEventListener('click',closeModal);

/* ---------- results ---------- */
function drawResults(){
  const R=S.results;$('rCount').textContent=R.length;
  if(!R.length){$('resList').innerHTML='<li class="empty">Spin the wheel and the winners appear here.</li>';$('resTop').textContent='';return}
  const cnt={};R.forEach(r=>cnt[r.n]=(cnt[r.n]||0)+1);
  const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];
  $('resTop').textContent=R.length>2?`Most picked: ${top[0]} (${top[1]} of ${R.length})`:'';
  $('resList').innerHTML=R.map(r=>`<li><span>${esc(r.n)}</span><time>${new Date(r.t).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</time></li>`).join('');
}
$('resCopy').addEventListener('click',()=>copy(S.results.map(r=>r.n).join('\n')));
$('resClear').addEventListener('click',()=>{S.results=[];store.set('results_'+C.key,[]);drawResults()});
drawResults();

/* ---------- settings ---------- */
$('dur').value=S.dur;$('durV').textContent=S.dur+' s';
$('dur').addEventListener('input',e=>{S.dur=+e.target.value;$('durV').textContent=S.dur+' s';store.set('dur',S.dur)});
for(const [id,k] of [['sSound','sound'],['sConf','confetti'],['sAuto','autoRemove']]){$(id).checked=S[k];$(id).addEventListener('change',e=>{S[k]=e.target.checked;store.set(k,S[k])})}
$('pals').innerHTML=Object.entries(PALETTES).map(([k,p])=>`<button type="button" class="pal" data-p="${k}" aria-pressed="${S.palette===k}" aria-label="${k} colours"><span style="background:conic-gradient(${p.map((c,i)=>`${c} ${i*45}deg ${(i+1)*45}deg`).join(',')})"></span>${k[0].toUpperCase()+k.slice(1)}</button>`).join('');
$('pals').addEventListener('click',e=>{const b=e.target.closest('.pal');if(!b)return;S.palette=b.dataset.p;store.set('palette',S.palette);for(const x of $('pals').children)x.setAttribute('aria-pressed',x===b);draw()});

/* ---------- share, save ---------- */
const toast=t=>{const el=$('toast');el.textContent=t;el.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('on'),1800)};
async function copy(t){try{await navigator.clipboard.writeText(t);toast('Copied')}catch(e){toast('Copy didn\'t work here')}}
$('bShare').addEventListener('click',()=>{
  const j=JSON.stringify({t:S.title,e:parse()});const b=btoa(unescape(encodeURIComponent(j))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const url=location.href.split('#')[0]+'#w='+b;copy(url);
});
let saved=store.get('saved',[]);
function drawSaved(){$('savedList').innerHTML=saved.length?saved.map((w,i)=>`<li><button type="button" class="linkish" data-o="${i}">${esc(w.t)}</button><small>${w.e.length} entries</small><button type="button" class="x" data-d="${i}" aria-label="Delete ${esc(w.t)}">×</button></li>`).join(''):'<li class="empty">Saved wheels appear here, on this device.</li>'}
$('bSave').addEventListener('click',()=>{saved=saved.filter(w=>w.t!==S.title);saved.unshift({t:S.title,e:parse()});saved=saved.slice(0,30);store.set('saved',saved);drawSaved();toast('Wheel saved')});
$('savedList').addEventListener('click',e=>{const o=e.target.closest('[data-o]'),d=e.target.closest('[data-d]');
  if(o){const w=saved[+o.dataset.o];S.title=w.t;$('titleInput').value=w.t;setEntries(w.e);toast('Opened '+w.t)}
  if(d){saved.splice(+d.dataset.d,1);store.set('saved',saved);drawSaved()}});
drawSaved();
$('bFull').addEventListener('click',()=>{const el=$('app');if(document.fullscreenElement)document.exitFullscreen();else el.requestFullscreen&&el.requestFullscreen().catch(()=>toast('Full screen isn\'t available here'))});

sync(false);
}
