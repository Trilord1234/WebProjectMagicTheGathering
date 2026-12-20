// =========================================================
// Page "Connexion" en construction : trois chats en casque de chantier.
// - Dr Purrfect montre le plan de la future page de connexion
// - Kevin cloue une planche sur le poteau de droite (étincelles à chaque coup)
// - Monsieur Moustache creuse un tas de terre à la pelle
// Les girophares clignotent, et un clic sur un chat le fait sauter.
// Modèles : public/models/kevin.glb, dr_purrfect.glb, monsieur_moustache.glb
// =========================================================
import * as THREE from 'three';
import { GLTFLoader } from './jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from './jsm/environments/RoomEnvironment.js';

const canvas = document.getElementById('construction-scene');

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - (1 - t) * (1 - t);
const rand = (a, b) => a + Math.random() * (b - a);

// Valeur animée à partir de points clés [[temps, valeur], ...] avec des transitions douces
function keys(u, points) {
    for (let i = 1; i < points.length; i++) {
        if (u <= points[i][0]) {
            const [t0, v0] = points[i - 1];
            const [t1, v1] = points[i];
            return lerp(v0, v1, ease(clamp((u - t0) / (t1 - t0), 0, 1)));
        }
    }
    return points[points.length - 1][1];
}

function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return [c, c.getContext('2d')];
}

function toTexture(c, repeatX = 1, repeatY = 1) {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    return t;
}

// ---------- Textures dessinées au canvas ----------

// Planches de bois (sol, mur, caisse)
function plankTexture(dark = 1) {
    const [c, g] = makeCanvas(256, 256);
    g.fillStyle = '#5b3a1f'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5; i++) {
        const x = i * 51.2;
        g.fillStyle = `hsl(28, ${32 + Math.random() * 10}%, ${(22 + Math.random() * 8) * dark}%)`;
        g.fillRect(x + 1.5, 0, 48, 256);
        g.strokeStyle = 'rgba(20,10,4,.35)'; g.lineWidth = 1;
        for (let k = 0; k < 14; k++) {
            g.beginPath();
            const gx = x + 4 + Math.random() * 42;
            g.moveTo(gx, 0); g.bezierCurveTo(gx + 6, 80, gx - 6, 170, gx + 2, 256); g.stroke();
        }
        g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x - 0.5, 0, 3, 256);
    }
    return c;
}

// Bandes en diagonale (bordure du panneau, barrières)
function drawStripes(g, x, y, w, h, colorA, colorB, size) {
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = colorA; g.fillRect(x, y, w, h);
    g.fillStyle = colorB;
    for (let i = -h; i < w + h; i += size * 2) {
        g.beginPath();
        g.moveTo(x + i, y + h); g.lineTo(x + i + size, y + h);
        g.lineTo(x + i + size + h, y); g.lineTo(x + i + h, y);
        g.closePath(); g.fill();
    }
    g.restore();
}

// Écrit un texte centré et réduit sa taille s'il dépasse la largeur disponible
function fitText(g, text, x, y, maxWidth, size, fontTemplate) {
    g.font = fontTemplate.replace('{size}', size);
    const width = g.measureText(text).width;
    if (width > maxWidth) {
        g.font = fontTemplate.replace('{size}', Math.floor(size * maxWidth / width));
    }
    g.fillText(text, x, y);
}

function signTexture() {
    const [c, g] = makeCanvas(1024, 352);
    drawStripes(g, 0, 0, 1024, 352, '#f2c200', '#1a1a1a', 34);
    g.fillStyle = '#f2c200'; g.fillRect(34, 34, 956, 284);
    g.strokeStyle = '#1a1a1a'; g.lineWidth = 8; g.strokeRect(34, 34, 956, 284);
    g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, 'EN CONSTRUCTION', 512, 132, 880, 124, "900 {size}px Impact, 'Arial Black', sans-serif");
    g.fillStyle = '#3a2a00';
    fitText(g, "L'authentification arrive bientôt", 512, 238, 840, 58, "italic 700 {size}px Georgia, serif");
    // quelques éraflures pour faire vieux panneau
    g.strokeStyle = 'rgba(60,40,0,.25)'; g.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
        const x = rand(40, 980), y = rand(40, 310);
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + rand(-40, 40), y + rand(-12, 12)); g.stroke();
    }
    return c;
}

function barrierTexture() {
    const [c, g] = makeCanvas(512, 128);
    drawStripes(g, 0, 0, 512, 128, '#f4f1ea', '#d8221b', 32);
    g.fillStyle = '#f4f1ea'; g.fillRect(40, 30, 432, 68);
    g.strokeStyle = '#222'; g.lineWidth = 4; g.strokeRect(40, 30, 432, 68);
    g.fillStyle = '#222'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, 'CHANTIER INTERDIT (sauf aux chats)', 256, 66, 400, 34, "bold {size}px Georgia, serif");
    g.strokeStyle = '#222'; g.lineWidth = 6; g.strokeRect(0, 0, 512, 128);
    return c;
}

// Le plan : une maquette du futur formulaire de connexion (avec des mots de passe qui ne passent pas)
function blueprintTexture() {
    const [c, g] = makeCanvas(512, 384);
    g.fillStyle = '#1c4f93'; g.fillRect(0, 0, 512, 384);
    g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1;
    for (let x = 0; x <= 512; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 384); g.stroke(); }
    for (let y = 0; y <= 384; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
    g.strokeStyle = '#e8f1ff'; g.fillStyle = '#e8f1ff'; g.lineWidth = 5;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 46px Georgia, serif';
    g.fillText('PLAN : CONNEXION', 256, 48);
    g.textAlign = 'left'; g.font = 'bold 40px Georgia, serif';
    const rows = [['mdp : 1234', false], ['mdp : password', false], ['mdp : miaou', true]];
    rows.forEach(([text, ok], i) => {
        const y = 128 + i * 66;
        g.fillStyle = '#e8f1ff'; g.fillText(text, 40, y);
        g.strokeStyle = ok ? '#9dffb0' : '#ff9d9d'; g.lineWidth = 8;
        g.beginPath();
        if (ok) { g.moveTo(420, y); g.lineTo(445, y + 22); g.lineTo(488, y - 24); }
        else { g.moveTo(425, y - 22); g.lineTo(480, y + 22); g.moveTo(480, y - 22); g.lineTo(425, y + 22); }
        g.stroke();
    });
    g.strokeStyle = '#e8f1ff'; g.lineWidth = 5; g.strokeRect(96, 316, 320, 54);
    g.textAlign = 'center'; g.fillStyle = '#e8f1ff'; g.font = 'bold 34px Georgia, serif';
    g.fillText('Entrer (bientôt)', 256, 344);
    return c;
}

// Le compteur "jours sans accident" : on le redessine à chaque changement
function drawCounter(g, days, flash) {
    g.fillStyle = '#1b1b1b'; g.fillRect(0, 0, 256, 192);
    g.strokeStyle = '#f2c200'; g.lineWidth = 8; g.strokeRect(6, 6, 244, 180);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#f4f1ea'; g.font = 'bold 22px Georgia, serif';
    g.fillText(days > 1 ? 'SECONDES SANS' : 'SECONDE SANS', 128, 36);
    g.fillText('ACCIDENT', 128, 64);
    g.fillStyle = flash ? '#ff4d3d' : '#7dff8a';
    g.font = "900 82px 'Arial Black', Impact, sans-serif";
    g.fillText(String(days), 128, 128);
    g.fillStyle = '#9a9a9a'; g.font = '18px Georgia, serif';
    g.fillText('(record : 31)', 128, 170);
}

let cachedDust = null;
function dustTexture() {
    if (cachedDust) { return cachedDust; }
    const [c, g] = makeCanvas(64, 64);
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    cachedDust = new THREE.CanvasTexture(c); cachedDust.colorSpace = THREE.SRGBColorSpace;
    return cachedDust;
}

// ---------- Les objets du décor ----------

const wood = (color = 0x6b4526) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
const metal = (color = 0x8d8f94) => new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.8 });

function shadowed(mesh) {
    mesh.castShadow = true; mesh.receiveShadow = true;
    return mesh;
}

// Casque de chantier : coque, bande réfléchissante, visière, nervures.
// Il se pose sur la tête du chat (repère local de la tête).
function makeHardHat(color) {
    const hat = new THREE.Group(); hat.name = 'HardHat';
    const plastic = new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.05 });
    const R = 0.58;
    const dome = new THREE.Group(); dome.scale.set(1, 0.84, 1.08); hat.add(dome);
    dome.add(shadowed(new THREE.Mesh(new THREE.SphereGeometry(R, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), plastic)));
    // trois nervures qui passent par-dessus le casque, de l'avant vers l'arrière
    for (const x of [-0.24, 0, 0.24]) {
        const r = Math.sqrt(R * R - x * x) + 0.005;
        const rib = new THREE.Mesh(new THREE.TorusGeometry(r, 0.028, 8, 32, Math.PI), plastic);
        rib.rotation.y = Math.PI / 2; rib.position.x = x;
        dome.add(shadowed(rib));
    }
    // bande réfléchissante autour de la coque
    const band = new THREE.Mesh(new THREE.TorusGeometry(Math.sqrt(R * R - 0.15 * 0.15) + 0.006, 0.022, 8, 48),
        new THREE.MeshStandardMaterial({ color: 0xe8e8e8, roughness: 0.2, metalness: 0.7 }));
    band.rotation.x = Math.PI / 2; band.position.y = 0.15; dome.add(band);
    // bord tout autour et visière à l'avant
    const rim = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 48), plastic));
    rim.position.y = 0.01; hat.add(rim);
    const visor = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.045, 32, 1, false, -Math.PI / 2, Math.PI), plastic));
    visor.scale.z = 1.45; visor.position.y = 0.01; hat.add(visor);
    return hat;
}

