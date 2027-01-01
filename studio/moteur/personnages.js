// Personnages 3D semi-réalistes, 100 % originaux, modélisés par code.
// Aucun asset externe, aucun personnage d'un autre créateur ou d'un jeu vidéo.
//
// Trois archétypes originaux :
//   - Jodelin        : adolescent (type 'jeune')         → creerPersonnage()
//   - Tant Fèlisyen  : grand-mère (type 'grann')         → creerPersonnage({ type: 'grann' })
//   - Sonè           : le Sonneur, antagoniste à cagoule → creerSilhouette()
// Tout est déterministe : aucune horloge, aucun hasard non seedé.
import * as THREE from 'three';

const ECH = 1.2; // échelle globale (les scènes sont cadrées pour cette taille)

/* ---------------------------------------------------------------- outils */

const mat = (couleur, opts = {}) =>
  new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.86, metalness: 0, ...opts });

// Peau : légère émission chaude (faux « subsurface ») pour que les visages
// restent vivants dans la nuit sans lumière supplémentaire.
const matPeau = (couleur) => {
  const c = new THREE.Color(couleur);
  return mat(couleur, { roughness: 0.56, emissive: c.clone().multiplyScalar(0.11) });
};

const assombrir = (couleur, f) => new THREE.Color(couleur).multiplyScalar(f);
const melanger = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);

function ell(rx, ry, rz, materiau, pos = [0, 0, 0], { ombre = false, seg = [24, 16] } = {}) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, seg[0], seg[1]), materiau);
  m.scale.set(rx, ry, rz);
  m.position.set(pos[0], pos[1], pos[2]);
  m.castShadow = ombre;
  return m;
}

function capsule(r, longueur, materiau, { ombre = true } = {}) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, longueur, 6, 14), materiau);
  m.castShadow = ombre;
  return m;
}

// Textures canvas (déterministes), mises en cache.
const caches = new Map();
function texture(cle, fabrique) {
  if (!caches.has(cle)) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    fabrique(cv.getContext('2d'));
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    caches.set(cle, t);
  }
  return caches.get(cle);
}

/** Tissu à carreaux (mouchwa tèt, châle). */
function tissuCarreaux(c1, c2) {
  return texture(`carreaux|${c1}|${c2}`, (g) => {
    g.fillStyle = new THREE.Color(c1).getStyle(); g.fillRect(0, 0, 128, 128);
    g.globalAlpha = 0.55; g.fillStyle = assombrir(c1, 0.5).getStyle();
    for (let i = 0; i < 128; i += 32) { g.fillRect(i + 4, 0, 14, 128); g.fillRect(0, i + 4, 128, 14); }
    g.globalAlpha = 0.95; g.fillStyle = new THREE.Color(c2).getStyle();
    for (let i = 0; i < 128; i += 32) { g.fillRect(i + 24, 0, 3, 128); g.fillRect(0, i + 24, 128, 3); }
  });
}

/** Toile de jute. */
function tissuJute(base) {
  return texture(`jute|${base}`, (g) => {
    g.fillStyle = new THREE.Color(base).getStyle(); g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 4) {
      for (let x = 0; x < 128; x += 4) {
        const v = ((x * 7 + y * 13) % 5) / 5; // motif fixe, aucun hasard
        g.fillStyle = `rgba(${v > 0.5 ? '255,240,200' : '30,20,10'},${0.10 + v * 0.14})`;
        g.fillRect(x, y, ((x / 4 + y / 4) % 2) ? 4 : 2, ((x / 4 + y / 4) % 2) ? 2 : 4);
      }
    }
  });
}

