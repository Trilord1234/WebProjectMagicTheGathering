// =========================================================
// Modèles 3D du classeur et de la taverne.
// Tout est construit par le code (formes de base, courbes, textures
// dessinées). Cette même base sert à fabriquer les fichiers .glb du
// dossier public/models/ (voir tools/export-models.html).
// 1 unité ≈ 10 cm.
// =========================================================
import * as THREE from 'three';
import { RoundedBoxGeometry } from './jsm/geometries/RoundedBoxGeometry.js';

export const W = 2.2, H = 3.0, T = 0.72, C = 0.07;     // classeur : largeur, hauteur, épaisseur, couverture
export const SPINE_X = -W / 2 + 0.12;                  // centre de la charnière

// ---------- Outils ----------
function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return [c, c.getContext('2d')];
}

function rand(seed) {
    let s = seed;
    return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

function tex(canvasEl, rx, ry, srgb = true) {
    const t = new THREE.CanvasTexture(canvasEl);
    if (srgb) { t.colorSpace = THREE.SRGBColorSpace; }
    t.anisotropy = 8;
    if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry || rx); }
    return t;
}

// Transforme une image de relief (niveaux de gris) en "normal map"
function heightToNormal(src, strength) {
    const w = src.width, h = src.height;
    const [c, g] = makeCanvas(w, h);
    const d = src.getContext('2d').getImageData(0, 0, w, h).data;
    const out = g.createImageData(w, h);
    const at = (x, y) => d[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
            const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
            const len = Math.hypot(dx, dy, 1);
            const i = (y * w + x) * 4;
            out.data[i] = (-dx / len * 0.5 + 0.5) * 255;
            out.data[i + 1] = (dy / len * 0.5 + 0.5) * 255;
            out.data[i + 2] = (1 / len * 0.5 + 0.5) * 255;
            out.data[i + 3] = 255;
        }
    }
    g.putImageData(out, 0, 0);
    return c;
}

// Grain de cuir : relief + couleur
function leatherMaps(seed, repeat) {
    const [h, hg] = makeCanvas(256, 256);
    hg.fillStyle = '#808080'; hg.fillRect(0, 0, 256, 256);
    const r = rand(seed);
    for (let i = 0; i < 5000; i++) {                       // petits creux irréguliers
        const x = r() * 256, y = r() * 256, rad = 1 + r() * 2.5;
        const gr = hg.createRadialGradient(x, y, 0, x, y, rad);
        gr.addColorStop(0, 'rgba(40,40,40,.5)'); gr.addColorStop(1, 'rgba(40,40,40,0)');
        hg.fillStyle = gr; hg.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    const [c, g] = makeCanvas(256, 256);
    g.fillStyle = '#7a4838'; g.fillRect(0, 0, 256, 256);
    g.globalAlpha = 0.5; g.drawImage(h, 0, 0); g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,200,170,.08)';
    for (let i = 0; i < 1500; i++) { g.fillRect(r() * 256, r() * 256, 1.5, 1.5); }
    return { map: tex(c, repeat), normalMap: tex(heightToNormal(h, 2.2), repeat, repeat, false) };
}

function woodMaps(seed) {
    const [c, g] = makeCanvas(1024, 256);
    const [h, hg] = makeCanvas(1024, 256);
    const r = rand(seed);
    const base = 82 + r() * 20;
    g.fillStyle = `rgb(${base + 40},${base + 4},${base - 34})`; g.fillRect(0, 0, 1024, 256);
    hg.fillStyle = '#808080'; hg.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 160; i++) {                        // veines
        const y = r() * 256, amp = 2 + r() * 4, ph = r() * 9;
        const dark = r() < 0.55;
        g.strokeStyle = dark ? `rgba(40,20,6,${0.08 + r() * 0.2})` : `rgba(190,130,70,${0.06 + r() * 0.12})`;
        hg.strokeStyle = dark ? 'rgba(30,30,30,.35)' : 'rgba(200,200,200,.2)';
        g.lineWidth = hg.lineWidth = 0.6 + r() * 2.2;
        [g, hg].forEach((ctx) => {
            ctx.beginPath(); ctx.moveTo(0, y);
            for (let x = 0; x <= 1024; x += 32) { ctx.lineTo(x, y + Math.sin(x * 0.012 + ph) * amp + Math.sin(x * 0.05 + ph) * 0.8); }
            ctx.stroke();
        });
    }
    for (let k = 0; k < 2; k++) {                          // nœuds
        const kx = 100 + r() * 800, ky = 60 + r() * 140;
        [g, hg].forEach((ctx, idx) => {
            const gr = ctx.createRadialGradient(kx, ky, 2, kx, ky, 34);
            gr.addColorStop(0, idx ? 'rgba(30,30,30,.9)' : 'rgba(35,16,4,.85)');
            gr.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(kx, ky, 56, 22, 0, 0, 7); ctx.fill();
        });
    }
    return { map: tex(c), normalMap: tex(heightToNormal(h, 2.6), 0, 0, false) };
}

