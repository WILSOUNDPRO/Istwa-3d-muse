// Scènes templates paramétriques, 100 % originales, pensées pour un rendu
// logiciel sans GPU : peu de polygones, une ombre, pas de bloom/AO.
import * as THREE from 'three';
import { creerPersonnage, creerSilhouette, animerPersonnage } from './personnages.js';

const mat = (couleur, opts = {}) =>
  new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.92, metalness: 0, ...opts });

// PRNG déterministe (même image à chaque rendu)
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function cielNuit(scene, { brouillard = 0x0a1220, densite = 0.028 } = {}) {
  scene.background = new THREE.Color(0x070d18);
  scene.fog = new THREE.FogExp2(brouillard, densite);
  const lune = new THREE.Mesh(new THREE.SphereGeometry(1.05, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0xe8eef7, fog: false }));
  lune.position.set(-11, 11.5, -30);
  scene.add(lune);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.55, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0x9db8dd, transparent: true, opacity: 0.16, fog: false }));
  halo.position.copy(lune.position);
  scene.add(halo);
  const rand = rng(1234);
  const positions = [];
  for (let i = 0; i < 420; i++) positions.push((rand() - 0.5) * 90, 6 + rand() * 26, -18 - rand() * 30);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xcfe0f5, size: 0.09, fog: false })));
  const ambiante = new THREE.HemisphereLight(0x46689c, 0x141a20, 1.35);
  scene.add(ambiante);
  const clair = new THREE.DirectionalLight(0xa9c4e8, 2.1);
  clair.position.set(-8, 12, 4);
  clair.castShadow = true;
  clair.shadow.mapSize.set(1024, 1024);
  clair.shadow.camera.left = -12; clair.shadow.camera.right = 12;
  clair.shadow.camera.top = 12; clair.shadow.camera.bottom = -12;
  scene.add(clair);
}

function maison(x, z, { mur = 0x6b5a49, toit = 0x3d2f33, fenetreAllumee = true, rotationY = 0 } = {}) {
  const g = new THREE.Group();
  const corps = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.5, 3), mat(mur));
  corps.position.y = 1.25;
  corps.castShadow = corps.receiveShadow = true;
  g.add(corps);
  const toitMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 2.65, 1.5, 4, 1), mat(toit));
  toitMesh.rotation.y = Math.PI / 4;
  toitMesh.scale.set(1.18, 1, 1.05);
  toitMesh.position.y = 3.25;
  toitMesh.castShadow = true;
  g.add(toitMesh);
  const porte = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.5, 0.08), mat(0x2c2119));
  porte.position.set(-0.7, 0.75, 1.53);
  g.add(porte);
  const fenetre = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85),
    fenetreAllumee
      ? new THREE.MeshBasicMaterial({ color: 0xffc36b })
      : mat(0x10151f));
  fenetre.position.set(0.75, 1.55, 1.52);
  g.add(fenetre);
  const cadre = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.06), mat(0x2c2119));
  cadre.position.set(0.75, 1.55, 1.55);
  g.add(cadre);
  const cadreV = cadre.clone();
  cadreV.rotation.z = Math.PI / 2;
  g.add(cadreV);
  g.position.set(x, 0, z);
  g.rotation.y = rotationY;
  return g;
}

function palmier(x, z, echelle = 1, inclinaison = 0.12) {
  const g = new THREE.Group();
  let px = 0, py = 0;
  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.13 - i * 0.012, 0.15 - i * 0.012, 1.05, 8), mat(0x4a3a2c));
    seg.position.set(px, py + 0.5, 0);
    seg.rotation.z = inclinaison;
    seg.castShadow = true;
    g.add(seg);
    px += Math.sin(inclinaison) * 1.0;
    py += Math.cos(inclinaison) * 1.0;
  }
  for (let i = 0; i < 7; i++) {
    const feuille = new THREE.Mesh(new THREE.ConeGeometry(0.16, 2.3, 5), mat(0x1d3a2a));
    const a = (i / 7) * Math.PI * 2;
    feuille.position.set(px + Math.cos(a) * 0.85, py + 0.55, Math.sin(a) * 0.85);
    feuille.rotation.set(Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15);
    g.add(feuille);
  }
  g.position.set(x, 0, z);
  g.scale.setScalar(echelle);
  return g;
}

