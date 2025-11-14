const fileInput = document.getElementById("fileInput");
const dropZone = document.getElementById("dropZone");
const fileList = document.getElementById("fileList");
const orderForm = document.getElementById("orderForm");
const formFeedback = document.getElementById("formFeedback");
const ordersTableBody = document.getElementById("ordersTableBody");
const emptyState = document.getElementById("emptyState");
const filterUser = document.getElementById("filterUser");
const filterStatus = document.getElementById("filterStatus");
const searchInput = document.getElementById("searchInput");
const downloadTemplate = document.getElementById("downloadTemplate");
const materialSelect = document.getElementById("material");
const exportCSV = document.getElementById("exportCSV");
const orderModal = document.getElementById("orderModal");
const closeModal = document.getElementById("closeModal");
const modalBody = document.getElementById("modalBody");
const toastContainer = document.getElementById("toastContainer");

// Stats elements
const statTotal = document.getElementById("statTotal");
const statPending = document.getElementById("statPending");
const statProgress = document.getElementById("statProgress");
const statCompleted = document.getElementById("statCompleted");

let selectedFiles = [];
let orders = loadOrders();

function loadOrders() {
  const stored = localStorage.getItem("shrdc-orders");
  if (!stored) return seedOrders();
  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Unable to parse stored orders", error);
    return [];
  }
}

function seedOrders() {
  const sample = [
    {
      id: crypto.randomUUID(),
      files: ["calibration_cube.stl"],
      username: "Faiz",
      email: "faiz@shrdc.my",
      material: "PLA",
      remarks: "PLA+ red, 0.2mm layer height",
      status: "in-progress",
      submittedAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString()
    },
    {
      id: crypto.randomUUID(),
      files: ["gearbox-housing.gcode"],
      username: "Arissa",
      email: "arissa@shrdc.my",
      material: "PETG",
      remarks: "PETG black, include support",
      status: "pending",
      submittedAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString()
    },
    {
      id: crypto.randomUUID(),
      files: ["robot-arm-base.stl", "robot-arm-cover.stl"],
      username: "Daniel",
      email: "daniel@shrdc.my",
      material: "ABS",
      remarks: "ABS, high strength required",
      status: "completed",
      submittedAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString()
    }
  ];

  localStorage.setItem("shrdc-orders", JSON.stringify(sample));
  return sample;
}

function persistOrders() {
  localStorage.setItem("shrdc-orders", JSON.stringify(orders));
}

function renderFiles() {
  if (!selectedFiles.length) {
    fileList.innerHTML = "";
    return;
  }

  fileList.innerHTML = selectedFiles
    .map(
      (file, index) => `
        <div class="file-pill">
          <div class="file-pill__meta">
            <span>${file.name}</span>
            <span class="file-pill__size">${formatBytes(file.size)}</span>
          </div>
          <button type="button" data-index="${index}">Remove</button>
        </div>
      `
    )
    .join("");

  fileList.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", (event) => {
      const index = Number(event.currentTarget.dataset.index);
      selectedFiles.splice(index, 1);
      renderFiles();
    });
  });
}

function formatBytes(bytes) {
  if (bytes === 0) return "0 Bytes";
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
}

function updateStats() {
  const total = orders.length;
  const pending = orders.filter((o) => o.status === "pending").length;
  const progress = orders.filter((o) => o.status === "in-progress").length;
  const completed = orders.filter((o) => o.status === "completed").length;

  statTotal.textContent = total;
  statPending.textContent = pending;
  statProgress.textContent = progress;
  statCompleted.textContent = completed;
}