// Douelles de bois (planches verticales d'une chope)
function staveTexture() {
    const [c, g] = makeCanvas(512, 256);
    const r = rand(31), n = 14, sw = 512 / n;
    for (let i = 0; i < n; i++) {
        const base = 88 + r() * 26;
        g.fillStyle = `rgb(${base + 44},${base + 6},${base - 30})`;
        g.fillRect(i * sw, 0, sw, 256);
        for (let k = 0; k < 14; k++) {                       // veines verticales
            const x = i * sw + r() * sw;
            g.strokeStyle = `rgba(${r() < 0.5 ? '40,20,6' : '190,130,70'},${0.1 + r() * 0.2})`;
            g.lineWidth = 0.6 + r() * 1.6;
            g.beginPath(); g.moveTo(x, 0);
            g.bezierCurveTo(x + (r() - 0.5) * 6, 80, x + (r() - 0.5) * 6, 170, x + (r() - 0.5) * 4, 256); g.stroke();
        }
        g.fillStyle = 'rgba(20,8,0,.8)'; g.fillRect(i * sw, 0, 2.5, 256);   // joint entre douelles
    }
    return tex(c);
}

// ---------- Matériaux ----------
export function makeMaterials() {
    const lea = leatherMaps(11, 3);
    const leaSpine = leatherMaps(12, 1);
    const wood = woodMaps(5);
    const std = (o) => new THREE.MeshStandardMaterial(o);
    return {
        leather: std({ ...lea, color: 0xe8c4ae, roughness: 0.5, normalScale: new THREE.Vector2(0.7, 0.7) }),
        spine: std({ ...leaSpine, color: 0xe8c4ae, roughness: 0.5 }),
        lining: std({ color: 0x4a2a1c, roughness: 0.75 }),
        gold: std({ color: 0xf2c542, metalness: 0.85, roughness: 0.28 }),
        elastic: std({ color: 0x1a1a1c, roughness: 0.9 }),
        staves: std({ map: staveTexture(), roughness: 0.72, side: THREE.DoubleSide }),
        pewter: std({ color: 0xc2b9aa, metalness: 0.85, roughness: 0.38, side: THREE.DoubleSide }),
        brass: std({ color: 0xd2a03c, metalness: 0.9, roughness: 0.32, side: THREE.DoubleSide }),
        wax: std({ color: 0xf3e6c6, roughness: 0.55 }),
        beer: std({ color: 0xe0961c, roughness: 0.15, emissive: 0x3a1c00, transparent: true, opacity: 0.92 }),
        foam: std({ color: 0xf3e2b8, roughness: 0.85 }),
        wood: std({ map: wood.map, normalMap: wood.normalMap, roughness: 0.78 }),
        woodDark: std({ color: 0x5a3a22, roughness: 0.85 }),
        iron: std({ color: 0x2c2b2a, metalness: 0.8, roughness: 0.55 }),
        glass: std({ color: 0x1d4a2a, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.82 }),
        cork: std({ color: 0xb08a5a, roughness: 0.9 }),
        paper: std({ map: parchmentTexture(), roughness: 0.9, side: THREE.DoubleSide }),
        feather: std({ color: 0xf0e6d2, roughness: 0.8, side: THREE.DoubleSide }),
        ink: std({ color: 0x0c0c10, roughness: 0.1, metalness: 0.2 }),
        pageEdge: std({ map: pagesEdgeTexture(), roughness: 0.5 }),
        pageDark: std({ color: 0x33343a, roughness: 0.5 }),
        flame: new THREE.MeshBasicMaterial({ color: 0xffe3a0 })
    };
}

