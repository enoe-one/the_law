import {configured,db,attendreUtilisateur,lireDoc,sendEmailVerification,doc,addDoc,deleteDoc,collection,query,where,getDocs,serverTimestamp,STATUTS_VISITES,h,erreur,dateFr} from "./fb.js";
const $=s=>document.querySelector(s);
function msg(t,err){const e=$("#etat");e.hidden=false;e.className="etat"+(err?" erreur":"");e.textContent=t}
async function main(){
  if(!configured){msg("Les comptes ne sont pas encore activés sur ce site.",true);$("#contenu").hidden=true;return}
  const u=await attendreUtilisateur();
  if(!u){$("#contenu").hidden=true;$("#connexion").hidden=false;return}
  if(!u.emailVerified){$("#contenu").hidden=true;$("#verif").hidden=false;
    $("#renvoyer").onclick=async()=>{try{await sendEmailVerification(u);msg("Email de vérification envoyé. Regarde aussi tes spams.")}catch(x){msg(erreur(x),true)}};
    $("#verifie").onclick=async()=>{try{await u.reload();await u.getIdToken(true);location.reload()}catch(x){msg(erreur(x),true)}};return}
  const profil=await lireDoc("users",u.uid),pseudo=(profil&&profil.pseudoMC)||"";
  if(!pseudo){$("#contenu").hidden=true;msg("Complète ton profil (pseudo Minecraft) dans Mon espace avant de demander une visite.",true);return}
  $("#contenu").hidden=false;
  const demain=new Date(Date.now()+864e5).toISOString().slice(0,10);$("#v-date").min=demain;
  $("#f-visite").addEventListener("submit",async e=>{e.preventDefault();
    const nb=parseInt($("#v-nb").value,10);if(!(nb>=1&&nb<=10)){msg("Le nombre de visiteurs doit être entre 1 et 10.",true);return}
    try{await addDoc(collection(db,"visites"),{uid:u.uid,pseudoMC:pseudo,date:$("#v-date").value,nb,invites:$("#v-invites").value.trim(),motif:$("#v-motif").value.trim(),statut:"nouveau",creeLe:serverTimestamp()});
      $("#f-visite").reset();msg("Demande envoyée. L’état-major l’examinera : suis sa réponse ci-dessous.");charger()}catch(x){msg(erreur(x),true)}});
  const liste=$("#mes-visites");
  async function charger(){
    try{const s=await getDocs(query(collection(db,"visites"),where("uid","==",u.uid)));
      const l=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.creeLe?.toMillis?.()||0)-(a.creeLe?.toMillis?.()||0));
      liste.replaceChildren(...(l.length?l.map(v=>h("li",{class:"cand"},h("div",{},h("b",{},"Visite du "+v.date+" · "+v.nb+" personne"+(v.nb>1?"s":"")),h("br"),h("small",{},"Demandée le "+dateFr(v.creeLe)),
        v.messageStaff?h("p",{class:"msg-staff"},h("b",{},"Réponse de l’état-major : "),v.messageStaff):""),
        h("div",{},h("span",{class:"badge s-v-"+v.statut},STATUTS_VISITES[v.statut]||v.statut),
          v.statut==="nouveau"?h("button",{class:"mini",type:"button",onclick:async()=>{if(!confirm("Annuler cette demande ?"))return;try{await deleteDoc(doc(db,"visites",v.id));charger()}catch(x){msg(erreur(x),true)}}},"Annuler"):""))):[h("li",{class:"doux"},"Aucune demande pour l’instant.")]));
    }catch(x){liste.replaceChildren(h("li",{},erreur(x)))}
  }
  charger();
}
main();