function renderOrders() {
  const query = searchInput.value.trim().toLowerCase();
  const userFilter = filterUser.value;
  const statusFilter = filterStatus.value;

  const filtered = orders
    .slice()
    .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt))
    .filter((order) => {
      const matchesUser = userFilter === "all" || order.username === userFilter;
      const matchesStatus = statusFilter === "all" || order.status === statusFilter;
      const matchesQuery =
        !query ||
        order.files.some((file) => file.toLowerCase().includes(query)) ||
        (order.remarks && order.remarks.toLowerCase().includes(query)) ||
        (order.material && order.material.toLowerCase().includes(query));
      return matchesUser && matchesStatus && matchesQuery;
    });

  if (!filtered.length) {
    ordersTableBody.innerHTML = "";
    emptyState.style.display = "block";
    return;
  }

  emptyState.style.display = "none";
  ordersTableBody.innerHTML = filtered
    .map(
      (order) => `
        <tr data-order-id="${order.id}">
          <td>
            ${order.files
              .map(
                (name) => `<div>${name}</div>`
              )
              .join("")}
          </td>
          <td>
            <div class="order-user">
              <strong>${order.username}</strong>
              ${order.email ? `<span>${order.email}</span>` : ""}
            </div>
          </td>
          <td>
            ${order.material ? `<div class="order-material">${order.material}</div>` : ""}
            <div>${order.remarks || "—"}</div>
          </td>
          <td>${formatDate(order.submittedAt)}</td>
          <td>
            ${renderStatus(order.status)}
            <button class="delete-btn" data-order-id="${order.id}" onclick="event.stopPropagation(); deleteOrder('${order.id}')">Delete</button>
          </td>
        </tr>
      `
    )
    .join("");

  // Add click handlers for table rows
  ordersTableBody.querySelectorAll("tr[data-order-id]").forEach((row) => {
    row.addEventListener("click", (e) => {
      if (!e.target.classList.contains("delete-btn")) {
        const orderId = row.dataset.orderId;
        showOrderDetails(orderId);
      }
    });
  });
}

function renderStatus(status) {
  const variants = {
    pending: { label: "Pending", className: "status-pill--pending" },
    "in-progress": { label: "In progress", className: "status-pill--in-progress" },
    completed: { label: "Completed", className: "status-pill--completed" }
  };

  const variant = variants[status] || variants.pending;
  return `<span class="status-pill ${variant.className}">${variant.label}</span>`;
}

function formatDate(isoString) {
  const date = new Date(isoString);
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function updateUserFilter() {
  const uniqueUsers = Array.from(new Set(orders.map((order) => order.username))).sort();
  filterUser.innerHTML = `<option value="all">All Users</option>${uniqueUsers
    .map((user) => `<option value="${user}">${user}</option>`)
    .join("")}`;
}

function resetForm() {
  orderForm.reset();
  selectedFiles = [];
  renderFiles();
  showToast("Order submitted successfully!", "success");
}

// Toast Notification System
function showToast(message, type = "info") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  
  const icons = {
    success: "✅",
    error: "❌",
    info: "ℹ️"
  };
  
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || icons.info}</span>
    <span class="toast-message">${message}</span>
  `;
  
  toastContainer.appendChild(toast);
  
  setTimeout(() => {
    toast.style.animation = "slideInRight 0.3s ease reverse";
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Order Details Modal
function showOrderDetails(orderId) {
  const order = orders.find((o) => o.id === orderId);
  if (!order) return;

  modalBody.innerHTML = `
    <div class="modal-detail">
      <label>Order ID</label>
      <div class="modal-detail-value" style="font-family: monospace; font-size: 0.85rem;">${order.id}</div>
    </div>
    <div class="modal-detail">
      <label>User</label>
      <div class="modal-detail-value"><strong>${order.username}</strong>${order.email ? `<br><span style="color: var(--text-muted);">${order.email}</span>` : ""}</div>
    </div>
    <div class="modal-detail">
      <label>Files</label>
      <div class="modal-files">
        ${order.files.map((file) => `<div class="modal-file-item">${file}</div>`).join("")}
      </div>
    </div>
    ${order.material ? `
    <div class="modal-detail">
      <label>Material</label>
      <div class="modal-detail-value">${order.material}</div>
    </div>
    ` : ""}
    <div class="modal-detail">
      <label>Remarks</label>
      <div class="modal-detail-value">${order.remarks || "—"}</div>
    </div>
    <div class="modal-detail">
      <label>Status</label>
      <div class="modal-detail-value">${renderStatus(order.status)}</div>
    </div>
    <div class="modal-detail">
      <label>Submitted</label>
      <div class="modal-detail-value">${formatDate(order.submittedAt)}</div>
    </div>
  `;

  orderModal.classList.add("active");
}

function closeOrderModal() {
  orderModal.classList.remove("active");
}

// Delete Order
window.deleteOrder = function(orderId) {
  if (!confirm("Are you sure you want to delete this order?")) return;

  const index = orders.findIndex((o) => o.id === orderId);
  if (index !== -1) {
    orders.splice(index, 1);
    persistOrders();
    updateStats();
    updateUserFilter();
    renderOrders();
    showToast("Order deleted successfully", "success");
  }
};

// Export to CSV
function exportToCSV() {
  const headers = ["Order ID", "Username", "Email", "Material", "Files", "Remarks", "Status", "Submitted"];
  const rows = orders.map((order) => [
    order.id,
    order.username,
    order.email || "",
    order.material || "",
    order.files.join("; "),
    order.remarks || "",
    order.status,
    formatDate(order.submittedAt)
  ]);

  const csvContent = [
    headers.join(","),
    ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `shrdc-orders-${new Date().toISOString().split("T")[0]}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  showToast("Orders exported to CSV", "success");
}

