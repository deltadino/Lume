const API = "/api";
let token = localStorage.getItem("lume_token");
let currentUser = null;
let products = [];
let categories = [];
let movements = [];
const $ = s => document.querySelector(s);
const money = value => new Intl.NumberFormat("ru-RU").format(Number(value || 0)) + " ₸";
const dateText = value => new Date(value).toLocaleString("ru-RU", { day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit" });

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body && !(options.body instanceof FormData)) headers["Content-Type"] = "application/json";
  const response = await fetch(API + path, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (response.status === 401) {
    logout();
    throw new Error("Сеанс завершён. Войдите снова.");
  }
  if (!response.ok) throw new Error(data.message || "Ошибка запроса");
  return data;
}

function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}
function showModal(id) { $("#" + id).classList.remove("hidden"); }
function closeModal(id) { $("#" + id).classList.add("hidden"); }

function logout() {
  token = null;
  currentUser = null;
  localStorage.removeItem("lume_token");
  document.body.classList.remove("is-admin", "is-employee", "is-user", "is-guest");
  $("#appView").classList.add("hidden");
  $("#loginView").classList.remove("hidden");
}

async function login(event) {
  event.preventDefault();
  const form = new FormData(event.target);
  try {
    const data = await api("/auth/login", {
      method:"POST",
      body:JSON.stringify({ email:form.get("email"), password:form.get("password") })
    });
    setSession(data);
    await startApp();
  } catch (error) {
    $("#loginError").textContent = error.message;
  }
}

async function guestLogin() {
  try {
    const data = await api("/auth/guest", { method:"POST" });
    setSession(data);
    await startApp();
  } catch (error) {
    $("#loginError").textContent = error.message;
  }
}

function setSession(data) {
  token = data.token;
  currentUser = data.user;
  localStorage.setItem("lume_token", token);
}

async function startApp() {
  if (!token) return;
  try {
    currentUser = await api("/auth/me");
    $("#loginView").classList.add("hidden");
    $("#appView").classList.remove("hidden");
    $("#sideName").textContent = currentUser.name;
    $("#topUser").textContent = currentUser.name;
    $("#sideRole").textContent = ({
      ADMIN:"Администратор",
      EMPLOYEE:"Сотрудник",
      USER:"Пользователь",
      GUEST:"Гость"
    })[currentUser.role] || currentUser.role;

    ["ADMIN", "EMPLOYEE", "USER", "GUEST"].forEach(role =>
      document.body.classList.toggle("is-" + role.toLowerCase(), currentUser.role === role)
    );
    $("#today").textContent = new Date().toLocaleDateString("ru-RU", {
      day:"numeric", month:"long", year:"numeric"
    });
    await refresh();
  } catch {
    logout();
  }
}

async function refresh() {
  products = await api("/products");
  categories = [...new Map(products.filter(p => p.category).map(p => [p.category.id, p.category])).values()];
  movements = ["ADMIN", "EMPLOYEE"].includes(currentUser.role)
    ? await api("/stock/history")
    : [];
  renderDashboard();
  renderProducts();
  renderMovements();
  fillSelects();
}

function renderDashboard() {
  const low = products.filter(p => p.quantity <= p.minQuantity);
  $("#statProducts").textContent = products.length;
  $("#statUnits").textContent = products.reduce((sum, p) => sum + p.quantity, 0);
  $("#statLow").textContent = low.length;
  $("#statCategories").textContent = categories.length;
  $("#lowStockList").innerHTML = low.length
    ? table(["ТОВАР", "АРТИКУЛ", "ОСТАТОК"], low.slice(0, 6).map(p => [
        productName(p), escapeHtml(p.sku), `<span class="stock low">${p.quantity} шт.</span>`
      ]))
    : `<p class="muted">Нет товаров с критичным остатком.</p>`;
  $("#recentList").innerHTML = movements.filter(m => m.status !== "CANCELLED").slice(0, 5).map(m =>
    `<div class="activity-item"><div class="activity-symbol">${m.type === "IN" ? "＋" : "−"}</div><div><b>${escapeHtml(m.product.name)}</b><small>${movementType(m.type)} · ${m.quantity} шт. · ${dateText(m.createdAt)}</small></div></div>`
  ).join("") || `<p class="muted">Операций пока нет.</p>`;
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[c]));
}
function movementType(type) {
  return ({ IN:"Поступление", OUT:"Выдача", ADJUSTMENT:"Корректировка" })[type] || type;
}
function productName(p) {
  return `<div class="product-cell"><div class="product-thumb">${p.image
    ? `<img src="${escapeHtml(p.image)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:6px">`
    : "◇"}</div><div><b>${escapeHtml(p.name)}</b><small>${escapeHtml(p.category?.name || "")}</small></div></div>`;
}
function table(headers, rows) {
  return `<table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(row =>
    `<tr>${row.map(cell => `<td>${cell}</td>`).join("")}</tr>`
  ).join("")}</tbody></table>`;
}

