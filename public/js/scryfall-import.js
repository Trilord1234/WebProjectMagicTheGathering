// =========================================================
// "Récupérer une carte automatiquement" (page Ajouter une carte).
// On colle un lien Gatherer (ou Scryfall) ou on tape le nom de la carte : le site demande la carte à Scryfall
// (https://scryfall.com/docs/api, une API gratuite) et remplit le formulaire. Il reste à vérifier puis à enregistrer.
// =========================================================
(function () {
    'use strict';
    var input = document.getElementById('import-link');
    var button = document.getElementById('import-btn');
    var status = document.getElementById('import-status');
    if (!input || !button || !status) { return; }

    function say(text) { status.textContent = text; }

    // Ajoute au message un lien vers la page "Ajouter une extension", déjà remplie avec le nom et le code
    function offerExtension(card) {
        var link = document.createElement('a');
        link.href = 'index.php?action=add-card-extension&name=' + encodeURIComponent(card.set_name || '') + '&code=' + encodeURIComponent(card.set || '');
        link.textContent = 'Ajouter l\'extension « ' + (card.set_name || card.set) + ' »';
        status.appendChild(document.createTextNode(' '));
        status.appendChild(link);
        status.appendChild(document.createTextNode(' (puis reviens ici refaire l\'import).'));
    }

    // Met un nom sous la forme d'une fin de lien Gatherer : "Skyclave Basilica" -> "skyclave-basilica"
    function slugify(name) {
        return String(name).toLowerCase().replace(/['’,.!?:]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    }

    // Transforme ce que l'utilisateur a écrit en { path : adresse de l'API Scryfall, hint : nom de la face voulue }
    function apiPath(text) {
        var value = text.trim();
        if (value === '') { return null; }
        if (!/^https?:\/\//i.test(value)) {
            return { path: 'cards/named?fuzzy=' + encodeURIComponent(value), hint: slugify(value) };   // juste un nom de carte
        }
        var url;
        try { url = new URL(value); } catch (e) { return null; }
        var parts = url.pathname.split('/').filter(Boolean);
        var host = url.hostname.replace(/^www\./, '');
        // Gatherer : /ZNR/en-us/189/kazandu-valley  ->  extension ZNR, numéro 189
        if (host === 'gatherer.wizards.com' && parts.length >= 3 && /^\d+[a-z★]*$/i.test(parts[2])) {
            return { path: 'cards/' + encodeURIComponent(parts[0].toLowerCase()) + '/' + encodeURIComponent(parts[2]), hint: parts[3] || '' };
        }
        // Scryfall : /card/znr/189/kazandu-valley
        if (host === 'scryfall.com' && parts[0] === 'card' && parts.length >= 3) {
            return { path: 'cards/' + encodeURIComponent(parts[1].toLowerCase()) + '/' + encodeURIComponent(parts[2]), hint: parts[3] || '' };
        }
        return null;
    }

    function setValue(id, value) {
        var field = document.getElementById(id);
        if (field) { field.value = value; }
    }

    function fill(card, hint) {
        var faces = card.card_faces || [];
        // Carte à deux faces : on prend la face du lien (comme Gatherer), sinon la première
        var face = card;
        var other = null;
        if (faces.length) {
            face = faces[0];
            faces.forEach(function (f, i) { if (hint && slugify(f.name) === hint) { face = f; other = faces[1 - i] || null; } });
            if (other === null) { other = faces[1] && face === faces[0] ? faces[1] : faces[0]; }
        }
        var warnings = [];

        // Nom alternatif (cartes Secret Lair, etc.) : on le garde entre parenthèses, il n'y a qu'un champ nom
        var cardName = face.name || card.name || '';
        var altName = face.flavor_name || card.flavor_name || '';
        setValue('name', altName && altName !== cardName ? cardName + ' (' + altName + ')' : cardName);
        setValue('cost', face.mana_cost || card.mana_cost || '');
        // le formulaire écrit les types avec un tiret simple : "Creature - Elf"
        setValue('types', (face.type_line || card.type_line || '').replace(/\s*—\s*/g, ' - '));
        setValue('textbox', face.oracle_text !== undefined ? face.oracle_text : (card.oracle_text || ''));
        setValue('flavortext', face.flavor_text || card.flavor_text || '');
        // Force et endurance : le formulaire n'accepte que des nombres (pas de "*")
        var power = face.power !== undefined ? face.power : card.power;
        var toughness = face.toughness !== undefined ? face.toughness : card.toughness;
        setValue('power', /^\d+$/.test(power || '') ? power : '');
        setValue('toughness', /^\d+$/.test(toughness || '') ? toughness : '');
        if ((power && !/^\d+$/.test(power)) || (toughness && !/^\d+$/.test(toughness))) {
            warnings.push('La force ou l\'endurance (' + power + '/' + toughness + ') n\'est pas un nombre : le champ est resté vide.');
        }
        setValue('illustrator', face.artist || card.artist || '');
        var images = face.image_uris || card.image_uris || {};
        setValue('url_img', images.normal || '');
        if (!images.normal) { warnings.push('Pas d\'image trouvée : colle l\'adresse de l\'image à la main.'); }
        if (other && other.name && other.image_uris) {
            warnings.push('Carte à deux faces : l\'autre face (« ' + other.name + ' ») s\'affichera au dos de la carte, quand tu la retournes.');
        }

        var rarities = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', mythic: 'Mythic', special: 'Special', bonus: 'Bonus' };
        setValue('rarity', rarities[card.rarity] || 'Rare');

        // l'extension doit déjà exister sur le site : on la repère par son code, sinon par son nom
        var select = document.getElementById('extension');
        var found = false;
        if (select) {
            Array.prototype.forEach.call(select.options, function (option) {
                var sameCode = (option.getAttribute('data-code') || '').toLowerCase() === String(card.set || '').toLowerCase();
                var sameName = option.textContent.trim().toLowerCase() === String(card.set_name || '').toLowerCase();
                if (!found && (sameCode || sameName)) { select.value = option.value; found = true; }
            });
        }
        if (!found) {
            warnings.push('L\'extension « ' + card.set_name + ' » (' + String(card.set).toUpperCase() + ') n\'existe pas encore sur le site.');
        }
        say('Carte récupérée : ' + (face.name || card.name) + '. Vérifie les champs, puis enregistre. ' + warnings.join(' '));
        if (!found && select) { offerExtension(card); }
    }

    function run() {
        var request = apiPath(input.value);
        if (request === null) {
            say('Je ne comprends pas ce lien. Colle un lien Gatherer (par exemple https://gatherer.wizards.com/ZNR/en-us/189/kazandu-valley) ou tape le nom de la carte.');
            return;
        }
        button.disabled = true;
        say('Recherche en cours…');
        fetch('https://api.scryfall.com/' + request.path, { headers: { 'Accept': 'application/json' } })
            .then(function (response) {
                if (response.status === 404) { throw new Error('Carte introuvable. Vérifie le lien ou l\'orthographe du nom.'); }
                if (!response.ok) { throw new Error('Scryfall a répondu une erreur (' + response.status + '). Réessaie dans un instant.'); }
                return response.json();
            })
            .then(function (card) { fill(card, request.hint); })
            .catch(function (error) {
                say(error instanceof TypeError ? 'Impossible de joindre Scryfall (connexion ?).' : error.message);
            })
            .then(function () { button.disabled = false; });
    }

    button.addEventListener('click', run);
    input.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') { event.preventDefault(); run(); }       // Entrée ne doit pas envoyer le formulaire
    });
}());
