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
    let currentItem = null;
    let currentRect = null;       // position écran de la carte qui a servi de départ
    let onZoomClosed = null;

    function zoomIsOpen() {
        return !zoom.hidden;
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
        zoomImg.alt = data.name;
        setText('zoom-name', data.name);
        setText('zoom-cost', data.cost);
        setText('zoom-types', data.types);
        setText('zoom-textbox', data.textbox);
        setText('zoom-flavor', data.flavor);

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
    zoomFlip.addEventListener('click', flipCard);

    zoom.querySelectorAll('[data-close]').forEach(function (el) {
        el.addEventListener('click', closeZoom);
    });

    // Confirmation avant de supprimer
    document.getElementById('zoom-delete').addEventListener('click', function (event) {
        if (!window.confirm('Supprimer cette carte ?')) {
            event.preventDefault();
        }
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') { closeZoom(); }
    });

    // Utilisé par la scène 3D
    window.Binder = {
        openCard: openZoom,
        isZoomOpen: zoomIsOpen
    };
})();