function renderProducts() {
  const query = ($("#searchInput")?.value || "").toLowerCase();
  const category = $("#categoryFilter")?.value || "";
  const shown = products.filter(p =>
    (!category || p.categoryId === Number(category)) &&
    (!query || `${p.name} ${p.sku}`.toLowerCase().includes(query))
  );
  $("#productCount").textContent = `${shown.length} позиций`;
  const rows = shown.map(p => [
    productName(p),
    escapeHtml(p.sku),
    escapeHtml(p.location || "—"),
    `<span class="stock ${p.quantity <= p.minQuantity ? "low" : ""}">${p.quantity} шт.</span>`,
    money(p.price),
    currentUser.role === "ADMIN"
      ? `<button class="text-btn edit-product" data-id="${p.id}">Изменить</button> <button class="text-btn delete-product" data-id="${p.id}">Удалить</button>`
      : `<span class="pill">${p.quantity <= p.minQuantity ? "Низкий запас" : "В наличии"}</span>`
  ]);
  $("#productsTable").innerHTML = rows.length
    ? table(["ТОВАР", "АРТИКУЛ", "ЯЧЕЙКА", "ОСТАТОК", "ЦЕНА", "ДЕЙСТВИЯ"], rows)
    : `<p class="muted">Товары не найдены.</p>`;
}

function renderMovements() {
  const admin = currentUser.role === "ADMIN";
  const rows = movements.map(m => {
    const pending = (m.cancellationRequests || []).some(r => r.status === "PENDING");
    const action = m.status === "CANCELLED"
      ? `<span class="pill cancelled">Отменена</span>`
      : admin
        ? `<button class="text-btn cancel-movement" data-id="${m.id}">Отменить</button>`
        : pending
          ? `<span class="pill">Запрос отправлен</span>`
          : `<button class="text-btn request-cancel" data-id="${m.id}">Запросить отмену</button>`;
    return [
      dateText(m.createdAt),
      productName(m.product),
      `<span class="pill ${m.type === "IN" ? "in" : m.type === "OUT" ? "out" : ""}">${movementType(m.type)}</span>`,
      `${m.quantity} шт.`,
      escapeHtml(m.user.name),
      escapeHtml(m.note || "—"),
      action
    ];
  });
  $("#movementTable").innerHTML = rows.length
    ? table(["ДАТА", "ТОВАР", "ОПЕРАЦИЯ", "КОЛИЧЕСТВО", "СОТРУДНИК", "КОММЕНТАРИЙ", "ДЕЙСТВИЕ"], rows)
    : `<p class="muted">История пока пуста.</p>`;
}

function fillSelects() {
  $("#categoryFilter").innerHTML = `<option value="">Все категории</option>` +
    categories.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join("");
  $("#productForm select[name=categoryId]").innerHTML =
    categories.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join("");
  $("#movementForm select[name=productId]").innerHTML =
    products.map(p => `<option value="${p.id}">${escapeHtml(p.name)} — ${p.quantity} шт.</option>`).join("");
  $("#requestForm select[name=productId]").innerHTML =
    products.map(p => `<option value="${p.id}">${escapeHtml(p.name)} — ${p.quantity} шт.</option>`).join("");
}

function navigate(page) {
  document.querySelectorAll(".page").forEach(el => el.classList.add("hidden"));
  $("#" + page + "Page").classList.remove("hidden");
  document.querySelectorAll(".nav-item").forEach(el => el.classList.toggle("active", el.dataset.page === page));
  const titles = {
    dashboard:"Обзор склада",
    products:"Товары",
    movements:"Движение склада",
    requests:"Запросы и отмены"
  };
  if (page === "requests") {
    loadPurchaseRequests();
    loadCancellationRequests();
  }
  $("#pageTitle").textContent = titles[page];
  $("#crumb").textContent = titles[page].toUpperCase();
}