function makeCone() {
    const cone = new THREE.Group();
    const orange = new THREE.MeshStandardMaterial({ color: 0xf26a10, roughness: 0.5 });
    const white = new THREE.MeshStandardMaterial({ color: 0xf5f2ea, roughness: 0.5 });
    const base = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.62), new THREE.MeshStandardMaterial({ color: 0x1f1f22, roughness: 0.7 })));
    base.position.y = 0.025; cone.add(base);
    const body = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.27, 0.9, 24), orange));
    body.position.y = 0.5; cone.add(body);
    const band = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.139, 0.19, 0.2, 24), white));
    band.scale.set(1.04, 1, 1.04); band.position.y = 0.5; cone.add(band);
    return cone;
}

function makeBarrier(tex) {
    const g = new THREE.Group();
    const boardMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
    const board = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.47, 0.06), boardMat));
    board.position.y = 0.85; g.add(board);
    for (const x of [-0.8, 0.8]) {
        const leg = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), wood(0x4f3320)));
        leg.position.set(x, 0.45, 0); g.add(leg);
        const foot = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.5), wood(0x4f3320)));
        foot.position.set(x, 0.035, 0); g.add(foot);
    }
    return g;
}

// Girophare : dôme orange qui clignote, avec sa lumière et son halo
function makeBeacon() {
    const g = new THREE.Group();
    const foot = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.12, 24), new THREE.MeshStandardMaterial({ color: 0x222226, roughness: 0.6 })));
    g.add(foot);
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xff7a00, emissive: 0xff6a00, emissiveIntensity: 0, roughness: 0.25, transparent: true, opacity: 0.95 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), bulbMat);
    bulb.position.y = 0.06; g.add(bulb);
    const light = new THREE.PointLight(0xff8a20, 0, 12, 1.5);
    light.position.y = 0.4; g.add(light);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTexture(), color: 0xff9a30, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.setScalar(1.9); halo.position.y = 0.3; g.add(halo);
    return { group: g, bulbMat, light, halo };
}

function makeHammer() {
    const g = new THREE.Group();
    const steel = metal(0x9ea2a9);
    const rubber = new THREE.MeshStandardMaterial({ color: 0xc8321e, roughness: 0.8 });
    // manche en bois, avec une poignée en caoutchouc rouge et un petit bouchon au bout
    const handle = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.74, 14), wood(0xb07a3c)));
    handle.rotation.x = Math.PI / 2; handle.position.z = 0.2; g.add(handle);
    const grip = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 14), rubber));
    grip.rotation.x = Math.PI / 2; grip.position.z = -0.03; g.add(grip);
    const cap = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), rubber));
    cap.position.z = -0.18; g.add(cap);
    // tête : bloc central, face de frappe ronde d'un côté, panne fendue (la griffe) de l'autre
    const head = new THREE.Group(); head.name = 'HammerHead'; head.position.z = 0.6; g.add(head);
    const block = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.13), steel)); head.add(block);
    const face = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.1, 16), steel));
    face.rotation.z = Math.PI / 2; face.position.x = 0.13; head.add(face);
    const claw = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 10), steel));
    claw.rotation.z = Math.PI / 2; claw.position.x = -0.18; claw.scale.set(1, 1, 0.55); head.add(claw);
    const band = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.025, 12), metal(0x5d6066)));
    band.rotation.x = Math.PI / 2; band.position.z = 0.5; g.add(band);
    return g;
}

// Marteau piqueur : le bas touche le sol (y = 0), la poignée est à environ 0,9
function makeJackhammer() {
    const g = new THREE.Group();
    const yellow = new THREE.MeshStandardMaterial({ color: 0xf2b705, roughness: 0.45, metalness: 0.2 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.5, metalness: 0.6 });
    const bit = new THREE.Group(); bit.name = 'Bit';
    const chisel = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.02, 0.5, 10), metal(0xb8bcc4)));
    chisel.position.y = 0.25; bit.add(chisel);
    g.add(bit);
    const lower = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.16, 14), dark));
    lower.position.y = 0.52; g.add(lower);
    const motor = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 18), yellow));
    motor.position.y = 0.76; g.add(motor);
    const cap = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), yellow));
    cap.position.y = 0.93; g.add(cap);
    const bar = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.62, 10), dark));
    bar.rotation.z = Math.PI / 2; bar.position.y = 0.98; g.add(bar);
    for (const x of [-0.31, 0.31]) {
        const grip = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 10), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 })));
        grip.rotation.z = Math.PI / 2; grip.position.set(x, 0.98, 0); g.add(grip);
    }
    return g;
}

// Les trois objets que Kevin essaie de jongler
function makeJuggleItems() {
    const brick = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.15), new THREE.MeshStandardMaterial({ color: 0x9b4a35, roughness: 0.9 })));
    const ball = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshStandardMaterial({ color: 0xd8221b, roughness: 0.4 })));
    const tin = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 14), metal(0xc9ccd1)));
    return [brick, ball, tin];
}

function makeBucket() {
    const g = new THREE.Group();
    const body = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.42, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.4, metalness: 0.7, side: THREE.DoubleSide })));
    body.position.y = 0.21; g.add(body);
    const sand = new THREE.Mesh(new THREE.CircleGeometry(0.28, 20).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb59a6a, roughness: 1 }));
    sand.position.y = 0.34; g.add(sand);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 6, 20, Math.PI), metal());
    handle.position.y = 0.42; g.add(handle);
    return g;
}

function makeBricks() {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0x9b4a35, roughness: 0.9 });
    for (let row = 0; row < 4; row++) {
        for (let i = 0; i < 4 - row; i++) {
            const brick = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.26), mat));
            brick.position.set((i - (3 - row) / 2) * 0.53, 0.1 + row * 0.205, 0);
            brick.rotation.y = rand(-0.05, 0.05);
            g.add(brick);
        }
    }
    return g;
}

function makeMug() {
    const g = new THREE.Group();
    const white = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.35 });
    const cup = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.26, 20), white));
    cup.position.y = 0.13; g.add(cup);
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.135, 20).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2b1a10, roughness: 0.3 }));
    coffee.position.y = 0.255; g.add(coffee);
    const ear = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 8, 14, Math.PI * 1.2), white));
    ear.rotation.z = -Math.PI * 0.6; ear.position.set(0.16, 0.13, 0); g.add(ear);
    return g;
}

// Lanterne accrochée au mur, qui éclaire un coin de la scène
function makeLantern() {
    const g = new THREE.Group();
    const iron = new THREE.MeshStandardMaterial({ color: 0x1b1a19, roughness: 0.5, metalness: 0.6 });
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.7), iron);
    arm.position.z = 0.35; g.add(arm);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.36, 12),
        new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffa545, emissiveIntensity: 2.2, roughness: 0.3 }));
    glass.position.set(0, -0.25, 0.7); g.add(glass);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.14, 12), iron);
    cap.position.set(0, -0.0, 0.7); g.add(cap);
    const light = new THREE.PointLight(0xffa040, 28, 14, 1.4);
    light.position.set(0, -0.25, 0.9); g.add(light);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTexture(), color: 0xffb060, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.setScalar(1.6); halo.position.set(0, -0.25, 0.7); g.add(halo);
    return g;
}

// ---------- Petits effets : étincelles, poussière, vapeur ----------

function createParticles(max, blending, size, opacity = 1) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(max * 3).fill(-100);
    const col = new Float32Array(max * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size, vertexColors: true, transparent: true, opacity, depthWrite: false, blending, map: dustTexture(), sizeAttenuation: true });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    const vel = new Float32Array(max * 3);
    const life = new Float32Array(max);
    let next = 0;
    const tmp = new THREE.Color();
    return {
        points,
        emit(x, y, z, vx, vy, vz, color, seconds) {
            const i = next; next = (next + 1) % max;
            pos.set([x, y, z], i * 3); vel.set([vx, vy, vz], i * 3); life[i] = seconds;
            tmp.set(color); col.set([tmp.r, tmp.g, tmp.b], i * 3);
        },
        update(dt, gravity, bounce = true) {
            for (let i = 0; i < max; i++) {
                if (life[i] <= 0) { continue; }
                life[i] -= dt;
                if (life[i] <= 0) { pos[i * 3 + 1] = -100; continue; }
                vel[i * 3 + 1] -= gravity * dt;
                pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
                if (bounce && pos[i * 3 + 1] < 0.02) { pos[i * 3 + 1] = 0.02; vel[i * 3 + 1] *= -0.3; vel[i * 3] *= 0.6; vel[i * 3 + 2] *= 0.6; }
            }
            geo.attributes.position.needsUpdate = true;
            geo.attributes.color.needsUpdate = true;
        }
    };
}

// ---------- Les chats ----------

const FILES = ['kevin', 'dr_purrfect', 'monsieur_moustache'];

