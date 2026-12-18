<?php
// Relais d'images : sert une image de carte depuis le serveur.
// Utilisé uniquement si le navigateur refuse de charger l'image directement
// dans la scène 3D (sites sans autorisation "CORS").
// Sécurité : seuls les sites de la liste ci-dessous sont autorisés.

const ALLOWED_HOSTS = ['gatherer-static.wizards.com', 'cards.scryfall.io'];

$url = $_GET['url'] ?? '';
$parts = parse_url($url);
if (!is_array($parts) || ($parts['scheme'] ?? '') !== 'https' || !in_array($parts['host'] ?? '', ALLOWED_HOSTS, true)) {
    http_response_code(400);
    exit;
}

$context = stream_context_create(['http' => ['timeout' => 8]]);
$data = @file_get_contents($url, false, $context);
$info = $data === false ? false : @getimagesizefromstring($data);
if ($info === false) {
    http_response_code(502);
    exit;
}

header('Content-Type: ' . $info['mime']);
header('Cache-Control: public, max-age=86400');
echo $data;
