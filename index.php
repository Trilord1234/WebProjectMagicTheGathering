<?php
// Entry point of the application: prepares Twig, then starts the router.
require_once 'vendor/autoload.php';

use controllers\Router\Router;
use Twig\Environment;
use Twig\Loader\FilesystemLoader;

$loader = new FilesystemLoader('views');
$twig = new Environment($loader);

$router = new Router($twig);
$router->routing($_GET, $_POST);