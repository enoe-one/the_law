import {configured,attendreUtilisateur,lireDoc,db,doc,setDoc,deleteDoc,collection,getDocs,serverTimestamp,h,erreur} from "./fb.js";
const $=s=>document.querySelector(s);
function msg(t,err){const e=$("#etat");e.hidden=false;e.className="etat"+(err?" erreur":"");e.textContent=t}
const quand=iso=>{const d=new Date(iso);return isNaN(d)?"":d.toLocaleString("fr-FR",{weekday:"long",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"})};
async function main(){
  const zone=$("#liste");
  if(!configured){zone.replaceChildren(h("p",{class:"doux"},"Le calendrier sera disponible dès l’activation des comptes."));return}
  let u=null,pseudo="";try{u=await attendreUtilisateur()}catch(e){}
  const verifie=!!(u&&u.emailVerified);
  if(verifie){const p=await lireDoc("users",u.uid);pseudo=(p&&p.pseudoMC)||""}
  if(!u)$("#aide").replaceChildren("Connecte-toi pour t’inscrire aux événements : ",h("a",{href:"connexion.html?retour=calendrier.html"},"Se connecter"));
  else if(!verifie)$("#aide").textContent="Vérifie ton adresse email (dans Mon espace) pour pouvoir t’inscrire.";
  else if(!pseudo)$("#aide").replaceChildren("Complète ton profil dans ",h("a",{href:"espace.html"},"Mon espace")," pour pouvoir t’inscrire.");
  async function charger(){
    try{
      const s=await getDocs(collection(db,"evenements"));
      const maintenant=Date.now()-3*3600e3;
      const l=s.docs.map(d=>({id:d.id,...d.data()})).filter(e=>new Date(e.debut).getTime()>=maintenant).sort((a,b)=>new Date(a.debut)-new Date(b.debut));
      const cartes=[];
      for(const e of l){
        let nb=null,moi=false;
        if(verifie){try{const ins=await getDocs(collection(db,"evenements",e.id,"inscrits"));nb=ins.docs.length;moi=ins.docs.some(x=>x.id===u.uid)}catch(x){}}
        const actions=[];
        if(verifie&&pseudo)actions.push(h("button",{class:"bouton"+(moi?" second":""),type:"button",onclick:async()=>{
          try{if(moi)await deleteDoc(doc(db,"evenements",e.id,"inscrits",u.uid));else await setDoc(doc(db,"evenements",e.id,"inscrits",u.uid),{pseudo,creeLe:serverTimestamp()});charger()}catch(x){msg(erreur(x),true)}}},moi?"Me désinscrire":"M’inscrire"));
        cartes.push(h("article",{class:"evenement"},h("p",{class:"date"},quand(e.debut)),h("h2",{},e.titre||""),
          e.lieu?h("p",{class:"lieu-ev"},"Lieu : "+e.lieu):"",e.description?h("p",{class:"corps"},e.description):"",
          nb!==null?h("p",{class:"doux"},nb+" inscrit"+(nb>1?"s":"")+(moi?" · tu es inscrit":"")):"",h("div",{class:"actions gauche"},actions)));
      }
      zone.replaceChildren(...(cartes.length?cartes:[h("p",{class:"doux"},"Aucun événement prévu pour le moment. Reviens bientôt, ou suis les actualités.")]));
    }catch(x){msg(erreur(x),true)}
  }
  charger();
}
main();