function pagesEdgeTexture() {
    const [c, g] = makeCanvas(64, 256);
    g.fillStyle = '#3a3b3e'; g.fillRect(0, 0, 64, 256);
    for (let y = 0; y < 256; y += 4) {
        g.fillStyle = y % 8 ? '#d3d3d6' : '#8f9094';
        g.fillRect(0, y, 64, 2);
    }
    return tex(c);
}

function parchmentTexture() {
    const [c, g] = makeCanvas(512, 380);
    const r = rand(99);
    g.fillStyle = '#e6d2a2'; g.fillRect(0, 0, 512, 380);
    for (let i = 0; i < 40; i++) {                         // taches
        const x = r() * 512, y = r() * 380, rad = 20 + r() * 60;
        const gr = g.createRadialGradient(x, y, 0, x, y, rad);
        gr.addColorStop(0, 'rgba(150,100,40,.18)'); gr.addColorStop(1, 'rgba(150,100,40,0)');
        g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    g.strokeStyle = 'rgba(40,25,10,.75)'; g.lineWidth = 2.2; g.lineCap = 'round';
    for (let line = 0; line < 11; line++) {                // faux texte manuscrit
        let x = 50; const y = 60 + line * 26;
        while (x < 450 - (line % 4) * 40) {
            const len = 8 + r() * 30;
            g.beginPath(); g.moveTo(x, y + Math.sin(x) * 2);
            g.quadraticCurveTo(x + len / 2, y - 6 - r() * 6, x + len, y + r() * 3); g.stroke();
            x += len + 8 + r() * 6;
        }
    }
    return tex(c);
}

// Plaque dorée du dos (motif de nœud dessiné ici, original)
function plateTexture() {
    const [c, g] = makeCanvas(256, 512);
    const gr = g.createLinearGradient(0, 0, 256, 512);
    gr.addColorStop(0, '#fff0a8'); gr.addColorStop(0.35, '#e8bd3c'); gr.addColorStop(0.65, '#a37a14'); gr.addColorStop(1, '#f3d36c');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
    g.strokeStyle = '#6b4e08'; g.lineWidth = 6; g.strokeRect(14, 14, 228, 484);
    g.lineWidth = 3; g.strokeRect(26, 26, 204, 460);
    g.strokeStyle = '#7a5a0c'; g.lineWidth = 7; g.lineCap = 'round';
    for (let k = 0; k < 3; k++) {                          // entrelacs : trois ovales croisés
        g.save(); g.translate(128, 256); g.rotate((k * Math.PI) / 3);
        g.beginPath(); g.ellipse(0, 0, 92, 42, 0, 0, Math.PI * 2); g.stroke(); g.restore();
    }
    g.beginPath(); g.arc(128, 256, 22, 0, Math.PI * 2); g.stroke();
    return tex(c);
}

// ---------- Aides de géométrie ----------
function mesh(geo, mat, name, cast = true) {
    const m = new THREE.Mesh(geo, mat);
    if (name) { m.name = name; }
    m.castShadow = cast; m.receiveShadow = true;
    return m;
}

function lathe(points, segs = 40) {
    return new THREE.LatheGeometry(points.map((p) => new THREE.Vector2(p[0], p[1])), segs);
}

// ---------- Classeur ----------
export function buildBinder(M) {
    const g = new THREE.Group(); g.name = 'Binder';
    const a = 0.22, b = T / 2;                              // demi-largeur / demi-épaisseur du dos arrondi

    // Dos : demi-ellipse arrondie (cuir) + bandes dorées en relief + plaque
    const spineGeo = new THREE.CylinderGeometry(1, 1, H, 40, 1, true, Math.PI, Math.PI);
    spineGeo.rotateX(Math.PI / 2);
    const spine = mesh(spineGeo, M.spine, 'Spine');
    spine.material = M.spine.clone(); spine.material.side = THREE.DoubleSide;
    spine.scale.set(a, b, 1); spine.position.x = SPINE_X;
    g.add(spine);
    [-1.27, -1.17, -0.52, -0.42, 0.28, 0.38].forEach((z, i) => {
        const bg = new THREE.CylinderGeometry(1, 1, 0.055, 40, 1, false, Math.PI, Math.PI);
        bg.rotateX(Math.PI / 2);
        const band = mesh(bg, M.gold, 'SpineBand' + i);
        band.scale.set(a + 0.016, b + 0.016, 1); band.position.set(SPINE_X, 0, z);
        g.add(band);
    });
    const plateGeo = new THREE.CylinderGeometry(1, 1, 0.62, 40, 1, true, Math.PI + 0.35, Math.PI - 0.7);
    plateGeo.rotateX(Math.PI / 2);
    const plate = mesh(plateGeo, new THREE.MeshStandardMaterial({ map: plateTexture(), metalness: 0.7, roughness: 0.32, side: THREE.DoubleSide }), 'SpinePlate');
    plate.scale.set(a + 0.02, b + 0.02, 1); plate.position.set(SPINE_X, 0, 1.02);
    g.add(plate);

    // Couverture arrière + bloc de pages
    const bodyW = W / 2 - SPINE_X;
    const back = mesh(new RoundedBoxGeometry(bodyW, C, H, 3, 0.025), M.leather, 'BackCover');
    back.position.set(SPINE_X + bodyW / 2, -T / 2 + C / 2, 0);
    g.add(back);
    const pages = mesh(new THREE.BoxGeometry(bodyW - 0.2, T - C * 2 - 0.03, H - 0.16),
        [M.pageDark, M.pageEdge, M.pageDark, M.pageDark, M.pageEdge, M.pageEdge], 'PageBlock');
    pages.position.set(SPINE_X + 0.05 + (bodyW - 0.2) / 2, 0, 0);
    g.add(pages);

    // Couverture avant : pivote autour de la charnière
    const cover = new THREE.Group(); cover.name = 'Cover';
    cover.position.set(SPINE_X, T / 2 - C / 2, 0);
    g.add(cover);
    const slab = mesh(new RoundedBoxGeometry(bodyW, C, H, 3, 0.025), M.leather, 'CoverSlab');
    slab.position.x = bodyW / 2;
    cover.add(slab);
    const lining = mesh(new THREE.PlaneGeometry(bodyW - 0.16, H - 0.16), M.lining, 'CoverLining', false);
    lining.rotation.x = Math.PI / 2; lining.position.set(bodyW / 2, -C / 2 - 0.003, 0);
    cover.add(lining);
    // filet gaufré + points de couture sur le dessus
    const [dc, dg] = makeCanvas(512, 720);
    dg.strokeStyle = 'rgba(0,0,0,.45)'; dg.lineWidth = 3; dg.setLineDash([]);
    dg.strokeRect(22, 22, 468, 676);
    dg.strokeStyle = 'rgba(255,215,180,.2)'; dg.strokeRect(25, 25, 468, 676);
    const detail = mesh(new THREE.PlaneGeometry(bodyW - 0.1, H - 0.1),
        new THREE.MeshStandardMaterial({ map: tex(dc), transparent: true, roughness: 0.6 }), 'CoverEdgeLine', false);
    detail.rotation.x = -Math.PI / 2; detail.position.set(bodyW / 2, C / 2 + 0.002, 0);
    cover.add(detail);
    // élastique noir
    const ex = bodyW - 0.62;
    const el = new THREE.Group(); el.name = 'Elastic';
    const eTop = mesh(new RoundedBoxGeometry(0.17, 0.02, H + 0.03, 2, 0.008), M.elastic, 'ElasticTop');
    eTop.position.set(ex, C / 2 + 0.01, 0);
    const eA = mesh(new RoundedBoxGeometry(0.17, C + 0.04, 0.025, 2, 0.008), M.elastic, 'ElasticEndA');
    eA.position.set(ex, 0, H / 2 + 0.012);
    const eB = eA.clone(); eB.name = 'ElasticEndB'; eB.position.z = -H / 2 - 0.012;
    el.add(eTop, eA, eB);
    cover.add(el);
    return g;
}

// ---------- Boîte (étui) ----------
export function buildSlipcase(M) {
    const g = new THREE.Group(); g.name = 'Slipcase';
    const wall = 0.07;
    const iw = H + 0.14, ih = T + 0.14, il = W + 0.12;     // le classeur entre par la reliure : sa largeur suit le sens de glissement
    const bw = iw + wall * 2, bh = ih + wall * 2, bl = il + wall;
    const mat = M.leather.clone(); mat.color.set(0xd6a892);

    // panneau avec encoche en U côté ouverture (dessus et dessous)
    function panel(withNotch) {
        const s = new THREE.Shape();
        const hw = bw / 2, hl = bl / 2, nw = 0.38, nd = 0.5;
        s.moveTo(-hw, hl); s.lineTo(-hw, -hl);
        if (withNotch) {
            s.lineTo(-nw, -hl); s.lineTo(-nw, -hl + nd - 0.2);
            s.quadraticCurveTo(-nw, -hl + nd, -nw + 0.2, -hl + nd);
            s.lineTo(nw - 0.2, -hl + nd);
            s.quadraticCurveTo(nw, -hl + nd, nw, -hl + nd - 0.2);
            s.lineTo(nw, -hl);
        }
        s.lineTo(hw, -hl); s.lineTo(hw, hl); s.lineTo(-hw, hl);
        const geo = new THREE.ExtrudeGeometry(s, { depth: wall, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
        geo.rotateX(-Math.PI / 2);
        return geo;
    }
    const top = mesh(panel(true), mat, 'CaseTop'); top.position.y = ih / 2;
    const bottom = mesh(panel(false), mat, 'CaseBottom'); bottom.position.y = -ih / 2 - wall;
    const left = mesh(new RoundedBoxGeometry(wall, bh, bl, 2, 0.02), mat, 'CaseLeft'); left.position.x = -iw / 2 - wall / 2;
    const right = mesh(new RoundedBoxGeometry(wall, bh, bl, 2, 0.02), mat, 'CaseRight'); right.position.x = iw / 2 + wall / 2;
    const end = mesh(new RoundedBoxGeometry(bw, bh, wall, 2, 0.02), mat, 'CaseEnd'); end.position.z = -bl / 2 + wall / 2;
    g.add(top, bottom, left, right, end);
    g.userData = { bw, bh, bl, wall };
    return g;
}

// ---------- Chope en bois (douelles + cerclages de fer) ----------
export function buildMug(M) {
    const g = new THREE.Group(); g.name = 'Mug';
    const body = mesh(lathe([[0, 0], [0.45, 0], [0.47, 0.03], [0.5, 0.12], [0.53, 0.5], [0.55, 0.95], [0.57, 0.99], [0.57, 1.03], [0.5, 1.03], [0.5, 0.97],
        [0.48, 0.94], [0.46, 0.5], [0.43, 0.12], [0.4, 0.08], [0, 0.08]], 56), M.staves, 'MugBody');
    const bottom = mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.05, 40), M.woodDark, 'MugBottom');
    bottom.position.y = 0.025;
    const hoops = [0.16, 0.5, 0.88].map((y, i) => {
        const rad = 0.5 + (y - 0.12) * 0.084 + 0.014;
        const h = mesh(new THREE.TorusGeometry(rad, 0.03, 8, 56), M.iron, 'MugHoop' + i);
        h.rotation.x = Math.PI / 2; h.position.y = y;
        return h;
    });
    const beer = mesh(lathe([[0, 0.1], [0.42, 0.1], [0.46, 0.5], [0.485, 0.86], [0, 0.86]]), M.beer, 'Beer', false);
    const foam = new THREE.Group(); foam.name = 'Foam';
    foam.add(mesh(lathe([[0, 0.84], [0.49, 0.84], [0.51, 0.92], [0.49, 0.99], [0, 1.0]]), M.foam, 'FoamBase', false));
    const r = rand(21);
    for (let i = 0; i < 26; i++) {                           // bulles de mousse
        const ang = r() * Math.PI * 2, rad = r() * 0.42;
        const bub = mesh(new THREE.SphereGeometry(0.035 + r() * 0.05, 12, 10), M.foam, 'Bubble' + i, false);
        bub.position.set(Math.cos(ang) * rad, 0.99 + r() * 0.05, Math.sin(ang) * rad);
        foam.add(bub);
    }
    const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.54, 0.86, 0), new THREE.Vector3(0.8, 0.84, 0), new THREE.Vector3(0.92, 0.55, 0),
        new THREE.Vector3(0.8, 0.2, 0), new THREE.Vector3(0.52, 0.16, 0)]);
    const handle = mesh(new THREE.TubeGeometry(curve, 28, 0.07, 10), M.woodDark, 'MugHandle');
    g.add(body, bottom, ...hoops, beer, foam, handle);
    return g;
}