/** Crâne : ellipsoïde modelé (mâchoire, menton, arcades). Origine = centre de la tête. */
function geoCrane() {
  const g = new THREE.SphereGeometry(1, 56, 40);
  g.rotateY(-Math.PI / 2); // la couture de la sphère passe derrière la tête
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i); const y = p.getY(i); const z = p.getZ(i);
    let X = x * 0.098; let Y = y * 0.122; let Z = z * 0.108;
    if (y < 0) {
      const t = -y;
      X *= 1 - 0.32 * Math.pow(t, 1.5);        // mâchoire qui s'affine
      if (z > 0) Z *= 1 - 0.06 * t;
      if (t > 0.6 && z > 0.15) Z += 0.010 * Math.min(1, (t - 0.6) / 0.25) * z; // menton
      Y *= 1 + 0.05 * t;
    } else if (z < 0) {
      Z *= 1.05; // arrière du crâne
    }
    if (y > 0.2 && y < 0.42 && z > 0.35) { // arcades sourcilières
      Z += 0.0065 * Math.sin(((y - 0.2) / 0.22) * Math.PI) * z;
    }
    if (y > -0.35 && y < 0.05 && Math.abs(x) > 0.45 && Math.abs(x) < 0.85 && z > 0.2) {
      Z += 0.004 * z; // pommettes
    }
    p.setXYZ(i, X, Y, Z);
  }
  g.computeVertexNormals();
  return g;
}

function capHair(couleur, { theta = 1.5, basculer = -0.55, echelle = 1.06, materiau = null } = {}) {
  const geo = new THREE.SphereGeometry(1, 40, 22, 0, Math.PI * 2, 0, theta);
  const m = new THREE.Mesh(geo, materiau ?? mat(couleur, { roughness: 0.95 }));
  m.scale.set(0.098 * echelle, 0.122 * echelle, 0.108 * echelle);
  const groupe = new THREE.Group();
  groupe.add(m);
  groupe.rotation.x = basculer; // ligne d'implantation relevée devant, basse à la nuque
  groupe.position.set(0, 0.006, -0.004);
  return groupe;
}

// Points répartis sur une demi-sphère (déterministe) pour tresses / boucles.
function pointsFibonacci(n) {
  const pts = [];
  const or = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 1.0; // 1 → 0 : moitié haute
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const a = or * i;
    pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  return pts;
}

/* ------------------------------------------------------------------ tête */

