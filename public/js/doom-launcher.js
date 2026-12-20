// =========================================================
// Starts Doom (shareware version) when the screen of the console is clicked.
// The engine is in public/doom/doom.js, the game in public/doom/doom1.wad.
// The game is drawn on the 3D screen of the console (see arcade.js); the camera moves close to the console (see scene.js).
// The keys go to a hidden element that has the focus; the "Quit" button drawn on the screen (or Quit Game in the Doom menu) stops the game.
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
    token++;                                                  // cancels a start that is still loading
    if (game) { try { game.quit(); } catch (e) { /* already stopped */ } game = null; }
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
    // The keyboard belongs to the game: the tavern behind (Konami code, Enter = open the binder...) must not receive it
    for (const type of ['keydown', 'keyup', 'keypress']) { keys.addEventListener(type, (e) => e.stopPropagation()); }
    document.body.appendChild(keys);

    help = document.createElement('div');
    help.id = 'doom-help';
    help.textContent = 'Arrows: move · Ctrl: shoot · Space: open a door · Shift: run · Esc: game menu';
    document.body.appendChild(help);

    try {
        const { startDoom } = await import('../doom/doom.js');
        if (mine !== token) { return; }
        game = await startDoom(keys, BASE, closeDoom);
        if (mine !== token) { game.quit(); game = null; return; }
        keys.focus({ preventScroll: true });
        // Doom only listens to the keyboard while this element has the focus: if it loses it, it is given back right away
        keys.addEventListener('blur', () => setTimeout(keepFocus, 0));
        const canvas = keys.querySelector('canvas');
        document.dispatchEvent(new CustomEvent('arcade:screen', { detail: { canvas } }));
    } catch (e) {
        console.error(e);
        closeDoom();
    }
}

document.addEventListener('arcade:start', openDoom);
document.addEventListener('arcade:quit', closeDoom);           // the console left: the game is stopped

// During the game, the keyboard stays with the game: clicking on the screen, on the scene or on a button must not take the focus away
function keepFocus() { if (keys && game && document.activeElement !== keys) { keys.focus({ preventScroll: true }); } }
document.addEventListener('mousedown', (e) => { if (keys) { e.preventDefault(); } }, true);   // prevents the click from moving the focus
document.addEventListener('click', keepFocus, true);
window.addEventListener('focus', keepFocus);
document.addEventListener('visibilitychange', keepFocus);
