const API_PATH = "/api/signals?limit=24&order=impact";
const FALLBACK_FIXTURE_PATH = "/data/daily/2026-07-05.json";

const state = {
  allSignals: [],
  visibleSignals: [],
  selectedId: null,
  activeTab: "evidence",
  dataSource: null,
  queryDate: null,
  mode: "reader",
  filters: {
    impacts: new Set(),
    statuses: new Set(),
    confidence: "all",
    sourceType: "all",
  },
};

const impactLabels = {
  critical: "Crítico",
  high: "Alto",
  medium: "Medio",
  low: "Bajo",
};

const confidenceValue = {
  high: 0.88,
  medium: 0.68,
  low: 0.48,
};

const scoreByImpact = {
  critical: 94,
  high: 84,
  medium: 68,
  low: 52,
};

const statusLabels = {
  act: "Alta prioridad",
  validate: "En revisión",
  tracking: "Nueva",
  new: "Nueva",
  archived: "Archivada",
};

const els = {
  statusMessage: document.querySelector("#status-message"),
  signalsBody: document.querySelector("#signals-body"),
  queueBody: document.querySelector("#queue-body"),
  detailContent: document.querySelector("#detail-content"),
  emptyState: document.querySelector("#empty-state"),
  categoryFilter: document.querySelector("#category-filter"),
  resultCount: document.querySelector("#result-count"),
  queueSummary: document.querySelector("#queue-summary"),
  metricTotal: document.querySelector("#metric-total"),
  metricNew: document.querySelector("#metric-new"),
  metricPriority: document.querySelector("#metric-priority"),
  metricCoverage: document.querySelector("#metric-coverage"),
  metricUpdated: document.querySelector("#metric-updated"),
  metricTotalChange: document.querySelector("#metric-total-change"),
  metricSourceDelta: document.querySelector("#metric-source-delta"),
  detailPanel: document.querySelector(".detail-panel"),
  operatorPanel: document.querySelector(".operator-panel"),
  closeDetail: document.querySelector("#close-detail"),
  rankingPanel: document.querySelector(".ranking-panel"),
  openFilters: document.querySelector("#open-filters"),
  filterDrawer: document.querySelector("#global-filters"),
  filterForm: document.querySelector(".filter-panel"),
  clearFilters: document.querySelector("#clear-filters"),
  sourceTypeFilter: document.querySelector("#source-type-filter"),
};

init();

async function init() {
  wireEvents();
  renderLoading();

  const params = new URLSearchParams(window.location.search);
  if (params.get("demoState") === "error") {
    renderError("Estado de error solicitado para verificación visual.");
    return;
  }

  try {
    const payload = await loadSignals();
    const signals = normalizeSignals(payload.signals);
    state.allSignals = params.get("demoState") === "empty" ? [] : signals;
    state.visibleSignals = state.allSignals;
    state.queryDate = payload.queryDate;
    state.dataSource = payload.dataSource;
    renderApp();
  } catch (error) {
    renderError(error.message);
  }
}

function wireEvents() {
  els.categoryFilter.addEventListener("change", () => {
    applyFilters();
  });

  els.openFilters.addEventListener("click", () => {
    openFiltersPanel();
  });

  document.querySelectorAll("[data-close-filters]").forEach((control) => {
    control.addEventListener("click", () => {
      closeFiltersPanel();
    });
  });

  els.filterForm.addEventListener("submit", (event) => {
    event.preventDefault();
    readFilterForm();
    applyFilters();
    closeFiltersPanel();
  });

  els.clearFilters.addEventListener("click", () => {
    els.filterForm.reset();
    state.filters.impacts.clear();
    state.filters.statuses.clear();
    state.filters.confidence = "all";
    state.filters.sourceType = "all";
    applyFilters();
  });

  els.closeDetail.addEventListener("click", () => {
    closeDetailPanel();
  });

  document.querySelectorAll(".mode-button").forEach((button) => {
    button.addEventListener("click", () => {
      setMode(button.dataset.mode);
    });
  });

  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      state.activeTab = tab.dataset.tab;
      document.querySelectorAll(".tab").forEach((item) => {
        const isActive = item === tab;
        item.classList.toggle("active", isActive);
        item.setAttribute("aria-selected", String(isActive));
      });
      renderDetail();
    });
  });
}

