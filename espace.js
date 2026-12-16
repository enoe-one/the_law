import {configured,auth,db,attendreUtilisateur,lireDoc,monRole,amorcer,signOut,sendEmailVerification,deleteUser,doc,setDoc,updateDoc,deleteDoc,collection,query,where,getDocs,serverTimestamp,STATUTS,ROLES,GRADES,estEtatMajor,h,erreur,dateFr} from "./fb.js";
const $=s=>document.querySelector(s);
function msg(t,err){const e=$("#etat");e.hidden=false;e.className="etat"+(err?" erreur":"");e.textContent=t}
async function main(){
  if(!configured){msg("Les comptes ne sont pas encore activés sur ce site.",true);$("#contenu").hidden=true;return}
  const u=await attendreUtilisateur();
  if(!u){location.replace("connexion.html?retour=espace.html");return}
  $("#contenu").hidden=false;$("#email").textContent=u.email||"";
  if(!u.emailVerified){$("#verif").hidden=false;
    $("#renvoyer").onclick=async()=>{try{await sendEmailVerification(u);msg("Email de vérification envoyé. Pense à regarder tes spams.")}catch(x){msg(erreur(x),true)}};
    $("#verifie").onclick=async()=>{try{await u.reload();await u.getIdToken(true);location.reload()}catch(x){msg(erreur(x),true)}}}
  await amorcer(u);
  const role=await monRole(u.uid);
  $("#role").textContent=ROLES[role]||role;
  if(estEtatMajor(role))$("#lien-admin").hidden=false;
  let profil=await lireDoc("users",u.uid);
  if(!profil||!profil.pseudoMC)msg("Complète ton profil : ton pseudo Minecraft est nécessaire pour postuler et pour l’espace membres.");
  $("#grade").textContent=GRADES[(profil&&profil.grade)||"citoyen"]||"Citoyen";
  $("#pseudo").value=profil?profil.pseudoMC||"":"";$("#discord").value=profil?profil.discord||"":"";
  $("#f-profil").addEventListener("submit",async e=>{e.preventDefault();
    const d={pseudoMC:$("#pseudo").value.trim(),discord:$("#discord").value.trim()};
    try{if(profil)await updateDoc(doc(db,"users",u.uid),d);else await setDoc(doc(db,"users",u.uid),{...d,email:u.email||"",creeLe:serverTimestamp()});
      profil={...(profil||{}),...d};msg("Profil enregistré.")}catch(x){msg(erreur(x),true)}});
  $("#deco").addEventListener("click",async()=>{await signOut(auth);try{localStorage.removeItem("tl_connecte")}catch(x){}location.href="index.html"});
  const liste=$("#candidatures");
  async function charger(){
    try{
      const s=await getDocs(query(collection(db,"candidatures"),where("uid","==",u.uid)));
      const c=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.creeLe?.toMillis?.()||0)-(a.creeLe?.toMillis?.()||0));
      liste.replaceChildren(...(c.length?c.map(x=>h("li",{class:"cand"},h("div",{},h("b",{},x.posteNom||x.poste),h("br"),h("small",{},"Envoyée le "+dateFr(x.creeLe)),
          x.messageStaff?h("p",{class:"msg-staff"},h("b",{},"Message du staff : "),x.messageStaff):""),
        h("div",{},h("span",{class:"badge s-"+x.statut},STATUTS[x.statut]||x.statut),
          x.statut==="nouveau"?h("button",{class:"mini",type:"button",onclick:async()=>{if(!confirm("Retirer cette candidature ?"))return;
            try{await deleteDoc(doc(db,"candidatures",x.id));try{await deleteDoc(doc(db,"notesStaff",x.id))}catch(e){}msg("Candidature retirée.");charger()}catch(e){msg(erreur(e),true)}}},"Retirer"):""))):[h("li",{class:"doux"},"Aucune candidature pour l’instant.")]));
    }catch(x){liste.replaceChildren(h("li",{},erreur(x)))}
  }
  await charger();
  $("#supprimer").addEventListener("click",async()=>{
    if(role!=="membre"){msg("Tu as un rôle dans l’empire ("+(ROLES[role]||role)+") : demande à un empereur de te le retirer avant de supprimer ton compte.",true);return}
    if(prompt("Cette action est définitive : ton compte, ton profil et tes candidatures seront effacés.\nTape SUPPRIMER pour confirmer.")!=="SUPPRIMER")return;
    try{
      const s=await getDocs(query(collection(db,"candidatures"),where("uid","==",u.uid)));
      for(const d of s.docs){try{await deleteDoc(doc(db,"notesStaff",d.id))}catch(e){}await deleteDoc(doc(db,"candidatures",d.id))}
      await deleteDoc(doc(db,"users",u.uid));
      await deleteUser(u);try{localStorage.removeItem("tl_connecte")}catch(x){}location.href="index.html";
    }catch(x){msg(x&&x.code==="auth/requires-recent-login"?"Pour des raisons de sécurité, déconnecte-toi, reconnecte-toi, puis recommence.":erreur(x),true)}
  });
}
main();