function creerTete({ peau, cheveux, coiffure, foulard, vieux, yeuxLumineux, graine }) {
  const tete = new THREE.Group();
  const peauM = matPeau(peau);
  const peauFonce = matPeau(assombrir(peau, 0.82));
  const crane = new THREE.Mesh(geoCrane(), peauM);
  crane.castShadow = true;
  tete.add(crane);

  // Oreilles
  for (const s of [-1, 1]) {
    const oreille = ell(0.0075, 0.024, 0.017, peauFonce, [0.0975 * s, -0.008, -0.004]);
    oreille.rotation.z = -0.12 * s;
    tete.add(oreille);
  }
  // Nez : arête, pointe, ailes
  const arete = capsule(0.0085, 0.028, peauM, { ombre: false });
  arete.position.set(0, -0.004, 0.101);
  arete.rotation.x = -0.42;
  tete.add(arete);
  tete.add(ell(0.0135, 0.0115, 0.0135, peauM, [0, -0.030, 0.1105]));
  for (const s of [-1, 1]) {
    tete.add(ell(0.0095, 0.0095, 0.0105, peauM, [0.0135 * s, -0.030, 0.1025]));
    tete.add(ell(0.0042, 0.0030, 0.0040, mat(0x1a0d08), [0.0075 * s, -0.0395, 0.1125])); // narines
  }

  // Yeux : globe, iris, pupille, reflet, paupières animées
  const yeux = []; const paupieres = []; const globes = [];
  for (const s of [-1, 1]) {
    const oeil = new THREE.Group();
    oeil.position.set(0.0365 * s, 0.014, 0.0865);
    const globe = ell(0.0172, 0.0172, 0.0172, mat(0xf2ece2, { roughness: 0.3 }));
    const iris = ell(0.0102, 0.0102, 0.0042,
      yeuxLumineux ? mat(0xfff0b8, { emissive: 0xffd76a, emissiveIntensity: 2.2 }) : mat(0x2b1a10, { roughness: 0.35 }),
      [0, 0, 0.0158]);
    const pupille = ell(0.0046, 0.0046, 0.003, mat(0x050302), [0, 0, 0.0187]);
    const reflet = ell(0.0022, 0.0022, 0.0018, new THREE.MeshBasicMaterial({ color: 0xffffff }), [0.0042 * s, 0.0045, 0.0198]);
    oeil.add(globe, iris, pupille, reflet);
    // paupière haute (calotte) et basse
    const haute = new THREE.Mesh(new THREE.SphereGeometry(0.0188, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), peauM);
    haute.rotation.x = -0.18;
    const basse = new THREE.Mesh(new THREE.SphereGeometry(0.0186, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), peauM);
    basse.rotation.x = 0.44;
    oeil.add(haute, basse);
    tete.add(oeil);
    yeux.push(oeil); paupieres.push(haute); globes.push(globe);
  }

  // Sourcils : tubes courbes, pivot côté interne pour les expressions
  const sourcils = [];
  for (const s of [-1, 1]) {
    const courbe = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.012 * s, 0.047, 0.0975),
      new THREE.Vector3(0.034 * s, 0.056, 0.0945),
      new THREE.Vector3(0.056 * s, 0.050, 0.0820),
    ]);
    const geo = new THREE.TubeGeometry(courbe, 10, 0.0042, 6, false);
    const sourcil = new THREE.Mesh(geo, mat(vieux ? 0x8f8b84 : cheveux, { roughness: 0.95 }));
    sourcil.scale.set(1, 1, 1);
    const pivot = new THREE.Group();
    pivot.position.set(0.012 * s, 0.047, 0.0975);
    sourcil.position.set(-0.012 * s, -0.047, -0.0975);
    pivot.add(sourcil);
    tete.add(pivot);
    sourcils.push(pivot);
  }

  // Bouche : lèvres, cavité, commissures
  const couleurLevre = melanger(peau, 0x5a2a26, 0.42);
  const levreM = mat(couleurLevre, { roughness: 0.45 });
  const cavite = ell(0.0175, 0.0035, 0.006, mat(0x1c0a08), [0, -0.0655, 0.0835]);
  cavite.scale.y = 0.0001;
  const levreHaute = ell(0.0215, 0.0058, 0.0105, levreM, [0, -0.0585, 0.0865]);
  const levreBasse = ell(0.0185, 0.0068, 0.0105, levreM, [0, -0.0700, 0.0850]);
  tete.add(cavite, levreHaute, levreBasse);
  const philtrum = ell(0.0042, 0.008, 0.004, peauM, [0, -0.0505, 0.0905]);
  tete.add(philtrum);

  // Rides (personnes âgées) : fines lignes sombres sur le front et les joues
  if (vieux) {
    const ride = mat(assombrir(peau, 0.62), { roughness: 0.9 });
    for (let i = 0; i < 3; i++) {
      const r = ell(0.032 - i * 0.003, 0.0012, 0.0012, ride, [0, 0.070 + i * 0.011, 0.0905 - i * 0.0008 - 0.0]);
      r.position.z = 0.0985 - 0.012 * Math.pow(0.07 + i * 0.011, 1) - i * 0.0012;
      tete.add(r);
    }
    for (const s of [-1, 1]) {
      const sillon = ell(0.0012, 0.017, 0.0012, ride, [0.027 * s, -0.040, 0.0885]);
      sillon.rotation.z = 0.35 * s;
      tete.add(sillon);
      const patte = ell(0.010, 0.0010, 0.0010, ride, [0.058 * s, 0.003, 0.0735]);
      patte.rotation.z = 0.3 * s;
      tete.add(patte);
    }
  }

  // Coiffure
  if (coiffure === 'court') {
    tete.add(capHair(cheveux, { theta: 1.5, basculer: -0.55 }));
  } else if (coiffure === 'gris') {
    const gris = mat(0xd9d5cc, { roughness: 1 });
    tete.add(capHair(0xd9d5cc, { theta: 1.5, basculer: -0.55, materiau: gris }));
    for (const p of pointsFibonacci(60)) {
      if (p.y < 0.15 || (p.z > 0.45 && p.y < 0.7)) continue;
      const b = ell(0.014, 0.014, 0.014, gris, [p.x * 0.107, p.y * 0.132 + 0.006, p.z * 0.114 - 0.004], { seg: [8, 6] });
      tete.add(b);
    }
  } else if (coiffure === 'tresses') {
    tete.add(capHair(cheveux, { theta: 1.5, basculer: -0.55 }));
    const hairM = mat(cheveux, { roughness: 0.92 });
    for (const p of pointsFibonacci(70)) {
      if (p.y < 0.3 || (p.z > 0.35 && p.y < 0.78)) continue;
      const tresse = capsule(0.0085, 0.032, hairM, { ombre: false });
      const dir = p.clone().normalize();
      tresse.position.set(dir.x * 0.115, dir.y * 0.138 + 0.006, dir.z * 0.122 - 0.004);
      tresse.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      tete.add(tresse);
    }
  } else if (coiffure === 'foulard') {
    const tissu = mat(foulard, { roughness: 0.9, map: tissuCarreaux(foulard, 0xf3e6c2) });
    tete.add(capHair(foulard, { theta: 1.5, basculer: -0.5, echelle: 1.09, materiau: tissu }));
    const bande = new THREE.Mesh(new THREE.TorusGeometry(1, 0.17, 10, 40), tissu);
    bande.scale.set(0.107, 0.107, 0.117);
    bande.rotation.x = Math.PI / 2 - 0.35;
    bande.position.set(0, 0.062, -0.004);
    tete.add(bande);
    const noeud = new THREE.Group();
    noeud.position.set(0.05, 0.128, 0.046);
    for (const [dx, dy, a] of [[0, 0, 0], [0.03, 0.012, -0.7], [-0.02, 0.018, 0.9]]) {
      const lobe = ell(0.026, 0.014, 0.014, tissu, [dx, dy, 0]);
      lobe.rotation.z = a;
      noeud.add(lobe);
    }
    tete.add(noeud);
  } // 'chauve' : rien

  tete.userData = { yeux, paupieres, globes, sourcils, bouche: { levreBasse, cavite, levreHaute }, graine };
  return tete;
}