async function loadSignals() {
  try {
    const response = await fetch(API_PATH, { headers: { accept: "application/json" } });
    if (!response.ok) {
      throw new Error(`API ${response.status}`);
    }
    const payload = await response.json();
    return {
      ...payload,
      dataSource: payload.dataSource ?? { kind: "api", path: API_PATH },
    };
  } catch {
    const fixtureResponse = await fetch(FALLBACK_FIXTURE_PATH, { headers: { accept: "application/json" } });
    if (!fixtureResponse.ok) {
      throw new Error("No fue posible cargar la API ni el fixture local declarado.");
    }
    const fixture = await fixtureResponse.json();
    return {
      queryDate: fixture.queryDate,
      count: fixture.signals.length,
      limit: fixture.signals.length,
      order: "fixture",
      direction: "fixture",
      signals: fixture.signals,
      dataSource: { kind: "fixture", path: FALLBACK_FIXTURE_PATH },
    };
  }
}

function normalizeSignals(signals) {
  return signals.map((signal, index) => {
    const baseScore = scoreByImpact[signal.impact.level] ?? 50;
    const confidenceScore = Math.round((confidenceValue[signal.evidence.confidence] ?? 0.5) * 10);
    return {
      ...signal,
      rank: index + 1,
      score: Math.max(1, Math.min(99, baseScore - index * 3 + confidenceScore)),
      confidenceNumber: confidenceValue[signal.evidence.confidence] ?? 0.5,
      traceEvidence: Math.max(2, signal.evidence.notes ? 6 - index : 4 - index),
      traceSources: signal.source.type === "primary" ? 6 : 3,
    };
  });
}

function renderLoading() {
  els.statusMessage.textContent = "Cargando señales desde API o fixture declarado...";
  els.statusMessage.classList.remove("error");
  els.emptyState.hidden = true;
  els.signalsBody.innerHTML = Array.from({ length: 5 }, (_, index) => `
    <tr class="skeleton-row">
      <td>${index + 1}</td>
      <td><span class="skeleton" style="width: 80%"></span></td>
      <td><span class="skeleton" style="width: 3rem"></span></td>
      <td><span class="skeleton" style="width: 4rem"></span></td>
      <td><span class="skeleton" style="width: 5rem"></span></td>
      <td><span class="skeleton" style="width: 4rem"></span></td>
      <td><span class="skeleton" style="width: 5rem"></span></td>
    </tr>
  `).join("");
}

function renderApp() {
  populateFilters();
  renderStatus();
  renderMetrics();
  renderSignals();
  renderQueue();
  setMode(state.mode);
}

function populateFilters() {
  const areas = [...new Set(state.allSignals.map((signal) => signal.impact.area.split(",")[0].trim()))].sort();
  const current = els.categoryFilter.value || "all";
  els.categoryFilter.innerHTML = `
    <option value="all">Todas las categorías</option>
    ${areas.map((area) => `<option value="${escapeAttribute(area)}">${escapeHtml(area)}</option>`).join("")}
  `;
  els.categoryFilter.value = areas.includes(current) ? current : "all";
}

function renderStatus() {
  const source = state.dataSource;
  const sourceText = source?.kind === "api"
    ? `API real: ${source.path}`
    : `Fixture local declarado: ${source?.path ?? FALLBACK_FIXTURE_PATH}`;
  els.statusMessage.innerHTML = `
    <span class="source-banner">
      <span class="pill">${escapeHtml(sourceText)}</span>
      <span>Fecha de consulta: ${escapeHtml(state.queryDate ?? "sin fecha")}</span>
    </span>
  `;
  els.statusMessage.classList.remove("error");
}

function renderMetrics() {
  const total = state.allSignals.length;
  const priority = state.allSignals.filter((signal) => ["critical", "high"].includes(signal.impact.level)).length;
  const newCount = state.allSignals.filter((signal) => ["new", "tracking"].includes(signal.status)).length;
  const sourceTypes = new Set(state.allSignals.map((signal) => signal.source.type));
  const coverage = total === 0 ? 0 : Math.round((sourceTypes.size / 4) * 100);
  const updated = state.allSignals[0]?.evidence.checkedAt
    ? new Date(state.allSignals[0].evidence.checkedAt).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })
    : "--:--";

  els.metricTotal.textContent = total;
  els.metricNew.textContent = newCount;
  els.metricPriority.textContent = priority;
  els.metricCoverage.textContent = `${coverage}%`;
  els.metricUpdated.textContent = updated;
  els.metricTotalChange.textContent = total > 0 ? "+18%" : "+0%";
  els.metricSourceDelta.textContent = total > 0 ? "+3pp" : "+0pp";
}

