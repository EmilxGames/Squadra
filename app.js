"use strict";
/* Squadra: schede, risultati, filo, archivio, impostazioni. */
let TAB="misura", CMP=null;
const TABS=["misura","risultati","filo","archivio"];
function go(t){ TAB=t; for(const k of TABS) $("p-"+k).hidden=k!==t;
  document.querySelectorAll("nav button").forEach(b=>b.dataset.tab===t?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current"));
  scrollTo(0,0); render(); }

/* ---------------- Misura ---------------- */
function carDrawing(R){
  const Z=10, P={FL:[104,132],FR:[256,132],RL:[104,346],RR:[256,346]};
  const wheel=k=>{ const [x,y]=P[k],w=R.wheel[k]||{},L=CORNERS[k].side==="L",rot=Math.max(-25,Math.min(25,(L?1:-1)*(w.toe||0)*Z)),done=hasCam(k)&&hasToe(k);
    return `<g transform="rotate(${rot.toFixed(2)} ${x} ${y})"><rect x="${x-14}" y="${y-37}" width="28" height="74" rx="8" fill="#1d1d20" stroke="var(--tyre)" stroke-width="2"/><path d="M${x-14} ${y-22}h28M${x-14} ${y-8}h28M${x-14} ${y+8}h28M${x-14} ${y+22}h28" stroke="#3d3d42" stroke-width="2"/>${hasToe(k)&&w.toe!=null?`<path d="M${x} ${y-62}V${y+58}" stroke="var(--heroink)" stroke-width="2" stroke-dasharray="4 5"/>`:""}</g>${done?`<g transform="translate(${L?x-14:x+14} ${y-37})"><circle r="10" fill="#0b7a43"/><path d="M-4.5 .5l3 3 6-6.5" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`:""}`; };
  const label=k=>{ const [,y]=P[k],w=R.wheel[k]||{},L=CORNERS[k].side==="L",x=L?2:358,a=L?"start":"end";
    return `<g text-anchor="${a}"><text class="k" x="${x}" y="${y-27}">Campan.</text><text class="v" x="${x}" y="${y-6}">${w.camber!=null?fmt(w.camber)+"°":"–"}</text><text class="k" x="${x}" y="${y+18}">Converg.</text><text class="v" x="${x}" y="${y+39}">${w.toe!=null?(SET.unit==="mm"?fmt(toeMm(w.toe),1)+" mm":fmt(w.toe)+"°"):"–"}</text></g><rect class="hit" x="${L?0:236}" y="${y-60}" width="124" height="120" data-wheel="${k}" role="button" tabindex="0" aria-label="${CORNERS[k].it}: apri i passi"/>`; };
  const a=(R.thrustAngle||0)*Z*D;
  return `<svg viewBox="0 0 360 470" role="group" aria-label="Auto vista dall'alto. Gli angoli delle ruote sono disegnati dieci volte più grandi.">
  <ellipse cx="180" cy="246" rx="86" ry="196" fill="#000" opacity=".13"/>
  ${wheel("FL")}${wheel("FR")}${wheel("RL")}${wheel("RR")}
  <path d="M96 190c-9-5-17-4-19 3-1 6 8 10 20 9zM264 190c9-5 17-4 19 3 1 6-8 10-20 9z" fill="#a30f17"/>
  <path d="M180 34c32 0 58 7 68 27 8 18 5 32 4 50-2 30 9 52 9 98v104c0 32-7 50-7 76 0 20-3 36-14 44-13 9-34 12-60 12s-47-3-60-12c-11-8-14-24-14-44 0-26-7-44-7-76V209c0-46 11-68 9-98-1-18-4-32 4-50 10-20 36-27 68-27z" fill="#c8161f"/>
  <path d="M180 41c27 0 50 5 59 20-14-7-35-10-59-10s-45 3-59 10c9-15 32-20 59-20z" fill="#e2434a"/>
  <path d="M124 78c4 40 2 66-6 92M236 78c-4 40-2 66 6 92" stroke="#9c0d15" stroke-width="2.5" fill="none"/>
  <path d="M165 45h9v113h-9zM186 45h9v113h-9zM163 232h11v130h-11zM186 232h11v130h-11z" fill="#fff"/>
  <path d="M112 186c18-17 42-23 68-23s50 6 68 23l-13 42c-15-6-34-8-55-8s-40 2-55 8z" fill="#20262c"/><path d="M122 187c10-9 25-14 41-16l-15 49-14 4z" fill="#4c5a66"/>
  <path d="M110 200l14 40c-2 36-2 70 0 100l-10 24c-5-38-7-120-4-164zM250 200l-14 40c2 36 2 70 0 100l10 24c5-38 7-120 4-164z" fill="#20262c"/>
  <path d="M125 362c16 5 34 7 55 7s39-2 55-7l9 34c-16 9-38 13-64 13s-48-4-64-13z" fill="#20262c"/>
  <g fill="#fff7d6" stroke="#8d0b12" stroke-width="2"><ellipse cx="131" cy="66" rx="10" ry="13" transform="rotate(24 131 66)"/><ellipse cx="229" cy="66" rx="10" ry="13" transform="rotate(-24 229 66)"/></g>
  <path d="M121 416c4 7 10 11 18 14M239 416c-4 7-10 11-18 14" stroke="#ff8a80" stroke-width="6" stroke-linecap="round" fill="none"/>
  ${R.thrustAngle!=null?`<path d="M180 346L${(180-Math.sin(a)*300).toFixed(1)} ${(346-Math.cos(a)*300).toFixed(1)}" stroke="#161616" stroke-width="3" stroke-dasharray="8 6"/>`:""}
  ${["FL","FR","RL","RR"].map(label).join("")}</svg>`;
}
const G_ICON={floor:`<svg viewBox="0 0 40 40"><path d="M4 31h32" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><rect x="8" y="21" width="24" height="7" rx="2.5" fill="var(--btn)"/><circle cx="20" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M20 4v3M20 17v2" stroke="currentColor" stroke-width="2.5"/></svg>`,
  cam:`<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" stroke-width="4"/><rect x="16.5" y="3" width="7" height="34" rx="2" fill="var(--btn)"/><rect x="13" y="12" width="14" height="16" rx="3" fill="var(--btn)"/></svg>`,
  toe:`<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" stroke-width="4"/><rect x="3" y="16.5" width="34" height="7" rx="2" fill="var(--btn)"/><rect x="12" y="13" width="16" height="14" rx="3" fill="var(--btn)"/></svg>`};
let OPEN=new Set();
function renderSteps(){
  const f=flow();
  $("steps").innerHTML=["floor","cam","toe"].map(g=>{ const l=f.filter(s=>s.g===g);
    return `<details class="stage" data-g="${g}" ${OPEN.has(g)?"open":""}><summary>${G_ICON[g]}<div><h3>${GROUP[g]}</h3><p class="small soft">${{floor:"Solo il pezzo centrale, a terra",cam:"Barra in verticale, senza fretta",toe:"Barra in orizzontale, tutto di seguito"}[g]}</p></div><span class="dots" role="img" aria-label="${l.filter(s=>s.done).length} di ${l.length} fatti">${l.map(s=>`<i class="${s.done?"on":""}"></i>`).join("")}</span></summary>
    <div class="steps">${l.map(s=>`<div><span>${s.title}${s.opt?' <span class="small soft">facoltativo</span>':""}</span><b>${s.g==="cam"&&s.done?fmt(compute().wheel[s.id.slice(2)].camber)+"°":s.g==="floor"&&s.done?fmt(S[s.id].roll)+"°":""}</b><button data-step="${s.id}" aria-label="${s.done?"Rifai":"Misura"} ${GROUP[g]} ${s.title}">${s.done?"Rifai":"Misura"}</button></div>`).join("")}</div></details>`; }).join("");
  document.querySelectorAll(".stage").forEach(d=>d.ontoggle=()=>d.open?OPEN.add(d.dataset.g):OPEN.delete(d.dataset.g));
}
function render(){
  if(S.lost) showWarn(LOST); else if(warnTxt===LOST) showWarn("");
  const R=compute();
  if(TAB==="misura"){
    if(document.activeElement!==$("carName")) $("carName").value=S.car||"";
    $("carSvg").innerHTML=carDrawing(R); renderSteps();
    const nx=nextStep(), any=flow().some(s=>s.done);
    $("btnNext").textContent=!nx?"Vedi i risultati":any?"Continua: "+(nx.g==="floor"?"pavimento":GROUP[nx.g].toLowerCase()+" "+(nx.id==="check"?"(ricontrollo)":CORNERS[nx.id.replace("C_","")].it.toLowerCase())):"Inizia a misurare";
    $("btnReset").hidden=!any||!$("resetConfirm").hidden;
  }
  if(TAB==="risultati") renderResults(R);
  if(TAB==="filo") renderString();
  if(TAB==="archivio") renderHist();
}

/* ---------------- Risultati ---------------- */
function rangeBar(v,min,max){ const a=num(min),b=num(max); if(v==null||a==null||b==null||b<=a) return "";
  const p=Math.max(2,Math.min(98,25+50*(v-a)/(b-a))); return `<div class="rng" role="img" aria-label="Valore ammesso da ${fmt(a)} a ${fmt(b)} gradi"><i></i><u style="left:${p}%"></u></div>`; }
const delta=(v,o,f)=>v!=null&&o!=null?`<span class="d">prima ${f(o)}</span>`:"";
const hasData=()=>Object.values(S.wheels).some(w=>w.camber!=null||w.hn!=null);
function renderResults(R){
  $("uDeg").setAttribute("aria-pressed",SET.unit==="deg");$("uMm").setAttribute("aria-pressed",SET.unit==="mm");
  if(!hasData()){ $("results").innerHTML=`<div class="empty">${wheelPic(0)}<h2>Ancora nessuna misura</h2><p>Fai il giro delle ruote: i valori compaiono qui man mano.</p><button class="btn main" data-goto="misura">Vai alla misura</button></div>`; return; }
  const H=readHistory(), O=H.find(h=>h.t===CMP), sp=SET.specs, deg=v=>fmt(v)+"°";
  const side=k=>{ const w=R.wheel[k]||{},o=O?O.r.wheel[k]||{}:{},f=k[0]==="F"?"f":"r",L=CORNERS[k].side==="L",rot=Math.max(-28,Math.min(28,(L?-1:1)*(w.camber||0)*6));
    const c1=inSpec(w.camber,sp[f+"CamMin"],sp[f+"CamMax"]),c2=inSpec(w.toe,sp[f+"ToeMin"],sp[f+"ToeMax"]);
    return `<div class="side"><p>${L?"Sinistra":"Destra"}</p><svg viewBox="0 0 120 92" aria-hidden="true"><path d="M8 86h104" stroke="var(--soft)" stroke-width="2.5" stroke-linecap="round"/><path d="M60 4v80" stroke="var(--soft)" stroke-width="1.5" stroke-dasharray="3 4"/><path d="M60 46H${L?116:4}" stroke="var(--soft)" stroke-width="5"/><g transform="rotate(${rot.toFixed(1)} 60 85)"><rect x="45" y="8" width="30" height="77" rx="9" fill="#1d1d20" stroke="var(--tyre)" stroke-width="2"/><rect x="${L?45:71}" y="20" width="4" height="53" rx="2" fill="#c8161f"/></g></svg>
    <div class="val"><span>Campanatura</span><b class="${c1}">${w.camber!=null?deg(w.camber):"–"}</b>${rangeBar(w.camber,sp[f+"CamMin"],sp[f+"CamMax"])}${delta(w.camber,o.camber,deg)}</div>
    <div class="val"><span>Convergenza</span><b class="${c2}">${w.toe!=null?fmtToe(w.toe):"–"}</b>${rangeBar(w.toe,sp[f+"ToeMin"],sp[f+"ToeMax"])}${delta(w.toe,o.toe,fmtToe)}</div></div>`; };
  const word=v=>Math.abs(v)<.05?"Ruote praticamente parallele":v>0?"Ruote convergenti: puntano verso l'interno":"Ruote divergenti: puntano verso l'esterno";
  const axle=(n,a,b,tot)=>`<div class="axle"><div class="top"><h2>${n}</h2>${tot!=null?`<b>Totale ${fmtToe(tot)}</b>`:""}</div>${tot!=null?`<p class="small soft">${word(tot)}</p>`:""}<div class="sides">${side(a)}${side(b)}</div></div>`;
  const diff=(a,b)=>{const x=R.wheel[a],y=R.wheel[b];return x&&y&&x.camber!=null&&y.camber!=null?Math.abs(x.camber-y.camber).toFixed(2).replace(".",",")+"°":null};
  const facts=[["Campanatura, differenza tra i lati davanti",diff("FL","FR")],["Campanatura, differenza tra i lati dietro",diff("RL","RR")],["Angolo di spinta",R.thrustAngle!=null?deg(R.thrustAngle):null],["Deriva del giroscopio, già corretta",R.driftTot!=null?deg(R.driftTot):null],["Le tue cinque letture stanno entro",SET.rep?SET.rep.span.toFixed(2).replace(".",",")+"°":null]].filter(x=>x[1]);
  const notes=R.notes.map(t=>/Senza riferimento asse/.test(t)?"La convergenza dietro è divisa a metà tra le due ruote. Per vederla ruota per ruota attiva i passi facoltativi nelle impostazioni.":t);
  if(!nextStep()&&!Object.values(sp).some(v=>num(v)!=null)) notes.push("Inserisci i valori della tua auto nelle impostazioni per sapere se sei nei limiti.");
  notes.push("Con i sensori la convergenza vale circa ±0,2 o 0,3°. Prima di regolarla, controllala con il filo.");
  $("results").innerHTML=`<div class="stack">
    ${H.length?`<div><label for="cmp">Confronta con</label><select id="cmp"><option value="">Nessun confronto</option>${H.map(h=>`<option value="${+h.t}" ${h.t===CMP?"selected":""}>${esc(h.car||"Auto")}, ${new Date(h.t).toLocaleString("it-IT",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}</option>`).join("")}</select></div>`:""}
    ${axle("Davanti","FL","FR",R.totalF)}${axle("Dietro","RL","RR",R.totalR)}
    ${facts.length?`<div class="facts">${facts.map(f=>`<div><span>${f[0]}</span><b>${f[1]}</b></div>`).join("")}</div>`:""}
    <div class="notes small">${notes.map(n=>`<div>${n}</div>`).join("")}</div>
    <div class="two"><button class="btn main" id="btnSave">Salva</button><button class="btn" id="btnShare">Condividi</button></div>
    <p class="small soft">Convergenza: + le ruote puntano verso l'interno, − verso l'esterno. In mm è riferita al cerchio da ${esc(SET.rim)} pollici. Campanatura: − la parte alta pende verso l'auto.</p></div>`;
  if($("cmp")) $("cmp").onchange=e=>{CMP=+e.target.value||null;render()};
}
function saveMeasure(){ const H=readHistory(); H.unshift({t:Date.now(),car:S.car,r:compute(),state:JSON.parse(JSON.stringify(S))});
  $("btnSave").textContent=saveHistory(H)?"Salvata":"Non salvata: memoria piena"; $("btnSave").disabled=true; }
function report(r,car,t){ const v=k=>{const w=r.wheel[k]||{};return `${CORNERS[k].it}: campanatura ${w.camber!=null?fmt(w.camber)+"°":"–"}, convergenza ${w.toe!=null?fmtToe(w.toe):"–"}`};
  return [`Assetto ${car||"auto"}, ${new Date(t).toLocaleString("it-IT",{dateStyle:"medium",timeStyle:"short"})}`,...["FL","FR","RL","RR"].map(v),r.totalF!=null?"Convergenza totale davanti: "+fmtToe(r.totalF):"",r.totalR!=null?"Convergenza totale dietro: "+fmtToe(r.totalR):"","Misurato con Squadra"].filter(Boolean).join("\n"); }
async function share(text,btn){ const old=btn.textContent;
  if(navigator.share){ try{await navigator.share({text})}catch(e){} return; }
  try{await navigator.clipboard.writeText(text);btn.textContent="Copiato"}catch(e){btn.textContent="Non riuscito"} setTimeout(()=>btn.textContent=old,1500); }

/* ---------------- Filo ---------------- */
const KEYS=["FL","FR","RL","RR"];
function buildString(){
  const sv=load("squadra.string",{});
  $("filoPic").innerHTML=`<svg viewBox="0 0 360 214" style="width:100%" role="img" aria-label="Auto dall'alto con un filo per lato; dal filo si misura il bordo davanti e il bordo dietro di ogni cerchio"><rect width="360" height="214" rx="20" fill="var(--hero)"/><rect x="62" y="62" width="236" height="90" rx="34" fill="#c8161f"/><rect x="128" y="72" width="108" height="70" rx="16" fill="#20262c"/><g fill="#1d1d20"><rect x="92" y="46" width="46" height="18" rx="5"/><rect x="230" y="46" width="46" height="18" rx="5"/><rect x="92" y="150" width="46" height="18" rx="5"/><rect x="230" y="150" width="46" height="18" rx="5"/></g><path d="M20 24h320M20 190h320" stroke="var(--heroink)" stroke-width="2.5"/><path d="M97 26v18M133 26v18" stroke="var(--red)" stroke-width="3"/><g fill="var(--heroink)" font-size="13" font-weight="700" text-anchor="middle"><text x="88" y="16">davanti</text><text x="146" y="16">dietro</text><text x="38" y="111">muso</text></g></svg>`;
  $("sGrid").innerHTML=KEYS.map(k=>`<div class="wheelin"><h3>${CORNERS[k].it}</h3><label for="s${k}f">Bordo davanti</label><input id="s${k}f" inputmode="decimal"><label for="s${k}r">Bordo dietro</label><input id="s${k}r" inputmode="decimal"><p class="r" id="s${k}o"></p></div>`).join("");
  KEYS.forEach(k=>["f","r"].forEach(p=>{const el=$("s"+k+p);el.value=sv[k+p]??"";el.oninput=renderString}));
  $("sRim").value=sv.rim??SET.rim; $("sRim").oninput=renderString;
  for(const i of ["tf","tr"]){$(i).value=SET[i]??"";$(i).oninput=e=>{SET[i]=e.target.value;save();renderString()}}
}
function renderString(){
  const inch=num($("sRim").value), rim=(inch>0?inch:17)*25.4, o={rim:$("sRim").value}, toe={};
  KEYS.forEach(k=>{const f=num($("s"+k+"f").value),r=num($("s"+k+"r").value);o[k+"f"]=$("s"+k+"f").value;o[k+"r"]=$("s"+k+"r").value;
    if(f!=null&&r!=null) toe[k]={deg:Math.atan((f-r)/rim)/D,mm:f-r}; $("s"+k+"o").textContent=toe[k]?fmt(toe[k].deg)+"°":"";});
  try{localStorage.setItem("squadra.string",JSON.stringify(o))}catch(e){}
  const tot=(a,b)=>toe[a]&&toe[b]?fmt(toe[a].deg+toe[b].deg)+"°, "+fmt(toe[a].mm+toe[b].mm,1)+" mm":"–";
  $("sOut").innerHTML=`<div><span>Totale davanti</span><b>${tot("FL","FR")}</b></div><div><span>Totale dietro</span><b>${tot("RL","RR")}</b></div>`;
  const a=num($("tf").value),b=num($("tr").value),d=a!=null&&b!=null?(a-b)/2:null, mm=x=>Math.abs(x).toFixed(1).replace(".",",");
  $("trackOut").textContent=d==null?"":Math.abs(d)<.05?"Carreggiate uguali: il filo sta alla stessa distanza dai mozzi davanti e dietro.":`Con i cerchi uguali, il filo deve stare ${mm(d)} mm più vicino al mozzo ${d>0?"davanti":"dietro"}. I valori iniziali sono quelli della Abarth 595.`;
}

/* ---------------- Archivio ---------------- */
let DEL=null;
function renderHist(){
  const H=readHistory();
  $("histList").innerHTML=H.length?H.map(h=>`<div class="hist"><h3>${esc(h.car||"Auto")}</h3><p class="small soft">${new Date(h.t).toLocaleString("it-IT",{dateStyle:"long",timeStyle:"short"})}</p>
    <div class="nums">${KEYS.map(k=>{const w=h.r.wheel[k]||{};return `<span>${CORNERS[k].ab} <b>${w.camber!=null?fmt(w.camber)+"°":"–"}</b> / <b>${w.toe!=null?fmtToe(w.toe):"–"}</b></span>`}).join("")}</div>
    <div class="act">${DEL===h.t?`<button data-delyes="${+h.t}" style="background:var(--btn);color:#fff">Elimina davvero</button><button data-delno>Annulla</button>`:`<button data-load="${+h.t}">Apri</button><button data-cmp="${+h.t}">Confronta</button><button data-del="${+h.t}">Elimina</button>`}</div></div>`).join("")+`<p class="small soft" style="margin-top:12px">Per ogni ruota: campanatura / convergenza.</p>`
    :`<div class="empty">${wheelPic(-90)}<h2>Archivio vuoto</h2><p>Salva una misura prima di regolare l'auto: poi potrai confrontare prima e dopo.</p><button class="btn main" data-goto="misura">Vai alla misura</button></div>`;
}

/* ---------------- Impostazioni e guida ---------------- */
function renderSettings(){
  $("setRim").value=SET.rim; $("setRim").oninput=e=>{const v=num(e.target.value);SET.rim=v>0?v:17;save()};
  $("setVoice").checked=!!SET.voice;$("setVoice").onchange=e=>{SET.voice=e.target.checked;save();say("Voce attiva")};
  $("setExtra").checked=!!SET.extra;$("setExtra").onchange=e=>{SET.extra=e.target.checked;save()};
  $("doorOut").innerHTML=(DOOR_MSG?esc(DOOR_MSG)+" ":"")+(SET.camOffT?"Correzione attiva: <b>"+fmt(SET.camOff)+"°</b>, dal "+new Date(SET.camOffT).toLocaleDateString("it-IT")+".":"Non ancora fatta.");
  $("doorClear").hidden=!SET.camOffT;
  $("repOut").innerHTML=SET.rep?`Le ultime ${SET.rep.n} letture stanno entro <b>${SET.rep.span.toFixed(2).replace(".",",")}°</b>. ${SET.rep.span<=.15?"Ottimo: una lettura basta.":SET.rep.span<=.3?"Discreto: fai due letture e usa la media.":"Troppo: controlla punte, incastri e appoggio."}`:"Non ancora fatta.";
  const f=[["fCam","Campanatura davanti"],["fToe","Convergenza davanti"],["rCam","Campanatura dietro"],["rToe","Convergenza dietro"]];
  $("specGrid").innerHTML=f.map(([k,l])=>`<div class="spec"><h3>${l}</h3>${["Min","Max"].map(m=>`<label for="sp${k}${m}">${m==="Min"?"da":"a"}</label><input id="sp${k}${m}" value="${esc(SET.specs[k+m]??"")}" aria-label="${l}, ${m==="Min"?"minimo":"massimo"}">`).join("")}</div>`).join("");
  f.forEach(([k])=>["Min","Max"].forEach(m=>{$("sp"+k+m).oninput=e=>{SET.specs[k+m]=e.target.value;save()}}));
}
const TIPS=[[()=>wheelPic(0).replace(/<g transform="rotate\(0 60 60\)">.*<\/g>/,""),"Prepara l'auto","Pavimento piano, gomme alla pressione giusta, volante dritto. Avanti e indietro di un metro, poi marcia inserita e freno a mano. Attiva il blocco rotazione del telefono."],
  [()=>floorPic,"Pavimento","Solo il pezzo centrale a terra, tra le ruote anteriori, parte alta verso il muso. Poi monta i bracci e non smontarli più fino alla fine."],
  [()=>wheelPic(0),"Campanatura","Barra in verticale, parte alta del telefono in su, su tutte le ruote. Le 4 punte sul metallo del cerchio, mai sulla gomma."],
  [()=>wheelPic(-90),"Convergenza","Barra in orizzontale. Guardando la ruota, la parte alta del telefono sta sempre alla tua sinistra, su tutti e due i lati dell'auto. Così un difetto dell'attrezzo si annulla."],
  [()=>doorPic(0),"Tutto di seguito","Il giro della convergenza va fatto in 2-3 minuti, senza cambiare app. Se lo schermo si blocca, l'app annulla il giro. Alla fine rimisuri la prima ruota."]];
TIPS[4][0]=()=>`<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="66" r="44" fill="none" stroke="currentColor" stroke-width="7"/><path d="M60 40v27l17 11M50 8h20M60 8v12" stroke="#c8161f" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
$("tips").innerHTML=TIPS.map(([p,t,x])=>`<div class="tip">${p()}<div><h3>${t}</h3><p>${x}</p></div></div>`).join("");

/* ---------------- eventi ---------------- */
function measureNow(id){ ensureSensors(); openMeasure(id); }
document.addEventListener("click",e=>{
  const w=e.target.closest("[data-wheel]"); if(w){ OPEN=new Set(["cam","toe"]); renderSteps(); $("steps").scrollIntoView({behavior:"smooth"}); return; }
  const b=e.target.closest("button"); if(!b) return; const d=b.dataset;
  if(d.tab) go(d.tab); if(d.goto) go(d.goto); if(d.step) measureNow(d.step);
  if(d.open){ $(d.open).hidden=false; $(d.open).scrollTop=0; if(d.open==="settings") renderSettings(); }
  if("close" in d){ b.closest(".sheet").hidden=true; render(); }
  if("door" in d){ DOOR_MSG=""; measureNow("doorA"); } if("rep" in d) measureNow("rep");
  if("doorclear" in d){ SET.camOff=0;SET.camOffT=null;DOOR_MSG="";save();renderSettings(); }
  if(d.load){ const h=readHistory().find(h=>h.t===+d.load); if(h){S=Object.assign({floor:null,floorR:null,center:null,wheels:{},check:null,car:""},JSON.parse(JSON.stringify(h.state))); save(); CMP=null; go("risultati");} }
  if(d.cmp){ CMP=+d.cmp; go("risultati"); }
  if(d.del){ DEL=+d.del; renderHist(); } if("delno" in d){ DEL=null; renderHist(); }
  if(d.delyes){ saveHistory(readHistory().filter(h=>h.t!==+d.delyes)); if(CMP===+d.delyes) CMP=null; DEL=null; renderHist(); }
  if(b.id==="btnSave") saveMeasure(); if(b.id==="btnShare") share(report(compute(),S.car,Date.now()),b);
});
document.addEventListener("keydown",e=>{ if((e.key==="Enter"||e.key===" ")&&e.target.dataset&&e.target.dataset.wheel){e.preventDefault();e.target.dispatchEvent(new MouseEvent("click",{bubbles:true}))} });
$("btnNext").onclick=()=>{ const nx=nextStep(); nx?measureNow(nx.id):go("risultati"); };
$("btnReset").onclick=()=>{$("resetConfirm").hidden=false;$("btnReset").hidden=true};
$("resetNo").onclick=()=>{$("resetConfirm").hidden=true;render()};
$("resetYes").onclick=()=>{S={floor:null,floorR:null,center:null,wheels:{},check:null,lost:false,car:S.car};save();$("resetConfirm").hidden=true;render();scrollTo(0,0)};
$("carName").oninput=e=>{S.car=e.target.value;save()};
$("uDeg").onclick=()=>{SET.unit="deg";save();render()}; $("uMm").onclick=()=>{SET.unit="mm";save();render()};
$("sClear").onclick=()=>{KEYS.forEach(k=>["f","r"].forEach(p=>$("s"+k+p).value=""));renderString()};

// ?demo: valori di esempio, senza toccare quelli salvati
if(location.search.includes("demo")){
  const t=Date.now(), sid=SID; save=()=>{};
  S={car:"Esempio",floor:{roll:.15,t},floorR:null,center:{hn:180,t:t-1000,sid},check:{hn:180.33,t:t+120000,sid},
     wheels:{FL:{camber:-.95,hn:179.85,t,sid},FR:{camber:-1.35,hn:-.05,t:t+30000,sid},RR:{camber:-1.6,hn:-.12,t:t+60000,sid},RL:{camber:-1.2,hn:180.31,t:t+90000,sid}}};
} else dropRound();
if(!window.isSecureContext) showWarn("Apri l'app da un indirizzo https, altrimenti il telefono non dà accesso ai sensori.");
if("serviceWorker" in navigator&&location.protocol==="https:") navigator.serviceWorker.register("sw.js").catch(()=>{});
try{ if(typeof DeviceOrientationEvent!=="undefined"&&typeof DeviceOrientationEvent.requestPermission!=="function") listen(); }catch(e){}
buildString(); go("misura");
