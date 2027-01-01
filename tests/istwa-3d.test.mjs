import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validerStoryboard, dureeTotale, SCENES_CONNUES } from '../studio/scripts/valider.mjs';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const exemple = JSON.parse(readFileSync(join(racine, 'exemples/exemple-01/storyboard.json'), 'utf8'));

test('le storyboard d\'exemple est valide', () => {
  assert.deepEqual(validerStoryboard(exemple), []);
  assert.equal(dureeTotale(exemple), 11);
});

test('un storyboard cassé est refusé avec des erreurs claires', () => {
  const casse = structuredClone(exemple);
  casse.plans[1].scene = 'scene-inexistante';
  casse.plans[2].sous_titre.mot_cle = 'mot-absent';
  casse.plans[3].debut = 99; // trou
  const erreurs = validerStoryboard(casse);
  assert.ok(erreurs.some((e) => e.includes('scène inconnue')));
  assert.ok(erreurs.some((e) => e.includes('mot_cle')));
  assert.ok(erreurs.some((e) => e.includes('trou')));
});

test('les scènes du validateur existent dans le moteur', () => {
  const scenesJs = readFileSync(join(racine, 'studio/moteur/scenes.js'), 'utf8');
  for (const scene of SCENES_CONNUES) assert.ok(scenesJs.includes(`'${scene}'`), scene);
});

test('credits.json : aucune licence non commerciale', () => {
  const credits = JSON.parse(readFileSync(join(racine, 'credits.json'), 'utf8'));
  const tout = [...credits.dependances, ...credits.assets];
  assert.ok(tout.length >= 4);
  for (const entree of tout) {
    assert.ok(entree.licence, `licence manquante : ${entree.nom}`);
    assert.ok(!/CC-BY-NC|non.?commercial/i.test(entree.licence), `licence NC interdite : ${entree.nom}`);
  }
});

test('fichiers du skill présents', () => {
  for (const f of ['README.md', 'SKILL.md', 'AGENTS.md', 'LICENSE', 'credits.json',
    'schemas/storyboard.schema.json', 'studio/moteur/index.html',
    'studio/moteur/moteur.js', 'studio/moteur/scenes.js',
    'studio/moteur/personnages.js', 'studio/scripts/rendre.mjs',
    'studio/scripts/valider.mjs', 'references/histoires.md',
    'references/univers-ayiti.md', 'references/voix-et-droits.md',
    'references/depannage.md', 'references/personnages.md',
    'exemples/galri-personaj/storyboard.json']) {
    assert.ok(existsSync(join(racine, f)), f);
  }
});

test('aucun nom de personnage tiers dans le projet', () => {
  // Garde-fou originalité : l'antagoniste d'un autre créateur ne doit
  // apparaître nulle part dans le code, les exemples ou les références.
  for (const f of ['studio/moteur/scenes.js', 'studio/moteur/personnages.js',
    'exemples/exemple-01/storyboard.json', 'exemples/exemple-01/script.md',
    'references/histoires.md', 'references/univers-ayiti.md']) {
    const contenu = readFileSync(join(racine, f), 'utf8');
    assert.ok(!/anilis|kankan/i.test(contenu), `nom tiers trouvé dans ${f}`);
  }
});

test('la galerie de personnages est un storyboard valide et ses scènes existent', () => {
  const galerie = JSON.parse(readFileSync(join(racine, 'exemples/galri-personaj/storyboard.json'), 'utf8'));
  assert.deepEqual(validerStoryboard(galerie), []);
  assert.ok(SCENES_CONNUES.includes('galri-personaj'));
});

test('les trois archétypes originaux sont exportés par le moteur', () => {
  const perso = readFileSync(join(racine, 'studio/moteur/personnages.js'), 'utf8');
  for (const nom of ['creerPersonnage', 'creerSilhouette', 'animerPersonnage']) {
    assert.ok(new RegExp(`export function ${nom}\\b`).test(perso), nom);
  }
  for (const type of ["'jeune'", "'grann'"]) assert.ok(perso.includes(type), type);
});
