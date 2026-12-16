/* La configuration est dans config.js (chargé avant ce fichier) */
window.THELAW=THELAW;
document.querySelectorAll("[data-ip]").forEach(e=>e.textContent=THELAW.ip);
document.querySelectorAll("[data-version]").forEach(e=>e.textContent=THELAW.version);
document.querySelectorAll("[data-discord]").forEach(e=>e.href=THELAW.discord);
document.querySelectorAll("[data-capital]").forEach(e=>{if(THELAW.capitalUrl){e.href=THELAW.capitalUrl}else{e.setAttribute("aria-disabled","true");e.removeAttribute("href");e.textContent="Site de Capital City : bientôt"}});
const nc=document.getElementById("nav-compte");
try{if(nc&&localStorage.getItem("tl_connecte")==="1"){nc.textContent="Mon espace";nc.href="espace.html"}}catch(e){}
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("vu");io.unobserve(e.target)}}),{threshold:.12});
const observer=()=>document.querySelectorAll(".reveal:not(.vu)").forEach(e=>io.observe(e));observer();

/* Lecture publique de Firestore par l'API REST (sans charger le SDK) : réglages du site et actualités */
const FSB=()=>THELAW.firebase.projectId&&THELAW.firebase.apiKey?"https://firestore.googleapis.com/v1/projects/"+encodeURIComponent(THELAW.firebase.projectId)+"/databases/(default)/documents":null;
function fsVal(v){if("stringValue"in v)return v.stringValue;if("booleanValue"in v)return v.booleanValue;if("integerValue"in v)return +v.integerValue;if("timestampValue"in v)return new Date(v.timestampValue);
  if("arrayValue"in v)return (v.arrayValue.values||[]).map(fsVal);if("mapValue"in v){const o={};for(const k in (v.mapValue.fields||{}))o[k]=fsVal(v.mapValue.fields[k]);return o}return null}
function fsDoc(d){const o={id:d.name.split("/").pop()};for(const k in (d.fields||{}))o[k]=fsVal(d.fields[k]);return o}
window.reglagesPromise=(async()=>{const b=FSB();if(!b)return null;
  try{const r=await fetch(b+"/reglages/site?key="+encodeURIComponent(THELAW.firebase.apiKey));return r.ok?fsDoc(await r.json()):null}catch(e){return null}})();
async function annoncesPubliees(){const b=FSB();if(!b)return [];
  try{const r=await fetch(b+":runQuery?key="+encodeURIComponent(THELAW.firebase.apiKey),{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({structuredQuery:{from:[{collectionId:"annonces"}],where:{fieldFilter:{field:{fieldPath:"publie"},op:"EQUAL",value:{booleanValue:true}}}}})});
    if(!r.ok)return [];return (await r.json()).filter(x=>x.document).map(x=>fsDoc(x.document)).sort((a,b)=>(b.creeLe||0)-(a.creeLe||0))}catch(e){return []}}
window.reglagesPromise.then(s=>{const b=document.getElementById("bandeau");if(s&&s.banniereActive&&s.banniere&&b){b.textContent=s.banniere;b.hidden=false}});
const dateLongue=d=>d instanceof Date?d.toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"}):"";
function rendreAnnonces(zone,liste){zone.replaceChildren(...liste.map(a=>{const art=document.createElement("article");art.className="actu reveal";
  const d=document.createElement("p");d.className="date";d.textContent=dateLongue(a.creeLe);const h=document.createElement("h3");h.textContent=a.titre||"";
  const p=document.createElement("p");p.className="corps";p.textContent=a.texte||"";art.append(d,h,p);return art}));observer()}
const actus=document.getElementById("actus");
if(actus){annoncesPubliees().then(l=>{const n=+actus.dataset.max||0;const liste=n?l.slice(0,n):l;
  if(liste.length){const z=actus.querySelector(".liste-actus");rendreAnnonces(z,liste);actus.hidden=false;const v=actus.querySelector(".vide");if(v)v.hidden=true}
  else{const v=actus.querySelector(".vide");if(v&&actus.dataset.page){actus.hidden=false;v.hidden=false}}})}

/* Relations diplomatiques publiques (traités acceptés) */
const relZone=document.getElementById("relations");
if(relZone){(async()=>{const b=FSB();const T={alliance:"Alliance","non-agression":"Pacte de non-agression",commerce:"Accord commercial",paix:"Traité de paix",autre:"Autre"};let l=[];
  if(b){try{const r=await fetch(b+":runQuery?key="+encodeURIComponent(THELAW.firebase.apiKey),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({structuredQuery:{from:[{collectionId:"relations"}]}})});
    if(r.ok)l=(await r.json()).filter(x=>x.document).map(x=>fsDoc(x.document))}catch(e){}}
  if(!l.length){const p=document.createElement("p");p.className="doux";p.textContent="Aucun traité en vigueur pour le moment.";relZone.replaceChildren(p);return}
  relZone.replaceChildren(...l.map(t=>{const a=document.createElement("article");a.className="actu";const d=document.createElement("p");d.className="date";d.textContent=(T[t.type]||"Traité")+(t.depuis?" · depuis le "+t.depuis:"");
    const h=document.createElement("h2");h.textContent=(t.partie||"")+" : "+(t.titre||"");a.append(d,h);return a}));observer()})()}
