import {
  COMMON_PAYLOAD,
  PAYLOAD_KEYS,
  COUNTRY_SPECIFIC_KEYS,
  COUNTRY_ORDER,
  COUNTRIES,
  CORE_STEPS,
  ADAPTER_STEP_TEXT,
  FOURTH_COUNTRY_NOTE,
  UPSTREAM_DETAILS,
  EXECUTION_TIMELINE,
  EXECUTION_TOTAL_MS,
} from "./data.js";

/* ---------------- Stato ---------------- */

const state = {
  country: "IT",
  scenario: "happy", // "happy" | "blocker"
  docReceived: false,
  exec: "idle", // "idle" | "running" | "done"
  coreDone: new Set(),
  actionsDone: new Set(),
};
let timers = [];
let justReceived = false;

const $ = (sel, root = document) => root.querySelector(sel);
const country = () => COUNTRIES[state.country];
const isBlocked = () => state.scenario === "blocker" && !state.docReceived;

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/* ---------------- Icone ---------------- */

const ICON = {
  check: '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  alert: '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-width="1.5"/><path d="M8 4.8v3.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="8" cy="11" r=".9" fill="currentColor"/></svg>',
  cross: '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
};

const FLAG = {
  IT: '<svg class="flag" viewBox="0 0 3 2" aria-hidden="true"><rect width="1" height="2" fill="#009246"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#CE2B37"/></svg>',
  ES: '<svg class="flag" viewBox="0 0 3 2" aria-hidden="true"><rect width="3" height="2" fill="#AA151B"/><rect y=".5" width="3" height="1" fill="#F1BF00"/></svg>',
  UK: '<svg class="flag" viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><clipPath id="uk-t"><path d="M30,15h30v15zv15h-30zh-30v-15zv-15h30z"/></clipPath><rect width="60" height="30" fill="#012169"/><path d="M0,0L60,30M60,0L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0L60,30M60,0L0,30" clip-path="url(#uk-t)" stroke="#C8102E" stroke-width="4"/><path d="M30,0v30M0,15h60" stroke="#fff" stroke-width="10"/><path d="M30,0v30M0,15h60" stroke="#C8102E" stroke-width="6"/></svg>',
};

/* ---------------- Upstream: dettagli inline ---------------- */

function renderUpstreamDetails() {
  const s = UPSTREAM_DETAILS.screening;
  $("#detail-screening").innerHTML = `
    <p class="detail__caption">${esc(s.caption)}</p>
    <dl class="detail__rows">
      ${s.rows.map((r) => `<div><dt>${esc(r.label)}</dt><dd>${esc(r.value)}</dd></div>`).join("")}
    </dl>
    <p class="detail__foot">${esc(s.footnote)}</p>`;

  const b = UPSTREAM_DETAILS.brief;
  $("#detail-brief").innerHTML = `
    <p class="detail__caption">${esc(b.caption)}</p>
    <pre class="code">${jsonHTML(b.json)}</pre>
    <p class="detail__foot">${esc(b.footnote)}</p>`;
}

function toggleDetail(key) {
  const btn = $(`[data-toggle-detail="${key}"]`);
  const panel = $(`#detail-${key}`);
  const open = btn.getAttribute("aria-expanded") !== "true";
  btn.setAttribute("aria-expanded", String(open));
  btn.textContent = open ? "Chiudi esempio" : "Vedi esempio";
  panel.hidden = !open;
}

/* ---------------- JSON ---------------- */

function jsonValue(v) {
  if (Array.isArray(v)) {
    return `<span class="j-punc">[</span>${v.map((x) => jsonValue(x)).join('<span class="j-punc">, </span>')}<span class="j-punc">]</span>`;
  }
  return `<span class="j-str">"${esc(v)}"</span>`;
}

function jsonHTML(obj, keys = Object.keys(obj), { highlight = [], flash = false } = {}) {
  const lines = keys.map((k, i) => {
    const comma = i < keys.length - 1 ? '<span class="j-punc">,</span>' : "";
    const body = `<span class="j-key">"${esc(k)}"</span><span class="j-punc">: </span>${jsonValue(obj[k])}${comma}`;
    if (highlight.includes(k)) {
      return `  <span class="j-line j-line--country${flash ? " j-line--flash" : ""}">${body}</span>`;
    }
    return `  ${body}`;
  });
  return `<span class="j-punc">{</span>\n${lines.join("\n")}\n<span class="j-punc">}</span>`;
}

