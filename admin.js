import {configured,auth,db,attendreUtilisateur,lireDoc,roleStaff,doc,getDoc,setDoc,updateDoc,deleteDoc,collection,query,orderBy,getDocs,serverTimestamp,STATUTS,ROLES,h,erreur,dateFr} from "./fb.js";
const $=s=>document.querySelector(s);
function msg(t,err){const e=$("#etat");e.hidden=false;e.className="etat"+(err?" erreur":"");e.textContent=t}
const POSTES={builder:"Builder",farmer:"Farmer",soldat:"Soldat",garde:"Garde",commercant:"Commerçant",mineur:"Mineur",redstoneur:"Redstoneur",explorateur:"Explorateur",diplomate:"Diplomate",gestionnaire:"Gestionnaire des ressources"};
let moi,monRole,cands=[],users=[],staff={};
async function main(){
  if(!configured){msg("Les comptes ne sont pas encore activés sur ce site.",true);$("#gate").hidden=true;return}
  const u=await attendreUtilisateur();
  if(!u){location.replace("connexion.html?retour=admin.html");return}
  moi=u;monRole=await roleStaff(u.uid);
  if(!monRole){$("#refus").hidden=false;$("#admin").hidden=true;return}
  $("#refus").hidden=true;$("#admin").hidden=false;$("#moi").textContent=(ROLES[monRole]||monRole);
  const onglets={cand:[$("#t-cand"),$("#p-cand")],comptes:[$("#t-comptes"),$("#p-comptes")]};
  const montrer=k=>Object.entries(onglets).forEach(([n,[b,p]])=>{b.setAttribute("aria-selected",n===k);p.hidden=n!==k});
  $("#t-cand").onclick=()=>montrer("cand");$("#t-comptes").onclick=()=>montrer("comptes");
  $("#f-statut").onchange=$("#f-poste").onchange=rendreCands;
  $("#f-poste").append(...Object.entries(POSTES).map(([k,n])=>h("option",{value:k},n)));
  await charger();
}
async function charger(){
  try{
    const [c,us,st]=await Promise.all([getDocs(query(collection(db,"candidatures"),orderBy("creeLe","desc"))),getDocs(collection(db,"users")),getDocs(collection(db,"staff"))]);
    cands=c.docs.map(d=>({id:d.id,...d.data()}));users=us.docs.map(d=>({id:d.id,...d.data()}));staff={};st.docs.forEach(d=>staff[d.id]=d.data().role);
    rendreCands();rendreComptes();
  }catch(x){msg(erreur(x),true)}
}
function rendreCands(){
  const fs=$("#f-statut").value,fp=$("#f-poste").value;
  const l=cands.filter(c=>(!fs||c.statut===fs)&&(!fp||c.poste===fp));
  $("#nb").textContent=l.length+" candidature"+(l.length>1?"s":"");
  $("#corps-cand").replaceChildren(...(l.length?l.map(c=>h("tr",{},h("td",{},dateFr(c.creeLe)),h("td",{},c.pseudoMC||""),h("td",{},c.posteNom||c.poste),
    h("td",{},h("span",{class:"badge s-"+c.statut},STATUTS[c.statut]||c.statut)),
    h("td",{},h("button",{class:"mini",type:"button",onclick:()=>ouvrir(c)},"Ouvrir")))):[h("tr",{},h("td",{colspan:5},"Aucune candidature."))]));
}
async function ouvrir(c){
  const zone=$("#detail");zone.hidden=false;
  let notes="";try{const n=await lireDoc("notesStaff",c.id);notes=n?n.texte||"":""}catch(x){}
  const sel=h("select",{id:"d-statut"},...Object.entries(STATUTS).map(([k,v])=>h("option",{value:k,selected:k===c.statut},v)));
  const txt=h("textarea",{id:"d-notes",maxlength:"2000"},notes);
  zone.replaceChildren(h("h3",{},"Candidature de "+(c.pseudoMC||"?")+" : "+(c.posteNom||c.poste)),
    h("p",{class:"doux"},"Discord : "+(c.discord||"—")+" · Créneaux : "+(c.creneaux||"—")),
    h("pre",{class:"resume-lecture"},c.resume||""),
    h("div",{class:"champ"},h("label",{for:"d-statut"},"Statut"),sel),
    h("div",{class:"champ"},h("label",{for:"d-notes"},"Notes du staff (invisibles pour le candidat)"),txt),
    h("button",{class:"bouton",type:"button",onclick:async()=>{
      try{const par=(await lireDoc("users",moi.uid))?.pseudoMC||moi.email||moi.uid;
        await updateDoc(doc(db,"candidatures",c.id),{statut:sel.value,traitePar:par,traiteLe:serverTimestamp()});
        await setDoc(doc(db,"notesStaff",c.id),{texte:txt.value,par,le:serverTimestamp()});
        c.statut=sel.value;rendreCands();msg("Candidature mise à jour.")}catch(x){msg(erreur(x),true)}}},"Enregistrer"));
  zone.scrollIntoView({behavior:"smooth",block:"nearest"});
}
function rendreComptes(){
  const estEmp=monRole==="empereur";
  $("#nb-c").textContent=users.length+" compte"+(users.length>1?"s":"");
  $("#corps-comptes").replaceChildren(...users.map(u=>{
    const r=staff[u.id];
    const acts=[h("button",{class:"mini",type:"button",onclick:()=>basculer(u)},u.suspendu?"Réactiver":"Suspendre")];
    if(estEmp&&u.id!==moi.uid){
      acts.push(h("button",{class:"mini",type:"button",onclick:()=>nommer(u,"general")},"Nommer général"),
                h("button",{class:"mini",type:"button",onclick:()=>nommer(u,"empereur")},"Nommer empereur"));
      if(r)acts.push(h("button",{class:"mini danger",type:"button",onclick:()=>retirer(u)},"Retirer du staff"));
    }
    return h("tr",{},h("td",{},u.pseudoMC||"—"),h("td",{},u.discord||"—"),h("td",{},u.email||"—"),
      h("td",{},r?ROLES[r]||r:"Citoyen"),h("td",{},u.suspendu?h("span",{class:"badge s-refuse"},"Suspendu"):"Actif"),h("td",{class:"acts"},acts))}));
}
async function basculer(u){try{await updateDoc(doc(db,"users",u.id),{suspendu:!u.suspendu});u.suspendu=!u.suspendu;rendreComptes()}catch(x){msg(erreur(x),true)}}
async function nommer(u,role){if(!confirm("Nommer "+(u.pseudoMC||u.email)+" : "+ROLES[role]+" ?"))return;
  try{await setDoc(doc(db,"staff",u.id),{role});staff[u.id]=role;rendreComptes();msg("Rôle mis à jour.")}catch(x){msg(erreur(x),true)}}
async function retirer(u){if(!confirm("Retirer "+(u.pseudoMC||u.email)+" du staff ?"))return;
  try{await deleteDoc(doc(db,"staff",u.id));delete staff[u.id];rendreComptes();msg("Rôle retiré.")}catch(x){msg(erreur(x),true)}}
main();