function lampadaire(x, z) {
  const g = new THREE.Group();
  const poteau = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.4, 8), mat(0x1a1e26));
  poteau.position.y = 1.7;
  g.add(poteau);
  const ampoule = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffd9a0 }));
  ampoule.position.y = 3.45;
  g.add(ampoule);
  const lumiere = new THREE.PointLight(0xffb45e, 26, 13, 1.9);
  lumiere.position.y = 3.45;
  g.add(lumiere);
  g.position.set(x, 0, z);
  g.userData = { lumiere, ampoule };
  return g;
}

const scintille = (t, graine = 0) =>
  0.82 + 0.18 * Math.sin(t * 23 + graine) * Math.sin(t * 7.3 + graine * 2);

/* ---------------- Scène 1 : rue de village la nuit ---------------- */
function sceneLari(options = {}) {
  const scene = new THREE.Scene();
  cielNuit(scene);
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(70, 60), mat(0x1c2733));
  sol.rotation.x = -Math.PI / 2;
  sol.receiveShadow = true;
  scene.add(sol);
  const chemin = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 46), mat(0x3a3428));
  chemin.rotation.x = -Math.PI / 2;
  chemin.position.y = 0.01;
  chemin.receiveShadow = true;
  scene.add(chemin);
  scene.add(maison(-4.6, -4, { mur: 0x71604e }));
  scene.add(maison(4.8, -7.5, { mur: 0x5d6a72, fenetreAllumee: false }));
  scene.add(maison(-5.2, -12, { mur: 0x66584a, fenetreAllumee: false }));
  scene.add(maison(5.4, -16, { mur: 0x77624c }));
  scene.add(maison(-6, -21, { mur: 0x59636e, fenetreAllumee: false }));
  scene.add(palmier(3.4, -3, 1.05));
  scene.add(palmier(-3.8, -9.5, 0.9, -0.1));
  scene.add(palmier(4.4, -14, 1.15));
  const lamp = lampadaire(-2.1, -2.5);
  scene.add(lamp);
  const hero = creerPersonnage(options.personnage ?? {});
  hero.position.set(0.35, 0, 0.7);
  hero.rotation.y = 0.25;
  scene.add(hero);
  let silhouette = null;
  if (options.silhouette) {
    silhouette = creerSilhouette();
    silhouette.position.set(-0.5, 0, -11);
    scene.add(silhouette);
  }
  return {
    scene,
    cameras: {
      large: { position: [0, 2.6, 8.5], regarde: [0, 1.6, -4] },
      moyen: { position: [2.7, 2.25, 6.6], regarde: [-0.1, 1.55, -2.5] },
      'gros-plan': { position: [1.25, 1.95, 3.1], regarde: [0.35, 1.8, 0.7] },
    },
    animer(t) {
      animerPersonnage(hero, t, { inquiet: true });
      if (silhouette) {
        animerPersonnage(silhouette, t * 0.6);
        silhouette.position.z = -11 + Math.min(2.6, t * 0.55); // elle approche
      }
      lamp.userData.lumiere.intensity = 26 * scintille(t, 3);
    },
  };
}

