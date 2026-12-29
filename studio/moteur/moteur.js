// Moteur déterministe : window.__rendreFrame(t) est une fonction pure du temps.
// Aucune horloge, aucun hasard non seedé : la même image sort à chaque rendu.
import * as THREE from 'three';
import { SCENES } from './scenes.js';

const params = new URLSearchParams(location.search);
const largeur = Number(params.get('w') ?? 540);
const hauteur = Number(params.get('h') ?? 960);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(largeur, hauteur);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.28;
document.getElementById('scene').appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(46, largeur / hauteur, 0.1, 120);
const sousTitre = document.getElementById('sous-titre');
const choixEl = document.getElementById('choix');
sousTitre.style.fontSize = `${Math.round(hauteur * 0.033)}px`;

let storyboard = null;
let plansCharges = new Map(); // id plan -> { scene, cameras, animer }

function chargerPlan(plan) {
  if (!plansCharges.has(plan.id)) {
    const fabrique = SCENES[plan.scene];
    if (!fabrique) throw new Error(`Scène inconnue : ${plan.scene}`);
    plansCharges.set(plan.id, fabrique(plan.options ?? {}));
  }
  return plansCharges.get(plan.id);
}

function echapper(s) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function afficherSousTitre(st) {
  if (!st?.texte) { sousTitre.innerHTML = ''; return; }
  let html = echapper(st.texte);
  if (st.mot_cle) {
    const cle = echapper(st.mot_cle);
    html = html.replace(cle, `<span class="mot-cle">${cle}</span>`);
  }
  sousTitre.innerHTML = html;
}

function afficherChoix(choix, progression) {
  const echelle = hauteur / 960;
  choixEl.style.display = 'flex';
  choixEl.style.opacity = String(Math.min(1, progression * 3));
  choixEl.innerHTML = `
    <div class="question" style="font-size:${Math.round(40 * echelle)}px">${echapper(choix.question ?? 'Ou menm, kisa w t ap fè ?')}</div>
    <div class="option" style="font-size:${Math.round(31 * echelle)}px"><b>1</b> — ${echapper(choix.option_1)}</div>
    <div class="option" style="font-size:${Math.round(31 * echelle)}px"><b>2</b> — ${echapper(choix.option_2)}</div>
    <div class="appel" style="font-size:${Math.round(30 * echelle)}px">Ekri 1 oswa 2 nan kòmantè 👇</div>`;
}

window.__chargerStoryboard = (sb) => {
  storyboard = sb;
  plansCharges = new Map();
  for (const plan of sb.plans) chargerPlan(plan); // précharge : erreurs tôt
  return { plans: sb.plans.length, scenes: Object.keys(SCENES) };
};

window.__dureeTotale = () => {
  const finPlans = Math.max(...storyboard.plans.map((p) => p.fin));
  return finPlans + (storyboard.choix_final?.duree ?? 0);
};

window.__rendreFrame = (t) => {
  const finPlans = Math.max(...storyboard.plans.map((p) => p.fin));
  if (storyboard.choix_final && t >= finPlans) {
    // Carte finale par-dessus le dernier plan, figé
    const dernier = storyboard.plans[storyboard.plans.length - 1];
    rendrePlan(dernier, dernier.fin - dernier.debut);
    afficherSousTitre(null);
    afficherChoix(storyboard.choix_final, (t - finPlans) / (storyboard.choix_final.duree || 1));
    return;
  }
  choixEl.style.display = 'none';
  const plan = storyboard.plans.find((p) => t >= p.debut && t < p.fin)
    ?? storyboard.plans[storyboard.plans.length - 1];
  rendrePlan(plan, t - plan.debut);
  afficherSousTitre(plan.sous_titre);
};

function rendrePlan(plan, tLocal) {
  const charge = chargerPlan(plan);
  const duree = plan.fin - plan.debut;
  const progression = duree > 0 ? Math.min(1, tLocal / duree) : 0;
  const preset = charge.cameras[plan.camera?.type ?? 'moyen'] ?? charge.cameras.moyen;
  const pos = plan.camera?.position ?? preset.position;
  const regarde = plan.camera?.regarde ?? preset.regarde;
  const derive = plan.camera?.derive ?? [0, 0, -0.55]; // travelling lent par défaut
  camera.position.set(
    pos[0] + derive[0] * progression,
    pos[1] + derive[1] * progression,
    pos[2] + derive[2] * progression,
  );
  camera.lookAt(regarde[0], regarde[1], regarde[2]);
  // Lumière d'appoint douce côté caméra : les visages restent lisibles la nuit
  if (!charge.scene.userData.appoint) {
    const appoint = new THREE.PointLight(0xbfd2ee, 14, 16, 1.7);
    charge.scene.add(appoint);
    charge.scene.userData.appoint = appoint;
  }
  charge.scene.userData.appoint.position.copy(camera.position).y += 1.2;
  charge.animer(tLocal, progression);
  renderer.render(charge.scene, camera);
}

window.__pret = true;
