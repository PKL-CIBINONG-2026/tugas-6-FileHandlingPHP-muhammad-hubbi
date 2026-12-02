class CashierApp {
  constructor() {
    this.createDialog = document.getElementById("product-dialog");
    this.createForm = document.getElementById("product-form");
    this.createFields = this.getFields([
      "nama_produk",
      "jumlah",
      "harga",
      "total_harga",
    ]);

    this.editDialog = document.getElementById("edit-product-dialog");
    this.editFields = this.getFields([
      "edit-nama_produk",
      "edit-jumlah",
      "edit-harga",
      "edit-total_harga",
    ]);
    this.editIndex = document.getElementById("edit-index");

    this.importForm = document.querySelector(".import-form");
    this.fileInput = document.getElementById("import-file");
    this.dropZone = document.getElementById("drop-zone");
    this.selectedFile = document.getElementById("selected-file");
    this.importButton = document.getElementById("import-button");
    this.table = document.getElementById("table-data");
    this.selectAllCheckbox = this.table.querySelector('[data-action="selectAll"]');
    this.bulkToolbar = document.getElementById("bulk-toolbar");
    this.selectedCountLabel = document.getElementById("selected-count");
    this.selectedHint = document.getElementById("selected-hint");
    this.bindProductEvents();
    this.bindImportEvents();
  }

  getFields(ids) {
    return ids.map((id) => document.getElementById(id));
  }

  bindProductEvents() {
    this.bindExistingRows();
    this.bindCreateDialog();
    this.bindEditDialog();
    this.bindCreateForm();
    this.bindSelectAllRows();
    this.bindShowSelectedExport();
    this.bindBulkExport();
  }

  bindShowSelectedExport() {
    this.table.addEventListener("change", (event) => {
      if (!event.target.matches('[name="selected"]')) return;

      this.updateSelectionUI();
    });
  }

  bindSelectAllRows() {
    if (!this.selectAllCheckbox) return;

    this.selectAllCheckbox.addEventListener("change", () => {
      this.getRowCheckboxes().forEach((checkbox) => {
        checkbox.checked = this.selectAllCheckbox.checked;
      });
      this.updateSelectionUI();
    });
  }

  getRowCheckboxes() {
    return [...this.table.querySelectorAll('tbody [name="selected"]')];
  }

  getSelectedRows() {
    return this.getRowCheckboxes().filter((checkbox) => checkbox.checked);
  }

  updateSelectionUI() {
    const rowCheckboxes = this.getRowCheckboxes();
    const selectedCount = this.getSelectedRows().length;
    const allSelected = rowCheckboxes.length > 0 && selectedCount === rowCheckboxes.length;

    this.selectAllCheckbox.checked = allSelected;
    this.selectAllCheckbox.indeterminate = selectedCount > 0 && !allSelected;
    this.bulkToolbar.hidden = selectedCount === 0;

    if (selectedCount === 0) return;

    this.selectedCountLabel.textContent = allSelected
      ? "Semua data dipilih"
      : `${selectedCount} produk dipilih`;
    this.selectedHint.textContent = allSelected
      ? `${selectedCount} produk siap diekspor.`
      : "Pilih format untuk mengunduh produk terpilih.";
  }

  bindBulkExport() {
    this.bulkToolbar.querySelectorAll("[data-format]").forEach((button) => {
      button.addEventListener("click", () => {
        const format = button.dataset.format;
        const selected = this.getSelectedRows().map((checkbox) => {
          const cells = checkbox.closest("tr").cells;
          return {
            NamaProduk: cells[2].textContent.trim(),
            Jumlah: cells[3].textContent.trim(),
            Harga: cells[4].textContent.trim(),
            TotalHarga: cells[5].textContent.trim(),
          };
        });
        this.downloadSelectedData(selected, format);
      });
    });

    document.getElementById("clear-selection").addEventListener("click", () => {
      this.getRowCheckboxes().forEach((checkbox) => { checkbox.checked = false; });
      this.updateSelectionUI();
    });
  }

  downloadSelectedData(rows, format) {

    const headers = ["NamaProduk", "Jumlah", "Harga", "TotalHarga"];

    const content = format === "json"
      ? JSON.stringify(rows, null, 2)
      : [headers, ...rows.map((row) => headers.map((header) => row[header]))]
          .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
          .join("\r\n");


    const mimeType = format === "json" ? "application/json" : "text/csv;charset=utf-8";

    const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `produk-terpilih.${format}`;
    link.click();
    URL.revokeObjectURL(url);
  }

  bindExistingRows() {
    document.querySelectorAll("tbody tr").forEach((row) => {
      const editButton = row.querySelector(".edit-button");
      const deleteForm = row.querySelector(".delete-form");

      editButton?.addEventListener("click", () => this.openEditDialog(editButton));
      deleteForm?.addEventListener("submit", (event) =>
        this.confirmDelete(event),
      );
    });
  }

  bindCreateDialog() {
    document.getElementById("create-button")?.addEventListener("click", () => {
      this.createForm.reset();
      document.getElementById("dialog-title").textContent = "Tambah Produk";
      this.createDialog.showModal();
    });

    document
      .getElementById("cancel-button")
      ?.addEventListener("click", () => this.createDialog.close());

    this.createFields[1].addEventListener("input", () =>
      this.updateTotal(this.createFields),
    );
    this.createFields[2].addEventListener("input", () =>
      this.updateTotal(this.createFields),
    );
  }

  bindEditDialog() {
    document
      .getElementById("edit-cancel-button")
      ?.addEventListener("click", () => this.editDialog.close());

    this.editFields[1].addEventListener("input", () =>
      this.updateTotal(this.editFields),
    );
    this.editFields[2].addEventListener("input", () =>
      this.updateTotal(this.editFields),
    );
  }

  bindCreateForm() {
    this.createForm.addEventListener("submit", (event) => {
      event.preventDefault();
      this.updateTotal(this.createFields);

      const body = document.querySelector("tbody");
      const row = body.insertRow();
      const values = this.createFields.map((field) => field.value);
      [body.rows.length, ...values].forEach((value) => {
        row.insertCell().textContent = value;
      });

      const actions = row.insertCell();
      actions.innerHTML = '<button type="button" class="edit-button">Edit</button>';
      actions.querySelector(".edit-button").addEventListener("click", () =>
        this.openEditDialogFromRow(row),
      );

      this.createDialog.close();
    });
  }

  openEditDialog(button) {
    this.editIndex.value = button.dataset.index;
    this.editFields[0].value = button.dataset.name;
    this.editFields[1].value = button.dataset.quantity;
    this.editFields[2].value = button.dataset.price;
    this.updateTotal(this.editFields);
    this.editDialog.showModal();
  }

  openEditDialogFromRow(row) {
    const cells = row.querySelectorAll("td");
    this.editIndex.value = "";
    this.editFields.forEach((field, index) => {
      field.value = cells[index + 1]?.textContent.trim() ?? "";
    });
    this.updateTotal(this.editFields);
    this.editDialog.showModal();
  }

  updateTotal(fields) {
    fields[3].value =
      (Number(fields[1].value) || 0) * (Number(fields[2].value) || 0);
  }

  confirmDelete(event) {
    event.preventDefault();
    const form = event.currentTarget;

    if (typeof Swal === "undefined") {
      if (window.confirm("Yakin ingin menghapus produk ini?")) form.submit();
      return;
    }

    Swal.fire({
      title: "Hapus produk?",
      text: "Data yang dihapus tidak dapat dikembalikan.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Ya, hapus",
      cancelButtonText: "Batal",
    }).then((result) => {
      if (result.isConfirmed) form.submit();
    });
  }

  bindImportEvents() {
    this.fileInput.addEventListener("change", () =>
      this.showSelectedFile(this.fileInput.files[0]),
    );

    document.getElementById("remove-file").addEventListener("click", () => {
      this.fileInput.value = "";
      this.selectedFile.hidden = true;
      this.dropZone.hidden = false;
      this.importButton.disabled = true;
    });

    ["dragenter", "dragover"].forEach((eventName) => {
      this.dropZone.addEventListener(eventName, (event) => {
        event.preventDefault();
        this.dropZone.classList.add("drag-over");
      });
    });

    ["dragleave", "drop"].forEach((eventName) => {
      this.dropZone.addEventListener(eventName, (event) => {
        event.preventDefault();
        this.dropZone.classList.remove("drag-over");
      });
    });

    this.dropZone.addEventListener("drop", (event) => {
      const [file] = event.dataTransfer.files;
      if (!file) return;

      const transfer = new DataTransfer();
      transfer.items.add(file);
      this.fileInput.files = transfer.files;
      this.showSelectedFile(file);
    });

    this.importForm.addEventListener("submit", () => {
      this.importButton.disabled = true;
      this.importButton.textContent = "Mengunggah…";
    });
  }

  showSelectedFile(file) {
    if (!file) return;

    const extension = file.name.split(".").pop().toLowerCase();
    const allowed = ["csv", "json"].includes(extension);
    const withinLimit = file.size <= 2 * 1024 * 1024;

    document.getElementById("file-name").textContent = file.name;
    document.getElementById("file-meta").textContent =
      `${extension.toUpperCase()} · ${this.formatFileSize(file.size)}`;

    const typeIcon = document.getElementById("file-type-icon");
    typeIcon.textContent = extension === "json" ? "{ }" : "CSV";
    typeIcon.classList.toggle("json", extension === "json");

    const status = document.getElementById("file-status");
    status.textContent = !allowed
      ? "Format tidak didukung"
      : !withinLimit
        ? "File terlalu besar"
        : "Siap diimpor";
    status.classList.toggle("file-status-error", !allowed || !withinLimit);

    this.dropZone.hidden = true;
    this.selectedFile.hidden = false;
    this.importButton.disabled = !allowed || !withinLimit;
  }

  formatFileSize(bytes) {
    return bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(1)} KB`
      : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
}

document.addEventListener("DOMContentLoaded", () => new CashierApp());
