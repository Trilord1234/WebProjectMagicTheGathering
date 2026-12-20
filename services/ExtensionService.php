<?php

namespace services;

use PDOException;
use exceptions\ExtensionNotFoundException;
use models\Extension;
use models\ExtensionDAO;

/**
 * Turns the raw data of the DAO into Extension objects.
 */
class ExtensionService
{
    private ExtensionDAO $extensionDAO;
    private LogService $logService;

    public function __construct()
    {
        $this->extensionDAO = new ExtensionDAO();
        $this->logService = new LogService();
    }

    /**
     * Returns all the extensions as Extension objects.
     * @return Extension[]
     */
    public function getAll(): array
    {
        $extensions = [];
        foreach ($this->extensionDAO->getAll() as $row) {
            $extensions[] = $this->createExtension($row);
        }
        return $extensions;
    }

    /**
     * Returns an extension from its id.
     * @throws ExtensionNotFoundException if the id does not exist
     */
    public function getByID(int $id): Extension
    {
        return $this->createExtension($this->extensionDAO->getByID($id));
    }

    /**
     * Adds an extension to the database.
     * Returns true if the extension was added.
     * @param array<string, mixed> $data
     */
    public function addExtension(array $data): bool
    {
        $name = $data['name'] ?? '?';
        try {
            $created = $this->extensionDAO->createExtension($this->createExtension($data)) > 0;
        } catch (PDOException $e) {
            $this->logService->log(LogService::CREATE, LogService::FAILURE, "extension \"$name\" : " . $e->getMessage());
            return false;
        }

        $status = $created ? LogService::SUCCESS : LogService::FAILURE;
        $this->logService->log(LogService::CREATE, $status, "extension \"$name\"");
        return $created;
    }

    /**
     * Creates an Extension object from a row of the database or from a form.
     * @param array<string, mixed> $data
     */
    private function createExtension(array $data): Extension
    {
        $extension = new Extension();
        $extension->hydrate($data);
        return $extension;
    }
}