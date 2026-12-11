/* Code partagé : catégories, badge, QR code */
const CATS=[
 {k:'crois',l:'Croisiériste',c:'#0e6ba8'},
 {k:'etap',l:'Étapiste',c:'#d9480f'},
 {k:'presse',l:'Presse',c:'#c1121f'},
 {k:'coord',l:'Coordination',c:'#0b1d3a'},
 {k:'orga',l:'Organisation',c:'#2b7a3d'},
 {k:'acc',l:'Accompagnant',c:'#8a5a2b'},
 {k:'benev',l:'Bénévole',c:'#e0a000',dark:1},
 {k:'parrain',l:'Parrainage',c:'#9d174d'},
 {k:'invite',l:'Invité',c:'#5f3dc4'}];
const CAT=Object.fromEntries(CATS.map(c=>[c.k,c]));
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(3,'0');
const label=p=>p.m||(CAT[p.c]||CATS[0]).l;
const dates=p=>p.e==='1'?'Étape 1 · 12–15 déc. 2026':p.e==='2'?'Étape 2 · 15–18 déc. 2026':'12–18 décembre 2026';
const etapeTxt=e=>e==='1'?'Étape 1 · 12–15 déc.':e==='2'?'Étape 2 · 15–18 déc.':e==='v'?'Ville étape':'Toute la croisière';
const hhmm=ms=>new Date(ms).toLocaleString('fr-FR',{timeZone:'Africa/Dakar',weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
/* QR code dessiné sur un canvas net (pas d'anticrénelage) */
const qrCache=new Map();
function qrURL(text){
  if(qrCache.has(text))return qrCache.get(text);
  let url='';
  try{
    if(qrcode.stringToBytesFuncs&&qrcode.stringToBytesFuncs['UTF-8'])qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8'];
    const qr=qrcode(0,'M');qr.addData(text);qr.make();
    const n=qr.getModuleCount(),m=1,px=12,cv=document.createElement('canvas');
    cv.width=cv.height=(n+m*2)*px;const g=cv.getContext('2d');
    g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.fillStyle='#0b1d3a';
    for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(qr.isDark(r,c))g.fillRect((c+m)*px,(r+m)*px,px,px);
    url=cv.toDataURL('image/png');
  }catch(e){}
  qrCache.set(text,url);return url;
}

/* Le décor : le Bou El Mogdad au coucher du soleil */
function scene(u){
  const trees=[[18,121,1],[58,123,.7],[300,122,.9]].map(([x,y,s])=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 L1 -12 M1 -9 L-5 -13 M1 -10 L7 -14" stroke="#1b2f45" stroke-width="1.6" fill="none"/><ellipse cx="-4" cy="-15" rx="9" ry="3" fill="#1b2f45"/><ellipse cx="8" cy="-16" rx="8" ry="2.6" fill="#1b2f45"/></g>`).join('');
  const wins=(x0,y,n,step)=>Array.from({length:n},(_,i)=>`<rect x="${x0+i*step}" y="${y}" width="${step*.55}" height="3.2" rx=".8" fill="#2c4a6b"/>`).join('');
  const boat=`<g>
    <path d="M128 133 H292 L282 146 Q210 149 140 146 Z" fill="#f7f4ec"/>
    <path d="M131 141 H288" stroke="#0b1d3a" stroke-width="1.6"/>
    <rect x="140" y="121" width="136" height="12" fill="#fff"/>${wins(146,125,13,10)}
    <rect x="136" y="119.5" width="144" height="2" fill="#dfe6ee"/>
    <rect x="156" y="110" width="98" height="10" fill="#fff"/>${wins(161,113.5,9,10)}
    <rect x="152" y="108.5" width="106" height="2" fill="#dfe6ee"/>
    <rect x="232" y="101" width="22" height="8" fill="#fff"/><rect x="236" y="103.5" width="14" height="2.6" fill="#2c4a6b"/>
    <rect x="196" y="88" width="9" height="21" fill="#c1121f"/><rect x="196" y="86" width="9" height="4" fill="#1b2f45"/>
    <path d="M270 109 V92 M270 93 L281 96 L270 99" stroke="#f7f4ec" stroke-width="1.3" fill="#e8590c"/>
    <rect x="140" y="133" width="136" height="1" fill="#c9d3de"/>
  </g>`;
  return `<svg viewBox="0 0 320 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="sk${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1d3a"/><stop offset=".45" stop-color="#1f4f7d"/><stop offset=".72" stop-color="#d98a69"/><stop offset="1" stop-color="#f7c98f"/></linearGradient>
    <linearGradient id="wt${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f6390"/><stop offset="1" stop-color="#0b1d3a"/></linearGradient>
    <radialGradient id="sn${u}"><stop offset="0" stop-color="#fff1d6"/><stop offset=".55" stop-color="#fbd08f"/><stop offset="1" stop-color="#fbd08f" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="320" height="128" fill="url(#sk${u})"/>
  <circle cx="92" cy="118" r="46" fill="url(#sn${u})" opacity=".55"/>
  <circle cx="92" cy="118" r="17" fill="#ffe2b0"/>
  <path d="M0 124 Q40 116 80 121 T170 119 T260 120 T320 117 V129 H0Z" fill="#2a3f58"/>
  ${trees}
  <rect y="127" width="320" height="63" fill="url(#wt${u})"/>
  ${[0,1,2,3,4,5].map(i=>`<rect x="${92-26+i*3}" y="${131+i*6}" width="${52-i*6}" height="1.8" rx=".9" fill="#ffd9a3" opacity="${.85-i*.12}"/>`).join('')}
  <g opacity=".22" transform="translate(0 292) scale(1 -1)">${boat}</g>
  ${boat}
  ${[150,162,174].map((y,i)=>`<path d="M${10+i*30} ${y} q12 -3 24 0 t24 0" stroke="#7fb0d6" stroke-width="1" fill="none" opacity=".45"/><path d="M${200-i*20} ${y+6} q12 -3 24 0 t24 0" stroke="#7fb0d6" stroke-width="1" fill="none" opacity=".35"/>`).join('')}
  </svg>`;
}
let uid=0;
function badgeHTML(p,flat){
  const c=CAT[p.c]||CATS[0],u=++uid,fg=c.dark?'#0b1d3a':'#fff';
  const prenom=p.p||'',nom=(p.n||'').toUpperCase();
  return `<div class="badge${flat?' flat':''}">
    <div class="bh">${scene(u)}<div class="slot"></div>
      <div class="bt"><div class="a">Les Rencontres</div><div class="b">sur le Fleuve</div><div class="c">11ᵉ édition · 2026</div></div></div>
    <div class="bm">${prenom?`<div class="p">${esc(prenom)}</div>`:''}${nom?`<div class="n">${esc(nom)}</div>`:''}
      <div class="r" style="background:${c.c}"></div><div class="f">${esc(p.f)}</div></div>
    <div class="bb" style="color:${fg}">
      <svg class="w" viewBox="0 0 320 149.6"><path d="M0 8 C40 0 80 14 120 7 S200 0 240 7 S300 13 320 5 V149.6 H0Z" fill="${c.c}"/></svg>
      <div class="lab">${esc(label(p))}</div>
      <div class="meta"><div class="d">${dates(p)}</div><div class="v">Saint-Louis · Podor · Dagana · Richard-Toll</div></div>
      <div class="qr">${p.t?`<img alt="" src="${qrURL((window.QR_BASE||location.origin)+'/v/'+p.t)}">`:''}</div>
      <div class="id">N° RSF26-${pad(p.id)}</div>
    </div></div>`;
}
/* ajuste la taille du nom et de la catégorie pour qu'ils tiennent */
function fit(root){
  root.querySelectorAll('.badge').forEach(b=>{
    for(const [sel,min] of [['.n',4.6],['.p',3.4]]){
      const el=b.querySelector(sel);if(!el)continue;
      let s=parseFloat(getComputedStyle(el).fontSize);const lim=b.clientWidth*0.86,mn=min*3.78;
      while(el.scrollWidth>lim&&s>mn){s-=.5;el.style.fontSize=s+'px'}
    }
    const lab=b.querySelector('.lab');let s=parseFloat(getComputedStyle(lab).fontSize);
    while(lab.scrollHeight>lab.clientHeight+1&&s>11){s-=.5;lab.style.fontSize=s+'px'}
    lab.style.height='15mm';
    while(lab.scrollHeight>lab.clientHeight+1&&s>11){s-=.5;lab.style.fontSize=s+'px'}
  });
}

const PLACES=['Embarquement Saint-Louis','À bord','Podor','Dagana','Richard-Toll','Retour Saint-Louis','Soirée / spectacle','Autre'];
