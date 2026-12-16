/* Couche Firebase partagée (comptes + base de données). Réglages : THELAW.firebase dans site.js.
   Le SDK n'est chargé que si Firebase est configuré. */
const cfg=window.THELAW.firebase;
export const configured=Boolean(cfg.apiKey&&cfg.projectId&&cfg.appId);
const V="https://www.gstatic.com/firebasejs/10.14.1/";
const [M,Au,Fs]=configured?await Promise.all([import(V+"firebase-app.js"),import(V+"firebase-auth.js"),import(V+"firebase-firestore.js")]):[{},{},{}];
const app=configured?M.initializeApp(cfg):null;
export const auth=app?Au.getAuth(app):null, db=app?Fs.getFirestore(app):null;
export const {onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,GoogleAuthProvider,signInWithPopup,signOut,sendPasswordResetEmail,sendEmailVerification,deleteUser}=Au;
export const {doc,getDoc,setDoc,updateDoc,deleteDoc,collection,query,where,orderBy,limit,getDocs,addDoc,onSnapshot,serverTimestamp}=Fs;
export const STATUTS={nouveau:"En attente",entretien:"Entretien prévu",accepte:"Accepté",refuse:"Refusé"};
export const ROLES={empereur:"Empereur",general:"Grand général",diplomate:"Diplomate",membre:"Membre"};
const TOUS=["membre","diplomate","general","empereur"],EM=["general","empereur"],DIPLO=["diplomate","general","empereur"];
/* Canaux de discussion : qui lit, qui écrit (les règles Firestore appliquent exactement la même grille) */
export const CANAUX=[
  {id:"general",nom:"Général",desc:"Discussion ouverte à tous les membres.",lire:TOUS,ecrire:TOUS},
  {id:"annonces",nom:"Annonces",desc:"Annonces officielles de l’état-major (lecture seule pour les membres).",lire:TOUS,ecrire:EM},
  {id:"diplomatie",nom:"Diplomatie",desc:"Canal privé des diplomates et de l’état-major.",lire:DIPLO,ecrire:DIPLO},
  {id:"etat-major",nom:"État-major",desc:"Canal privé des généraux et des empereurs.",lire:EM,ecrire:EM},
  {id:"empereurs",nom:"Empereurs",desc:"Canal privé des deux empereurs.",lire:["empereur"],ecrire:["empereur"]}];
/* Niveaux d'accès des documents internes */
export const NIVEAUX=[
  {id:"membre",nom:"Tous les membres",roles:TOUS},{id:"diplomatie",nom:"Diplomatie",roles:DIPLO},
  {id:"etat-major",nom:"État-major",roles:EM},{id:"empereurs",nom:"Empereurs",roles:["empereur"]}];
export const GRADES={citoyen:"Citoyen",soldat:"Soldat",sergent:"Sergent",commandant:"Commandant"};
export const TYPES_TRAITES={alliance:"Alliance","non-agression":"Pacte de non-agression",commerce:"Accord commercial",paix:"Traité de paix",autre:"Autre"};
export const STATUTS_TRAITES={propose:"Proposé",accepte:"Accepté",refuse:"Refusé",rompu:"Rompu"};
export const STATUTS_VISITES={nouveau:"En attente",acceptee:"Acceptée",refusee:"Refusée"};
export const estEtatMajor=r=>r==="general"||r==="empereur";
export async function monRole(uid){try{const s=await lireDoc("staff",uid);return s&&ROLES[s.role]?s.role:"membre"}catch(e){return "membre"}}
/* Le premier empereur est reconnu par son email vérifié (règle Firestore) : on crée son rôle à sa première connexion */
export async function amorcer(u){
  try{if(!u.emailVerified)return;const k="tl_amorce_"+u.uid;if(localStorage.getItem(k))return;localStorage.setItem(k,"1");
    if(!(await getDoc(doc(db,"staff",u.uid))).exists())await setDoc(doc(db,"staff",u.uid),{role:"empereur"})}catch(e){}
}
/* Crée un élément DOM : le texte est toujours inséré en texte brut (pas de HTML venant des utilisateurs) */
export function h(tag,attrs={},...kids){const e=document.createElement(tag);
  for(const[k,v]of Object.entries(attrs)){if(k==="class")e.className=v;else if(k.startsWith("on"))e.addEventListener(k.slice(2),v);else if(v!==false&&v!=null)e.setAttribute(k,v===true?"":v)}
  kids.flat().forEach(c=>e.append(c instanceof Node?c:String(c??"")));return e}
export function erreur(e){const c=(e&&e.code)||"";
  const m={"auth/invalid-credential":"Email ou mot de passe incorrect.","auth/wrong-password":"Email ou mot de passe incorrect.","auth/user-not-found":"Email ou mot de passe incorrect.",
   "auth/email-already-in-use":"Un compte existe déjà avec cet email.","auth/weak-password":"Mot de passe trop faible (8 caractères minimum).","auth/invalid-email":"Adresse email invalide.",
   "auth/popup-closed-by-user":"Connexion Google annulée.","auth/too-many-requests":"Trop d’essais. Réessaie dans quelques minutes.","auth/network-request-failed":"Problème de connexion internet.",
   "auth/unauthorized-domain":"Ce site n’est pas dans les domaines autorisés de Firebase.","permission-denied":"Action refusée par les règles de sécurité."};
  return m[c]||"Une erreur est survenue ("+(c||"inconnue")+").";}
export function attendreUtilisateur(){return new Promise(res=>{const off=onAuthStateChanged(auth,u=>{off();try{u?localStorage.setItem("tl_connecte","1"):localStorage.removeItem("tl_connecte")}catch(e){}res(u)})})}
export async function lireDoc(col,id){const s=await getDoc(doc(db,col,id));return s.exists()?{id:s.id,...s.data()}:null}
export async function roleStaff(uid){const s=await lireDoc("staff",uid);return s?s.role:null}
export function dateFr(ts){try{return ts.toDate().toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short"})}catch(e){return ""}}

export const POSTES_NOMS={builder:"Builder",farmer:"Farmer",soldat:"Soldat",garde:"Garde",commercant:"Commerçant",mineur:"Mineur",redstoneur:"Redstoneur",explorateur:"Explorateur",diplomate:"Diplomate",gestionnaire:"Gestionnaire des ressources"};
/* Journal d'activité du staff (lecture réservée au staff, écriture seule : on ne peut ni modifier ni effacer une ligne) */
export async function journaliser(action,detail){
  try{const u=auth.currentUser;const p=await lireDoc("users",u.uid);
    await addDoc(collection(db,"journal"),{action,detail:String(detail||"").slice(0,300),par:(p&&p.pseudoMC)||u.email||u.uid,creeLe:serverTimestamp()})}catch(e){}
}
export const REGLAGES_DEFAUT={recrutementOuvert:true,postesFermes:[],banniere:"",banniereActive:false};
