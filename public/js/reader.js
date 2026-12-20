// =========================================================
// Pages et cartes en 3D : les feuilles du classeur ouvert.
// Les cartes viennent des éléments de la page (views/home.twig,
// cachés quand la scène 3D est active) : même données, même zoom.
// =========================================================
import * as THREE from 'three';
import { W, H, T, C, SPINE_X } from './models.js';
import { statsCanvas } from './stats.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * (3 - 2 * t);

export const HX = SPINE_X + 0.07;                    // charnière des feuilles
export const PAGE_W = W / 2 - 0.1 - HX;              // largeur d'une page
export const PAGE_H = H - 0.16;                      // hauteur d'une page
const Y_BASE = -T / 2 + C;                           // dessus de la couverture arrière
const TB = T - C * 2 - 0.03;                         // épaisseur totale des pages

// Disposition des poches 3 x 3
const CAV_W = 0.58, CAV_H = 0.8;
const GAP_X = (PAGE_W - 3 * CAV_W) / 4, GAP_Z = (PAGE_H - 3 * CAV_H) / 4;
const CARD_W = 0.56, CARD_H = 0.78;
const cavityX = (c) => GAP_X + c * (CAV_W + GAP_X) + CAV_W / 2;                 // depuis le bord gauche de la page
const cavityZ = (r) => -PAGE_H / 2 + GAP_Z + r * (CAV_H + GAP_Z) + CAV_H / 2;

function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return [c, c.getContext('2d')];
}

function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// Fond d'une page : tissu gris + poches + numéro
function pageTexture(number) {
    const S = 400, w = Math.round(PAGE_W * S), h = Math.round(PAGE_H * S);
    const [c, g] = makeCanvas(w, h);
    g.fillStyle = '#3d3f44'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1;
    for (let i = -h; i < w; i += 5) {                           // tissage
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke();
        g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke();
    }
    for (let r = 0; r < 3; r++) {
        for (let col = 0; col < 3; col++) {
            const x = (cavityX(col) - CAV_W / 2) * S, y = (cavityZ(r) + PAGE_H / 2 - CAV_H / 2) * S;
            roundRect(g, x - 5, y - 5, CAV_W * S + 10, CAV_H * S + 10, 12);
            g.fillStyle = 'rgba(0,0,0,.5)'; g.fill();
            g.strokeStyle = 'rgba(200,205,215,.35)'; g.lineWidth = 2; g.stroke();
        }
    }
    g.fillStyle = 'rgba(255,255,255,.35)'; g.font = `${Math.round(S * 0.07)}px Georgia, serif`;
    g.textAlign = 'center'; g.fillText(String(number), w / 2, h - S * 0.045);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
}

