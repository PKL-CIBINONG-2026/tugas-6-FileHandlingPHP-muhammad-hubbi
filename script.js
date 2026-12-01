const modal = document.getElementById("product-dialog");
const form = document.getElementById("product-form");
const editModal = document.getElementById("edit-product-dialog");
const editFields = [
  "edit-nama_produk",
  "edit-jumlah",
  "edit-harga",
  "edit-total_harga",
].map((id) => document.getElementById(id));
const editUpdateTotal = () => {
  editFields[3].value =
    (Number(editFields[1].value) || 0) * (Number(editFields[2].value) || 0);
};
const fields = ["nama_produk", "jumlah", "harga", "total_harga"].map((id) =>
  document.getElementById(id),
);
let editingRow = null;
const updateTotal = () =>
  (fields[3].value =
    (Number(fields[1].value) || 0) * (Number(fields[2].value) || 0));
fields[1].addEventListener("input", updateTotal);
fields[2].addEventListener("input", updateTotal);

function bindRow(row) {
  row.querySelector(".edit-button").addEventListener("click", () => {
    const button = row.querySelector(".edit-button");
    document.getElementById("edit-index").value = button.dataset.index;
    editFields[0].value = button.dataset.name;
    editFields[1].value = button.dataset.quantity;
    editFields[2].value = button.dataset.price;
    editUpdateTotal();
    editModal.showModal();
  });
  row.querySelector(".delete-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const deleteForm = event.currentTarget;
    if (typeof Swal === "undefined") {
      if (confirm("Yakin ingin menghapus produk ini?")) deleteForm.submit();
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
      if (result.isConfirmed) deleteForm.submit();
    });
  });
}
document.querySelectorAll("tbody tr").forEach(bindRow);

const importInput = document.getElementById("import-file");
const dropZone = document.getElementById("drop-zone");
const selectedFile = document.getElementById("selected-file");
const importButton = document.getElementById("import-button");

function showSelectedFile(file) {
  if (!file) return;
  const extension = file.name.split(".").pop().toLowerCase();
  const allowed = ["csv", "json"].includes(extension);
  const withinLimit = file.size <= 2 * 1024 * 1024;
  document.getElementById("file-name").textContent = file.name;
  document.getElementById("file-meta").textContent =
    `${extension.toUpperCase()} · ${formatFileSize(file.size)}`;
  const typeIcon = document.getElementById("file-type-icon");
  typeIcon.textContent = extension.toUpperCase() === "JSON" ? "{ }" : "CSV";
  typeIcon.classList.toggle("json", extension === "json");
  const status = document.getElementById("file-status");
  status.textContent = !allowed
    ? "Format tidak didukung"
    : !withinLimit
      ? "File terlalu besar"
      : "Siap diimpor";
  status.classList.toggle("file-status-error", !allowed || !withinLimit);
  dropZone.hidden = true;
  selectedFile.hidden = false;
  importButton.disabled = !allowed || !withinLimit;
}

function formatFileSize(bytes) {
  return bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(1)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

importInput.addEventListener("change", () =>
  showSelectedFile(importInput.files[0]),
);
document.getElementById("remove-file").addEventListener("click", () => {
  importInput.value = "";
  selectedFile.hidden = true;
  dropZone.hidden = false;
  importButton.disabled = true;
});

for (const eventName of ["dragenter", "dragover"]) {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.add("drag-over");
  });
}
for (const eventName of ["dragleave", "drop"]) {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.remove("drag-over");
  });
}
dropZone.addEventListener("drop", (event) => {
  const [file] = event.dataTransfer.files;
  if (!file) return;
  const transfer = new DataTransfer();
  transfer.items.add(file);
  importInput.files = transfer.files;
  showSelectedFile(file);
});

document.querySelector(".import-form").addEventListener("submit", () => {
  importButton.disabled = true;
  importButton.textContent = "Mengunggah…";
});

document.getElementById("create-button").addEventListener("click", () => {
  editingRow = null;
  form.reset();
  document.getElementById("dialog-title").textContent = "Tambah Produk";
  modal.showModal();
});
document
  .getElementById("cancel-button")
  .addEventListener("click", () => modal.close());
document
  .getElementById("edit-cancel-button")
  .addEventListener("click", () => editModal.close());
editFields[1].addEventListener("input", editUpdateTotal);
editFields[2].addEventListener("input", editUpdateTotal);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  updateTotal();
  const values = fields.map((field) => field.value);
  {
    const body = document.querySelector("tbody"),
      row = body.insertRow();
    [body.rows.length, ...values].forEach(
      (value) => (row.insertCell().textContent = value),
    );
    const actions = row.insertCell();
    actions.innerHTML =
      '<button type="button" class="edit-button">Edit</button>';
    bindRow(row);
  }
  modal.close();
});
