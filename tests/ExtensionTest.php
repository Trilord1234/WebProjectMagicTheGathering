<?php

declare(strict_types=1);
namespace tests;

use config\Config;
use config\ConfigMode;
use exceptions\ExtensionNotFoundException;
use models\Extension;
use PHPUnit\Framework\TestCase;
use services\ExtensionService;

final class ExtensionTest extends TestCase
{
    private ExtensionService $extensionService;

    /**
     * Exécuté avant chaque test : on passe en mode test (base mtg_collection_test).
     */
    protected function setUp(): void
    {
        Config::setMode(ConfigMode::TESTMODE);
        $this->extensionService = new ExtensionService();
    }

    /**
     * Exécuté après chaque test : on remet le mode normal.
     */
    protected function tearDown(): void
    {
        Config::setMode(ConfigMode::DEBUGMODE);
    }

    public function testGetAllExtensions(): void
    {
        $extensions = $this->extensionService->getAll();

        $this->assertNotEmpty($extensions);
        $this->assertContainsOnlyInstancesOf(Extension::class, $extensions);
    }

    public function testGetOneExtensionByID(): void
    {
        $extension = $this->extensionService->getByID(2);

        $this->assertSame(2, $extension->getId());
        $this->assertSame("Marvel's Spider-Man", $extension->getName());
        $this->assertSame('spm', $extension->getCode());
    }

    public function testGetNonExistentID(): void
    {
        $this->expectException(ExtensionNotFoundException::class);

        $this->extensionService->getByID(99999);
    }

    public function testHydrateFillsTheExtension(): void
    {
        $extension = new Extension();
        $extension->hydrate(['id' => 7, 'name' => 'Kaldheim', 'code' => 'khm']);

        $this->assertSame(7, $extension->getId());
        $this->assertSame('Kaldheim', $extension->getName());
        $this->assertSame('khm', $extension->getCode());
    }
}