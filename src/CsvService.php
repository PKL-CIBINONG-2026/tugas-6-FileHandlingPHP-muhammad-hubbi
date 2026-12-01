<?php

class fileService
{

    public $path;
    public function __construct(string $path)
    {
        $this->path = $path;
    }

    public function readCSV()
    {
        if (!file_exists($this->path)) {
            return [];
        }

        $file = fopen($this->path, 'r');

        if (!$file) {
            return [];
        }

        $header = fgetcsv($file);

        $data = [];

        while (($row = fgetcsv($file)) !== false) {
            $data[] = array_combine($header, $row);
        }

        fclose($file);

        return $data;
    }

    public function writeCSV(array $data): bool
    {
        $file = fopen($this->path, 'c+');
        if (!$file || !flock($file, LOCK_EX)) {
            if ($file) fclose($file);
            return false;
        }

        $success = ftruncate($file, 0) && rewind($file);
        $success = $success && fputcsv($file, ['NamaProduk', 'Jumlah', 'Harga', 'TotalHarga']) !== false;
        foreach ($data as $item) {
            if (!$success) break;
            $success = fputcsv($file, [$item['NamaProduk'], $item['Jumlah'], $item['Harga'], $item['TotalHarga']]) !== false;
        }
        fflush($file);
        flock($file, LOCK_UN);
        fclose($file);
        return $success;
    }

    public function readJSON()
    {
        $json = file_get_contents($this->path);
        return json_decode($json);
    }
}
