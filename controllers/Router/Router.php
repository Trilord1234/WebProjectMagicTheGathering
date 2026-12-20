<?php

namespace controllers\Router;

use Throwable;
use services\LogService;
use controllers\Router\Route\RouteDelCard;
use controllers\Router\Route\RouteEditCard;
use controllers\Router\Route\RouteAddExtension;
use controllers\Router\Route\RouteLogin;
use controllers\Router\Route\RouteLogs;
use controllers\CardController;
use controllers\Router\Route\RouteAddCard;
use controllers\MainController;
use controllers\Router\Route\RouteIndex;
use Twig\Environment;

/**
 * Le routeur lit l'action de l'adresse, trouve la bonne route et la lance.
 */
class Router
{
    /** @var array<string, Route> */
    private array $routeList = [];

    /** @var array<string, MainController|CardController> */
    private array $ctrlList = [];

    private string $action_key;

    private Environment $templates;

    public function __construct(Environment $templates, string $name_of_action_key = 'action')
    {
        $this->templates = $templates;
        $this->action_key = $name_of_action_key;
        $this->createControllerList();
        $this->createRouteList();
    }

    private function createControllerList(): void
    {
        $this->ctrlList = [
            'main' => new MainController($this->templates),
            'card' => new CardController($this->templates),
        ];
    }

    private function createRouteList(): void
    {
        $this->routeList = [
            '' => new RouteIndex('', $this->ctrlList['main']),
            'add-card' => new RouteAddCard('add-card', $this->ctrlList['card']),
            'edit-card' => new RouteEditCard('edit-card', $this->ctrlList['card']),
            'del-card' => new RouteDelCard('del-card', $this->ctrlList['card']),
            'add-card-extension' => new RouteAddExtension('add-card-extension', $this->ctrlList['card']),
            'logs' => new RouteLogs('logs', $this->ctrlList['main']),
            'login' => new RouteLogin('login', $this->ctrlList['main']),
        ];
    }

    /**
     * Choisit la route d'après l'adresse et la lance.
     *
     * @param array<string, mixed> $get  contenu de $_GET
     * @param array<string, mixed> $post contenu de $_POST
     */
    public function routing(array $get, array $post): void
    {
        $action = '?';
        try {
            $action = (string) ($get[$this->action_key] ?? '');
            if (!isset($this->routeList[$action])) {
                $this->ctrlList['main']->displayError("Cette page n'existe pas.", 404);
                return;
            }
            $method = empty($post) ? 'GET' : 'POST';
            $params = $method === 'POST' ? array_merge($get, $post) : $get;
            $this->routeList[$action]->action($params, $method);
        } catch (Throwable $e) {
            // Le détail de l'erreur est écrit dans les logs, l'utilisateur voit seulement un message simple
            $details = sprintf('action "%s" : %s (%s:%d)', $action, $e->getMessage(), basename($e->getFile()), $e->getLine());
            (new LogService())->log(LogService::ERROR, LogService::FAILURE, $details);
            $this->ctrlList['main']->displayError("Une erreur est survenue.", 500);
        }
    }
}