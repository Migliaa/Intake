import {
  COMMON_PAYLOAD,
  PAYLOAD_KEYS,
  COUNTRY_SPECIFIC_KEYS,
  COUNTRY_ORDER,
  COUNTRIES,
  CORE_STEPS,
  SELECTION_NODES,
  BADGES,
  WHY_CARDS,
  DRAWER,
  EXECUTION_TIMELINE,
  EXECUTION_TOTAL_MS,
} from "./data.js";

/* ================= Stato ================= */

const state = {
  country: "IT",
  scenario: "happy", // "happy" | "blocker"
  docReceived: false,
  exec: "idle", // "idle" | "running" | "done"
  coreDone: new Set(),
  actionsDone: new Set(),
  drawer: null, // chiave del nodo aperto, es. "compliance" o "core:m365"
};
let timers = [];
let justReceived = false;
let lastTrigger = null;

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const country = () => COUNTRIES[state.country];
const isBlocked = () => state.scenario === "blocker" && !state.docReceived;

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const badge = (key) => {
  const b = BADGES[key];
  return `<span class="badge badge--${b.cls}">${b.label}</span>`;
};

/* ================= Icone ================= */

const ARROW_DOWN = '<svg viewBox="0 0 10 18" aria-hidden="true"><path d="M5 0v13" stroke="currentColor" stroke-width="1.5"/><path d="M1 12l4 5 4-5z" fill="currentColor"/></svg>';
const ARROW_RIGHT = '<svg viewBox="0 0 18 10" aria-hidden="true"><path d="M0 5h13" stroke="currentColor" stroke-width="1.5"/><path d="M12 1l5 4-5 4z" fill="currentColor"/></svg>';
const arrowRight = `<span class="right" aria-hidden="true">${ARROW_RIGHT}</span>`;

const FLAG = {
  IT: '<svg class="flag" viewBox="0 0 3 2" aria-hidden="true"><rect width="1" height="2" fill="#009246"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#CE2B37"/></svg>',
  ES: '<svg class="flag" viewBox="0 0 3 2" aria-hidden="true"><rect width="3" height="2" fill="#AA151B"/><rect y=".5" width="3" height="1" fill="#F1BF00"/></svg>',
  UK: '<svg class="flag" viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><clipPath id="uk-t"><path d="M30,15h30v15zv15h-30zh-30v-15zv-15h30z"/></clipPath><rect width="60" height="30" fill="#012169"/><path d="M0,0L60,30M60,0L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0L60,30M60,0L0,30" clip-path="url(#uk-t)" stroke="#C8102E" stroke-width="4"/><path d="M30,0v30M0,15h60" stroke="#fff" stroke-width="10"/><path d="M30,0v30M0,15h60" stroke="#C8102E" stroke-width="6"/></svg>',
};

/* ================= Helper di stato ================= */

const STATUS_LABEL = { idle: "In attesa", running: "In corso…", done: "✓ Eseguito" };

function itemStatus(isDone) {
  if (isDone) return "done";
  return state.exec === "running" ? "running" : "idle";
}
const st = (s, label = STATUS_LABEL[s]) => `<span class="st st--${s}">${label}</span>`;

function nodeHTML({ open, label, cls = "", inner }) {
  return `<div class="node ${cls}" data-node="${open}">
    <button type="button" class="node__hit" data-open="${open}" aria-label="Apri dettagli: ${esc(label)}"></button>
    ${inner}
  </div>`;
}

/* ================= Render: top bar ================= */

function renderControls() {
  $("#country-selector").innerHTML =
    COUNTRY_ORDER.map(
      (code) =>
        `<button type="button" class="seg-btn" data-country="${code}" aria-pressed="${code === state.country}" aria-label="${esc(COUNTRIES[code].adapterTitle.replace("Modulo paese · ", ""))}">${FLAG[code]}${code}</button>`
    ).join("") +
    `<button type="button" class="seg-btn seg-btn--add" data-open="fourth" aria-expanded="false" aria-label="Aggiungere un quarto paese">+ 4°</button>`;
}