// ---------- Chandelier + bougie ----------
export function buildCandle(M) {
    const g = new THREE.Group(); g.name = 'Candle';
    const holder = mesh(lathe([[0, 0], [0.5, 0], [0.54, 0.04], [0.5, 0.09], [0.3, 0.12], [0.1, 0.2], [0.08, 0.5], [0.13, 0.56],
        [0.1, 0.6], [0.3, 0.66], [0.3, 0.72], [0.22, 0.72], [0.2, 0.68], [0, 0.68]]), M.brass, 'Holder');
    const ring = mesh(new THREE.TorusGeometry(0.2, 0.04, 10, 28), M.brass, 'HolderRing');
    ring.position.set(0.5, 0.06, 0);
    const wax = mesh(lathe([[0, 0.7], [0.2, 0.7], [0.215, 0.9], [0.2, 1.45], [0.19, 1.62], [0.14, 1.66], [0.06, 1.62], [0, 1.6]]), M.wax, 'Wax');
    const drip = mesh(new THREE.CapsuleGeometry(0.035, 0.3, 4, 8), M.wax, 'Drip');
    drip.position.set(0.19, 1.35, 0.05);
    const drip2 = mesh(new THREE.CapsuleGeometry(0.03, 0.18, 4, 8), M.wax, 'Drip2');
    drip2.position.set(-0.12, 1.45, 0.15);
    const wick = mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.14, 6), M.iron, 'Wick', false);
    wick.position.y = 1.68;
    const flame = mesh(lathe([[0, 0], [0.05, 0.05], [0.065, 0.14], [0.045, 0.26], [0.018, 0.34], [0, 0.4]], 16), M.flame, 'Flame', false);
    flame.position.y = 1.72;
    const anchor = new THREE.Object3D(); anchor.name = 'FlameAnchor'; anchor.position.y = 1.88;
    g.add(holder, ring, wax, drip, drip2, wick, flame, anchor);
    return g;
}