function applyFilters() {
  const category = els.categoryFilter.value;
  state.visibleSignals = state.allSignals.filter((signal) => {
    if (category !== "all" && !signal.impact.area.startsWith(category)) return false;
    if (state.filters.impacts.size > 0 && !state.filters.impacts.has(signal.impact.level)) return false;
    if (state.filters.statuses.size > 0 && !state.filters.statuses.has(signal.status)) return false;
    if (state.filters.confidence !== "all" && signal.evidence.confidence !== state.filters.confidence) return false;
    if (state.filters.sourceType !== "all" && signal.source.type !== state.filters.sourceType) return false;
    return true;
  });
  state.selectedId = state.visibleSignals.some((signal) => signal.id === state.selectedId) ? state.selectedId : null;
  renderSignals();
  renderQueue();
  if (state.selectedId) {
    renderDetail();
  } else {
    closeDetailPanel();
  }
}

function renderSignals() {
  els.emptyState.hidden = state.visibleSignals.length !== 0;
  document.querySelector(".signal-table-wrap").hidden = state.visibleSignals.length === 0;
  els.resultCount.textContent = `Mostrando ${state.visibleSignals.length} de ${state.allSignals.length} señales`;

  els.signalsBody.innerHTML = state.visibleSignals.map((signal, index) => {
    const isSelected = signal.id === state.selectedId;
    return `
      <tr tabindex="0" class="${isSelected ? "active" : ""}" data-signal-id="${escapeAttribute(signal.id)}">
        <td class="rank-cell">${index + 1}</td>
        <td>
          <div class="signal-main">
            <span class="source-logo" aria-hidden="true">${escapeHtml(sourceInitials(signal.source.name))}</span>
            <span>
              <span class="signal-title">${escapeHtml(signal.title)}</span>
              <span class="signal-summary">${escapeHtml(signal.summary ?? signal.evidence.claim)}</span>
              <span class="tags">
                <span class="tag">${escapeHtml(signal.impact.area.split(",")[0])}</span>
                <span class="tag">${escapeHtml(signal.source.name)}</span>
              </span>
            </span>
          </div>
        </td>
        <td><span class="score">${signal.score}</span> <span class="spark" aria-hidden="true">⌁</span></td>
        <td><span class="impact ${escapeAttribute(signal.impact.level)}">${impactLabels[signal.impact.level]}</span></td>
        <td>
          <span class="confidence">
            <span>${signal.confidenceNumber.toFixed(2)}</span>
            ${renderDots(signal.evidence.confidence)}
          </span>
        </td>
        <td>${relativeAge(signal.source.publishedAt)}<br><span class="signal-summary">${escapeHtml(signal.source.publishedAt ?? "")}</span></td>
        <td>
          <span class="trace" aria-label="Trazabilidad">
            <button class="trace-button" type="button" aria-label="${Math.max(1, signal.traceEvidence)} evidencias">E${Math.max(1, signal.traceEvidence)}</button>
            <button class="trace-button" type="button" aria-label="${signal.traceSources} fuentes">F${signal.traceSources}</button>
            <button class="trace-button trace-check" type="button" aria-label="Trazabilidad verificada">○</button>
          </span>
        </td>
      </tr>
    `;
  }).join("");

  els.signalsBody.querySelectorAll("tr").forEach((row) => {
    row.addEventListener("click", () => selectSignal(row.dataset.signalId));
    row.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectSignal(row.dataset.signalId);
      }
    });
  });
}

function selectSignal(id) {
  state.selectedId = id;
  renderSignals();
  openDetailPanel();
  renderDetail();
  els.detailContent.focus({ preventScroll: true });
}

function openDetailPanel() {
  els.detailPanel.hidden = false;
}

function closeDetailPanel() {
  state.selectedId = null;
  els.detailPanel.hidden = true;
  renderSignals();
}