// Découpe un chat en pièces articulées (bras, jambes, tête), comme sur la table de la taverne
function rigCat(gltf, name) {
    const root = gltf.scene.getObjectByName('Cat') || gltf.scene;
    const group = new THREE.Group(); group.name = name;
    const body = new THREE.Group();
    group.add(body); body.add(root);
    const joint = (partName, x, y, z) => {
        const part = root.getObjectByName(partName);
        const pivot = new THREE.Group(); pivot.position.set(x, y, z);
        root.add(pivot); pivot.add(part); part.position.set(-x, -y, -z);
        return pivot;
    };
    const cat = {
        name, group, body, root,
        legL: joint('Cat_LegL', -0.17, 0.4, 0.05), legR: joint('Cat_LegR', 0.17, 0.4, 0.05),
        armL: joint('Cat_ArmL', -0.32, 1.02, 0.05), armR: joint('Cat_ArmR', 0.32, 1.02, 0.05),
        head: root.getObjectByName('Cat_Head'),
        hop: 0, jolt: 0, bubble: null, bubbleUntil: 0
    };
    cat.head.userData.baseRot = cat.head.rotation.clone();
    root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return cat;
}

function wearHardHat(cat, color) {
    // le chapeau de paille de Kevin laisse la place au casque
    for (const n of ['Hat', 'Hat_Strap']) {
        const old = cat.head.getObjectByName(n);
        if (old) { old.visible = false; }
    }
    const hat = makeHardHat(color);
    hat.position.set(0, 0.31, -0.02);
    hat.rotation.x = -0.06;
    cat.head.add(hat);
    cat.hat = hat;
}

// ---------- Le scénario (une boucle dure LOOP secondes) ----------
// Tout est calculé à partir du temps de la boucle : la même seconde donne toujours la même image.

const LOOP = 45;
const BLACK_LINES = [
    'Reprise des travaux…',
    'Rapport d\'incident n° 47 : Kevin.',
    'Le chantier reprend. Kevin a promis d\'être sérieux.',
    'Merci de votre patience. Les chats s\'occupent de tout.',
    'Un accident est un accident. Deux, c\'est Kevin.'
];

// Lieux importants, en (x, z)
const K_HOME = [3.85, 0], K_BSTAND = [3.85, 1.7], BUCKET_AT = [3.0, 1.7];
const K_CSTAND = [2.85, 2.8], CONE_AT = [2.0, 2.8], K_JUGGLE = [3.7, 0.8];
const M_HOME = [-3.4, 0.9], D_HOME = [0.1, 2.5];
const POST_X = 2.6;
const K_LAND = [3.95, 1.5], K_FLIGHT = 1.25;                       // Kevin projeté par l'explosion
const DOC_FLEE = [[0.4, 2.5], [1.3, 3.1], [0.3, 3.2], [1.3, 2.8], [2.0, 2.3]];
const DOC_DIVE_TO = [3.15, 2.6];
const JACK_POINTS = [[-2.78, 0.9], [-0.5, 1.3], [1.2, 1.1], [2.3, 0.25]];
const CONE_LAUNCH = [1.4, 4.75];

// Horaire (en secondes)
const T = {
    stretch: [4.2, 8.0],                         // Moustache fait une pause
    kStop: 8.6, kBelt: 9.3,                      // Kevin range son marteau
    kWalkB: [9.3, 10.9], kTurnB: [10.9, 11.3], kGrabB: [11.3, 12.4],
    kWalkC: [12.4, 13.4], kTurnC: [13.4, 13.8], kGrabC: [13.8, 14.8],
    kWalkJ: [14.8, 16.8], kTurnJ: [16.8, 17.3],
    toss: 17.4, juggle: 18.6, throw: 24.15, flight: 1.45
};
T.hit = T.throw + T.flight;                      // le seau tombe sur Moustache
T.jackGo = T.hit + 1.3;                          // le marteau piqueur se met à sauter
T.ram = T.hit + 4.2;                             // il percute le poteau et explose
T.flee = T.ram - 1.25;                           // Dr Purrfect jette son plan et s'enfuit
T.fall0 = T.ram + 0.2;                           // le panneau tombe
T.fallDur = 1.1;
T.slam = T.fall0 + T.fallDur * 0.966;            // il s'écrase : le plot saute
T.coneFlight = 1.9;
T.coneHit = T.slam + T.coneFlight;               // le plot retombe sur la tête de Dr Purrfect
T.rise = T.ram + 1.9; T.stand = T.ram + 2.7;
T.fadeOut = 36.5; T.black = 37.7;

const G = 9.8;
const JB = 0.37, JF = 1.11;                       // jonglage : un lancer toutes les 0,5 s, 1,25 s de vol
const prog = (a, b, t) => clamp((t - a) / (b - a), 0, 1);
const sm = (a, b, t) => ease(prog(a, b, t));
const lerp2 = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];
const headingOf = (p, q) => Math.atan2(q[0] - p[0], q[1] - p[1]);

// Ligne brisée paramétrée par la distance parcourue
function makePath(points) {
    const lens = [0];
    for (let i = 1; i < points.length; i++) { lens.push(lens[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])); }
    const total = lens[lens.length - 1];
    return {
        total,
        at(s) {
            s = clamp(s, 0, total);
            let i = 1;
            while (i < points.length - 1 && lens[i] < s) { i++; }
            const u = (s - lens[i - 1]) / ((lens[i] - lens[i - 1]) || 1);
            return { x: lerp(points[i - 1][0], points[i][0], u), z: lerp(points[i - 1][1], points[i][1], u), h: headingOf(points[i - 1], points[i]) };
        }
    };
}
const jackPath = makePath(JACK_POINTS);
const docPath = makePath(DOC_FLEE);

// Distance parcourue par le marteau piqueur : il avance lentement, puis fonce sur le poteau
function jackDistance(lt) {
    if (lt < T.jackGo) { return 0; }
    const slowEnd = T.ram - 1.3;
    const slow = 1.2;
    if (lt < slowEnd) { return slow * (lt - T.jackGo); }
    const s0 = slow * (slowEnd - T.jackGo);
    return Math.min(jackPath.total, s0 + (jackPath.total - s0) * prog(slowEnd, T.ram, lt));
}

function walkAnim(c, phase, amp, arms = true) {
    c.legL.rotation.x = Math.sin(phase) * 0.75 * amp;
    c.legR.rotation.x = -Math.sin(phase) * 0.75 * amp;
    if (arms) {
        c.armL.rotation.x = -Math.sin(phase) * 0.6 * amp;
        c.armR.rotation.x = Math.sin(phase) * 0.6 * amp;
    }
    c.body.position.y += Math.abs(Math.sin(phase)) * 0.05 * amp;
    c.body.rotation.z += Math.sin(phase) * 0.03 * amp;
}

function resetPose(c) {
    c.body.position.set(0, 0, 0); c.body.rotation.set(0, 0, 0);
    c.armL.rotation.set(0, 0, 0); c.armR.rotation.set(0, 0, 0);
    c.legL.rotation.set(0, 0, 0); c.legR.rotation.set(0, 0, 0);
    c.head.rotation.copy(c.head.userData.baseRot);
}

// Chute en arrière : bascule, bras en l'air, petit rebond, puis il reste étendu
function applyFall(c, tf, extraFlip = 0) {
    if (tf < 0) { return false; }
    const f = clamp(tf / 0.85, 0, 1);
    const after = Math.max(0, tf - 0.85);
    const bounce = Math.exp(-after * 4) * Math.sin(after * 13) * 0.07;
    c.body.rotation.x = -(1.5 * f * f) + bounce - extraFlip;
    c.body.position.y = 0.26 * f * f + Math.max(0, bounce) * 0.5;
    const flail = tf < 1.2 ? Math.sin(tf * 19) * 0.8 : 0;
    c.armL.rotation.set(-2.6 + flail, 0, -0.5);
    c.armR.rotation.set(-2.6 - flail, 0, 0.5);
    c.legL.rotation.x = tf < 1.2 ? Math.sin(tf * 17) * 0.6 : 0.1;
    c.legR.rotation.x = tf < 1.2 ? -Math.sin(tf * 17) * 0.6 : -0.1;
    const base = c.head.userData.baseRot;
    c.head.rotation.set(base.x + 0.25 * f, base.y + (tf > 1 ? Math.sin(tf * 5) * 0.12 : 0), base.z);
    return true;
}

// ---------- La scène ----------

