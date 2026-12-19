<?php

namespace services;

use helpers\UUID;
use exceptions\CardNotFoundException;
use exceptions\ExtensionNotFoundException;
use models\Card;
use models\CardDAO;

/**
 * Coordonne les DAO pour créer des objets Card complets (avec leur extension).
 */
class CardService
{
    private CardDAO $cardDAO;
    private ExtensionService $extensionService;

    public function __construct()
    {
        $this->cardDAO = new CardDAO();
        $this->extensionService = new ExtensionService();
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
     * Retourne true si la carte a bien été ajoutée (false si l'extension n'existe pas).
     */
    public function addCard(array $data): bool
    {
        try {
            $card = $this->createCard($data);
        } catch (ExtensionNotFoundException $e) {
            return false;
        }
        $card->setId(UUID::uuid7());
        return $this->cardDAO->createCard($card) > 0;
    }

    /**
     * Supprime une carte.
     * Retourne true si une carte a bien été supprimée.
     */
    public function deleteCard(string $id): bool
    {
        return $this->cardDAO->deleteCard($id) > 0;
    }

    /**
     * Modifie une carte existante avec les nouvelles données.
     * @throws CardNotFoundException si l'id n'existe pas
     * @throws ExtensionNotFoundException si l'extension n'existe pas
     */
    public function editCard(array $data): void
    {
        $card = $this->createCard($data);
        // Lève CardNotFoundException si la carte n'existe pas
        $this->cardDAO->getByID($card->getId());
        $this->cardDAO->editCard($card);
    }

    /**
     * Crée un objet Card à partir d'une ligne de la base ou d'un formulaire.
     * La base et les formulaires donnent l'id de l'extension : on le remplace par l'objet Extension.
     * @throws ExtensionNotFoundException si l'extension n'existe pas
     */
    private function createCard(array $data): Card
    {
        $data['extension'] = $this->extensionService->getByID((int) $data['extension']);
        $card = new Card();
        $card->hydrate($data);
        return $card;
    }
}