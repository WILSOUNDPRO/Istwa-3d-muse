#!/usr/bin/env node
// Validation d'un storyboard istwa-3d (sans dépendance externe).
// Usage : node studio/scripts/valider.mjs exemples/exemple-01/storyboard.json
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const SCENES_CONNUES = ['lari-lannwit', 'pot-3h', 'enterye-lanp', 'simitye', 'galri-personaj'];
export const CAMERAS_CONNUES = ['large', 'moyen', 'gros-plan'];

export function validerStoryboard(sb) {
  const erreurs = [];
  const err = (m) => erreurs.push(m);
  if (!sb || typeof sb !== 'object') return ['storyboard absent ou non-objet'];
  if (!sb.titre) err('titre manquant');
  if (!['ht', 'fr'].includes(sb.langue)) err(`langue invalide : ${sb.langue} (ht ou fr)`);
  const f = sb.format ?? {};
  if (!(f.largeur >= 270)) err('format.largeur invalide');
  if (!(f.hauteur >= 480)) err('format.hauteur invalide');
  if (!(f.fps >= 12 && f.fps <= 60)) err('format.fps invalide (12-60)');
  if (f.hauteur && f.largeur && Math.abs(f.hauteur / f.largeur - 16 / 9) > 0.02)
    err('format non vertical 9:16');
  if (!Array.isArray(sb.plans) || sb.plans.length === 0) {
    err('plans manquants');
    return erreurs;
  }
  const ids = new Set();
  let finPrecedente = 0;
  for (const plan of sb.plans) {
    if (!Number.isInteger(plan.id) || plan.id < 1) err(`plan id invalide : ${plan.id}`);
    if (ids.has(plan.id)) err(`plan id en double : ${plan.id}`);
    ids.add(plan.id);
    if (!(plan.fin > plan.debut)) err(`plan ${plan.id} : fin <= debut`);
    if (plan.debut < finPrecedente - 1e-9) err(`plan ${plan.id} : chevauche le plan précédent`);
    if (Math.abs(plan.debut - finPrecedente) > 0.001 && finPrecedente > 0)
      err(`plan ${plan.id} : trou de ${((plan.debut - finPrecedente)).toFixed(2)} s avant ce plan`);
    finPrecedente = plan.fin;
    if (!SCENES_CONNUES.includes(plan.scene)) err(`plan ${plan.id} : scène inconnue « ${plan.scene} »`);
    if (plan.camera?.type && !CAMERAS_CONNUES.includes(plan.camera.type))
      err(`plan ${plan.id} : caméra inconnue « ${plan.camera.type} »`);
    const st = plan.sous_titre;
    if (st) {
      if (!st.texte) err(`plan ${plan.id} : sous_titre sans texte`);
      if (st.mot_cle && st.texte && !st.texte.includes(st.mot_cle))
        err(`plan ${plan.id} : mot_cle « ${st.mot_cle} » absent du sous-titre`);
      if (st.texte && st.texte.length > 90)
        err(`plan ${plan.id} : sous-titre trop long (${st.texte.length} caractères, max 90)`);
    }
  }
  const c = sb.choix_final;
  if (c) {
    if (!c.option_1 || !c.option_2) err('choix_final : option_1 et option_2 obligatoires');
    if (!(c.duree > 0)) err('choix_final.duree invalide');
  }
  return erreurs;
}

export function dureeTotale(sb) {
  const fin = Math.max(...sb.plans.map((p) => p.fin));
  return fin + (sb.choix_final?.duree ?? 0);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const chemin = process.argv[2];
  if (!chemin) { console.error('Usage : valider.mjs <storyboard.json>'); process.exit(2); }
  const sb = JSON.parse(readFileSync(chemin, 'utf8'));
  const erreurs = validerStoryboard(sb);
  if (erreurs.length) {
    console.error(`✗ ${chemin} :\n- ${erreurs.join('\n- ')}`);
    process.exit(1);
  }
  console.log(`✓ ${chemin} valide — ${sb.plans.length} plans, ${dureeTotale(sb).toFixed(1)} s au total`);
}
