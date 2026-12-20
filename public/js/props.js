// Petits objets de la table qui réagissent au clic : dés lancés, pièces qui brillent,
// flamme qui se ravive, chope / bouteille / tonneau qui tremblent, parchemin qui frémit, plume qui s'agite.
import * as THREE from 'three';

// Étoile de lumière à quatre branches (dessinée par le code, pas d'image)
function starTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const glow = g.createRadialGradient(64, 64, 0, 64, 64, 40);
    glow.addColorStop(0, 'rgba(255,248,215,1)'); glow.addColorStop(0.25, 'rgba(255,215,120,0.55)'); glow.addColorStop(1, 'rgba(255,190,70,0)');
    g.fillStyle = glow; g.fillRect(0, 0, 128, 128);
    function ray(len, wid, angle) {
        g.save(); g.translate(64, 64); g.rotate(angle);
        const l = g.createLinearGradient(-len, 0, len, 0);
        l.addColorStop(0, 'rgba(255,230,150,0)'); l.addColorStop(0.5, 'rgba(255,255,235,1)'); l.addColorStop(1, 'rgba(255,230,150,0)');
        g.fillStyle = l; g.beginPath(); g.ellipse(0, 0, len, wid, 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
    ray(62, 3.2, 0); ray(62, 3.2, Math.PI / 2); ray(34, 2, Math.PI / 4); ray(34, 2, -Math.PI / 4);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

const rand = (a, b) => a + Math.random() * (b - a);

export function createProps({ scene, camera, flame, candleLight, scroll }) {
    const items = [];                       // { object, kind, onClick }
    let extraObstacles = () => [];          // obstacles ajoutés par la scène : [x, z, rayon]
    const anims = [];                       // animations en cours : { t, dur, step(u, dt), done() }
    const star = starTexture();
    const starMat = () => new THREE.SpriteMaterial({ map: star, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    let flare = 0;                          // la flamme se ravive (1 -> 0)
    const ray = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    function add(object, kind, extra) { items.push({ object, kind, ...extra }); }

    function run(dur, step, done) { const a = { t: 0, dur, step, done }; anims.push(a); return a; }

    // Secousse amortie autour d'un axe (chope, bouteille, tonneau, plume...)
    function wobble(obj, axis, amp, freq, dur, decay) {
        const base = obj.rotation[axis];
        run(dur, (u, t) => { obj.rotation[axis] = base + amp * Math.exp(-decay * t) * Math.sin(freq * t); }, () => { obj.rotation[axis] = base; });
    }


    // ----- La plume dessine le logo sur le parchemin -----
    // Un calque transparent posé sur le papier reçoit l'encre ; une copie de la plume se déplace pour le tracer,
    // puis le dessin s'efface doucement 2 secondes après la fin.
    const PW = 1.2;                                        // taille du calque (en unités de la scène)
    const CAN = 1024, PX = CAN / PW;                       // pixels par unité
    const inkCanvas = document.createElement('canvas'); inkCanvas.width = inkCanvas.height = CAN;
    const ink = inkCanvas.getContext('2d');
    const inkTex = new THREE.CanvasTexture(inkCanvas); inkTex.colorSpace = THREE.SRGBColorSpace; inkTex.anisotropy = 8;
    let overlayMat = null;
    if (scroll) {
        overlayMat = new THREE.MeshStandardMaterial({ map: inkTex, transparent: true, roughness: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
        const overlay = new THREE.Mesh(new THREE.PlaneGeometry(PW, PW).rotateX(-Math.PI / 2), overlayMat);
        overlay.position.y = 0.02; overlay.raycast = () => {};
        scroll.add(overlay);
    }
    // Le logo (public/img/logo.png) teinté en encre sombre
    const LOGO_W = 0.62;
    const logoInk = document.createElement('canvas');
    let logoH = 0, logoReady = false;
    {
        const img = new Image();
        img.onload = () => {
            logoH = LOGO_W * img.height / img.width;
            logoInk.width = Math.round(LOGO_W * PX); logoInk.height = Math.round(logoH * PX);
            const g = logoInk.getContext('2d');
            g.drawImage(img, 0, 0, logoInk.width, logoInk.height);
            g.globalCompositeOperation = 'source-in'; g.fillStyle = '#1c1208'; g.fillRect(0, 0, logoInk.width, logoInk.height);
            logoReady = true;
        };
        img.src = 'public/img/logo.png';
    }
    let writing = false;
    function writeOnPaper(inkwell) {
        if (writing || !scroll || !logoReady) { return; }
        const quill = inkwell.getObjectByName('Quill');
        if (!quill) { return; }
        writing = true;
        ink.clearRect(0, 0, CAN, CAN); inkTex.needsUpdate = true; overlayMat.opacity = 1;
        quill.updateWorldMatrix(true, false);
        const pen = quill.clone();
        const q0 = new THREE.Quaternion(), p0 = new THREE.Vector3(), s0 = new THREE.Vector3();
        quill.matrixWorld.decompose(p0, q0, s0);
        pen.position.copy(p0); pen.quaternion.copy(q0); pen.scale.copy(s0);
        scene.add(pen); quill.visible = false;
        const tipLocal = new THREE.Vector3(0, -0.75, 0);
        const tip0 = tipLocal.clone().multiply(s0).applyQuaternion(q0).add(p0);
        const qWrite = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.45, 0, -0.5));
        const tipAt = (x, y, z) => scroll.localToWorld(new THREE.Vector3(x, y, z));

        // Trajet de la pointe : de haut en bas en zigzag sur toute la surface du logo
        const x0 = -LOGO_W / 2, z0 = -logoH / 2, ROWS = 28;
        const rasterPoint = (k) => {
            const r = Math.min(ROWS - 1, Math.floor(k * ROWS)), f = k * ROWS - r;
            const fx = r % 2 === 0 ? f : 1 - f;
            return [x0 + fx * LOGO_W, z0 + (r + f) / ROWS * logoH];
        };
        const BRUSH = 0.04 * PX;                          // rayon de la zone révélée autour de la pointe (en pixels)
        const T_RISE = 0.5, T_DOWN = 0.2, T_DRAW = 2.4, T_BACK = 0.6;
        const total = T_RISE + T_DOWN + T_DRAW + T_BACK;
        const ease = (x) => x * x * (3 - 2 * x);
        const start = rasterPoint(0), end = rasterPoint(1);
        function tipPos(t) {
            if (t < T_RISE) { const k = ease(t / T_RISE); const v = tip0.clone().lerp(tipAt(start[0], 0.3, start[1]), k); v.y += Math.sin(k * Math.PI) * 0.2; return { v, down: false, q: q0.clone().slerp(qWrite, k) }; }
            t -= T_RISE;
            if (t < T_DOWN) { const k = ease(t / T_DOWN); return { v: tipAt(start[0], 0.3 - 0.27 * k, start[1]), down: false, q: qWrite }; }
            t -= T_DOWN;
            if (t < T_DRAW) { const pt = rasterPoint(t / T_DRAW); return { v: tipAt(pt[0], 0.03, pt[1]), down: true, cx: pt[0], cz: pt[1], q: qWrite }; }
            const k = ease(Math.min(1, (t - T_DRAW) / T_BACK));
            const v = tipAt(end[0], 0.03, end[1]).lerp(tip0, k); v.y += Math.sin(k * Math.PI) * 0.3;
            return { v, down: false, q: qWrite.clone().slerp(q0, k) };
        }
        const place = (st) => {
            pen.quaternion.copy(st.q);
            pen.position.copy(st.v).sub(tipLocal.clone().multiply(s0).applyQuaternion(st.q));
        };
        // Là où passe la pointe, le logo apparaît (cercle de révélation)
        function reveal(st) {
            if (!st.down) { return; }
            const x = (st.cx + PW / 2) * PX, y = (st.cz + PW / 2) * PX;
            const ox = (PW / 2 - LOGO_W / 2) * PX, oy = (PW / 2 - logoH / 2) * PX;
            ink.save(); ink.beginPath(); ink.arc(x, y, BRUSH, 0, Math.PI * 2); ink.clip();
            ink.drawImage(logoInk, ox, oy); ink.restore();
            inkTex.needsUpdate = true;
        }
        let prevT = 0;
        run(total, (u, t) => {
            for (let tt = prevT + 1 / 90; tt < t; tt += 1 / 90) { reveal(tipPos(tt)); }
            const st = tipPos(t); reveal(st); place(st); prevT = t;
        }, () => {
            scene.remove(pen); quill.visible = true;
            // 2 secondes après la fin, le dessin s'efface petit à petit
            run(2 + 1.6, (u, t) => { overlayMat.opacity = t < 2 ? 1 : 1 - (t - 2) / 1.6; },
                () => { ink.clearRect(0, 0, CAN, CAN); inkTex.needsUpdate = true; overlayMat.opacity = 1; writing = false; });
        });
    }


    // ----- La chope : on boit petit à petit, quand elle est vide un clic la remplit -----
    const BEER_BASE = 0.1, BEER_H = 0.76;                    // fond et hauteur de la bière dans le modèle
    const SIPS = 5;                                          // nombre de gorgées pour la vider
    function setBeer(mug, level) {
        const beer = mug.getObjectByName('Beer'), foam = mug.getObjectByName('Foam');
        if (!beer || !foam) { return; }
        const lv = Math.max(0, Math.min(1, level));
        beer.scale.y = Math.max(0.001, lv);
        beer.position.y = BEER_BASE * (1 - lv);              // le fond reste en place, la surface descend
        foam.position.y = -BEER_H * (1 - lv);                // la mousse suit la surface
        beer.visible = foam.visible = lv > 0.04;
    }
    const ease2 = (u) => u * u * (3 - 2 * u);
    function drinkOrFill(mug) {
        const beer = mug.getObjectByName('Beer');
        if (!beer) { wobble(mug, 'z', 0.1, 17, 1.4, 3.6); return; }
        const u = mug.userData;
        if (u.level === undefined) { u.level = 1; u.baseY = mug.position.y; }
        if (u.busy) { return; }
        u.busy = true;
        if (u.level < 0.04) {                                // vide : on la remplit
            const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 1, 12), new THREE.MeshStandardMaterial({ color: 0xd98a14, emissive: 0x7a3d00, emissiveIntensity: 0.5, transparent: true, opacity: 0.88, roughness: 0.2 }));
            stream.raycast = () => {};
            scene.add(stream);
            const top = 3.6;                                  // d'où tombe le filet de bière
            u.level = 1;
            run(1.9, (k, t) => {
                const fill = ease2(Math.min(1, Math.max(0, (t - 0.25) / 1.3)));
                setBeer(mug, fill);
                const surface = BEER_BASE + BEER_H * fill;
                const grow = Math.min(1, t / 0.25), fade = t > 1.55 ? 1 - (t - 1.55) / 0.3 : 1;
                const lenTop = top, lenBottom = (t < 1.55) ? surface : 1.0;
                const len = Math.max(0.01, (lenTop - lenBottom) * grow);
                stream.visible = fade > 0 && t < 1.85;
                stream.scale.set(fade, len, fade);
                stream.position.set(mug.position.x, lenTop - len / 2, mug.position.z);
                if (t > 1.3) { const s = 1 + Math.sin((t - 1.3) * 10) * 0.012; mug.scale.set(s, 1, s); }
                // la mousse gonfle à la fin
                const foam = mug.getObjectByName('Foam'); if (foam) { foam.scale.y = 0.4 + 0.6 * ease2(Math.min(1, Math.max(0, (t - 1.0) / 0.8))); }
            }, () => {
                scene.remove(stream); stream.geometry.dispose(); stream.material.dispose();
                mug.scale.set(1, 1, 1); setBeer(mug, 1);
                const foam = mug.getObjectByName('Foam'); if (foam) { foam.scale.y = 1; }
                u.busy = false;
            });
            return;
        }
        // une gorgée : la chope ne bouge pas, le niveau de bière descend et la mousse tressaute un peu
        const from = u.level, to = Math.max(0, from - 1 / SIPS);
        u.level = to < 0.04 ? 0 : to;
        run(1.1, (k, t) => {
            const drink = ease2(Math.min(1, t / 0.9));
            setBeer(mug, from + (to - from) * drink);
            const foam = mug.getObjectByName('Foam');
            if (foam) { foam.scale.y = 1 + 0.12 * Math.sin(Math.min(1, t / 0.5) * Math.PI) * (1 - k); }
        }, () => { setBeer(mug, u.level); const foam = mug.getObjectByName('Foam'); if (foam) { foam.scale.y = 1; } u.busy = false; });
    }

    // ----- Le message de la bouteille : un vrai parchemin dessiné par le code ; si public/img/bottle-note.png existe, l'image y est collée -----
    const NOTE_W = 760, NOTE_H = 560;
    const noteAspect = { v: NOTE_W / NOTE_H };
    const noteMap = (() => {
        const c = document.createElement('canvas'); c.width = NOTE_W; c.height = NOTE_H;
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
        function paint(img) {
            const g = c.getContext('2d'); g.clearRect(0, 0, NOTE_W, NOTE_H);
            // forme irrégulière : les bords du papier sont déchirés
            const edge = (x0, y0, x1, y1, n) => { const pts = []; for (let i = 0; i <= n; i++) { const k = i / n; pts.push([x0 + (x1 - x0) * k + (Math.random() - 0.5) * 8, y0 + (y1 - y0) * k + (Math.random() - 0.5) * 8]); } return pts; };
            const pts = [].concat(edge(10, 10, NOTE_W - 10, 10, 60), edge(NOTE_W - 10, 10, NOTE_W - 10, NOTE_H - 10, 44), edge(NOTE_W - 10, NOTE_H - 10, 10, NOTE_H - 10, 60), edge(10, NOTE_H - 10, 10, 10, 44));
            g.save(); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.clip();
            const gr = g.createRadialGradient(NOTE_W / 2, NOTE_H / 2, 40, NOTE_W / 2, NOTE_H / 2, NOTE_W * 0.65);
            gr.addColorStop(0, '#ecdcb0'); gr.addColorStop(0.7, '#d9c08a'); gr.addColorStop(1, '#a9824a');
            g.fillStyle = gr; g.fillRect(0, 0, NOTE_W, NOTE_H);
            for (let i = 0; i < 9000; i++) {                          // fibres du papier
                g.fillStyle = 'rgba(' + (90 + Math.random() * 50) + ',' + (60 + Math.random() * 40) + ',20,' + (0.02 + Math.random() * 0.06) + ')';
                g.fillRect(Math.random() * NOTE_W, Math.random() * NOTE_H, 1 + Math.random() * 6, 1);
            }
            for (let i = 0; i < 14; i++) {                            // taches
                const x = Math.random() * NOTE_W, y = Math.random() * NOTE_H, r = 20 + Math.random() * 70;
                const sg = g.createRadialGradient(x, y, 0, x, y, r); sg.addColorStop(0, 'rgba(120,80,30,0.13)'); sg.addColorStop(1, 'rgba(120,80,30,0)');
                g.fillStyle = sg; g.fillRect(x - r, y - r, r * 2, r * 2);
            }
            if (img) {                                                // l'image, collée dans le papier (elle prend la teinte du parchemin)
                const mw = NOTE_W - 120, mh = NOTE_H - 110, k = Math.min(mw / img.width, mh / img.height);
                const w = img.width * k, h = img.height * k;
                g.globalCompositeOperation = 'multiply'; g.drawImage(img, (NOTE_W - w) / 2, (NOTE_H - h) / 2, w, h); g.globalCompositeOperation = 'source-over';
            } else {
                g.fillStyle = '#3b2a14'; g.textAlign = 'center';
                g.font = 'italic 40px Georgia, serif'; g.fillText('Un message', NOTE_W / 2, 200);
                g.fillText('dans la bouteille...', NOTE_W / 2, 260);
                g.font = '24px Georgia, serif'; g.fillStyle = 'rgba(59,42,20,0.7)'; g.fillText('(image à venir)', NOTE_W / 2, 330);
                g.strokeStyle = 'rgba(59,42,20,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(250, 360); g.bezierCurveTo(320, 340, 440, 380, 510, 355); g.stroke();
            }
            const eg = g.createRadialGradient(NOTE_W / 2, NOTE_H / 2, NOTE_H * 0.38, NOTE_W / 2, NOTE_H / 2, NOTE_W * 0.62);   // bords brûlés / noircis
            eg.addColorStop(0, 'rgba(60,25,5,0)'); eg.addColorStop(1, 'rgba(50,20,4,0.75)');
            g.fillStyle = eg; g.fillRect(0, 0, NOTE_W, NOTE_H);
            g.restore();
            t.needsUpdate = true;
        }
        paint(null);
        const im = new Image();
        im.onload = () => { paint(im); };
        im.src = 'public/img/bottle-note.png';
        return t;
    })();
    let activeNote = null;                                              // le message ouvert en ce moment (pour le ranger au prochain clic)
    window.addEventListener('pointerdown', () => { if (activeNote) { activeNote.skip = true; } });
    window.addEventListener('keydown', () => { if (activeNote) { activeNote.skip = true; } });

    // ----- La bouteille : on la débouche (le bouchon saute), on verse, quand elle est vide on la rebouche -----
    const WINE_BASE = 0.02, WINE_H = 0.88;
    function setWine(bottle, level) {
        const wine = bottle.getObjectByName('Wine');
        if (!wine) { return; }
        const lv = Math.max(0, Math.min(1, level));
        wine.scale.y = Math.max(0.001, lv);
        wine.position.y = WINE_BASE * (1 - lv);
        wine.visible = lv > 0.03;
    }
    // Le rouleau de parchemin : un vrai petit objet 3D, couché dans la bouteille (visible dès que le vin a disparu)
    function ensureNote(b, u) {
        if (u.note) { return u.note; }
        const W = 2.5, H = W / noteAspect.v;
        const g = new THREE.Group(); g.name = 'Message'; g.rotation.order = 'ZYX';
        const pg = new THREE.PlaneGeometry(1, 1, 1, 18);
        const pp = pg.attributes.position;
        for (let i = 0; i < pp.count; i++) { const y = pp.getY(i) * 2; pp.setZ(i, 0.07 * Math.pow(Math.abs(y), 6)); }
        pg.computeVertexNormals();
        const paper = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: noteMap, side: THREE.DoubleSide, toneMapped: false, transparent: true, alphaTest: 0.5 }));
        paper.raycast = () => {}; g.add(paper);
        const rollMat = new THREE.MeshStandardMaterial({ color: 0xd7bd86, roughness: 0.9 });
        const capMat = new THREE.MeshStandardMaterial({ color: 0x8a6232, roughness: 0.8 });
        const rollGeo = new THREE.CylinderGeometry(0.12, 0.12, 1, 20).rotateZ(Math.PI / 2);
        const capGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.05, 16).rotateZ(Math.PI / 2);
        const rolls = [new THREE.Mesh(rollGeo, rollMat), new THREE.Mesh(rollGeo, rollMat)];
        const caps = [];
        rolls.forEach((r, ri) => { r.raycast = () => {}; g.add(r); [-1, 1].forEach((sd) => { const c = new THREE.Mesh(capGeo, capMat); c.raycast = () => {}; c.userData = { sd, ri }; caps.push(c); g.add(c); }); });
        const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.16, 16).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9c1c24, roughness: 0.6 }));
        ribbon.raycast = () => {}; g.add(ribbon);
        function layout(unroll) {                                   // unroll : 0 = rouleau fermé, 1 = parchemin ouvert
            const h = Math.max(0.001, H * unroll);
            paper.scale.set(W, h, 1); paper.visible = unroll > 0.03;
            rolls.forEach((r) => r.scale.set(W + 0.05, 1, 1));
            rolls[0].position.y = h / 2; rolls[1].position.y = -h / 2;
            caps.forEach((c) => c.position.set(c.userData.sd * (W / 2 + 0.05), rolls[c.userData.ri].position.y, 0));
            ribbon.visible = unroll < 0.25;
        }
        layout(0);
        const ws = b.getWorldScale(new THREE.Vector3()).x;
        g.position.set(0, 0.5, 0); g.rotation.set(0, 0, 1.2); g.scale.setScalar(0.42 / ws);
        g.visible = false; b.add(g);
        u.note = { g, W, H, layout };
        return u.note;
    }
    function bottleAction(b) {
        const u = b.userData;
        if (u.state === undefined) { u.state = 'corked'; u.level = 1; u.baseY = b.position.y; u.baseZ = b.position.z; u.baseRot = b.rotation.x; }
        if (u.busy) { if (u.noteHold) { u.skip = true; } return; }   // un clic pendant la lecture range le message
        const cork = b.getObjectByName('Cork');
        if (u.state === 'corked' && !cork) { wobble(b, 'x', 0.09, 14, 1.6, 3.2); return; }
        u.busy = true;
        const neck = () => b.localToWorld(new THREE.Vector3(0, 2.1, 0));

        if (u.state === 'corked') {                          // POP : le bouchon saute
            const p0 = neck();
            scene.attach(cork);
            const land = new THREE.Vector3(b.position.x + 0.85, 0.09, b.position.z + 0.95);
            const spin = new THREE.Vector3(rand(6, 11), rand(-4, 4), rand(6, 11));
            cork.userData.land = land;
            run(1.5, (k, t) => {
                const hh = 2.2, T = 1.5;                       // monte puis retombe (parabole)
                const x = p0.x + (land.x - p0.x) * (t / T), z = p0.z + (land.z - p0.z) * (t / T);
                const y = p0.y + (land.y - p0.y) * (t / T) + hh * 4 * (t / T) * (1 - t / T);
                cork.position.set(x, y, z);
                cork.rotation.set(spin.x * t * (1 - k * 0.7), spin.y * t, spin.z * t * (1 - k * 0.7));
            }, () => {
                cork.position.copy(land); cork.rotation.set(0, 0.6, Math.PI / 2);
                // petit rebond
                const b0 = cork.position.clone();
                run(0.35, (k) => { cork.position.y = b0.y + Math.sin(k * Math.PI) * 0.14; }, () => { cork.position.copy(b0); });
            });
            // gerbe de vin / bulles qui sort du goulot
            for (let i = 0; i < 12; i++) {
                const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: star, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xff6a7a }));
                sp.position.copy(p0); sp.renderOrder = 10; scene.add(sp);
                const vx = rand(-0.5, 0.5), vz = rand(-0.5, 0.5), vy = rand(1.2, 2.6), life = rand(0.6, 1.1), size = rand(0.08, 0.2);
                run(life, (k, t) => {
                    sp.position.set(p0.x + vx * t, p0.y + vy * t - 3.4 * t * t, p0.z + vz * t);
                    sp.scale.setScalar(size * (1 - k)); sp.material.opacity = 1 - k;
                }, () => { scene.remove(sp); sp.material.dispose(); });
            }
            wobble(b, 'z', 0.07, 16, 1.0, 4);
            const sc0 = ensureNote(b, u);                         // le vin disparaît : on voit le rouleau couché dans le verre
            const glass = b.getObjectByName('BottleGlass');
            if (glass) { glass.material = glass.material.clone(); glass.material.transparent = true; glass.material.depthWrite = false; }
            run(1.0, (k) => {
                setWine(b, 1 - ease2(k)); if (k > 0.35) { sc0.g.visible = true; }
                if (glass) { glass.material.opacity = 1 - 0.62 * ease2(k); }      // le verre devient transparent : on voit le rouleau dedans
            }, () => { setWine(b, 0); u.level = 0; });
            run(0.5, () => {}, () => { u.state = 'open'; u.busy = false; });
            return;
        }

        if (u.state === 'open') {                            // le message sort de la bouteille
            const sc = ensureNote(b, u);
            const g = sc.g, W = sc.W, H = sc.H;
            const ws = b.getWorldScale(new THREE.Vector3()).x, REST = 0.42;
            const p0 = neck();
            const restWorld = b.localToWorld(new THREE.Vector3(0, 0.5, 0));
            scene.attach(g); g.visible = true;
            const hp = new THREE.Vector3(b.position.x - 1.0, 1.7, b.position.z + 4.2);
            for (let i = 0; i < 10; i++) {                  // petites étincelles dorées au départ
                const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: star, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffd27a }));
                sp.position.copy(p0); sp.renderOrder = 10; scene.add(sp);
                const vx = rand(-0.5, 0.5), vz = rand(-0.5, 0.5), vy = rand(0.8, 2), life = rand(0.6, 1), size = rand(0.07, 0.16);
                run(life, (k, t) => { sp.position.set(p0.x + vx * t, p0.y + vy * t - 2.5 * t * t, p0.z + vz * t); sp.scale.setScalar(size * (1 - k)); sp.material.opacity = 1 - k; }, () => { scene.remove(sp); sp.material.dispose(); });
            }
            const RISE = 1.7, OPEN = 0.9, HOLD = 9, CLOSE = 1.5;
            let phase = 'rise', ph0 = 0, from = null, doneFlag = false;
            const cur = { pos: g.position.clone(), unroll: 0, scl: REST };
            u.skip = false; activeNote = u;
            // le rouleau sort par le goulot : debout dans la bouteille, il monte le long de l'axe, puis part vers l'avant
            const axis = (y) => b.localToWorld(new THREE.Vector3(0, y, 0));
            const Y_IN = 0.6, Y_OUT = 2.1 + 0.62;                       // centre du rouleau : au fond / juste au-dessus du goulot
            const pIn = axis(Y_IN), pOut = axis(Y_OUT);
            const tmp = new THREE.Object3D(); tmp.position.copy(hp); tmp.lookAt(camera.position);
            const faceQ = tmp.quaternion.clone();
            const upQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2, 'ZYX'));
            const tmpE = new THREE.Euler(0, 0, 0, 'ZYX');
            const noteAnim = run(RISE + OPEN + HOLD + CLOSE + 5, (k, t) => {
                if (u.skip && phase !== 'close') { phase = 'close'; ph0 = t; from = { pos: cur.pos.clone(), unroll: cur.unroll, scl: cur.scl, q: g.quaternion.clone() }; }
                if (phase === 'rise') {
                    const r = Math.min(1, t / RISE);
                    cur.unroll = 0;
                    if (r < 0.22) {                                  // il se redresse dans la bouteille
                        const m = ease2(r / 0.22);
                        cur.pos.lerpVectors(restWorld, pIn, m); cur.scl = REST;
                        g.rotation.set(0, 0, 1.2 + (Math.PI / 2 - 1.2) * m);
                    } else if (r < 0.55) {                           // il monte tout droit dans le goulot, en tournant sur lui-même
                        const m = ease2((r - 0.22) / 0.33);
                        cur.pos.lerpVectors(pIn, pOut, m); cur.scl = REST;
                        g.rotation.set(0, 0, Math.PI / 2); g.rotateY(0); tmpE.set(m * 9, 0, Math.PI / 2, 'ZYX'); g.quaternion.setFromEuler(tmpE);
                    } else {                                         // une fois dehors, il part vers l'avant en s'agrandissant
                        const m = ease2((r - 0.55) / 0.45);
                        cur.pos.lerpVectors(pOut, hp, m); cur.pos.y += Math.sin(m * Math.PI) * 0.8;
                        cur.scl = REST + (1 - REST) * m;
                        g.quaternion.copy(upQ).slerp(faceQ, m);
                    }
                    g.position.copy(cur.pos);
                    if (t >= RISE) { phase = 'open'; ph0 = t; }
                } else if (phase === 'open') {
                    cur.pos.copy(hp); cur.scl = 1; cur.unroll = ease2(Math.min(1, (t - ph0) / OPEN));
                    g.position.copy(cur.pos); g.quaternion.copy(faceQ); g.lookAt(camera.position);
                    if (t - ph0 >= OPEN) { phase = 'hold'; ph0 = t; }
                } else if (phase === 'hold') {
                    cur.pos.copy(hp); cur.pos.y += Math.sin(t * 1.6) * 0.05; cur.unroll = 1;
                    g.position.copy(cur.pos); g.lookAt(camera.position);
                    if (t - ph0 >= HOLD) { u.skip = true; }
                } else {                                        // il se renroule, se redresse, redescend dans le goulot puis se couche
                    const c = Math.min(1, (t - ph0) / CLOSE);
                    cur.unroll = from.unroll * (1 - Math.min(1, c * 2.2));
                    if (c < 0.4) {
                        const m = ease2(c / 0.4);
                        cur.pos.lerpVectors(from.pos, pOut, m); cur.scl = from.scl + (REST - from.scl) * m;
                        g.quaternion.copy(from.q).slerp(upQ, m);
                    } else if (c < 0.78) {
                        const m = ease2((c - 0.4) / 0.38);
                        cur.pos.lerpVectors(pOut, pIn, m); cur.scl = REST;
                        tmpE.set(-m * 9, 0, Math.PI / 2, 'ZYX'); g.quaternion.setFromEuler(tmpE);
                    } else {
                        const m = ease2((c - 0.78) / 0.22);
                        cur.pos.lerpVectors(pIn, restWorld, m); cur.scl = REST;
                        g.rotation.set(0, 0, Math.PI / 2 + (1.2 - Math.PI / 2) * m);
                    }
                    g.position.copy(cur.pos);
                    if (c >= 1) { doneFlag = true; }
                }
                g.scale.setScalar(cur.scl);
                sc.layout(cur.unroll);
                if (doneFlag) { noteAnim.dur = 0.0001; }
            }, () => {
                activeNote = null; u.skip = false;
                b.add(g); g.position.set(0, 0.5, 0); g.rotation.set(0, 0, 1.2); g.scale.setScalar(REST / ws); sc.layout(0);
                u.busy = false;
            });
            return;
        }

    }
    const actions = {
        dice(item) {
            const d = item.object;
            if (d.userData.rolling) { return; }
            d.userData.rolling = true;
            const x0 = d.position.x, z0 = d.position.z, y0 = d.position.y;
            // obstacles : les tas de pièces, les autres dés et (si fournis par la scène) la console. Le dé choisit un endroit libre,
            // et son trajet ne doit pas passer à travers non plus.
            const obst = [];
            items.forEach((it) => {
                if (it.kind === 'coins') { const bx = new THREE.Box3().setFromObject(it.object), c = bx.getCenter(new THREE.Vector3()), sz = bx.getSize(new THREE.Vector3()); obst.push([c.x, c.z, Math.max(sz.x, sz.z) / 2 + 0.2]); }
                if (it.kind === 'dice' && it.object !== d) { obst.push([it.object.position.x, it.object.position.z, 0.36]); }
            });
            extraObstacles().forEach((o) => obst.push(o));
            const DR = 0.3;                                         // rayon du dé + marge
            const free = (px, pz) => obst.every((o) => Math.hypot(px - o[0], pz - o[1]) > o[2] + DR);
            const pathFree = (ax, az, bx2, bz2) => { for (let i = 1; i <= 12; i++) { const k = i / 12; if (!free(ax + (bx2 - ax) * k, az + (bz2 - az) * k)) { return false; } } return true; };
            let x1 = x0, z1 = z0;
            for (let tries = 0; tries < 60; tries++) {
                const cx = THREE.MathUtils.clamp(x0 + rand(-1.6, 1.6), -2.2, 3.4);
                const cz = THREE.MathUtils.clamp(z0 + rand(-1.0, 1.0), 1.3, 3.0);
                if (free(cx, cz) && pathFree(x0, z0, cx, cz)) { x1 = cx; z1 = cz; break; }
            }
            const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.floor(rand(0, 4)) * Math.PI / 2, rand(0, 6.28), Math.floor(rand(0, 4)) * Math.PI / 2, 'YXZ'));
            const q0 = d.quaternion.clone();
            const axis = new THREE.Vector3(rand(-1, 1), rand(-0.3, 0.3), rand(-1, 1)).normalize();
            const spinQ = new THREE.Quaternion();
            run(1.25, (u) => {
                const e = 1 - Math.pow(1 - u, 2);
                d.position.x = x0 + (x1 - x0) * e;
                d.position.z = z0 + (z1 - z0) * e;
                d.position.y = y0 + 1.7 * Math.pow(1 - u, 1.5) * Math.abs(Math.sin(3 * Math.PI * u));
                spinQ.setFromAxisAngle(axis, 14 * (1 - e));
                d.quaternion.copy(q0).slerp(q1, e).premultiply(spinQ);
            }, () => { d.position.set(x1, y0, z1); d.quaternion.copy(q1); d.userData.rolling = false; });
        },
        coins(item) {
            const g = item.object;
            const box = new THREE.Box3().setFromObject(g);
            const size = box.getSize(new THREE.Vector3());
            for (let i = 0; i < 7; i++) {
                const sp = new THREE.Sprite(starMat());
                sp.position.set(rand(box.min.x, box.max.x), box.max.y + rand(0.02, 0.18), rand(box.min.z, box.max.z));
                sp.scale.setScalar(0.0001);
                sp.renderOrder = 10;
                scene.add(sp);
                const delay = i * 0.11, life = 0.85, big = rand(0.55, 1.0) + Math.min(size.x, 1) * 0.2;
                run(delay + life, (u, t) => {
                    const k = Math.max(0, (t - delay) / life);
                    const s = Math.sin(Math.PI * Math.min(1, k));
                    sp.scale.setScalar(big * s * s);
                    sp.material.rotation = k * 1.4;
                    sp.material.opacity = s;
                }, () => { scene.remove(sp); sp.material.dispose(); });
            }
        },
        candle() {
            run(1.8, (u) => { flare = Math.pow(1 - u, 1.6); }, () => { flare = 0; });
            flare = 1;
            // petites étincelles qui montent
            const origin = new THREE.Vector3();
            if (flame) { flame.getWorldPosition(origin); }
            for (let i = 0; i < 8; i++) {
                const sp = new THREE.Sprite(starMat());
                sp.position.copy(origin).add(new THREE.Vector3(rand(-0.05, 0.05), 0.2, rand(-0.05, 0.05)));
                sp.renderOrder = 10; scene.add(sp);
                const vx = rand(-0.5, 0.5), vz = rand(-0.5, 0.5), vy = rand(0.9, 1.8), life = rand(0.7, 1.3), size = rand(0.12, 0.26), p0 = sp.position.clone();
                run(life, (u, t) => {
                    sp.position.set(p0.x + vx * t * 0.5, p0.y + vy * t - 0.6 * t * t, p0.z + vz * t * 0.5);
                    sp.scale.setScalar(size * (1 - u)); sp.material.opacity = 1 - u;
                }, () => { scene.remove(sp); sp.material.dispose(); });
            }
        },
        mug(item) { drinkOrFill(item.object); },
        bottle(item) { bottleAction(item.object); },
        barrel(item) { wobble(item.object, 'z', 0.07, 12, 1.5, 3.4); },
        inkwell(item) { writeOnPaper(item.object); },
    };

    function pick(event) {
        pointer.set((event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1);
        ray.setFromCamera(pointer, camera);
        let best = null, bestD = Infinity;
        items.forEach((it) => {
            const hit = ray.intersectObject(it.object, true)[0];
            if (hit && hit.distance < bestD) { best = it; bestD = hit.distance; }
        });
        return best;
    }

    function click(event) {
        const it = pick(event);
        if (!it) { return false; }
        actions[it.kind](it);
        return true;
    }

    let timeScale = 1;                       // (ralentir les animations, utile pour les tests)
    function update(dt) {
        dt *= timeScale;
        for (let i = anims.length - 1; i >= 0; i--) {
            const a = anims[i];
            a.t += dt;
            const u = Math.min(1, a.t / a.dur);
            a.step(u, a.t);
            if (u >= 1) { a.done && a.done(); anims.splice(i, 1); }
        }
        // la flamme se ravive : plus grande, plus lumineuse
        if (flame) { flame.scale.multiply(new THREE.Vector3(1 + flare * 0.5, 1 + flare * 0.9, 1 + flare * 0.5)); }
        candleLight.intensity += flare * 55;           // (appelé après le scintillement normal de la bougie)
    }

    function setAction(kind, fn) { actions[kind] = fn; }      // remplace le comportement d'un objet (ex. le tonneau, géré dans cats.js)

    return { add, click, pick, update, setAction, run, wobble, setObstacles(fn) { extraObstacles = fn; }, set timeScale(v) { timeScale = v; }, get flare() { return flare; }, get active() { return anims.length; } };
}
