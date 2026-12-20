// =========================================================
// Statistiques de la collection, dessinées sur la dernière page du classeur
// (le cuir de la couverture arrière, à droite de la dernière page).
// Les chiffres viennent des cartes de la page (data-rarity, data-cost, data-types, data-extension).
// =========================================================

// Textes affichés (regroupés ici pour les traduire facilement)
const TEXT = {
    title: 'Ma collection',
    cards: ['carte', 'cartes'],
    extensions: ['extension', 'extensions'],
    rarity: 'Raretés',
    colors: 'Couleurs',
    types: 'Types',
    empty: 'Aucune carte pour le moment',
    other: 'Autre'
};

const RARITIES = [['Common', 'Commune'], ['Uncommon', 'Peu commune'], ['Rare', 'Rare'], ['Mythic', 'Mythique'], ['Special', 'Spéciale'], ['Bonus', 'Bonus']];
const COLORS = [['W', '#f3ecc3', 'Blanc'], ['U', '#9cc4e8', 'Bleu'], ['B', '#8c7b83', 'Noir'], ['R', '#e88c6a', 'Rouge'], ['G', '#8fc297', 'Vert'], ['C', '#c9c1b8', 'Incolore']];
const MAIN_TYPES = ['Planeswalker', 'Creature', 'Land', 'Artifact', 'Enchantment', 'Instant', 'Sorcery', 'Battle'];

// Compte les cartes par rareté, couleur et type (fonction simple, sans dessin)
export function collectStats(items) {
    const stats = { total: items.length, extensions: new Set(), rarity: {}, colors: {}, types: {} };
    items.forEach((el) => {
        const d = el.dataset;
        stats.extensions.add(d.extension || '');
        stats.rarity[d.rarity] = (stats.rarity[d.rarity] || 0) + 1;
        // couleurs : les symboles {W}, {U/B}, {2/R}... du coût (une carte sans couleur est "incolore")
        const found = new Set();
        (d.cost || '').replace(/\{([^}]*)\}/g, (all, symbol) => {
            symbol.toUpperCase().split('/').forEach((part) => { if ('WUBRG'.includes(part) && part !== '') { found.add(part); } });
            return all;
        });
        if (found.size === 0) { found.add('C'); }
        found.forEach((c) => { stats.colors[c] = (stats.colors[c] || 0) + 1; });
        // type principal : le premier de la liste qui apparaît avant le tiret ("Artifact Creature - Golem" -> Creature)
        const before = (d.types || '').split(/\s[-—]\s/)[0];
        const main = MAIN_TYPES.find((t) => before.indexOf(t) !== -1) || TEXT.other;
        stats.types[main] = (stats.types[main] || 0) + 1;
    });
    return stats;
}

// Dessine la page : texte gravé (ombre claire en bas, creux foncé), barres creusées dans le cuir
export function statsCanvas(items, width, height) {
    const cv = document.createElement('canvas');
    cv.width = width; cv.height = height;
    const g = cv.getContext('2d');
    const s = collectStats(items);
    const u = width / 800;                                   // unité de dessin : la mise en page est pensée pour 800 de large
    const margin = 78 * u;
    let y = 90 * u;

    // plaque sombre : le texte ressort mieux du cuir
    const plate = 34 * u;
    g.beginPath(); g.roundRect ? g.roundRect(plate, plate, width - plate * 2, height - plate * 2, 26 * u) : g.rect(plate, plate, width - plate * 2, height - plate * 2);
    const bg = g.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, 'rgba(24,11,5,.86)'); bg.addColorStop(1, 'rgba(38,18,9,.86)');
    g.fillStyle = bg; g.fill();
    g.lineWidth = 4 * u; g.strokeStyle = 'rgba(240,200,110,.8)'; g.stroke();

    function engraved(text, x, yy, size, color, align) {
        g.font = Math.round(size * u) + 'px Georgia, serif'; g.textAlign = align || 'left'; g.textBaseline = 'middle';
        g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText(text, x + 2 * u, yy + 3 * u);
        g.fillStyle = color; g.fillText(text, x, yy);
    }
    function groove(x, yy, w, h) {                           // un creux dans le cuir
        g.beginPath(); g.roundRect ? g.roundRect(x, yy, w, h, h / 2) : g.rect(x, yy, w, h);
        g.fillStyle = 'rgba(255,215,170,.3)'; g.save(); g.translate(0, 2 * u); g.fill(); g.restore();
        g.fillStyle = '#0f0603'; g.fill();
    }
    function title(text) {
        engraved(text, margin, y, 42, '#ffd983');
        y += 22 * u;
        g.fillStyle = 'rgba(255,217,131,.7)'; g.fillRect(margin, y, width - margin * 2, 3 * u);
        y += 34 * u;
    }

    engraved(TEXT.title, width / 2, y, 64, '#ffe6a8', 'center'); y += 54 * u;
    const n = s.total, e = s.extensions.size;
    engraved(n + ' ' + TEXT.cards[n === 1 ? 0 : 1] + '  ·  ' + e + ' ' + TEXT.extensions[e === 1 ? 0 : 1], width / 2, y, 33, '#f0cd85', 'center');
    y += 68 * u;

    if (n === 0) { engraved(TEXT.empty, width / 2, y, 28, '#b98f4e', 'center'); return cv; }

    // barres : libellé à gauche, barre creusée, nombre à droite
    function bars(rows) {
        const max = Math.max(1, ...rows.map((r) => r[1]));
        const labelW = 220 * u, barX = margin + labelW, barW = width - barX - margin - 56 * u;
        rows.forEach(([label, count, color]) => {
            engraved(label, margin, y, 33, '#ffe3ac');
            groove(barX, y - 13 * u, barW, 26 * u);
            if (count > 0) {
                const w = Math.max(26 * u, barW * count / max);
                g.beginPath(); g.roundRect ? g.roundRect(barX, y - 13 * u, w, 26 * u, 13 * u) : g.rect(barX, y - 13 * u, w, 26 * u);
                g.fillStyle = color || '#f0bd5c'; g.fill();
            }
            engraved(String(count), width - margin, y, 33, '#fff0c8', 'right');
            y += 44 * u;
        });
        y += 22 * u;
    }

    title(TEXT.rarity);
    bars(RARITIES.map(([key, label]) => [label, s.rarity[key] || 0]).filter((r, i, all) => r[1] > 0 || i < 4));

    title(TEXT.colors);
    bars(COLORS.map(([key, color, name]) => [name, s.colors[key] || 0, color]).filter((r, i) => r[1] > 0 || i < 5));

    title(TEXT.types);
    const typeRows = Object.keys(s.types).map((t) => [t, s.types[t]]).sort((a, b) => b[1] - a[1]).slice(0, 5);
    bars(typeRows);
    return cv;
}
