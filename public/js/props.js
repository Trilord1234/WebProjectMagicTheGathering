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
    const anims = [];                       // animations en cours : { t, dur, step(u, dt), done() }
    const star = starTexture();
    const starMat = () => new THREE.SpriteMaterial({ map: star, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    let flare = 0;                          // la flamme se ravive (1 -> 0)
    const ray = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    function add(object, kind, extra) { items.push({ object, kind, ...extra }); }

    function run(dur, step, done) { anims.push({ t: 0, dur, step, done }); }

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

    const actions = {
        dice(item) {
            const d = item.object;
            if (d.userData.rolling) { return; }
            d.userData.rolling = true;
            const x0 = d.position.x, z0 = d.position.z, y0 = d.position.y;
            const x1 = THREE.MathUtils.clamp(x0 + rand(-1.4, 1.4), -2.2, 3.4);
            const z1 = THREE.MathUtils.clamp(z0 + rand(-0.9, 0.9), 1.3, 3.0);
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
        mug(item) { wobble(item.object, 'z', 0.1, 17, 1.4, 3.6); },
        bottle(item) { wobble(item.object, 'x', 0.09, 14, 1.6, 3.2); },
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

    return { add, click, pick, update, set timeScale(v) { timeScale = v; }, get flare() { return flare; }, get active() { return anims.length; } };
}