/* ---------------- Scène 2 : la porte, 3 h du matin ---------------- */
function scenePot(options = {}) {
  const scene = new THREE.Scene();
  cielNuit(scene, { densite: 0.012 });
  const mur = new THREE.Mesh(new THREE.BoxGeometry(9, 6.5, 0.4), mat(0x5e5044));
  mur.position.set(0, 3.25, -1.6);
  mur.receiveShadow = true;
  scene.add(mur);
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(24, 18), mat(0x232b33));
  sol.rotation.x = -Math.PI / 2;
  sol.position.z = 3;
  sol.receiveShadow = true;
  scene.add(sol);
  // Porte en planches
  const porte = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const planche = new THREE.Mesh(new THREE.BoxGeometry(0.52, 3.3, 0.12), mat(i % 2 ? 0x4c3826 : 0x553f2b));
    planche.position.set(-0.8 + i * 0.53, 1.65, 0);
    planche.castShadow = true;
    porte.add(planche);
  }
  for (const y of [0.7, 2.6]) {
    const traverse = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.26, 0.06), mat(0x38291b));
    traverse.position.set(0, y, 0.09);
    porte.add(traverse);
  }
  // Cadenas
  const cadenas = [];
  for (const [x, y] of [[0.72, 1.75], [0.72, 1.25], [-0.72, 1.5]]) {
    const corps = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.12), mat(0x8a8f96, { metalness: 0.65, roughness: 0.4 }));
    corps.position.set(x, y, 0.16);
    const anse = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 8, 18, Math.PI), mat(0xa9adb4, { metalness: 0.7, roughness: 0.35 }));
    anse.position.set(x, y + 0.15, 0.16);
    porte.add(corps, anse);
    cadenas.push(corps, anse);
  }
  // Lumière sous la porte
  const fente = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 0.09),
    new THREE.MeshBasicMaterial({ color: 0xffc36b }));
  fente.position.set(0, 0.045, 0.08);
  porte.add(fente);
  const lueur = new THREE.PointLight(0xffa64d, 7, 5.5, 1.8);
  lueur.position.set(0, 0.35, 0.7);
  porte.add(lueur);
  porte.position.set(-0.4, 0, -1.32);
  scene.add(porte);
  // Horloge murale : 3 h
  const horloge = new THREE.Group();
  const cadran = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.09, 32), mat(0xd8d2c4));
  cadran.rotation.x = Math.PI / 2;
  horloge.add(cadran);
  const aiguilleH = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.03), mat(0x14161c));
  aiguilleH.position.set(0.15, 0, 0.07);
  aiguilleH.rotation.z = -Math.PI / 2; // 3 h
  const aiguilleM = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.46, 0.03), mat(0x14161c));
  aiguilleM.position.set(0, 0.2, 0.07);
  horloge.add(aiguilleH, aiguilleM);
  horloge.position.set(2.3, 3.6, -1.32);
  scene.add(horloge);
  const hero = creerPersonnage(options.personnage ?? {});
  hero.position.set(1.25, 0, 0.9);
  hero.rotation.y = -0.55;
  scene.add(hero);
  return {
    scene,
    cameras: {
      large: { position: [0.4, 2.4, 7.6], regarde: [0, 1.8, -1.4] },
      moyen: { position: [3.1, 2.2, 5.8], regarde: [0.1, 1.9, -1.2] },
      'gros-plan': { position: [0.9, 1.8, 2.6], regarde: [-0.4, 1.55, -1.3] },
    },
    animer(t) {
      animerPersonnage(hero, t, { inquiet: true });
      const s = scintille(t, 7);
      lueur.intensity = 7 * s;
      fente.material.color.setHSL(0.09, 0.95, 0.45 + 0.2 * s);
      cadenas.forEach((c, i) => { c.rotation.z = Math.sin(t * 9 + i * 2.1) * 0.05; });
    },
  };
}