/* ------------------------------------------------------------------ mains */

function creerMain(peauM, s) {
  const main = new THREE.Group();
  main.add(ell(0.026, 0.042, 0.0135, peauM, [0, -0.044, 0], { seg: [14, 10] }));
  const longueurs = [0.034, 0.040, 0.037, 0.029];
  [-0.0175, -0.0058, 0.0058, 0.0175].forEach((dx, i) => {
    const pivot = new THREE.Group();
    pivot.position.set(dx, -0.080, 0);
    const doigt = capsule(0.0078, longueurs[i], peauM, { ombre: false });
    doigt.position.y = -longueurs[i] / 2 - 0.0078;
    pivot.add(doigt);
    pivot.rotation.z = -0.35 * s; // doigts légèrement repliés vers la paume
    pivot.rotation.x = -0.08 * i;
    main.add(pivot);
  });
  const pouce = capsule(0.0085, 0.028, peauM, { ombre: false });
  pouce.position.set(-0.026 * s, -0.050, 0.008);
  pouce.rotation.z = 0.5 * s;
  main.add(pouce);
  return main;
}

/* ----------------------------------------------------- personnage humain */

/**
 * opts: { type: 'jeune'|'nonm'|'grann', peau, chemise, pantalon, cheveux,
 *         foulard, chale, coiffure: 'court'|'tresses'|'gris'|'foulard'|'chauve',
 *         manches: 'courtes'|'longues', yeuxLumineux, echelle }
 */
