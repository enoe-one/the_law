import {configured,auth,db,signInWithEmailAndPassword,createUserWithEmailAndPassword,sendEmailVerification,GoogleAuthProvider,signInWithPopup,sendPasswordResetEmail,doc,getDoc,setDoc,serverTimestamp,erreur} from "./fb.js";
const $=s=>document.querySelector(s);
const marquer=()=>{try{localStorage.setItem("tl_connecte","1")}catch(e){}};
const retour=(()=>{const r=new URLSearchParams(location.search).get("retour");return /^[a-z-]+\.html$/.test(r||"")?r:"espace.html"})();
function msg(t,err){const e=$("#etat");e.hidden=false;e.className="etat"+(err?" erreur":"");e.textContent=t}
if(!configured){msg("Les comptes ne sont pas encore activés sur ce site.",true);$("#contenu").hidden=true}
else{
  const onglets={connexion:[$("#t-connexion"),$("#p-connexion")],inscription:[$("#t-inscription"),$("#p-inscription")]};
  const montrer=k=>Object.entries(onglets).forEach(([n,[b,p]])=>{b.setAttribute("aria-selected",n===k);p.hidden=n!==k});
  $("#t-connexion").onclick=()=>montrer("connexion");$("#t-inscription").onclick=()=>montrer("inscription");
  $("#f-connexion").addEventListener("submit",async e=>{e.preventDefault();
    try{await signInWithEmailAndPassword(auth,$("#ci-email").value.trim(),$("#ci-mdp").value);marquer();location.href=retour}catch(x){msg(erreur(x),true)}});
  $("#f-inscription").addEventListener("submit",async e=>{e.preventDefault();
    const email=$("#in-email").value.trim();
    try{const c=await createUserWithEmailAndPassword(auth,email,$("#in-mdp").value);
      await setDoc(doc(db,"users",c.user.uid),{pseudoMC:$("#in-pseudo").value.trim(),discord:$("#in-discord").value.trim(),email,creeLe:serverTimestamp()});
      try{await sendEmailVerification(c.user)}catch(e){}
      marquer();location.href=retour}catch(x){msg(erreur(x),true)}});
  $("#google").addEventListener("click",async()=>{
    try{const c=await signInWithPopup(auth,new GoogleAuthProvider());const s=await getDoc(doc(db,"users",c.user.uid));
      marquer();location.href=s.exists()?retour:"espace.html"}catch(x){msg(erreur(x),true)}});
  $("#oubli").addEventListener("click",async()=>{const email=$("#ci-email").value.trim();
    if(!email){msg("Écris d’abord ton email dans le champ ci-dessus.",true);return}
    try{await sendPasswordResetEmail(auth,email);msg("Un email de réinitialisation vient d’être envoyé.")}catch(x){msg(erreur(x),true)}});
}
