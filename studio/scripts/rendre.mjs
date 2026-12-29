#!/usr/bin/env node
// Rendu déterministe image par image, reprenable par plan.
// Usage :
//   node studio/scripts/rendre.mjs exemples/exemple-01/storyboard.json [--qualite test|hd]
//        [--plan N] [--planche] [--sortie dossier]
//   --qualite test : 540×960 (rapide) ; hd : format du storyboard (1080×1920)
//   --plan N       : ne rend que les images du plan N (les autres sont réutilisées)
//   --planche      : images de contrôle seulement (début/milieu/fin de chaque plan)
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { chromium } from 'playwright-core';
import { validerStoryboard, dureeTotale } from './valider.mjs';

const racine = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const cheminStoryboard = args.find((a) => !a.startsWith('--'));
const option = (nom, defaut) => {
  const i = args.indexOf(`--${nom}`);
  return i >= 0 ? args[i + 1] : defaut;
};
const qualite = option('qualite', 'test');
const planSeul = option('plan', null) ? Number(option('plan')) : null;
const modePlanche = args.includes('--planche');
if (!cheminStoryboard) {
  console.error('Usage : rendre.mjs <storyboard.json> [--qualite test|hd] [--plan N] [--planche]');
  process.exit(2);
}

const sb = JSON.parse(readFileSync(cheminStoryboard, 'utf8'));
const erreurs = validerStoryboard(sb);
if (erreurs.length) {
  console.error(`Storyboard invalide :\n- ${erreurs.join('\n- ')}`);
  process.exit(1);
}
const largeur = qualite === 'hd' ? sb.format.largeur : 540;
const hauteur = qualite === 'hd' ? sb.format.hauteur : 960;
const fps = sb.format.fps;
const duree = dureeTotale(sb);
const nbImages = Math.round(duree * fps);
const nomSortie = option('sortie', join(racine, 'sortie', sb.titre.toLowerCase().replace(/[^a-z0-9]+/gi, '-')));
const dossierImages = join(nomSortie, 'images');
mkdirSync(dossierImages, { recursive: true });

// --- Petit serveur statique local (les modules ES ne marchent pas en file://)
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
const serveur = createServer((req, res) => {
  const chemin = join(racine, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!chemin.startsWith(racine) || !existsSync(chemin)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[extname(chemin)] ?? 'application/octet-stream' });
  res.end(readFileSync(chemin));
});
await new Promise((r) => serveur.listen(0, '127.0.0.1', r));
const port = serveur.address().port;

// --- Trouver un Chromium (cache Playwright, sinon variable CHROME_PATH)
function trouverChromium() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  const cache = join(homedir(), '.cache/ms-playwright');
  if (existsSync(cache)) {
    for (const d of readdirSync(cache).sort().reverse()) {
      for (const rel of [
        'chrome-headless-shell-linux64/chrome-headless-shell',
        'chrome-linux/chrome', 'chrome-linux64/chrome',
      ]) {
        const p = join(cache, d, rel);
        if (existsSync(p)) return p;
      }
    }
  }
  return undefined; // playwright-core cherchera son propre navigateur
}

const navigateur = await chromium.launch({
  executablePath: trouverChromium(),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox',
    '--disable-dev-shm-usage', `--window-size=${largeur},${hauteur}`],
});
const page = await navigateur.newPage({ viewport: { width: largeur, height: hauteur } });
page.on('pageerror', (e) => console.error('Erreur page :', e.message));
await page.goto(`http://127.0.0.1:${port}/studio/moteur/index.html?w=${largeur}&h=${hauteur}`);
await page.waitForFunction(() => window.__pret === true);
await page.evaluate((s) => window.__chargerStoryboard(s), sb);

const debutRendu = Date.now();
let rendues = 0, reutilisees = 0;

async function capturer(t, cheminImage) {
  await page.evaluate((tt) => window.__rendreFrame(tt), t);
  await page.screenshot({ path: cheminImage, type: 'png' });
}

