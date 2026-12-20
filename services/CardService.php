<?php

namespace services;

use PDOException;
use helpers\UUID;
use exceptions\CardNotFoundException;
use exceptions\ExtensionNotFoundException;
use models\Card;
use models\CardDAO;

/**
 * Coordonne les DAO pour créer des objets Card complets (avec leur extension).
 * Écrit aussi un log pour chaque création, modification et suppression.
 */
class CardService
{
    private CardDAO $cardDAO;
    private ExtensionService $extensionService;
    private LogService $logService;

    public function __construct()
    {
        $this->cardDAO = new CardDAO();
        $this->extensionService = new ExtensionService();
        $this->logService = new LogService();
    }

    /**
     * Retourne toutes les cartes sous forme d'objets Card.
     * @return Card[]
     */
    public function getAll(): array
    {
        $cards = [];
        foreach ($this->cardDAO->getAll() as $row) {
            $cards[] = $this->createCard($row);
        }
        return $cards;
    }

    /**
     * Retourne une carte à partir de son id.
     * @throws CardNotFoundException si l'id n'existe pas
     */
    public function getByID(string $id): Card
    {
        return $this->createCard($this->cardDAO->getByID($id));
    }

    /**
     * Ajoute une carte en base avec un nouvel id.
     * Retourne true si la carte a bien été ajoutée (false si l'extension n'existe pas ou si la base refuse).
     * @param array<string, mixed> $data
     */
    public function addCard(array $data): bool
    {
        $name = $data['name'] ?? '?';
        try {
            $card = $this->createCard($data);
            $card->setId(UUID::uuid7());
            $created = $this->cardDAO->createCard($card) > 0;
        } catch (ExtensionNotFoundException | PDOException $e) {
            $this->logService->log(LogService::CREATE, LogService::FAILURE, "card \"$name\" : " . $e->getMessage());
            return false;
        }

        $status = $created ? LogService::SUCCESS : LogService::FAILURE;
        $this->logService->log(LogService::CREATE, $status, "card \"$name\" (id " . $card->getId() . ')');
        return $created;
    }

    /**
     * Supprime une carte.
     * Retourne true si une carte a bien été supprimée.
     */
    public function deleteCard(string $id): bool
    {
        try {
            $deleted = $this->cardDAO->deleteCard($id) > 0;
        } catch (PDOException $e) {
            $this->logService->log(LogService::DELETE, LogService::FAILURE, "card $id : " . $e->getMessage());
            return false;
        }

        $status = $deleted ? LogService::SUCCESS : LogService::FAILURE;
        $this->logService->log(LogService::DELETE, $status, "card $id");
        return $deleted;
    }

    /**
     * Modifie une carte existante avec les nouvelles données.
     * @throws CardNotFoundException si l'id n'existe pas
     * @throws ExtensionNotFoundException si l'extension n'existe pas
     * @param array<string, mixed> $data
     */
    public function editCard(array $data): void
    {
        $id = $data['id'] ?? '?';
        try {
            $card = $this->createCard($data);
            // Lève CardNotFoundException si la carte n'existe pas
            $this->cardDAO->getByID($card->getId());
            $this->cardDAO->editCard($card);
        } catch (CardNotFoundException | ExtensionNotFoundException | PDOException $e) {
            $this->logService->log(LogService::UPDATE, LogService::FAILURE, "card $id : " . $e->getMessage());
            throw $e;
        }

        $this->logService->log(LogService::UPDATE, LogService::SUCCESS, "card $id");
    }

    /**
     * Crée un objet Card à partir d'une ligne de la base ou d'un formulaire.
     * La base et les formulaires donnent l'id de l'extension : on le remplace par l'objet Extension.
     * @throws ExtensionNotFoundException si l'extension n'existe pas
     * @param array<string, mixed> $data
     */
    private function createCard(array $data): Card
    {
        $data['extension'] = $this->extensionService->getByID((int) $data['extension']);
        $card = new Card();
        $card->hydrate($data);
        return $card;
    }
}