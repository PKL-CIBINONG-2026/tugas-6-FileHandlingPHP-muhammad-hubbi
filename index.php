<?php
require_once __DIR__ . "/src/CsvService.php";

$file = new fileService("./src/kasir.csv");
$data = $file->readCSV();
$error = '';

if (isset($_GET['export'])) {
    $format = $_GET['export'];
    if ($format === 'csv') {
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="produk.csv"');
        $output = fopen('php://output', 'w');
        fputcsv($output, ['NamaProduk', 'Jumlah', 'Harga', 'TotalHarga']);
        foreach ($data as $item) {
            fputcsv($output, [$item['NamaProduk'], $item['Jumlah'], $item['Harga'], $item['TotalHarga']]);
        }
        fclose($output);
        exit;
    }
    if ($format === 'json') {
        header('Content-Type: application/json; charset=utf-8');
        header('Content-Disposition: attachment; filename="produk.json"');
        echo json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
        exit;
    }
}

if (isset($_POST['import']) && isset($_FILES['import_file'])) {
    $extension = strtolower(pathinfo($_FILES['import_file']['name'], PATHINFO_EXTENSION));
    $rows = false;
    if ($_FILES['import_file']['error'] !== UPLOAD_ERR_OK) {
        $error = 'File gagal diunggah.';
    } elseif ($_FILES['import_file']['size'] > 2 * 1024 * 1024) {
        $error = 'Ukuran file maksimal 2 MB.';
    } elseif ($extension === 'json') {
        $rows = json_decode(file_get_contents($_FILES['import_file']['tmp_name']), true);
    } elseif ($extension === 'csv') {
        $handle = fopen($_FILES['import_file']['tmp_name'], 'r');
        if ($handle) {
            $headers = fgetcsv($handle);
            if ($headers === ['NamaProduk', 'Jumlah', 'Harga', 'TotalHarga']) {
                $rows = [];
                while (($row = fgetcsv($handle)) !== false) {
                    if (count($row) !== count($headers)) { $rows = false; break; }
                    $rows[] = array_combine($headers, $row);
                }
            }
            fclose($handle);
        }
    } else {
        $error = 'Format file harus CSV atau JSON.';
    }

    if ($error === '' && !is_array($rows)) $error = 'Isi file tidak valid.';
    if ($error === '' && count($rows) > 10000) $error = 'Maksimal 10.000 produk per impor.';
    if ($error === '') {
        $imported = [];
        foreach ($rows as $row) {
            if (!is_array($row) || !isset($row['NamaProduk'], $row['Jumlah'], $row['Harga'])) {
                $error = 'Setiap produk harus memiliki NamaProduk, Jumlah, dan Harga.';
                break;
            }
            $name = trim((string) $row['NamaProduk']);
            $quantity = filter_var($row['Jumlah'], FILTER_VALIDATE_INT);
            $price = filter_var($row['Harga'], FILTER_VALIDATE_INT);
            if ($name === '' || $quantity === false || $quantity < 1 || $price === false || $price < 0) {
                $error = 'File berisi nama, jumlah, atau harga yang tidak valid.';
                break;
            }
            $imported[] = ['NamaProduk' => $name, 'Jumlah' => $quantity, 'Harga' => $price, 'TotalHarga' => $quantity * $price];
        }
        if ($error === '' && $file->writeCSV($imported)) {
            header('Location: ' . $_SERVER['PHP_SELF']);
            exit;
        } elseif ($error === '') {
            $error = 'Gagal menyimpan hasil impor.';
        }
    }
}
// var_dump($data);

if (isset($_POST["submit"])) {
    $index = filter_var($_POST['index'] ?? null, FILTER_VALIDATE_INT);
    $name = trim($_POST['NamaProduk'] ?? '');
    $quantity = filter_var($_POST['Jumlah'] ?? null, FILTER_VALIDATE_INT);
    $price = filter_var($_POST['Harga'] ?? null, FILTER_VALIDATE_INT);


    if ($name === '' || $quantity === false || $quantity < 1 || $price === false || $price < 0) {
        $error = 'Lengkapi nama produk, jumlah positif, dan harga yang valid.';
    } else {
        $product = ['NamaProduk' => $name, 'Jumlah' => $quantity, 'Harga' => $price, 'TotalHarga' => $quantity * $price];
        if (isset($_POST['edit']) && $index !== false && isset($data[$index])) {
            $data[$index] = $product;
        } else {
            $data[] = $product;
        }
        if ($file->writeCSV($data)) {
            header('Location: ' . $_SERVER['PHP_SELF']);
            exit;
        }
        $error = 'Gagal menyimpan data produk.';
    }
}

if (isset($_POST['delete'])) {
    $deleteIndex = filter_var($_POST['index'] ?? null, FILTER_VALIDATE_INT);
    if ($deleteIndex !== false && isset($data[$deleteIndex])) {
        array_splice($data, $deleteIndex, 1);
        if ($file->writeCSV($data)) {
            header('Location: ' . $_SERVER['PHP_SELF']);
            exit;
        }
        $error = 'Gagal menghapus produk.';
    } else {
        $error = 'Produk yang akan dihapus tidak ditemukan.';
    }
}
?>
<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Aplikasi Kasir</title>
    <link rel="stylesheet" href="style.css">
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
</head>

