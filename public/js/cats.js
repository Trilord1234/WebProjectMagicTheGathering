// =========================================================
// The barrel and its three cats.
// When the barrel is clicked several times very fast, the lid starts to
// jump, then it lifts up and the cats escape: they climb on the edge,
// jump on the table and walk around. A click on the barrel calls them back:
// they go back in and the lid closes. A click on a cat makes it jump.
// Models: public/models/kevin.glb, dr_purrfect.glb, monsieur_moustache.glb
// =========================================================
import * as THREE from 'three';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);

const CAT_SCALE = 0.42;                                  // a cat is about 0.7 tall on the table
const FILES = ['kevin', 'dr_purrfect', 'monsieur_moustache'];

// Areas where the cats are allowed to walk: the left strip and the back strip
// (the middle of the table is reserved for the binder, which opens in the center)
function inZone(x, z) {
    const left = x >= -6.4 && x <= -3.5 && z >= -4.7 && z <= 3.1;
    const back = z >= -4.7 && z <= -2.9 && x >= -6.4 && x <= 3.0;
    return left || back;
}
// Objects on the table that the cats walk around: [x, z, radius]
const OBSTACLES = [[-4.2, -0.6, 0.85], [-4.2, 1.1, 0.55], [-3.7, 2.5, 0.95], [0.6, -3.7, 0.55], [-3.1, -2.3, 0.55]];

function plankTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#5b3a1f'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5; i++) {                                   // planks
        const x = i * 51.2;
        g.fillStyle = `hsl(28, ${32 + Math.random() * 10}%, ${22 + Math.random() * 8}%)`;
        g.fillRect(x + 1.5, 0, 48, 256);
        g.strokeStyle = 'rgba(20,10,4,.35)'; g.lineWidth = 1;
        for (let k = 0; k < 14; k++) { g.beginPath(); const gx = x + 4 + Math.random() * 42; g.moveTo(gx, 0); g.bezierCurveTo(gx + 6, 80, gx - 6, 170, gx + 2, 256); g.stroke(); }
        g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x - 0.5, 0, 3, 256);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
}

// The lid: pivots around the back edge of the barrel
function buildLid() {
    const R = 0.67;
    const pivot = new THREE.Group(); pivot.name = 'LidPivot';
    pivot.position.set(0, 2.2, -0.62);
    const top = new THREE.MeshStandardMaterial({ map: plankTexture(), roughness: 0.85 });
    const side = new THREE.MeshStandardMaterial({ color: 0x3b2412, roughness: 0.9 });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.1, 48), [side, top, side]);
    disc.position.set(0, 0.05, 0.62); disc.castShadow = true; disc.receiveShadow = true;
    pivot.add(disc);
    const iron = new THREE.MeshStandardMaterial({ color: 0x1b1a19, roughness: 0.5, metalness: 0.7 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 8, 24), iron);
    ring.position.set(0, 0.12, 0.62); ring.rotation.x = Math.PI / 2 - 0.5; ring.castShadow = true;
    pivot.add(ring);
    return pivot;
}

