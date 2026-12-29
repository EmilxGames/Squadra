"use strict";
/* Squadra: stato, matematica e formattazione. Nessun elemento grafico qui dentro. */
const CORNERS={FL:{it:"Anteriore sinistra",ab:"AS",side:"L"},FR:{it:"Anteriore destra",ab:"AD",side:"R"},RR:{it:"Posteriore destra",ab:"PD",side:"R"},RL:{it:"Posteriore sinistra",ab:"PS",side:"L"}};
const newSid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
let SID=newSid(); // sessione giroscopio: cambia se l'app va in secondo piano
const DEF_SPECS={fToeMin:"",fToeMax:"",fCamMin:"",fCamMax:"",rToeMin:"",rToeMax:"",rCamMin:"",rCamMax:""};
let S=load("squadra.state",{floor:null,floorR:null,center:null,wheels:{},check:null,car:""});
let SET=load("squadra.settings",{rim:17,unit:"deg",specs:{...DEF_SPECS},camOff:0,camOffT:null,extra:false,voice:true,rep:null,tf:1415,tr:1408});
function load(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v?Object.assign(d,v):d}catch(e){return d}}
function save(){try{localStorage.setItem("squadra.state",JSON.stringify(S));localStorage.setItem("squadra.settings",JSON.stringify(SET))}catch(e){}}

/* ---------------- matematica ---------------- */
const D=Math.PI/180;
const wrap=a=>{a=((a+180)%360+360)%360-180;return a===-180?180:a};
const avgAng=(a,b)=>a+wrap(b-a)/2;
// matrice di rotazione W3C (Z-X'-Y''): vettore dispositivo -> terra (x est, y nord, z su)
function rotM(al,be,ga){
  const cA=Math.cos(al*D),sA=Math.sin(al*D),cB=Math.cos(be*D),sB=Math.sin(be*D),cG=Math.cos(ga*D),sG=Math.sin(ga*D);
  return [[cA*cG-sA*sB*sG,-cB*sA,cA*sG+cG*sA*sB],[cG*sA+cA*sB*sG,cA*cB,sA*sG-cA*cG*sB],[-cB*sG,sB,cB*cG]];
}
// da campione: n = normale allo schermo, x = asse lungo/destra del telefono
function derive(n,x){
  const nl=Math.hypot(n[0],n[1],n[2]);
  const camber=-Math.asin(n[2]/nl)/D;                 // telefono con schermo verso l'esterno
  const hn=Math.atan2(n[1],n[0])/D;                   // direzione orizzontale della normale
  const xl=Math.hypot(x[0],x[1],x[2]);
  const roll=Math.asin(x[2]/xl)/D;                    // telefono piatto: lato destro più alto = +
  const pitch=Math.acos(Math.max(-1,Math.min(1,n[2]/nl)))/D; // quanto il telefono non è piatto
  return {camber,hn,roll,pitch};
}

/* calcolo risultati */
function compute(){
  const W=S.wheels, out={wheel:{},notes:[]};
  for(const k in CORNERS){
    const w=W[k]; if(!w) continue;
    const sgn=CORNERS[k].side==="L"?-1:1, fl=k[0]==="R"&&S.floorR?S.floorR:S.floor;
    // off = errore fisso di telefono e attrezzo (prova della porta), salvato con la misura
    out.wheel[k]=w.camber!=null?{camber:w.camber-(w.off||0)+(fl?sgn*fl.roll:0)}:{};
  }
  // gruppo di sessione: tutte le direzioni devono venire dalla stessa sessione del giroscopio
  if(!S.floor&&Object.values(W).some(w=>w.camber!=null)) out.notes.push("<b>Pavimento non misurato:</b> la sua pendenza finisce tutta nella campanatura.");
  const T=k=>W[k]&&W[k].hn!=null;
  const base=["FL","FR","RL","RR"].filter(T).map(k=>W[k])[0]; if(!base) return out;
  const sid=base.sid;
  const same=k=>T(k)&&W[k].sid===sid;
  const stale=Object.keys(W).filter(k=>T(k)&&!same(k));
  if(stale.length) out.notes.push("Convergenza di "+stale.map(k=>CORNERS[k].ab).join(", ")+" non confrontabile: misurata in un'altra sessione dell'app. Rimisura tutte e quattro di seguito.");
  // deriva lineare: dalla rimisura della prima ruota
  let drift=0,t0=0;
  if(S.check&&W.FL&&S.check.sid===sid&&same("FL")){
    const dt=(S.check.t-W.FL.t)/1000;
    if(dt>5){drift=wrap(S.check.hn-W.FL.hn)/dt;t0=W.FL.t;out.driftTot=wrap(S.check.hn-W.FL.hn);out.driftRate=drift*60}
  }
  if(out.driftTot!=null&&Math.abs(out.driftTot)>2){
    out.notes.push("<b>Giro della convergenza non valido:</b> tra la prima ruota e il ricontrollo la direzione è cambiata di "+fmt(out.driftTot)+"°. Rifai le quattro ruote."); out.invalid=true; delete out.driftTot; return out; }
  const corr=(h,t)=>h-drift*(t-t0)/1000;
  const hw={};
  for(const k in CORNERS){ if(!same(k)) continue;
    const h=corr(W[k].hn,W[k].t);
    hw[k]=CORNERS[k].side==="L"?h-90:h+90; }
  let center=null;
  if(S.center&&S.center.sid===sid) center=corr(S.center.hn,S.center.t)-90;
  else if(S.center) out.notes.push("Riferimento asse misurato in un'altra sessione: ignorato.");
  let thrust=null;
  if(hw.RL!=null&&hw.RR!=null) thrust=avgAng(hw.RL,hw.RR);
  const toe=(k,ref)=>CORNERS[k].side==="L"?-wrap(hw[k]-ref):wrap(hw[k]-ref);
  // posteriori: rispetto all'asse vettura (o alla linea di spinta se l'asse manca)
  const rRef=center!=null?center:thrust;
  if(rRef!=null) for(const k of ["RL","RR"]) if(hw[k]!=null) out.wheel[k].toe=toe(k,rRef);
  if(thrust!=null){ out.totalR=wrap(hw.RR-hw.RL);
    if(center!=null) out.thrustAngle=wrap(thrust-center); else out.notes.push("Senza riferimento asse, la convergenza posteriore è divisa a metà tra le due ruote e l'angolo di spinta non è misurabile."); }
  // anteriori: rispetto alla linea di spinta (standard d'officina), altrimenti asse
  const fRef=thrust!=null?thrust:center;
  if(fRef!=null) for(const k of ["FL","FR"]) if(hw[k]!=null) out.wheel[k].toe=toe(k,fRef);
  if(hw.FL!=null&&hw.FR!=null) out.totalF=wrap(hw.FR-hw.FL);
  if(fRef==null&&out.totalF!=null) out.notes.push("Misura le posteriori per avere la convergenza della singola ruota anteriore.");
  if(out.driftTot!=null&&Math.abs(out.driftTot)>0.6) out.notes.push("Deriva alta ("+fmt(out.driftTot)+"°): rifai il giro più in fretta e tenendo fermo il telefono.");
  out.thrust=thrust;out.center=center;out.hw=hw;
  return out;
}

