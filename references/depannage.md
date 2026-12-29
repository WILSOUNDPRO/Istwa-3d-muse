# Dépannage

## Chromium introuvable

`rendre.mjs` cherche, dans l'ordre : la variable `CHROME_PATH`, le cache
Playwright (`~/.cache/ms-playwright/`), puis le navigateur de playwright-core.
Solutions :
- `npx playwright-core install chromium-headless-shell`
- ou `CHROME_PATH=/chemin/vers/chrome node studio/scripts/rendre.mjs ...`

## Rendu lent

- Qualité test (540×960) pour les brouillons, `--qualite hd` seulement
  pour la vidéo finale.
- 24 fps suffisent pour ce format ; monter à 30/60 multiplie le calcul.
- Ne pas ajouter d'effets lourds (bloom, AO) : rendu logiciel sans GPU.
- Le rendu est reprenable : relancer la même commande réutilise les images
  déjà rendues. `--plan N` ne refait qu'un plan corrigé.

## Images noires ou scène vide

- Vérifier le nom de scène (`lari-lannwit`, `pot-3h`, `enterye-lanp`,
  `simitye`) : le validateur refuse les noms inconnus.
- Regarder la planche de contrôle (`--planche`) avant le rendu complet.
- Erreur JavaScript dans la page : elle s'affiche dans la console du script.

## Sous-titre coupé ou illisible

- Max ~90 caractères par phrase ; le validateur le signale.
- Le mot-clé doit apparaître tel quel dans le texte du sous-titre.
- Zone sûre TikTok : rien d'important dans les 15 % du bas (description)
  ni à droite (boutons). Les sous-titres sont posés à 15 % du bas.

## FFmpeg absent

Installer FFmpeg par le gestionnaire de paquets du système
(`sudo apt install ffmpeg` sous Debian/Ubuntu). Le moteur ne peut pas
assembler la vidéo sans lui.
