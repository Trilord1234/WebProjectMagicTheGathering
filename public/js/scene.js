// =========================================================
// Scène 3D : le classeur sort de sa boîte et se pose sur une
// table de taverne. Un clic l'ouvre, puis on passe au classeur
// en pages (binder.js).
// Les modèles viennent du dossier public/models/ (fichiers .glb).
// Si un fichier manque, on le reconstruit avec models.js.
// =========================================================
import * as THREE from 'three';
import { GLTFLoader } from './jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from './jsm/environments/RoomEnvironment.js';
import { makeMaterials, BUILDERS, W, H, T, C, SPINE_X } from './models.js';
import { createReader } from './reader.js';
import { createProps } from './props.js';
import { createCats } from './cats.js';
import { createArcade, engraving, KONAMI } from './arcade.js';

const root = document.documentElement;
const canvas = document.getElementById('scene');

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * (3 - 2 * t);
const seg = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1));
const lerp = (a, b, t) => a + (b - a) * t;

function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return [c, c.getContext('2d')];
}

function tex(canvasEl) {
    const t = new THREE.CanvasTexture(canvasEl);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
}

function glowTexture() {
    const [c, g] = makeCanvas(128, 128);
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,230,160,1)');
    gr.addColorStop(0.25, 'rgba(255,170,70,.55)');
    gr.addColorStop(1, 'rgba(255,120,20,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return tex(c);
}

// Logo (fichier public/img/logo.png) : gaufré sur le cuir, doré à l'intérieur
function logoTexture(img, gold) {
    const w = 512, h = Math.round(512 * img.height / img.width);
    const [c, g] = makeCanvas(w + 8, h + 8);
    const [t, tg] = makeCanvas(w, h);
    tg.drawImage(img, 0, 0, w, h);
    tg.globalCompositeOperation = 'source-in';
    if (gold) {
        const gr = tg.createLinearGradient(0, 0, w * 0.4, h);
        gr.addColorStop(0, '#fff3b8'); gr.addColorStop(0.4, '#e2b840');
        gr.addColorStop(0.6, '#8a6612'); gr.addColorStop(1, '#f3d36c');
        tg.fillStyle = gr;
    } else {
        tg.fillStyle = '#3a1f16';
    }
    tg.fillRect(0, 0, w, h);
    if (!gold) {                               // relief : léger liseré clair en bas
        const [l, lg] = makeCanvas(w, h);
        lg.drawImage(img, 0, 0, w, h);
        lg.globalCompositeOperation = 'source-in';
        lg.fillStyle = 'rgba(255,210,170,.45)'; lg.fillRect(0, 0, w, h);
        g.drawImage(l, 4, 6);
    }
    g.drawImage(t, 4, 4);
    return tex(c);
}

// ---------- Moteur ----------
let renderer;
try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
} catch (e) {
    root.classList.remove('has-scene');
    throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0705);
scene.fog = new THREE.Fog(0x120a06, 11, 24);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;   // reflets sur l'or et l'étain
scene.environmentIntensity = 0.28;

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);

scene.add(new THREE.HemisphereLight(0x9a8a78, 0x2a1a10, 0.45));
const key = new THREE.DirectionalLight(0xffe0b8, 1.0);
key.position.set(-3, 8, 5);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 22 });
key.shadow.bias = -0.0006;
scene.add(key);
const rim = new THREE.DirectionalLight(0x7f9bd6, 0.55);       // lumière froide d'une fenêtre, derrière
rim.position.set(5, 5, -7);
scene.add(rim);

// ---------- Chargement des modèles (.glb, sinon reconstruction) ----------
const loader = new GLTFLoader();
const M = makeMaterials();
async function load(name) {
    let obj;
    try {
        const gltf = await loader.loadAsync('public/models/' + name + '.glb');
        obj = gltf.scene;
    } catch (e) {
        obj = BUILDERS[name](M);
    }
    obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return obj;
}

const names = ['table', 'binder', 'slipcase', 'candle', 'mug', 'die', 'dieRed', 'coin', 'bottle', 'scroll', 'inkwell', 'barrel'];
const parts = {};
await Promise.all(names.map(async (n) => { parts[n] = await load(n); }));

