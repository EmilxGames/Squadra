"use strict";
/* Squadra: sensori e schermata di misura. */
const $=id=>document.getElementById(id);
let live=null, sensorOK=false, buf=[];
function onOri(e){
  if(e.alpha==null||e.beta==null||e.gamma==null) return;
  const M=rotM(e.alpha,e.beta,e.gamma), n=[M[0][2],M[1][2],M[2][2]], x=[M[0][0],M[1][0],M[2][0]], now=performance.now();
  live={n,x,yz:M[2][1],...derive(n,x),t:now}; sensorOK=true;
  buf.push(live); while(buf.length&&now-buf[0].t>1000) buf.shift();
  if(M_ON) tick();
}
let warnTxt="";
function showWarn(t){warnTxt=t;$("sensorWarn").textContent=t;$("sensorWarn").hidden=!t}
async function ensureSensors(){
  try{
    if(typeof DeviceOrientationEvent!=="undefined"&&typeof DeviceOrientationEvent.requestPermission==="function"){
      const r=await DeviceOrientationEvent.requestPermission();
      if(r!=="granted"){showWarn("Permesso ai sensori negato. Chiudi del tutto l'app, riaprila e tocca «Consenti».");return false}
    }
  }catch(err){showWarn("Non riesco a chiedere il permesso dei sensori: "+err.message);return false}
  listen(); return true;
}
function listen(){ if(!window._oriOn){window.addEventListener("deviceorientation",onOri);window._oriOn=true} }

/* ---------------- suoni e voce ---------------- */
let audio=null;
function beep(f=880,ms=120){try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;g.gain.value=.15;o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+ms/1000)}catch(e){} try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}}
function say(t){ if(!SET.voice) return; try{const u=new SpeechSynthesisUtterance(t);u.lang="it-IT";speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){} }
const spoken=v=>(v<-.004?"meno ":"")+Math.abs(v).toFixed(1).replace(".",",")+" gradi";

/* ---------------- schermata ---------------- */
let M_ON=false, MODE=null, phase="idle", acc=null, accStart=0, countEnd=0, lastSec=0, wakeLock=null;
const STAB=0.06, HOLD_MS=1500, COUNT_MS=3000;
const isCam=id=>id.startsWith("C_")||id.startsWith("door")||id==="rep", isFloor=id=>id==="floor"||id==="floorR";
const TOE="Barra in orizzontale, le 4 punte sull'anello metallico. Parte alta del telefono alla tua sinistra.";
const INFO={
  floor:["Pavimento","Tra le ruote anteriori","Solo il pezzo centrale, senza bracci. A terra, schermo in su, parte alta verso il muso."],
  floorR:["Pavimento","Tra le ruote posteriori","Come davanti: a terra, schermo in su, parte alta verso il muso. Serve se il pavimento non è uniforme."],
  center:["Convergenza","Asse dell'auto","Telefono contro una riga dritta parallela all'auto, sul lato sinistro. Parte alta alla tua sinistra."],
  check:["Convergenza, ricontrollo","Anteriore sinistra","Rimetti l'attrezzo come la prima volta. "+TOE],
  doorA:["Prova della porta","Prima faccia","Barra in verticale su una faccia della porta, parte alta in su. La porta deve restare ferma."],
  doorB:["Prova della porta","Seconda faccia","Ora l'altra faccia, nello stesso punto e alla stessa altezza. Non muovere la porta."]};
