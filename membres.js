import {configured,auth,db,attendreUtilisateur,lireDoc,monRole,amorcer,sendEmailVerification,doc,addDoc,deleteDoc,collection,query,where,orderBy,limit,getDocs,onSnapshot,serverTimestamp,ROLES,GRADES,TYPES_TRAITES,STATUTS_TRAITES,CANAUX,NIVEAUX,estEtatMajor,setDoc,updateDoc,journaliser,h,erreur,dateFr} from "./fb.js";
const $=s=>document.querySelector(s);
function msg(t,err){const e=$("#etat");e.hidden=false;e.className="etat"+(err?" erreur":"");e.textContent=t}
let u,role,pseudo,grade="citoyen",stop=null;
async function main(){
  if(!configured){msg("Les comptes ne sont pas encore activés sur ce site.",true);$("#contenu").hidden=true;return}
  u=await attendreUtilisateur();
  if(!u){location.replace("connexion.html?retour=membres.html");return}
  if(!u.emailVerified){$("#contenu").hidden=true;$("#verif").hidden=false;
    $("#renvoyer").onclick=async()=>{try{await sendEmailVerification(u);msg("Email de vérification envoyé. Regarde aussi tes spams.")}catch(x){msg(erreur(x),true)}};
    $("#verifie").onclick=async()=>{try{await u.reload();await u.getIdToken(true);location.reload()}catch(x){msg(erreur(x),true)}};return}
  await amorcer(u);
  role=await monRole(u.uid);const profil=await lireDoc("users",u.uid);pseudo=(profil&&profil.pseudoMC)||"";grade=(profil&&profil.grade)||"citoyen";
  if(!pseudo){$("#contenu").hidden=true;msg("Complète ton profil (pseudo Minecraft) dans Mon espace pour accéder à l’espace membres.",true);return}
  $("#contenu").hidden=false;$("#mon-role").textContent=ROLES[role]||role;$("#mon-grade").textContent=GRADES[grade]||grade;
  if(estEtatMajor(role))$("#lien-admin").hidden=false;
  const peutDiplo=["diplomate","general","empereur"].includes(role);if(peutDiplo)$("#t-traites").hidden=false;
  const onglets={canaux:[$("#t-canaux"),$("#p-canaux")],docs:[$("#t-docs"),$("#p-docs")],traites:[$("#t-traites"),$("#p-traites")]};
  const montrer=k=>Object.entries(onglets).forEach(([n,[b,p]])=>{b.setAttribute("aria-selected",n===k);p.hidden=n!==k});
  $("#t-canaux").onclick=()=>montrer("canaux");$("#t-docs").onclick=()=>{montrer("docs");chargerDocs()};$("#t-traites").onclick=()=>{montrer("traites");chargerTraites()};$("#f-traite").addEventListener("submit",proposer);if(role==="empereur"){$("#f-traite").hidden=true;$("#note-empereur").hidden=false}
  const liste=CANAUX.filter(c=>c.lire.includes(role));
  $("#liste-canaux").replaceChildren(...liste.map(c=>h("button",{type:"button",class:"canal",id:"c-"+c.id,onclick:()=>ouvrir(c)},h("b",{},"# "+c.nom),h("small",{},c.desc))));
  $("#f-msg").addEventListener("submit",envoyer);
  ouvrir(liste[0]);
}
let canal=null;
function ouvrir(c){
  canal=c;document.querySelectorAll(".canal").forEach(b=>b.setAttribute("aria-current",b.id==="c-"+c.id));
  $("#titre-canal").textContent="# "+c.nom;$("#desc-canal").textContent=c.desc;
  const peutEcrire=c.ecrire.includes(role);$("#f-msg").hidden=!peutEcrire;$("#lecture-seule").hidden=peutEcrire;
  if(stop)stop();
  stop=onSnapshot(query(collection(db,"canaux",c.id,"messages"),orderBy("creeLe","desc"),limit(100)),snap=>{
    const l=snap.docs.map(d=>({id:d.id,...d.data()})).reverse();const zone=$("#messages");
    zone.replaceChildren(...(l.length?l.map(m=>h("div",{class:"msg"},
      h("div",{class:"entete-msg"},h("b",{},m.auteur||"?")," ",h("span",{class:"badge s-role r-"+m.role},ROLES[m.role]||"Membre")," ",h("span",{class:"badge s-grade"},GRADES[m.grade]||"Citoyen")," ",h("small",{},dateFr(m.creeLe)),
        (m.uid===u.uid||estEtatMajor(role))?h("button",{class:"mini",type:"button",onclick:async()=>{try{await deleteDoc(doc(db,"canaux",c.id,"messages",m.id))}catch(x){msg(erreur(x),true)}}},"Supprimer"):""),
      h("p",{},m.texte))):[h("p",{class:"doux"},"Aucun message pour l’instant.")]));
    zone.scrollTop=zone.scrollHeight;
  },x=>msg(erreur(x),true));
}
async function envoyer(e){e.preventDefault();
  const t=$("#texte").value.trim();if(!t||!canal)return;
  try{await addDoc(collection(db,"canaux",canal.id,"messages"),{texte:t.slice(0,1000),uid:u.uid,auteur:pseudo,role,grade,creeLe:serverTimestamp()});$("#texte").value=""}catch(x){msg(erreur(x),true)}
}
async function chargerDocs(){
  const niveaux=NIVEAUX.filter(n=>n.roles.includes(role));const zone=$("#liste-docs");
  try{
    const res=await Promise.all(niveaux.map(n=>getDocs(query(collection(db,"documents"),where("niveau","==",n.id)))));
    const l=res.flatMap(s=>s.docs.map(d=>({id:d.id,...d.data()}))).sort((a,b)=>(b.creeLe?.toMillis?.()||0)-(a.creeLe?.toMillis?.()||0));
    zone.replaceChildren(...(l.length?l.map(d=>h("details",{class:"doc"},h("summary",{},h("b",{},d.titre||""),h("span",{class:"niv"},(NIVEAUX.find(n=>n.id===d.niveau)||{}).nom||"")),h("p",{class:"texte-doc"},d.texte||""))):[h("p",{class:"doux"},"Aucun document pour l’instant.")]));
  }catch(x){msg(erreur(x),true)}
}
/* ---------- traités diplomatiques ---------- */
async function chargerTraites(){
  const zone=$("#liste-traites"),em=estEtatMajor(role);
  try{
    const s=await getDocs(query(collection(db,"traites"),orderBy("creeLe","desc")));
    const l=s.docs.map(d=>({id:d.id,...d.data()}));
    zone.replaceChildren(...(l.length?l.map(t=>{
      const acts=[];
      if(em&&t.statut==="propose"&&t.proposeUid!==u.uid)acts.push(h("button",{class:"mini",type:"button",onclick:()=>decider(t,"accepte")},"Accepter"),h("button",{class:"mini danger",type:"button",onclick:()=>decider(t,"refuse")},"Refuser"));
      if(em&&t.statut==="propose"&&t.proposeUid===u.uid)acts.push(h("span",{class:"doux"},"Un autre membre de l’état-major doit décider."));
      if(em&&t.statut==="accepte")acts.push(h("button",{class:"mini danger",type:"button",onclick:()=>decider(t,"rompu")},"Rompre le traité"));
      if(t.proposeUid===u.uid&&t.statut==="propose")acts.push(h("button",{class:"mini",type:"button",onclick:async()=>{if(!confirm("Retirer cette proposition ?"))return;try{await deleteDoc(doc(db,"traites",t.id));chargerTraites()}catch(x){msg(erreur(x),true)}}},"Retirer"));
      return h("article",{class:"traite"},h("div",{class:"entete-msg"},h("b",{},t.titre||""),h("span",{class:"badge s-tr-"+t.statut},STATUTS_TRAITES[t.statut]||t.statut),h("small",{},(TYPES_TRAITES[t.type]||"")+" · avec "+(t.partie||"?"))),
        h("p",{class:"doux"},"Proposé par "+(t.proposePar||"?")+" le "+dateFr(t.creeLe)+(t.decidePar?" · Décision : "+t.decidePar:"")),
        h("details",{},h("summary",{},"Texte du traité"),h("p",{class:"texte-doc"},t.texte||"")),
        t.decision?h("p",{class:"msg-staff"},t.decision):"",h("div",{class:"acts"},acts))}):[h("p",{class:"doux"},"Aucun traité pour l’instant.")]));
  }catch(x){msg(erreur(x),true)}
}
async function proposer(e){e.preventDefault();
  const d={partie:$("#t-partie").value.trim(),titre:$("#t-titre").value.trim(),type:$("#t-type").value,texte:$("#t-texte").value.trim()};if(!d.partie||!d.titre||!d.texte)return;
  try{await addDoc(collection(db,"traites"),{...d,statut:"propose",proposePar:pseudo,proposeUid:u.uid,creeLe:serverTimestamp()});$("#f-traite").reset();msg("Traité proposé : l’état-major doit maintenant l’examiner.");chargerTraites()}catch(x){msg(erreur(x),true)}}
async function decider(t,statut){
  const mots={accepte:"Accepter",refuse:"Refuser",rompu:"Rompre"};
  if(!confirm(mots[statut]+" le traité « "+t.titre+" » avec "+t.partie+" ?"))return;
  const decision=(prompt("Message (facultatif) :")||"").trim().slice(0,500);
  try{await updateDoc(doc(db,"traites",t.id),{statut,decidePar:pseudo,decideLe:serverTimestamp(),decision});
    if(statut==="accepte")await setDoc(doc(db,"relations",t.id),{partie:t.partie,titre:t.titre,type:t.type,depuis:new Date().toISOString().slice(0,10)});
    if(statut==="rompu")await deleteDoc(doc(db,"relations",t.id));
    await journaliser("Traité",mots[statut]+" : "+t.titre+" ("+t.partie+")");chargerTraites();msg("Décision enregistrée.")}catch(x){msg(erreur(x),true)}}
main();