// Table + mur de taverne
parts.table.traverse((o) => { if (o.isMesh) { o.material.color.multiplyScalar(0.62); } });
scene.add(parts.table);
{
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x3a2417, roughness: 0.9 });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(50, 14), wallMat);
    wall.position.set(0, 5, -9.6);
    wall.receiveShadow = true;
    scene.add(wall);
    for (let i = -12; i <= 12; i++) {                              // planches verticales
        const plank = new THREE.Mesh(new THREE.BoxGeometry(0.06, 14, 0.05), new THREE.MeshStandardMaterial({ color: 0x1f120a, roughness: 1 }));
        plank.position.set(i * 2, 5, -9.55);
        scene.add(plank);
    }
}

// Bougie + lumière
const candle = parts.candle;
candle.position.set(-3.1, 0, -2.3);
scene.add(candle);
const flame = candle.getObjectByName('Flame');
// Vrai rendu de feu : cœur blanc-jaune, bords orange transparents, pointe qui ondule
const flameMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `
        uniform float uTime; varying float vH; varying vec3 vN; varying vec3 vV;
        void main() {
            vH = clamp(position.y / 0.4, 0.0, 1.0);
            vec3 p = position;
            p.x += sin(uTime * 13.0 + position.y * 22.0) * 0.016 * vH;
            p.z += cos(uTime * 11.0 + position.y * 19.0) * 0.016 * vH;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
        }`,
    fragmentShader: `
        varying float vH; varying vec3 vN; varying vec3 vV;
        void main() {
            float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.3);
            vec3 col = mix(vec3(1.0, 0.86, 0.42), vec3(1.0, 0.42, 0.04), smoothstep(0.0, 0.85, vH));
            col = mix(vec3(0.35, 0.55, 1.0), col, smoothstep(0.0, 0.14, vH));
            col = mix(col, vec3(0.9, 0.22, 0.02), smoothstep(0.7, 1.0, vH));
            float a = edge * (1.0 - smoothstep(0.55, 1.0, vH)) * 1.15;
            gl_FragColor = vec4(col * (0.75 + edge * 1.1), a);
        }`
});
if (flame) { flame.material = flameMat; flame.castShadow = false; flame.renderOrder = 5; }
const anchor = candle.getObjectByName('FlameAnchor');
const lightPos = (anchor ? anchor.position.clone() : new THREE.Vector3(0, 1.9, 0));
lightPos.y -= 0.1;
const candleLight = new THREE.PointLight(0xff9a3c, 48, 16, 1.5);
candleLight.position.copy(lightPos);
candle.add(candleLight);

// Autres objets de la table
const place = (obj, x, z, ry, s, y = 0) => { obj.position.set(x, y, z); obj.rotation.y = ry || 0; if (s) { obj.scale.setScalar(s); } scene.add(obj); return obj; };
place(parts.mug, -4.2, -0.6, 0.6);
place(parts.die, 1.55, 2.1, 0.5, 0, 0.17);
place(parts.dieRed, 2.0, 1.75, 1.2, 0, 0.17);
const die3 = parts.die.clone(); place(die3, -1.2, 2.5, 0.2, 0, 0.17);
place(parts.bottle, 0.6, -3.7, 0, 0.9);
place(parts.scroll, -3.7, 2.5, 0.25);
place(parts.inkwell, -4.2, 1.1, 0, 0.8);
place(parts.barrel, -5.6, -4.1, 0.4, 0.75);
const coinGroups = [];
function coinsAt(x, z, count, stacked) {
    const grp = new THREE.Group();
    scene.add(grp); coinGroups.push(grp);
    for (let i = 0; i < count; i++) {
        const c = parts.coin.clone();
        const st = i < stacked;
        c.position.set(x + (st ? 0 : (((i * 37) % 10) / 10 - 0.5) * 0.9), st ? i * 0.034 : 0, z + (st ? 0 : (((i * 53) % 10) / 10 - 0.5) * 0.7));
        c.rotation.y = i * 1.3;
        grp.add(c);
    }
}
coinsAt(0.2, 2.7, 12, 7);
coinsAt(3.0, 2.2, 8, 5);

