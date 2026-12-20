// =========================================================
// Image of the screen of the console: your file public/img/doom-splash.png with a retro filter
// (low resolution, few colors, dithering). If it does not exist, the screen keeps its old "RETRO ARCADE" decor (see arcade.js).
// =========================================================
// ---------- Your image + the retro filter ----------
// The file to put in the project.
const IMAGE_URL = 'public/img/doom-splash.png';
const GW = 192, GH = 108;                                       // the grid of big pixels (16:9, like the screen)
const LEVELS = 5;                                               // number of levels per color: few colors, like on an old console
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];   // 4 x 4 dithering pattern: gives the "dotted" effect

function retroFilter(img, small) {
    small.width = GW; small.height = GH;
    const g = small.getContext('2d', { willReadFrequently: true });
    // the central part of the image is kept (16:9 framing), shifted a little to the left to keep the logo
    const sh = img.naturalHeight, sw = Math.min(img.naturalWidth, Math.round(sh * 16 / 9));
    const sx = Math.round((img.naturalWidth - sw) * 0.25);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(img, sx, 0, sw, sh, 0, 0, GW, GH);
    const data = g.getImageData(0, 0, GW, GH);
    const d = data.data;
    for (let y = 0; y < GH; y++) {
        for (let x = 0; x < GW; x++) {
            const i = (y * GW + x) * 4;
            const th = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) / (LEVELS - 1);       // dithering threshold for this pixel
            for (let c = 0; c < 3; c++) {
                let v = d[i + c] / 255;
                v = (v - 0.5) * 1.12 + 0.5;                                               // a little more contrast
                v = Math.min(1, Math.max(0, v + th));
                d[i + c] = Math.round(Math.round(v * (LEVELS - 1)) / (LEVELS - 1) * 255);
            }
        }
    }
    g.putImageData(data, 0, 0);
}

// Returns the canvas of the image of the screen. small.ready becomes true when your image is loaded (otherwise it stays false).
export function makeSplash() {
    const small = document.createElement('canvas');
    small.ready = false;
    const img = new Image();
    img.onload = () => { try { retroFilter(img, small); small.ready = true; } catch (e) { /* the old decor is kept */ } };
    img.src = IMAGE_URL;
    return small;
}