<body>
    <h1>Daftar Produk</h1>
    <?php if ($error !== ''): ?><p role="alert"><?= htmlspecialchars($error, ENT_QUOTES, 'UTF-8') ?></p><?php endif; ?>
    <div class="toolbar"><span>Kelola data produk kasir</span><button type="button" class="primary" id="create-button">+ Tambah Produk</button></div>
    <section class="data-management" aria-labelledby="data-management-title">
        <div class="section-heading">
            <h2 id="data-management-title">Import dan export data</h2>
            <p>Pilih format yang Anda butuhkan.</p>
        </div>
        <div class="management-grid">
            <article class="management-card export-card">
                <div class="card-heading"><div><h3>Export data</h3><p>Unduh daftar produk sebagai file.</p></div></div>
                <div class="export-actions">
                    <a class="format-button csv-button" href="?export=csv">Unduh CSV</a>
                    <a class="format-button json-button" href="?export=json">Unduh JSON</a>
                </div>
                <p class="card-footnote">CSV cocok untuk spreadsheet. JSON untuk pertukaran data.</p>
            </article>

            <article class="management-card import-card">
                <div class="card-heading"><div><h3>Import data</h3><p>Unggah file CSV atau JSON untuk mengganti daftar produk.</p></div></div>
                <form class="import-form" method="post" enctype="multipart/form-data">
                    <label class="drop-zone" id="drop-zone" for="import-file" tabindex="0" role="button" aria-describedby="upload-help">
                        <strong>Seret file ke sini atau <span class="browse-link">pilih file</span></strong>
                        <small id="upload-help">Format CSV atau JSON · Maksimal 2 MB</small>
                        <input type="file" id="import-file" name="import_file" accept=".csv,.json" required>
                    </label>
                    <div class="selected-file" id="selected-file" hidden>
                        <span class="file-type-icon" id="file-type-icon">CSV</span>
                        <span class="file-details"><strong id="file-name"></strong><small id="file-meta"></small></span>
                        <span class="file-status" id="file-status">Ready</span>
                        <button type="button" class="remove-file" id="remove-file" aria-label="Remove selected file">×</button>
                    </div>
                    <button class="primary import-button" type="submit" name="import" value="1" id="import-button" disabled>Import</button>
                </form>
            </article>
        </div>
    </div>
    <div class="table-wrap">
        <table>
            <thead>
                <tr>
                    <th>No</th>
                    <th>Nama Produk</th>
                    <th>Jumlah</th>
                    <th>Harga</th>
                    <th>Total Harga</th>
                    <th>Aksi</th>
                </tr>
            </thead>
            <tbody>
                <?php
                $i = 1;
                // var_dump($data);
                foreach ($data as $item) {
                ?>
                    <tr>
                        <td><?= $i ?></td>
                        <td><?= $item['NamaProduk'] ?></td>
                        <td><?= $item['Jumlah'] ?></td>
                        <td><?= $item['Harga'] ?></td>
                        <td><?= $item['TotalHarga'] ?></td>
                        <td>
                            <button type="button" class="edit-button" data-index="<?= $i - 1 ?>" data-name="<?= htmlspecialchars($item['NamaProduk'], ENT_QUOTES, 'UTF-8') ?>" data-quantity="<?= htmlspecialchars($item['Jumlah'], ENT_QUOTES, 'UTF-8') ?>" data-price="<?= htmlspecialchars($item['Harga'], ENT_QUOTES, 'UTF-8') ?>">Edit</button>
                            <form method="post" class="delete-form" style="display:inline">
                                <input type="hidden" name="delete" value="1">
                                <input type="hidden" name="index" value="<?= $i - 1 ?>">
                                <button type="submit" class="delete-button">Delete</button>
                            </form>
                        </td>
                    </tr>
                <?php $i++;
                } ?>
            </tbody>
        </table>
    </div>
    <dialog id="product-dialog">
        <form id="product-form" action="" method="post">
            <h2 id="dialog-title">Tambah Produk</h2>
            <p class="field">
                <label for="nama_produk">Nama Produk</label>
                <input type="text" id="nama_produk" name="nama_produk">
            </p>
            <p class="field">
                <label for="jumlah">Jumlah</label>
                <input type="number" id="jumlah" name="jumlah">
            </p>
            <p class="field">
                <label for="harga">Harga</label>
                <input type="number" id="harga" name="harga">
            </p>
            <p class="field">
                <label for="total_harga">Total Harga</label>
                <input type="number" id="total_harga" name="total_harga" readonly>
            </p>
            <div class="dialog-actions">
                <button type="button" class="secondary" id="cancel-button">Batal</button>
                <button class="primary" type="submit" name="submit">Simpan</button>
            </div>
        </form>
    </dialog>
    <dialog id="edit-product-dialog">
        <form id="edit-product-form" method="post">
            <h2>Edit Produk</h2>
            <input type="hidden" name="edit" value="1">
            <input type="hidden" name="index" id="edit-index">
            <p class="field">
                <label for="edit-nama_produk">Nama Produk</label>
                <input type="text" id="edit-nama_produk" name="NamaProduk" required>
            </p>
            <p class="field">
                <label for="edit-jumlah">Jumlah</label>
                <input type="number" id="edit-jumlah" name="Jumlah" min="1" required>
            </p>
            <p class="field">
                <label for="edit-harga">Harga</label>
                <input type="number" id="edit-harga" name="Harga" min="0" required>
            </p>
            <p class="field">
                <label for="edit-total_harga">Total Harga</label>
                <input type="number" id="edit-total_harga" name="TotalHarga" readonly>
            </p>
            <div class="dialog-actions">
                <button type="button" class="secondary" id="edit-cancel-button">Batal</button>
                <button type="submit" class="primary" name="submit" value="1" id="edit-save-button">Simpan Perubahan</button>
            </div>
        </form>
    </dialog>
    <script src="script.js"></script>
</body>

</html>
