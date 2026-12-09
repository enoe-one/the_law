import {configured,auth,db,attendreUtilisateur,lireDoc,roleStaff,signOut,doc,setDoc,updateDoc,collection,query,where,getDocs,serverTimestamp,STATUTS,ROLES,h,erreur,dateFr} from "./fb.js";
const $=s=>document.querySelector(s);
function msg(t,err){const e=$("#etat");e.hidden=false;e.className="etat"+(err?" erreur":"");e.textContent=t}
async function main(){
  if(!configured){msg("Les comptes ne sont pas encore activés sur ce site.",true);$("#contenu").hidden=true;return}
  const u=await attendreUtilisateur();
  if(!u){location.replace("connexion.html?retour=espace.html");return}
  $("#contenu").hidden=false;$("#email").textContent=u.email||"";
  const role=await roleStaff(u.uid);
  if(role){$("#staff").hidden=false;$("#role").textContent=ROLES[role]||role}
  let profil=await lireDoc("users",u.uid);
  if(!profil||!profil.pseudoMC)msg("Complète ton profil : ton pseudo Minecraft est nécessaire pour postuler.");
  $("#pseudo").value=profil?profil.pseudoMC||"":"";$("#discord").value=profil?profil.discord||"":"";
  $("#f-profil").addEventListener("submit",async e=>{e.preventDefault();
    const d={pseudoMC:$("#pseudo").value.trim(),discord:$("#discord").value.trim()};
    try{if(profil)await updateDoc(doc(db,"users",u.uid),d);else await setDoc(doc(db,"users",u.uid),{...d,email:u.email||"",creeLe:serverTimestamp()});
      profil={...(profil||{}),...d};msg("Profil enregistré.")}catch(x){msg(erreur(x),true)}});
  $("#deco").addEventListener("click",async()=>{await signOut(auth);location.href="index.html"});
  const liste=$("#candidatures");
  try{
    const s=await getDocs(query(collection(db,"candidatures"),where("uid","==",u.uid)));
    const c=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.creeLe?.toMillis?.()||0)-(a.creeLe?.toMillis?.()||0));
    liste.replaceChildren(...(c.length?c.map(x=>h("li",{class:"cand"},h("div",{},h("b",{},x.posteNom||x.poste),h("br"),h("small",{},"Envoyée le "+dateFr(x.creeLe))),
      h("span",{class:"badge s-"+x.statut},STATUTS[x.statut]||x.statut))):[h("li",{class:"doux"},"Aucune candidature pour l’instant.")]));
  }catch(x){liste.replaceChildren(h("li",{},erreur(x)))}
}
main();