function renderPayload(flash = false) {
  const h = country().hire;
  const payload = {
    ...COMMON_PAYLOAD,
    full_name: h.full_name,
    role: h.role,
    country: h.country,
    office: h.office,
  };
  $("#payload-code").innerHTML = jsonHTML(payload, PAYLOAD_KEYS, { highlight: COUNTRY_SPECIFIC_KEYS, flash });
}

/* ---------------- Controlli ---------------- */

function renderCountrySelector() {
  $("#country-selector").innerHTML = COUNTRY_ORDER.map((code) => {
    const c = COUNTRIES[code];
    return `<button type="button" class="seg-btn" data-country="${code}" aria-pressed="${code === state.country}">${FLAG[code]}<span>${esc(c.selectorLabel)}</span></button>`;
  }).join("");
}

function syncPressed() {
  document.querySelectorAll("[data-country]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.country === state.country)));
  document.querySelectorAll("[data-scenario]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.scenario === state.scenario)));
}

/* ---------------- Status helpers ---------------- */

function itemStatus(isDone) {
  if (isDone) return "done";
  if (state.exec === "running") return "running";
  return "idle";
}

const STATUS_LABEL = {
  idle: "In attesa di approvazione",
  running: "In esecuzione…",
  done: "Eseguito",
};

const statusHTML = (s) => `<span class="status status--${s}">${STATUS_LABEL[s]}</span>`;

function markerHTML(kind, label) {
  if (kind === "done") return `<span class="marker marker--done">${ICON.check}</span>`;
  if (kind === "blocked") return `<span class="marker marker--blocked">${ICON.cross}</span>`;
  return `<span class="marker marker--${kind}">${label}</span>`;
}

/* ---------------- Core ---------------- */

function coreStepHTML(step, i) {
  const s = itemStatus(state.coreDone.has(step.id));
  return `<li class="core-step" data-core="${step.id}">
    ${markerHTML(s === "done" ? "done" : s === "running" ? "running" : "idle", i + 1)}
    <div>
      <p class="core-step__title">${esc(step.title)}</p>
      <p class="core-step__text">${step.text}</p>
      ${s === "done" ? `<p class="core-step__resolved">${esc(step.resolved(country()))}</p>` : ""}
      ${statusHTML(s)}
    </div>
  </li>`;
}

function renderCore() {
  $("#core-steps").innerHTML = CORE_STEPS.map(coreStepHTML).join("");
}

function updateCoreStep(id) {
  const i = CORE_STEPS.findIndex((s) => s.id === id);
  const el = $(`[data-core="${id}"]`);
  if (el) el.outerHTML = coreStepHTML(CORE_STEPS[i], i);
}

/* ---------------- Country Adapter ---------------- */

function chipsHTML(c) {
  return c.docs
    .map((d) => {
      const missing = d.blocker && isBlocked();
      if (missing) {
        return `<span class="chip chip--missing">${ICON.cross}${esc(d.label)}<span class="chip__tag">Mancante</span></span>`;
      }
      const pop = d.blocker && justReceived ? " chip--received" : "";
      return `<span class="chip chip--ok${pop}">${ICON.check}${esc(d.label)}</span>`;
    })
    .join("");
}

function actionHTML(a, i) {
  const s = itemStatus(state.actionsDone.has(i));
  return `<li class="action${s === "done" ? " action--done" : ""}" data-action-id="${i}">
    <span><span class="action__tool">${esc(a.tool)}</span> ${a.text}</span>
    ${statusHTML(s)}
  </li>`;
}

function gateControlsHTML(c) {
  if (state.exec === "done") {
    return `<div class="done-row">
      <span class="done-badge">${ICON.check}Eseguito · Idempotency Key verificata</span>
      <span class="done-key">${esc(COMMON_PAYLOAD.idempotency_key)}</span>
      <button type="button" class="btn btn--ghost btn--small" data-action="reset">Reset simulazione</button>
    </div>`;
  }
  const blocked = isBlocked();
  const running = state.exec === "running";
  const hint = blocked
    ? `<span class="gate-hint gate-hint--block" id="gate-hint">Risolvi prima il blocco compliance</span>`
    : running
      ? `<span class="gate-hint" id="gate-hint">Esecuzione in corso su Core e Adapter…</span>`
      : `<span class="gate-hint" id="gate-hint">Avvia ${c.actions.length} azioni esterne + ${CORE_STEPS.length} step del Core</span>`;
  return `<div class="gate-actions">
    <button type="button" class="btn btn--primary" data-action="approve" aria-describedby="gate-hint" ${blocked || running ? "disabled" : ""}>Approva e Avvia Onboarding</button>
    ${hint}
  </div>`;
}

function renderAdapter({ quiet = false } = {}) {
  const c = country();
  const blocked = isBlocked();
  const execStarted = state.exec !== "idle";
  const allActionsDone = state.actionsDone.size === c.actions.length;

  const step2Body = blocked
    ? `<div class="blocker" role="alert">
        <p class="blocker__title">${ICON.alert}<span>${esc(c.blockTitle)}</span></p>
        <div class="reminder">
          <p class="reminder__label">Bozza promemoria pronta per il candidato</p>
          <p class="reminder__text" lang="${c.reminderLang}">“${esc(c.reminder)}”</p>
          <div class="reminder__meta">
            <span class="micro">Bozza preparata dall'adapter, inviata solo dal referente.</span>
            <button type="button" class="btn btn--secondary btn--small" data-action="receive">Simula ricezione documento</button>
          </div>
        </div>
      </div>`
    : `<p class="banner banner--ok">${ICON.check}<span>${esc(ADAPTER_STEP_TEXT.gateOk)}</span></p>`;

  const steps = [
    {
      kicker: "Step 1",
      title: "Document Intake Agent",
      badge: '<span class="badge badge--ai">BUILD · AI ISOLATO</span>',
      marker: markerHTML("done"),
      body: `<p class="adapter-step__text">${esc(ADAPTER_STEP_TEXT.intake)}</p>
             <div class="chips" aria-label="Documenti richiesti">${chipsHTML(c)}</div>`,
    },
    {
      kicker: "Step 2",
      title: "Deterministic Compliance Gate",
      badge: blocked
        ? '<span class="badge badge--block">BLOCCO COMPLIANCE</span>'
        : '<span class="badge badge--det">BUILD · DETERMINISTICO</span>',
      marker: markerHTML(blocked ? "blocked" : "done"),
      body: `<p class="rule"><span class="rule__label">regola_${c.code.toLowerCase()} · codice, zero AI</span>${esc(c.rule)}</p>${step2Body}`,
    },
    {
      kicker: "Step 3",
      title: "Human-in-the-Loop Gate",
      badge: '<span class="badge badge--human">HUMAN GATE</span>',
      marker: markerHTML(execStarted ? "done" : blocked ? "idle" : "active", 3),
      body: `<p class="adapter-step__text">${esc(ADAPTER_STEP_TEXT.human)}</p>
        <dl class="summary">
          <div><dt>Neoassunto</dt><dd>${esc(c.hire.full_name)}</dd></div>
          <div><dt>Ruolo</dt><dd>${esc(c.hire.role)}</dd></div>
          <div><dt>Sede</dt><dd>${esc(c.hire.office)}</dd></div>
          <div><dt>Inizio</dt><dd>${esc(COMMON_PAYLOAD.start_date)}</dd></div>
        </dl>
        ${gateControlsHTML(c)}`,
    },
    {
      kicker: "Step 4",
      title: "Contract & Local Handoff",
      badge: '<span class="badge badge--buy">BUY · SAAS API</span>',
      marker: markerHTML(allActionsDone ? "done" : state.exec === "running" ? "running" : "idle", 4),
      body: `<ul class="actions">${c.actions.map(actionHTML).join("")}</ul>`,
    },
  ];

  const focusedAction = document.activeElement?.dataset?.action;

  const adapter = $("#adapter");
  adapter.classList.toggle("quiet", quiet);
  $("#adapter-title").textContent = c.adapterTitle;
  $("#adapter-steps").innerHTML = steps
    .map(
      (s, i) => `<li class="adapter-step" data-step="${i + 1}">
        ${s.marker}
        <div class="adapter-step__body">
          <div class="adapter-step__head">
            <span class="step-kicker">${s.kicker}</span>
            <span class="adapter-step__title">${s.title}</span>
            ${s.badge}
          </div>
          ${s.body}
        </div>
      </li>`
    )
    .join("");

  // Mantieni il focus da tastiera sul controllo equivalente dopo il re-render.
  if (focusedAction) {
    const next =
      $(`[data-action="${focusedAction}"]:not(:disabled)`) ||
      $('[data-action="reset"]') ||
      $('[data-action="approve"]:not(:disabled)');
    next?.focus({ preventScroll: true });
  }
}

function updateAction(i) {
  const el = $(`[data-action-id="${i}"]`);
  if (el) el.outerHTML = actionHTML(country().actions[i], i);
  const allDone = state.actionsDone.size === country().actions.length;
  if (allDone) {
    const marker = $('[data-step="4"] .marker');
    if (marker) marker.outerHTML = markerHTML("done");
  }
}

/* ---------------- Azioni ---------------- */

function clearTimers() {
  timers.forEach(clearTimeout);
  timers = [];
}

function resetExecution() {
  clearTimers();
  state.exec = "idle";
  state.docReceived = false;
  state.coreDone.clear();
  state.actionsDone.clear();
}

function pulseAdapter() {
  const el = $("#adapter");
  el.classList.remove("is-swapping");
  void el.offsetWidth; // riavvia l'animazione
  el.classList.add("is-swapping");
}

function setCountry(code) {
  if (code === state.country && state.exec === "idle" && !state.docReceived) return;
  const changed = code !== state.country;
  state.country = code;
  resetExecution();
  syncPressed();
  renderPayload(changed);
  renderCore();
  renderAdapter();
  pulseAdapter();
}

function setScenario(s) {
  if (s === state.scenario && state.exec === "idle" && !state.docReceived) return;
  state.scenario = s;
  resetExecution();
  syncPressed();
  renderCore();
  renderAdapter();
  pulseAdapter();
}

function receiveDocument() {
  state.docReceived = true;
  justReceived = true;
  renderAdapter();
  justReceived = false;
}

function approve() {
  if (isBlocked() || state.exec !== "idle") return;
  state.exec = "running";
  renderCore();
  renderAdapter({ quiet: true });

  for (const ev of EXECUTION_TIMELINE) {
    timers.push(
      setTimeout(() => {
        if (ev.target === "core") {
          state.coreDone.add(ev.id);
          updateCoreStep(ev.id);
        } else {
          state.actionsDone.add(ev.id);
          updateAction(ev.id);
        }
      }, ev.at)
    );
  }
  timers.push(
    setTimeout(() => {
      state.exec = "done";
      CORE_STEPS.forEach((s) => state.coreDone.add(s.id));
      country().actions.forEach((_, i) => state.actionsDone.add(i));
      renderCore();
      renderAdapter({ quiet: true });
    }, EXECUTION_TOTAL_MS)
  );
}

function resetSimulation() {
  resetExecution();
  renderCore();
  renderAdapter();
  $('[data-action="approve"]')?.focus({ preventScroll: true });
}

/* ---------------- Eventi ---------------- */

function bindEvents() {
  $("#country-selector").addEventListener("click", (e) => {
    const b = e.target.closest("[data-country]");
    if (b) setCountry(b.dataset.country);
  });

  $("#scenario-selector").addEventListener("click", (e) => {
    const b = e.target.closest("[data-scenario]");
    if (b) setScenario(b.dataset.scenario);
  });

  $("#adapter").addEventListener("click", (e) => {
    const b = e.target.closest("[data-action]");
    if (!b || b.disabled) return;
    if (b.dataset.action === "receive") receiveDocument();
    if (b.dataset.action === "approve") approve();
    if (b.dataset.action === "reset") resetSimulation();
  });

  // Card della selezione: click sulla card o sul bottone.
  document.querySelectorAll("[data-detail]").forEach((card) => {
    card.addEventListener("click", (e) => {
      if (e.target.closest(".card__detail")) return;
      toggleDetail(card.dataset.detail);
    });
  });

  const jsonBtn = $("#toggle-json");
  jsonBtn.addEventListener("click", () => {
    const open = jsonBtn.getAttribute("aria-expanded") !== "true";
    jsonBtn.setAttribute("aria-expanded", String(open));
    jsonBtn.textContent = open ? "Nascondi JSON" : "Ispeziona JSON";
    $("#payload-panel").hidden = !open;
  });

  const fourthBtn = $("#fourth-country");
  const fourthNote = $("#fourth-note");
  const setFourth = (open) => {
    fourthBtn.setAttribute("aria-expanded", String(open));
    fourthNote.hidden = !open;
  };
  fourthBtn.addEventListener("click", () => setFourth(fourthNote.hidden));
  $("#fourth-close").addEventListener("click", () => {
    setFourth(false);
    fourthBtn.focus();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !fourthNote.hidden) {
      setFourth(false);
      fourthBtn.focus();
    }
  });
}

/* ---------------- Init ---------------- */

function init() {
  $("#fourth-note-text").textContent = FOURTH_COUNTRY_NOTE;
  renderUpstreamDetails();
  renderCountrySelector();
  renderPayload();
  renderCore();
  renderAdapter();
  bindEvents();
}

init();
