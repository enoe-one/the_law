import {configured,auth,db,attendreUtilisateur,lireDoc,monRole,amorcer,sendEmailVerification,doc,addDoc,deleteDoc,collection,query,where,orderBy,limit,getDocs,onSnapshot,serverTimestamp,ROLES,CANAUX,NIVEAUX,estEtatMajor,h,erreur,dateFr} from "./fb.js";
const $=s=>document.querySelector(s);
function msg(t,err){const e=$("#etat");e.hidden=false;e.className="etat"+(err?" erreur":"");e.textContent=t}
let u,role,pseudo,stop=null;
async function main(){
  if(!configured){msg("Les comptes ne sont pas encore activés sur ce site.",true);$("#contenu").hidden=true;return}
  u=await attendreUtilisateur();
  if(!u){location.replace("connexion.html?retour=membres.html");return}
  if(!u.emailVerified){$("#contenu").hidden=true;$("#verif").hidden=false;
    $("#renvoyer").onclick=async()=>{try{await sendEmailVerification(u);msg("Email de vérification envoyé. Regarde aussi tes spams.")}catch(x){msg(erreur(x),true)}};
    $("#verifie").onclick=async()=>{try{await u.reload();await u.getIdToken(true);location.reload()}catch(x){msg(erreur(x),true)}};return}
  await amorcer(u);
  role=await monRole(u.uid);const profil=await lireDoc("users",u.uid);pseudo=(profil&&profil.pseudoMC)||"";
  if(!pseudo){$("#contenu").hidden=true;msg("Complète ton profil (pseudo Minecraft) dans Mon espace pour accéder à l’espace membres.",true);return}
  $("#contenu").hidden=false;$("#mon-role").textContent=ROLES[role]||role;
  if(estEtatMajor(role))$("#lien-admin").hidden=false;
  const onglets={canaux:[$("#t-canaux"),$("#p-canaux")],docs:[$("#t-docs"),$("#p-docs")]};
  const montrer=k=>Object.entries(onglets).forEach(([n,[b,p]])=>{b.setAttribute("aria-selected",n===k);p.hidden=n!==k});
  $("#t-canaux").onclick=()=>montrer("canaux");$("#t-docs").onclick=()=>{montrer("docs");chargerDocs()};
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
      h("div",{class:"entete-msg"},h("b",{},m.auteur||"?")," ",h("span",{class:"badge s-role r-"+m.role},ROLES[m.role]||"Membre")," ",h("small",{},dateFr(m.creeLe)),
        (m.uid===u.uid||estEtatMajor(role))?h("button",{class:"mini",type:"button",onclick:async()=>{try{await deleteDoc(doc(db,"canaux",c.id,"messages",m.id))}catch(x){msg(erreur(x),true)}}},"Supprimer"):""),
      h("p",{},m.texte))):[h("p",{class:"doux"},"Aucun message pour l’instant.")]));
    zone.scrollTop=zone.scrollHeight;
  },x=>msg(erreur(x),true));
}
async function envoyer(e){e.preventDefault();
  const t=$("#texte").value.trim();if(!t||!canal)return;
  try{await addDoc(collection(db,"canaux",canal.id,"messages"),{texte:t.slice(0,1000),uid:u.uid,auteur:pseudo,role,creeLe:serverTimestamp()});$("#texte").value=""}catch(x){msg(erreur(x),true)}
}
async function chargerDocs(){
  const niveaux=NIVEAUX.filter(n=>n.roles.includes(role));const zone=$("#liste-docs");
  try{
    const res=await Promise.all(niveaux.map(n=>getDocs(query(collection(db,"documents"),where("niveau","==",n.id)))));
    const l=res.flatMap(s=>s.docs.map(d=>({id:d.id,...d.data()}))).sort((a,b)=>(b.creeLe?.toMillis?.()||0)-(a.creeLe?.toMillis?.()||0));
    zone.replaceChildren(...(l.length?l.map(d=>h("details",{class:"doc"},h("summary",{},h("b",{},d.titre||""),h("span",{class:"niv"},(NIVEAUX.find(n=>n.id===d.niveau)||{}).nom||"")),h("p",{class:"texte-doc"},d.texte||""))):[h("p",{class:"doux"},"Aucun document pour l’instant.")]));
  }catch(x){msg(erreur(x),true)}
}
main();