// Boîte
const caseG = parts.slipcase;
const bh = T + 0.28;
caseG.position.set(3.9, bh / 2, -1.2);
caseG.rotation.y = -Math.PI / 2;                       // l'ouverture de la boîte regarde vers la table
scene.add(caseG);

// Objets cliquables de la table (voir props.js)
const props = createProps({ scene, camera, flame, candleLight, scroll: parts.scroll });
[parts.die, parts.dieRed, die3].forEach((d) => props.add(d, 'dice'));
coinGroups.forEach((g) => props.add(g, 'coins'));
props.setObstacles(() => (arcade.visible ? [[arcade.group.position.x, arcade.group.position.z, 1.0]] : []));
props.add(candle, 'candle'); props.add(parts.mug, 'mug'); props.add(parts.bottle, 'bottle');
props.add(parts.barrel, 'barrel'); props.add(parts.inkwell, 'inkwell');

// Carte qui brûle (suppression), console cachée (code Konami gravé dans la table), chats du tonneau
const arcade = createArcade({ scene, camera, loader });
const engraved = engraving();
engraved.position.set(2.7, 0.006, 3.2);
engraved.rotation.y = 0.04;
scene.add(engraved);
let cats = null;
createCats({ scene, camera, loader, barrel: parts.barrel })
    .then((c) => { cats = c; if (c) { props.setAction('barrel', () => c.barrelClick()); } })
    .catch(() => {});

// Classeur
const binder = parts.binder;
const cover = binder.getObjectByName('Cover');
const bodyW = W / 2 - SPINE_X;
scene.add(binder);
const reader = createReader(M, binder, cover);        // pages et cartes en 3D

// Recherche par nom : un champ gravé dans la couverture, au-dessus du logo (voir makeSearchSlot).
// La frappe passe par un vrai <input> caché (views/home.twig) ; la couverture n'en montre que le texte.
const searchInput = document.getElementById('binder-search-input');
let searchSlot = null;
let sortBar = null;
if (searchInput) {
    searchInput.addEventListener('input', () => {
        const found = reader.setFilter(searchInput.value);
        if (searchSlot) { searchSlot.setResult(searchInput.value.trim() === '' ? '' : (found === 0 ? 'Aucune carte' : found + (found > 1 ? ' cartes' : ' carte'))); }
    });
    // Les touches tapées ici ne doivent pas tourner les pages ni compter pour le code Konami
    searchInput.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Escape' || e.key === 'Enter') { searchInput.blur(); }
    });
}