// ---------- Dé ----------
export function buildDie(M, bodyColor, pipColor, name) {
    const g = new THREE.Group(); g.name = name || 'Die';
    const s = 0.34;
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.35 });
    const pipMat = new THREE.MeshStandardMaterial({ color: pipColor, roughness: 0.4 });
    g.add(mesh(new RoundedBoxGeometry(s, s, s, 4, 0.045), bodyMat, 'DieBody'));
    const faces = [[[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]],
        [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
    const o = s * 0.27, h = s / 2;
    faces.forEach((pips, f) => {
        pips.forEach(([u, v], i) => {
            const pip = mesh(new THREE.SphereGeometry(0.03, 10, 8), pipMat, `Pip${f}_${i}`, false);
            pip.scale.z = 0.5;
            const p = new THREE.Vector3(u * o, v * o, h);
            const q = new THREE.Quaternion();
            if (f === 1) { q.setFromEuler(new THREE.Euler(0, Math.PI, 0)); }
            if (f === 2) { q.setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)); }
            if (f === 3) { q.setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0)); }
            if (f === 4) { q.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)); }
            if (f === 5) { q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)); }
            p.applyQuaternion(q);
            pip.position.copy(p); pip.quaternion.copy(q);
            g.add(pip);
        });
    });
    return g;
}