// Smooth scroll for navigation
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener("click", function (e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute("href"));
    if (target) {
      target.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
      // Update active nav link
      document.querySelectorAll(".nav-right a").forEach((a) => a.classList.remove("active"));
      this.classList.add("active");
    }
  });
});

formFeedback.textContent = "";

fileInput.addEventListener("change", (event) => {
  selectedFiles = Array.from(event.target.files);
  renderFiles();
});

dropZone.addEventListener("dragover", (event) => {
  event.preventDefault();
  dropZone.classList.add("dragover");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("dragover");
});

dropZone.addEventListener("drop", (event) => {
  event.preventDefault();
  dropZone.classList.remove("dragover");
  if (!event.dataTransfer?.files.length) return;
  selectedFiles = [...selectedFiles, ...Array.from(event.dataTransfer.files)];
  renderFiles();
});

dropZone.addEventListener("click", () => {
  fileInput.click();
});

dropZone.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    fileInput.click();
  }
});

orderForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const username = orderForm.username.value.trim();
  const email = orderForm.email.value.trim();
  const material = materialSelect?.value.trim() || "";
  const remarks = orderForm.remarks.value.trim();

  if (!username) {
    formFeedback.textContent = "Please enter a username.";
    return;
  }

  if (!selectedFiles.length) {
    formFeedback.textContent = "Please attach at least one file.";
    return;
  }

  const newOrder = {
    id: crypto.randomUUID(),
    files: selectedFiles.map((file) => file.name),
    username,
    email,
    material,
    remarks,
    status: "pending",
    submittedAt: new Date().toISOString()
  };

  orders.push(newOrder);
  persistOrders();
  updateStats();
  updateUserFilter();
  renderOrders();
  resetForm();
  
  // Scroll to orders section
  document.getElementById("orders").scrollIntoView({ behavior: "smooth", block: "start" });
});

filterUser.addEventListener("change", renderOrders);
filterStatus.addEventListener("change", renderOrders);
searchInput.addEventListener("input", () => {
  renderOrders();
});

closeModal.addEventListener("click", closeOrderModal);
orderModal.addEventListener("click", (e) => {
  if (e.target === orderModal) closeOrderModal();
});

exportCSV.addEventListener("click", exportToCSV);

// Close modal on Escape key
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && orderModal.classList.contains("active")) {
    closeOrderModal();
  }
});

downloadTemplate.addEventListener("click", () => {
  const content = [
    "SHRDC 3D Printing Order Checklist",
    "---------------------------------",
    "Project name:",
    "Username:",
    "Preferred material:",
    "Layer height / infill:",
    "Support required: Yes / No",
    "Are STL files manifold (watertight)? Yes / No",
    "Additional notes:"
  ].join("\n");

  const blob = new Blob([content], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "shrdc-3d-printing-checklist.txt";
  link.click();
  URL.revokeObjectURL(url);
});

updateUserFilter();
updateStats();
renderOrders();