function info(id){
  if(id==="rep") return ["Cinque letture","Lettura "+(REP.length+1)+" di 5",REP.length?"Stacca l'attrezzo e riappoggialo negli stessi punti.":"Scegli una ruota. Barra in verticale, parte alta in su."];
  return INFO[id]||(isCam(id)?["Campanatura",CORNERS[id.slice(2)].it,"Barra in verticale, parte alta del telefono in su. Due punte in alto, due in basso."]:["Convergenza",CORNERS[id].it,TOE]);
}
// ruota con l'attrezzo; ang = verso della parte alta del telefono, in senso orario da "in su"
const tool=(a,c)=>`<g transform="rotate(${a} 60 60)"><rect x="55" y="6" width="10" height="108" rx="2" fill="${c}"/><rect x="48" y="13" width="24" height="7" rx="1.5" fill="${c}"/><rect x="48" y="100" width="24" height="7" rx="1.5" fill="${c}"/><rect x="45" y="34" width="30" height="52" rx="6" fill="${c}"/><rect x="48.5" y="37.5" width="23" height="45" rx="4" fill="#161616"/><circle cx="60" cy="43" r="2.2" fill="#fff"/></g>`;
function wheelPic(ang){
  const sp=[0,72,144,216,288].map(a=>`<rect x="55.5" y="16" width="9" height="36" rx="4" fill="#c9c6bc" transform="rotate(${a} 60 60)"/>`).join("");
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="59" fill="#26262a"/><circle cx="60" cy="60" r="46" fill="#e9e6dc"/><circle cx="60" cy="60" r="41" fill="#6d6b66"/>${sp}<circle cx="60" cy="60" r="11" fill="#e9e6dc"/>${tool(ang,"#c8161f")}</svg>`;
}
const floorPic=`<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="26" y="4" width="68" height="112" rx="24" fill="none" stroke="currentColor" stroke-width="3"/><g fill="#26262a"><rect x="17" y="18" width="11" height="25" rx="3"/><rect x="92" y="18" width="11" height="25" rx="3"/><rect x="17" y="78" width="11" height="25" rx="3"/><rect x="92" y="78" width="11" height="25" rx="3"/></g><rect x="49" y="17" width="22" height="34" rx="4" fill="#c8161f"/><rect x="51.5" y="19.5" width="17" height="29" rx="3" fill="#161616"/><circle cx="60" cy="24" r="1.6" fill="#fff"/><path d="M60 72V58m-5 5l5-5 5 5" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const doorPic=b=>`<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="54" y="4" width="12" height="112" fill="#c9c6bc" stroke="#161616" stroke-width="2"/><g ${b?'transform="translate(120 0) scale(-1 1)"':""}><rect x="82" y="14" width="7" height="92" rx="1.5" fill="#c8161f"/><path d="M82 18v8L67 23v-2zM82 94v8L67 99v-2z" fill="#c8161f"/><rect x="89" y="40" width="7" height="40" rx="1.5" fill="#c8161f"/><rect x="96" y="42" width="4" height="36" rx="1.5" fill="#161616"/></g></svg>`;
const picFor=id=>isFloor(id)?floorPic:id==="doorA"?doorPic(0):id==="doorB"?doorPic(1):wheelPic(isCam(id)?0:-90);

function openMeasure(id){
  if(id==="rep"&&!M_ON) REP=[];
  MODE=id; M_ON=true; phase="idle"; acc=null;
  const I=info(id), f=flow(), st=f.find(s=>s.id===id);
  $("mGroup").textContent=I[0]; $("mTitle").textContent=I[1]; $("mHow").textContent=I[2]; $("mPic").innerHTML=picFor(id);
  $("mSkip").hidden=!(st&&st.opt);
  $("mGo").textContent="Acquisisci";$("mGo").disabled=false;$("mFill").style.transform="scaleX(0)";
  look(""); setStatus(""); $("measure").hidden=false; document.body.style.overflow="hidden";
  keepAwake(); layout(); tick();
  setTimeout(()=>{ if(M_ON&&!sensorOK) setStatus("Nessun dato dai sensori. Apri l'app sul telefono e dai il permesso.") },2000);
}
function closeMeasure(){
  M_ON=false;phase="idle";$("measure").hidden=true;document.body.style.overflow="";
  try{wakeLock&&wakeLock.release();wakeLock=null}catch(e){}
  if(typeof renderSettings==="function"&&!$("settings").hidden) renderSettings(); render();
}
function keepAwake(){try{!wakeLock&&navigator.wakeLock&&navigator.wakeLock.request("screen").then(l=>{wakeLock=l;l.addEventListener("release",()=>{wakeLock=null})}).catch(()=>{})}catch(e){}}
function setStatus(t){ if($("mStatus").textContent!==t) $("mStatus").textContent=t }
function look(c){ // stato -> colore di fondo
  const m=$("measure"); for(const k of ["hold","go","done"]) m.classList.toggle(k,k===c);
  m.classList.toggle("busy",phase==="count"||phase==="wait"||phase==="acq");
}
// Se lo schermo è bloccato in verticale ma il telefono è coricato, la schermata si gira da sola.
let rot=false;
function layout(){
  const wide=innerWidth>innerHeight, toe=MODE&&!isFloor(MODE)&&!isCam(MODE), u=live&&Math.abs(live.camber)<40?live.x[2]:0;
  rot=!wide&&toe&&(rot?u>.5:u>.75);
  $("measure").classList.toggle("rot",rot); $("measure").classList.toggle("land",rot||(wide&&innerHeight<560));
}
addEventListener("resize",()=>{if(M_ON)layout()});

const std=a=>{const m=a.reduce((p,c)=>p+c,0)/a.length;return Math.sqrt(a.reduce((p,c)=>p+(c-m)*(c-m),0)/a.length)};
function stable(){
  if(buf.length<15) return false;
  const h0=buf[0].hn;
  if(isFloor(MODE)) return std(buf.map(b=>b.roll))<STAB&&std(buf.map(b=>b.pitch))<STAB;
  // in verticale conta solo la campanatura; la direzione serve per la convergenza
  return std(buf.map(b=>b.camber))<STAB&&std(buf.map(b=>wrap(b.hn-h0)))<STAB;
}
// verso del telefono: x = lato destro (tasto di accensione), y = parte alta
function wrongPose(L){
  if(isFloor(MODE)) return L.n[2]<.94?"Appoggialo piatto, schermo in su":"";
  if(Math.abs(L.camber)>15) return isCam(MODE)?"Appoggialo dritto, in verticale":"Appoggialo dritto, in orizzontale";
  if(isCam(MODE)) return L.yz<.8?"Parte alta del telefono in su":"";
  if(L.x[2]<.8) return "Parte alta del telefono alla tua sinistra";
  const f=S.wheels.FL; // ruota sul lato giusto? confronto con la prima della stessa sessione
  if(f&&f.sid===SID&&MODE!=="FL"&&MODE!=="center"){
    const want=CORNERS[MODE]&&CORNERS[MODE].side==="R"?180:0;
    if(Math.abs(wrap(L.hn-f.hn-want))>45) return want?"Questo è il lato sinistro: passa a destra":"Questo è il lato destro: passa a sinistra";
  }
  return "";
}
function tick(){
  if(!M_ON) return;
  const L=live, now=performance.now(), toe=!isFloor(MODE)&&!isCam(MODE); layout();
  if(phase==="count"){
    const left=Math.max(1,Math.ceil((countEnd-now)/1000)); $("mBig").textContent=left; $("mCap").textContent="mani sull'attrezzo";
    if(isFloor(MODE)) $("mCap").textContent="togli le mani";
    if(left!==lastSec){lastSec=left;beep(660,60)}
    setStatus("Preparati"); look("hold"); if(now>=countEnd) phase="wait"; return;
  }
  if(phase!=="done"){
    if(toe){ const t0=S.wheels.FL&&S.wheels.FL.sid===SID&&MODE!=="FL"?S.wheels.FL.t:null, s=t0?Math.round((Date.now()-t0)/1000):null;
      $("mBig").textContent=s!=null?Math.floor(s/60)+":"+String(s%60).padStart(2,"0"):""; $("mCap").textContent=s==null?"":s>300?"giro lento: meglio sotto i 3 minuti":"tempo del giro"; }
    else { $("mBig").textContent=L?fmt(isFloor(MODE)?L.roll:L.camber,isFloor(MODE)||Math.abs(L.camber)<10?2:0)+"°":""; $("mCap").textContent=L?(isFloor(MODE)?"pendenza verso il lato":"lettura dal vivo"):""; }
  }
  if(phase==="idle"&&L&&sensorOK){ const b=wrongPose(L); setStatus(b||"In posizione"); }
  if(phase==="wait"||phase==="acq"){
    const bad=L&&wrongPose(L);
    if(bad||!stable()){ phase="wait";acc=null;$("mFill").style.transform="scaleX(0)";look("hold");setStatus(bad||"Tieni fermo");return; }
    if(phase==="wait"){phase="acq";acc={n:[0,0,0],x:[0,0,0],k:0};accStart=now}
    if(L!==acc.last){ for(let i=0;i<3;i++){acc.n[i]+=L.n[i];acc.x[i]+=L.x[i]} acc.k++; acc.last=L; }
    const p=Math.min(1,(now-accStart)/HOLD_MS); look("go"); $("mFill").style.transform=`scaleX(${p})`; setStatus("Fermo così");
    if(p>=1) finish();
  }
}
function startCapture(){
  if(phase!=="idle") return;
  try{speechSynthesis.resume()}catch(e){}
  ensureSensors().then(ok=>{ if(!ok){closeMeasure();return}
    try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume()}catch(e){}
    phase="count";lastSec=0;countEnd=performance.now()+(isFloor(MODE)?6000:COUNT_MS);$("mGo").textContent="Annulla";buf=[];tick();
    const loop=()=>{ if(M_ON&&(phase==="count"||phase==="wait"||phase==="acq")){ tick(); setTimeout(loop,100);} }; loop();
  });
}
function cancelCapture(){ phase="idle";acc=null;$("mGo").textContent="Acquisisci";$("mFill").style.transform="scaleX(0)";look("");setStatus("");tick(); }