// Champ de recherche gravé dans le cuir de la couverture (texture dessinée sur un canvas)
function makeSearchSlot(logoHeight, coverWidth) {
    const W2 = 1024, H2 = 150;
    const [cv, g] = makeCanvas(W2, H2);
    const texture = new THREE.CanvasTexture(cv);
    texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
    const width = coverWidth * 0.72, height = width * H2 / W2;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height),
        new THREE.MeshStandardMaterial({ map: texture, transparent: true, roughness: 0.75 }));
    const group = new THREE.Group();
    mesh.position.y = logoHeight / 2 + height * 0.5 + 0.28;           // au-dessus du logo
    group.add(mesh);
    let result = '', lastKey = '';

    function draw(text, focused, caret) {
        g.clearRect(0, 0, W2, H2);
        const r = 28, x = 8, y = 8, w = W2 - 16, h = H2 - 16;
        const path = () => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
        path(); g.fillStyle = 'rgba(255,215,170,.35)'; g.save(); g.translate(0, 3); g.fill(); g.restore();        // lèvre claire en bas : le creux
        path(); const gr = g.createLinearGradient(0, y, 0, y + h);
        gr.addColorStop(0, '#1a0c06'); gr.addColorStop(0.5, '#2a150b'); gr.addColorStop(1, '#3a1d10');
        g.fillStyle = gr; g.fill();
        g.save(); path(); g.clip();                                                                                     // ombre intérieure en haut
        const sh = g.createLinearGradient(0, y, 0, y + 26); sh.addColorStop(0, 'rgba(0,0,0,.65)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = sh; g.fillRect(x, y, w, 26); g.restore();
        path(); g.lineWidth = 3; g.strokeStyle = focused ? 'rgba(240,200,110,.85)' : 'rgba(200,150,70,.45)'; g.stroke();
        // loupe gravée
        g.strokeStyle = '#d9a95a'; g.lineWidth = 7; g.lineCap = 'round';
        g.beginPath(); g.arc(78, H2 / 2 - 6, 17, 0, 7); g.stroke();
        g.beginPath(); g.moveTo(91, H2 / 2 + 7); g.lineTo(106, H2 / 2 + 22); g.stroke();
        // texte gravé : ombre claire décalée vers le bas, puis le creux foncé
        g.font = '56px Georgia, serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
        const shown = text === '' ? 'Chercher une carte…' : text;
        const tx = 134, ty = H2 / 2 + 2;
        let clipped = shown;
        while (clipped.length > 1 && g.measureText(clipped).width > W2 - tx - 250) { clipped = clipped.slice(1); }
        g.fillStyle = 'rgba(255,215,170,.28)'; g.fillText(clipped, tx, ty + 2);
        g.fillStyle = text === '' ? '#8a6a3e' : '#e8c27a'; g.fillText(clipped, tx, ty);
        if (focused && caret) { g.fillRect(tx + g.measureText(text === '' ? '' : clipped).width + 4, ty - 26, 4, 52); }
        if (result !== '') {
            g.font = '34px Georgia, serif'; g.textAlign = 'right';
            g.fillStyle = 'rgba(255,215,170,.28)'; g.fillText(result, W2 - 36, ty + 2);
            g.fillStyle = '#b98f4e'; g.fillText(result, W2 - 36, ty);
        }
        texture.needsUpdate = true;
    }
    draw('', false, false);
    return {
        group,
        setResult(text) { result = text; lastKey = ''; },
        // appelée à chaque image : on ne redessine que si quelque chose a changé
        update(sec, text, focused) {
            const caret = Math.floor(sec * 2) % 2 === 0;
            const key = text + '|' + focused + '|' + (focused && caret) + '|' + result;
            if (key !== lastKey) { lastKey = key; draw(text, focused, caret); }
        },
        hit(raycaster) { return raycaster.intersectObject(mesh, false).length > 0; }
    };
}

// Choix de l'ordre des cartes : une rangée de boutons gravés sous le logo, celui qui est actif est doré
const SORT_CHOICES = [['added', 'Ajout'], ['name', 'Nom'], ['rarity', 'Rareté'], ['extension', 'Extension'], ['cost', 'Coût'], ['color', 'Couleur']];
function makeSortBar(logoHeight, coverWidth) {
    const W2 = 1024, H2 = 150;
    const [cv, g] = makeCanvas(W2, H2);
    const texture = new THREE.CanvasTexture(cv);
    texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
    const width = coverWidth * 0.72, height = width * H2 / W2;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height),
        new THREE.MeshStandardMaterial({ map: texture, transparent: true, roughness: 0.75 }));
    const group = new THREE.Group();
    mesh.position.y = -(logoHeight / 2 + height * 0.5 + 0.28);        // sous le logo
    group.add(mesh);
    let active = 'added', hover = -1;
    const rects = [];                                                  // position de chaque bouton dans la texture (en pixels)

    function draw() {
        g.clearRect(0, 0, W2, H2);
        g.font = '42px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        // largeur de chaque bouton : son texte plus de la marge, le tout réparti sur la largeur disponible
        const gap = 14, pad = 30, widths = SORT_CHOICES.map(([, label]) => g.measureText(label).width + pad * 2);
        const scale = (W2 - 16 - gap * (SORT_CHOICES.length - 1)) / widths.reduce((a, b) => a + b, 0);
        let x = 8;
        SORT_CHOICES.forEach(([key, label], i) => {
            const w = widths[i] * scale, y = 24, h = H2 - 48, on = key === active;
            rects[i] = { x0: x, x1: x + w };
            g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, 22) : g.rect(x, y, w, h);
            g.fillStyle = 'rgba(255,215,170,.35)'; g.save(); g.translate(0, 3); g.fill(); g.restore();
            const gr = g.createLinearGradient(0, y, 0, y + h);
            if (on) { gr.addColorStop(0, '#f0c765'); gr.addColorStop(1, '#b8872c'); }
            else { gr.addColorStop(0, hover === i ? '#3a1d10' : '#1a0c06'); gr.addColorStop(1, hover === i ? '#4a2514' : '#2e180d'); }
            g.fillStyle = gr; g.fill();
            g.lineWidth = 3; g.strokeStyle = on ? 'rgba(255,230,160,.9)' : 'rgba(200,150,70,.5)'; g.stroke();
            g.fillStyle = on ? '#2a1204' : '#e8c27a'; g.fillText(label, x + w / 2, y + h / 2 + 2);
            x += w + gap;
        });
        texture.needsUpdate = true;
    }
    draw();
    // numéro du bouton sous le pointeur (ou -1)
    function indexAt(raycaster) {
        const hit = raycaster.intersectObject(mesh, false)[0];
        if (!hit || !hit.uv) { return -1; }
        const px = hit.uv.x * W2;
        return rects.findIndex((r) => px >= r.x0 && px <= r.x1);
    }
    return {
        group,
        indexAt,
        get active() { return active; },
        set(key) { active = key; draw(); },
        setHover(i) { if (i !== hover) { hover = i; draw(); } }
    };
}

