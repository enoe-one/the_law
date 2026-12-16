import {configured,auth,db,attendreUtilisateur,lireDoc,monRole,amorcer,doc,setDoc,updateDoc,deleteDoc,addDoc,collection,query,where,orderBy,getDocs,serverTimestamp,STATUTS,STATUTS_VISITES,GRADES,ROLES,NIVEAUX,POSTES_NOMS,REGLAGES_DEFAUT,estEtatMajor,h,erreur,dateFr,journaliser} from "./fb.js";
const $=s=>document.querySelector(s);
function msg(t,err){const e=$("#etat");e.hidden=false;e.className="etat"+(err?" erreur":"");e.textContent=t;e.scrollIntoView({block:"nearest"})}
let moi,role,visites=[],evenements=[],cands=[],users=[],staff={},annonces=[],docs=[],regl={...REGLAGES_DEFAUT},editDoc=null;
const ONGLETS=["cand","visites","comptes","annonces","calendrier","docs","regl","journal"];
async function main(){
  if(!configured){msg("Les comptes ne sont pas encore activés sur ce site.",true);$("#gate").hidden=true;return}
  const u=await attendreUtilisateur();
  if(!u){location.replace("connexion.html?retour=admin.html");return}
  moi=u;await amorcer(u);role=await monRole(u.uid);
  if(!estEtatMajor(role)){$("#refus").hidden=false;$("#admin").hidden=true;return}
  $("#refus").hidden=true;$("#admin").hidden=false;$("#moi").textContent=ROLES[role]||role;
  if(role!=="empereur"){$("#t-regl").hidden=true}
  const montrer=k=>ONGLETS.forEach(n=>{$("#t-"+n).setAttribute("aria-selected",n===k);$("#p-"+n).hidden=n!==k;if(n===k&&k==="journal")chargerJournal()});
  ONGLETS.forEach(n=>$("#t-"+n).onclick=()=>montrer(n));
  $("#f-statut").onchange=$("#f-poste").onchange=rendreCands;
  $("#f-poste").append(...Object.entries(POSTES_NOMS).map(([k,n])=>h("option",{value:k},n)));
  $("#export").onclick=exporterCands;$("#export-comptes").onclick=exporterComptes;$("#q-comptes").oninput=rendreComptes;
  $("#f-annonce").addEventListener("submit",creerAnnonce);$("#f-regl").addEventListener("submit",sauverRegl);
  $("#f-doc").addEventListener("submit",sauverDoc);$("#f-ev").addEventListener("submit",creerEvenement);$("#d-annuler").onclick=reinitDoc;$("#sauvegarde").onclick=sauvegarde;
  $("#d-niveau").replaceChildren(...NIVEAUX.filter(n=>n.roles.includes(role)).map(n=>h("option",{value:n.id},n.nom)));
  await charger();
}
async function charger(){
  try{
    const niveaux=NIVEAUX.filter(n=>n.roles.includes(role));
    const [c,us,st,an,rg,dc,vi,ev]=await Promise.all([getDocs(query(collection(db,"candidatures"),orderBy("creeLe","desc"))),getDocs(collection(db,"users")),getDocs(collection(db,"staff")),
      getDocs(query(collection(db,"annonces"),orderBy("creeLe","desc"))),lireDoc("reglages","site"),Promise.all(niveaux.map(n=>getDocs(query(collection(db,"documents"),where("niveau","==",n.id))))),getDocs(query(collection(db,"visites"),orderBy("creeLe","desc"))),getDocs(collection(db,"evenements"))]);
    cands=c.docs.map(d=>({id:d.id,...d.data()}));users=us.docs.map(d=>({id:d.id,...d.data()}));staff={};st.docs.forEach(d=>staff[d.id]=d.data().role);
    annonces=an.docs.map(d=>({id:d.id,...d.data()}));regl={...REGLAGES_DEFAUT,...(rg||{})};
    docs=dc.flatMap(s=>s.docs.map(d=>({id:d.id,...d.data()}))).sort((a,b)=>(b.creeLe?.toMillis?.()||0)-(a.creeLe?.toMillis?.()||0));
    visites=vi.docs.map(d=>({id:d.id,...d.data()}));evenements=ev.docs.map(d=>({id:d.id,...d.data()})).sort((x,y)=>new Date(x.debut)-new Date(y.debut));
    rendreStats();rendreCands();rendreVisites();rendreEvenements();rendreComptes();rendreAnnonces();rendreDocs();rendreRegl();
  }catch(x){msg(erreur(x),true)}
}
const par=async()=>(await lireDoc("users",moi.uid))?.pseudoMC||moi.email||moi.uid;
const nom=u=>u.pseudoMC||u.email||u.id;
function telecharger(nomFichier,contenu,type){const a=h("a",{href:URL.createObjectURL(new Blob([contenu],{type})),download:nomFichier});document.body.append(a);a.click();a.remove()}
const cellule=v=>{let s=String(v??"").replace(/"/g,'""');if(/^[=+\-@]/.test(s))s="'"+s;return '"'+s+'"'};   // évite l'injection de formules Excel
const csv=l=>"\ufeff"+l.map(r=>r.map(cellule).join(";")).join("\n");
/* ---------- candidatures ---------- */
function rendreStats(){
  const n=s=>cands.filter(c=>c.statut===s).length;
  $("#stats").replaceChildren(...[["Candidatures",cands.length],["En attente",n("nouveau")],["Entretiens",n("entretien")],["Acceptés",n("accepte")],["Visites en attente",visites.filter(v=>v.statut==="nouveau").length],["Comptes",users.length]].map(([l,v])=>h("div",{},h("b",{},v),h("span",{},l))));
}
const filtrees=()=>{const fs=$("#f-statut").value,fp=$("#f-poste").value;return cands.filter(c=>(!fs||c.statut===fs)&&(!fp||c.poste===fp))};
function rendreCands(){
  const l=filtrees();$("#nb").textContent=l.length+" candidature"+(l.length>1?"s":"");
  $("#corps-cand").replaceChildren(...(l.length?l.map(c=>h("tr",{},h("td",{},dateFr(c.creeLe)),h("td",{},c.pseudoMC||""),h("td",{},c.posteNom||c.poste),
    h("td",{},h("span",{class:"badge s-"+c.statut},STATUTS[c.statut]||c.statut)),h("td",{},h("button",{class:"mini",type:"button",onclick:()=>ouvrir(c)},"Ouvrir")))):[h("tr",{},h("td",{colspan:5},"Aucune candidature."))]));
}
function exporterCands(){telecharger("candidatures-the-law.csv",csv([["Date","Pseudo Minecraft","Discord","Poste","Statut","Créneaux","Traité par"]].concat(filtrees().map(c=>[dateFr(c.creeLe),c.pseudoMC,c.discord,c.posteNom||c.poste,STATUTS[c.statut]||c.statut,c.creneaux,c.traitePar]))),"text/csv;charset=utf-8")}
async function ouvrir(c){
  const zone=$("#detail");zone.hidden=false;
  let notes="";try{const n=await lireDoc("notesStaff",c.id);notes=n?n.texte||"":""}catch(x){}
  const sel=h("select",{id:"d-statut"},...Object.entries(STATUTS).map(([k,v])=>h("option",{value:k,selected:k===c.statut},v)));
  const txt=h("textarea",{id:"d-notes",maxlength:"2000"},notes),pub=h("textarea",{id:"d-msg",maxlength:"500"},c.messageStaff||"");
  zone.replaceChildren(h("h3",{},"Candidature de "+(c.pseudoMC||"?")+" : "+(c.posteNom||c.poste)),
    h("p",{class:"doux"},"Discord : "+(c.discord||"—")+" · Créneaux : "+(c.creneaux||"—")+(c.traitePar?" · Dernier traitement : "+c.traitePar:"")),
    h("pre",{class:"resume-lecture"},c.resume||""),
    h("div",{class:"champ"},h("label",{for:"d-statut"},"Statut"),sel),
    h("div",{class:"champ"},h("label",{for:"d-msg"},"Message pour le candidat (il le verra dans son espace)"),pub),
    h("div",{class:"champ"},h("label",{for:"d-notes"},"Notes du staff (invisibles pour le candidat)"),txt),
    h("button",{class:"bouton",type:"button",onclick:async()=>{
      try{const p=await par();
        await updateDoc(doc(db,"candidatures",c.id),{statut:sel.value,traitePar:p,traiteLe:serverTimestamp(),messageStaff:pub.value.trim()});
        await setDoc(doc(db,"notesStaff",c.id),{texte:txt.value,par:p,le:serverTimestamp()});
        await journaliser("Candidature",(c.pseudoMC||"?")+" ("+(c.posteNom||c.poste)+") : "+(STATUTS[sel.value]||sel.value));
        c.statut=sel.value;c.traitePar=p;c.messageStaff=pub.value.trim();rendreStats();rendreCands();msg("Candidature mise à jour.")}catch(x){msg(erreur(x),true)}}},"Enregistrer"));
  zone.scrollIntoView({behavior:"smooth",block:"nearest"});
}
/* ---------- comptes et rôles ---------- */
function rolesProposes(u){
  const r=staff[u.id]||"membre";if(u.id===moi.uid)return [];
  if(role==="empereur")return ["membre","diplomate","general","empereur"];
  if(role==="general"&&(r==="membre"||r==="diplomate"))return ["membre","diplomate"];
  return [];
}
function rendreComptes(){
  const q=($("#q-comptes").value||"").toLowerCase();
  const n=r=>users.filter(u=>(staff[u.id]||"membre")===r).length;
  $("#nb-c").textContent=users.length+" compte(s) : "+n("membre")+" membre(s), "+n("diplomate")+" diplomate(s), "+n("general")+" général(aux), "+n("empereur")+" empereur(s)";
  const l=users.filter(u=>!q||[u.pseudoMC,u.discord,u.email].some(v=>String(v||"").toLowerCase().includes(q)));
  $("#corps-comptes").replaceChildren(...l.map(u=>{
    const r=staff[u.id]||"membre",propose=rolesProposes(u);
    const sel=propose.length?h("select",{"aria-label":"Rôle de "+nom(u)},...propose.map(x=>h("option",{value:x,selected:x===r},ROLES[x]))):null;
    const acts=[];
    if(sel)acts.push(sel,h("button",{class:"mini",type:"button",onclick:()=>changerRole(u,sel.value)},"Appliquer"));
    acts.push(h("button",{class:"mini",type:"button",onclick:()=>basculer(u)},u.suspendu?"Réactiver":"Suspendre"));
    return h("tr",{},h("td",{},u.pseudoMC||"—"),h("td",{},u.discord||"—"),h("td",{},u.email||"—"),h("td",{},ROLES[r]||r),h("td",{},h("select",{"aria-label":"Grade de "+nom(u),onchange:ev=>changerGrade(u,ev.target.value)},...Object.entries(GRADES).map(([k,v])=>h("option",{value:k,selected:k===(u.grade||"citoyen")},v)))),
      h("td",{},u.suspendu?h("span",{class:"badge s-refuse"},"Suspendu"):"Actif"),h("td",{class:"acts"},acts))}));
}
function exporterComptes(){telecharger("comptes-the-law.csv",csv([["Pseudo Minecraft","Discord","Email","Rôle","Grade","Suspendu"]].concat(users.map(u=>[u.pseudoMC,u.discord,u.email,ROLES[staff[u.id]||"membre"],GRADES[u.grade||"citoyen"],u.suspendu?"oui":"non"]))),"text/csv;charset=utf-8")}
async function basculer(u){try{await updateDoc(doc(db,"users",u.id),{suspendu:!u.suspendu});u.suspendu=!u.suspendu;await journaliser(u.suspendu?"Compte suspendu":"Compte réactivé",nom(u));rendreComptes()}catch(x){msg(erreur(x),true)}}
async function changerRole(u,nouveau){
  if((staff[u.id]||"membre")===nouveau)return;
  if(!confirm("Passer "+nom(u)+" au rôle : "+ROLES[nouveau]+" ?"))return;
  try{if(nouveau==="membre"){await deleteDoc(doc(db,"staff",u.id));delete staff[u.id]}else{await setDoc(doc(db,"staff",u.id),{role:nouveau});staff[u.id]=nouveau}
    await journaliser("Rôle",nom(u)+" → "+ROLES[nouveau]);rendreComptes();rendreStats();msg("Rôle mis à jour.")}catch(x){msg(erreur(x),true)}}
async function changerGrade(u,g){try{await updateDoc(doc(db,"users",u.id),{grade:g});u.grade=g;await journaliser("Grade",nom(u)+" → "+GRADES[g]);msg("Grade mis à jour.")}catch(x){msg(erreur(x),true)}}
/* ---------- demandes de visite ---------- */
function rendreVisites(){
  const att=visites.filter(v=>v.statut==="nouveau").length;$("#nb-v").textContent=visites.length+" demande(s), dont "+att+" en attente";
  $("#corps-visites").replaceChildren(...(visites.length?visites.map(v=>h("tr",{},h("td",{},v.date||""),h("td",{},v.pseudoMC||""),h("td",{},String(v.nb||"")),
    h("td",{},h("span",{class:"badge s-v-"+v.statut},STATUTS_VISITES[v.statut]||v.statut)),h("td",{},h("button",{class:"mini",type:"button",onclick:()=>ouvrirVisite(v)},"Ouvrir")))):[h("tr",{},h("td",{colspan:5},"Aucune demande de visite."))]));
}
function ouvrirVisite(v){
  const zone=$("#detail-v");zone.hidden=false;
  const sel=h("select",{id:"v-statut"},...Object.entries(STATUTS_VISITES).map(([k,x])=>h("option",{value:k,selected:k===v.statut},x)));
  const rep=h("textarea",{id:"v-msg",maxlength:"500"},v.messageStaff||"");
  zone.replaceChildren(h("h3",{},"Visite demandée par "+(v.pseudoMC||"?")),
    h("p",{class:"doux"},"Date souhaitée : "+(v.date||"—")+" · "+v.nb+" personne(s)"+(v.invites?" · Invités : "+v.invites:"")),h("pre",{class:"resume-lecture"},v.motif||""),
    h("div",{class:"champ"},h("label",{for:"v-statut"},"Décision"),sel),h("div",{class:"champ"},h("label",{for:"v-msg"},"Message pour le demandeur (rendez-vous, consignes…)"),rep),
    h("button",{class:"bouton",type:"button",onclick:async()=>{try{const p=await par();
      await updateDoc(doc(db,"visites",v.id),{statut:sel.value,traitePar:p,traiteLe:serverTimestamp(),messageStaff:rep.value.trim()});
      await journaliser("Visite",(v.pseudoMC||"?")+" ("+v.date+") : "+(STATUTS_VISITES[sel.value]||sel.value));
      v.statut=sel.value;v.messageStaff=rep.value.trim();rendreStats();rendreVisites();msg("Décision enregistrée.")}catch(x){msg(erreur(x),true)}}},"Enregistrer"));
  zone.scrollIntoView({behavior:"smooth",block:"nearest"});
}
/* ---------- calendrier ---------- */
const quand=iso=>{const d=new Date(iso);return isNaN(d)?"":d.toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short"})};
function rendreEvenements(){
  $("#corps-ev").replaceChildren(...(evenements.length?evenements.map(e=>h("tr",{},h("td",{},quand(e.debut)),h("td",{},e.titre||""),h("td",{},e.lieu||"—"),
    h("td",{class:"acts"},h("button",{class:"mini",type:"button",onclick:()=>voirInscrits(e)},"Inscrits"),h("button",{class:"mini danger",type:"button",onclick:()=>suppEvenement(e)},"Supprimer")))):[h("tr",{},h("td",{colspan:4},"Aucun événement."))]));
}
async function creerEvenement(ev){ev.preventDefault();
  const debut=new Date($("#e-debut").value);if(isNaN(debut)){msg("Date invalide.",true);return}
  const d={titre:$("#e-titre").value.trim(),lieu:$("#e-lieu").value.trim(),description:$("#e-desc").value.trim(),debut:debut.toISOString()};
  try{await addDoc(collection(db,"evenements"),{...d,par:await par(),creeLe:serverTimestamp()});await journaliser("Calendrier","Création : "+d.titre);$("#f-ev").reset();await charger();msg("Événement ajouté.")}catch(x){msg(erreur(x),true)}}
async function voirInscrits(e){try{const s=await getDocs(collection(db,"evenements",e.id,"inscrits"));
  msg("Inscrits à « "+e.titre+" » ("+s.docs.length+") : "+(s.docs.map(d=>d.data().pseudo).join(", ")||"personne pour l’instant"))}catch(x){msg(erreur(x),true)}}
async function suppEvenement(e){if(!confirm("Supprimer l’événement « "+e.titre+" » et ses inscriptions ?"))return;
  try{const s=await getDocs(collection(db,"evenements",e.id,"inscrits"));for(const d of s.docs)await deleteDoc(d.ref||doc(db,"evenements",e.id,"inscrits",d.id));
    await deleteDoc(doc(db,"evenements",e.id));await journaliser("Calendrier","Suppression : "+e.titre);evenements=evenements.filter(x=>x.id!==e.id);rendreEvenements();msg("Événement supprimé.")}catch(x){msg(erreur(x),true)}}
/* ---------- actualités publiques ---------- */
function rendreAnnonces(){
  $("#corps-annonces").replaceChildren(...(annonces.length?annonces.map(a=>h("tr",{},h("td",{},dateFr(a.creeLe)),h("td",{},a.titre||""),
    h("td",{},a.publie?h("span",{class:"badge s-accepte"},"Publiée"):h("span",{class:"badge s-nouveau"},"Brouillon")),
    h("td",{class:"acts"},h("button",{class:"mini",type:"button",onclick:()=>pub(a)},a.publie?"Dépublier":"Publier"),h("button",{class:"mini danger",type:"button",onclick:()=>suppAnnonce(a)},"Supprimer")))):[h("tr",{},h("td",{colspan:4},"Aucune actualité."))]));
}
async function creerAnnonce(e){e.preventDefault();
  const titre=$("#a-titre").value.trim(),texte=$("#a-texte").value.trim();if(!titre||!texte)return;
  try{await addDoc(collection(db,"annonces"),{titre,texte,publie:$("#a-publie").checked,par:await par(),creeLe:serverTimestamp()});
    await journaliser("Actualité","Création : "+titre);$("#f-annonce").reset();$("#a-publie").checked=true;await charger();msg("Actualité enregistrée.")}catch(x){msg(erreur(x),true)}}
async function pub(a){try{await updateDoc(doc(db,"annonces",a.id),{publie:!a.publie});await journaliser("Actualité",(a.publie?"Dépublication : ":"Publication : ")+a.titre);a.publie=!a.publie;rendreAnnonces()}catch(x){msg(erreur(x),true)}}
async function suppAnnonce(a){if(!confirm("Supprimer « "+a.titre+" » ?"))return;try{await deleteDoc(doc(db,"annonces",a.id));await journaliser("Actualité","Suppression : "+a.titre);annonces=annonces.filter(x=>x.id!==a.id);rendreAnnonces()}catch(x){msg(erreur(x),true)}}
/* ---------- documents internes ---------- */
function rendreDocs(){
  $("#corps-docs").replaceChildren(...(docs.length?docs.map(d=>h("tr",{},h("td",{},d.titre||""),h("td",{},(NIVEAUX.find(n=>n.id===d.niveau)||{}).nom||d.niveau),h("td",{},dateFr(d.creeLe)),
    h("td",{class:"acts"},h("button",{class:"mini",type:"button",onclick:()=>modifierDoc(d)},"Modifier"),h("button",{class:"mini danger",type:"button",onclick:()=>suppDoc(d)},"Supprimer")))):[h("tr",{},h("td",{colspan:4},"Aucun document."))]));
}
function reinitDoc(){editDoc=null;$("#f-doc").reset();$("#d-annuler").hidden=true;$("#d-ok").textContent="Ajouter le document"}
function modifierDoc(d){editDoc=d;$("#d-titre").value=d.titre||"";$("#d-texte").value=d.texte||"";$("#d-niveau").value=d.niveau;$("#d-annuler").hidden=false;$("#d-ok").textContent="Enregistrer les modifications";$("#f-doc").scrollIntoView({behavior:"smooth",block:"center"})}
async function sauverDoc(e){e.preventDefault();
  const d={titre:$("#d-titre").value.trim(),texte:$("#d-texte").value.trim(),niveau:$("#d-niveau").value};if(!d.titre||!d.texte)return;
  try{if(editDoc){await updateDoc(doc(db,"documents",editDoc.id),d);await journaliser("Document","Modification : "+d.titre)}
    else{await addDoc(collection(db,"documents"),{...d,par:await par(),creeLe:serverTimestamp()});await journaliser("Document","Création : "+d.titre)}
    reinitDoc();await charger();msg("Document enregistré.")}catch(x){msg(erreur(x),true)}}
async function suppDoc(d){if(!confirm("Supprimer « "+d.titre+" » ?"))return;try{await deleteDoc(doc(db,"documents",d.id));await journaliser("Document","Suppression : "+d.titre);docs=docs.filter(x=>x.id!==d.id);rendreDocs()}catch(x){msg(erreur(x),true)}}
/* ---------- réglages du site (empereurs) ---------- */
function rendreRegl(){
  $("#r-ouvert").checked=regl.recrutementOuvert!==false;$("#r-banniere").value=regl.banniere||"";$("#r-actif").checked=!!regl.banniereActive;
  $("#r-postes").replaceChildren(...Object.entries(POSTES_NOMS).map(([k,n])=>h("label",{},h("input",{type:"checkbox",name:"poste-ouvert",value:k,checked:!(regl.postesFermes||[]).includes(k)})," "+n)));
}
async function sauverRegl(e){e.preventDefault();
  const fermes=[...document.querySelectorAll("input[name=poste-ouvert]")].filter(i=>!i.checked).map(i=>i.value);
  const d={recrutementOuvert:$("#r-ouvert").checked,postesFermes:fermes,banniere:$("#r-banniere").value.trim().slice(0,200),banniereActive:$("#r-actif").checked};
  try{await setDoc(doc(db,"reglages","site"),d);regl=d;await journaliser("Réglages","Recrutement "+(d.recrutementOuvert?"ouvert":"fermé")+", "+fermes.length+" poste(s) fermé(s), bandeau "+(d.banniereActive?"affiché":"masqué"));msg("Réglages enregistrés. Ils s’appliquent au site immédiatement.")}catch(x){msg(erreur(x),true)}}
async function sauvegarde(){
  try{const s=x=>x.map(d=>({id:d.id,...d.data()}));
    const [c,u,st,a,dc,rg]=await Promise.all(["candidatures","users","staff","annonces","documents"].map(n=>getDocs(collection(db,n))).concat([lireDoc("reglages","site")]));
    const json=JSON.stringify({date:new Date().toISOString(),candidatures:s(c.docs),users:s(u.docs),staff:s(st.docs),annonces:s(a.docs),documents:s(dc.docs),reglages:rg},(k,v)=>v&&typeof v.toDate==="function"?v.toDate().toISOString():v,2);
    telecharger("sauvegarde-the-law-"+new Date().toISOString().slice(0,10)+".json",json,"application/json");await journaliser("Sauvegarde","Export complet téléchargé");msg("Sauvegarde téléchargée. Garde-la en lieu sûr : elle contient des emails.")}catch(x){msg(erreur(x),true)}}
/* ---------- journal ---------- */
async function chargerJournal(){
  try{const s=await getDocs(query(collection(db,"journal"),orderBy("creeLe","desc")));const l=s.docs.slice(0,100).map(d=>d.data());
    $("#corps-journal").replaceChildren(...(l.length?l.map(j=>h("tr",{},h("td",{},dateFr(j.creeLe)),h("td",{},j.par||""),h("td",{},j.action||""),h("td",{},j.detail||""))):[h("tr",{},h("td",{colspan:4},"Journal vide."))]))}catch(x){msg(erreur(x),true)}}
main();
