<?php
require_once 'vendor/autoload.php';

use controllers\Router\Router;
use Twig\Environment;
use Twig\Extension\DebugExtension;
use Twig\Loader\FilesystemLoader;

$loader = new FilesystemLoader('views');
$twig = new Environment($loader, [
    'debug' => true,
]);
$twig->addExtension(new DebugExtension());

$router = new Router($twig);
$router->routing($_GET, $_POST);