if (modePlanche) {
  const dossierPlanche = join(nomSortie, 'planche');
  mkdirSync(dossierPlanche, { recursive: true });
  for (const plan of sb.plans) {
    for (const [nom, t] of [['debut', plan.debut + 0.05], ['milieu', (plan.debut + plan.fin) / 2], ['fin', plan.fin - 0.05]]) {
      await capturer(t, join(dossierPlanche, `plan-${String(plan.id).padStart(2, '0')}-${nom}.png`));
      rendues++;
    }
  }
  if (sb.choix_final) {
    await capturer(duree - 0.1, join(dossierPlanche, 'choix-final.png'));
    rendues++;
  }
  console.log(`Planche de contrôle : ${rendues} images dans ${dossierPlanche}`);
  await navigateur.close();
  serveur.close();
  process.exit(0);
}

for (let i = 0; i < nbImages; i++) {
  const t = i / fps;
  const plan = sb.plans.find((p) => t >= p.debut && t < p.fin);
  const cheminImage = join(dossierImages, `image-${String(i).padStart(5, '0')}.png`);
  if (planSeul && plan?.id !== planSeul && existsSync(cheminImage)) { reutilisees++; continue; }
  if (!planSeul && existsSync(cheminImage)) { reutilisees++; continue; } // reprise
  await capturer(t, cheminImage);
  rendues++;
  if (rendues % 48 === 0) console.log(`… ${i + 1}/${nbImages} images (${((Date.now() - debutRendu) / 1000).toFixed(0)} s)`);
}
await navigateur.close();
serveur.close();
const secondesRendu = (Date.now() - debutRendu) / 1000;
console.log(`Images : ${rendues} rendues, ${reutilisees} réutilisées, en ${secondesRendu.toFixed(1)} s` +
  (rendues ? ` (${(secondesRendu / (rendues / fps)).toFixed(2)} s de calcul par seconde de vidéo)` : ''));

// --- Assemblage FFmpeg + audio
// Voix : si storyboard.voix.fichier existe, on la mixe. Sinon drone d'ambiance
// synthétisé (PAS une voix) — la vraie voix se pose à l'étape voix du SKILL.md.
const fichierVideo = join(nomSortie, 'video.mp4');
const voixChemin = sb.voix?.fichier ? resolve(dirname(resolve(cheminStoryboard)), sb.voix.fichier) : null;
const avecVoix = voixChemin && existsSync(voixChemin);
if (sb.voix?.fichier && !avecVoix) console.log(`⚠ Voix introuvable (${sb.voix.fichier}) : drone d'ambiance seul.`);
const drone = `sine=frequency=52:sample_rate=44100,volume=0.16`;
const bruit = `anoisesrc=color=brown:sample_rate=44100:amplitude=0.05,lowpass=f=320,volume=0.5`;
const cmd = ['-y', '-framerate', String(fps), '-i', join(dossierImages, 'image-%05d.png')];
if (avecVoix) cmd.push('-i', voixChemin);
cmd.push('-f', 'lavfi', '-i', drone, '-f', 'lavfi', '-i', bruit);
const idxDrone = avecVoix ? 2 : 1;
const filtre = avecVoix
  ? `[0:v]format=yuv420p[v];[1:a]volume=1.0[voix];[${idxDrone}:a][${idxDrone + 1}:a]amix=inputs=2[amb];[voix][amb]amix=inputs=2:duration=first,afade=t=out:st=${(duree - 0.8).toFixed(2)}:d=0.8[a]`
  : `[0:v]format=yuv420p[v];[${idxDrone}:a][${idxDrone + 1}:a]amix=inputs=2,afade=t=out:st=${(duree - 0.8).toFixed(2)}:d=0.8[a]`;
cmd.push('-filter_complex', filtre, '-map', '[v]', '-map', '[a]',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-r', String(fps),
  '-c:a', 'aac', '-b:a', '160k', '-t', duree.toFixed(3), '-movflags', '+faststart', fichierVideo);
const res = spawnSync('ffmpeg', cmd, { stdio: ['ignore', 'ignore', 'pipe'], encoding: 'utf8' });
if (res.status !== 0) {
  console.error('FFmpeg a échoué :\n', res.stderr.slice(-2500));
  process.exit(1);
}
console.log(`✓ Vidéo : ${fichierVideo} (${largeur}×${hauteur}, ${fps} fps, ${duree.toFixed(1)} s${avecVoix ? ', avec voix' : ', drone d\'ambiance sans voix'})`);
