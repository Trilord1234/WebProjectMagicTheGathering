<?php

namespace services;

use exceptions\CardNotFoundException;
use models\Card;
use models\CardDAO;

/**
 * Transforme les données brutes du DAO en objets Card.
 */
class CardService
{
    private CardDAO $cardDAO;

    public function __construct()
    {
        $this->cardDAO = new CardDAO();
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
     * Crée un objet Card à partir d'une ligne de la base.
     */
    private function createCard(array $data): Card
    {
        $card = new Card();
        $card->hydrate($data);
        return $card;
    }
}