// Dos de carte dessiné par le code (utilisé si public/img/card-back.png est absent)
function fallbackBack() {
    const [c, g] = makeCanvas(252, 352);
    g.fillStyle = '#1b130f'; g.fillRect(0, 0, 252, 352);
    g.strokeStyle = '#8a6a2e'; g.lineWidth = 6; g.strokeRect(10, 10, 232, 332);
    const gr = g.createRadialGradient(126, 176, 5, 126, 176, 120);
    gr.addColorStop(0, '#7a3a1c'); gr.addColorStop(1, '#2a160d');
    g.fillStyle = gr; g.beginPath(); g.ellipse(126, 176, 92, 130, 0, 0, 7); g.fill();
    g.strokeStyle = '#d3a84a'; g.lineWidth = 3; g.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

// Carte de remplacement si l'image ne peut pas être chargée
function placeholderFront(data) {
    const [c, g] = makeCanvas(252, 352);
    g.fillStyle = '#d9cfae'; g.fillRect(0, 0, 252, 352);
    g.strokeStyle = '#1a1209'; g.lineWidth = 12; g.strokeRect(6, 6, 240, 340);
    g.fillStyle = '#1a1209'; g.font = 'bold 22px Georgia, serif'; g.textAlign = 'left';
    g.fillText((data.name || '').slice(0, 20), 22, 46);
    g.textAlign = 'right'; g.font = '18px Georgia, serif'; g.fillText(data.cost || '', 232, 46);
    g.fillStyle = '#8a7a58'; g.fillRect(22, 62, 208, 140);
    g.fillStyle = '#1a1209'; g.textAlign = 'left'; g.font = '16px Georgia, serif';
    g.fillText((data.types || '').slice(0, 26), 22, 226);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

// Une image n'est téléchargée que quand on appelle start() : le classeur ne charge que les pages proches de celle qu'on lit.
const textures = new Map();
function textureEntry(url, fallback, onDone) {
    if (textures.has(url)) { return textures.get(url); }
    const t = new THREE.Texture();
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const entry = { texture: t, started: false, start() { if (!entry.started) { entry.started = true; tryLoad(url, !/^https?:/i.test(url)); } } };
    textures.set(url, entry);
    const tryLoad = (src, last) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => { t.image = img; t.needsUpdate = true; if (onDone) { onDone(); } };
        img.onerror = () => {
            if (!last) { tryLoad('img.php?url=' + encodeURIComponent(url), true); return; }   // plan B : passage par le serveur
            t.image = fallback().image; t.needsUpdate = true;
        };
        img.src = src;
    };
    return entry;
}
function loadTexture(url, fallback, onDone) {
    const entry = textureEntry(url, fallback, onDone);
    entry.start();
    return entry.texture;
}

export function createReader(M, binder, cover) {
    const group = new THREE.Group(); group.name = 'Reader';
    binder.add(group);
    const oldBlock = binder.getObjectByName('PageBlock');
    if (oldBlock) { oldBlock.visible = false; }

    // ----- Lecture des données (liste des cartes dans la page) -----
    const allItems = Array.from(document.querySelectorAll('#card-list .card-item'));
    const backEl = document.querySelector('.zoom-back');
    const backUrl = (backEl && backEl.getAttribute('src')) || 'public/img/card-back.png';
    const backTexture = loadTexture(backUrl, fallbackBack);

    // ----- Blocs de pages (tranche) -----
    const edgeMats = [M.pageEdge, M.pageEdge, M.pageDark, M.pageDark, M.pageEdge, M.pageEdge];
    const mkBlock = (x) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W, 1, PAGE_H - 0.02), edgeMats);
        m.position.x = x; m.castShadow = true; m.receiveShadow = true; group.add(m);
        return m;
    };
    const LEFT_SHIFT = 0.07;                             // petit jeu au centre, comme entre deux pages d'un livre
    const right = mkBlock(HX + PAGE_W / 2 + 0.002);
    const left = mkBlock(HX - LEFT_SHIFT - PAGE_W / 2 - 0.002);

    // ----- Statistiques gravées sur la dernière page (le cuir de la couverture arrière) -----
    const statsTexture = new THREE.CanvasTexture(statsCanvas(allItems, 800, Math.round(800 * PAGE_H / PAGE_W)));
    statsTexture.colorSpace = THREE.SRGBColorSpace; statsTexture.anisotropy = 8;
    const statsPanel = new THREE.Mesh(new THREE.PlaneGeometry(PAGE_W, PAGE_H).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({ map: statsTexture, transparent: true, roughness: 0.8 }));
    statsPanel.position.set(HX + PAGE_W / 2, Y_BASE + 0.006, 0);
    statsPanel.visible = false; statsPanel.raycast = () => {};
    group.add(statsPanel);

    // ----- Feuilles souples -----
    const SEG = 16;                                       // la feuille est découpée en 16 bandes qui se plient
    const cardGeo = new THREE.BoxGeometry(CARD_W, 0.012, CARD_H);
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x15110d, roughness: 0.6 });
    const cornerShape = new THREE.Shape();
    cornerShape.moveTo(0, 0); cornerShape.lineTo(0.34, 0); cornerShape.lineTo(0, 0.34); cornerShape.lineTo(0, 0);
    const cornerGeo = new THREE.ShapeGeometry(cornerShape);
    cornerGeo.rotateX(-Math.PI / 2);
    const cornerMat = new THREE.MeshStandardMaterial({ color: 0xf2e8d0, roughness: 0.8, side: THREE.DoubleSide });
    const glossMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, roughness: 0.05, clearcoat: 1, depthWrite: false });

    const leaves = [];
    const cards = [];
    let pageNumber = 0;
    let n = 1;                                            // nombre de feuilles (change quand on filtre les cartes)

    // Chaque objet d'une feuille : position sur la page (xf le long de la page, h hauteur, z) ; back = verso
    function addPageObject(leaf, obj, xf, h, z, back) {
        obj.userData.place = { xf, h, z, back };
        leaf.add(obj); leaf.userData.objs.push(obj);
    }

    function buildFace(leaf, pockets, number, back) {
        const geo = new THREE.PlaneGeometry(PAGE_W, PAGE_H, SEG, 1).rotateX(-Math.PI / 2);
        const plane = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: pageTexture(number), roughness: 0.7 }));
        plane.receiveShadow = true; plane.frustumCulled = false;
        plane.userData.flex = { back, h: 0.004, base: geo.attributes.position.array.slice() };
        leaf.add(plane); leaf.userData.planes.push(plane);

        pockets.forEach((el, i) => {                                 // une poche vide reste vide : rien derrière la carte
            const x = cavityX(i % 3), z = cavityZ(Math.floor(i / 3));
            const data = el.dataset;
            const entry = textureEntry(data.img, () => placeholderFront(data));
            leaf.userData.loaders.push(entry.start);                   // l'image ne sera téléchargée que quand la feuille sera proche
            const map = entry.texture;
            const front = new THREE.Mesh(cardGeo, [darkMat, darkMat, new THREE.MeshStandardMaterial({ map, roughness: 0.45 }), darkMat, darkMat, darkMat]);
            front.castShadow = true;
            front.userData = { kind: 'card', pocket: el, xf: x, baseH: 0.022, baseZ: z, lift: 0, slide: 0, slideTarget: 0 };
            addPageObject(leaf, front, x, 0.022, z, back);
            cards.push(front);
        });
        const gloss = new THREE.Mesh(new THREE.PlaneGeometry(PAGE_W, PAGE_H).rotateX(-Math.PI / 2), glossMat);
        gloss.raycast = () => {};
        addPageObject(leaf, gloss, PAGE_W / 2, 0.05, 0, back);
        const corner = new THREE.Mesh(cornerGeo, cornerMat);         // coin plié : clic = tourner
        corner.userData = { kind: 'corner', dir: back ? -1 : 1 };
        corner.scale.x = back ? 1 : -1;
        addPageObject(leaf, corner, back ? 0 : PAGE_W, 0.03, PAGE_H / 2, back);
        return corner;
    }

    // Carte à deux faces (images Scryfall) : son dos est son autre face. L'adresse ne change que par "front" / "back".
    function otherSide(url) {
        if (url.indexOf('/front/') !== -1) { return url.replace('/front/', '/back/'); }
        if (url.indexOf('/back/') !== -1) { return url.replace('/back/', '/front/'); }
        return '';
    }
    // Charge l'autre face (une seule fois par adresse) puis la donne aux matériaux qui l'attendent.
    // Si l'image n'existe pas (carte normale), les matériaux gardent le dos habituel.
    const faceTextures = new Map();
    function useOtherFace(material, url) {
        const other = otherSide(url);
        if (other === '') { return; }
        let entry = faceTextures.get(other);
        if (!entry) {
            entry = { texture: null, failed: false, waiting: [] };
            faceTextures.set(other, entry);
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
                const t = new THREE.Texture(img);
                t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
                entry.texture = t;
                entry.waiting.forEach((m) => { m.map = t; m.needsUpdate = true; });
                entry.waiting = [];
            };
            img.onerror = () => { entry.failed = true; entry.waiting = []; };
            img.src = other;
        }
        if (entry.texture) { material.map = entry.texture; material.needsUpdate = true; }
        else if (!entry.failed) { entry.waiting.push(material); }
    }

    // Le dos de nos cartes : vu depuis l'autre face de la feuille, à travers la poche de l'autre côté.
    // Il est toujours là, même si cette poche-là contient une carte : on le voit quand on soulève cette carte.
    function addBacks(leaf, pockets, otherPockets, otherIsBack) {
        pockets.forEach((el, i) => {
            const c = i % 3, r = Math.floor(i / 3);
            const material = new THREE.MeshStandardMaterial({ map: backTexture, roughness: 0.5 });
            const url = el.dataset.img || '';
            leaf.userData.loaders.push(() => useOtherFace(material, url));
            const m = new THREE.Mesh(cardGeo, [darkMat, darkMat, material, darkMat, darkMat, darkMat]);
            addPageObject(leaf, m, PAGE_W - cavityX(c), 0.01, cavityZ(r), otherIsBack);
        });
    }

    // Construit les feuilles pour une liste de cartes (toutes, ou celles de la recherche)
    function build(items) {
        // 9 cartes par page, 2 pages (recto / verso) par feuille ; au moins une feuille
        const pageList = [];
        for (let i = 0; i < Math.max(items.length, 1); i += 9) { pageList.push(items.slice(i, i + 9)); }
        const leafData = [];
        for (let i = 0; i < pageList.length; i += 2) { leafData.push([pageList[i] || [], pageList[i + 1] || []]); }
        pageNumber = 0;
        leafData.forEach(([front, back]) => {
            const leaf = new THREE.Group();
            leaf.position.x = HX;
            leaf.userData = { objs: [], planes: [], loaders: [], loaded: false };
            const cf = buildFace(leaf, front, ++pageNumber, false);
            const cb = buildFace(leaf, back, ++pageNumber, true);
            addBacks(leaf, front, back, true);               // verso : dos des cartes du recto
            addBacks(leaf, back, front, false);              // recto : dos des cartes du verso
            leaf.userData.cornerFront = cf; leaf.userData.cornerBack = cb;
            group.add(leaf); leaves.push(leaf);
        });
        n = leaves.length;
    }

    // Retire les feuilles actuelles (les images des cartes restent en mémoire : elles servent encore)
    function clearLeaves() {
        leaves.forEach((leaf) => {
            group.remove(leaf);
            leaf.userData.planes.forEach((plane) => { plane.geometry.dispose(); plane.material.map.dispose(); plane.material.dispose(); });
        });
        leaves.length = 0;
        cards.length = 0;
    }
    build(allItems);

    // ----- Plier la feuille -----
    // La feuille est souple : son bord libre est en retard sur la charnière (comme du papier qu'on tourne).
    const profX = new Float32Array(SEG + 1), profY = new Float32Array(SEG + 1), profA = new Float32Array(SEG + 1);
    function profile(p) {
        const lag = 1.15 * Math.sin(p * Math.PI);
        let x = 0, y = 0;
        profX[0] = 0; profY[0] = 0; profA[0] = p * Math.PI;
        for (let i = 0; i < SEG; i++) {
            const s = (i + 0.5) / SEG;
            const th = p * Math.PI - lag * s * s;
            x += (PAGE_W / SEG) * Math.cos(th); y += (PAGE_W / SEG) * Math.sin(th);
            profX[i + 1] = x; profY[i + 1] = y; profA[i + 1] = p * Math.PI - lag * Math.min(1, (i + 1) / SEG) ** 2;
        }
    }
    function at(s) {                                        // position et angle le long de la feuille (s de 0 à 1)
        const f = clamp(s, 0, 1) * SEG, i = Math.min(SEG - 1, Math.floor(f)), t = f - i;
        return [profX[i] + (profX[i + 1] - profX[i]) * t, profY[i] + (profY[i + 1] - profY[i]) * t, profA[i] + (profA[i + 1] - profA[i]) * t];
    }

    function flexLeaf(leaf, p) {
        profile(p);
        leaf.userData.planes.forEach((plane) => {
            const { back, h, base } = plane.userData.flex;
            const pos = plane.geometry.attributes.position;
            for (let v = 0; v < pos.count; v++) {
                const xf = base[v * 3] + PAGE_W / 2, zf = base[v * 3 + 2];
                const s = (back ? PAGE_W - xf : xf) / PAGE_W;
                const [px, py, a] = at(s);
                const off = back ? -h : h;
                pos.setXYZ(v, px - Math.sin(a) * off, py + Math.cos(a) * off, zf);
            }
            pos.needsUpdate = true;
            plane.geometry.computeVertexNormals();
        });
        leaf.userData.objs.forEach((o) => {
            const { xf, h, z, back } = o.userData.place;
            const s = (back ? PAGE_W - xf : xf) / PAGE_W;
            const [px, py, a] = at(s);
            const off = back ? -(o.userData.h ?? h) : (o.userData.h ?? h);
            const zz = o.userData.z ?? z;
            o.position.set(px - Math.sin(a) * off, py + Math.cos(a) * off, zz);
            o.rotation.set(0, 0, a + (back ? Math.PI : 0));
        });
    }

    // ----- Animation -----
    const state = { ft: 0, turned: 0, anim: null, open: 0, hover: null };

    // Charge les images des feuilles proches de la page lue (les 4 pages suivantes, et la feuille juste tournée) et de celles qui bougent
    function loadLeaf(leaf) {
        if (!leaf || leaf.userData.loaded) { return; }
        leaf.userData.loaded = true;
        leaf.userData.loaders.forEach((load) => load());
    }

    function layout() {
        for (let i = state.turned - 1; i <= state.turned + 1; i++) { loadLeaf(leaves[i]); }
        const f = state.ft, frac = f / n;
        const hr = Math.max(0.0001, TB * (1 - frac)), hl = Math.max(0.0001, TB * frac);
        right.scale.y = hr; right.position.y = Y_BASE + hr / 2; right.visible = hr > 0.015;
        left.scale.y = hl; left.position.y = Y_BASE + hl / 2; left.visible = hl > 0.015;
        const yR = Y_BASE + hr, yL = Y_BASE + hl;
        statsPanel.visible = state.open > 0.02 && f > n - 0.02;            // seulement quand toutes les feuilles sont tournées
        const topRight = Math.floor(f + 1e-6), topLeft = Math.ceil(f - 1e-6) - 1;
        leaves.forEach((leaf, i) => {
            const p = clamp(f - i, 0, 1);
            let show = state.open > 0.02;
            if (p <= 0) { show = show && i === topRight; leaf.position.y = yR + 0.002; }
            else if (p >= 1) { show = show && i === topLeft; leaf.position.y = yL + 0.002; }
            else { leaf.position.y = yR + (yL - yR) * p + Math.sin(p * Math.PI) * 0.12; }
            leaf.position.x = HX - LEFT_SHIFT * ease(p);
            leaf.visible = show;
            if (show) { loadLeaf(leaf); flexLeaf(leaf, p); }
            leaf.userData.cornerFront.visible = p <= 0 && !state.anim;
            leaf.userData.cornerBack.visible = p >= 1 && !state.anim;
        });
    }

    function turn(dir) {
        if (state.anim) { return false; }
        const to = clamp(state.turned + dir, 0, n);
        if (to === state.turned) { return false; }
        state.anim = { from: state.ft, to, start: performance.now() / 1000, dur: 1.15 };
        state.turned = to;
        return true;
    }

    // Tourne plusieurs feuilles d'un coup pour revenir à une page donnée (utilisé à la fermeture du classeur)
    function turnTo(target) {
        if (state.anim) { return false; }
        const to = clamp(target, 0, n);
        if (to === state.turned) { return false; }
        const steps = Math.abs(to - state.turned);
        state.anim = { from: state.ft, to, start: performance.now() / 1000, dur: 0.7 + 0.25 * steps };
        state.turned = to;
        return true;
    }

    let lastSec = 0;
    function update(sec) {
        const dt = Math.min(0.3, Math.max(0, sec - lastSec)); lastSec = sec;
        const k = 1 - Math.exp(-dt * 11);                            // lissage indépendant du nombre d'images par seconde
        if (state.anim) {
            const a = state.anim, t = clamp((sec - a.start) / a.dur, 0, 1);
            const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;   // départ et arrivée doux
            state.ft = a.from + (a.to - a.from) * e;
            if (t >= 1) { state.ft = a.to; state.anim = null; }
        }
        cards.forEach((c) => {
            const u = c.userData;
            u.lift += ((state.hover === c ? 1 : 0) - u.lift) * k;           // survol : la carte est tirée un peu vers le haut
            u.slide += (u.slideTarget - u.slide) * k;                        // clic : elle sort entièrement de sa pochette
            u.h = u.baseH + u.slide * 0.06 + u.lift * 0.004;
            u.z = u.baseZ - (u.slide * 0.7 + u.lift * 0.17) * CARD_H;
        });
        layout();
    }

    // Éléments sur lesquels on peut cliquer (cartes et coins des deux pages visibles)
    function pickables() {
        if (state.anim || state.open < 0.99) { return []; }
        const list = [];
        [leaves[state.turned], leaves[state.turned - 1]].forEach((leaf, k) => {
            if (!leaf || !leaf.visible) { return; }
            leaf.userData.objs.forEach((o) => {
                if (o.userData.kind && o.visible && (o.userData.place.back === (k === 1))) { list.push(o); }
            });
        });
        return list;
    }

    // Rectangle écran d'une carte (pour que le zoom parte de sa place)
    function screenRect(card, camera) {
        const xs = [], ys = [];
        card.updateWorldMatrix(true, false);
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => {
            const v = new THREE.Vector3(a * CARD_W / 2, 0, b * CARD_H / 2);
            card.localToWorld(v); v.project(camera);
            xs.push((v.x + 1) / 2 * window.innerWidth); ys.push((1 - v.y) / 2 * window.innerHeight);
        });
        const l = Math.min(...xs), r = Math.max(...xs), t = Math.min(...ys), b = Math.max(...ys);
        const hh = b - t, ww = hh * (CARD_W / CARD_H);
        return { left: (l + r) / 2 - ww / 2, top: t, width: ww, height: hh };
    }

    // ----- Recherche par nom -----
    // On ignore les majuscules et les accents ; tous les mots tapés doivent se trouver dans le nom.
    const plain = (text) => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    // ----- Tri -----
    // 'added' garde l'ordre de la liste ; les autres ordres départagent les égalités par le nom
    const RARITY_RANK = { Common: 0, Uncommon: 1, Rare: 2, Mythic: 3, Special: 4, Bonus: 5 };
    const byName = (a, b) => (a.dataset.name || '').localeCompare(b.dataset.name || '', undefined, { sensitivity: 'base' });
    // Valeur de mana : les nombres comptent pour eux-mêmes, chaque symbole de couleur pour 1, X pour 0
    function manaValue(cost) {
        let total = 0;
        (cost || '').replace(/\{([^}]*)\}/g, (all, symbol) => { total += /^\d+$/.test(symbol) ? Number(symbol) : (symbol.toUpperCase() === 'X' ? 0 : 1); return all; });
        return total;
    }
    // Couleur : blanc, bleu, noir, rouge, vert, puis les paires dans l'ordre habituel (alliées puis ennemies),
    // puis les cartes à 3 couleurs ou plus regroupées par combinaison, puis les incolores
    const PAIR_ORDER = ['WU', 'UB', 'BR', 'RG', 'GW', 'WB', 'UR', 'BG', 'RW', 'UG'];
    const pairMask = (pair) => [...pair].reduce((m, c) => m | (1 << 'WUBRG'.indexOf(c)), 0);
    const PAIR_RANK = new Map(PAIR_ORDER.map((pair, i) => [pairMask(pair), 10 + i]));
    function colorRank(cost) {
        let mask = 0, count = 0;
        (cost || '').replace(/\{([^}]*)\}/g, (all, symbol) => {
            symbol.toUpperCase().split('/').forEach((part) => {
                const i = part === '' ? -1 : 'WUBRG'.indexOf(part);
                if (i >= 0 && !(mask & (1 << i))) { mask |= 1 << i; count++; }
            });
            return all;
        });
        if (count === 0) { return 9999; }
        if (count === 1) { return Math.log2(mask); }
        if (count === 2) { return PAIR_RANK.get(mask); }
        return count * 100 + mask;
    }
    const SORTERS = {
        name: byName,
        color: (a, b) => colorRank(a.dataset.cost) - colorRank(b.dataset.cost) || byName(a, b),
        rarity: (a, b) => (RARITY_RANK[a.dataset.rarity] ?? 9) - (RARITY_RANK[b.dataset.rarity] ?? 9) || byName(a, b),
        extension: (a, b) => (a.dataset.extension || '').localeCompare(b.dataset.extension || '', undefined, { sensitivity: 'base' }) || byName(a, b),
        cost: (a, b) => manaValue(a.dataset.cost) - manaValue(b.dataset.cost) || byName(a, b)
    };
    let filterText = '', sortKey = 'added';

    // Reconstruit les pages avec les cartes qui correspondent à la recherche, dans l'ordre choisi
    function rebuild() {
        const words = plain(filterText).split(/\s+/).filter(Boolean);
        let list = words.length === 0 ? allItems.slice() : allItems.filter((el) => {
            const name = plain(el.dataset.name || '');
            return words.every((word) => name.includes(word));
        });
        if (SORTERS[sortKey]) { list.sort(SORTERS[sortKey]); }
        clearLeaves();
        build(list);
        state.anim = null; state.ft = 0; state.turned = 0; state.hover = null;     // on repart de la première page
        layout();
        return list.length;
    }
    function setFilter(text) { filterText = text; return rebuild(); }
    function setSort(key) { sortKey = key; return rebuild(); }

    layout();
    return {
        group, leaves, state, update, setFilter, setSort, turn, turnTo, pickables, screenRect, layout,
        setOpen(o) { state.open = o; },
        setHover(card) { state.hover = card; },
        slide(card, to) { card.userData.slideTarget = to; },
        isSlid(card) { return card.userData.slide > 0.9; },
        get turned() { return state.turned; },
        get busy() { return !!state.anim; }
    };
}