// ---------- Pièce ----------
export function buildCoin(M) {
    const g = lathe([[0, 0], [0.15, 0], [0.18, 0.006], [0.18, 0.032], [0.165, 0.036], [0.165, 0.022], [0.1, 0.02], [0.1, 0.03], [0.05, 0.03], [0.05, 0.02], [0, 0.02]], 28);
    const m = mesh(g, M.gold, 'Coin');
    return m;
}

// ---------- Table ----------
export function buildTable(M) {
    const g = new THREE.Group(); g.name = 'Table';
    const r = rand(3);
    const planks = 8, pw = 15 / planks;
    for (let i = 0; i < planks; i++) {
        const mat = M.wood.clone();                           // même image pour toutes les planches (fichier plus léger)
        mat.color.setScalar(0.78 + r() * 0.3);
        const p = mesh(new RoundedBoxGeometry(24, 1, pw - 0.04, 2, 0.04), mat, 'Plank' + i, false);
        p.position.set(0, -0.5 + (r() - 0.5) * 0.015, -8.5 + pw * (i + 0.5));
        g.add(p);
    }
    // clous
    for (let i = 0; i < planks; i++) {
        [-9, 9].forEach((x) => {
            const n = mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.02, 10), M.iron, `Nail${i}_${x}`, false);
            n.position.set(x, 0.004, -8.5 + pw * (i + 0.5));
            g.add(n);
        });
    }
    return g;
}

