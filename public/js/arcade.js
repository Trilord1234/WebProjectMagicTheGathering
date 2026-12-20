// =========================================================
// Console rétro (console portable) cachée dans la taverne.
// Elle tombe sur la table quand on tape le code Konami : ↑ ↑ ↓ ↓ ← → ← → B A
// Le code est gravé dans le bois de la table (voir engraving()).
// Un clic sur l'écran envoie l'événement "arcade:start" : doom-launcher.js l'écoute et lance Doom.
// =========================================================
import * as THREE from 'three';
import './doom-launcher.js';
import { makeSplash } from './arcade-art.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rand = (a, b) => a + Math.random() * (b - a);

export const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

// ----- Le code gravé dans la table -----
export function engraving() {
    const W = 1400, H = 190;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const slot = W / 10;
    const arrow = (cx, cy, dir, s) => {                           // flèche dessinée par le code
        g.save(); g.translate(cx, cy); g.rotate(dir);
        g.beginPath();
        g.moveTo(0, -s); g.lineTo(s * 0.9, -s * 0.05); g.lineTo(s * 0.32, -s * 0.05); g.lineTo(s * 0.32, s * 0.9);
        g.lineTo(-s * 0.32, s * 0.9); g.lineTo(-s * 0.32, -s * 0.05); g.lineTo(-s * 0.9, -s * 0.05); g.closePath();
        g.restore();
    };
    const dirs = [0, 0, Math.PI, Math.PI, -Math.PI / 2, Math.PI / 2, -Math.PI / 2, Math.PI / 2];
    const glyphs = [];
    for (let i = 0; i < 10; i++) { glyphs.push((fill) => {
        const cx = slot * i + slot / 2, cy = H / 2;
        if (i < 8) { arrow(cx, cy, dirs[i], 52); fill(); }
        else {                                                    // les touches B et A, dans un cercle
            g.beginPath(); g.arc(cx, cy, 58, 0, Math.PI * 2); fill();
            g.save(); g.font = 'bold 74px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
            g.fillText(i === 8 ? 'B' : 'A', cx, cy + 4); g.restore();
        }
    }); }
    // lumière sur le bord bas-droit, creux sombre au milieu : l'effet de gravure
    g.fillStyle = 'rgba(255,225,180,0.30)';
    g.save(); g.translate(2.2, 2.6); glyphs.forEach((d) => d(() => g.fill())); g.restore();
    g.fillStyle = 'rgba(14,6,2,0.88)'; g.strokeStyle = 'rgba(14,6,2,0.88)'; g.lineWidth = 7;
    glyphs.forEach((d) => d(() => { g.fill(); }));
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,0.18)';        // le bois "mange" un peu la gravure
    for (let i = 0; i < 900; i++) { g.fillRect(Math.random() * W, Math.random() * H, rand(1, 5), rand(1, 2)); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7 * H / W).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    mesh.name = 'Engraving'; mesh.raycast = () => {};
    return mesh;
}

// ----- L'écran (image dessinée par le code, mise à jour pendant que la télé est allumée) -----
// Bouton Quitter dessiné sur l'écran de jeu (coordonnées dans l'image de 640 x 360, dans la bande noire de gauche)
const QUIT_BTN = { x: 8, y: 8, w: 64, h: 24 };

