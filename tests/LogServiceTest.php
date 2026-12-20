<?php

declare(strict_types=1);
namespace tests;

use PHPUnit\Framework\TestCase;
use services\LogService;

final class LogServiceTest extends TestCase
{
    private string $logDir;
    private LogService $logService;

    /**
     * Exécuté avant chaque test : on utilise un dossier temporaire pour ne pas toucher aux vrais logs.
     */
    protected function setUp(): void
    {
        $this->logDir = sys_get_temp_dir() . '/mtg_logs_' . uniqid();
        $this->logService = new LogService($this->logDir);
    }

    /**
     * Exécuté après chaque test : on supprime le dossier temporaire.
     */
    protected function tearDown(): void
    {
        foreach (glob($this->logDir . '/*') ?: [] as $file) {
            unlink($file);
        }
        if (is_dir($this->logDir)) {
            rmdir($this->logDir);
        }
    }

    public function testLogWritesALineInTheCurrentMonthFile(): void
    {
        $this->logService->log(LogService::CREATE, LogService::SUCCESS, 'card "test"');

        $lines = $this->logService->read((int) date('m'), (int) date('Y'));

        $this->assertCount(1, $lines);
        $this->assertStringContainsString('[CREATE] [SUCCESS] card "test"', $lines[0]);
    }

    public function testLogKeepsPreviousLines(): void
    {
        $this->logService->log(LogService::CREATE, LogService::SUCCESS, 'first');
        $this->logService->log(LogService::DELETE, LogService::FAILURE, 'second');

        $lines = $this->logService->read((int) date('m'), (int) date('Y'));

        $this->assertCount(2, $lines);
        $this->assertStringContainsString('[DELETE] [FAILURE] second', $lines[1]);
    }

    public function testReadMissingMonthReturnsNothing(): void
    {
        $this->assertSame([], $this->logService->read(1, 1999));
    }

    public function testGetAvailableLogsIsSortedFromNewestToOldest(): void
    {
        mkdir($this->logDir);
        touch($this->logDir . '/MTG_11_2026.log');
        touch($this->logDir . '/MTG_01_2027.log');
        touch($this->logDir . '/MTG_12_2026.log');
        touch($this->logDir . '/autre-fichier.log');

        $expected = [
            ['month' => 1, 'year' => 2027],
            ['month' => 12, 'year' => 2026],
            ['month' => 11, 'year' => 2026],
        ];
        $this->assertSame($expected, $this->logService->getAvailableLogs());
    }

    public function testGetAvailableLogsWithoutFolderReturnsNothing(): void
    {
        $this->assertSame([], $this->logService->getAvailableLogs());
    }
}