/* ---------------- formattazione ---------------- */
const fmt=(v,d=2)=>v==null||isNaN(v)?"—":(v>0?"+":v<0?"−":"")+Math.abs(v).toFixed(d).replace(".",",");
const rimMm=()=>(+SET.rim||17)*25.4;
const toeMm=deg=>Math.tan(deg*D)*rimMm();
function fmtToe(v){ if(v==null) return "—"; return SET.unit==="mm"?fmt(toeMm(v),1)+" mm":fmt(v)+"°"; }
function inSpec(v,min,max){ if(v==null) return ""; const a=parseFloat(String(min).replace(",",".")),b=parseFloat(String(max).replace(",","."));
  if(isNaN(a)&&isNaN(b)) return ""; if((!isNaN(a)&&v<a)||(!isNaN(b)&&v>b)) return "bad"; return "ok"; }
const num=v=>{const x=parseFloat(String(v??"").replace(",","."));return isNaN(x)?null:x};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ---------------- passi della procedura ---------------- */
const ORDER=["FL","FR","RR","RL"];
const hasCam=k=>!!S.wheels[k]&&S.wheels[k].camber!=null, hasToe=k=>!!S.wheels[k]&&S.wheels[k].hn!=null;
function flow(){
  const st=[{id:"floor",g:"floor",title:"Pavimento",done:!!S.floor}];
  if(SET.extra||S.floorR) st.push({id:"floorR",g:"floor",title:"Pavimento dietro",opt:true,done:!!S.floorR});
  for(const k of ORDER) st.push({id:"C_"+k,g:"cam",title:CORNERS[k].it,done:hasCam(k)});
  if(SET.extra||S.center) st.push({id:"center",g:"toe",title:"Asse dell'auto",opt:true,done:!!S.center});
  for(const k of ORDER) st.push({id:k,g:"toe",title:CORNERS[k].it,done:hasToe(k)});
  st.push({id:"check",g:"toe",title:"Ricontrollo anteriore sinistra",done:!!S.check});
  return st;
}
const GROUP={floor:"Pavimento",cam:"Campanatura",toe:"Convergenza"};
const nextStep=()=>flow().find(s=>!s.done&&!s.opt)||null;
function nextAfter(m){
  if(m==="doorA") return "doorB"; if(m==="doorB"||m==="rep") return null;
  const f=flow(), i=f.findIndex(s=>s.id===m), n=f[i+1];
  if(n&&n.opt&&!n.done) return n.id;
  const x=nextStep(); return x?x.id:null;
}

/* ---------------- giro della convergenza interrotto ---------------- */
const roundDone=()=>ORDER.every(hasToe)&&!!S.check;
function dropRound(){ // la convergenza vale solo se il giroscopio resta acceso per tutto il giro
  if(roundDone()) return false;
  let any=!!S.center||!!S.check; for(const k of ORDER){const w=S.wheels[k]; if(w&&w.hn!=null){any=true; delete w.hn;delete w.t;delete w.sid; if(w.camber==null) delete S.wheels[k];}}
  S.center=null;S.check=null; if(any){S.lost=true;save();} return any;
}
const readHistory=()=>load("squadra.history",{list:[]}).list;
const saveHistory=list=>{try{localStorage.setItem("squadra.history",JSON.stringify({list}));return true}catch(e){return false}};
