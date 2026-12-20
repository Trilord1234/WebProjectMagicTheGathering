<?php

namespace services;

/**
 * Écrit et lit les logs des actions faites en base de données.
 * Un fichier par mois : logs/MTG_MM_YYYY.log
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
     * @param string|null $logDir dossier des logs (par défaut : logs/ à la racine, un autre dossier sert aux tests)
     */
    public function __construct(?string $logDir = null)
    {
        $this->logDir = rtrim($logDir ?? __DIR__ . '/../logs', '/\\') . '/';
    }

    /**
     * Ajoute une ligne dans le fichier de log du mois en cours.
     * Le dossier logs est créé s'il n'existe pas encore.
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
     * Retourne les mois qui ont un fichier de log, du plus récent au plus ancien.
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
     * Retourne les lignes du log d'un mois (tableau vide si le fichier n'existe pas).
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
     * Construit le chemin du fichier de log d'un mois.
     * Mois et année sont des entiers, donc aucun risque avec le chemin.
     */
    private function getLogPath(int $month, int $year): string
    {
        return sprintf('%sMTG_%02d_%04d.log', $this->logDir, $month, $year);
    }
}