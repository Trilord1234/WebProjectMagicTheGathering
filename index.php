<?php
require_once 'vendor/autoload.php';

use controllers\MainController;
use Twig\Environment;
use Twig\Extension\DebugExtension;
use Twig\Loader\FilesystemLoader;

$loader = new FilesystemLoader('views');
$twig = new Environment($loader, [
    'debug' => true,
]);
$twig->addExtension(new DebugExtension());

$controller = new MainController($twig);
$controller->index();