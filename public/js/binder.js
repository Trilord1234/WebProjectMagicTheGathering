(function () {
    'use strict';

    // =========================================================
    // Carte agrandie (zoom) : s'ouvre depuis la scène 3D (scene.js)
    // ou, sans 3D, depuis la liste simple des cartes.
    // =========================================================
    const ANIMATION_MS = 350;
    const zoom = document.getElementById('zoom');
    const zoomCard = document.getElementById('zoom-card');
    const zoomFlip = document.getElementById('zoom-flip');
    const zoomImg = document.getElementById('zoom-img');
    const zoomBack = zoom.querySelector('.zoom-back');
    const defaultBack = zoomBack ? zoomBack.getAttribute('src') : '';      // le dos habituel des cartes

    // Carte à deux faces (images Scryfall) : le dos de la carte est son autre face, dont l'adresse ne change que par "front" / "back".
    // Si cette image n'existe pas (carte normale), on remet le dos habituel.
    function otherSide(url) {
        if (url.indexOf('/front/') !== -1) { return url.replace('/front/', '/back/'); }
        if (url.indexOf('/back/') !== -1) { return url.replace('/back/', '/front/'); }
        return '';
    }
    function showBack(url) {
        if (!zoomBack) { return; }
        const other = otherSide(url);
        zoomBack.hidden = false;
        zoomBack.onerror = other === '' ? function () { zoomBack.hidden = true; } : function () {
            zoomBack.onerror = function () { zoomBack.hidden = true; };      // le dos habituel est absent lui aussi : on le cache
            zoomBack.src = defaultBack;
        };
        zoomBack.src = other || defaultBack;
    }
    let currentItem = null;
    let currentRect = null;       // position écran de la carte qui a servi de départ
    let onZoomClosed = null;

    function zoomIsOpen() {
        return !zoom.hidden;
    }

    // Symboles de mana : codes de la police Mana qui existent (le reste reste écrit en texte)
    const SYMBOLS = new Set("0 1 10 100 1000000 11 12 13 14 15 16 17 18 19 2 20 2b 2g 2r 2u 2w 2x 3 3x 4 4x 5 5x 6 6x 7 8 9 b bg bgp bp br brp c cb cg chaos cr cu cw e fw g gp gu gup gw gwp p r rg rgp rp rw rwp s tap u ub ubp untap up ur urp w wb wbp wp wu wup x y z".split(' '));
    let showSymbols = false;                 // affichage normal par défaut : {T}, {2}{U}...
    try { showSymbols = localStorage.getItem('mtg-symbols') === '1'; } catch (e) { /* stockage indisponible : on garde le texte */ }

    // "{W/U}" -> "wu", "{T}" -> "tap" ; vide si le symbole est inconnu
    function symbolCode(token) {
        let code = token.slice(1, -1).toLowerCase().replace(/\//g, '');
        if (code === 't') { code = 'tap'; }
        if (code === 'q') { code = 'untap'; }
        return SYMBOLS.has(code) ? code : '';
    }

    // Écrit un texte de carte, avec les symboles dessinés si l'option est active
    function setRich(id, text) {
        const el = document.getElementById(id);
        el.textContent = '';
        el.hidden = text === '';
        if (!showSymbols) { el.textContent = text; return; }
        text.split(/(\{[^}]+\})/).forEach(function (part) {
            const code = /^\{[^}]+\}$/.test(part) ? symbolCode(part) : '';
            if (code === '') { el.appendChild(document.createTextNode(part)); return; }
            const icon = document.createElement('i');
            icon.className = 'ms ms-' + code + ' ms-cost ms-shadow';
            icon.title = part;
            el.appendChild(icon);
        });
    }

    let richTexts = { cost: '', textbox: '', flavor: '' };
    function refreshRich() {
        setRich('zoom-cost', richTexts.cost);
        setRich('zoom-textbox', richTexts.textbox);
        setRich('zoom-flavor', richTexts.flavor);
    }

    function setText(id, text) {
        const el = document.getElementById(id);
        el.textContent = text;
        el.hidden = text === '';
    }

    // Place l'image agrandie à l'endroit (et à la taille) d'un rectangle donné
    function placeOver(rect) {
        zoomCard.style.transition = 'none';
        zoomCard.style.transform = 'none';
        const target = zoomCard.getBoundingClientRect();
        const dx = rect.left + rect.width / 2 - (target.left + target.width / 2);
        const dy = rect.top + rect.height / 2 - (target.top + target.height / 2);
        const scale = rect.width / target.width;
        zoomCard.style.transform = 'translate(' + dx + 'px, ' + dy + 'px) scale(' + scale + ')';
        zoomCard.getBoundingClientRect(); // force le navigateur à appliquer ce point de départ
        zoomCard.style.transition = 'transform ' + ANIMATION_MS + 'ms ease';
    }

    // Anime l'image agrandie jusqu'à un rectangle
    function moveTo(rect) {
        const target = zoomCard.getBoundingClientRect();
        const dx = rect.left + rect.width / 2 - (target.left + target.width / 2);
        const dy = rect.top + rect.height / 2 - (target.top + target.height / 2);
        const scale = rect.width / target.width;
        zoomCard.style.transition = 'transform ' + ANIMATION_MS + 'ms ease';
        zoomCard.style.transform = 'translate(' + dx + 'px, ' + dy + 'px) scale(' + scale + ')';
    }

    function flipCard() {
        zoomFlip.classList.toggle('flipped');
    }

    // item : élément de la liste des cartes ; rectFrom : d'où la carte part (écran) ; closedCallback : appelé quand elle est rangée
    function openZoom(item, rectFrom, closedCallback) {
        const data = item.dataset;
        currentRect = rectFrom || item.getBoundingClientRect();
        onZoomClosed = closedCallback || null;

        zoomImg.src = data.img;
        showBack(data.img);
        zoomImg.alt = data.name;
        setText('zoom-name', data.name);
        richTexts = { cost: data.cost, textbox: data.textbox, flavor: data.flavor };
        refreshRich();
        setText('zoom-types', data.types);

        const meta = [data.rarity, data.extension];
        if (data.illustrator) { meta.push('Illustration : ' + data.illustrator); }
        if (data.power !== '' && data.toughness !== '') { meta.push(data.power + ' / ' + data.toughness); }
        setText('zoom-meta', meta.join(' · '));

        const encodedId = encodeURIComponent(data.id);
        document.getElementById('zoom-edit').href = 'index.php?action=edit-card&id=' + encodedId;
        document.getElementById('zoom-delete').href = 'index.php?action=del-card&id=' + encodedId;

        // la carte s'ouvre toujours face visible
        zoomFlip.style.transition = 'none';
        zoomFlip.classList.remove('flipped');
        zoomFlip.getBoundingClientRect();
        zoomFlip.style.transition = '';

        currentItem = item;
        zoom.hidden = false;
        placeOver(currentRect);
        zoom.classList.add('open');
        zoomCard.style.transform = 'none'; // la carte glisse vers le centre
    }

    function closeZoom() {
        if (!currentItem) { return; }
        const rectBack = currentRect;
        const callback = onZoomClosed;
        currentItem = null; currentRect = null; onZoomClosed = null;

        zoomFlip.classList.remove('flipped'); // on la remet face visible avant de la ranger
        moveTo(rectBack);
        zoom.classList.remove('open');

        window.setTimeout(function () {
            zoom.hidden = true;
            if (callback) { callback(); }
        }, ANIMATION_MS);
    }

    // Sans 3D : un clic sur une carte de la liste ouvre le zoom
    document.querySelectorAll('.card-item').forEach(function (item) {
        item.addEventListener('click', function () { openZoom(item); });
        item.addEventListener('keydown', function (event) {
            if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openZoom(item); }
        });
    });

    document.getElementById('zoom-turn').addEventListener('click', flipCard);

    // Bouton : texte normal <-> symboles de mana
    const symbolsBtn = document.getElementById('zoom-symbols');
    function updateSymbolsBtn() {
        const label = showSymbols ? 'Afficher le texte normal' : 'Afficher les symboles de mana';
        symbolsBtn.setAttribute('aria-pressed', showSymbols ? 'true' : 'false');
        symbolsBtn.title = label;
        symbolsBtn.setAttribute('aria-label', label);
    }
    symbolsBtn.addEventListener('click', function () {
        showSymbols = !showSymbols;
        try { localStorage.setItem('mtg-symbols', showSymbols ? '1' : '0'); } catch (e) { /* tant pis, ce n'est qu'un confort */ }
        updateSymbolsBtn();
        refreshRich();
    });
    updateSymbolsBtn();
    zoomFlip.addEventListener('click', flipCard);

    zoom.querySelectorAll('[data-close]').forEach(function (el) {
        el.addEventListener('click', closeZoom);
    });

    // Carte qui brûle : l'image est redessinée sur un canvas, pixel par pixel, du bas vers le haut.
    // Quand le feu est fini, on va sur la route de suppression (index.php?action=del-card&id=...).
    let burning = false;
    function burnAndGo(href) {
        if (burning) { return; }
        const box = zoomFlip.getBoundingClientRect();
        const cw = Math.round(box.width), ch = Math.round(box.height);
        const M = 90;                                              // marge autour de la carte pour les flammes
        const cv = document.createElement('canvas');
        cv.width = cw + 2 * M; cv.height = ch + 2 * M;
        cv.style.cssText = 'position:fixed;left:' + (box.left - M) + 'px;top:' + (box.top - M) + 'px;width:' + cv.width + 'px;height:' + cv.height + 'px;pointer-events:none;z-index:60';
        zoomFlip.classList.remove('flipped');
        zoom.appendChild(cv);
        const g = cv.getContext('2d');
        burning = true;
        zoom.style.pointerEvents = 'none';
        zoomFlip.style.transition = 'none'; zoomFlip.style.visibility = 'hidden';
        zoomFlip.getBoundingClientRect();

        // bruit lisse : c'est lui qui donne la forme irrégulière du feu
        function makeNoise(gw, gh) { const a = new Float32Array((gw + 1) * (gh + 1)); for (let i = 0; i < a.length; i++) { a[i] = Math.random(); } return { a, gw, gh }; }
        function sample(n, u, v) {
            const x = u * n.gw, y = v * n.gh, x0 = Math.min(n.gw - 1, Math.floor(x)), y0 = Math.min(n.gh - 1, Math.floor(y));
            const fx = x - x0, fy = y - y0, W = n.gw + 1;
            const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
            const top = n.a[y0 * W + x0] * (1 - sx) + n.a[y0 * W + x0 + 1] * sx;
            const bot = n.a[(y0 + 1) * W + x0] * (1 - sx) + n.a[(y0 + 1) * W + x0 + 1] * sx;
            return top * (1 - sy) + bot * sy;
        }
        const n1 = makeNoise(6, 8), n2 = makeNoise(18, 25), n3 = makeNoise(60, 84);
        const field = new Float32Array(cw * ch);
        for (let y = 0; y < ch; y++) {
            for (let x = 0; x < cw; x++) {
                const u = x / cw, v = y / ch;
                const n = sample(n1, u, v) * 0.55 + sample(n2, u, v) * 0.3 + sample(n3, u, v) * 0.15;
                field[y * cw + x] = n * 0.3 + (1 - v) * 0.7;       // le bas brûle en premier
            }
        }
        // Le feu ne lit jamais les pixels de l'image (elle vient d'un autre site : le navigateur l'interdit).
        // On dessine l'image, puis on gomme la partie brûlée et on peint le bord incandescent par-dessus.
        const maskC = document.createElement('canvas'); maskC.width = cw; maskC.height = ch;
        const ovC = document.createElement('canvas'); ovC.width = cw; ovC.height = ch;
        const mg = maskC.getContext('2d'), og = ovC.getContext('2d');
        const maskD = mg.createImageData(cw, ch), ovD = og.createImageData(cw, ch);
        const m = maskD.data, o = ovD.data;
        const parts = [];
        const DURATION = 3600;
        const t0 = performance.now();
        let last = t0;

        function spawn(kind, x, y) {
            parts.push({ kind, x, y, vx: (Math.random() - 0.5) * (kind === 'ember' ? 60 : 24), vy: -(kind === 'ember' ? 60 + Math.random() * 90 : kind === 'flame' ? 40 + Math.random() * 50 : 20 + Math.random() * 25),
                age: 0, life: kind === 'ember' ? 0.8 + Math.random() * 0.9 : kind === 'flame' ? 0.35 + Math.random() * 0.3 : 0.9 + Math.random() * 0.8,
                size: kind === 'ember' ? 1.5 + Math.random() * 2 : kind === 'flame' ? 10 + Math.random() * 14 : 16 + Math.random() * 20 });
        }

        function frame(now) {
            const dt = Math.min(0.05, (now - last) / 1000); last = now;
            const p = Math.min(1, (now - t0) / DURATION);
            const th = -0.04 + p * 1.0;
            for (let i = 0, k = 0; i < field.length; i++, k += 4) {
                const d = field[i] - th;
                if (d < 0) { m[k + 3] = 255; o[k + 3] = 0; continue; }          // brûlé : on gommera ce pixel
                m[k + 3] = 0;
                if (d < 0.02) {                                     // le front du feu : braise jaune/orange
                    const t = d / 0.02;
                    o[k] = 255; o[k + 1] = 210 - 120 * t; o[k + 2] = 80 - 60 * t; o[k + 3] = 255;
                } else if (d < 0.07) {                              // papier carbonisé
                    const t = (d - 0.02) / 0.05;
                    o[k] = 30; o[k + 1] = 14; o[k + 2] = 8; o[k + 3] = 255 * (1 - t * t);
                } else if (d < 0.12) {                              // léger brunissement avant le feu
                    const t = (d - 0.07) / 0.05;
                    o[k] = 60; o[k + 1] = 28; o[k + 2] = 10; o[k + 3] = 110 * (1 - t);
                } else { o[k + 3] = 0; }
            }
            mg.putImageData(maskD, 0, 0); og.putImageData(ovD, 0, 0);
            g.globalCompositeOperation = 'source-over';
            g.clearRect(0, 0, cv.width, cv.height);
            g.save(); g.beginPath();
            if (g.roundRect) { g.roundRect(M, M, cw, ch, 16); } else { g.rect(M, M, cw, ch); }
            g.clip(); g.drawImage(zoomImg, M, M, cw, ch); g.restore();
            g.globalCompositeOperation = 'destination-out'; g.drawImage(maskC, M, M);
            g.globalCompositeOperation = 'source-atop'; g.drawImage(ovC, M, M);
            g.globalCompositeOperation = 'source-over';

            // particules : on en fait naître là où le feu avance
            if (p < 1) {
                for (let tries = 0, made = 0; tries < 160 && made < 3; tries++) {
                    const x = Math.floor(Math.random() * cw), y = Math.floor(Math.random() * ch), i = y * cw + x, d = field[i] - th;
                    if (d >= 0 && d < 0.02 ) {
                        const r = Math.random();
                        spawn(r < 0.45 ? 'flame' : r < 0.8 ? 'ember' : 'smoke', M + x, M + y); made++;
                    }
                }
            }
            for (let j = parts.length - 1; j >= 0; j--) {
                const q = parts[j]; q.age += dt;
                const u = q.age / q.life;
                if (u >= 1) { parts.splice(j, 1); continue; }
                q.x += q.vx * dt; q.y += q.vy * dt;
                if (q.kind === 'flame') {
                    const r = q.size * (1 - u * 0.6);
                    const gr = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
                    gr.addColorStop(0, 'rgba(255,235,150,' + (0.55 * (1 - u)) + ')'); gr.addColorStop(0.5, 'rgba(255,120,20,' + (0.4 * (1 - u)) + ')'); gr.addColorStop(1, 'rgba(200,30,0,0)');
                    g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.beginPath(); g.arc(q.x, q.y, r, 0, 6.3); g.fill();
                } else if (q.kind === 'ember') {
                    g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,' + Math.floor(120 + 100 * (1 - u)) + ',40,' + (1 - u) + ')';
                    g.beginPath(); g.arc(q.x, q.y, q.size * (1 - u * 0.5), 0, 6.3); g.fill();
                } else {
                    const r = q.size * (0.6 + u);
                    const gr = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
                    gr.addColorStop(0, 'rgba(40,36,34,' + (0.28 * Math.sin(u * Math.PI)) + ')'); gr.addColorStop(1, 'rgba(40,36,34,0)');
                    g.globalCompositeOperation = 'source-over'; g.fillStyle = gr; g.beginPath(); g.arc(q.x, q.y, r, 0, 6.3); g.fill();
                }
            }
            g.globalCompositeOperation = 'source-over';
            if (p < 1 || parts.length > 0) { window.requestAnimationFrame(frame); }
            else { window.location.href = href; }                  // fini : on va sur la route de suppression
        }
        window.requestAnimationFrame(frame);
    }

    // Confirmation avant de supprimer, puis la carte brûle et on passe sur del-card
    document.getElementById('zoom-delete').addEventListener('click', function (event) {
        event.preventDefault();
        if (!window.confirm('Supprimer cette carte ?')) { return; }
        burnAndGo(this.href);
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && !burning) { closeZoom(); }
    });

    // Utilisé par la scène 3D
    const api = {
        openCard: openZoom,
        isZoomOpen: zoomIsOpen
    };
    window.Binder = api;
})();