// Logos (public/img/logo.png)
const logoImg = new Image();
logoImg.onload = () => {
    const ratio = logoImg.height / logoImg.width;
    const lw = 0.72, lh = lw * ratio;
    const front = new THREE.Mesh(new THREE.PlaneGeometry(lw * 1.0156, lh * 1.0156),
        new THREE.MeshStandardMaterial({ map: logoTexture(logoImg, false), transparent: true, roughness: 0.6 }));
    front.rotation.x = -Math.PI / 2;
    front.position.set(bodyW * 0.4, C / 2 + 0.004, -0.15);
    cover.add(front);
    const inside = new THREE.Mesh(new THREE.PlaneGeometry(lw * 0.62, lh * 0.62),
        new THREE.MeshStandardMaterial({ map: logoTexture(logoImg, true), transparent: true, roughness: 0.3, metalness: 0.5 }));
    inside.rotation.set(Math.PI / 2, 0, Math.PI);
    inside.position.set(bodyW * 0.5, -C / 2 - 0.006, 0);
    cover.add(inside);
    if (searchInput) {
        searchSlot = makeSearchSlot(lw * 0.62 * ratio, bodyW);
        searchSlot.group.position.set(bodyW * 0.5, -C / 2 - 0.006, 0);
        searchSlot.group.rotation.set(Math.PI / 2, 0, Math.PI);
        cover.add(searchSlot.group);
        sortBar = makeSortBar(lw * 0.62 * ratio, bodyW);
        sortBar.group.position.set(bodyW * 0.5, -C / 2 - 0.006, 0);
        sortBar.group.rotation.set(Math.PI / 2, 0, Math.PI);
        cover.add(sortBar.group);
    }
    const onCase = new THREE.Mesh(new THREE.PlaneGeometry(lw * 0.9, lh * 0.9),
        new THREE.MeshStandardMaterial({ map: logoTexture(logoImg, false), transparent: true, roughness: 0.6 }));
    onCase.rotation.set(-Math.PI / 2, 0, Math.PI / 2);          // le logo reste droit (couronne vers le fond de la table)
    onCase.position.set(0, bh / 2 + 0.07 + 0.02 + 0.003, 0.05);
    caseG.add(onCase);
};
logoImg.src = 'public/img/logo.png';

// Poussières dans la lumière
const DUST = 160;
const dustPos = new Float32Array(DUST * 3), dustSeed = [];
for (let i = 0; i < DUST; i++) {
    dustPos.set([(Math.random() - 0.5) * 11 - 1, 0.4 + Math.random() * 4.6, -5 + Math.random() * 8], i * 3);
    dustSeed.push(Math.random() * 100);
}
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ map: glowTexture(), size: 0.12, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
scene.add(dust);

