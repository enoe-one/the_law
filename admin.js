import {configured,auth,db,attendreUtilisateur,lireDoc,roleStaff,doc,setDoc,updateDoc,deleteDoc,addDoc,collection,query,orderBy,getDocs,serverTimestamp,STATUTS,ROLES,POSTES_NOMS,REGLAGES_DEFAUT,h,erreur,dateFr,journaliser} from "./fb.js";
const $=s=>document.querySelector(s);
function msg(t,err){const e=$("#etat");e.hidden=false;e.className="etat"+(err?" erreur":"");e.textContent=t;e.scrollIntoView({block:"nearest"})}
let moi,monRole,cands=[],users=[],staff={},annonces=[],regl={...REGLAGES_DEFAUT};
const ONGLETS=["cand","comptes","annonces","regl","journal"];
async function main(){
  if(!configured){msg("Les comptes ne sont pas encore activés sur ce site.",true);$("#gate").hidden=true;return}
  const u=await attendreUtilisateur();
  if(!u){location.replace("connexion.html?retour=admin.html");return}
  moi=u;monRole=await roleStaff(u.uid);
  if(!monRole){$("#refus").hidden=false;$("#admin").hidden=true;return}
  $("#refus").hidden=true;$("#admin").hidden=false;$("#moi").textContent=ROLES[monRole]||monRole;
  const montrer=k=>ONGLETS.forEach(n=>{$("#t-"+n).setAttribute("aria-selected",n===k);$("#p-"+n).hidden=n!==k;if(n===k&&k==="journal")chargerJournal()});
  ONGLETS.forEach(n=>$("#t-"+n).onclick=()=>montrer(n));
  $("#f-statut").onchange=$("#f-poste").onchange=rendreCands;
  $("#f-poste").append(...Object.entries(POSTES_NOMS).map(([k,n])=>h("option",{value:k},n)));
  $("#export").onclick=exporter;
  $("#f-annonce").addEventListener("submit",creerAnnonce);
  $("#f-regl").addEventListener("submit",sauverRegl);
  await charger();
}
async function charger(){
  try{
    const [c,us,st,an,rg]=await Promise.all([getDocs(query(collection(db,"candidatures"),orderBy("creeLe","desc"))),getDocs(collection(db,"users")),getDocs(collection(db,"staff")),getDocs(query(collection(db,"annonces"),orderBy("creeLe","desc"))),lireDoc("reglages","site")]);
    cands=c.docs.map(d=>({id:d.id,...d.data()}));users=us.docs.map(d=>({id:d.id,...d.data()}));staff={};st.docs.forEach(d=>staff[d.id]=d.data().role);
    annonces=an.docs.map(d=>({id:d.id,...d.data()}));regl={...REGLAGES_DEFAUT,...(rg||{})};
    rendreStats();rendreCands();rendreComptes();rendreAnnonces();rendreRegl();
  }catch(x){msg(erreur(x),true)}
}
/* ---------- candidatures ---------- */
function rendreStats(){
  const n=s=>cands.filter(c=>c.statut===s).length;
  $("#stats").replaceChildren(...[["Total",cands.length],["En attente",n("nouveau")],["Entretiens",n("entretien")],["Acceptés",n("accepte")],["Refusés",n("refuse")]].map(([l,v])=>h("div",{},h("b",{},v),h("span",{},l))));
}
const filtrees=()=>{const fs=$("#f-statut").value,fp=$("#f-poste").value;return cands.filter(c=>(!fs||c.statut===fs)&&(!fp||c.poste===fp))};
function rendreCands(){
  const l=filtrees();$("#nb").textContent=l.length+" candidature"+(l.length>1?"s":"");
  $("#corps-cand").replaceChildren(...(l.length?l.map(c=>h("tr",{},h("td",{},dateFr(c.creeLe)),h("td",{},c.pseudoMC||""),h("td",{},c.posteNom||c.poste),
    h("td",{},h("span",{class:"badge s-"+c.statut},STATUTS[c.statut]||c.statut)),
    h("td",{},h("button",{class:"mini",type:"button",onclick:()=>ouvrir(c)},"Ouvrir")))):[h("tr",{},h("td",{colspan:5},"Aucune candidature."))]));
}
function exporter(){
  const cell=v=>{let s=String(v??"").replace(/"/g,'""');if(/^[=+\-@]/.test(s))s="'"+s;return '"'+s+'"'};   // protège contre l'injection de formules Excel
  const lignes=[["Date","Pseudo Minecraft","Discord","Poste","Statut","Créneaux","Traité par"]].concat(filtrees().map(c=>[dateFr(c.creeLe),c.pseudoMC,c.discord,c.posteNom||c.poste,STATUTS[c.statut]||c.statut,c.creneaux,c.traitePar]));
  const blob=new Blob(["\ufeff"+lignes.map(l=>l.map(cell).join(";")).join("\n")],{type:"text/csv;charset=utf-8"});
  const a=h("a",{href:URL.createObjectURL(blob),download:"candidatures-the-law.csv"});document.body.append(a);a.click();a.remove();
}
async function ouvrir(c){
  const zone=$("#detail");zone.hidden=false;
  let notes="";try{const n=await lireDoc("notesStaff",c.id);notes=n?n.texte||"":""}catch(x){}
  const sel=h("select",{id:"d-statut"},...Object.entries(STATUTS).map(([k,v])=>h("option",{value:k,selected:k===c.statut},v)));
  const txt=h("textarea",{id:"d-notes",maxlength:"2000"},notes);
  zone.replaceChildren(h("h3",{},"Candidature de "+(c.pseudoMC||"?")+" : "+(c.posteNom||c.poste)),
    h("p",{class:"doux"},"Discord : "+(c.discord||"—")+" · Créneaux : "+(c.creneaux||"—")+(c.traitePar?" · Dernier traitement : "+c.traitePar:"")),
    h("pre",{class:"resume-lecture"},c.resume||""),
    h("div",{class:"champ"},h("label",{for:"d-statut"},"Statut"),sel),
    h("div",{class:"champ"},h("label",{for:"d-notes"},"Notes du staff (invisibles pour le candidat)"),txt),
    h("button",{class:"bouton",type:"button",onclick:async()=>{
      try{const par=(await lireDoc("users",moi.uid))?.pseudoMC||moi.email||moi.uid;
        await updateDoc(doc(db,"candidatures",c.id),{statut:sel.value,traitePar:par,traiteLe:serverTimestamp()});
        await setDoc(doc(db,"notesStaff",c.id),{texte:txt.value,par,le:serverTimestamp()});
        await journaliser("Candidature",(c.pseudoMC||"?")+" ("+(c.posteNom||c.poste)+") : "+(STATUTS[sel.value]||sel.value));
        c.statut=sel.value;c.traitePar=par;rendreStats();rendreCands();msg("Candidature mise à jour.")}catch(x){msg(erreur(x),true)}}},"Enregistrer"));
  zone.scrollIntoView({behavior:"smooth",block:"nearest"});
}
/* ---------- comptes ---------- */
function rendreComptes(){
  const estEmp=monRole==="empereur";
  $("#nb-c").textContent=users.length+" compte"+(users.length>1?"s":"");
  $("#corps-comptes").replaceChildren(...users.map(u=>{
    const r=staff[u.id];
    const acts=[h("button",{class:"mini",type:"button",onclick:()=>basculer(u)},u.suspendu?"Réactiver":"Suspendre")];
    if(estEmp&&u.id!==moi.uid){
      acts.push(h("button",{class:"mini",type:"button",onclick:()=>nommer(u,"general")},"Nommer général"),h("button",{class:"mini",type:"button",onclick:()=>nommer(u,"empereur")},"Nommer empereur"));
      if(r)acts.push(h("button",{class:"mini danger",type:"button",onclick:()=>retirer(u)},"Retirer du staff"));
    }
    return h("tr",{},h("td",{},u.pseudoMC||"—"),h("td",{},u.discord||"—"),h("td",{},u.email||"—"),h("td",{},r?ROLES[r]||r:"Citoyen"),
      h("td",{},u.suspendu?h("span",{class:"badge s-refuse"},"Suspendu"):"Actif"),h("td",{class:"acts"},acts))}));
}
const nom=u=>u.pseudoMC||u.email||u.id;
async function basculer(u){try{await updateDoc(doc(db,"users",u.id),{suspendu:!u.suspendu});u.suspendu=!u.suspendu;await journaliser(u.suspendu?"Compte suspendu":"Compte réactivé",nom(u));rendreComptes()}catch(x){msg(erreur(x),true)}}
async function nommer(u,role){if(!confirm("Nommer "+nom(u)+" : "+ROLES[role]+" ?"))return;
  try{await setDoc(doc(db,"staff",u.id),{role});staff[u.id]=role;await journaliser("Staff","Nomination : "+nom(u)+" → "+ROLES[role]);rendreComptes();msg("Rôle mis à jour.")}catch(x){msg(erreur(x),true)}}
async function retirer(u){if(!confirm("Retirer "+nom(u)+" du staff ?"))return;
  try{await deleteDoc(doc(db,"staff",u.id));delete staff[u.id];await journaliser("Staff","Retrait : "+nom(u));rendreComptes();msg("Rôle retiré.")}catch(x){msg(erreur(x),true)}}
/* ---------- actualités ---------- */
function rendreAnnonces(){
  $("#corps-annonces").replaceChildren(...(annonces.length?annonces.map(a=>h("tr",{},h("td",{},dateFr(a.creeLe)),h("td",{},a.titre||""),
    h("td",{},a.publie?h("span",{class:"badge s-accepte"},"Publiée"):h("span",{class:"badge s-nouveau"},"Brouillon")),
    h("td",{class:"acts"},h("button",{class:"mini",type:"button",onclick:()=>pub(a)},a.publie?"Dépublier":"Publier"),h("button",{class:"mini danger",type:"button",onclick:()=>suppAnnonce(a)},"Supprimer")))):[h("tr",{},h("td",{colspan:4},"Aucune actualité."))]));
}
async function creerAnnonce(e){e.preventDefault();
  const titre=$("#a-titre").value.trim(),texte=$("#a-texte").value.trim();if(!titre||!texte)return;
  try{const par=(await lireDoc("users",moi.uid))?.pseudoMC||moi.email||moi.uid;const publie=$("#a-publie").checked;
    const ref=await addDoc(collection(db,"annonces"),{titre,texte,publie,par,creeLe:serverTimestamp()});
    await journaliser("Actualité","Création : "+titre);$("#f-annonce").reset();$("#a-publie").checked=true;await charger();msg("Actualité enregistrée.")}catch(x){msg(erreur(x),true)}}
async function pub(a){try{await updateDoc(doc(db,"annonces",a.id),{publie:!a.publie});await journaliser("Actualité",(a.publie?"Dépublication : ":"Publication : ")+a.titre);a.publie=!a.publie;rendreAnnonces()}catch(x){msg(erreur(x),true)}}
async function suppAnnonce(a){if(!confirm("Supprimer « "+a.titre+" » ?"))return;try{await deleteDoc(doc(db,"annonces",a.id));await journaliser("Actualité","Suppression : "+a.titre);annonces=annonces.filter(x=>x.id!==a.id);rendreAnnonces()}catch(x){msg(erreur(x),true)}}
/* ---------- réglages du site ---------- */
function rendreRegl(){
  $("#r-ouvert").checked=regl.recrutementOuvert!==false;$("#r-banniere").value=regl.banniere||"";$("#r-actif").checked=!!regl.banniereActive;
  $("#r-postes").replaceChildren(...Object.entries(POSTES_NOMS).map(([k,n])=>h("label",{},h("input",{type:"checkbox",name:"poste-ouvert",value:k,checked:!(regl.postesFermes||[]).includes(k)})," "+n)));
}
async function sauverRegl(e){e.preventDefault();
  const fermes=[...document.querySelectorAll("input[name=poste-ouvert]")].filter(i=>!i.checked).map(i=>i.value);
  const d={recrutementOuvert:$("#r-ouvert").checked,postesFermes:fermes,banniere:$("#r-banniere").value.trim().slice(0,200),banniereActive:$("#r-actif").checked};
  try{await setDoc(doc(db,"reglages","site"),d);regl=d;await journaliser("Réglages","Recrutement "+(d.recrutementOuvert?"ouvert":"fermé")+", "+fermes.length+" poste(s) fermé(s), bandeau "+(d.banniereActive?"affiché":"masqué"));msg("Réglages enregistrés. Ils s’appliquent au site immédiatement.")}catch(x){msg(erreur(x),true)}}
/* ---------- journal ---------- */
async function chargerJournal(){
  try{const s=await getDocs(query(collection(db,"journal"),orderBy("creeLe","desc")));const l=s.docs.slice(0,100).map(d=>d.data());
    $("#corps-journal").replaceChildren(...(l.length?l.map(j=>h("tr",{},h("td",{},dateFr(j.creeLe)),h("td",{},j.par||""),h("td",{},j.action||""),h("td",{},j.detail||""))):[h("tr",{},h("td",{colspan:4},"Journal vide."))]))}catch(x){msg(erreur(x),true)}}
main();