/* ---------------- Scène 3 : intérieur sombre, lampe à pétrole ---------------- */
function sceneEnterye(options = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070c);
  scene.fog = new THREE.FogExp2(0x05070c, 0.02);
  scene.add(new THREE.HemisphereLight(0x3a5178, 0x14100c, 0.95));
  const murFond = new THREE.Mesh(new THREE.BoxGeometry(11, 6.5, 0.35), mat(0x4e4238));
  murFond.position.set(0, 3.25, -3.1);
  murFond.receiveShadow = true;
  scene.add(murFond);
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(16, 14), mat(0x3a2f24));
  sol.rotation.x = -Math.PI / 2;
  sol.position.z = 1.5;
  sol.receiveShadow = true;
  scene.add(sol);
  // Fenêtre + clair de lune
  const fenetre = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.0), new THREE.MeshBasicMaterial({ color: 0x2c4470, transparent: true, opacity: 0.62 }));
  fenetre.position.set(-2.05, 3.1, -2.9);
  scene.add(fenetre);
  const luneF = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), new THREE.MeshBasicMaterial({ color: 0xe8eef7 }));
  luneF.position.set(-2.3, 3.65, -2.88);
  scene.add(luneF);
  for (const [w, h, x, y] of [[1.62, 0.1, -2.05, 4.12], [1.62, 0.1, -2.05, 2.08], [0.1, 2.1, -2.83, 3.1], [0.1, 2.1, -1.27, 3.1], [0.07, 2.0, -2.05, 3.1]]) {
    const barre = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), mat(0x2a2019));
    barre.position.set(x, y, -2.86);
    scene.add(barre);
  }
  let silhouette = null;
  if (options.silhouette) {
    silhouette = creerSilhouette({ echelle: 0.92 });
    silhouette.position.set(-1.32, 0.5, -2.55); // devant la fenêtre, dans la pièce
    scene.add(silhouette);
  }
  // Table + lampe à pétrole + radio
  const table = new THREE.Group();
  const plateau = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.12, 1.25), mat(0x5a4630));
  plateau.position.y = 1.02;
  plateau.castShadow = plateau.receiveShadow = true;
  table.add(plateau);
  for (const [x, z] of [[-1.1, -0.5], [1.1, -0.5], [-1.1, 0.5], [1.1, 0.5]]) {
    const pied = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.0, 0.11), mat(0x46351f));
    pied.position.set(x, 0.5, z);
    table.add(pied);
  }
  const lampe = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.27, 0.3, 18), mat(0x7a5b33, { metalness: 0.5, roughness: 0.45 }));
  base.position.y = 0.15;
  const verre = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 14),
    new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.75 }));
  verre.scale.y = 1.45;
  verre.position.y = 0.55;
  const flamme = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10),
    new THREE.MeshBasicMaterial({ color: 0xfff1c4 }));
  flamme.scale.y = 1.9;
  flamme.position.y = 0.52;
  const lumiereLampe = new THREE.PointLight(0xffb45e, 30, 12, 1.85);
  lumiereLampe.position.y = 0.65;
  lumiereLampe.castShadow = true;
  lumiereLampe.shadow.mapSize.set(1024, 1024);
  lampe.add(base, verre, flamme, lumiereLampe);
  lampe.position.set(0.55, 1.08, 0);
  table.add(lampe);
  const radio = new THREE.Group();
  const boitier = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.5, 0.34), mat(0x22262e));
  const cadranR = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.16), new THREE.MeshBasicMaterial({ color: 0xd8b36a }));
  cadranR.position.set(0, 0.1, 0.18);
  const antenne = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.1, 6), mat(0x9aa0a8, { metalness: 0.7 }));
  antenne.position.set(0.42, 0.7, 0);
  antenne.rotation.z = -0.5;
  radio.add(boitier, cadranR, antenne);
  radio.position.set(-0.75, 1.34, 0);
  radio.rotation.y = 0.3;
  table.add(radio);
  table.position.set(0.8, 0, -0.7);
  scene.add(table);
  const hero = creerPersonnage(options.personnage ?? {});
  hero.position.set(-1.15, 0, 0.55);
  hero.rotation.y = 0.7;
  scene.add(hero);
  return {
    scene,
    cameras: {
      large: { position: [0.2, 2.5, 7.4], regarde: [0, 1.7, -1] },
      moyen: { position: [0.35, 2.35, 7.7], regarde: [-0.15, 1.75, -1] },
      'gros-plan': { position: [1.7, 1.9, 2.3], regarde: [0.7, 1.55, -0.6] },
    },
    animer(t) {
      animerPersonnage(hero, t, { inquiet: true });
      const s = scintille(t, 1);
      lumiereLampe.intensity = 30 * s;
      flamme.scale.set(1, 1.9 * (0.9 + 0.18 * s), 1);
      flamme.position.x = Math.sin(t * 13) * 0.012;
      if (silhouette) animerPersonnage(silhouette, t * 0.5);
    },
  };
}

/* ---------------- Scène 4 : cimetière la nuit ---------------- */
function sceneSimitye(options = {}) {
  const scene = new THREE.Scene();
  cielNuit(scene, { densite: 0.03 });
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(60, 50), mat(0x22332a));
  sol.rotation.x = -Math.PI / 2;
  sol.receiveShadow = true;
  scene.add(sol);
  const rand = rng(77);
  for (let i = 0; i < 14; i++) {
    const x = (rand() - 0.5) * 17;
    const z = -3 - rand() * 15;
    if (Math.abs(x) < 1.6) continue;
    const tombe = new THREE.Group();
    const dalle = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 2.1), mat(0x8d9299));
    dalle.position.y = 0.14;
    dalle.castShadow = dalle.receiveShadow = true;
    const pierre = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.05, 0.16), mat(0x9aa0a6));
    pierre.position.set(0, 0.75, -0.92);
    pierre.castShadow = true;
    const sommet = new THREE.Mesh(new THREE.CylinderGeometry(0.425, 0.425, 0.16, 20, 1, false, 0, Math.PI), mat(0x9aa0a6));
    sommet.rotation.set(0, 0, Math.PI / 2);
    sommet.rotation.y = Math.PI / 2;
    sommet.position.set(0, 1.28, -0.92);
    tombe.add(dalle, pierre, sommet);
    tombe.position.set(x, 0, z);
    tombe.rotation.y = (rand() - 0.5) * 0.35;
    scene.add(tombe);
  }
  // Arbre mort
  const arbre = new THREE.Group();
  const tronc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 3.6, 9), mat(0x241c16));
  tronc.position.y = 1.8;
  tronc.castShadow = true;
  arbre.add(tronc);
  for (let i = 0; i < 6; i++) {
    const branche = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.09, 1.9, 7), mat(0x241c16));
    const a = (i / 6) * Math.PI * 2;
    branche.position.set(Math.cos(a) * 0.7, 3.6 + (i % 3) * 0.35, Math.sin(a) * 0.7);
    branche.rotation.set(Math.sin(a) * 0.95, 0, -Math.cos(a) * 0.95);
    arbre.add(branche);
  }
  arbre.position.set(-4.2, 0, -7);
  scene.add(arbre);
  const hero = creerPersonnage(options.personnage ?? {});
  hero.position.set(0.7, 0, 1.4);
  hero.rotation.y = 0.2;
  scene.add(hero);
  let silhouette = null;
  if (options.silhouette !== false) {
    silhouette = creerSilhouette();
    silhouette.position.set(-1.1, 0, -8.5);
    scene.add(silhouette);
  }
  return {
    scene,
    cameras: {
      large: { position: [0, 2.7, 8.6], regarde: [0, 1.6, -5] },
      moyen: { position: [2.4, 2.1, 5.0], regarde: [-0.2, 1.6, -3] },
      'gros-plan': { position: [1.3, 1.95, 3.4], regarde: [0.7, 1.8, 1.4] },
    },
    animer(t) {
      animerPersonnage(hero, t, { inquiet: true });
      if (silhouette) {
        animerPersonnage(silhouette, t * 0.55);
        silhouette.userData.tete.rotation.z = 0.22 + Math.sin(t * 0.8) * 0.06;
      }
    },
  };
}

