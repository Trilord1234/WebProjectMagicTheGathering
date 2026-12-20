<?php

namespace models;

use exceptions\ExtensionNotFoundException;

/**
 * Access to the extensions in the database.
 */
class ExtensionDAO extends BasePDODAO
{
    /**
     * Returns all the extensions as raw arrays, sorted by name.
     * @return array<int, array<string, mixed>>
     */
    public function getAll(): array
    {
        return $this->execRequest('SELECT * FROM extensions ORDER BY name')->fetchAll();
    }

    /**
     * Returns the data of an extension from its id.
     * @throws ExtensionNotFoundException if no extension has this id
     * @return array<string, mixed>
     */
    public function getByID(int $id): array
    {
        $row = $this->execRequest('SELECT * FROM extensions WHERE id = ?', [$id])->fetch();
        if ($row === false) {
            throw new ExtensionNotFoundException("Extension not found: $id");
        }
        return $row;
    }

    /**
     * Adds an extension to the database.
     * Returns the number of rows added (1 if everything went well).
     */
    public function createExtension(Extension $extension): int
    {
        return $this->execRequest(
            'INSERT INTO extensions (name, code) VALUES (?, ?)',
            [$extension->getName(), $extension->getCode()]
        )->rowCount();
    }
}