export function creerPersonnage(opts = {}) {
  const {
    type = 'jeune',
    peau = 0x8a5a3b, chemise = 0x2e6f6a, pantalon = 0x33415c,
    cheveux = 0x14100d, foulard = null, chale = null,
    yeuxLumineux = false, echelle = 1, graine = 1,
  } = opts;
  const grann = type === 'grann';
  const coiffure = opts.coiffure ?? (foulard ? 'foulard' : grann ? 'gris' : 'court');
  const manches = opts.manches ?? (grann ? 'longues' : 'courtes');
  const proportions = {
    jeune: { h: 0.95, tete: 1.17, large: 0.90 },
    nonm: { h: 1.0, tete: 1.10, large: 1.02 },
    grann: { h: 0.90, tete: 1.15, large: 0.86 },
  }[type] ?? { h: 0.95, tete: 1.17, large: 0.90 };

  const racine = new THREE.Group();
  const corps = new THREE.Group();
  corps.scale.setScalar(ECH * proportions.h * echelle);
  racine.add(corps);

  const peauM = matPeau(peau);
  const chemiseM = mat(chemise, { roughness: 0.92 });
  const pantalonM = mat(pantalon, { roughness: 0.9 });
  const chaussureM = mat(0x1a1716, { roughness: 0.6 });
  const L = proportions.large;

  // Jambes (hanche → genou → cheville) ; la grand-mère porte une jupe
  const jambes = [];
  for (const s of [-1, 1]) {
    const hanche = new THREE.Group();
    hanche.position.set(0.085 * s * L, 0.93, 0);
    const cuisse = capsule(0.084, 0.30, grann ? peauM : pantalonM);
    cuisse.position.y = -0.22;
    const genou = new THREE.Group();
    genou.position.y = -0.44;
    const tibia = capsule(0.058, 0.30, grann ? peauM : pantalonM);
    tibia.position.y = -0.20;
    const cheville = new THREE.Group();
    cheville.position.y = -0.40;
    const pied = ell(0.052, 0.040, 0.118, chaussureM, [0, -0.040, 0.040], { ombre: true });
    const semelle = ell(0.054, 0.012, 0.122, mat(0x0d0c0b), [0, -0.074, 0.040]);
    cheville.add(pied, semelle);
    genou.add(ell(0.062, 0.062, 0.062, grann ? peauM : pantalonM, [0, 0, 0], { seg: [14, 10] }), tibia, cheville);
    hanche.add(cuisse, genou);
    corps.add(hanche);
    jambes.push({ hanche, genou });
  }
  if (grann) {
    const profil = [[0.13, 1.03], [0.16, 0.96], [0.21, 0.74], [0.255, 0.54], [0.275, 0.42]]
      .map(([r, y]) => new THREE.Vector2(r, y));
    const jupeM = mat(pantalon, { roughness: 0.95, side: THREE.DoubleSide });
    const jupe = new THREE.Mesh(new THREE.LatheGeometry(profil, 30), jupeM);
    jupe.scale.z = 0.82;
    jupe.castShadow = true;
    corps.add(jupe);
  } else {
    corps.add(ell(0.150 * L, 0.095, 0.098, pantalonM, [0, 0.92, 0], { ombre: true }));
  }

  // Tronc
  const tronc = new THREE.Group();
  corps.add(tronc);
  // Torse d'un seul tenant (profil lissé : taille, poitrine, pente des épaules)
  const profilTorse = [[0.150, 0.90], [0.158, 1.00], [0.172, 1.13], [0.196, 1.28], [0.200, 1.36],
    [0.170, 1.44], [0.105, 1.485], [0.062, 1.505], [0.0, 1.512]]
    .map(([r, y]) => new THREE.Vector2(r * (r > 0.1 ? L : 1), y));
  const torse = new THREE.Mesh(new THREE.LatheGeometry(profilTorse, 36), chemiseM);
  torse.scale.z = 0.60;
  torse.castShadow = true;
  tronc.add(torse);
  for (const s of [-1, 1]) tronc.add(ell(0.056, 0.056, 0.056, chemiseM, [0.215 * s * L, 1.440, 0], { ombre: true }));
  // Col + boutons (chemise) ou col rond (blouse)
  const col = new THREE.Mesh(new THREE.TorusGeometry(1, 0.26, 8, 28), mat(assombrir(chemise, 0.85)));
  col.scale.set(0.058, 0.05, 0.058);
  col.rotation.x = Math.PI / 2 - 0.25;
  col.position.set(0, 1.480, 0.012);
  tronc.add(col);
  if (!grann) {
    for (let i = 0; i < 4; i++) {
      tronc.add(ell(0.0075, 0.0075, 0.004, mat(0xe8dfc9, { roughness: 0.4 }), [0, 1.40 - i * 0.075, 0.1055], { seg: [8, 6] }));
    }
  }
  if (chale || grann) {
    const couleurChale = chale ?? 0x7a5a3a;
    const chaleM = mat(couleurChale, { roughness: 0.95, side: THREE.DoubleSide, map: tissuCarreaux(couleurChale, 0xe7d3a1) });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), chaleM);
    dome.scale.set(0.235 * L, 0.105, 0.150);
    dome.position.set(0, 1.385, -0.005);
    dome.castShadow = true;
    tronc.add(dome);
  }
  // Cou
  const cou = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.058, 0.13, 18), peauM);
  cou.position.y = 1.50;
  corps.add(cou);

  // Bras : épaule → coude → poignet → main
  const bras = {}; const coudes = {};
  for (const [nom, s] of [['gauche', -1], ['droit', 1]]) {
    const epaule = new THREE.Group();
    epaule.position.set(0.222 * s * L, 1.430, 0);
    const longue = manches === 'longues';
    const haut = capsule(0.048, 0.20, longue ? chemiseM : peauM);
    haut.position.y = -0.15;
    const coude = new THREE.Group();
    coude.position.y = -0.29;
    const avantBras = capsule(0.039, 0.18, longue ? chemiseM : peauM);
    avantBras.position.y = -0.135;
    coude.add(ell(0.043, 0.043, 0.043, longue ? chemiseM : peauM, [0, 0, 0], { seg: [14, 10] }));
    const poignet = new THREE.Group();
    poignet.position.y = -0.275;
    const main = creerMain(peauM, s);
    main.scale.setScalar(1.25);
    poignet.add(main);
    coude.add(avantBras, poignet);
    if (!longue) { // manche courte : tissu sur le haut du bras seulement
      const manche = capsule(0.055, 0.06, chemiseM);
      manche.position.y = -0.085;
      epaule.add(manche);
    }
    epaule.add(haut, coude);
    epaule.rotation.z = 0.10 * s;
    coude.rotation.x = -0.14;
    tronc.add(epaule);
    bras[nom] = epaule; coudes[nom] = coude;
  }

  // Tête
  const tete = creerTete({
    peau, cheveux, coiffure, foulard, vieux: grann, yeuxLumineux, graine,
  });
  tete.scale.setScalar(proportions.tete);
  tete.position.set(0, 1.565 + 0.125 * proportions.tete, 0.016);
  corps.add(tete);

  if (grann) { // dos voûté, tête en avant
    tronc.rotation.x = 0.10;
    tronc.position.z = 0.02;
    tete.position.z = 0.05;
    tete.position.y -= 0.02;
  }
  racine.userData = {
    tete, bras, coudes, jambes, tronc, corps,
    yeux: tete.userData.yeux, paupieres: tete.userData.paupieres,
    sourcils: tete.userData.sourcils, bouche: tete.userData.bouche,
    graine, grann,
  };
  return racine;
}