let DOOR=null, DOOR_MSG="", REP=[];
function doorDone(a,b){ const o=(a+b)/2; // stessa porta, normali opposte: resta solo l'errore fisso
  if(Math.abs(o)>3){ DOOR_MSG="Prova non valida: letture "+fmt(a)+"° e "+fmt(b)+"°. Controlla che la porta sia ferma e ripeti."; return; }
  SET.camOff=o; SET.camOffT=Date.now(); DOOR_MSG="Letture "+fmt(a)+"° e "+fmt(b)+"°.";
}
function repDone(){ SET.rep={sd:Math.sqrt(REP.reduce((p,c)=>p+(c-REP.reduce((a,b)=>a+b,0)/REP.length)**2,0)/(REP.length-1)),span:Math.max(...REP)-Math.min(...REP),n:REP.length,t:Date.now()}; }
function finish(){
  phase="done";
  const d=derive(acc.n.map(v=>v/acc.k),acc.x.map(v=>v/acc.k)), t=Date.now(), cam=isCam(MODE); let next=null, words="Fatto";
  if(isFloor(MODE)) S[MODE]={roll:d.roll,t};
  else if(MODE==="doorA") DOOR=d.camber;
  else if(MODE==="doorB") doorDone(DOOR,d.camber);
  else if(MODE==="rep"){ REP.push(d.camber); if(REP.length<5) next="rep"; else repDone(); }
  else if(MODE==="center") S.center={hn:d.hn,t,sid:SID};
  else if(MODE==="check") S.check={hn:d.hn,camber:d.camber,t,sid:SID};
  else if(cam){const k=MODE.slice(2); S.wheels[k]={...(S.wheels[k]||{}),camber:d.camber,off:SET.camOff||0,camT:t}; words=spoken(compute().wheel[k].camber);}
  else S.wheels[MODE]={...(S.wheels[MODE]||{}),hn:d.hn,t,sid:SID};
  if(MODE==="FL") S.check=null;
  if(CORNERS[MODE]) S.lost=false;
  save(); beep(1046,160); look("done"); $("mFill").style.transform="scaleX(0)"; $("mGo").disabled=true; setStatus("Fatto, stacca pure");
  next=next||nextAfter(MODE); const was=MODE, completed=!next&&!was.startsWith("door")&&was!=="rep";
  if(cam&&was!=="rep"&&!was.startsWith("door")) $("mBig").textContent=fmt(compute().wheel[was.slice(2)].camber)+"°"; $("mCap").textContent="";
  say(words+". "+(next?next==="rep"?"Stacca e riappoggia.":"Ora "+info(next)[0]+", "+info(next)[1]+".":completed?"Misurazione completa.":"Prova finita."));
  setTimeout(()=>{ if(!M_ON||MODE!==was||phase!=="done") return; if(next) openMeasure(next); else { closeMeasure(); if(completed) go("risultati"); } },1400);
}

/* ---------------- app in secondo piano ---------------- */
const LOST="Lo schermo si è bloccato o hai cambiato app a metà del giro. La convergenza va rifatta sulle quattro ruote, la campanatura resta valida.";
document.addEventListener("visibilitychange",()=>{
  if(document.hidden){ SID=newSid(); buf=[]; live=null; const lost=dropRound();
    if(M_ON&&phase!=="idle"&&phase!=="done"){ cancelCapture(); setStatus("Interrotto: premi di nuovo «Acquisisci»"); }
    if(lost){ if(M_ON&&!isFloor(MODE)&&!isCam(MODE)) closeMeasure(); else render(); } }
  else if(M_ON) keepAwake();
});
$("mGo").onclick=()=>phase==="idle"?startCapture():phase==="done"?0:cancelCapture();
$("mClose").onclick=closeMeasure;
$("mSkip").onclick=()=>{ if(phase!=="idle") return; const nx=nextAfter(MODE); nx&&nx!==MODE?openMeasure(nx):closeMeasure() };
