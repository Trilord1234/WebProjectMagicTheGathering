<?php

namespace models;

use exceptions\ExtensionNotFoundException;

/**
 * Accès aux extensions dans la base de données.
 */
class ExtensionDAO extends BasePDODAO
{
    /**
     * Retourne toutes les extensions sous forme de tableaux bruts, triées par nom.
     */
    public function getAll(): array
    {
        return $this->execRequest('SELECT * FROM extensions ORDER BY name')->fetchAll();
    }

    /**
     * Retourne les données d'une extension à partir de son id.
     * @throws ExtensionNotFoundException si aucune extension n'a cet id
     */
    public function getByID(int $id): array
    {
        $row = $this->execRequest('SELECT * FROM extensions WHERE id = ?', [$id])->fetch();
        if ($row === false) {
            throw new ExtensionNotFoundException("Extension introuvable : $id");
        }
        return $row;
    }

    /**
     * Ajoute une extension en base.
     * Retourne le nombre de lignes ajoutées (1 si tout s'est bien passé).
     */
    public function createExtension(Extension $extension): int
    {
        return $this->execRequest(
            'INSERT INTO extensions (name, code) VALUES (?, ?)',
            [$extension->getName(), $extension->getCode()]
        )->rowCount();
    }
}