// ---------- Mise en page, caméra ----------
function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 1.2 ? 52 : 38;
    camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

const slotCase = new THREE.Vector3(3.9, bh / 2, -1.2);
const slotOut = new THREE.Vector3(3.9 - 3.5, bh / 2, -1.2);        // il sort par le côté de la boîte, la reliure en premier
const slotTable = new THREE.Vector3(-0.2, T / 2, 0.05);              // posé un peu plus loin, vers la bouteille
const readPos = new THREE.Vector3(-SPINE_X, T / 2, -0.3);          // l'ouvrage ouvert est centré sur l'écran
const camStart = new THREE.Vector3(0.6, 3.4, 11.5), camPlay = new THREE.Vector3(0, 5.9, 7.2);
const camLook = new THREE.Vector3(0, 0.3, 0);
const camRead = new THREE.Vector3(0, 5.6, 1.48);          // l'ouvrage ouvert est centré sur l'écran et remplit mieux la fenêtre
const lookRead = new THREE.Vector3(0, 0, -0.37);

// ---------- Déroulement ----------
const INTRO = 5.2;
const closeBtn = document.getElementById('scene-close');
const FREEZE = new URLSearchParams(location.search).has('t') ? Number(new URLSearchParams(location.search).get('t')) : null;
let startTime = performance.now() / 1000;
let state = 'intro';           // intro -> idle <-> opening/reading/closing
let openAmt = 0, lastSec = 0;
let mx = 0, my = 0;
const look = new THREE.Vector3();
// Pendant une partie sur la console, la caméra s'approche de l'écran (arcade:start) puis revient (arcade:stop)
let arcadeWanted = false, arcadeZoom = 0;
document.addEventListener('arcade:start', () => { arcadeWanted = true; });
document.addEventListener('arcade:stop', () => { arcadeWanted = false; });

// Place le classeur selon l'avancement de l'introduction (t) puis selon son ouverture (o)
function layout(t) {
    const out = seg(t, 1.0, 3.0);          // le classeur glisse hors de la boîte, sans se soulever
    const lift = seg(t, 3.0, 4.6);         // puis il glisse sur la table jusqu'à sa place (il se tourne un peu)
    binder.position.copy(slotCase).lerp(slotOut, ease(out));
    binder.position.lerp(slotTable, ease(lift));
    binder.rotation.y = lerp(0, 0.5, ease(lift));
    binder.rotation.z = 0;
    camera.position.copy(camStart).lerp(camPlay, seg(t, 0, 3.8));
    look.copy(camLook);
}

// Le dos arrondi (et ses bandes dorées) : quand le classeur s'ouvre, il s'aplatit sous les pages
const spineParts = ['Spine', 'SpinePlate', 'SpineBand0', 'SpineBand1', 'SpineBand2', 'SpineBand3', 'SpineBand4', 'SpineBand5']
    .map((n) => binder.getObjectByName(n)).filter(Boolean)
    .map((o) => ({ o, sy: o.scale.y }));

function flattenSpine(f) {
    spineParts.forEach((p) => {
        p.o.scale.y = lerp(p.sy, 0.02, f);
        p.o.position.y = lerp(0, -T / 2 + 0.03, f);
        p.o.visible = p.o.name === 'Spine' || f < 0.25;      // les dorures passent sous le dos et disparaissent
    });
}

function applyOpen(o) {
    const e = ease(o);
    flattenSpine(seg(e, 0.15, 0.7));
    cover.rotation.z = seg(e, 0.02, 0.85) * Math.PI;
    cover.position.y = lerp(T / 2 - C / 2, -T / 2 + C / 2, seg(e, 0.3, 0.95));
    binder.position.copy(slotTable).lerp(readPos, e);
    binder.rotation.y = lerp(0.5, 0, e);
    camera.position.copy(camPlay).lerp(camRead, e);
    look.copy(camLook).lerp(lookRead, e);
    reader.setOpen(e);
}

