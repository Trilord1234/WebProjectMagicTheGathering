<?php

namespace services;

/**
 * Writes and reads the logs of the actions done in the database.
 * One file per month: logs/MTG_MM_YYYY.log
 */
class LogService
{
    public const CREATE = 'CREATE';
    public const UPDATE = 'UPDATE';
    public const DELETE = 'DELETE';
    public const ERROR = 'ERROR';
    public const SUCCESS = 'SUCCESS';
    public const FAILURE = 'FAILURE';

    private string $logDir;

    /**
     * @param string|null $logDir logs folder (default: logs/ at the root, another folder is used by the tests)
     */
    public function __construct(?string $logDir = null)
    {
        $this->logDir = rtrim($logDir ?? __DIR__ . '/../logs', '/\\') . '/';
    }

    /**
     * Adds a line in the log file of the current month.
     * The logs folder is created if it does not exist yet.
     */
    public function log(string $action, string $status, string $details): void
    {
        if (!is_dir($this->logDir)) {
            mkdir($this->logDir, 0777, true);
        }

        $line = sprintf("[%s] [%s] [%s] %s\n", date('Y-m-d H:i:s'), $action, $status, $details);
        $path = $this->getLogPath((int) date('m'), (int) date('Y'));
        file_put_contents($path, $line, FILE_APPEND | LOCK_EX);
    }

    /**
     * Returns the months that have a log file, from the most recent to the oldest.
     * @return array<int, array{month: int, year: int}>
     */
    public function getAvailableLogs(): array
    {
        $logs = [];
        foreach (glob($this->logDir . 'MTG_*_*.log') ?: [] as $file) {
            if (preg_match('/MTG_(\d{2})_(\d{4})\.log$/', $file, $matches)) {
                $logs[] = ['month' => (int) $matches[1], 'year' => (int) $matches[2]];
            }
        }

        usort($logs, fn(array $a, array $b) => [$b['year'], $b['month']] <=> [$a['year'], $a['month']]);
        return $logs;
    }

    /**
     * Returns the lines of the log of a month (empty array if the file does not exist).
     * @return string[]
     */
    public function read(int $month, int $year): array
    {
        $path = $this->getLogPath($month, $year);
        if (!is_file($path)) {
            return [];
        }
        return file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];
    }

    /**
     * Builds the path of the log file of a month.
     * Month and year are integers, so there is no risk with the path.
     */
    private function getLogPath(int $month, int $year): string
    {
        return sprintf('%sMTG_%02d_%04d.log', $this->logDir, $month, $year);
    }
}