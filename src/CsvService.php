<?php
class fileService
{

    public string $path;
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

        $header = fgetcsv($file, null, ',', '"', '');
        if (!is_array($header)) {
            fclose($file);
            return [];
        }

        $header[0] = preg_replace('/^\xEF\xBB\xBF/', '', (string) $header[0]);
        $header = array_map(static fn($column) => trim((string) $column), $header);

        $data = [];

        while (($row = fgetcsv($file, null, ',', '"', '')) !== false) {
            if (count($row) !== count($header)) {
                continue;
            }

            $record = array_combine($header, $row);
            $record = array_change_key_case($record, CASE_LOWER);
            $data[] = [
                'NamaProduk' => $record['namaproduk'] ?? $record['nama_produk'] ?? $record['nama produk'] ?? $record['nama'] ?? '',
                'Jumlah' => $record['jumlah'] ?? '',
                'Harga' => $record['harga'] ?? '',
                'TotalHarga' => $record['totalharga'] ?? $record['total_harga'] ?? $record['total harga'] ?? '',
            ];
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
        $success = $success && fputcsv($file, ['NamaProduk', 'Jumlah', 'Harga', 'TotalHarga'], ',') !== false;
        foreach ($data as $item) {
            if (!$success) break;
            $success = fputcsv($file, [$item['NamaProduk'], $item['Jumlah'], $item['Harga'], $item['TotalHarga']], ',') !== false;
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