// ---------- Bouteille ----------
export function buildBottle(M) {
    const g = new THREE.Group(); g.name = 'Bottle';
    const body = mesh(lathe([[0, 0], [0.36, 0], [0.4, 0.05], [0.4, 1.0], [0.36, 1.25], [0.14, 1.55], [0.12, 1.95], [0.15, 2.0], [0.15, 2.08], [0.11, 2.08], [0, 2.0]]), M.glass, 'BottleGlass');
    const wine = mesh(lathe([[0, 0.02], [0.34, 0.02], [0.37, 0.07], [0.37, 0.9], [0, 0.9]]), M.beer.clone(), 'Wine', false);
    wine.material.color.set(0x5a0f1a); wine.material.emissive.set(0x100005);
    const cork = mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.2, 14), M.cork, 'Cork');
    cork.position.y = 2.1;
    const label = mesh(new THREE.CylinderGeometry(0.405, 0.405, 0.5, 28, 1, true, 0, 2.6), M.paper, 'Label', false);
    label.position.y = 0.6;
    g.add(body, wine, cork, label);
    return g;
}

// ---------- Parchemin ----------
export function buildScroll(M) {
    const g = new THREE.Group(); g.name = 'Scroll';
    const geo = new THREE.PlaneGeometry(2.2, 1.6, 30, 4);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {                    // bords qui se relèvent légèrement
        const x = pos.getX(i);
        const curl = Math.pow(Math.max(0, Math.abs(x) - 0.65) / 0.45, 2);
        pos.setY(i, 0.012 + curl * 0.18 + Math.sin(i * 1.7) * 0.003);
    }
    geo.computeVertexNormals();
    g.add(mesh(geo, M.paper, 'Sheet'));
    return g;
}

// ---------- Encrier + plume ----------
export function buildInkwell(M) {
    const g = new THREE.Group(); g.name = 'Inkwell';
    g.add(mesh(lathe([[0, 0], [0.3, 0], [0.34, 0.05], [0.34, 0.3], [0.26, 0.42], [0.18, 0.44], [0.18, 0.5], [0.22, 0.52], [0.22, 0.54], [0.12, 0.54], [0.12, 0.44], [0, 0.44]]), M.glass.clone(), 'InkBottle'));
    g.children[0].material.color.set(0x15151c);
    const quill = new THREE.Group(); quill.name = 'Quill';
    const shaft = mesh(new THREE.CylinderGeometry(0.01, 0.016, 1.5, 8), M.feather, 'QuillShaft');
    const vane = mesh(new THREE.SphereGeometry(1, 16, 8), M.feather, 'QuillVane');
    vane.scale.set(0.11, 0.55, 0.015); vane.position.set(0.03, 0.4, 0);
    const vane2 = vane.clone(); vane2.name = 'QuillVane2'; vane2.position.x = -0.03;
    quill.add(shaft, vane, vane2);
    quill.position.set(0.1, 0.95, 0.05); quill.rotation.set(0.1, 0, -0.32);
    g.add(quill);
    return g;
}

// ---------- Tonneau ----------
export function buildBarrel(M) {
    const g = new THREE.Group(); g.name = 'Barrel';
    const pts = [];
    for (let i = 0; i <= 12; i++) {
        const t = i / 12, y = t * 2.2;
        pts.push([0.62 + Math.sin(t * Math.PI) * 0.18, y]);
    }
    const body = mesh(lathe(pts, 36), M.wood, 'BarrelBody');
    body.material = M.wood.clone(); body.material.side = THREE.DoubleSide;
    g.add(body);
    [0.18, 0.62, 1.58, 2.02].forEach((y, i) => {
        const t = y / 2.2, r = 0.62 + Math.sin(t * Math.PI) * 0.18 + 0.012;
        const hoop = mesh(new THREE.TorusGeometry(r, 0.035, 8, 48), M.iron, 'Hoop' + i);
        hoop.rotation.x = Math.PI / 2; hoop.position.y = y;
        g.add(hoop);
    });
    return g;
}

export const BUILDERS = {
    binder: buildBinder, slipcase: buildSlipcase, mug: buildMug, candle: buildCandle,
    die: (M) => buildDie(M, 0xf4efe2, 0x1a1a1a, 'Die'), dieRed: (M) => buildDie(M, 0xa3221c, 0xf4efe2, 'DieRed'),
    coin: buildCoin, table: buildTable, bottle: buildBottle, scroll: buildScroll, inkwell: buildInkwell, barrel: buildBarrel
};
