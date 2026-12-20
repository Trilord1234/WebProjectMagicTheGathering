// =========================================================
// Lance Doom (version shareware) quand on clique sur l'écran de la console.
// Le moteur est dans public/doom/doom.js, le jeu dans public/doom/doom1.wad.
// Le jeu est dessiné sur l'écran 3D de la console (voir arcade.js) ; la caméra s'approche de la console (voir scene.js).
// Les touches vont à un élément caché qui a le focus ; le bouton "Quitter" dessiné sur l'écran (ou Quit Game dans le menu de Doom) arrête la partie.
// =========================================================
const BASE = 'public/doom/';

const CSS = `
#doom-keys { position: fixed; left: -9999px; top: 0; width: 640px; height: 400px; outline: none; }
#doom-help { position: fixed; left: 50%; bottom: 1rem; transform: translateX(-50%); z-index: 1000; max-width: 94vw; text-align: center; font: 0.85rem "Courier New", monospace;
    color: #f4f1ea; background: rgba(10, 5, 3, 0.72); border-radius: 6px; padding: 0.35rem 0.8rem; pointer-events: none; }
`;

let keys = null, help = null;
let game = null;
let token = 0;

function addStyle() {
    if (document.getElementById('doom-style')) { return; }
    const style = document.createElement('style');
    style.id = 'doom-style';
    style.textContent = CSS;
    document.head.appendChild(style);
}

export function closeDoom() {
    token++;                                                  // annule un lancement encore en cours de chargement
    if (game) { try { game.quit(); } catch (e) { /* déjà arrêté */ } game = null; }
    for (const el of [keys, help]) { if (el) { el.remove(); } }
    keys = help = null;
    document.dispatchEvent(new CustomEvent('arcade:stop'));
}

export async function openDoom() {
    if (keys) { return; }
    addStyle();
    const mine = ++token;

    keys = document.createElement('div');
    keys.id = 'doom-keys';
    keys.tabIndex = 0;
    // Le clavier appartient au jeu : on empêche la taverne derrière (code Konami, Entrée = ouvrir le classeur…) de le recevoir
    for (const type of ['keydown', 'keyup', 'keypress']) { keys.addEventListener(type, (e) => e.stopPropagation()); }
    document.body.appendChild(keys);

    help = document.createElement('div');
    help.id = 'doom-help';
    help.textContent = 'Flèches : bouger · Ctrl : tirer · Espace : ouvrir une porte · Maj : courir · Échap : menu du jeu';
    document.body.appendChild(help);

    try {
        const { startDoom } = await import('../doom/doom.js');
        if (mine !== token) { return; }
        game = await startDoom(keys, BASE, closeDoom);
        if (mine !== token) { game.quit(); game = null; return; }
        keys.focus({ preventScroll: true });
        // Doom n'écoute le clavier que tant que cet élément a le focus : s'il le perd, on le lui rend tout de suite
        keys.addEventListener('blur', () => setTimeout(keepFocus, 0));
        const canvas = keys.querySelector('canvas');
        document.dispatchEvent(new CustomEvent('arcade:screen', { detail: { canvas } }));
    } catch (e) {
        console.error(e);
        closeDoom();
    }
}

document.addEventListener('arcade:start', openDoom);
document.addEventListener('arcade:quit', closeDoom);           // la console est repartie : on arrête la partie

// Pendant la partie, le clavier reste au jeu : cliquer sur l'écran, sur la scène ou sur un bouton ne doit pas lui retirer le focus
function keepFocus() { if (keys && game && document.activeElement !== keys) { keys.focus({ preventScroll: true }); } }
document.addEventListener('mousedown', (e) => { if (keys) { e.preventDefault(); } }, true);   // empêche le clic de déplacer le focus
document.addEventListener('click', keepFocus, true);
window.addEventListener('focus', keepFocus);
document.addEventListener('visibilitychange', keepFocus);
