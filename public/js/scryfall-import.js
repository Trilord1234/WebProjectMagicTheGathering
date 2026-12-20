// =========================================================
// "Fetch a card automatically" (Add a card page).
// A Gatherer (or Scryfall) link is pasted or the name of the card is typed: the site asks Scryfall for the card
// (https://scryfall.com/docs/api, a free API) and fills the form. It only remains to check and save.
// =========================================================
(function () {
    'use strict';
    var input = document.getElementById('import-link');
    var button = document.getElementById('import-btn');
    var status = document.getElementById('import-status');
    if (!input || !button || !status) { return; }

    function say(text) { status.textContent = text; }

    // Adds to the message a link to the "Add an extension" page, already filled with the name and the code
    function offerExtension(card) {
        var link = document.createElement('a');
        link.href = 'index.php?action=add-card-extension&name=' + encodeURIComponent(card.set_name || '') + '&code=' + encodeURIComponent(card.set || '');
        link.textContent = 'Add the extension “' + (card.set_name || card.set) + '”';
        status.appendChild(document.createTextNode(' '));
        status.appendChild(link);
        status.appendChild(document.createTextNode(' (then come back here to redo the import).'));
    }

    // Turns a name into the end of a Gatherer link: "Skyclave Basilica" -> "skyclave-basilica"
    function slugify(name) {
        return String(name).toLowerCase().replace(/['’,.!?:]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    }

    // Turns what the user wrote into { path: address of the Scryfall API, hint: name of the wanted face }
    function apiPath(text) {
        var value = text.trim();
        if (value === '') { return null; }
        if (!/^https?:\/\//i.test(value)) {
            return { path: 'cards/named?fuzzy=' + encodeURIComponent(value), hint: slugify(value) };   // just a card name
        }
        var url;
        try { url = new URL(value); } catch (e) { return null; }
        var parts = url.pathname.split('/').filter(Boolean);
        var host = url.hostname.replace(/^www\./, '');
        // Gatherer: /ZNR/en-us/189/kazandu-valley  ->  extension ZNR, number 189
        if (host === 'gatherer.wizards.com' && parts.length >= 3 && /^\d+[a-z★]*$/i.test(parts[2])) {
            return { path: 'cards/' + encodeURIComponent(parts[0].toLowerCase()) + '/' + encodeURIComponent(parts[2]), hint: parts[3] || '' };
        }
        // Scryfall: /card/znr/189/kazandu-valley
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
        // Double-faced card: the face of the link is used (like Gatherer), otherwise the first one
        var face = card;
        var other = null;
        if (faces.length) {
            face = faces[0];
            faces.forEach(function (f, i) { if (hint && slugify(f.name) === hint) { face = f; other = faces[1 - i] || null; } });
            if (other === null) { other = faces[1] && face === faces[0] ? faces[1] : faces[0]; }
        }
        var warnings = [];

        // Alternative name (Secret Lair cards, etc.): it is kept in parentheses, there is only one name field
        var cardName = face.name || card.name || '';
        var altName = face.flavor_name || card.flavor_name || '';
        setValue('name', altName && altName !== cardName ? cardName + ' (' + altName + ')' : cardName);
        setValue('cost', face.mana_cost || card.mana_cost || '');
        // the form writes the types with a simple dash: "Creature - Elf"
        setValue('types', (face.type_line || card.type_line || '').replace(/\s*—\s*/g, ' - '));
        setValue('textbox', face.oracle_text !== undefined ? face.oracle_text : (card.oracle_text || ''));
        setValue('flavortext', face.flavor_text || card.flavor_text || '');
        // Power and toughness: the form only accepts numbers (no "*")
        var power = face.power !== undefined ? face.power : card.power;
        var toughness = face.toughness !== undefined ? face.toughness : card.toughness;
        setValue('power', /^\d+$/.test(power || '') ? power : '');
        setValue('toughness', /^\d+$/.test(toughness || '') ? toughness : '');
        if ((power && !/^\d+$/.test(power)) || (toughness && !/^\d+$/.test(toughness))) {
            warnings.push('The power or the toughness (' + power + '/' + toughness + ') is not a number: the field was left empty.');
        }
        setValue('illustrator', face.artist || card.artist || '');
        var images = face.image_uris || card.image_uris || {};
        setValue('url_img', images.normal || '');
        if (!images.normal) { warnings.push('No image found: paste the address of the image by hand.'); }
        if (other && other.name && other.image_uris) {
            warnings.push('Double-faced card: the other face (“' + other.name + '”) will be shown on the back of the card, when you flip it.');
        }

        var rarities = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', mythic: 'Mythic', special: 'Special', bonus: 'Bonus' };
        setValue('rarity', rarities[card.rarity] || 'Rare');

        // the extension must already exist on the site: it is found by its code, otherwise by its name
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
            warnings.push('The extension “' + card.set_name + '” (' + String(card.set).toUpperCase() + ') does not exist on the site yet.');
        }
        say('Card fetched: ' + (face.name || card.name) + '. Check the fields, then save. ' + warnings.join(' '));
        if (!found && select) { offerExtension(card); }
    }

    function run() {
        var request = apiPath(input.value);
        if (request === null) {
            say('I do not understand this link. Paste a Gatherer link (for example https://gatherer.wizards.com/ZNR/en-us/189/kazandu-valley) or type the name of the card.');
            return;
        }
        button.disabled = true;
        say('Recherche en cours…');
        fetch('https://api.scryfall.com/' + request.path, { headers: { 'Accept': 'application/json' } })
            .then(function (response) {
                if (response.status === 404) { throw new Error('Card not found. Check the link or the spelling of the name.'); }
                if (!response.ok) { throw new Error('Scryfall answered with an error (' + response.status + '). Try again in a moment.'); }
                return response.json();
            })
            .then(function (card) { fill(card, request.hint); })
            .catch(function (error) {
                say(error instanceof TypeError ? 'Cannot reach Scryfall (connection?).' : error.message);
            })
            .then(function () { button.disabled = false; });
    }

    button.addEventListener('click', run);
    input.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') { event.preventDefault(); run(); }       // Enter must not send the form
    });
}());