function syncControls() {
  $$("[data-country]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.country === state.country)));
  $$("[data-scenario]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.scenario === state.scenario)));
  $(".seg-btn--add").setAttribute("aria-expanded", String(state.drawer === "fourth"));
  $("#reset-btn").hidden = state.exec !== "done";
}

/* ================= Render: canvas ================= */

function renderSelection() {
  $("#selection-nodes").innerHTML = SELECTION_NODES.map(
    (n, i) =>
      (i ? `<span class="down" aria-hidden="true">${ARROW_DOWN}</span>` : "") +
      nodeHTML({
        open: n.id,
        label: n.title,
        inner: `${badge(n.badge)}<p class="node__title">${esc(n.title)}</p><p class="node__line">${esc(n.line)}</p>`,
      })
  ).join("");
}

function renderPayloadChip(flash = false) {
  const chip = $("#payload-chip");
  chip.textContent = `{ ${country().code} · ${country().hire.office} }`;
  if (flash) {
    chip.classList.remove("flash");
    void chip.offsetWidth;
    chip.classList.add("flash");
  }
}

function renderCore() {
  $("#core-nodes").innerHTML = CORE_STEPS.map((s, i) => {
    const status = itemStatus(state.coreDone.has(s.id));
    return (
      (i ? arrowRight : "") +
      nodeHTML({
        open: `core:${s.id}`,
        label: s.title,
        cls: status === "done" ? "node--done" : "",
        inner: `<p class="node__title">${esc(s.title)}</p>
          <p class="node__line${s.mono ? " mono" : ""}">${esc(s.line)}</p>
          <div class="foot">${st(status)}</div>`,
      })
    );
  }).join("");
}

function renderAdapter() {
  const c = country();
  const blocked = isBlocked();
  const running = state.exec === "running";
  const done = state.exec === "done";

  $("#adapter-title").textContent = c.adapterTitle;
  $("#adapter-hire").textContent = c.hire.short;

  const chips = c.docs
    .map((d) => {
      if (d.blocker && blocked) return `<span class="chip chip--missing" title="${esc(d.label)} mancante">${esc(d.short)} ✕</span>`;
      const pop = d.blocker && justReceived ? " chip--received" : "";
      return `<span class="chip chip--ok${pop}" title="${esc(d.label)}">${esc(d.short)} ✓</span>`;
    })
    .join("");

  const intake = nodeHTML({
    open: "intake",
    label: "Intake AI",
    inner: `<div class="node__top"><span class="node__num">1</span>${badge("aiRead")}</div>
      <p class="node__title">Intake AI</p>
      <p class="node__line">PDF/Foto → JSON · sola lettura</p>
      <div class="chips">${chips}</div>`,
  });

  const compliance = nodeHTML({
    open: "compliance",
    label: "Compliance",
    cls: blocked ? "node--blocked" : "node--done",
    inner: `<div class="node__top"><span class="node__num">2</span>${badge(blocked ? "block" : "code")}</div>
      <p class="node__title">Compliance</p>
      <p class="node__rule">${esc(c.checkShort)}</p>
      <div class="foot">${
        blocked
          ? `${st("block", "✕ Bloccato")}<button type="button" class="btn btn--danger inline-action" data-action="receive">Risolvi</button>`
          : st("done", "✓ Regole locali OK")
      }</div>`,
  });

  const gateFoot = done
    ? st("done", "✓ Eseguito · key verificata")
    : `<button type="button" class="btn btn--primary btn--block" data-action="approve" ${blocked || running ? "disabled" : ""} ${blocked ? 'title="Risolvi prima il blocco compliance"' : ""}>${running ? "In esecuzione…" : "Approva e Avvia"}</button>`;

  const gate = nodeHTML({
    open: "gate",
    label: "Human Gate",
    cls: done ? "node--done" : "",
    inner: `<div class="node__top"><span class="node__num">3</span>${badge("human")}</div>
      <p class="node__title">Human Gate</p>
      <p class="node__line">Sblocca contratti, archivio e account</p>
      <div class="foot">${gateFoot}</div>`,
  });

  const allActionsDone = state.actionsDone.size === c.actions.length;
  const handoff = nodeHTML({
    open: "handoff",
    label: "Handoff",
    cls: allActionsDone ? "node--done" : "",
    inner: `<div class="node__top"><span class="node__num">4</span>${badge("saasApi")}</div>
      <p class="node__title">Handoff</p>
      <ul class="mini-list">${c.actions
        .map((a, i) => `<li><span class="mini-list__label">${esc(a.short)}</span>${st(itemStatus(state.actionsDone.has(i)))}</li>`)
        .join("")}</ul>`,
  });

  $("#adapter-nodes").innerHTML = [intake, compliance, gate, handoff].join(arrowRight);
}

function renderWhy() {
  $("#why-grid").innerHTML = WHY_CARDS.map(
    (w) => `<article class="why-card"><h3>${esc(w.title)}</h3><p>${esc(w.text)}</p></article>`
  ).join("");
}

/* ================= Frecce SVG tra le colonne ================= */

function drawWires() {
  const svg = $("#wires");
  if (getComputedStyle(svg).display === "none") return;
  const base = $("#canvas").getBoundingClientRect();
  const r = (el) => {
    const b = el.getBoundingClientRect();
    return { l: b.left - base.left, r: b.right - base.left, t: b.top - base.top, b: b.bottom - base.top, cy: b.top - base.top + b.height / 2 };
  };
  const sel = r($(".col--select"));
  const iface = r($("#payload-node"));
  const core = r($("#core-lane"));
  const adapter = r($("#adapter-lane"));

  const curve = (x1, y1, x2, y2) => {
    const dx = Math.max(12, (x2 - x1) / 2);
    return `<path d="M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2 - 6},${y2}"/>
      <path class="wire-head" d="M${x2 - 7},${y2 - 4} L${x2},${y2} L${x2 - 7},${y2 + 4} Z"/>`;
  };
  const y = (a, b) => Math.max(b.t + 12, Math.min(b.b - 12, a));

  svg.setAttribute("viewBox", `0 0 ${base.width} ${base.height}`);
  svg.innerHTML =
    curve(sel.r, y(iface.cy, sel), iface.l, iface.cy) +
    curve(iface.r, iface.cy - 10, core.l, core.cy) +
    curve(iface.r, iface.cy + 10, adapter.l, adapter.cy);
}

/* ================= Drawer ================= */

function jsonHTML(obj, keys = Object.keys(obj), highlight = []) {
  const val = (v) =>
    Array.isArray(v)
      ? `<span class="j-punc">[</span>${v.map(val).join('<span class="j-punc">, </span>')}<span class="j-punc">]</span>`
      : `<span class="j-str">"${esc(v)}"</span>`;
  const lines = keys.map((k, i) => {
    const comma = i < keys.length - 1 ? '<span class="j-punc">,</span>' : "";
    const body = `<span class="j-key">"${esc(k)}"</span><span class="j-punc">: </span>${val(obj[k])}${comma}`;
    return `  ${highlight.includes(k) ? `<span class="j-hl">${body}</span>` : body}`;
  });
  return `<span class="j-punc">{</span>\n${lines.join("\n")}\n<span class="j-punc">}</span>`;
}

function payloadObject() {
  const h = country().hire;
  return { ...COMMON_PAYLOAD, full_name: h.full_name, role: h.role, country: h.country, office: h.office };
}

const sec = (title, html) => `<section class="d-sec"><h3>${title}</h3>${html}</section>`;
const why = (text) => `<section class="d-sec d-why"><h3>Perché questa scelta</h3><p>${esc(text)}</p></section>`;

function callsHTML(items, focusIdx = -1) {
  return `<ul class="d-calls">${items
    .map(
      (it, i) => `<li class="d-call${it.status === "done" ? " d-call--done" : ""}${i === focusIdx ? " is-focus" : ""}">
        <div class="d-call__top"><span class="d-call__title">${esc(it.title)}</span>${st(it.status)}</div>
        <span class="d-call__text">${esc(it.text)}</span>
        <span class="d-call__api">${esc(it.api)}</span>
        ${it.note ? `<span class="d-call__note">${esc(it.note)}</span>` : ""}
      </li>`
    )
    .join("")}</ul>
    <p class="d-hint">Ogni chiamata porta l'header <span class="mono">Idempotency-Key: ${esc(COMMON_PAYLOAD.idempotency_key)}</span>.</p>`;
}

function approveBlock() {
  if (state.exec === "done") {
    return `<p class="d-ok">✓ Eseguito · Idempotency Key verificata<br><span class="mono">${esc(COMMON_PAYLOAD.idempotency_key)}</span></p>`;
  }
  const blocked = isBlocked();
  return `<button type="button" class="btn btn--primary btn--block" data-action="approve" ${blocked || state.exec === "running" ? "disabled" : ""}>${state.exec === "running" ? "In esecuzione…" : "Approva e Avvia Onboarding"}</button>
    ${blocked ? '<p class="d-hint d-hint--err">Risolvi prima il blocco compliance.</p>' : ""}`;
}

function drawerContent(key) {
  const c = country();
  const [id, focus] = key.split(":");
  const d = DRAWER[id];
  let body = sec("Cosa fa", `<p>${esc(d.what)}</p>`);

  switch (id) {
    case "huniverse": {
      const e = d.example;
      body += sec("Cosa gestisce in un unico posto", `<ul class="d-list">${d.manages.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>`);
      body += sec(
        e.caption,
        `<div class="d-card">
          <div class="d-scores">${e.scores
            .map((s) => `<div class="d-score d-score--${s.tone}"><span>${esc(s.label)}</span><strong>${esc(s.value)}</strong></div>`)
            .join("")}</div>
          <div><p class="d-k">Evidenza nel CV</p><p class="d-v">${esc(e.evidence)}</p></div>
          <div><p class="d-k">Da verificare</p><p class="d-v">${esc(e.gap)}</p></div>
          <div><p class="d-k">Domande suggerite per la call</p><ol class="d-ol">${e.questions.map((q) => `<li>${esc(q)}</li>`).join("")}</ol></div>
        </div>`
      );
      break;
    }
    case "wispr":
      body += sec(
        "Come si configura per posizione",
        `<div class="d-config">${d.config
          .map(([role, flow]) => `<div class="d-config__row"><span class="d-config__role">${esc(role)}</span><span>${esc(flow)}</span></div>`)
          .join("")}</div><p class="d-hint">${esc(d.configNote)}</p>`
      );
      body += sec(
        "Nota vocale → Hiring Brief",
        `<p class="d-quote">${esc(d.voice)}</p><p class="d-arrow" aria-hidden="true">↓</p><pre class="code">${jsonHTML(d.brief)}</pre>`
      );
      body += sec("Automazione AI &amp; Eval/Observability", `<p>${esc(d.eval)}</p>`);
      break;
    case "offer":
      body += sec("Passaggio", `<dl class="d-facts">${d.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`);
      break;
    case "payload":
      body += sec(
        `JSON live · ${esc(c.code)}`,
        `<pre class="code">${jsonHTML(payloadObject(), PAYLOAD_KEYS, COUNTRY_SPECIFIC_KEYS)}</pre><p class="d-hint">Evidenziati i campi che cambiano con il paese.</p>`
      );
      body += sec("idempotency_key", `<p>${esc(d.idempotency)}</p>`);
      break;
    case "core":
      body += sec(
        "Chiamate API eseguite dopo l'approvazione",
        callsHTML(
          CORE_STEPS.map((s) => ({ title: s.title, text: s.detail, api: s.call(c), note: s.note, status: itemStatus(state.coreDone.has(s.id)) })),
          CORE_STEPS.findIndex((s) => s.id === focus)
        )
      );
      break;
    case "intake":
      body += sec(
        "Permessi",
        `<div class="d-perm">
          <div class="yes"><p class="d-k">Può</p><ul>${d.can.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
          <div class="no"><p class="d-k">Non può</p><ul>${d.cannot.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
        </div>`
      );
      body += sec(
        `Documenti richiesti · ${esc(c.code)}`,
        `<ul class="d-docs">${c.docs
          .map((doc) => {
            const missing = doc.blocker && isBlocked();
            return `<li><span>${esc(doc.label)}${doc.blocker ? ' <span class="d-k">· bloccante</span>' : ""}</span>${
              missing ? '<span class="chip chip--missing">✕ Mancante</span>' : '<span class="chip chip--ok">✓ Letto</span>'
            }</li>`;
          })
          .join("")}</ul>`
      );
      break;
    case "compliance":
      body += sec(
        `Regola deterministica · ${esc(c.code)}`,
        `<p class="d-rule"><span class="mono">regola_${c.code.toLowerCase()} · codice, zero AI</span>${esc(c.rule)}</p>`
      );
      body += sec(
        "Esito",
        isBlocked()
          ? `<div class="d-block">
              <p class="d-block__title">${esc(c.blockTitle)}</p>
              <div class="d-block__body">
                <p class="d-k">Bozza promemoria pronta per il candidato</p>
                <p class="d-mail" lang="${c.reminderLang}">“${esc(c.reminder)}”</p>
                <button type="button" class="btn btn--ghost btn--block" data-action="receive">Simula ricezione documento</button>
              </div>
            </div>`
          : `<p class="d-ok">✓ ${esc(d.ok)}</p>`
      );
      break;
    case "gate":
      body += sec(
        "Riepilogo da confermare",
        `<dl class="d-summary">
          <div><dt>Neoassunto</dt><dd>${esc(c.hire.full_name)}</dd></div>
          <div><dt>Ruolo</dt><dd>${esc(c.hire.role)}</dd></div>
          <div><dt>Sede</dt><dd>${esc(c.hire.office)}</dd></div>
          <div><dt>Inizio</dt><dd>${esc(COMMON_PAYLOAD.start_date)}</dd></div>
        </dl>`
      );
      body += sec(
        "Al click parte",
        `<ol class="d-steps">${[...c.actions.map((a) => a.tool), ...CORE_STEPS.map((s) => `Core · ${s.title}`)]
          .map((x) => `<li>${esc(x)}</li>`)
          .join("")}</ol>`
      );
      body += `<div>${approveBlock()}</div>`;
      break;
    case "handoff":
      body += sec(
        `Chiamate API · ${esc(c.code)}`,
        callsHTML(c.actions.map((a, i) => ({ title: a.tool, text: a.text, api: a.call, status: itemStatus(state.actionsDone.has(i)) })))
      );
      break;
    case "fourth":
      body += sec("Le 4 regole locali di un nuovo adapter", `<ol class="d-steps">${d.rules.map((r) => `<li>${esc(r)}</li>`).join("")}</ol>`);
      body += sec("Non cambiano", `<p>${esc(d.unchanged)}</p>`);
      break;
  }
  // Per l'Intake la sezione Eval va in fondo, dopo la motivazione.
  const tail = id === "intake" ? sec("Eval &amp; Observability", `<p>${esc(d.eval)}</p>`) : "";
  return { badge: badge(d.badge), title: d.title, body: body + why(d.why) + tail };
}

function renderDrawer() {
  if (!state.drawer) return;
  const { badge: b, title, body } = drawerContent(state.drawer);
  $("#drawer-badge").innerHTML = b;
  $("#drawer-title").textContent = title;
  $("#drawer-body").innerHTML = body;
}

function syncSelected() {
  $$(".node").forEach((n) => n.classList.toggle("is-selected", n.dataset.node === state.drawer));
}

function openDrawer(key, trigger) {
  const switching = state.drawer !== null;
  state.drawer = key;
  lastTrigger = trigger || null;
  renderDrawer();
  const drawer = $("#drawer");
  drawer.inert = false;
  drawer.classList.add("is-open");
  syncSelected();
  syncControls();
  if (!switching) $("#drawer-close").focus({ preventScroll: true });
  $("#drawer-body").scrollTop = 0;
}

function closeDrawer() {
  if (!state.drawer) return;
  state.drawer = null;
  const drawer = $("#drawer");
  drawer.classList.remove("is-open");
  drawer.inert = true;
  syncSelected();
  syncControls();
  if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus({ preventScroll: true });
}

/* ================= Render globale ================= */

function renderAll() {
  // Ripristina il focus da tastiera dopo il re-render dei nodi.
  const a = document.activeElement;
  const focusKey = a?.dataset?.action ? `[data-action="${a.dataset.action}"]` : a?.dataset?.open ? `[data-open="${a.dataset.open}"]` : null;
  const focusInDrawer = a && $("#drawer").contains(a);

  renderCore();
  renderAdapter();
  renderDrawer();
  syncControls();
  syncSelected();

  if (focusKey && !document.activeElement?.isConnected) {
    const scope = focusInDrawer ? $("#drawer") : document;
    const next = $(`${focusKey}:not(:disabled)`, scope) || (focusInDrawer ? $("#drawer-close") : null);
    next?.focus({ preventScroll: true });
  }
}

/* ================= Azioni ================= */

function resetExecution() {
  timers.forEach(clearTimeout);
  timers = [];
  state.exec = "idle";
  state.docReceived = false;
  state.coreDone.clear();
  state.actionsDone.clear();
}

function pulseAdapter() {
  const lane = $("#adapter-lane");
  lane.classList.remove("is-swapping");
  void lane.offsetWidth;
  lane.classList.add("is-swapping");
}

function setCountry(code) {
  if (code === state.country) return;
  state.country = code;
  resetExecution();
  renderPayloadChip(true);
  renderAll();
  pulseAdapter();
}

function setScenario(s) {
  if (s === state.scenario) return;
  state.scenario = s;
  resetExecution();
  renderAll();
  pulseAdapter();
}

function receiveDocument() {
  if (!isBlocked()) return;
  state.docReceived = true;
  justReceived = true;
  renderAll();
  justReceived = false;
}

function approve() {
  if (isBlocked() || state.exec !== "idle") return;
  state.exec = "running";
  renderAll();
  for (const ev of EXECUTION_TIMELINE) {
    timers.push(
      setTimeout(() => {
        (ev.target === "core" ? state.coreDone : state.actionsDone).add(ev.id);
        renderAll();
      }, ev.at)
    );
  }
  timers.push(
    setTimeout(() => {
      state.exec = "done";
      renderAll();
    }, EXECUTION_TOTAL_MS)
  );
}

function reset() {
  resetExecution();
  renderAll();
  $('[data-action="approve"]')?.focus({ preventScroll: true });
}

/* ================= Eventi ================= */

function bindEvents() {
  document.addEventListener("click", (e) => {
    const t = e.target;

    const countryBtn = t.closest("[data-country]");
    if (countryBtn) return setCountry(countryBtn.dataset.country);

    const scenarioBtn = t.closest("[data-scenario]");
    if (scenarioBtn) return setScenario(scenarioBtn.dataset.scenario);

    const action = t.closest("[data-action]");
    if (action) {
      if (action.disabled) return;
      if (action.dataset.action === "receive") receiveDocument();
      if (action.dataset.action === "approve") approve();
      return;
    }

    const opener = t.closest("[data-open]");
    if (opener) {
      const key = opener.dataset.open;
      if (state.drawer === key) return closeDrawer();
      return openDrawer(key, opener);
    }

    if (t.closest("#drawer-close")) return closeDrawer();

    // Clic fuori dal drawer (ma non sui controlli della top bar): chiudi.
    if (state.drawer && !t.closest("#drawer") && !t.closest(".topbar")) closeDrawer();
  });

  $("#reset-btn").addEventListener("click", reset);

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!$("#intro").hidden) return closeIntro();
    if (state.drawer) closeDrawer();
  });

  const intro = $("#intro");
  $("#intro-open").addEventListener("click", (e) => {
    e.stopPropagation();
    openIntro(e.currentTarget);
  });
  intro.addEventListener("click", (e) => {
    e.stopPropagation(); // non deve chiudere il drawer
    if (e.target === intro || e.target.closest("[data-intro-close]")) closeIntro();
  });
  // Tab resta dentro la scheda finché è aperta.
  intro.addEventListener("keydown", (e) => {
    if (e.key !== "Tab") return;
    const f = $$("button", intro);
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  $("#adapter-lane").addEventListener("animationend", (e) => {
    if (e.animationName === "lane-pulse") e.currentTarget.classList.remove("is-swapping");
  });

  const ro = new ResizeObserver(() => drawWires());
  ro.observe($("#canvas"));
  ["#payload-node", "#core-lane", "#adapter-lane"].forEach((s) => ro.observe($(s)));
  document.fonts?.ready.then(drawWires);
}

/* ================= Scheda di benvenuto ================= */

const INTRO_KEY = "af_intro_seen";
let introTrigger = null;

function introSeen() {
  try { return sessionStorage.getItem(INTRO_KEY) === "1"; } catch { return false; }
}

function openIntro(trigger = null) {
  introTrigger = trigger;
  $("#intro").hidden = false;
  $(".intro__cta").focus({ preventScroll: true });
}

function closeIntro() {
  $("#intro").hidden = true;
  try { sessionStorage.setItem(INTRO_KEY, "1"); } catch { /* storage non disponibile */ }
  (introTrigger && document.contains(introTrigger) ? introTrigger : document.body).focus?.({ preventScroll: true });
  introTrigger = null;
}

/* ================= Init ================= */

function init() {
  renderControls();
  renderSelection();
  renderPayloadChip();
  renderWhy();
  renderAll();
  bindEvents();
  drawWires();
  if (!introSeen()) openIntro();
}

init();
