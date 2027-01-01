# istwa-3d

Skill pour n'importe quelle IA (Claude Code, Codex, Muse…) qui produit des
**vidéos TikTok verticales d'histoires d'horreur en créole haïtien**, en
animation 3D semi-réaliste sombre : personnages originaux aux vrais visages
(paupières, sourcils, mains), villages la nuit, lampe à pétrole, Sonè le
Sonneur à cagoule de jute, sous-titres
phrase par phrase avec mot-clé en rouge, et fin interactive « 1 oswa 2 ? ».

Tout est original et modélisé par code : aucun asset de jeu vidéo, aucun
personnage d'un autre créateur. Moteur Three.js, rendu déterministe image par
image via Chromium headless (fonctionne sans carte graphique), assemblage
FFmpeg. Licence MIT.

## Démarrage rapide

Prérequis : Node 18+, FFmpeg, un Chromium (celui de Playwright ou
`CHROME_PATH=/chemin/vers/chrome`).

```bash
npm install
npm test                                   # tests de validation
node studio/scripts/valider.mjs exemples/exemple-01/storyboard.json
node studio/scripts/rendre.mjs exemples/exemple-01/storyboard.json --planche   # images de contrôle
node studio/scripts/rendre.mjs exemples/exemple-01/storyboard.json             # vidéo 540×960
node studio/scripts/rendre.mjs exemples/exemple-01/storyboard.json --qualite hd # 1080×1920
```

La vidéo sort dans `sortie/<titre>/video.mp4`. Le rendu est **reprenable** :
les images déjà rendues sont réutilisées ; `--plan N` ne refait qu'un plan.

## Comment une IA doit l'utiliser

Lire `SKILL.md` (workflow en étapes avec validations humaines ✋) et
`AGENTS.md` (règles non négociables : originalité, licences, voix, TikTok).
Le storyboard JSON est la source de vérité : l'IA écrit le script et le
storyboard, le moteur rend. Schéma : `schemas/storyboard.schema.json`.

## Scènes disponibles (V0.1)

| Scène | Contenu |
|---|---|
| `lari-lannwit` | Rue de village la nuit, maisons, palmiers, lampadaire, lune |
| `pot-3h` | Porte en planches à cadenas, horloge à 3 h, lumière sous la porte |
| `enterye-lanp` | Intérieur sombre, lampe à pétrole, radio, fenêtre |
| `simitye` | Cimetière dans le brouillard, arbre mort, silhouette |
| `galri-personaj` | Galerie de contrôle : Jodelin, Tant Fèlisyen et Sonè côte à côte (validation des personnages) |

Options par plan : `silhouette` (booléen), `personnage` (type `jeune` /
`nonm` / `grann`, couleurs, coiffure, châle, yeux lumineux — voir
`references/personnages.md`), caméra `large` / `moyen` /
`gros-plan` ou position libre.

## Voix

L'exemple livré n'a **pas de voix** : seulement un drone d'ambiance
synthétisé. Pour un vrai épisode : voix humaine du créateur (recommandé) ou
TTS créole haïtien dont la licence autorise le commercial — voir
`references/voix-et-droits.md`. Renseigner ensuite `voix.fichier` dans le
storyboard ; le moteur mixe la voix par-dessus l'ambiance.

## Structure

```
SKILL.md / AGENTS.md      contrat pour les IA
references/               histoires, univers haïtien, voix et droits, dépannage
schemas/                  schéma du storyboard JSON
studio/moteur/            Three.js : personnages, scènes, page de rendu
studio/scripts/           valider.mjs, rendre.mjs
exemples/exemple-01/      épisode complet de référence (original)
tests/                    tests automatisés (npm test)
credits.json              licences de chaque dépendance/asset
```