function makeScreen() {
    const W = 256, H = 144;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const splash = makeSplash();                                   // ton image avec le filtre rétro (voir arcade-art.js)
    // pendant une partie, l'écran affiche le jeu : une image plus grande (le jeu fait 320 x 200 points), avec deux bandes noires sur les côtés (écran 4:3)
    const gc = document.createElement('canvas'); gc.width = 640; gc.height = 360;
    const gg = gc.getContext('2d');
    const gtex = new THREE.CanvasTexture(gc); gtex.colorSpace = THREE.SRGBColorSpace;
    const s = { c, g, tex, gtex, mode: 'off', t: 0, progress: 0, game: null, quitHover: false };
    s.drawGame = function () {
        gg.fillStyle = '#000'; gg.fillRect(0, 0, 640, 360);
        if (s.game) { gg.imageSmoothingEnabled = false; gg.drawImage(s.game, 80, 0, 480, 360); }
        gg.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < 360; y += 3) { gg.fillRect(0, y, 640, 1); }
        // le bouton pour quitter, dans la bande noire à gauche (un clic dessus est géré par gameClick() plus bas)
        const q = QUIT_BTN;
        gg.fillStyle = s.quitHover ? '#7a2418' : '#3a1410'; gg.fillRect(q.x, q.y, q.w, q.h);
        gg.strokeStyle = '#ff5a2a'; gg.lineWidth = 2; gg.strokeRect(q.x + 1, q.y + 1, q.w - 2, q.h - 2);
        gg.fillStyle = '#f4f1ea'; gg.font = 'bold 12px "Courier New", monospace'; gg.textAlign = 'center'; gg.textBaseline = 'middle';
        gg.fillText('QUITTER', q.x + q.w / 2, q.y + q.h / 2 + 1);
        gtex.needsUpdate = true;
    };
    s.draw = function () {
        const t = s.t;
        g.fillStyle = '#05080c'; g.fillRect(0, 0, W, H);
        if (s.mode === 'boot') {                                  // neige de télé qui s'allume
            const img = g.createImageData(W, H);
            for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255 * (1 - Math.min(1, t / 0.7)); img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
            g.putImageData(img, 0, 0);
        } else if (s.mode === 'splash' || s.mode === 'menu' || s.mode === 'loading') {
            g.textAlign = 'center'; g.textBaseline = 'middle';
            if (splash.ready) {                                    // ton image, déjà passée au filtre rétro, agrandie sans lissage
                g.imageSmoothingEnabled = false;
                g.drawImage(splash, 0, 0, W, H);
                g.font = 'bold 16px "Courier New", monospace';
                if (s.mode === 'menu' && Math.floor(t * 2) % 2 === 0) {
                    g.fillStyle = 'rgba(10,3,3,.78)'; g.fillRect(62, 109, 132, 22);
                    g.fillStyle = '#9fe6ff'; g.fillText('PRESS START', W / 2, 120);
                }
                if (s.mode === 'loading') {
                    g.fillStyle = 'rgba(10,3,3,.82)'; g.fillRect(40, 94, W - 80, 40);
                    g.fillStyle = '#9fe6ff'; g.fillText('LOADING...', W / 2, 104);
                    g.strokeStyle = '#9fe6ff'; g.lineWidth = 2; g.strokeRect(52, 116, W - 104, 12);
                    g.fillStyle = '#9fe6ff'; g.fillRect(55, 119, (W - 110) * s.progress, 6);
                }
            } else {                                               // pas d'image : l'ancien décor "RETRO ARCADE"
                const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#10243a'); gr.addColorStop(1, '#06101b');
                g.fillStyle = gr; g.fillRect(0, 0, W, H);
                g.fillStyle = 'rgba(80,170,255,.12)';              // grille qui défile
                for (let y = (t * 20) % 16; y < H; y += 16) { g.fillRect(0, y, W, 1); }
                for (let x = 0; x < W; x += 16) { g.fillRect(x, 0, 1, H); }
                g.fillStyle = '#ff5a2a'; g.font = 'bold 34px "Courier New", monospace';
                g.fillText('RETRO', W / 2, 34);
                g.fillStyle = '#ffd24a'; g.font = 'bold 22px "Courier New", monospace';
                g.fillText('ARCADE', W / 2, 62);
                g.fillStyle = '#9fe6ff'; g.font = 'bold 18px "Courier New", monospace';
                if (s.mode === 'menu') { if (Math.floor(t * 2) % 2 === 0) { g.fillText('PRESS START', W / 2, 108); } }
                if (s.mode === 'loading') {
                    g.fillText('LOADING...', W / 2, 90);
                    g.strokeStyle = '#9fe6ff'; g.lineWidth = 2; g.strokeRect(48, 104, W - 96, 14);
                    g.fillStyle = '#9fe6ff'; g.fillRect(51, 107, (W - 102) * s.progress, 8);
                }
            }
        }
        // lignes de balayage + vignette
        g.fillStyle = 'rgba(0,0,0,.22)'; for (let y = 0; y < H; y += 3) { g.fillRect(0, y, W, 1); }
        const v = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.85);
        v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)');
        g.fillStyle = v; g.fillRect(0, 0, W, H);
        tex.needsUpdate = true;
    };
    s.draw();
    return s;
}

const dustTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(210,190,160,.7)'); gr.addColorStop(1, 'rgba(210,190,160,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
})();

export function createArcade({ scene, camera, loader }) {
    const group = new THREE.Group(); group.name = 'Arcade';

    // --- la console portable : modèle 3D public/models/console.glb (posée à plat sur la table) ---
    // Le fichier contient le corps, les boutons, le cadre de l'écran, une vitre, une LED ("Led") et un écran ("Screen").
    // L'image de l'écran est dessinée par le code : on la colle sur le mesh "Screen" dès que le modèle est chargé.
    const screen = makeScreen();
    let led = { material: { color: { set() {} } } };
    let screenMesh = null;                 // remplacé par la vraie LED après le chargement
    loader.load('public/models/console.glb', (gltf) => {
        const model = gltf.scene;
        model.traverse((o) => {
            if (!o.isMesh) { return; }
            o.castShadow = true; o.receiveShadow = true;
            if (o.name === 'Screen') { o.material = new THREE.MeshBasicMaterial({ map: screen.tex, toneMapped: false }); screenMesh = o; }
            if (o.name === 'Glass') { o.raycast = () => {}; }
            if (o.name === 'Led') { led = o; o.material = o.material.clone(); }
        });
        group.add(model);
    }, undefined, () => { /* modèle introuvable : la console n'apparaîtra simplement pas */ });

    // Lumière bleutée de l'écran (créée tout de suite avec une intensité de 0 : en ajouter une plus tard ferait saccader)
    const glow = new THREE.PointLight(0x6fb4ff, 0, 4, 2);
    glow.position.set(0, 0.7, 0); group.add(glow);

    group.visible = false;
    group.position.set(3.8, 0, 1.25);
    group.rotation.y = -0.3;
    group.scale.setScalar(0.95);
    scene.add(group);

    // ----- états -----
    const S = { phase: 'hidden', t: 0, vy: 0, bounces: 0, y: 0, dust: [] };
    const REST_Y = 0;

    function puff(x, z) {
        for (let i = 0; i < 9; i++) {
            const m = new THREE.SpriteMaterial({ map: dustTex, transparent: true, depthWrite: false, opacity: 0.8 });
            const sp = new THREE.Sprite(m);
            sp.position.set(x + rand(-0.9, 0.9), 0.1, z + rand(-0.7, 0.7)); scene.add(sp);
            S.dust.push({ sp, vx: rand(-0.7, 0.7), vz: rand(-0.4, 0.8), age: 0, life: rand(0.7, 1.1), size: rand(0.5, 0.9) });
        }
    }

    function toggle() {
        if (S.phase === 'hidden' || S.phase === 'leaving') {
            S.phase = 'falling'; S.t = 0; S.y = 7; S.vy = 0; S.bounces = 0; group.visible = true;
            screen.mode = 'splash'; screen.draw(); glow.intensity = 0; led.material.color.set(0x1b3a1b);
        } else if (S.phase === 'on' || S.phase === 'falling') {
            if (screen.game) { document.dispatchEvent(new CustomEvent('arcade:quit')); }
            S.phase = 'leaving'; S.t = 0; S.vy = 0; screen.game = null; useScreenTexture(); screen.mode = 'off'; screen.draw(); glow.intensity = 0;
        }
    }

    function useScreenTexture() { if (screenMesh) { screenMesh.material.map = screen.tex; } }
    // Le jeu (voir doom-launcher.js) donne son image : elle remplace celle de la console tant que la partie dure
    document.addEventListener('arcade:screen', (e) => {
        if (S.phase !== 'on') { return; }
        screen.game = e.detail.canvas; screen.mode = 'game';
        if (screenMesh) { screenMesh.material.map = screen.gtex; }
    });
    document.addEventListener('arcade:stop', () => {
        screen.game = null; useScreenTexture();
        if (S.phase === 'on') { screen.mode = 'menu'; screen.t = 0; }
    });

    // Position de la caméra pour voir l'écran en grand (utilisée par scene.js pendant une partie)
    const camTarget = new THREE.Vector3(), camSpot = new THREE.Vector3();
    function camPos(aspect) {
        const back = aspect < 1.2 ? 1.9 : 1;                          // sur un écran étroit on recule pour que tout rentre
        return camSpot.set(0, 0.144 + 0.95 * back, -0.02 + 0.62 * back).applyMatrix4(group.matrixWorld);
    }
    function camLook() { return camTarget.set(0, 0.144, -0.02).applyMatrix4(group.matrixWorld); }
    const playing = () => S.phase === 'on' && (screen.mode === 'loading' || screen.mode === 'game');

    // Le bouton Quitter de l'écran : on regarde où le rayon touche l'écran (coordonnées uv de 0 à 1)
    function overQuit(ray) {
        if (!screenMesh || screen.mode !== 'game') { return false; }
        const hit = ray.intersectObject(screenMesh, false)[0];
        if (!hit || !hit.uv) { return false; }
        const x = hit.uv.x * 640, y = (1 - hit.uv.y) * 360;
        return x >= QUIT_BTN.x && x <= QUIT_BTN.x + QUIT_BTN.w && y >= QUIT_BTN.y && y <= QUIT_BTN.y + QUIT_BTN.h;
    }
    function gameClick(ray) { if (overQuit(ray)) { document.dispatchEvent(new CustomEvent('arcade:quit')); } }

    function click(event, ray) {
        if (!group.visible || S.phase !== 'on') { return false; }
        const hit = ray.intersectObject(group, true)[0];
        if (!hit) { return false; }
        if (screen.mode === 'menu') { group.updateMatrixWorld(true); screen.mode = 'loading'; screen.progress = 0; screen.t = 0; document.dispatchEvent(new CustomEvent('arcade:start')); }
        return true;
    }

    function update(dt) {
        screen.t += dt;
        // poussière
        for (let i = S.dust.length - 1; i >= 0; i--) {
            const d = S.dust[i]; d.age += dt; const u = d.age / d.life;
            if (u >= 1) { scene.remove(d.sp); d.sp.material.dispose(); S.dust.splice(i, 1); continue; }
            d.sp.position.x += d.vx * dt; d.sp.position.z += d.vz * dt; d.sp.position.y += 0.25 * dt;
            d.sp.scale.setScalar(d.size * (0.6 + u)); d.sp.material.opacity = (1 - u) * 0.7;
        }
        if (S.phase === 'falling') {
            if (screen.mode === 'splash') { screen.draw(); }
            S.vy -= 22 * dt; S.y += S.vy * dt;
            if (S.y <= REST_Y) {
                S.y = REST_Y;
                if (S.bounces < 3 && Math.abs(S.vy) > 1.2) { S.vy = -S.vy * 0.32; S.bounces++; puff(group.position.x, group.position.z); }
                else { S.vy = 0; S.phase = 'on'; S.t = 0; screen.mode = 'boot'; screen.t = 0; led.material.color.set(0x3dff5a); }
            }
            group.position.y = S.y;
            group.rotation.z = Math.sin(S.t * 14) * 0.02 * Math.max(0, 1 - S.t);
            S.t += dt;
        } else if (S.phase === 'leaving') {
            S.t += dt; S.vy += 16 * dt; S.y += S.vy * dt * (S.t > 0.2 ? 1 : -0.35);   // petit recul vers le bas, puis il repart en l'air
            group.position.y = S.y;
            if (S.y > 9) { group.visible = false; S.phase = 'hidden'; S.y = 0; }
        } else if (S.phase === 'on') {
            if (screen.mode === 'boot' && screen.t > 0.8) { screen.mode = 'menu'; screen.t = 0; glow.intensity = 2.4; }
            if (screen.mode === 'loading') { screen.progress = Math.min(0.95, screen.progress + dt / 4); }      // la barre attend que le jeu soit prêt
                        if (screen.mode === 'game') { screen.drawGame(); } else if (screen.mode !== 'off') { screen.draw(); }
            glow.intensity = screen.mode === 'boot' ? 4 * Math.random() : 2.4 + Math.sin(screen.t * 20) * 0.1;
        }
    }

    return { group, toggle, click, update, camPos, camLook, get playing() { return playing(); }, hover: (ray) => { if (playing()) { screen.quitHover = overQuit(ray); return screen.quitHover; } return group.visible && S.phase === 'on' && ray.intersectObject(group, true).length > 0; }, gameClick, get visible() { return group.visible; } };
}
