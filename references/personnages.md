# Personnages originaux (V0.2)

Look : 3D semi-réaliste sombre — vrais visages (crâne modelé, yeux avec
paupières qui clignent, sourcils expressifs, lèvres), corps proportionné,
mains à doigts, vêtements à détails, lumière chaude dans la nuit. Tout est
modélisé par code (`studio/moteur/personnages.js`), aucun asset externe.

## Les trois archétypes

| Personnage | Appel | Rôle |
|---|---|---|
| **Jodelin**, 16 ans | `creerPersonnage()` (type `jeune`) | Héros / narrateur. T-shirt, cheveux courts ou mouchwa tèt. |
| **Tant Fèlisyen** | `creerPersonnage({ type: 'grann' })` | Celle qui énonce la règle. Cheveux gris, mouchwa tèt à carreaux, châle, jupe, rides. |
| **Sonè** (le Sonneur) | `creerSilhouette()` | L'antagoniste : très grand, long manteau bleu nuit, cagoule de jute aux deux trous d'où filtre une lueur ambre, doigts démesurés, cloche de cuivre au cou. Aucun visage, aucune violence. |

Dans un storyboard : `options.personnage` accepte
`type` (`jeune` | `nonm` | `grann`), `peau`, `chemise`, `pantalon`,
`cheveux`, `coiffure` (`court` | `tresses` | `gris` | `foulard` | `chauve`),
`foulard`, `chale`, `manches` (`courtes` | `longues`), `yeuxLumineux`,
`echelle`, `graine` (décale clignements et regards). `options.silhouette:
true` ajoute Sonè.

Animation (dans `animerPersonnage(perso, t, opts)`) : `emotion`
(`neutre` | `inquiet` | `peur` | `sourire`), `parle` (bouche rythmée),
`marche` (cadence en pas/s : jambes, bras, rebond). Clignements et regards
sont automatiques et déterministes.

Valider l'apparence ✋ : `node studio/scripts/rendre.mjs
exemples/galri-personaj/storyboard.json --planche` puis regarder les images.

## Créer un nouveau personnage : règles d'originalité

- **Le style est libre, l'expression ne l'est pas.** Semi-réaliste, lumière
  chaude, village de nuit : c'est une ambiance, pas la propriété de
  quelqu'un. Mais on ne reproduit jamais la *silhouette signature*, le
  visage, les accessoires ou le nom d'un personnage existant d'un autre
  créateur (voir `AGENTS.md`).
- Donne à chaque personnage **une signature visuelle à toi**, liée à ton
  histoire (ici : la cloche de cuivre de Sonè, le mouchwa à carreaux de
  Tant Fèlisyen). Écris-la en une phrase avant de modéliser.
- Aucune ressemblance voulue avec une personne réelle.
- Horreur par suggestion : pas de gore, pas de violence graphique.
