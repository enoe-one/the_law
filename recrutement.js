import {configured,db,attendreUtilisateur,lireDoc,sendEmailVerification,doc,getDoc,setDoc,serverTimestamp} from "./fb.js";
/* Questionnaire de recrutement : questions communes + questions propres à chaque poste */
const T="text",A="area",S="select";
const COMMUNES=[
 {id:"pseudo",label:"Ton pseudo Minecraft",type:T,req:1},
 {id:"discord",label:"Ton pseudo Discord",type:T,req:1},
 {id:"anciennete",label:"Depuis quand joues-tu à Minecraft ?",type:S,opts:["Moins d’un an","1 à 3 ans","Plus de 3 ans"],req:1},
 {id:"heures",label:"Combien d’heures par semaine peux-tu consacrer à l’empire ?",type:S,opts:["Moins de 5 h","5 à 10 h","10 à 20 h","Plus de 20 h"],req:1},
 {id:"motivation",label:"Pourquoi veux-tu rejoindre The Law ?",type:A,req:1}
];
const POSTES={
 builder:{nom:"Builder",desc:"Construit bâtiments et décors.",q:[
  {id:"style",label:"Quels styles de construction maîtrises-tu ?",type:A},
  {id:"realisation",label:"Une réalisation dont tu es fier (lien ou description)",type:A},
  {id:"outils",label:"Quels outils utilises-tu ?",hint:"WorldEdit, Litematica, VoxelSniper…",type:T}]},
 farmer:{nom:"Farmer",desc:"Fait tourner les fermes.",q:[
  {id:"fermes",label:"Quelles fermes sais-tu faire ou gérer ?",type:A},
  {id:"grosse",label:"As-tu déjà géré une grosse production ? Laquelle ?",type:A},
  {id:"regularite",label:"À quelle fréquence peux-tu relever les fermes ?",type:S,opts:["Tous les jours","Plusieurs fois par semaine","Une fois par semaine"]}]},
 soldat:{nom:"Soldat",desc:"Sert dans l’armée de l’empire.",q:[
  {id:"pvp",label:"Quelle est ton expérience du PvP ?",type:A},
  {id:"role",label:"Quel rôle préfères-tu ?",type:S,opts:["Attaque","Défense","Polyvalent"]},
  {id:"ordres",label:"Un général te donne un ordre que tu juges mauvais. Que fais-tu ?",type:A}]},
 garde:{nom:"Garde",desc:"Protège les lieux et les citoyens.",q:[
  {id:"surveillance",label:"As-tu déjà surveillé ou protégé un lieu sur un serveur ?",type:A},
  {id:"horaires",label:"Sur quels créneaux peux-tu monter la garde ?",type:S,opts:["Journée","Soirée","Nuit","Variable"]},
  {id:"intrus",label:"Tu croises un inconnu dans une zone interdite. Que fais-tu ?",type:A}]},
 commercant:{nom:"Commerçant",desc:"Tient des boutiques, fait circuler les diamants.",q:[
  {id:"commerce",label:"As-tu déjà tenu une boutique ou fait du commerce sur un serveur ?",type:A},
  {id:"prix",label:"Comment fixes-tu un prix en diamants ?",type:A},
  {id:"produits",label:"Quels produits voudrais-tu vendre ?",type:T}]},
 mineur:{nom:"Mineur",desc:"Récolte les minerais.",q:[
  {id:"techniques",label:"Quelles techniques de minage utilises-tu ?",type:A},
  {id:"materiel",label:"Quel matériel possèdes-tu déjà ?",type:T},
  {id:"minerai",label:"Quel minerai préfères-tu récolter ?",type:T}]},
 redstoneur:{nom:"Redstoneur",desc:"Conçoit mécanismes et fermes automatiques.",q:[
  {id:"niveau",label:"Ton niveau en redstone",type:S,opts:["1 : débutant","2","3 : confirmé","4","5 : expert"]},
  {id:"projets",label:"Tes plus beaux montages (description ou lien)",type:A},
  {id:"outils",label:"Utilises-tu Litematica ou un autre outil ?",type:T}]},
 explorateur:{nom:"Explorateur",desc:"Explore et cartographie de nouvelles terres.",q:[
  {id:"exp",label:"Quelles explorations as-tu déjà faites ?",type:A},
  {id:"materiel",label:"As-tu des élytres et des fusées ?",type:S,opts:["Oui","En partie","Non"]},
  {id:"dispo",label:"Peux-tu partir en expédition de plusieurs heures ?",type:S,opts:["Oui","Parfois","Rarement"]}]},
 diplomate:{nom:"Diplomate",desc:"Représente l’empire auprès des autres.",q:[
  {id:"negoc",label:"As-tu déjà négocié ou représenté un groupe ? Raconte.",type:A},
  {id:"conflit",label:"Un autre pays insulte l’empire. Comment réagis-tu ?",type:A},
  {id:"langues",label:"Quelles langues parles-tu ?",type:T}]},
 gestionnaire:{nom:"Gestionnaire des ressources",desc:"Organise stocks et ressources.",q:[
  {id:"gestion",label:"As-tu déjà géré des stocks ou un inventaire ?",type:A},
  {id:"orga",label:"Comment organiserais-tu un grand entrepôt ?",type:A},
  {id:"discretion",label:"Que fais-tu des informations sensibles sur les réserves de l’empire ?",type:A}]}
};
const ENTRETIEN=[
 {id:"mode",label:"Préfères-tu un entretien vocal sur Discord ou écrit ?",type:S,opts:["Vocal","Écrit"],req:1}
];
const CRENEAUX=["Semaine en soirée","Samedi","Dimanche","Autre (à préciser sur Discord)"];
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
function champ(q,pre){
  const id=pre+q.id, req=q.req?" required":"", hint=q.hint?`<small>${esc(q.hint)}</small>`:"";
  let c;
  if(q.type===A) c=`<textarea id="${id}" name="${id}" maxlength="1000"${req}></textarea>`;
  else if(q.type===S) c=`<select id="${id}" name="${id}"${req}><option value="">Choisir…</option>${q.opts.map(o=>`<option>${esc(o)}</option>`).join("")}</select>`;
  else c=`<input type="text" id="${id}" name="${id}" maxlength="200"${req}>`;
  return `<div class="champ"><label for="${id}">${esc(q.label)}${q.req?" *":""}</label>${hint}${c}</div>`;
}
const form=$("#candidature"), etat=$("#etat");
function message(txt,erreur){etat.hidden=false;etat.className="etat"+(erreur?" erreur":"");etat.innerHTML=txt}
let user=null, profil=null, regl=null;
if(configured){
  regl=await (window.reglagesPromise||Promise.resolve(null));
  user=await attendreUtilisateur();
  if(regl&&regl.recrutementOuvert===false){
    form.hidden=true;message('Le recrutement est <b>fermé pour le moment</b>. Reviens bientôt, ou passe sur le <a data-discord href="'+THELAW.discord+'" rel="noopener">Discord</a> pour être prévenu de la réouverture.');
  }else if(!user){
    form.hidden=true;message('Connecte-toi pour postuler : tu pourras suivre ta candidature dans ton espace.<br><br><a class="bouton" href="connexion.html?retour=recrutement.html">Se connecter ou créer un compte</a>');
  }else if(!user.emailVerified){
    form.hidden=true;message('Vérifie ton adresse email pour pouvoir postuler : clique sur le lien reçu par email (regarde aussi les spams).<br><br><button class="bouton" id="renvoi" type="button">Renvoyer l’email</button> <button class="bouton second" id="verifie" type="button">J’ai vérifié mon email</button>');
    $("#renvoi").onclick=async()=>{try{await sendEmailVerification(user);message("Email envoyé. Clique sur le lien, puis sur « J’ai vérifié mon email ».")}catch(e){message("Impossible d’envoyer l’email pour le moment. Réessaie dans quelques minutes.",true)}};
    $("#verifie").onclick=async()=>{try{await user.reload();await user.getIdToken(true);location.reload()}catch(e){message("Vérification impossible pour le moment.",true)}};
  }else profil=await lireDoc("users",user.uid);
}
const fermes=(regl&&regl.postesFermes)||[];
$("#postes").innerHTML=Object.entries(POSTES).map(([k,p])=>`<div class="poste"><input type="radio" name="poste" id="p-${k}" value="${k}" required${fermes.includes(k)?" disabled":""}><label for="p-${k}"><b>${esc(p.nom)}</b><small>${fermes.includes(k)?"Poste fermé pour le moment.":esc(p.desc)}</small></label></div>`).join("");
$("#communes").innerHTML=COMMUNES.map(q=>champ(q,"c_")).join("");
$("#entretien").innerHTML=ENTRETIEN.map(q=>champ(q,"e_")).join("")+`<div class="champ cases"><span class="lib">Créneaux possibles pour l’entretien *</span>${CRENEAUX.map(c=>`<label><input type="checkbox" name="creneau" value="${esc(c)}"> ${esc(c)}</label>`).join("")}</div>`;
if(profil){$("#c_pseudo").value=profil.pseudoMC||"";$("#c_discord").value=profil.discord||""}
form.addEventListener("change",e=>{
  if(e.target.name!=="poste")return;
  const p=POSTES[e.target.value];
  $("#specifiques-titre").textContent="Questions pour le poste de "+p.nom.toLowerCase();
  $("#specifiques").innerHTML=p.q.map(q=>champ(q,"s_")).join("");
  $("#suite").hidden=false;
});
function resume(d){
  const p=POSTES[d.poste];const lignes=["**Candidature The Law**","Poste : "+p.nom];
  COMMUNES.forEach(q=>lignes.push(q.label+" : "+(d["c_"+q.id]||"")));
  p.q.forEach(q=>lignes.push(q.label+" : "+(d["s_"+q.id]||"")));
  ENTRETIEN.forEach(q=>lignes.push(q.label+" : "+(d["e_"+q.id]||"")));
  lignes.push("Créneaux d’entretien : "+(d.creneaux||""));
  return lignes.join("\n");
}
async function envoyer(d,texte){
  if(!configured||!user) return "secours";
  const ref=doc(db,"candidatures",user.uid+"_"+d.poste);
  try{
    if((await getDoc(ref)).exists()) return "deja";
    await setDoc(ref,{uid:user.uid,pseudoMC:d.c_pseudo,discord:d.c_discord,poste:d.poste,posteNom:POSTES[d.poste].nom,resume:texte,creneaux:d.creneaux,statut:"nouveau",creeLe:serverTimestamp()});
    return "ok";
  }catch(err){return "secours"}
}
form.addEventListener("submit",async e=>{
  e.preventDefault();
  if(form.site.value) return;                              // piège anti-robots
  const fd=new FormData(form), d={};
  fd.forEach((v,k)=>{ if(k!=="creneau"&&k!=="site") d[k]=v.toString().trim() });
  d.creneaux=fd.getAll("creneau").join(", ");
  if(!d.creneaux){message("Choisis au moins un créneau pour l’entretien.",true);return}
  if(!form.reglement.checked){message("Tu dois accepter les lois de l’empire pour candidater.",true);return}
  const btn=$("#envoyer");btn.disabled=true;btn.textContent="Envoi…";
  const texte=resume(d);
  const r=await envoyer(d,texte);
  btn.disabled=false;btn.textContent="Envoyer ma candidature";
  if(r==="ok"){
    form.hidden=true;message('<b>Candidature envoyée.</b> Suis son état dans ton espace, et rejoins le Discord de l’empire : un empereur ou un général te contactera pour l’entretien.<br><br><a class="bouton" href="espace.html">Mon espace</a> <a class="bouton second" data-discord href="'+THELAW.discord+'" rel="noopener">Rejoindre le Discord</a>');
  }else if(r==="deja"){
    message('Tu as déjà postulé à ce poste. Suis son état dans <a href="espace.html">Mon espace</a>.',true);
  }else{
    $("#secours").hidden=false;$("#resume").value=texte;
    message("L’envoi automatique n’est pas disponible. <b>Copie ta candidature</b> ci-dessous et colle-la dans un ticket sur le Discord de l’empire.",true);
    $("#secours").scrollIntoView({behavior:"smooth",block:"center"});
  }
});
$("#copier").addEventListener("click",async()=>{
  const r=$("#resume");r.select();
  try{await navigator.clipboard.writeText(r.value);$("#copier").textContent="Copié"}catch(x){document.execCommand("copy");$("#copier").textContent="Copié"}
});