function editProduct(id) {
  const p = products.find(x => x.id === Number(id));
  const form = $("#productForm");
  form.reset();
  Object.entries(p).forEach(([key, value]) => {
    const field = form.elements[key];
    if (field && typeof value !== "object" && key !== "id") field.value = value ?? "";
  });
  form.elements.id.value = p.id;
  $("#productModalTitle").textContent = "Редактировать товар";
  showModal("productModal");
}

async function saveProduct(event) {
  event.preventDefault();
  const form = event.target;
  const data = new FormData(form);
  const id = data.get("id");
  const payload = new FormData();
  for (const [key, value] of data.entries()) if (key !== "id" && value !== "") payload.append(key, value);
  try {
    await api(id ? `/products/${id}` : "/products", {
      method:id ? "PUT" : "POST",
      body:payload
    });
    closeModal("productModal");
    toast("Данные товара сохранены");
    await refresh();
  } catch (error) {
    toast(error.message);
  }
}

async function saveMovement(event) {
  event.preventDefault();
  const form = new FormData(event.target);
  try {
    await api("/stock/move", {
      method:"POST",
      body:JSON.stringify({
        productId:form.get("productId"),
        type:form.get("type"),
        quantity:form.get("quantity"),
        note:form.get("note")
      })
    });
    closeModal("movementModal");
    event.target.reset();
    toast("Операция проведена");
    await refresh();
  } catch (error) {
    toast(error.message);
  }
}

async function cancelMovement(id) {
  if (!confirm("Отменить операцию? Остаток товара будет пересчитан, запись останется в истории.")) return;
  const reason = prompt("Причина отмены (необязательно):") || "";
  try {
    await api(`/stock/movements/${id}/cancel`, {
      method:"PATCH",
      body:JSON.stringify({ reason })
    });
    toast("Операция отменена");
    await refresh();
    await loadCancellationRequests();
  } catch (error) {
    toast(error.message);
  }
}

async function requestMovementCancellation(id) {
  const comment = prompt("Почему нужно отменить эту операцию? Комментарий обязателен:") || "";
  if (comment.trim().length < 3) {
    toast("Добавьте комментарий не короче 3 символов");
    return;
  }
  try {
    await api(`/stock/movements/${id}/cancellation-request`, {
      method:"POST",
      body:JSON.stringify({ comment })
    });
    toast("Запрос отправлен администратору");
    await refresh();
  } catch (error) {
    toast(error.message);
  }
}

document.addEventListener("click", async event => {
  const nav = event.target.closest("[data-page]");
  if (nav) navigate(nav.dataset.page);
  const go = event.target.closest("[data-go]");
  if (go) navigate(go.dataset.go);
  const close = event.target.closest("[data-close]");
  if (close) closeModal(close.dataset.close);
  const review = event.target.closest(".review-request");
  if (review) reviewPurchaseRequest(review.dataset.id, review.dataset.status);
  const cancelReview = event.target.closest(".review-cancellation");
  if (cancelReview) reviewCancellationRequest(cancelReview.dataset.id, cancelReview.dataset.status);
  const cancel = event.target.closest(".cancel-movement");
  if (cancel) cancelMovement(cancel.dataset.id);
  const requestCancel = event.target.closest(".request-cancel");
  if (requestCancel) requestMovementCancellation(requestCancel.dataset.id);
  const edit = event.target.closest(".edit-product");
  if (edit) editProduct(edit.dataset.id);
  const del = event.target.closest(".delete-product");
  if (del && confirm("Удалить этот товар?")) {
    try {
      await api(`/products/${del.dataset.id}`, { method:"DELETE" });
      toast("Товар удалён");
      await refresh();
    } catch (error) {
      toast(error.message);
    }
  }
});

$("#loginForm").addEventListener("submit", login);
$("#guestLoginBtn").addEventListener("click", guestLogin);
$("#logoutBtn").addEventListener("click", logout);
$("#productForm").addEventListener("submit", saveProduct);
$("#movementForm").addEventListener("submit", saveMovement);
$("#addProductBtn").addEventListener("click", () => {
  $("#productForm").reset();
  $("#productForm").elements.id.value = "";
  $("#productModalTitle").textContent = "Добавить товар";
  showModal("productModal");
});
$("#newMovementBtn").addEventListener("click", () => showModal("movementModal"));
$("#newRequestBtn").addEventListener("click", () => showModal("requestModal"));
$("#requestForm").addEventListener("submit", submitPurchaseRequest);
$("#searchInput").addEventListener("input", renderProducts);
$("#categoryFilter").addEventListener("change", renderProducts);

