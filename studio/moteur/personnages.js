// Personnages 3D lisses stylisés, 100 % originaux, modélisés par code.
// Aucun asset externe, aucun personnage d'un autre créateur ou d'un jeu vidéo.
import * as THREE from 'three';

const mat = (couleur, opts = {}) =>
  new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.85, metalness: 0.0, ...opts });

function capsule(r, len, couleur) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), mat(couleur));
  m.castShadow = true;
  return m;
}
function sphere(r, couleur, opts) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 22), mat(couleur, opts));
  m.castShadow = true;
  return m;
}

/**
 * Personnage héros original : proportions douces, grosse tête, grands yeux.
 * opts: { peau, chemise, pantalon, cheveux, yeuxLumineux, echelle, foulard }
 */
export function creerPersonnage(opts = {}) {
  const {
    peau = 0x8a5a3b, chemise = 0x2e6f6a, pantalon = 0x33415c,
    cheveux = 0x14100d, yeuxLumineux = false, echelle = 1, foulard = null,
  } = opts;
  const g = new THREE.Group();

  // Jambes + chaussures
  for (const s of [-1, 1]) {
    const jambe = capsule(0.11, 0.42, pantalon);
    jambe.position.set(0.14 * s, 0.42, 0);
    g.add(jambe);
    const chaussure = sphere(0.13, 0x1c1c22);
    chaussure.scale.set(1, 0.55, 1.5);
    chaussure.position.set(0.14 * s, 0.07, 0.06);
    g.add(chaussure);
  }
  // Torse arrondi
  const torse = capsule(0.30, 0.42, chemise);
  torse.position.y = 1.12;
  torse.scale.set(1.12, 1, 0.82);
  g.add(torse);
  // Bras
  const bras = {};
  for (const [nom, s] of [['gauche', -1], ['droit', 1]]) {
    const pivot = new THREE.Group();
    pivot.position.set(0.36 * s, 1.38, 0);
    const brasMesh = capsule(0.09, 0.40, chemise);
    brasMesh.position.y = -0.28;
    const main = sphere(0.09, peau);
    main.position.y = -0.58;
    pivot.add(brasMesh, main);
    pivot.rotation.z = 0.18 * s;
    g.add(pivot);
    bras[nom] = pivot;
  }
  // Tête
  const tete = new THREE.Group();
  tete.position.y = 1.86;
  const crane = sphere(0.34, peau);
  crane.scale.set(0.95, 1.08, 0.98);
  tete.add(crane);
  // Cheveux ou foulard : calotte sphérique décalée
  const calotte = sphere(0.355, foulard ?? cheveux);
  calotte.scale.set(0.98, 1.02, 1.0);
  calotte.position.set(0, 0.07, -0.05);
  tete.add(calotte);
  const visage = sphere(0.325, peau); // rouvre le visage devant la calotte
  visage.scale.set(0.92, 1.02, 0.95);
  visage.position.set(0, -0.03, 0.045);
  tete.add(visage);
  if (foulard) {
    const noeud = sphere(0.11, foulard);
    noeud.position.set(0.22, 0.34, 0.05);
    tete.add(noeud);
  }
  // Yeux
  const yeux = [];
  for (const s of [-1, 1]) {
    const oeil = sphere(0.062, yeuxLumineux ? 0xfff6c9 : 0xf5f2ea,
      yeuxLumineux ? { emissive: 0xffdf7e, emissiveIntensity: 2.4 } : {});
    oeil.position.set(0.125 * s, 0.03, 0.30);
    oeil.castShadow = false;
    tete.add(oeil);
    yeux.push(oeil);
    if (!yeuxLumineux) {
      const pupille = sphere(0.030, 0x120d0a);
      pupille.position.set(0.125 * s, 0.03, 0.355);
      pupille.castShadow = false;
      tete.add(pupille);
    }
    const sourcil = capsule(0.018, 0.07, cheveux);
    sourcil.rotation.z = Math.PI / 2 + 0.25 * s;
    sourcil.position.set(0.125 * s, 0.16, 0.315);
    tete.add(sourcil);
  }
  const nez = sphere(0.045, peau);
  nez.position.set(0, -0.05, 0.33);
  tete.add(nez);
  const bouche = capsule(0.016, 0.06, 0x4a2c20);
  bouche.rotation.z = Math.PI / 2;
  bouche.position.set(0, -0.17, 0.305);
  tete.add(bouche);
  g.add(tete);

  g.scale.setScalar(echelle);
  g.userData = { tete, bras, yeux };
  return g;
}

/** Silhouette inquiétante originale : grande, sombre, bras longs, yeux lumineux. */
export function creerSilhouette(opts = {}) {
  const { echelle = 1, couleurYeux = 0xffe9a3 } = opts;
  const g = new THREE.Group();
  const noir = 0x0b0e14;
  const corps = capsule(0.34, 1.05, noir);
  corps.position.y = 1.25;
  corps.scale.set(1.05, 1, 0.8);
  g.add(corps);
  const bras = {};
  for (const [nom, s] of [['gauche', -1], ['droit', 1]]) {
    const pivot = new THREE.Group();
    pivot.position.set(0.38 * s, 1.72, 0);
    const brasMesh = capsule(0.075, 0.85, noir);
    brasMesh.position.y = -0.55;
    pivot.add(brasMesh);
    for (let i = -1; i <= 1; i++) { // doigts longs
      const doigt = capsule(0.018, 0.16, noir);
      doigt.position.set(0.05 * i, -1.12, 0.02);
      doigt.rotation.z = 0.18 * i;
      pivot.add(doigt);
    }
    pivot.rotation.z = 0.10 * s;
    g.add(pivot);
    bras[nom] = pivot;
  }
  const tete = new THREE.Group();
  tete.position.y = 2.28;
  const crane = sphere(0.30, 0x11151d);
  crane.scale.set(0.88, 1.18, 0.92);
  tete.add(crane);
  const yeux = [];
  for (const s of [-1, 1]) {
    const oeil = sphere(0.045, couleurYeux, { emissive: couleurYeux, emissiveIntensity: 3.2 });
    oeil.position.set(0.11 * s, 0.05, 0.26);
    oeil.castShadow = false;
    tete.add(oeil);
    yeux.push(oeil);
  }
  g.add(tete);
  g.scale.setScalar(echelle);
  g.userData = { tete, bras, yeux };
  return g;
}

/** Animation douce déterministe (fonction du temps, aucune horloge). */
export function animerPersonnage(personnage, t, { inquiet = false } = {}) {
  const { tete, bras } = personnage.userData;
  const respiration = Math.sin(t * 1.7) * 0.012;
  personnage.position.y = (personnage.userData.solY ?? 0) + respiration;
  tete.rotation.y = Math.sin(t * (inquiet ? 0.9 : 0.45)) * (inquiet ? 0.38 : 0.16);
  tete.rotation.z = Math.sin(t * 0.6) * 0.04;
  bras.gauche.rotation.x = Math.sin(t * 1.7) * 0.06;
  bras.droit.rotation.x = Math.sin(t * 1.7 + Math.PI) * 0.06;
}