/* ------------------------------------------- antagoniste original : Sonè */

/**
 * Sonè, le Sonneur : très grand, mince, long manteau ciré bleu nuit,
 * cagoule de toile de jute (deux trous d'où filtre une lueur ambre), doigts
 * démesurés, petite cloche de cuivre au cou. Aucun visage visible, aucune
 * violence : l'inquiétude vient de la silhouette et de la cloche.
 */
export function creerSilhouette(opts = {}) {
  const { echelle = 1, couleurYeux = 0xffb347 } = opts;
  const racine = new THREE.Group();
  const corps = new THREE.Group();
  corps.scale.setScalar(echelle);
  racine.add(corps);

  const manteauM = mat(0x1d2536, { roughness: 0.7, side: THREE.DoubleSide, emissive: 0x070b14 });
  const peauM = mat(0x6b6058, { roughness: 0.75, emissive: 0x100d0b });
  const juteM = mat(0xffffff, { roughness: 1, map: tissuJute(0x8c7a58) });

  // Manteau long (profil en lathe, un peu écrasé)
  const profil = [[0.05, 2.02], [0.20, 1.98], [0.255, 1.84], [0.235, 1.50], [0.245, 1.10],
    [0.285, 0.70], [0.335, 0.30], [0.365, 0.03]].map(([r, y]) => new THREE.Vector2(r, y));
  const manteau = new THREE.Mesh(new THREE.LatheGeometry(profil, 32), manteauM);
  manteau.scale.z = 0.66;
  manteau.castShadow = true;
  corps.add(manteau);
  // Boutons de cuivre rouillé
  for (let i = 0; i < 5; i++) {
    corps.add(ell(0.014, 0.014, 0.008, mat(0x8a5a2b, { metalness: 0.6, roughness: 0.5 }),
      [0.018, 1.72 - i * 0.22, 0.165 + i * 0.0035], { seg: [8, 6] }));
  }
  // Épaules étroites, cou long, cordon
  corps.add(ell(0.30, 0.085, 0.16, manteauM, [0, 1.93, 0], { ombre: true }));
  const cou = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.050, 0.26, 12), peauM);
  cou.position.y = 2.12;
  corps.add(cou);

  // Tête : cagoule de jute, légèrement penchée (pivot au cou)
  const tete = new THREE.Group();
  tete.position.y = 2.20;
  const cagoule = ell(0.150, 0.205, 0.165, juteM, [0, 0.16, 0], { ombre: true, seg: [32, 24] });
  tete.add(cagoule);
  const pointe = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.13, 16), juteM);
  pointe.position.set(0, 0.385, -0.02);
  pointe.rotation.x = -0.25;
  tete.add(pointe);
  const lien = new THREE.Mesh(new THREE.TorusGeometry(1, 0.13, 8, 24), mat(0x4a3a24, { roughness: 1 }));
  lien.scale.set(0.105, 0.105, 0.105);
  lien.rotation.x = Math.PI / 2;
  lien.position.y = 0.0;
  tete.add(lien);
  const yeux = [];
  for (const s of [-1, 1]) {
    const trou = ell(0.036, 0.026, 0.012, mat(0x050403), [0.060 * s, 0.205, 0.150]);
    trou.rotation.z = -0.22 * s;
    const lueur = ell(0.024, 0.012, 0.006, new THREE.MeshBasicMaterial({ color: couleurYeux }), [0.060 * s, 0.205, 0.157]);
    lueur.rotation.z = -0.22 * s;
    tete.add(trou, lueur);
    yeux.push(lueur);
  }
  corps.add(tete);

  // Cloche de cuivre sur le torse (balancier animé)
  const cloche = new THREE.Group();
  cloche.position.set(0, 1.88, 0.19);
  cloche.scale.setScalar(1.35);
  const cordon = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 6), mat(0x3a2c1c));
  cordon.position.y = 0.08;
  const profilCloche = [[0.0, 0.0], [0.07, 0.0], [0.062, -0.03], [0.05, -0.075], [0.028, -0.105], [0.012, -0.12], [0.0, -0.122]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const bronze = new THREE.Mesh(new THREE.LatheGeometry(profilCloche, 20),
    mat(0xb08a3e, { metalness: 0.75, roughness: 0.38, side: THREE.DoubleSide }));
  bronze.position.y = -0.01;
  bronze.rotation.x = Math.PI; // ouverture vers le bas
  bronze.scale.y = 1;
  const battant = ell(0.017, 0.017, 0.017, mat(0x5a4318, { metalness: 0.6, roughness: 0.5 }), [0, -0.15, 0], { seg: [10, 8] });
  cloche.add(cordon, bronze, battant);
  // le profil est défini vers le bas : on annule la rotation pour garder la cloche pendante
  bronze.rotation.x = 0;
  corps.add(cloche);

  // Bras très longs, mains aux doigts démesurés
  const bras = {}; const coudes = {};
  for (const [nom, s] of [['gauche', -1], ['droit', 1]]) {
    const epaule = new THREE.Group();
    epaule.position.set(0.30 * s, 1.93, 0);
    const haut = capsule(0.052, 0.56, manteauM);
    haut.position.y = -0.34;
    const coude = new THREE.Group();
    coude.position.y = -0.66;
    const avant = capsule(0.042, 0.52, manteauM);
    avant.position.y = -0.33;
    const poignet = new THREE.Group();
    poignet.position.y = -0.66;
    poignet.add(ell(0.030, 0.050, 0.015, peauM, [0, -0.05, 0], { seg: [12, 8] }));
    [-0.020, -0.007, 0.007, 0.020].forEach((dx, i) => {
      const pivot = new THREE.Group();
      pivot.position.set(dx, -0.09, 0);
      const len = [0.20, 0.25, 0.23, 0.18][i];
      const doigt = capsule(0.0085, len, peauM, { ombre: false });
      doigt.position.y = -len / 2 - 0.009;
      pivot.add(doigt);
      pivot.rotation.z = -0.16 * s + dx * 2 * s;
      pivot.rotation.x = -0.05;
      poignet.add(pivot);
    });
    coude.add(avant, poignet);
    epaule.add(haut, coude);
    epaule.rotation.z = 0.06 * s;
    coude.rotation.x = -0.10;
    corps.add(epaule);
    bras[nom] = epaule; coudes[nom] = coude;
  }
  racine.userData = { tete, bras, coudes, yeux, cloche, corps, antagoniste: true };
  return racine;
}