/* ---------------- Scène 5 : galerie des personnages (validation ✋) ---------------- */
function sceneGalerie(options = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0807);
  scene.fog = new THREE.FogExp2(0x0a0807, 0.035);
  const sol = new THREE.Mesh(new THREE.CircleGeometry(9, 48), mat(0x2a211b, { roughness: 1 }));
  sol.rotation.x = -Math.PI / 2;
  sol.receiveShadow = true;
  scene.add(sol);
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(22, 9), mat(0x3b2f26, { roughness: 1 }));
  mur.position.set(0, 4.5, -3.2);
  mur.receiveShadow = true;
  scene.add(mur);
  scene.add(new THREE.HemisphereLight(0x5a6a8a, 0x1a120d, 0.9));
  const cle = new THREE.SpotLight(0xffc98a, 90, 22, 0.75, 0.6, 1.4);
  cle.position.set(-3.5, 5.5, 5.5);
  cle.target.position.set(0, 1.5, 0);
  cle.castShadow = true;
  cle.shadow.mapSize.set(1024, 1024);
  scene.add(cle, cle.target);
  const contre = new THREE.DirectionalLight(0x7f9fd6, 1.6);
  contre.position.set(4, 4, -6);
  scene.add(contre);

  const jodelin = creerPersonnage({ type: 'jeune', graine: 1, peau: 0x7b4d33, chemise: 0xc9923a, pantalon: 0x34435f, ...(options.jodelin ?? {}) });
  jodelin.position.set(-1.3, 0, 0.2); jodelin.rotation.y = 0.35;
  const grann = creerPersonnage({ type: 'grann', graine: 2, peau: 0x6a4028, chemise: 0x516b5a, pantalon: 0x4a3b52, foulard: 0xa83c4d, chale: 0x8a6a3a, ...(options.grann ?? {}) });
  grann.position.set(0, 0, 0); grann.rotation.y = 0;
  const sone = creerSilhouette({ echelle: 0.98 });
  sone.position.set(1.45, 0, -0.6); sone.rotation.y = -0.4;
  scene.add(jodelin, grann, sone);
  return {
    scene,
    cameras: {
      large: { position: [0, 2.0, 9.6], regarde: [0.1, 1.35, 0] },
      moyen: { position: [-0.3, 1.9, 6.4], regarde: [0.0, 1.4, 0] },
      'gros-plan': { position: [-0.9, 2.1, 3.3], regarde: [-1.5, 2.0, 0.2] },
    },
    animer(t) {
      animerPersonnage(jodelin, t, { parle: !options.emotion && t % 6 > 3, emotion: options.emotion ?? null, marche: options.marche ?? 0 });
      animerPersonnage(grann, t, { emotion: options.emotion_grann ?? null });
      animerPersonnage(sone, t * 0.6);
      sone.userData.tete.rotation.z = 0.2 + Math.sin(t * 0.8) * 0.05;
    },
  };
}

export const SCENES = {
  'galri-personaj': sceneGalerie,
  'lari-lannwit': sceneLari,
  'pot-3h': scenePot,
  'enterye-lanp': sceneEnterye,
  'simitye': sceneSimitye,
};