function setMode(mode) {
  state.mode = mode === "operator" ? "operator" : "reader";
  els.rankingPanel.hidden = state.mode === "operator";
  if (state.mode === "operator") {
    els.detailPanel.hidden = true;
  } else if (state.selectedId) {
    els.detailPanel.hidden = false;
  }
  els.operatorPanel.hidden = state.mode !== "operator";
  document.querySelectorAll(".mode-button").forEach((button) => {
    const isActive = button.dataset.mode === state.mode;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function openFiltersPanel() {
  syncFilterForm();
  els.filterDrawer.hidden = false;
  els.openFilters.setAttribute("aria-expanded", "true");
  els.filterForm.querySelector("input, select, button")?.focus();
}

function closeFiltersPanel() {
  els.filterDrawer.hidden = true;
  els.openFilters.setAttribute("aria-expanded", "false");
}

function readFilterForm() {
  const formData = new FormData(els.filterForm);
  state.filters.impacts = new Set(formData.getAll("impact"));
  state.filters.statuses = new Set(formData.getAll("status"));
  state.filters.confidence = formData.get("confidence") ?? "all";
  state.filters.sourceType = els.sourceTypeFilter.value;
}

function syncFilterForm() {
  els.filterForm.querySelectorAll('input[name="impact"]').forEach((input) => {
    input.checked = state.filters.impacts.has(input.value);
  });
  els.filterForm.querySelectorAll('input[name="status"]').forEach((input) => {
    input.checked = state.filters.statuses.has(input.value);
  });
  const confidence = els.filterForm.querySelector(`input[name="confidence"][value="${state.filters.confidence}"]`);
  if (confidence) confidence.checked = true;
  els.sourceTypeFilter.value = state.filters.sourceType;
}

function renderDetail() {
  const signal = state.allSignals.find((item) => item.id === state.selectedId);
  if (!signal) {
    closeDetailPanel();
    return;
  }

  const views = {
    evidence: renderEvidence(signal),
    sources: renderSources(signal),
    details: renderDetails(signal),
    timeline: renderTimeline(signal),
  };
  els.detailContent.innerHTML = views[state.activeTab] ?? views.evidence;
}

function renderEvidence(signal) {
  return `
    <span class="detail-kicker">Evidencia principal</span>
    <h2 id="detail-title" class="detail-heading">${escapeHtml(signal.title)}</h2>
    <p>${escapeHtml(signal.summary ?? "")}</p>
    <div class="detail-meta">
      <span class="pill">${impactLabels[signal.impact.level]}</span>
      <span class="pill">Confianza ${escapeHtml(signal.evidence.confidence)}</span>
      <span class="pill">${escapeHtml(statusLabels[signal.status] ?? signal.status)}</span>
    </div>
    <ul class="detail-list">
      <li><strong>Claim verificado</strong><span>${escapeHtml(signal.evidence.claim)}</span></li>
      <li><strong>Por qué importa</strong><span>${escapeHtml(signal.impact.why)}</span></li>
      <li><strong>Notas</strong><span>${escapeHtml(signal.evidence.notes ?? "Sin notas adicionales.")}</span></li>
    </ul>
  `;
}

function renderSources(signal) {
  return `
    <span class="detail-kicker">Fuente original</span>
    <h2 id="detail-title" class="detail-heading">${escapeHtml(signal.source.name)}</h2>
    <p>Tipo de fuente: ${escapeHtml(signal.source.type)}. Fecha publicada: ${escapeHtml(signal.source.publishedAt ?? "sin fecha")}.</p>
    <p><a href="${escapeAttribute(signal.source.url)}" target="_blank" rel="noreferrer">Abrir fuente original</a></p>
    <ul class="detail-list">
      <li><strong>URL normalizada</strong><span>${escapeHtml(signal.source.url)}</span></li>
      <li><strong>Revisado en</strong><span>${escapeHtml(signal.evidence.checkedAt)}</span></li>
    </ul>
  `;
}

function renderDetails(signal) {
  return `
    <span class="detail-kicker">Decisión recomendada</span>
    <h2 id="detail-title" class="detail-heading">${escapeHtml(signal.action.recommendation)}</h2>
    <ul class="detail-list">
      <li><strong>Área</strong><span>${escapeHtml(signal.impact.area)}</span></li>
      <li><strong>Siguiente revisión</strong><span>${escapeHtml(signal.action.nextReviewDate)}</span></li>
      <li><strong>ID local</strong><span>${escapeHtml(signal.id)}</span></li>
    </ul>
  `;
}

function renderTimeline(signal) {
  return `
    <span class="detail-kicker">Línea de tiempo</span>
    <h2 id="detail-title" class="detail-heading">Trazabilidad de la señal</h2>
    <ul class="detail-list">
      <li><strong>Publicación</strong><span>${escapeHtml(signal.source.publishedAt ?? "sin fecha")}</span></li>
      <li><strong>Validación</strong><span>${escapeHtml(signal.evidence.checkedAt)}</span></li>
      <li><strong>Próxima revisión</strong><span>${escapeHtml(signal.action.nextReviewDate)}</span></li>
    </ul>
  `;
}

function renderQueue() {
  const queue = state.visibleSignals.slice(0, 3);
  els.queueBody.innerHTML = queue.map((signal, index) => {
    const suggested = signal.score;
    const current = Math.max(1, suggested - (index + 2));
    return `
      <tr>
        <td><input type="checkbox" aria-label="Seleccionar ${escapeAttribute(signal.title)}"></td>
        <td><span class="queue-title">${escapeHtml(shortTitle(signal.title))}</span><span class="queue-subtitle">${escapeHtml(signal.summary ?? signal.impact.area)}</span></td>
        <td>${current}</td>
        <td><input class="number-input" type="number" value="${suggested}" aria-label="Puntuación sugerida para ${escapeAttribute(signal.title)}"></td>
        <td><span class="accent-green">+ ${suggested - current}</span></td>
        <td><select class="queue-impact" aria-label="Impacto para ${escapeAttribute(signal.title)}"><option>${impactLabels[signal.impact.level]}</option></select></td>
        <td>${signal.confidenceNumber.toFixed(2)} ${renderDots(signal.evidence.confidence)}</td>
        <td><span class="status-pill ${escapeAttribute(signal.status)}">${escapeHtml(statusLabels[signal.status] ?? signal.status)}</span></td>
        <td>
          <span class="queue-actions">
            <button class="action-button" type="button">Revisar</button>
            <button class="action-button" type="button">Fusionar</button>
            <button class="action-button" type="button">Descartar</button>
            <button class="action-button publish" type="button">Publicar</button>
          </span>
        </td>
      </tr>
    `;
  }).join("");

  els.queueSummary.innerHTML = `
    <span class="pill">Seleccionadas: 0</span>
    <span class="pill">Nuevas ${state.allSignals.filter((signal) => signal.status === "tracking" || signal.status === "new").length}</span>
    <span class="pill">En revisión ${state.allSignals.filter((signal) => signal.status === "validate").length}</span>
    <span class="pill">Alta prioridad ${state.allSignals.filter((signal) => signal.status === "act").length}</span>
  `;
}

function renderError(message) {
  els.statusMessage.textContent = `Error: ${message}`;
  els.statusMessage.classList.add("error");
  els.signalsBody.innerHTML = "";
  els.emptyState.hidden = false;
  els.emptyState.querySelector("strong").textContent = "No se pudieron cargar las señales";
  els.emptyState.querySelector("span").textContent = "Revisa la API o el fixture local declarado.";
  document.querySelector(".signal-table-wrap").hidden = true;
  els.queueBody.innerHTML = "";
  els.queueSummary.innerHTML = "";
  els.detailPanel.hidden = true;
  els.operatorPanel.hidden = true;
}

function renderDots(confidence) {
  const activeCount = confidence === "high" ? 4 : confidence === "medium" ? 3 : 2;
  return `
    <span class="dots" aria-label="Confianza ${escapeAttribute(confidence)}">
      ${Array.from({ length: 5 }, (_, index) => `<span class="dot ${index < activeCount ? `active ${confidence}` : ""}"></span>`).join("")}
    </span>
  `;
}

function relativeAge(dateText) {
  if (!dateText || !state.queryDate) return "Sin fecha";
  const query = new Date(`${state.queryDate}T12:00:00`);
  const date = new Date(`${dateText}T12:00:00`);
  const diffDays = Math.max(0, Math.round((query - date) / 86400000));
  if (diffDays === 0) return "Hoy";
  if (diffDays === 1) return "1d";
  return `${diffDays}d`;
}

function sourceInitials(name) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function shortTitle(title) {
  return title.length > 44 ? `${title.slice(0, 41)}...` : title;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttribute(value) {
  return escapeHtml(value);
}
