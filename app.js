"use strict";

(() => {
  const DATA_KEY = "aguapura-demo-data-v2";
  const AUTH_KEY = "aguapura-demo-auth";
  const DEMO_EMAIL = "admin@aguapura.pe";
  const DEMO_PASSWORD = "aguapura2026";
  const $ = (selector, root = document) => root.querySelector(selector);
  const pageContent = $("#page-content");
  const modalRoot = $("#modal-root");
  const toastRoot = $("#toast-root");

  const localDate = (offset = 0) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };
  const formatDate = (value, options = { day: "2-digit", month: "short", year: "numeric" }) => {
    if (!value) return "—";
    return new Intl.DateTimeFormat("es-PE", options).format(new Date(`${value}T12:00:00`));
  };
  const formatNumber = (value) => new Intl.NumberFormat("es-PE").format(value);
  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const lotPrefix = () => {
    const now = new Date();
    return `AP-${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, "0")}-`;
  };

  function initialState() {
    const prefix = lotPrefix();
    return {
      inventory: [
        { id: "empty", name: "Bidones vacíos", detail: "Envase retornable de 20 L", quantity: 1280, unit: "unid.", min: 500 },
        { id: "caps", name: "Tapas de seguridad", detail: "Tapa azul inviolable", quantity: 1950, unit: "unid.", min: 650 },
        { id: "labels", name: "Etiquetas AguaPura", detail: "Etiqueta frontal 20 L", quantity: 1540, unit: "unid.", min: 500 },
        { id: "full", name: "Bidones listos", detail: "Producto terminado · 20 L", quantity: 438, unit: "unid.", min: 120 }
      ],
      batches: [
        { code: `${prefix}014`, date: localDate(-2), shift: "Mañana", quantity: 240, responsible: "Luis Mendoza", status: "Disponible" },
        { code: `${prefix}013`, date: localDate(-3), shift: "Tarde", quantity: 195, responsible: "Ana Salazar", status: "Disponible" },
        { code: `${prefix}012`, date: localDate(-4), shift: "Mañana", quantity: 210, responsible: "Luis Mendoza", status: "Despachado" }
      ],
      orders: [
        { id: "PED-1048", client: "Distribuidora San Miguel", phone: "987 654 321", location: "San Miguel, Lima", quantity: 120, deliveryDate: localDate(0), status: "En preparación", lot: `${prefix}014`, createdAt: localDate(-1), stockDeducted: false },
        { id: "PED-1047", client: "Bodega La Estación", phone: "956 241 830", location: "Pueblo Libre, Lima", quantity: 48, deliveryDate: localDate(0), status: "Pendiente", lot: `${prefix}014`, createdAt: localDate(-1), stockDeducted: false },
        { id: "PED-1046", client: "Comercial Los Olivos", phone: "944 720 516", location: "Los Olivos, Lima", quantity: 96, deliveryDate: localDate(1), status: "En ruta", lot: `${prefix}013`, createdAt: localDate(-2), stockDeducted: true },
        { id: "PED-1045", client: "Mercado Central Callao", phone: "981 553 204", location: "Callao, Lima", quantity: 72, deliveryDate: localDate(-1), status: "Entregado", lot: `${prefix}012`, createdAt: localDate(-3), stockDeducted: true }
      ]
    };
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(DATA_KEY);
      if (!saved) return initialState();
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed.inventory) || !Array.isArray(parsed.batches) || !Array.isArray(parsed.orders)) {
        throw new Error("Los datos guardados no tienen el formato esperado.");
      }
      return parsed;
    } catch (error) {
      console.error("No se pudieron cargar los datos guardados de AguaPura.", error);
      return initialState();
    }
  }

  let state = loadState();
  let currentPage = "dashboard";
  let orderSearch = "";

  function saveState() {
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.error("No se pudieron guardar los datos de AguaPura.", error);
      toast("No se pudieron guardar los cambios en este navegador.", true);
      return false;
    }
  }
  function toast(message, isError = false) {
    toastRoot.innerHTML = `<div class="toast${isError ? " error" : ""}">${escapeHTML(message)}</div>`;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { toastRoot.innerHTML = ""; }, 3200);
  }
  function icon(name) {
    const paths = {
      drop: '<path d="M12 2.8S5.7 10.1 5.7 14.8a6.3 6.3 0 0 0 12.6 0C18.3 10.1 12 2.8 12 2.8Z"/><path d="M9.3 15.5a2.9 2.9 0 0 0 2.9 2.9"/>',
      box: '<path d="m4 7 8-4 8 4-8 4-8-4Z"/><path d="M4 7v10l8 4 8-4V7M12 11v10"/>',
      cart: '<path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 1.9-1.5L22 8H7"/><circle cx="10" cy="20" r="1.2"/><circle cx="18" cy="20" r="1.2"/>',
      layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5m-18 5 9 5 9-5"/>',
      alert: '<path d="M12 3 2.8 20h18.4L12 3Z"/><path d="M12 9v4m0 3h.01"/>',
      search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/>',
      plus: '<path d="M12 5v14m-7-7h14"/>'
    };
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.drop}</svg>`;
  }
  function badge(status) {
    const types = { "Entregado": "green", "En ruta": "blue", "En preparación": "amber", "Pendiente": "gray", "Disponible": "green", "Despachado": "blue" };
    return `<span class="badge ${types[status] || "gray"}">${escapeHTML(status)}</span>`;
  }
  function heading(title, description, actions = "") {
    return `<div class="page-heading"><div><h1>${title}</h1><p class="subtitle">${description}</p></div>${actions ? `<div class="heading-actions">${actions}</div>` : ""}</div>`;
  }
  function button(label, action, isPrimary = false) {
    return `<button class="button${isPrimary ? " button-primary" : ""}" data-action="${action}">${icon("plus")}${label}</button>`;
  }
  function renderOrdersTable(items) {
    if (!items.length) return '<div class="table-empty">Aún no hay pedidos para mostrar.</div>';
    return `<div class="table-wrap"><table><thead><tr><th>Pedido</th><th>Cliente</th><th>Entrega</th><th>Unidades</th><th>Estado</th><th></th></tr></thead><tbody>${items.map((order) => `
      <tr>
        <td><span class="code">${escapeHTML(order.id)}</span><div class="table-meta">Lote ${escapeHTML(order.lot || "pendiente")}</div></td>
        <td><span class="table-title">${escapeHTML(order.client)}</span><div class="table-meta">${escapeHTML(order.location)}</div></td>
        <td>${formatDate(order.deliveryDate, { day: "2-digit", month: "short" })}</td>
        <td>${formatNumber(order.quantity)}</td><td>${badge(order.status)}</td>
        <td><button class="table-action" data-action="advance-order" data-id="${escapeHTML(order.id)}">${order.status === "Entregado" ? "Ver detalle" : "Actualizar"}</button></td>
      </tr>`).join("")}</tbody></table></div>`;
  }

  function renderDashboard() {
    const productionTotal = state.batches.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    const waitingOrders = state.orders.filter((item) => item.status === "Pendiente" || item.status === "En preparación").length;
    const readyStock = state.inventory.find((item) => item.id === "full")?.quantity || 0;
    const dueToday = state.orders.filter((item) => item.deliveryDate === localDate() && item.status !== "Entregado").length;
    const alerts = state.inventory.filter((item) => item.quantity <= item.min);
    const recent = [...state.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4);
    const currentBars = [48, 65, 53, 78, 60, 90, 69];
    const previousBars = [36, 46, 61, 43, 58, 68, 51];
    const chart = currentBars.map((value, i) => `<div class="chart-group"><div class="bar" style="height:${previousBars[i]}%"></div><div class="bar current" style="height:${value}%"></div></div>`).join("");
    pageContent.innerHTML = `${heading("Resumen de planta", "Vista general de producción, pedidos e inventario para hoy.", button("Registrar producción", "production-modal", true))}
      <div class="grid stats-grid">
        <article class="card stat-card"><div class="stat-top"><span class="stat-label">Producción registrada</span><span class="stat-icon blue">${icon("layers")}</span></div><div class="stat-value">${formatNumber(productionTotal)} <span class="stat-unit">unid.</span></div><div class="stat-foot"><span class="positive">↑ 8.4%</span> respecto a la semana anterior</div></article>
        <article class="card stat-card"><div class="stat-top"><span class="stat-label">Bidones listos</span><span class="stat-icon teal">${icon("drop")}</span></div><div class="stat-value">${formatNumber(readyStock)} <span class="stat-unit">unid.</span></div><div class="stat-foot">Producto terminado disponible</div></article>
        <article class="card stat-card"><div class="stat-top"><span class="stat-label">Pedidos por atender</span><span class="stat-icon amber">${icon("cart")}</span></div><div class="stat-value">${formatNumber(waitingOrders)}</div><div class="stat-foot">${dueToday} con entrega prevista para hoy</div></article>
        <article class="card stat-card"><div class="stat-top"><span class="stat-label">Lotes registrados</span><span class="stat-icon green">${icon("box")}</span></div><div class="stat-value">${formatNumber(state.batches.length)}</div><div class="stat-foot">Trazabilidad lista para consultar</div></article>
      </div>
      <div class="grid main-grid">
        <article class="card"><div class="card-head"><div><div class="card-title">Ritmo de producción</div><div class="card-subtitle">Actividad referencial · últimos 7 días</div></div><select class="select-small" aria-label="Periodo del gráfico"><option>Esta semana</option></select></div>
          <div class="chart-wrap"><div class="chart-summary"><span class="chart-total">${formatNumber(productionTotal)}</span><span class="chart-change">↑ 8.4% vs. semana anterior</span></div><div class="chart">${chart}</div><div class="chart-days"><span>Lun</span><span>Mar</span><span>Mié</span><span>Jue</span><span>Vie</span><span>Sáb</span><span>Dom</span></div><div class="legend"><span><i></i> Semana anterior</span><span><i class="current"></i> Esta semana</span></div></div>
        </article>
        <article class="card status-card"><div class="card-head"><div><div class="card-title">Estado de pedidos</div><div class="card-subtitle">Seguimiento de entregas</div></div><button class="button button-quiet" data-page="orders">Ver todos →</button></div>
          <div class="status-body">${["Pendiente", "En preparación", "En ruta", "Entregado"].map((status, index) => {
            const count = state.orders.filter((order) => order.status === status).length;
            const colors = ["#d8a84b", "#e7bb67", "#398fd0", "#27a580"];
            return `<div class="status-row"><div class="status-name"><span class="status-dot" style="background:${colors[index]}"></span>${status}</div><span class="status-number">${count}</span></div><div class="progress"><span style="width:${Math.max(4, count / Math.max(1, state.orders.length) * 100)}%;background:${colors[index]}"></span></div>`;
          }).join("")}<div class="status-note">${icon("alert")}<span>${alerts.length ? `${alerts.length} producto(s) necesitan reposición.` : "Todos los insumos están sobre su nivel mínimo."} Revisa el inventario antes del siguiente turno.</span></div></div>
        </article>
      </div>
      <article class="card table-card"><div class="card-head"><div><div class="card-title">Pedidos recientes</div><div class="card-subtitle">Actividad de tus distribuidores</div></div><button class="button button-quiet" data-page="orders">Ver todos los pedidos →</button></div>${renderOrdersTable(recent)}</article>`;
  }

  function renderProduction() {
    const batches = [...state.batches].sort((a, b) => b.date.localeCompare(a.date));
    const total = state.batches.reduce((sum, batch) => sum + Number(batch.quantity || 0), 0);
    const todayShifts = new Set(state.batches.filter((batch) => batch.date === localDate()).map((batch) => batch.shift)).size;
    pageContent.innerHTML = `${heading("Producción", "Registra el envasado y conserva el historial de cada lote.", button("Registrar producción", "production-modal", true))}
      <div class="grid stats-grid">
        <article class="card stat-card"><div class="stat-top"><span class="stat-label">Lotes registrados</span><span class="stat-icon blue">${icon("layers")}</span></div><div class="stat-value">${formatNumber(state.batches.length)}</div><div class="stat-foot">Historial de producción</div></article>
        <article class="card stat-card"><div class="stat-top"><span class="stat-label">Unidades producidas</span><span class="stat-icon teal">${icon("drop")}</span></div><div class="stat-value">${formatNumber(total)}</div><div class="stat-foot">Suma de lotes registrados</div></article>
        <article class="card stat-card"><div class="stat-top"><span class="stat-label">Turnos de hoy</span><span class="stat-icon amber">${icon("box")}</span></div><div class="stat-value">${todayShifts}</div><div class="stat-foot">Con actividad registrada hoy</div></article>
        <article class="card stat-card"><div class="stat-top"><span class="stat-label">Disponible para despacho</span><span class="stat-icon green">${icon("cart")}</span></div><div class="stat-value">${formatNumber(state.inventory.find((item) => item.id === "full")?.quantity || 0)}</div><div class="stat-foot">Bidones listos en inventario</div></article>
      </div>
      <article class="card table-card"><div class="card-head"><div><div class="card-title">Historial de lotes</div><div class="card-subtitle">Registro de producción por turno</div></div></div>
      ${batches.length ? `<div class="table-wrap"><table><thead><tr><th>Código de lote</th><th>Fecha</th><th>Turno</th><th>Unidades</th><th>Responsable</th><th>Estado</th><th></th></tr></thead><tbody>${batches.map((batch) => `<tr><td class="code">${escapeHTML(batch.code)}</td><td>${formatDate(batch.date)}</td><td>${escapeHTML(batch.shift)}</td><td>${formatNumber(batch.quantity)}</td><td>${escapeHTML(batch.responsible)}</td><td>${badge(batch.status)}</td><td><button class="table-action" data-action="trace-batch" data-code="${escapeHTML(batch.code)}">Trazabilidad</button></td></tr>`).join("")}</tbody></table></div>` : '<div class="empty-state"><strong>Sin lotes registrados</strong>Registra tu primera producción para iniciar la trazabilidad.</div>'}</article>`;
  }

  function renderInventory() {
    const alerts = state.inventory.filter((item) => item.quantity <= item.min);
    const actions = `${button("Ajustar stock", "inventory-modal")}${button("Registrar producción", "production-modal", true)}`;
    pageContent.innerHTML = `${heading("Inventario", "Controla los insumos y el producto terminado de tu planta.", actions)}
      <div class="grid content-grid"><article class="card table-card"><div class="card-head"><div><div class="card-title">Existencias actuales</div><div class="card-subtitle">Los cambios se guardan en este navegador</div></div></div>
      <div class="table-wrap"><table><thead><tr><th>Producto</th><th>Existencia</th><th>Nivel mínimo</th><th>Estado</th><th></th></tr></thead><tbody>${state.inventory.map((item) => {
        const low = item.quantity <= item.min;
        const percent = Math.min(100, Math.round(item.quantity / Math.max(1, item.min * 2) * 100));
        return `<tr><td><span class="table-title">${escapeHTML(item.name)}</span><div class="table-meta">${escapeHTML(item.detail)}</div></td><td><strong>${formatNumber(item.quantity)}</strong> ${escapeHTML(item.unit)}<div class="progress" style="width:95px;height:4px;margin:6px 0 0"><span style="width:${percent}%;background:${low ? "#dc9224" : "#31a995"}"></span></div></td><td>${formatNumber(item.min)} ${escapeHTML(item.unit)}</td><td>${low ? '<span class="badge amber">Por reponer</span>' : '<span class="badge green">En nivel</span>'}</td><td><button class="table-action" data-action="inventory-modal" data-id="${escapeHTML(item.id)}">Ajustar</button></td></tr>`;
      }).join("")}</tbody></table></div></article>
      <aside class="card inventory-aside"><h3>Alertas de inventario</h3>${alerts.length ? alerts.map((item) => `<div class="alert-item"><div class="alert-symbol">${icon("alert")}</div><div class="alert-text"><strong>${escapeHTML(item.name)}</strong>Stock actual: ${formatNumber(item.quantity)} ${escapeHTML(item.unit)}. Mínimo: ${formatNumber(item.min)}.</div></div>`).join("") : '<div class="empty-state" style="padding:18px 5px"><strong>Todo en orden</strong>Los niveles de stock están dentro del rango.</div>'}<div class="status-note" style="margin-top:12px">${icon("alert")}<span>La producción descuenta automáticamente bidones vacíos, tapas y etiquetas.</span></div></aside></div>`;
  }

  function renderOrders() {
    const filtered = [...state.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((order) => `${order.id} ${order.client} ${order.location} ${order.status}`.toLowerCase().includes(orderSearch.toLowerCase()));
    pageContent.innerHTML = `${heading("Pedidos", "Organiza los pedidos y sigue cada entrega hasta su destino.", button("Crear pedido", "order-modal", true))}
      <article class="card table-card"><div class="card-head"><div><div class="card-title">Todos los pedidos</div><div class="card-subtitle">${state.orders.length} pedidos registrados</div></div><label class="search-box">${icon("search")}<input type="search" id="order-search" placeholder="Buscar pedido o cliente..." value="${escapeHTML(orderSearch)}" aria-label="Buscar pedidos"></label></div>${renderOrdersTable(filtered)}</article>`;
  }

  function renderTraceability(code = "") {
    pageContent.innerHTML = `${heading("Trazabilidad", "Consulta el origen y el estado de cada lote producido.")}
      <div class="trace-hero"><h2>¿Quieres consultar un lote?</h2><p>Escribe el código impreso en el bidón o en la etiqueta del lote para ver su recorrido.</p><form class="trace-form" id="trace-form"><input id="trace-code" name="code" placeholder="Ej. ${escapeHTML(state.batches[0]?.code || "AP-2601-001")}" value="${escapeHTML(code)}" autocomplete="off" aria-label="Código de lote"><button class="button" type="submit">${icon("search")}Consultar lote</button></form></div><div id="trace-result"></div>`;
    if (code) showTraceResult(code);
  }
  function showTraceResult(code) {
    const normalized = code.trim().toUpperCase();
    const batch = state.batches.find((item) => item.code.toUpperCase() === normalized);
    const order = state.orders.find((item) => item.id.toUpperCase() === normalized);
    const result = $("#trace-result");
    if (!result) return;
    if (!batch && !order) {
      result.innerHTML = '<article class="card trace-result"><div class="empty-state"><strong>No encontramos ese código</strong>Verifica el código del lote o consulta por número de pedido.</div></article>';
      return;
    }
    const linkedBatch = batch || state.batches.find((item) => item.code === order.lot);
    const relatedOrders = linkedBatch ? state.orders.filter((item) => item.lot === linkedBatch.code) : [order];
    const timeline = linkedBatch
      ? [{ title: "Lote registrado en producción", detail: `${formatDate(linkedBatch.date)} · Turno ${linkedBatch.shift} · ${formatNumber(linkedBatch.quantity)} unidades` }, ...relatedOrders.map((item) => ({ title: `Pedido ${item.id} · ${item.status}`, detail: `${escapeHTML(item.client)} · ${formatDate(item.deliveryDate)}` }))]
      : [{ title: `Pedido ${order.id} · ${order.status}`, detail: `${escapeHTML(order.client)} · ${formatDate(order.deliveryDate)}` }];
    result.innerHTML = `<article class="card trace-result"><div class="trace-head"><div><div class="card-title">${linkedBatch ? `Lote ${escapeHTML(linkedBatch.code)}` : `Pedido ${escapeHTML(order.id)}`}</div><div class="card-subtitle">${linkedBatch ? `${formatNumber(linkedBatch.quantity)} bidones · producido el ${formatDate(linkedBatch.date)}` : escapeHTML(order.client)}</div></div>${badge(linkedBatch?.status || order.status)}</div><ul class="timeline">${timeline.map((item) => `<li><span class="timeline-mark"></span><div><strong>${item.title}</strong><small>${item.detail}</small></div></li>`).join("")}</ul></article>`;
  }

  const pageNames = { dashboard: "Resumen", production: "Producción", inventory: "Inventario", orders: "Pedidos", traceability: "Trazabilidad" };
  function render() {
    $("#breadcrumb-current").textContent = pageNames[currentPage];
    document.querySelectorAll(".nav-item").forEach((item) => item.classList.toggle("is-active", item.dataset.page === currentPage));
    $("#pending-count").textContent = state.orders.filter((order) => order.status === "Pendiente").length;
    const pages = { dashboard: renderDashboard, production: renderProduction, inventory: renderInventory, orders: renderOrders, traceability: renderTraceability };
    pages[currentPage]();
  }
  function enterApplication() {
    $("#login-screen").classList.add("is-hidden");
    $("#app-shell").classList.remove("is-hidden");
    $("#today-label").textContent = new Intl.DateTimeFormat("es-PE", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date());
    render();
  }

  function openModal(title, subtitle, fields, onSubmit) {
    modalRoot.innerHTML = `<div class="modal-backdrop" id="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><div><h2 id="modal-title">${title}</h2><p>${subtitle}</p></div><button class="modal-close" type="button" data-action="close-modal" aria-label="Cerrar">×</button></div><form class="modal-body" id="active-form">${fields}<div class="modal-actions"><button class="button" type="button" data-action="close-modal">Cancelar</button><button class="button button-primary" type="submit">Guardar</button></div></form></section></div>`;
    $("#modal-backdrop").addEventListener("click", (event) => {
      if (event.target.id === "modal-backdrop") closeModal();
    });
    $("#active-form").addEventListener("submit", (event) => {
      event.preventDefault();
      if (onSubmit(Object.fromEntries(new FormData(event.currentTarget).entries()))) closeModal();
    });
    $("#active-form input, #active-form select")?.focus();
  }
  function closeModal() { modalRoot.innerHTML = ""; }
  function field(label, name, options = {}) {
    const required = options.required === false ? "" : "required";
    if (options.select) {
      return `<div class="field"><label for="${name}">${label}</label><select id="${name}" name="${name}" ${required}>${options.select.map((value) => `<option value="${escapeHTML(value)}">${escapeHTML(value)}</option>`).join("")}</select></div>`;
    }
    return `<div class="field"><label for="${name}">${label}</label><input id="${name}" name="${name}" type="${options.type || "text"}" ${options.min !== undefined ? `min="${options.min}"` : ""} ${options.max !== undefined ? `max="${options.max}"` : ""} ${options.value !== undefined ? `value="${escapeHTML(options.value)}"` : ""} placeholder="${escapeHTML(options.placeholder || "")}" ${required}><span class="field-hint">${options.hint || ""}</span></div>`;
  }

  function productionModal() {
    openModal("Registrar producción", "El consumo de insumos se actualizará automáticamente.", `
      ${field("Cantidad de bidones producidos", "quantity", { type: "number", min: 1, max: 10000, placeholder: "Ej. 180" })}
      ${field("Turno de producción", "shift", { select: ["Mañana", "Tarde", "Noche"] })}
      ${field("Responsable", "responsible", { value: "Administrador de planta" })}
      <div class="field-hint">Se descontará 1 bidón vacío, 1 tapa y 1 etiqueta por unidad producida. El stock debe alcanzar para todo el registro.</div>`,
    (values) => {
      const quantity = Number(values.quantity);
      const inputs = ["empty", "caps", "labels"].map((id) => state.inventory.find((item) => item.id === id));
      if (!Number.isInteger(quantity) || quantity <= 0 || !inputs.every((item) => item && item.quantity >= quantity)) {
        toast("No hay insumos suficientes para registrar esa producción.", true);
        return false;
      }
      const codePrefix = lotPrefix();
      const lastSequence = state.batches.reduce((max, batch) => {
        if (!batch.code.startsWith(codePrefix)) return max;
        const suffix = batch.code.slice(codePrefix.length);
        return /^[0-9]+$/.test(suffix) ? Math.max(max, Number(suffix)) : max;
      }, 0);
      inputs.forEach((item) => { item.quantity -= quantity; });
      state.inventory.find((item) => item.id === "full").quantity += quantity;
      const code = `${codePrefix}${String(lastSequence + 1).padStart(3, "0")}`;
      state.batches.unshift({ code, date: localDate(), shift: values.shift, quantity, responsible: values.responsible.trim(), status: "Disponible" });
      if (!saveState()) return false;
      render();
      toast(`Producción registrada. Código de lote: ${code}`);
      return true;
    });
  }

  function inventoryModal(id = "") {
    const selected = state.inventory.find((item) => item.id === id) || state.inventory[0];
    const options = state.inventory.map((item) => `<option value="${escapeHTML(item.id)}" ${item.id === selected.id ? "selected" : ""}>${escapeHTML(item.name)}</option>`).join("");
    openModal("Ajustar inventario", "Registra una entrada o salida manual de stock.", `
      <div class="field"><label for="stock-id">Producto</label><select id="stock-id" name="id" required>${options}</select></div>
      ${field("Tipo de ajuste", "direction", { select: ["Entrada", "Salida"] })}
      ${field("Cantidad", "quantity", { type: "number", min: 1, max: 100000, placeholder: "Ej. 50" })}
      <div class="field-hint" id="stock-current">Existencia actual: ${formatNumber(selected.quantity)} ${escapeHTML(selected.unit)}</div>`,
    (values) => {
      const item = state.inventory.find((product) => product.id === values.id);
      const quantity = Number(values.quantity);
      if (!item || !Number.isInteger(quantity) || quantity <= 0 || (values.direction === "Salida" && item.quantity < quantity)) {
        toast("Revisa la cantidad: debe ser positiva y no superar el stock disponible.", true);
        return false;
      }
      item.quantity += values.direction === "Entrada" ? quantity : -quantity;
      if (!saveState()) return false;
      render();
      toast(`Stock actualizado: ${item.name}.`);
      return true;
    });
  }

  function orderModal() {
    openModal("Crear pedido", "Añade un pedido para un distribuidor o cliente.", `
      ${field("Nombre del cliente", "client", { placeholder: "Ej. Distribuidora del Norte" })}
      ${field("Teléfono de contacto", "phone", { type: "tel", required: false, placeholder: "Opcional" })}
      ${field("Distrito / dirección de entrega", "location", { placeholder: "Ej. San Miguel, Lima" })}
      ${field("Cantidad de bidones", "quantity", { type: "number", min: 1, max: 100000, placeholder: "Ej. 48" })}
      ${field("Fecha de entrega", "deliveryDate", { type: "date", value: localDate(1) })}`,
    (values) => {
      const quantity = Number(values.quantity);
      if (!Number.isInteger(quantity) || quantity <= 0) {
        toast("Ingresa una cantidad válida de bidones.", true);
        return false;
      }
      const nextId = Math.max(1048, ...state.orders.map((order) => Number(order.id.replace(/\D/g, "")) || 0)) + 1;
      const id = `PED-${nextId}`;
      state.orders.unshift({ id, client: values.client.trim(), phone: values.phone.trim(), location: values.location.trim(), quantity, deliveryDate: values.deliveryDate, status: "Pendiente", lot: state.batches[0]?.code || "Pendiente de producción", createdAt: localDate(), stockDeducted: false });
      if (!saveState()) return false;
      currentPage = "orders";
      render();
      toast(`Pedido ${id} creado correctamente.`);
      return true;
    });
  }

  function advanceOrder(id) {
    const order = state.orders.find((item) => item.id === id);
    if (!order) return;
    if (order.status === "Entregado") {
      toast(`${order.id}: ${order.client}, ${formatNumber(order.quantity)} bidones, lote ${order.lot}.`);
      return;
    }
    const next = { "Pendiente": "En preparación", "En preparación": "En ruta", "En ruta": "Entregado" };
    const nextStatus = next[order.status];
    if (nextStatus === "En ruta" && !order.stockDeducted) {
      const stock = state.inventory.find((item) => item.id === "full");
      if (!stock || stock.quantity < order.quantity) {
        toast(`Stock insuficiente: se necesitan ${formatNumber(order.quantity)} bidones listos.`, true);
        return;
      }
      stock.quantity -= order.quantity;
      order.stockDeducted = true;
    }
    order.status = nextStatus;
    if (nextStatus === "En ruta" && (!order.lot || order.lot === "Pendiente de producción")) {
      order.lot = state.batches[0]?.code || "Pendiente de producción";
    }
    if (!saveState()) return;
    render();
    toast(`${order.id} actualizado: ${nextStatus}.`);
  }

  $("#login-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const email = $("#login-email").value.trim().toLowerCase();
    const password = $("#login-password").value;
    if (email !== DEMO_EMAIL || password !== DEMO_PASSWORD) {
      $("#login-error").textContent = "El correo o la contraseña no coinciden. Prueba con los datos de demostración.";
      $("#login-password").setAttribute("aria-invalid", "true");
      return;
    }
    $("#login-error").textContent = "";
    $("#login-password").removeAttribute("aria-invalid");
    sessionStorage.setItem(AUTH_KEY, "true");
    enterApplication();
  });
  $("#toggle-password").addEventListener("click", () => {
    const password = $("#login-password");
    const isHidden = password.type === "password";
    password.type = isHidden ? "text" : "password";
    $("#toggle-password").textContent = isHidden ? "Ocultar" : "Mostrar";
  });
  $("#logout-button").addEventListener("click", () => {
    sessionStorage.removeItem(AUTH_KEY);
    $("#app-shell").classList.add("is-hidden");
    $("#login-screen").classList.remove("is-hidden");
    $("#login-form").reset();
    $("#login-error").textContent = "";
    currentPage = "dashboard";
  });

  document.addEventListener("click", (event) => {
    const pageButton = event.target.closest("[data-page]");
    if (pageButton) {
      currentPage = pageButton.dataset.page;
      orderSearch = "";
      render();
      $("#sidebar").classList.remove("open");
      $("#mobile-overlay").classList.remove("open");
      return;
    }
    const actionButton = event.target.closest("[data-action]");
    if (!actionButton) return;
    const action = actionButton.dataset.action;
    if (action === "production-modal") productionModal();
    if (action === "inventory-modal") inventoryModal(actionButton.dataset.id || "");
    if (action === "order-modal") orderModal();
    if (action === "close-modal") closeModal();
    if (action === "advance-order") advanceOrder(actionButton.dataset.id);
    if (action === "trace-batch") {
      currentPage = "traceability";
      render();
      showTraceResult(actionButton.dataset.code);
    }
  });
  document.addEventListener("submit", (event) => {
    if (event.target.id === "trace-form") {
      event.preventDefault();
      showTraceResult($("#trace-code").value);
    }
  });
  document.addEventListener("input", (event) => {
    if (event.target.id === "order-search") {
      const cursor = event.target.selectionStart;
      orderSearch = event.target.value;
      renderOrders();
      const input = $("#order-search");
      input.focus();
      input.setSelectionRange(cursor, cursor);
    }
  });
  $("#menu-button").addEventListener("click", () => {
    $("#sidebar").classList.add("open");
    $("#mobile-overlay").classList.add("open");
  });
  $("#mobile-overlay").addEventListener("click", () => {
    $("#sidebar").classList.remove("open");
    $("#mobile-overlay").classList.remove("open");
  });
  $("#alerts-button").addEventListener("click", () => {
    const lowStock = state.inventory.filter((item) => item.quantity <= item.min);
    toast(lowStock.length ? `${lowStock.length} insumo(s) necesitan reposición. Revisa Inventario.` : "No tienes alertas de stock por el momento.");
  });

  if (sessionStorage.getItem(AUTH_KEY) === "true") enterApplication();
})();
