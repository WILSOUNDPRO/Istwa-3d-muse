# Univers haïtien — décors, objets, glossaire

La différenciation vient du quotidien haïtien, pas de la technique.
Tous les décors de ce projet sont originaux et paramétriques
(`studio/moteur/scenes.js`) ; cette fiche sert à en créer de nouveaux
dans le même esprit.

## Décors à privilégier

Village et lakou (cour commune), maison en planches ou en dur, rue la nuit
sans éclairage public, bank bòlèt, tap-tap, marché, cimetière, église,
intérieur avec lampe à pétrole et radio, porte à cadenas, barik (fût)
envoyé par la diaspora, terrain de domino, veye (veillée).

## Glossaire (créole haïtien, orthographe IPN)

| Mot | Sens |
|---|---|
| istwa | histoire |
| twazè dimaten | 3 h du matin |
| kouran an ale | le courant est parti (coupure) |
| bòlèt / boul | loterie / numéro tiré |
| bank | point de vente de bòlèt |
| sòl | tontine |
| veye | veillée funèbre |
| grann | grand-mère |
| lakou | cour commune |
| tap-tap | transport collectif coloré |
| transfè | envoi d'argent de la diaspora |
| pèpè | vêtements d'occasion |
| kaye | cahier |
| lonbraj | ombre / silhouette |
| krik? krak! | ouverture traditionnelle du conte oral |

## Personnages originaux du projet

- **Ti Woz** (exemple 01) : jeune femme au foulard rose, chemise jaune.
- **La silhouette** : grande, sombre, bras longs, yeux lumineux. Elle n'a
  pas de nom dans la V0.1 : au créateur de lui en donner un, le sien.
- Variantes faciles via `options.personnage` : couleurs de peau, chemise,
  pantalon, foulard, yeux lumineux.

## Lumière horreur sobre (sans GPU)

Nuit bleue, une seule source chaude (lampe, lampadaire, fente sous la
porte), brouillard léger, vignettage. Éviter bloom, occlusion ambiante et
profondeur de champ : en rendu logiciel, ils multiplient le temps de calcul.
