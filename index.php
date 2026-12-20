<?php
// Point d'entrée de l'application : prépare Twig puis lance le routeur.
require_once 'vendor/autoload.php';

use controllers\Router\Router;
use Twig\Environment;
use Twig\Loader\FilesystemLoader;

$loader = new FilesystemLoader('views');
$twig = new Environment($loader);

$router = new Router($twig);
$router->routing($_GET, $_POST);