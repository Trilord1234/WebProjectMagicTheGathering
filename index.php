<?php
require_once 'vendor/autoload.php';

use Twig\Environment;
use Twig\Extension\DebugExtension;
use Twig\Loader\FilesystemLoader;

$loader = new FilesystemLoader('views');
$twig = new Environment($loader, [
    'debug' => true,
]);
$twig->addExtension(new DebugExtension());

echo $twig->render('home.twig', [
    'username' => 'Trilord',
    'title' => 'MagicTheGathering'
]);