export async function createCats({ scene, camera, loader, barrel, getState }) {
    // ----- Loading the 3 cats -----
    let gltfs;
    try {
        gltfs = await Promise.all(FILES.map((n) => loader.loadAsync('public/models/' + n + '.glb')));
    } catch (e) {
        return null;                                          // without the files, the barrel stays a simple barrel
    }

    const barrelBaseZ = barrel.rotation.z;
    const lid = buildLid();
    barrel.add(lid);
    const dark = new THREE.Mesh(new THREE.CircleGeometry(0.6, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0b0503 }));
    dark.position.y = 1.15; dark.raycast = () => {};
    barrel.add(dark);

    function rig(gltf, name) {
        const root = gltf.scene.getObjectByName('Cat') || gltf.scene;
        const group = new THREE.Group(); group.name = name;
        const body = new THREE.Group(); body.scale.setScalar(CAT_SCALE);           // the body (bounces while walking)
        group.add(body); body.add(root);
        const joint = (partName, x, y, z) => {
            const part = root.getObjectByName(partName);
            const pivot = new THREE.Group(); pivot.position.set(x, y, z);
            root.add(pivot); pivot.add(part); part.position.set(-x, -y, -z);       // the piece turns around the joint
            return pivot;
        };
        const rigged = {
            legL: joint('Cat_LegL', -0.17, 0.4, 0.05), legR: joint('Cat_LegR', 0.17, 0.4, 0.05),
            armL: joint('Cat_ArmL', -0.32, 1.02, 0.05), armR: joint('Cat_ArmR', 0.32, 1.02, 0.05),
            head: root.getObjectByName('Cat_Head')
        };
        rigged.head.userData.baseRot = rigged.head.rotation.clone();
        root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        group.visible = false;
        scene.add(group);
        return { name, group, body, ...rigged, mode: 'inside', t: 0, phase: Math.random() * 6, speed: rand(0.75, 1.0), hop: 0, hopT: 0, target: null, wait: 0, heading: 0 };
    }
    const cats = gltfs.map((g, i) => rig(g, FILES[i]));

    // Where the edge of the barrel is, where they land, where they come back
    const rim = new THREE.Vector3();
    const inside = [new THREE.Vector3(-0.2, 0, 0.05), new THREE.Vector3(0.22, 0, -0.1), new THREE.Vector3(0.0, 0, 0.22)];
    function worldRim() { barrel.updateWorldMatrix(true, false); return barrel.localToWorld(rim.set(0, 2.25, 0)); }
    const landings = [[0.9, 1.15], [1.75, 0.55], [0.15, 1.7]];

    // ----- The barrel: fast clicks, jumping lid, opening -----
    const B = { phase: 'closed', energy: 0, lidAngle: 0, lidVel: 0, shake: 0, openAt: 0, closing: false };
    const LID_OPEN = 2.0;

    function barrelClick() {
        if (B.phase === 'open' || B.phase === 'recalling') { recall(); return; }
        if (B.phase !== 'closed') { return; }
        B.energy += 1;
        B.shake = Math.min(1, B.shake + 0.45);
        // the more it is clicked, the harder the lid jumps
        B.lidVel += 1.2 + B.energy * 0.9;
        if (B.energy >= 5) { openBarrel(); }
    }

    function openBarrel() {
        B.phase = 'opening'; B.openAt = 0; B.energy = 0;
        B.lidVel = 6;                                        // a big hit, then the lid tips over
        cats.forEach((c, i) => { c.mode = 'wait-climb'; c.t = -0.9 - i * 0.85; c.group.visible = false; });
    }

    function recall() {
        let any = false;
        cats.forEach((c, i) => {
            if (c.mode === 'walk' || c.mode === 'idle' || c.mode === 'hop') { c.mode = 'recall'; c.wait = i * 0.25; c.target = null; any = true; }
        });
        if (any) { B.phase = 'recalling'; }
    }

    function stepBarrel(dt) {
        B.energy = Math.max(0, B.energy - dt * 0.35);
        B.shake = Math.max(0, B.shake - dt * 1.4);
        barrel.rotation.z = barrelBaseZ + Math.sin(performance.now() / 1000 * 46) * 0.03 * B.shake;
        // the lid is a spring: it goes back towards its position, bounces on the barrel
        let target = 0;
        if (B.phase === 'opening' || B.phase === 'open' || B.phase === 'recalling') { target = LID_OPEN; }
        if (B.phase === 'opening') { B.openAt += dt; if (B.openAt > 0.55) { B.phase = 'open'; } }
        const k = target > 0 ? 38 : 70;
        B.lidVel += ((target - B.lidAngle) * k - B.lidVel * (target > 0 ? 7 : 5.5)) * dt;
        B.lidAngle += B.lidVel * dt;
        if (B.lidAngle < 0) { B.lidAngle = 0; B.lidVel = Math.abs(B.lidVel) * 0.25; }
        if (B.lidAngle > 2.35) { B.lidAngle = 2.35; B.lidVel = -Math.abs(B.lidVel) * 0.3; }
        lid.rotation.x = -B.lidAngle;
    }

    // ----- The cats -----
    function blocked(x, z, ignoreBarrel) {
        if (!inZone(x, z)) { return true; }
        for (const [ox, oz, r] of OBSTACLES) { if ((x - ox) ** 2 + (z - oz) ** 2 < r * r) { return true; } }
        if (!ignoreBarrel) { const b = barrel.position; if ((x - b.x) ** 2 + (z - b.z) ** 2 < 0.95 * 0.95) { return true; } }
        return false;
    }
    function pickTarget(c) {
        for (let tries = 0; tries < 30; tries++) {
            const x = rand(-6.2, 2.8), z = rand(-4.5, 3.0);
            if (blocked(x, z)) { continue; }
            let ok = true;                                               // the straight path must stay free
            for (let s = 1; s <= 10; s++) {
                const px = lerp(c.group.position.x, x, s / 10), pz = lerp(c.group.position.z, z, s / 10);
                if (blocked(px, pz)) { ok = false; break; }
            }
            if (ok) { return new THREE.Vector3(x, 0, z); }
        }
        return null;
    }

    function pose(c, walk, t) {
        // walk: 0 standing, 1 walking
        const s = Math.sin(t * 9), s2 = Math.sin(t * 9 + Math.PI);
        c.legL.rotation.x = s * 0.75 * walk;
        c.legR.rotation.x = s2 * 0.75 * walk;
        c.armL.rotation.x = s2 * 0.55 * walk; c.armR.rotation.x = s * 0.55 * walk;
        c.armL.rotation.z = -0.05 * (1 - walk) + Math.sin(t * 2) * 0.03; c.armR.rotation.z = 0.05 * (1 - walk) - Math.sin(t * 2) * 0.03;
        c.body.position.y = Math.abs(Math.sin(t * 9)) * 0.045 * walk + Math.sin(t * 2.2) * 0.004;
        c.body.rotation.z = Math.sin(t * 9) * 0.05 * walk;
        const base = c.head.userData.baseRot;
        c.head.rotation.set(base.x + Math.sin(t * 9 * 2) * 0.03 * walk, base.y, base.z + Math.sin(t * 9) * 0.04 * walk);
    }

    function face(c, dx, dz, dt, rate = 9) {
        const want = Math.atan2(dx, dz);
        let d = want - c.heading;
        while (d > Math.PI) { d -= Math.PI * 2; } while (d < -Math.PI) { d += Math.PI * 2; }
        c.heading += d * Math.min(1, dt * rate);
        c.group.rotation.y = c.heading;
    }

    function walkTo(c, dt, goal, speedMul = 1) {
        const p = c.group.position;
        let dx = goal.x - p.x, dz = goal.z - p.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.08) { return true; }
        dx /= dist; dz /= dist;
        // a little repulsion between cats
        cats.forEach((o) => {
            if (o === c || !o.group.visible || o.mode === 'inside') { return; }
            const ex = p.x - o.group.position.x, ez = p.z - o.group.position.z, d = Math.hypot(ex, ez);
            if (d < 0.5 && d > 0.001) { dx += (ex / d) * (0.5 - d) * 2.2; dz += (ez / d) * (0.5 - d) * 2.2; }
        });
        const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
        const step = c.speed * speedMul * dt;
        const nx = p.x + dx * step, nz = p.z + dz * step;
        if (c.mode === 'recall' || !blocked(nx, nz)) { p.x = nx; p.z = nz; } else { return 'blocked'; }
        face(c, dx, dz, dt);
        return false;
    }

    function updateCat(c, dt) {
        const g = c.group, p = g.position;
        c.t += dt;
        switch (c.mode) {
            case 'inside': g.visible = false; return;
            case 'wait-climb':
                if (c.t >= 0 && B.phase === 'open') {
                    const i = cats.indexOf(c), r = worldRim();
                    p.set(r.x + inside[i].x, r.y - 0.95, r.z + inside[i].z);
                    g.rotation.y = c.heading = barrelFacing(); g.visible = true; c.mode = 'climb'; c.t = 0;
                }
                return;
            case 'climb': {                                                      // it climbs with its paws on the edge
                const u = clamp(c.t / 1.1, 0, 1), r = worldRim(), i = cats.indexOf(c);
                p.set(r.x + inside[i].x * (1 - u * 0.4), lerp(r.y - 0.95, r.y - 0.04, ease(u)), r.z + inside[i].z * (1 - u * 0.4));
                const grab = Math.sin(c.t * 11) * 0.25;
                c.armL.rotation.z = -2.5 + grab; c.armR.rotation.z = 2.5 - grab;
                c.armL.rotation.x = 0; c.armR.rotation.x = 0;
                c.legL.rotation.x = Math.sin(c.t * 12) * 0.6; c.legR.rotation.x = -Math.sin(c.t * 12) * 0.6;
                if (u >= 1) { c.mode = 'jump'; c.t = 0; c.from = p.clone(); const l = landings[cats.indexOf(c)]; c.to = new THREE.Vector3(barrel.position.x + l[0], 0, barrel.position.z + l[1]); }
                return;
            }
            case 'jump': {                                                       // jump from the edge to the table
                const u = clamp(c.t / 0.8, 0, 1);
                p.x = lerp(c.from.x, c.to.x, u); p.z = lerp(c.from.z, c.to.z, u);
                p.y = lerp(c.from.y, 0, u * u) + Math.sin(u * Math.PI) * 0.55;
                face(c, c.to.x - c.from.x, c.to.z - c.from.z, dt, 14);
                c.armL.rotation.z = -1.7 * (1 - u * 0.5); c.armR.rotation.z = 1.7 * (1 - u * 0.5);
                c.legL.rotation.x = -0.5; c.legR.rotation.x = 0.5;
                if (u >= 1) { p.y = 0; c.mode = 'idle'; c.wait = rand(0.3, 1.0); c.t = 0; }
                return;
            }
            case 'idle':
                pose(c, 0, c.t + c.phase);
                // it looks around
                c.head.rotation.y = Math.sin(c.t * 1.3 + c.phase) * 0.45;
                c.wait -= dt;
                if (c.wait <= 0) { c.target = pickTarget(c); c.mode = c.target ? 'walk' : 'idle'; c.wait = c.target ? 0 : 0.6; c.head.rotation.y = 0; }
                return;
            case 'walk': {
                pose(c, 1, c.t + c.phase);
                const r = walkTo(c, dt, c.target);
                if (r === true || r === 'blocked') { c.mode = 'idle'; c.wait = rand(0.8, 2.8); }
                return;
            }
            case 'hop': {                                                        // click on a cat: it jumps and turns around
                c.hopT += dt;
                const u = clamp(c.hopT / 0.65, 0, 1);
                p.y = Math.sin(u * Math.PI) * 0.42;
                c.armL.rotation.z = -1.6 * Math.sin(u * Math.PI); c.armR.rotation.z = 1.6 * Math.sin(u * Math.PI);
                const toCam = Math.atan2(camera.position.x - p.x, camera.position.z - p.z);
                let d = toCam - c.heading; while (d > Math.PI) { d -= Math.PI * 2; } while (d < -Math.PI) { d += Math.PI * 2; }
                c.heading += d * Math.min(1, dt * 10); g.rotation.y = c.heading;
                if (u >= 1) { p.y = 0; c.armL.rotation.z = c.armR.rotation.z = 0; c.mode = 'idle'; c.wait = rand(0.4, 1.2); }
                return;
            }
            case 'recall': {                                                     // it goes back towards the barrel
                if (c.wait > 0) { c.wait -= dt; pose(c, 0, c.t); return; }
                if (!c.target) { c.target = new THREE.Vector3(barrel.position.x + landings[cats.indexOf(c)][0] * 0.8, 0, barrel.position.z + landings[cats.indexOf(c)][1] * 0.8); }
                pose(c, 1, c.t + c.phase);
                const r = walkTo(c, dt, c.target, 1.25);
                if (r === true) { c.mode = 'enter'; c.t = 0; c.from = p.clone(); }
                return;
            }
            case 'enter': {                                                      // jump on the edge, then it lets itself fall inside
                const i = cats.indexOf(c), r = worldRim();
                if (c.t < 0.7) {
                    const u = c.t / 0.7;
                    p.x = lerp(c.from.x, r.x + inside[i].x * 0.4, u); p.z = lerp(c.from.z, r.z + inside[i].z * 0.4, u);
                    p.y = lerp(0, r.y - 0.04, u) + Math.sin(u * Math.PI) * 0.5;
                    face(c, r.x - c.from.x, r.z - c.from.z, dt, 14);
                    c.armL.rotation.z = -1.5; c.armR.rotation.z = 1.5;
                } else {
                    const u = clamp((c.t - 0.7) / 0.5, 0, 1);
                    p.y = lerp(r.y - 0.04, r.y - 1.0, u * u);
                    if (u >= 1) {
                        c.mode = 'inside'; g.visible = false;
                        if (cats.every((o) => o.mode === 'inside')) { B.phase = 'closed'; B.shake = 0.6; B.lidVel = -2; }
                    }
                }
                return;
            }
        }
    }

    function barrelFacing() { return 0; }                                        // they look towards the camera when coming out

    // ----- Click on a cat / hover -----
    const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
    function pickCat(event) {
        pointer.set((event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1);
        ray.setFromCamera(pointer, camera);
        const visible = cats.filter((c) => c.group.visible);
        const hit = ray.intersectObjects(visible.map((c) => c.group), true)[0];
        if (!hit) { return null; }
        return visible.find((c) => { let o = hit.object; while (o) { if (o === c.group) { return true; } o = o.parent; } return false; }) || null;
    }
    function click(event) {
        const c = pickCat(event);
        if (!c) { return false; }
        if (c.mode === 'idle' || c.mode === 'walk' || c.mode === 'hop') { c.mode = 'hop'; c.hopT = 0; }
        return true;
    }

    function update(dt) {
        stepBarrel(dt);
        cats.forEach((c) => updateCat(c, dt));
    }

    return { update, click, hover: (e) => !!pickCat(e), barrelClick, cats };
}
