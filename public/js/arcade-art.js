// =========================================================
// Image de l'écran de la console : ton fichier public/img/doom-splash.png avec un filtre rétro
// (basse résolution, peu de couleurs, trame). S'il n'existe pas, l'écran garde son ancien décor "RETRO ARCADE" (voir arcade.js).
// =========================================================
// ---------- Ton image + le filtre rétro ----------
// Le fichier à placer dans le projet.
const IMAGE_URL = 'public/img/doom-splash.png';
const GW = 192, GH = 108;                                       // la grille de gros pixels (16:9, comme l'écran)
const LEVELS = 5;                                               // nombre de niveaux par couleur : peu de couleurs, comme sur une vieille console
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];   // trame 4 x 4 : donne l'effet "tramé"

function retroFilter(img, small) {
    small.width = GW; small.height = GH;
    const g = small.getContext('2d', { willReadFrequently: true });
    // on garde la partie centrale de l'image (cadrage 16:9) en décalant un peu vers la gauche pour garder le logo
    const sh = img.naturalHeight, sw = Math.min(img.naturalWidth, Math.round(sh * 16 / 9));
    const sx = Math.round((img.naturalWidth - sw) * 0.25);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(img, sx, 0, sw, sh, 0, 0, GW, GH);
    const data = g.getImageData(0, 0, GW, GH);
    const d = data.data;
    for (let y = 0; y < GH; y++) {
        for (let x = 0; x < GW; x++) {
            const i = (y * GW + x) * 4;
            const th = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) / (LEVELS - 1);       // seuil de la trame pour ce pixel
            for (let c = 0; c < 3; c++) {
                let v = d[i + c] / 255;
                v = (v - 0.5) * 1.12 + 0.5;                                               // un peu plus de contraste
                v = Math.min(1, Math.max(0, v + th));
                d[i + c] = Math.round(Math.round(v * (LEVELS - 1)) / (LEVELS - 1) * 255);
            }
        }
    }
    g.putImageData(data, 0, 0);
}

// Renvoie le canvas de l'image de l'écran. small.ready passe à true quand ton image est chargée (sinon elle reste à false).
export function makeSplash() {
    const small = document.createElement('canvas');
    small.ready = false;
    const img = new Image();
    img.onload = () => { try { retroFilter(img, small); small.ready = true; } catch (e) { /* on garde l'ancien décor */ } };
    img.src = IMAGE_URL;
    return small;
}