/* -------------------------------------------------------------- animation */

const lisse = (x) => x * x * (3 - 2 * x);

/** Animation déterministe (fonction du temps, aucune horloge). */
export function animerPersonnage(perso, t, { inquiet = false, parle = false } = {}) {
  const u = perso.userData;
  const { tete, bras, coudes } = u;
  const graine = u.graine ?? 1;
  const respiration = Math.sin(t * 1.7 + graine) * 0.5 + 0.5;
  perso.position.y = (u.solY ?? 0) + (u.antagoniste ? 0 : respiration * 0.006);
  if (u.tronc) {
    u.tronc.scale.set(1 + respiration * 0.012, 1 + respiration * 0.008, 1 + respiration * 0.02);
  }

  // Regard de la tête : lent, plus nerveux si inquiet
  tete.rotation.y = Math.sin(t * (inquiet ? 0.9 : 0.45) + graine) * (inquiet ? 0.36 : 0.15);
  tete.rotation.x = Math.sin(t * 0.7 + 1.3 * graine) * (inquiet ? 0.07 : 0.035) + (u.grann ? 0.07 : 0);
  if (!u.antagoniste) tete.rotation.z = Math.sin(t * 0.6) * 0.035;

  if (bras.gauche) {
    const s = Math.sin(t * 1.7);
    bras.gauche.rotation.x = s * 0.05;
    bras.droit.rotation.x = -s * 0.05;
    if (coudes) {
      coudes.gauche.rotation.x = -0.14 - (inquiet ? 0.05 : 0) - respiration * 0.02;
      coudes.droit.rotation.x = -0.14 - (inquiet ? 0.05 : 0) - respiration * 0.02;
    }
  }
  if (u.cloche) u.cloche.rotation.x = Math.sin(t * 1.35) * 0.12 + Math.sin(t * 3.1) * 0.02;

  if (u.paupieres) {
    // Clignement (≈ toutes les 3 s), pseudo-aléatoire figé par la graine
    const cycle = 3.1 + (graine % 3) * 0.45;
    const phase = ((t + graine * 0.7) % cycle) / cycle;
    const fermeture = phase < 0.05 ? Math.sin((phase / 0.05) * Math.PI) : 0;
    const ouverte = inquiet ? -0.42 : -0.18; // yeux écarquillés quand inquiet
    for (const p of u.paupieres) p.rotation.x = ouverte + fermeture * (1.25 - ouverte);
    // Petits mouvements du regard
    const gx = Math.sin(t * 0.8 + graine) * 0.05 + (inquiet ? Math.sin(t * 2.3) * 0.03 : 0);
    const gy = Math.sin(t * 0.55 + 2 * graine) * 0.02;
    for (const oeil of u.yeux) { oeil.rotation.y = gx; oeil.rotation.x = gy; }
    // Sourcils : relevés et rapprochés quand inquiet
    const levee = inquiet ? 0.008 : 0.0015 * Math.sin(t * 0.5);
    u.sourcils.forEach((sourcil, i) => {
      const s = i === 0 ? -1 : 1;
      sourcil.position.y = 0.047 + levee;
      sourcil.rotation.z = (inquiet ? 0.32 : 0.04) * s * -1;
    });
    // Bouche : parole (ouverture rythmée) ou tension discrète
    const b = u.bouche;
    const ouv = parle ? Math.abs(Math.sin(t * 9 + graine)) * Math.abs(Math.sin(t * 2.3)) : (inquiet ? 0.18 : 0);
    b.levreBasse.position.y = -0.0700 - ouv * 0.011;
    b.cavite.scale.y = 0.0001 + ouv * 0.0085;
  }
}