async function start() {
    const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (document.fonts && document.fonts.ready) { await document.fonts.ready; }   // pour que le texte du panneau soit mesuré avec la bonne police

    const fade = document.getElementById('construction-fade');
    const fadeText = document.getElementById('construction-fade-text');

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x120b07);
    scene.fog = new THREE.Fog(0x120b07, 13, 28);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.25;

    const camera = new THREE.PerspectiveCamera(38, 16 / 10, 0.1, 60);
    const LOOK_Y = 2.0;
    let camAspect = 1.6;

    // Lumières : lampe chaude de face, lueur froide derrière, spot sur Dr Purrfect, girophares, lanterne et flash de l'explosion
    scene.add(new THREE.HemisphereLight(0xffe2b0, 0x2a1a10, 0.6));
    const key = new THREE.DirectionalLight(0xffd9a0, 2.1);
    key.position.set(-5, 9, 8);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -11, right: 11, top: 8, bottom: -4, near: 1, far: 30 });
    key.shadow.bias = -0.0004;
    scene.add(key);
    const fillLight = new THREE.DirectionalLight(0xfff0dc, 0.8);
    fillLight.position.set(0, 3, 10);
    scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight(0x8fb0e0, 2.0);
    rimLight.position.set(-1, 4, -6);
    scene.add(rimLight);
    const spot = new THREE.SpotLight(0xffe0b0, 55, 14, 0.5, 0.7, 1.4);
    spot.position.set(0, 4.5, 6.5);
    spot.target.position.set(0.1, 1.5, 2.2);
    scene.add(spot, spot.target);
    const blast = new THREE.PointLight(0xffa040, 0, 14, 1.3);
    blast.position.set(2.3, 0.9, 0.9);
    scene.add(blast);

    // Sol et mur du fond en planches
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(34, 14), new THREE.MeshStandardMaterial({ map: toTexture(plankTexture(), 10, 5), roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2; floor.position.z = 2; floor.receiveShadow = true; scene.add(floor);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(34, 12), new THREE.MeshStandardMaterial({ map: toTexture(plankTexture(0.7), 11, 4), roughness: 0.95 }));
    wall.position.set(0, 6, -3.2); wall.receiveShadow = true; scene.add(wall);
    const lantern = makeLantern(); lantern.position.set(-4.9, 3.9, -3.15); scene.add(lantern);

    // Le panneau, ses poteaux, ses girophares et le compteur : un seul groupe, pour qu'il puisse tomber d'un bloc
    const signGroup = new THREE.Group(); scene.add(signGroup);
    for (const x of [-POST_X, POST_X]) {
        const post = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.2, 0.28), wood(0x5a3a20)));
        post.position.set(x, 2.1, 0); signGroup.add(post);
    }
    const board = shadowed(new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.6, 0.12), new THREE.MeshStandardMaterial({ map: toTexture(signTexture()), roughness: 0.55 })));
    board.position.set(0, 3.3, 0.2); signGroup.add(board);
    const beacons = [];
    for (const x of [-POST_X, POST_X]) {
        const b = makeBeacon(); b.group.position.set(x, 4.26, 0); signGroup.add(b.group); beacons.push(b);
    }
    const brace = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.25, 0.34), wood(0x8a5a2b)));
    brace.position.set(POST_X + 0.18, 1.2, 0); signGroup.add(brace);
    const nail = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 8), metal(0xb8bcc4)));
    nail.rotation.z = Math.PI / 2; signGroup.add(nail);
    const NAIL_X = POST_X + 0.34;
    const setNail = (depth) => nail.position.set(NAIL_X + 0.12 - depth, 1.25, 0);
    setNail(0);

    // Compteur "secondes sans accident"
    const [counterCanvas, counterCtx] = makeCanvas(256, 192);
    const counterTexture = toTexture(counterCanvas);
    let shownSeconds = -1, shownFlash = false;
    const updateCounter = (seconds, flash) => {
        if (seconds === shownSeconds && flash === shownFlash) { return; }
        shownSeconds = seconds; shownFlash = flash;
        drawCounter(counterCtx, seconds, flash);
        counterTexture.needsUpdate = true;
    };
    updateCounter(0, false);
    const counter = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.75, 0.06), new THREE.MeshStandardMaterial({ map: counterTexture, roughness: 0.6 })));
    counter.position.set(-POST_X - 0.1, 1.55, 0.22); counter.rotation.z = 0.04; signGroup.add(counter);

    // Décor posé au sol : rien dans la zone où le panneau va tomber (x entre -2,9 et 2,9, z entre 0 et 4,4)
    for (const [x, z, r] of [[-4.3, 3.0, 0.3], [-3.5, 3.9, 0.1], [4.7, 3.7, 0.4]]) { const cone = makeCone(); cone.position.set(x, 0, z); cone.rotation.y = r; scene.add(cone); }
    const barrierTex = toTexture(barrierTexture());
    for (const [x, z, r] of [[-1.6, -1.1, 0.12], [1.6, -1.0, -0.1]]) { const b = makeBarrier(barrierTex); b.position.set(x, 0, z); b.rotation.y = r; scene.add(b); }
    const crate = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), new THREE.MeshStandardMaterial({ map: toTexture(plankTexture(), 1, 1), roughness: 0.9 })));
    crate.position.set(4.35, 0.475, -1.15); crate.rotation.y = 0.35; scene.add(crate);
    const mug = makeMug(); mug.position.set(4.35, 0.95, -1.15); scene.add(mug);
    const bricks = makeBricks(); bricks.position.set(-4.3, 0, -1.4); bricks.rotation.y = 0.25; scene.add(bricks);

    // Les objets de Kevin, chacun dans un groupe centré sur son milieu : seau, plot, marteau. Plus le plot que le panneau fera sauter.
    const wrap = (obj, dy, dz = 0) => { const g = new THREE.Group(); obj.position.set(0, dy, dz); g.add(obj); scene.add(g); return g; };
    const bucketItem = wrap(makeBucket(), -0.21);
    const coneItem = wrap(makeCone(), -0.48);
    const launchCone = wrap(makeCone(), -0.48);
    const hammerItem = wrap(makeHammer(), 0, -0.33);
    const items = [bucketItem, coneItem, hammerItem];
    const FLOOR_Y = [0.21, 0.48, 0.09];

    // Poussière dans la lumière, étincelles, éclats de sol, fumée, vapeur du café et boules de feu
    const motes = createParticles(70, THREE.AdditiveBlending, 0.07);
    for (let i = 0; i < 70; i++) { motes.emit(rand(-6, 6), rand(0.3, 4.5), rand(-2, 4), rand(-0.03, 0.03), rand(0.0, 0.04), rand(-0.03, 0.03), 0xffd9a0, 99999); }
    const sparks = createParticles(200, THREE.AdditiveBlending, 0.13);
    const dirt = createParticles(260, THREE.NormalBlending, 0.12);
    const smoke = createParticles(100, THREE.NormalBlending, 0.6, 0.4);
    const steam = createParticles(14, THREE.NormalBlending, 0.3, 0.28);
    scene.add(motes.points, sparks.points, dirt.points, smoke.points, steam.points);
    const fireballs = [0, 1, 2].map(() => {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTexture(), color: 0xff9a30, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
        sp.visible = false; scene.add(sp); return sp;
    });

    // Les chats (si les modèles manquent, le décor reste affiché)
    const loader = new GLTFLoader();
    let cats = [];
    let kevin, doctor, moustache, blueprint, jack, bit;
    try {
        const gltfs = await Promise.all(FILES.map((n) => loader.loadAsync('public/models/' + n + '.glb')));
        [kevin, doctor, moustache] = gltfs.map((g, i) => rigCat(g, FILES[i]));
        wearHardHat(kevin, 0xffc400);
        wearHardHat(doctor, 0xe6dfcd);
        wearHardHat(moustache, 0xf26a10);
        cats = [kevin, doctor, moustache];
        cats.forEach((c) => scene.add(c.group));
        blueprint = shadowed(new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.86), new THREE.MeshStandardMaterial({ map: toTexture(blueprintTexture()), roughness: 0.8, side: THREE.DoubleSide })));
        scene.add(blueprint);
        jack = makeJackhammer();
        scene.add(jack);
        bit = jack.getObjectByName('Bit');
    } catch (e) {
        cats = [];
    }

    // ---- Petits outils de calcul ----
    const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3();
    const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), qC = new THREE.Quaternion();
    const eul = new THREE.Euler();
    const Z_AXIS = new THREE.Vector3(0, 0, 1), X_AXIS = new THREE.Vector3(1, 0, 0);
    const quatE = (x, y, z) => new THREE.Quaternion().setFromEuler(eul.set(x, y, z));
    const Q_ID = new THREE.Quaternion();
    // une pose = position + orientation dans le monde
    const pose = (p, q) => ({ p: p.clone(), q: q.clone() });
    const blendPose = (A, B, u) => ({ p: A.p.clone().lerp(B.p, u), q: A.q.clone().slerp(B.q, u) });
    const putItem = (obj, P) => { obj.position.copy(P.p); obj.quaternion.copy(P.q); };
    const apexOf = (cat) => { const b = new THREE.Box3().setFromObject(cat.hat); const c = b.getCenter(new THREE.Vector3()); return new THREE.Vector3(c.x, b.max.y, c.z); };

    // ---- Constantes mesurées une fois que les chats sont en place ----
    let M_APEX = new THREE.Vector3(M_HOME[0], 2.3, M_HOME[1]);
    let D_APEX_Y = 2.3, J0 = new THREE.Vector3(JACK_POINTS[0][0], 0, JACK_POINTS[0][1]);
    if (cats.length) {
        kevin.group.position.set(K_HOME[0], 0, K_HOME[1]); kevin.group.rotation.y = -Math.PI / 2;
        doctor.group.position.set(D_HOME[0], 0, D_HOME[1]);
        moustache.group.position.set(M_HOME[0], 0, M_HOME[1]); moustache.group.rotation.y = Math.PI / 2;
        scene.updateMatrixWorld(true);
        M_APEX = apexOf(moustache); D_APEX_Y = apexOf(doctor).y;
    }
    // le marteau piqueur est tenu à 62 cm devant Moustache
    const JACK_HELD = new THREE.Vector3(M_HOME[0] + 0.62, 0, M_HOME[1]);
    J0.copy(JACK_HELD);

    // ---- Poses des objets ----
    const idxOf = [0, 1, 2];                                       // ordre des lancers : seau, plot, marteau
    const Q_HAMMER_UP = quatE(-Math.PI / 2, 0, 0);                 // le marteau tenu par le manche, tête en haut
    const SLOT_R = new THREE.Vector3(K_JUGGLE[0] + 0.62, 0.95, K_JUGGLE[1] + 0.45);
    const SLOT_L = new THREE.Vector3(K_JUGGLE[0] - 0.62, 0.95, K_JUGGLE[1] + 0.45);
    const WAIT_R = new THREE.Vector3(K_JUGGLE[0] + 0.62, 0.95, K_JUGGLE[1] + 0.02);   // le marteau attend dans la main droite
    const baseQ = (i) => (i === 2 ? Q_HAMMER_UP : Q_ID);
    const spinQ = (i, turns) => new THREE.Quaternion().setFromAxisAngle(Z_AXIS, (i === 0 ? 2 : 1) * Math.PI * turns).multiply(baseQ(i));
    // Jonglage en cascade : un lancer toutes les JB secondes, en alternant les mains ; chaque objet vole JF secondes
    // d'une main à l'autre et reste ensuite un instant dans la main qui l'a attrapé.
    function juggleState(i, lt) {
        const start = i === 0 ? SLOT_R : i === 1 ? SLOT_L : WAIT_R;
        const first = T.juggle + idxOf[i] * JB;
        if (lt < first) { return pose(start, spinQ(i, 0)); }
        let k = Math.floor((lt - first) / (3 * JB));
        let n = idxOf[i] + 3 * k;
        while (i !== 0 && T.juggle + n * JB >= T.throw - 1e-6) { k -= 1; n -= 3; lt = T.juggle + n * JB + 3 * JB - 1e-6; }   // après le lancer du seau, il garde ce qu'il a dans les mains
        const tau = lt - (T.juggle + n * JB);
        const fromRight = n % 2 === 0;
        const from = k === 0 ? start : (fromRight ? SLOT_R : SLOT_L);
        const to = fromRight ? SLOT_L : SLOT_R;
        const u = clamp(tau / JF, 0, 1);
        const p = from.clone().lerp(to, u);
        p.y += 4 * (G * JF * JF / 8) * u * (1 - u);
        p.z += [0.1, 0.8, 1.6][i] * Math.pow(Math.sin(Math.PI * u), 0.3);   // chaque objet vole dans son propre couloir : ils ne se croisent jamais
        if (u >= 1) { p.y += Math.sin(lt * 6 + i) * 0.01; }
        return pose(p, spinQ(i, k + u));
    }
    const floorPose = (i) => pose(new THREE.Vector3(i === 0 ? BUCKET_AT[0] : CONE_AT[0], FLOOR_Y[i], i === 0 ? BUCKET_AT[1] : CONE_AT[1]), Q_ID);
    const CARRY = [new THREE.Vector3(0.84, 0.4, 0.12), new THREE.Vector3(-0.66, 0.5, 0.12)];
    const BELT = new THREE.Vector3(0.12, 0.8, -0.42);
    const Q_BELT = quatE(Math.PI / 2, 0, 0);
    const bodyPose = (local, extraQ = Q_ID) => {
        const p = kevin.body.localToWorld(local.clone());
        const q = kevin.body.getWorldQuaternion(new THREE.Quaternion()).multiply(extraQ);
        return pose(p, q);
    };
    const handPose = () => {
        const p = kevin.armR.localToWorld(new THREE.Vector3(0, -0.42, 0.04));
        const q = kevin.armR.getWorldQuaternion(new THREE.Quaternion()).multiply(quatE(hammerAngle, 0, 0));
        return pose(p, q);
    };
    let hammerAngle = 0;
    // Le marteau passe de la ceinture à la main droite en contournant le corps de Kevin
    const beltToHand = (u) => {
        const A = bodyPose(BELT, Q_BELT), B = juggleState(2, T.juggle - 1e-4);
        const P1 = pose(kevin.body.localToWorld(new THREE.Vector3(0.95, 0.8, -0.2)), B.q);
        return u < 0.5 ? blendPose(A, P1, ease(u / 0.5)) : blendPose(P1, B, ease((u - 0.5) / 0.5));
    };
    // Quand Kevin est projeté par l'explosion, ce qu'il tient tombe tout droit
    const dropPose = (i, lt) => {
        const A = juggleState(i, T.ram - 1e-4);
        // le plot et le marteau retombent à des endroits dégagés, loin de l'endroit où Kevin atterrit
        const rest = i === 1 ? pose(new THREE.Vector3(3.3, 0.48, -0.5), Q_ID) : pose(new THREE.Vector3(4.1, 0.09, -1.0), Q_ID);
        const tauL = Math.sqrt(2 * (A.p.y - rest.p.y) / G);
        const tau = Math.min(Math.max(0, lt - T.ram), tauL);
        const u = tau / tauL;
        return pose(new THREE.Vector3(lerp(A.p.x, rest.p.x, u), A.p.y - 0.5 * G * tau * tau, lerp(A.p.z, rest.p.z, u)), A.q.clone().slerp(rest.q, ease(u)));
    };
    // Le seau : trajet jusqu'au sommet du casque de Moustache, rebond, puis il roule par terre
    const bucketThrow = (lt) => {
        const A = juggleState(0, T.throw - 1e-4);
        const end = new THREE.Vector3(M_APEX.x, M_APEX.y + 0.21, M_APEX.z);
        const u = clamp((lt - T.throw) / T.flight, 0, 1);
        const p = A.p.clone().lerp(end, u);
        p.y += 2.4 * 4 * u * (1 - u);
        p.z += 1.4 * Math.sin(Math.PI * u);
        const spin = new THREE.Quaternion().setFromAxisAngle(Z_AXIS, 4 * Math.PI * u * (1 - u));
        const q = A.q.clone().slerp(Q_ID, ease(u)).premultiply(spin);
        return pose(p, q);
    };
    const bucketBounce = (lt) => {
        const tau = lt - T.hit;
        const y0 = M_APEX.y + 0.21, vy = 3.0;
        const tauL = (vy + Math.sqrt(vy * vy + 2 * G * (y0 - 0.3))) / G;
        const t = Math.min(tau, tauL);
        const p = new THREE.Vector3(M_APEX.x + 0.1 * t, y0 + vy * t - 0.5 * G * t * t, M_APEX.z + 1.3 * t);
        const q = Q_ID.clone().slerp(quatE(0, 0, Math.PI / 2), ease(t / tauL));
        return pose(p, q);
    };
    // Le plot lancé par le panneau : monte, se retourne, et retombe pointe en bas sur le casque de Dr Purrfect
    const coneLaunch = (lt) => {
        const L0 = new THREE.Vector3(CONE_LAUNCH[0], 0.48, CONE_LAUNCH[1]);
        if (lt < T.slam) { return pose(L0, Q_ID); }
        const H = new THREE.Vector3(DOC_DIVE_TO[0], D_APEX_Y + 0.48, DOC_DIVE_TO[1]);
        const tau = lt - T.slam;
        if (tau <= T.coneFlight) {
            const vy = (H.y - L0.y + 0.5 * G * T.coneFlight ** 2) / T.coneFlight;
            const u = tau / T.coneFlight;
            return pose(new THREE.Vector3(lerp(L0.x, H.x, u), L0.y + vy * tau - 0.5 * G * tau * tau, lerp(L0.z, H.z, u)), quatE(Math.PI * ease(u), 0, 0));
        }
        const t0 = tau - T.coneFlight;
        const vy = 2.2;
        const tauL = (vy + Math.sqrt(vy * vy + 2 * G * (H.y - 0.31))) / G;
        const t = Math.min(t0, tauL);
        return pose(new THREE.Vector3(H.x + 0.5 * t, H.y + vy * t - 0.5 * G * t * t, H.z + 1.0 * t),
            quatE(Math.PI, 0, 0).slerp(quatE(Math.PI * 1.5, 0, Math.PI / 2), ease(t / tauL)));
    };
    // Le plan de Dr Purrfect : lancé en l'air quand elle s'enfuit, il retombe à plat
    const blueprintFlight = (lt) => {
        const tau = Math.min(lt - T.flee, 0.95);
        const A = new THREE.Vector3(0.4, 0.86, 2.97), B = new THREE.Vector3(-4.5, 0.03, 2.0);
        const u = tau / 0.95;
        const p = new THREE.Vector3(lerp(A.x, B.x, u), lerp(A.y, B.y, u) + 3.4 * 4 * u * (1 - u) * 0.5, lerp(A.z, B.z, u));
        const q = quatE(-Math.PI / 2 * ease(u), 0, 0).multiply(quatE(0, 0, Math.sin(u * 9) * 0.5 * (1 - u)));
        return pose(p, q);
    };

    function updateItems(lt) {
        if (!cats.length) { return; }
        // --- marteau ---
        if (lt < T.kStop) { putItem(hammerItem, handPose()); }
        else if (lt < T.kBelt) { putItem(hammerItem, blendPose(handPose(), bodyPose(BELT, Q_BELT), sm(T.kStop, T.kBelt, lt))); }
        else if (lt < T.toss) { putItem(hammerItem, bodyPose(BELT, Q_BELT)); }
        else if (lt < T.toss + 1.1) { putItem(hammerItem, beltToHand(prog(T.toss, T.toss + 1.1, lt))); }
        else if (lt < T.ram) { putItem(hammerItem, juggleState(2, lt)); }
        else { putItem(hammerItem, dropPose(2, lt)); }
        // --- seau et plot ---
        const spec = [{ it: bucketItem, i: 0, grab: T.kGrabB }, { it: coneItem, i: 1, grab: T.kGrabC }];
        for (const { it, i, grab } of spec) {
            const g0 = grab[0] + 0.55, g1 = grab[0] + 0.9;
            if (lt < g0) { putItem(it, floorPose(i)); }
            else if (lt < g1) { putItem(it, blendPose(floorPose(i), bodyPose(CARRY[i]), sm(g0, g1, lt))); }
            else if (lt < T.toss) { putItem(it, bodyPose(CARRY[i])); }
            else if (lt < T.toss + 0.9) { putItem(it, blendPose(bodyPose(CARRY[i]), juggleState(i, T.juggle - 1e-4), sm(T.toss, T.toss + 0.9, lt))); }
            else if (i === 0 && lt >= T.throw) { putItem(it, lt < T.hit ? bucketThrow(lt) : bucketBounce(lt)); }
            else if (i === 1 && lt >= T.ram) { putItem(it, dropPose(1, lt)); }
            else { putItem(it, juggleState(i, lt)); }
        }
        putItem(launchCone, coneLaunch(lt));
    }

    // ---- Les chats ----
    const ev = { last: -1 };                                      // pour détecter les moments où il se passe quelque chose
    const crossed = (t, lt) => ev.last < t && lt >= t;
    let hammerCycle = -1, drillAt = 0, shake = 0, loopCount = 0;
    const sparkBurst = (x, y, z, n, colors, power) => { for (let i = 0; i < n; i++) { sparks.emit(x, y, z, rand(-1, 1) * power, rand(0.3, 1.6) * power, rand(-1, 1) * power, colors[i % colors.length], rand(0.3, 0.7)); } };
    const dustBurst = (x, y, z, n, power) => { for (let i = 0; i < n; i++) { dirt.emit(x + rand(-0.3, 0.3), y, z + rand(-0.3, 0.3), rand(-1, 1) * power, rand(0.3, 1.2) * power, rand(-1, 1) * power, i % 2 ? 0xb9a98c : 0x8a7a60, rand(0.6, 1.3)); } };

    function poseMoustache(lt, dt) {
        const c = moustache;
        resetPose(c);
        c.group.position.set(M_HOME[0], 0, M_HOME[1]); c.group.rotation.y = Math.PI / 2;
        const base = c.head.userData.baseRot;
        const stretching = lt > T.stretch[0] && lt < T.stretch[1];
        if (applyFall(c, lt - T.hit)) { return; }
        const buzz = Math.sin(lt * 95);
        const amp = stretching ? 0 : 1;
        c.body.position.x = buzz * 0.008 * amp;
        c.body.rotation.x = 0.08 + Math.sin(lt * 31) * 0.012 * amp;
        c.armR.rotation.set(-1.1 - buzz * 0.025 * amp, 0, -0.1);
        c.armL.rotation.set(-1.1 + buzz * 0.025 * amp, 0, 0.1);
        c.head.rotation.set(base.x + Math.sin(lt * 60) * 0.03 * amp, base.y, base.z);
        if (stretching) {
            // il se redresse, étire un bras et regarde ses collègues
            const u = prog(T.stretch[0], T.stretch[1], lt);
            const arm = Math.sin(Math.PI * clamp(u * 1.4, 0, 1));
            c.armL.rotation.set(lerp(-1.1, -2.9, arm), 0, lerp(0.1, -0.25, arm));
            c.body.rotation.x = lerp(0.08, -0.12, arm);
            c.head.rotation.set(base.x - 0.2 * arm, base.y + Math.sin(u * 7) * 0.55, base.z);
        } else if (dt > 0) {
            drillAt -= dt;
            if (drillAt <= 0) {
                drillAt = 0.045;
                bit.getWorldPosition(vA);
                for (let i = 0; i < 2; i++) { dirt.emit(vA.x + rand(-0.1, 0.1), 0.04, vA.z + rand(-0.1, 0.1), rand(-0.5, 1.2), rand(1.0, 2.4), rand(-0.8, 0.8), i ? 0x6a4a2d : 0xb9a98c, rand(0.4, 0.8)); }
            }
        }
    }

    function poseJack(lt) {
        // marteau piqueur : tenu par Moustache, puis debout tout seul, puis il saute jusqu'au poteau
        const held = lt < T.hit;
        const stretching = lt > T.stretch[0] && lt < T.stretch[1];
        let x = JACK_HELD.x, z = JACK_HELD.z, heading = Math.PI / 2, hop = 0, lean = 0, bitAmp = 1;
        const buzz = Math.sin(lt * 95);
        if (!held) {
            const wake = sm(T.hit + 0.4, T.jackGo, lt);
            const s = jackDistance(lt);
            const P = jackPath.at(s);
            x = P.x; z = P.z;
            heading = lerp(Math.PI / 2, jackPath.at(0.01).h, wake);
            if (lt >= T.jackGo) { heading = P.h; lean = 0.28; hop = Math.abs(Math.sin(s * Math.PI / 0.55)) * 0.12; }
            else { lean = 0.12 * wake; }
            x += buzz * 0.01 * (1 + wake); z += Math.cos(lt * 83) * 0.006 * wake;
        } else {
            x += buzz * 0.006 * (stretching ? 0 : 1);
            bitAmp = stretching ? 0.1 : 1;
        }
        jack.position.set(x, hop, z);
        jack.rotation.set(lean, heading, 0, 'YXZ');
        jack.rotation.order = 'YXZ';
        bit.position.y = Math.max(0, buzz) * 0.045 * bitAmp - (held ? 0.01 : 0);
        jack.visible = lt < T.ram;
    }

    function poseDoctor(lt, dt) {
        const c = doctor;
        resetPose(c);
        const base = c.head.userData.baseRot;
        let x = D_HOME[0], z = D_HOME[1], h = 0, walking = 0, walkPhase = 0;
        // --- va-et-vient en lisant son plan ---
        const legs = [[1.5, 3.2, 0.1, -1.2], [5.2, 7.2, -1.2, 0.4], [9.5, 11.5, 0.4, -0.7], [13.5, 15.5, -0.7, 0.4]];
        let xs = D_HOME[0];
        for (const [t0, t1, a, b] of legs) {
            if (lt >= t0 && lt < t1) { xs = lerp(a, b, prog(t0, t1, lt)); walking = b > a ? 1 : -1; walkPhase = lt * 7; h = walking > 0 ? Math.PI / 2 : -Math.PI / 2; }
            else if (lt >= t1) { xs = b; }
        }
        if (lt < T.flee) {
            x = xs;
            if (!walking) {
                // à l'arrêt, elle regarde son plan, puis ses collègues
                h = lt < 5.2 && lt > 3.2 ? 0.3 : lt > 7.2 && lt < 9.5 ? -0.4 : 0;
                if (lt >= T.hit + 0.2) { h = -0.5; }
            }
            // la tête suit ce qui se passe
            c.head.rotation.set(base.x + (lt > 3.2 && lt < 5.2 ? 0.25 : 0), base.y + (lt > T.hit + 0.2 ? -0.6 : Math.sin(lt * 0.7) * 0.4), base.z);
        }
        c.group.position.set(x, 0, z);
        if (walking) { walkAnim(c, walkPhase, 0.5, false); }
        c.armL.rotation.x = c.armL.rotation.x - 1.35; c.armR.rotation.x = c.armR.rotation.x - 1.35;
        c.armL.rotation.z = -0.5; c.armR.rotation.z = 0.5;
        if (lt >= T.hit + 0.2 && lt < T.flee) { c.body.position.x = Math.sin(lt * 40) * 0.01; }   // elle tremble

        if (lt >= T.flee && lt < T.ram) {
            // --- fuite : elle lance son plan et court ---
            const u = prog(T.flee, T.ram, lt);
            const P = docPath.at(docPath.total * u);
            x = P.x; z = P.z; h = P.h;
            resetPose(c);
            c.head.rotation.set(base.x + 0.1, base.y, base.z);
            walkAnim(c, (lt - T.flee) * 17, 1.0);
            c.armL.rotation.z = -0.2; c.armR.rotation.z = 0.2;
            c.body.rotation.x = 0.25;
            c.group.position.set(x, 0, z);
        } else if (lt >= T.ram) {
            // --- plongeon, glissade, relevée, soulagement, puis assommée ---
            const tau = lt - T.ram;
            resetPose(c);
            if (tau < DIVE.dur + 1.2) {
                const u = clamp(tau / DIVE.dur, 0, 1);
                const slide = 1 - Math.exp(-Math.max(0, tau - DIVE.dur) * 6);
                const p = lerp2(DIVE.from, DIVE.to, easeOut(u));
                x = p[0] + 0.08 * slide; z = p[1];
                h = lerp(docPath.at(docPath.total).h, Math.PI / 2, sm(0, 0.15, tau));
                const lay = sm(0.0, 0.35, tau);
                c.body.rotation.x = 1.5 * lay;
                c.body.position.y = Math.sin(Math.PI * u) * 0.55 + 0.3 * lay * (tau > 0.35 ? 1 : 0);
                c.armL.rotation.set(-2.9, 0, -0.2); c.armR.rotation.set(-2.9, 0, 0.2);
                c.legL.rotation.x = 0.4 * (1 - slide); c.legR.rotation.x = -0.3 * (1 - slide);
                c.head.rotation.set(base.x - 0.5 * lay, base.y, base.z);
                c.group.position.set(x, 0, z);
                void slide;
            } else {
                // reste couchée, puis se relève et se tourne vers le panneau
                const rise = sm(T.rise, T.stand, lt);
                x = DIVE.to[0] + 0.08; z = DIVE.to[1];
                h = lerp(Math.PI / 2, -Math.PI / 2, rise);
                c.body.rotation.x = 1.5 * (1 - rise);
                c.body.position.y = 0.3 * (1 - rise);
                c.armL.rotation.set(lerp(-2.9, -0.1, rise), 0, -0.3); c.armR.rotation.set(lerp(-2.9, -0.1, rise), 0, 0.3);
                c.head.rotation.set(base.x - 0.5 * (1 - rise), base.y, base.z);
                if (lt >= T.stand) {
                    // soulagée : elle s'essuie le front
                    const w = Math.sin((lt - T.stand) * 5);
                    c.armR.rotation.set(-2.3 + w * 0.15, 0, 0.4);
                    c.body.rotation.x = -0.05;
                    c.head.rotation.set(base.x + 0.1, base.y + 0.25, base.z);
                }
                c.group.position.set(x, 0, z);
                applyFall(c, lt - T.coneHit);
            }
        }
        c.group.rotation.y = h;
        if (lt >= T.flee) { blueprint.visible = true; } else { blueprint.visible = true; }
        void dt;
    }

    function poseKevin(lt) {
        const c = kevin;
        resetPose(c);
        const base = c.head.userData.baseRot;
        const H_B = headingOf(K_HOME, K_BSTAND), H_C = headingOf(K_BSTAND, K_CSTAND), H_J = headingOf(K_CSTAND, K_JUGGLE);
        let x = K_HOME[0], z = K_HOME[1], h = -Math.PI / 2;
        let walk = false, walkT0 = 0, carryR = false, carryL = false, bend = 0, reachSide = null;
        const seg = (from, to, [t0, t1], hPrev, hPath) => {
            const p = lerp2(from, to, prog(t0, t1, lt));
            x = p[0]; z = p[1]; h = lerp(hPrev, hPath, sm(t0, t0 + 0.35, lt)); walk = true; walkT0 = t0;
        };
        const stay = (p, hh) => { x = p[0]; z = p[1]; h = hh; };
        if (lt < T.kWalkB[0]) { /* il cloue */ }
        else if (lt < T.kWalkB[1]) { seg(K_HOME, K_BSTAND, T.kWalkB, -Math.PI / 2, H_B); }
        else if (lt < T.kWalkC[0]) {
            stay(K_BSTAND, lerp(H_B, -Math.PI / 2, sm(T.kTurnB[0], T.kTurnB[1], lt)));
            if (lt >= T.kGrabB[0]) { bend = keys(prog(T.kGrabB[0], T.kGrabB[1], lt), [[0, 0], [0.3, 1], [0.65, 1], [1, 0]]) * 0.45; reachSide = 'R'; carryR = lt > T.kGrabB[0] + 0.7; }
        }
        else if (lt < T.kWalkC[1]) { seg(K_BSTAND, K_CSTAND, T.kWalkC, -Math.PI / 2, H_C); carryR = true; }
        else if (lt < T.kWalkJ[0]) {
            stay(K_CSTAND, lerp(H_C, -Math.PI / 2, sm(T.kTurnC[0], T.kTurnC[1], lt)));
            carryR = true;
            if (lt >= T.kGrabC[0]) { bend = keys(prog(T.kGrabC[0], T.kGrabC[1], lt), [[0, 0], [0.3, 1], [0.65, 1], [1, 0]]) * 0.3; reachSide = 'L'; carryL = lt > T.kGrabC[0] + 0.7; }
        }
        else if (lt < T.kWalkJ[1]) { seg(K_CSTAND, K_JUGGLE, T.kWalkJ, -Math.PI / 2, H_J); carryR = true; carryL = true; }
        else { stay(K_JUGGLE, lerp(H_J, 0, sm(T.kTurnJ[0], T.kTurnJ[1], lt))); }

        c.group.position.set(x, 0, z);
        c.group.rotation.y = h;

        if (lt < T.kStop) {
            // --- il cloue sa planche ---
            const period = 1.15, cycle = Math.floor(lt / period), u = (lt % period) / period;
            const s = keys(u, [[0, 1], [0.5, 0], [0.62, 0], [0.74, 1], [1, 1]]);   // 0 : marteau levé, 1 : coup porté
            c.armR.rotation.set(lerp(-2.45, -1.4, s), 0, -0.05);
            hammerAngle = lerp(-0.2, 1.15, s);
            c.armL.rotation.set(-1.45 + Math.sin(lt * 2) * 0.03, 0, -0.1);
            c.body.rotation.x = lerp(-0.04, 0.1, s);
            c.head.rotation.set(base.x + lerp(-0.05, 0.1, s), base.y, base.z);
            if (u >= 0.74 && cycle !== hammerCycle) { hammerCycle = cycle; hammerHit = cycle; }
        } else if (lt < T.kBelt) {
            const u = sm(T.kStop, T.kBelt, lt);
            c.armR.rotation.set(lerp(-1.4, -0.1, u), 0, 0.1);
            hammerAngle = lerp(1.15, 0, u);
            c.armL.rotation.set(lerp(-1.45, -0.1, u), 0, -0.1);
            c.body.rotation.x = lerp(0.1, 0, u);
        } else if (lt < T.toss) {
            if (walk) { walkAnim(c, (lt - walkT0) * 7.5, 1.0, !(carryR || carryL)); }
            // bras : relâchés, ou tendus vers ce qu'il porte ou ramasse
            const arms = (side, carry) => {
                const sg = side === 'R' ? 1 : -1;
                const a = side === 'R' ? c.armR : c.armL;
                if (reachSide === side && bend > 0) { a.rotation.set(-0.45 - 2.0 * bend, 0, sg * 0.15); }
                else if (carry) { a.rotation.set(-0.1 + (walk ? Math.sin((lt - walkT0) * 7.5) * 0.08 : 0), 0, sg * 0.5); }
                else if (!walk) { a.rotation.set(Math.sin(lt * 2 + sg) * 0.03, 0, sg * 0.05); }
            };
            arms('R', carryR); arms('L', carryL);
            c.body.rotation.x += bend;
            c.head.rotation.set(base.x - bend * 0.5, base.y, base.z);
        } else if (lt < T.ram) {
            // --- il jongle face à nous : chaque bras monte quand il lance, puis suit l'objet qu'il rattrape ---
            const w = sm(T.toss, T.toss + 0.9, lt);
            const juggling = lt >= T.juggle && lt < T.throw + 0.6;
            const tt = Math.min(lt, T.throw);
            const raise = (hand) => {                                   // 1 au moment du lancer de cette main, 0 une demi-période plus tard
                const t0 = T.juggle + (hand === 'R' ? 0 : JB);
                return juggling || lt < T.juggle ? 0.5 + 0.5 * Math.cos(2 * Math.PI * (Math.max(tt, T.juggle) - t0) / (2 * JB)) : 0.5;
            };
            const rR = lt < T.juggle ? 0.5 : raise('R'), rL = lt < T.juggle ? 0.5 : raise('L');
            c.armR.rotation.set(lerp(-0.1, -1.3 - 0.3 * rR, w), 0, lerp(0.5, 0.62, w));
            c.armL.rotation.set(lerp(-0.1, -1.3 - 0.3 * rL, w), 0, lerp(-0.5, -0.62, w));
            // il suit les objets des yeux : la tête se lève et se tourne de gauche à droite
            const j = lt - T.juggle;
            const look = lt < T.juggle ? 0 : Math.sin(j * Math.PI / JB * 0.5);
            const sway = lt >= T.throw ? Math.sin((lt - T.throw) * 2.2) * 0.25 : 0;
            c.head.rotation.set(base.x - 0.3 * w, base.y + look * 0.35 * w + sway, base.z);
            c.body.rotation.set(0, 0, Math.sin(j * 2) * 0.02 * w);
        } else {
            // --- projeté par l'explosion : il décolle, tourne en l'air, retombe et reste étendu ---
            const tau = lt - T.ram;
            const f = Math.min(tau, K_FLIGHT);
            const uF = f / K_FLIGHT;
            const y = Math.max(0, G * K_FLIGHT / 2 * f - 0.5 * G * f * f);
            c.group.position.set(lerp(K_JUGGLE[0], K_LAND[0], uF), y, lerp(K_JUGGLE[1], K_LAND[1], uF));
            c.group.rotation.y = lerp(0, 2 * Math.PI, ease(uF));
            applyFall(c, tau - K_FLIGHT + 0.85, 2 * Math.PI * (1 - ease(uF)));
            if (tau < K_FLIGHT) {
                c.body.rotation.x = -(1.5 + 2 * Math.PI) * ease(uF) * 1.0 + 0;
                c.body.position.y = 0.26 * uF * uF;
                const fl = Math.sin(tau * 14) * 0.7;
                c.armL.rotation.set(-2.6 + fl, 0, -0.5); c.armR.rotation.set(-2.6 - fl, 0, 0.5);
            }
        }
    }
    let hammerHit = -1, hammerHitDone = -1;

    function updateScene(lt, dt) {
        if (cats.length) {
            poseMoustache(lt, dt);
            poseDoctor(lt, dt);
            poseKevin(lt);
            for (const c of cats) { if (c.hop > 0) { c.body.position.y += Math.sin((1 - c.hop) * Math.PI) * 0.45; } }
            scene.updateMatrixWorld(true);
            updateItems(lt);
            poseJack(lt);
            // blueprint : dans les mains jusqu'à la fuite, puis en vol
            if (lt < T.flee) {
                const p = doctor.root.localToWorld(new THREE.Vector3(0, 0.86, 0.47));
                blueprint.position.copy(p);
                blueprint.quaternion.copy(doctor.root.getWorldQuaternion(qA)).multiply(quatE(-0.1 + Math.sin(lt * 1.3) * 0.02, 0, 0));
            } else { putItem(blueprint, blueprintFlight(lt)); }
        }
        // --- compteur ---
        if (lt < T.hit) { updateCounter(Math.floor(lt), false); }
        else { updateCounter(0, Math.floor((lt - T.hit) * 3) % 2 === 0); }

        // --- événements ponctuels ---
        if (cats.length) {
            if (hammerHit !== hammerHitDone) {
                hammerHitDone = hammerHit;
                vA.set(2.98, 1.25, 0);                              // le clou
                sparkBurst(vA.x, vA.y, vA.z + 0.05, 9, [0xffb030, 0xffe9a0], 1.6);
                setNail((hammerHit % 5) * 0.03);
            }
            if (crossed(T.hit, lt)) {
                sparkBurst(M_APEX.x, M_APEX.y, M_APEX.z, 16, [0xffee66, 0xffffff], 1.4);
                for (let i = 0; i < 40; i++) { dirt.emit(M_APEX.x + rand(-0.2, 0.2), M_APEX.y + 0.2, M_APEX.z + rand(-0.2, 0.2), rand(-1.5, 1.5), rand(1, 3), rand(-1.5, 1.5), 0xc9ad78, rand(0.6, 1.2)); }
                shake = 0.5;
            }
            if (crossed(T.ram, lt)) {
                vA.set(2.3, 0.6, 0.35);
                sparkBurst(vA.x, vA.y, vA.z, 70, [0xffe9a0, 0xff8a20, 0xffffff], 4);
                for (let i = 0; i < 40; i++) { smoke.emit(vA.x + rand(-0.3, 0.3), vA.y + rand(0, 0.5), vA.z + rand(-0.3, 0.3), rand(-1, 1), rand(0.5, 2.2), rand(-1, 1), i % 2 ? 0x3a3532 : 0x6b625b, rand(1.2, 2.2)); }
                dustBurst(vA.x, 0.1, vA.z, 30, 3);
                shake = 1.2;
            }
            if (crossed(T.slam, lt)) { shake = 1.0; dustBurst(0, 0.2, 3.5, 30, 2.2); dustBurst(-1.5, 0.2, 3.0, 14, 1.6); dustBurst(1.5, 0.2, 3.0, 14, 1.6); }
            if (crossed(T.coneHit, lt)) { vA.set(DOC_DIVE_TO[0], D_APEX_Y, DOC_DIVE_TO[1]); sparkBurst(vA.x, vA.y, vA.z, 14, [0xffee66, 0xffffff], 1.3); shake = 0.4; }
            if (crossed(T.hit + 0.9, lt)) { dustBurst(M_APEX.x - 1.2, 0.2, M_APEX.z, 14, 1.4); }
            if (crossed(T.ram + 1.35, lt)) { dustBurst(K_LAND[0], 0.2, K_LAND[1] - 0.5, 16, 1.5); }
        }
        // boules de feu et flash
        const fb = lt - T.ram;
        fireballs.forEach((sp, i) => {
            const on = fb >= 0 && fb < 0.9 + i * 0.1;
            sp.visible = on;
            if (on) {
                const u = fb / (0.9 + i * 0.1);
                sp.position.set(2.3 + (i - 1) * 0.25, 0.6 + i * 0.25, 0.9 + i * 0.1);
                sp.scale.setScalar((1.2 + i * 0.6) * (0.3 + u * 2.2));
                sp.material.opacity = (1 - u) * (1 - u) * 1.2;
            }
        });
        blast.intensity = fb >= 0 && fb < 0.7 ? 260 * (1 - fb / 0.7) ** 2 : 0;

        // --- le panneau grince, tombe et s'écrase ---
        let sa = 0, sz = 0;
        if (lt >= T.ram && lt < T.fall0) { sz = Math.sin(lt * 38) * 0.012 * prog(T.ram, T.fall0, lt); }
        else if (lt >= T.fall0) {
            const u = clamp((lt - T.fall0) / T.fallDur, 0, 1);
            const after = Math.max(0, lt - T.fall0 - T.fallDur);
            sa = 1.5 * u * u - Math.exp(-after * 5) * Math.abs(Math.sin(after * 11)) * 0.1;
        }
        signGroup.rotation.set(sa, 0, sz);
        if (lt < T.kStop) { setNail(0); }

        // --- girophares, vapeur, particules ---
        beacons.forEach((b, i) => {
            const on = ((lt * 1.5 + i * 0.5) % 1) < 0.22 ? 1 : 0;
            b.bulbMat.emissiveIntensity = lerp(b.bulbMat.emissiveIntensity, on * 2.8, 0.5);
            b.light.intensity = lerp(b.light.intensity, on * 90, 0.5);
            b.halo.material.opacity = lerp(b.halo.material.opacity, on * 0.9, 0.5);
        });
        if (dt > 0) {
            if (Math.floor(lt * 2.5) !== Math.floor((lt - dt) * 2.5)) { steam.emit(4.35 + rand(-0.04, 0.04), 1.25, -1.15 + rand(-0.04, 0.04), rand(-0.03, 0.03), 0.32, rand(-0.03, 0.03), 0xffffff, 2.2); }
            motes.update(dt, 0, false); sparks.update(dt, 9); dirt.update(dt, 9); steam.update(dt, 0, false); smoke.update(dt, -0.3, false);
        }

        // --- caméra : elle recule pendant la poursuite, et tremble après les chocs ---
        shake = Math.max(0, shake - dt * 1.6);
        const dolly = sm(T.hit + 0.8, T.hit + 2.6, lt);
        const zoom = 1 + 0.2 * dolly, pan = 0.9 * dolly;
        const w = canvas.clientWidth || 1000, h = canvas.clientHeight || 625;
        camAspect = w / h;
        const base = Math.max(9.2, 5.3 / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camAspect));
        camera.position.set(pan + (shake ? Math.sin(lt * 70) * 0.06 * shake : 0), LOOK_Y + 1.3 + (shake ? Math.cos(lt * 63) * 0.05 * shake : 0), base * zoom);
        camera.lookAt(pan, LOOK_Y, 0);

        // --- fondu au noir : le texte arrive quand l'écran est noir et reste lisible plusieurs secondes ---
        let black = 0, textOp = 0, msgLoop = loopCount;
        const START_HOLD = 0.8, START_FADE = 1.6;
        if (lt < START_HOLD + START_FADE) {
            black = 1 - ease(clamp((lt - START_HOLD) / START_FADE, 0, 1));
            textOp = loopCount > 0 ? 1 - clamp((lt - 0.6) / 0.8, 0, 1) : 0;     // la phrase de la boucle précédente s'efface
            msgLoop = loopCount - 1;
        } else if (lt >= T.fadeOut) {
            black = ease(clamp((lt - T.fadeOut) / (T.black - T.fadeOut), 0, 1));
            textOp = clamp((lt - (T.black + 0.2)) / 0.9, 0, 1);
        }
        if (fade) { fade.style.opacity = String(black); }
        if (fadeText) {
            fadeText.style.opacity = String(textOp);
            fadeText.style.whiteSpace = 'pre-line';
            if (textOp > 0) {
                const secs = Math.floor(T.hit);
                const line = 'Le chantier a tenu ' + secs + ' secondes sans accident.\n' + BLACK_LINES[((msgLoop % BLACK_LINES.length) + BLACK_LINES.length) % BLACK_LINES.length];
                if (fadeText.textContent !== line) { fadeText.textContent = line; }
            }
        }
        ev.last = lt;
    }
    const DIVE = { from: DOC_FLEE[DOC_FLEE.length - 1], to: DOC_DIVE_TO, dur: 0.6 };

    function resize() {
        const w = canvas.clientWidth || 1000, h = canvas.clientHeight || 625;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        if (still) { renderer.render(scene, camera); }
    }
    resize();
    if (window.ResizeObserver) { new ResizeObserver(resize).observe(canvas); } else { window.addEventListener('resize', resize); }

    // ---- Clic sur un chat : il saute ----
    const ray = new THREE.Raycaster();
    canvas.addEventListener('pointerdown', (e) => {
        if (still) { return; }
        const rect = canvas.getBoundingClientRect();
        const mouse = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
        ray.setFromCamera(mouse, camera);
        for (const c of cats) {
            if (ray.intersectObject(c.group, true).length > 0 && c.hop <= 0) { c.hop = 1; break; }
        }
    });

    document.body.classList.add('construction-ready');

    // ---- Image fixe si les animations sont réduites ----
    if (still) {
        for (let i = 0; i < 240; i++) { updateScene(12 * (i + 1) / 240, 0.05); }
        if (fade) { fade.style.opacity = '0'; }
        renderer.render(scene, camera);
        return;
    }

    // ---- Boucle : en pause quand la scène n'est pas visible ----
    let visible = true, looping = false, loopTime = 0, last = performance.now();
    function frame(now) {
        if (!visible) { looping = false; return; }
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        loopTime += dt;
        if (loopTime >= LOOP) { loopTime -= LOOP; loopCount += 1; ev.last = -1; hammerCycle = -1; hammerHit = hammerHitDone = -1; for (const c of cats) { c.hop = 0; } }
        for (const c of cats) { if (c.hop > 0) { c.hop = Math.max(0, c.hop - dt * 1.6); } }
        updateScene(loopTime, dt);
        renderer.render(scene, camera);
        requestAnimationFrame(frame);
    }
    function kick() {
        if (looping || !visible) { return; }
        looping = true;
        last = performance.now();
        requestAnimationFrame(frame);
    }
    if (window.IntersectionObserver) {
        new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; kick(); }).observe(canvas);
    }
    kick();
}

if (canvas) {
    start().catch((e) => {
        console.error(e);
        // sans WebGL, le texte de la page suffit
        canvas.style.display = 'none';
    });
}