function frame(now) {
    const sec = now / 1000;
    const dt = Math.min(0.3, sec - lastSec); lastSec = sec;
    const t = FREEZE !== null ? FREEZE : sec - startTime;      // ?t=2 dans l'adresse : fige l'introduction à 2 secondes (pour les tests)
    const f = Math.sin(sec * 11) * 0.5 + Math.sin(sec * 23.7) * 0.3 + Math.sin(sec * 7.3) * 0.2;
    flameMat.uniforms.uTime.value = sec;
    if (flame) { flame.scale.set(1.25 + f * 0.1, 1.15 + f * 0.2, 1.25 + f * 0.1); }
    candleLight.intensity = 48 + f * 8;
    const pos = dustGeo.attributes.position;
    for (let i = 0; i < DUST; i++) {
        pos.setY(i, pos.getY(i) + Math.sin(sec * 0.4 + dustSeed[i]) * 0.0016 + 0.0009);
        pos.setX(i, pos.getX(i) + Math.cos(sec * 0.3 + dustSeed[i]) * 0.0014);
        if (pos.getY(i) > 5.2) { pos.setY(i, 0.3); }
    }
    pos.needsUpdate = true;

    if (state === 'intro' || state === 'idle') {
        layout(Math.min(t, INTRO));
        if (t >= INTRO && state === 'intro') { state = 'idle'; }
    }
    if (state === 'opening') {
        openAmt = Math.min(1, openAmt + dt / 2.2);
        if (openAmt >= 1) { state = 'reading'; closeBtn.classList.add('show'); }
    }
    if (state === 'rewinding' && !reader.busy) { state = 'closing'; }   // les pages sont revenues au début : la couverture peut se fermer
    if (state === 'closing') {
        openAmt = Math.max(0, openAmt - dt / 2.0);
        if (openAmt <= 0) { state = 'idle'; }
    }
    if (state === 'opening' || state === 'reading' || state === 'rewinding' || state === 'closing') { applyOpen(openAmt); }
    if (state === 'idle' || state === 'intro') { applyOpen(0); layout(Math.min(t, INTRO)); }
    arcadeZoom = clamp(arcadeZoom + (arcadeWanted && state === 'idle' ? dt : -dt) / 1.2, 0, 1);
    if (arcadeZoom > 0) {
        const e = ease(arcadeZoom);
        camera.position.lerp(arcade.camPos(camera.aspect), e);
        look.lerp(arcade.camLook(), e);
    }
    const still = 1 - ease(arcadeZoom);                                    // la souris ne fait plus bouger la caméra pendant une partie
    camera.position.x += mx * 0.3 * (state === 'reading' ? 0.5 : 1) * still;
    camera.position.y += my * -0.18 * still;
    props.update(dt);
    arcade.update(dt);
    if (cats) { cats.update(dt); }
    reader.update(sec);
    if (searchSlot) { searchSlot.update(sec, searchInput.value, document.activeElement === searchInput); }
    camera.lookAt(look);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
}

