/* RÉGLAGES : modifie seulement ce bloc */
const THELAW={
  ip:"survie-des-gens-chill.serv-mc.fr", version:"Java 26.2", discord:"https://discord.gg/kkYPnM22hJ",
  capitalUrl:"https://enoe-one.github.io/the_law/" /* adresse du site Capital City quand il sera en ligne */,
  firebase:{apiKey:"AIzaSyCcb6lQfVfvSUxM6Yp3HrW5xkZRD6Zmfo4", authDomain:"site-the-laww.firebaseapp.com", projectId:"site-the-laww", appId:"1:103711577952:web:bc0f58b4f1e8d659907005"} 
};
window.THELAW=THELAW;
document.querySelectorAll("[data-ip]").forEach(e=>e.textContent=THELAW.ip);
document.querySelectorAll("[data-version]").forEach(e=>e.textContent=THELAW.version);
document.querySelectorAll("[data-discord]").forEach(e=>e.href=THELAW.discord);
document.querySelectorAll("[data-capital]").forEach(e=>{if(THELAW.capitalUrl){e.href=THELAW.capitalUrl}else{e.setAttribute("aria-disabled","true");e.removeAttribute("href");e.textContent="Site de Capital City : bientôt"}});
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("vu");io.unobserve(e.target)}}),{threshold:.12});
document.querySelectorAll(".reveal").forEach(e=>io.observe(e));
