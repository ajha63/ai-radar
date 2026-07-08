const DEFAULT_RECIPIENT = "hernandez.alvaro@gmail.com";
const DEFAULT_FROM = "AI Radar <notifications@ai-radar.local>";

export function buildChangeNotificationEmail(change, options = {}) {
  const normalized = normalizeChange(change);
  const recipient = options.recipient ?? process.env.NOTIFICATION_EMAIL_TO ?? DEFAULT_RECIPIENT;
  const from = options.from ?? process.env.GMAIL_FROM ?? DEFAULT_FROM;
  const subject = buildSubject(normalized);
  const text = buildTextBody(normalized);
  const html = buildHtmlBody(normalized);

  return { to: recipient, from, subject, text, html };
}

export function normalizeChange(change = {}) {
  const kind = change.kind || change.eventName || "repository";
  return {
    kind,
    repository: valueOrFallback(change.repository),
    branch: valueOrFallback(change.branch),
    commitSha: valueOrFallback(change.commitSha),
    commitUrl: valueOrFallback(change.commitUrl),
    commitMessage: valueOrFallback(change.commitMessage),
    actor: valueOrFallback(change.actor),
    workflowUrl: valueOrFallback(change.workflowUrl),
    changedFiles: normalizeList(change.changedFiles),
    vercelProject: valueOrFallback(change.vercelProject),
    vercelEnvironment: valueOrFallback(change.vercelEnvironment),
    vercelState: valueOrFallback(change.vercelState),
    vercelUrl: valueOrFallback(change.vercelUrl),
    publishedAt: valueOrFallback(change.publishedAt ?? new Date().toISOString()),
  };
}

function buildSubject(change) {
  const label = change.kind === "vercel" ? "Vercel" : "GitHub";
  const target = change.repository === "No disponible" ? "AI Radar" : change.repository;
  return `[AI Radar] Actualizacion publicada en ${label}: ${target}`;
}

function buildTextBody(change) {
  const lines = [
    "AI Radar detecto una actualizacion publicada.",
    "",
    "Resumen",
    `- Tipo: ${change.kind === "vercel" ? "Pagina de Vercel" : "Repositorio de GitHub"}`,
    `- Repositorio: ${change.repository}`,
    `- Rama: ${change.branch}`,
    `- Autor: ${change.actor}`,
    `- Fecha: ${change.publishedAt}`,
    "",
    "Cambio",
    `- Commit: ${change.commitSha}`,
    `- Mensaje: ${change.commitMessage}`,
    `- URL del commit: ${change.commitUrl}`,
    `- Workflow: ${change.workflowUrl}`,
    "",
    "Vercel",
    `- Proyecto: ${change.vercelProject}`,
    `- Ambiente: ${change.vercelEnvironment}`,
    `- Estado: ${change.vercelState}`,
    `- URL publicada: ${change.vercelUrl}`,
  ];

  if (change.changedFiles.length > 0) {
    lines.push("", "Archivos cambiados", ...change.changedFiles.map((file) => `- ${file}`));
  }

  return lines.join("\n");
}

function buildHtmlBody(change) {
  const files = change.changedFiles.length > 0
    ? `<h2>Archivos cambiados</h2><ul>${change.changedFiles.map((file) => `<li>${escapeHtml(file)}</li>`).join("")}</ul>`
    : "";

  return [
    "<p>AI Radar detecto una actualizacion publicada.</p>",
    "<h2>Resumen</h2>",
    "<ul>",
    `<li><strong>Tipo:</strong> ${change.kind === "vercel" ? "Pagina de Vercel" : "Repositorio de GitHub"}</li>`,
    `<li><strong>Repositorio:</strong> ${escapeHtml(change.repository)}</li>`,
    `<li><strong>Rama:</strong> ${escapeHtml(change.branch)}</li>`,
    `<li><strong>Autor:</strong> ${escapeHtml(change.actor)}</li>`,
    `<li><strong>Fecha:</strong> ${escapeHtml(change.publishedAt)}</li>`,
    "</ul>",
    "<h2>Cambio</h2>",
    "<ul>",
    `<li><strong>Commit:</strong> ${escapeHtml(change.commitSha)}</li>`,
    `<li><strong>Mensaje:</strong> ${escapeHtml(change.commitMessage)}</li>`,
    `<li><strong>URL del commit:</strong> ${linkOrText(change.commitUrl)}</li>`,
    `<li><strong>Workflow:</strong> ${linkOrText(change.workflowUrl)}</li>`,
    "</ul>",
    "<h2>Vercel</h2>",
    "<ul>",
    `<li><strong>Proyecto:</strong> ${escapeHtml(change.vercelProject)}</li>`,
    `<li><strong>Ambiente:</strong> ${escapeHtml(change.vercelEnvironment)}</li>`,
    `<li><strong>Estado:</strong> ${escapeHtml(change.vercelState)}</li>`,
    `<li><strong>URL publicada:</strong> ${linkOrText(change.vercelUrl)}</li>`,
    "</ul>",
    files,
  ].join("");
}

function valueOrFallback(value) {
  if (value === undefined || value === null || value === "") {
    return "No disponible";
  }
  return String(value);
}

function normalizeList(value) {
  if (Array.isArray(value)) {
    return value.filter(Boolean).map(String);
  }
  if (typeof value === "string" && value.trim()) {
    return value.split(/\r?\n|,/).map((item) => item.trim()).filter(Boolean);
  }
  return [];
}

function linkOrText(value) {
  if (!value || value === "No disponible") {
    return "No disponible";
  }
  const escaped = escapeHtml(value);
  return `<a href="${escaped}">${escaped}</a>`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;")
    .replaceAll("'", "&#39;");
}