// ---------- Interaction ----------
const ray = new THREE.Raycaster();
const pointer = new THREE.Vector2();
function aim(event) {
    pointer.set((event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1);
    ray.setFromCamera(pointer, camera);
}
// Three.js compte aussi les objets cachés (visible = false) dans un clic : on ne garde que ceux qui sont vraiment affichés
function isShown(o) { for (let p = o; p; p = p.parent) { if (!p.visible) { return false; } } return true; }
// Le champ gravé n'est cliquable que sur la première page (sinon les pages le recouvrent)
function overSearch(event) {
    if (!searchSlot || reader.turned !== 0 || reader.busy) { return false; }
    aim(event);
    return searchSlot.hit(ray);
}
// Numéro du bouton de tri sous la souris (-1 si aucun) ; même règle que pour le champ de recherche
function overSort(event) {
    if (!sortBar || reader.turned !== 0 || reader.busy) { return -1; }
    aim(event);
    return sortBar.indexAt(ray);
}
function overBinder(event) { aim(event); return ray.intersectObject(binder, true).some((h) => isShown(h.object)); }
function overPage(event) {
    aim(event);
    const hit = ray.intersectObjects(reader.pickables(), false)[0];
    return hit ? hit.object : null;
}
let busyCard = false;

const zoomOpen = () => busyCard || (window.Binder && window.Binder.isZoomOpen());

canvas.addEventListener('pointermove', (e) => {
    mx = (e.clientX / window.innerWidth - 0.5) * 2;
    my = (e.clientY / window.innerHeight - 0.5) * 2;
    if (state === 'idle') {
        aim(e);
        canvas.style.cursor = (overBinder(e) || props.pick(e) || (cats && cats.hover(e)) || arcade.hover(ray)) ? 'pointer' : 'default';
    }
    if (state === 'reading' && !zoomOpen()) {
        const o = overPage(e);
        reader.setHover(o && o.userData.kind === 'card' ? o : null);
        const sortIndex = overSort(e);
        if (sortBar) { sortBar.setHover(sortIndex); }
        canvas.style.cursor = (o || overSearch(e) || sortIndex >= 0) ? 'pointer' : 'default';
    }
});

canvas.addEventListener('click', (e) => {
    if (state === 'intro') { startTime -= INTRO; return; }
    if (arcade.playing) { aim(e); arcade.gameClick(ray); return; }          // pendant une partie, seul le bouton Quitter de l'écran répond
    if (state === 'idle' && cats && cats.click(e)) { return; }
    if (state === 'idle') { aim(e); if (arcade.click(e, ray)) { return; } }
    if (state === 'idle' && overBinder(e)) { openBinder(); return; }
    if (state === 'idle' && props.click(e)) { return; }
    if (state === 'reading' && !zoomOpen() && overSearch(e)) { searchInput.focus({ preventScroll: true }); return; }
    if (state === 'reading' && !zoomOpen()) {
        const choice = overSort(e);
        if (choice >= 0) { sortBar.set(SORT_CHOICES[choice][0]); reader.setSort(SORT_CHOICES[choice][0]); return; }
    }
    if (state === 'reading' && !zoomOpen()) {
        const o = overPage(e);
        if (!o) { return; }
        if (o.userData.kind === 'corner') { reader.turn(o.userData.dir); return; }
        // une carte : elle glisse hors de sa pochette vers le haut, puis vient devant le joueur
        const card = o;
        busyCard = true; reader.setHover(null); reader.slide(card, 1);
        window.setTimeout(function () {
            const rect = reader.screenRect(card, camera);
            card.visible = false;
            busyCard = false;
            window.Binder.openCard(card.userData.pocket, rect, function () {
                card.visible = true;
                reader.slide(card, 0);                                    // elle rentre dans sa pochette
            });
        }, 520);
    }
});

// Code Konami : ↑ ↑ ↓ ↓ ← → ← → B A (gravé dans le bois de la table)
let konamiPos = 0;
window.addEventListener('keydown', (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key === KONAMI[konamiPos]) {
        konamiPos++;
        if (konamiPos === KONAMI.length) { konamiPos = 0; arcade.toggle(); }
    } else {
        konamiPos = key === KONAMI[0] ? 1 : 0;
    }
});

window.addEventListener('keydown', (e) => {
    if (arcade.playing) { return; }
    if (state === 'idle' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openBinder(); }
    if (state === 'reading' && !zoomOpen()) {
        if (e.key === 'ArrowRight') { reader.turn(1); }
        if (e.key === 'ArrowLeft') { reader.turn(-1); }
    }
});

function openBinder() {
    state = 'opening';
   
    canvas.style.cursor = 'default';
}

function closeBinder() {
    if (state !== 'reading' || reader.busy || zoomOpen()) { return; }
    // Si on est sur une autre page que la première, on tourne d'abord les pages jusqu'au début
    if (searchInput) { searchInput.blur(); }
    state = reader.turnTo(0) ? 'rewinding' : 'closing';
    closeBtn.classList.remove('show');
    reader.setHover(null);
}
closeBtn.addEventListener('click', closeBinder);

startTime = performance.now() / 1000;
requestAnimationFrame(frame);