async function loadPurchaseRequests() {
  const items = await api("/purchase-requests");
  const admin = currentUser.role === "ADMIN";
  const rows = items.map(r => [
    escapeHtml(r.product.name),
    r.quantity + " шт.",
    escapeHtml(r.reason),
    escapeHtml(r.requester.name),
    escapeHtml(r.comment || "—"),
    `<span class="pill">${({ PENDING:"Ожидает", APPROVED:"Одобрен", REJECTED:"Отклонён", RECEIVED:"Поступил" })[r.status]}</span>`,
    admin && r.status === "PENDING"
      ? `<button class="text-btn review-request" data-id="${r.id}" data-status="APPROVED">Одобрить</button> <button class="text-btn review-request" data-id="${r.id}" data-status="REJECTED">Отклонить</button>`
      : "—"
  ]);
  $("#purchaseRequestTable").innerHTML = rows.length
    ? table(["ТОВАР", "КОЛИЧЕСТВО", "ПРИЧИНА", "АВТОР", "КОММЕНТАРИЙ", "СТАТУС", "РЕШЕНИЕ"], rows)
    : '<p class="muted">Запросов на поступление пока нет.</p>';
}

async function submitPurchaseRequest(event) {
  event.preventDefault();
  const form = new FormData(event.target);
  try {
    await api("/purchase-requests", {
      method:"POST",
      body:JSON.stringify({
        productId:form.get("productId"),
        quantity:form.get("quantity"),
        reason:form.get("reason"),
        comment:form.get("comment")
      })
    });
    closeModal("requestModal");
    event.target.reset();
    toast("Запрос отправлен администрации");
    await loadPurchaseRequests();
  } catch (error) {
    toast(error.message);
  }
}

async function reviewPurchaseRequest(id, status) {
  const comment = prompt("Комментарий администрации (необязательно):") || "";
  try {
    await api(`/purchase-requests/${id}/review`, {
      method:"PATCH",
      body:JSON.stringify({ status, comment })
    });
    toast(status === "APPROVED" ? "Запрос одобрен" : "Запрос отклонён");
    await loadPurchaseRequests();
  } catch (error) {
    toast(error.message);
  }
}

async function loadCancellationRequests() {
  const items = await api("/stock/cancellation-requests");
  const admin = currentUser.role === "ADMIN";
  const rows = items.map(r => [
    `#${r.movement.id} · ${escapeHtml(r.movement.product.name)}`,
    movementType(r.movement.type) + " · " + r.movement.quantity + " шт.",
    escapeHtml(r.requester.name),
    escapeHtml(r.comment),
    `<span class="pill">${({ PENDING:"Ожидает", APPROVED:"Одобрен", REJECTED:"Отклонён" })[r.status]}</span>`,
    escapeHtml(r.reviewComment || "—"),
    admin && r.status === "PENDING"
      ? `<button class="text-btn review-cancellation" data-id="${r.id}" data-status="APPROVED">Одобрить</button> <button class="text-btn review-cancellation" data-id="${r.id}" data-status="REJECTED">Отклонить</button>`
      : escapeHtml(r.reviewer?.name || "—")
  ]);
  $("#cancellationRequestTable").innerHTML = rows.length
    ? table(["ОПЕРАЦИЯ", "ТИП", "СОТРУДНИК", "ПРИЧИНА", "СТАТУС", "ОТВЕТ", "РЕШЕНИЕ"], rows)
    : '<p class="muted">Запросов на отмену пока нет.</p>';
}

async function reviewCancellationRequest(id, status) {
  const comment = prompt("Комментарий администратора (необязательно):") || "";
  try {
    await api(`/stock/cancellation-requests/${id}/review`, {
      method:"PATCH",
      body:JSON.stringify({ status, comment })
    });
    toast(status === "APPROVED" ? "Операция отменена по запросу" : "Запрос отклонён");
    await refresh();
    await loadCancellationRequests();
  } catch (error) {
    toast(error.message);
  }
}

startApp();
