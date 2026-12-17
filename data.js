// Tutti i contenuti della demo. app.js legge solo da qui:
// aggiungere un paese significa aggiungere un oggetto a COUNTRIES.

export const COMMON_PAYLOAD = {
  hire_id: "AF-2026-042",
  department: "Operations",
  start_date: "2027-02-01",
  contract_type: "Full-time",
  idempotency_key: "onb_AF-2026-042_v1",
};

export const PAYLOAD_KEYS = [
  "hire_id", "full_name", "role", "department", "country",
  "office", "start_date", "contract_type", "idempotency_key",
];

// Campi che cambiano con il paese: evidenziati nel JSON.
export const COUNTRY_SPECIFIC_KEYS = ["full_name", "role", "country", "office"];

export const COUNTRY_ORDER = ["IT", "UK", "ES"];

export const COUNTRIES = {
  IT: {
    code: "IT",
    adapterTitle: "Country Adapter · Italia (Milano)",
    hire: {
      full_name: "Elena Rossi",
      short: "Elena Rossi · Event Ops",
      folder_name: "Elena-Rossi",
      country: "IT",
      office: "Milano",
      role: "Event Operations Specialist",
    },
    docs: [
      { short: "CI", label: "Carta d'identità" },
      { short: "CF", label: "Codice Fiscale", blocker: true },
      { short: "IBAN", label: "IBAN SEPA" },
    ],
    rule: "Controllo formale Codice Fiscale, formato IBAN e validità documento d'identità.",
    blockTitle: "Flusso bloccato: Codice Fiscale mancante o non valido",
    reminder:
      "Ciao Elena, per preparare il contratto e la comunicazione UNILAV ci manca ancora il tuo Codice Fiscale. Puoi caricarlo da questo link sicuro?",
    reminderLang: "it",
    actions: [
      {
        short: "Yousign · CCNL",
        tool: "Firma digitale (Yousign / DocuSign)",
        text: "Invio lettera di assunzione + NDA (CCNL).",
        call: "POST yousign /signature_requests",
      },
      {
        short: "Jet HR · UNILAV",
        tool: "Payroll & Burocrazia (Jet HR / Consulente del Lavoro)",
        text: "Invio pacchetto documenti pronto per comunicazione UNILAV entro il giorno precedente l'inizio.",
        call: "POST jethr /employees",
      },
    ],
  },
  UK: {
    code: "UK",
    adapterTitle: "Country Adapter · UK (Londra)",
    hire: {
      full_name: "Oliver Grant",
      short: "Oliver Grant · AE",
      folder_name: "Oliver-Grant",
      country: "UK",
      office: "London",
      role: "Account Executive",
    },
    docs: [
      { short: "Pass", label: "Passaporto" },
      { short: "RTW", label: "Right-to-Work Share Code", blocker: true },
      { short: "NIN", label: "NIN" },
      { short: "P45", label: "P45 / Starter Checklist" },
    ],
    rule: "Verifica presenza Right-to-Work Share Code (obbligatorio per legge prima del Day-1) e NIN.",
    blockTitle: "Flusso bloccato: Right-to-Work Share Code mancante",
    reminder:
      "Hi Oliver, before we can issue your UK contract we need your Right-to-Work share code (required prior to Day 1). Could you upload it via this secure link?",
    reminderLang: "en",
    actions: [
      {
        short: "Yousign · UK Contract",
        tool: "Firma digitale (Yousign / DocuSign)",
        text: "Invio UK Employment Agreement + NDA.",
        call: "POST yousign /signature_requests",
      },
      {
        short: "Deel · PAYE",
        tool: "Payroll UK (Deel / Payroll locale)",
        text: "Invio dati per PAYE e pension auto-enrolment.",
        call: "POST deel /people",
      },
    ],
  },
  ES: {
    code: "ES",
    adapterTitle: "Country Adapter · Spagna (Barcellona)",
    hire: {
      full_name: "Lucía Navarro",
      short: "Lucía Navarro · Producer",
      folder_name: "Lucia-Navarro",
      country: "ES",
      office: "Barcelona",
      role: "Event Producer",
    },
    docs: [
      { short: "NIE", label: "DNI / NIE" },
      { short: "NUSS", label: "Numero Seguridad Social (NUSS)", blocker: true },
      { short: "IBAN", label: "IBAN SEPA" },
    ],
    rule: "Verifica presenza NIE e numero Seguridad Social (NUSS), bloccanti per l'Alta lavorativa.",
    blockTitle: "Flusso bloccato: Numero Seguridad Social (NUSS) mancante",
    reminder:
      "Hola Lucía, para tramitar el contrato y el Alta en la Seguridad Social nos falta tu número NUSS. ¿Puedes subirlo en este enlace seguro?",
    reminderLang: "es",
    actions: [
      {
        short: "Yousign · Contrato",
        tool: "Firma digitale (Yousign / DocuSign)",
        text: "Invio Contrato de trabajo + NDA.",
        call: "POST yousign /signature_requests",
      },
      {
        short: "Gestoría · Alta SS",
        tool: "Gestoría locale",
        text: "Invio pacchetto pronto per Alta Seguridad Social e registrazione SEPE.",
        call: "POST gestoria /altas",
      },
    ],
  },
};

export const CORE_STEPS = [
  {
    id: "onedrive",
    title: "OneDrive",
    line: "/People/{Country}/2027/{Nome}",
    mono: true,
    detail: "Crea la cartella del neoassunto e imposta i permessi.",
    call: (c) => `POST graph /drives/people/root:/People/${c.code}/2027/${c.hire.folder_name}`,
  },
  {
    id: "m365",
    title: "M365 + Slack",
    line: "Account e canali team",
    detail: "Provisioning Microsoft 365 e invito su Slack nei canali del team.",
    call: (c) => `POST graph /users · POST slack conversations.invite #ops-${c.hire.office.toLowerCase()}`,
  },
  {
    id: "day1",
    title: "Day-1 Pack",
    line: "Welcome kit e call",
    detail: "Invio Welcome Pack e blocco in calendario delle call di onboarding.",
    call: () => "POST graph /sendMail · POST graph /events ×3",
  },
];

export const SELECTION_NODES = [
  { id: "huniverse", title: "Huniverse", badge: "buy", line: "Fit tecnico + team fit · AI Act" },
  { id: "wispr", title: "Colloqui + Wispr Flow", badge: "ai", line: "Note vocali → Hiring Brief" },
  { id: "offer", title: "Decisione Offerta", badge: "human", line: "Approvazione FA / CEO" },
];

// Etichette dei micro-badge sul canvas e nel drawer.
export const BADGES = {
  buy: { cls: "buy", label: "BUY" },
  buySaas: { cls: "buy", label: "BUY · SAAS" },
  saasApi: { cls: "buy", label: "SAAS API" },
  ai: { cls: "ai", label: "AI" },
  aiIsolated: { cls: "ai", label: "BUILD · AI ISOLATO" },
  aiRead: { cls: "ai", label: "AI · READ-ONLY" },
  det: { cls: "det", label: "DETERMINISTICO" },
  code: { cls: "det", label: "CODICE" },
  human: { cls: "human", label: "HUMAN" },
  humanGate: { cls: "human", label: "HUMAN GATE" },
  block: { cls: "block", label: "BLOCCO COMPLIANCE" },
  module: { cls: "module", label: "MODULO INTERCAMBIABILE" },
  iface: { cls: "iface", label: "SINGLE INTERFACE" },
};

export const WHY_CARDS = [
  {
    title: "Perché Huniverse (Buy, non Build)",
    text: "In Europa il recruiting AI rientra nell'AI Act ad alto rischio. Comprare Huniverse dà subito doppia lettura (tecnica + team fit), domande mirate e calcolo deterministico compliant senza rischi legali.",
  },
  {
    title: "Perché Wispr Flow + Structured Output",
    text: "In una startup veloce nessuno compila scorecard lunghe. Dettare 60 secondi a voce e ottenere un brief strutturato elimina l'attrito lasciando la decisione ai founder.",
  },
  {
    title: "Perché Single Interface + Country Adapter",
    text: "Workday costa troppo per 20–80 persone; costruire tutto da zero crea debito operativo. Disaccoppiare selezione e onboarding dietro un unico JSON permette di aprire un 4° paese aggiungendo solo il suo adapter.",
  },
];

// Testi del drawer. I contenuti dinamici (JSON, documenti, stati) li costruisce app.js.
export const DRAWER = {
  huniverse: {
    badge: "buySaas",
    title: "Huniverse · Screening & Team Fit",
    what: "Legge ogni candidatura su due assi: Fit Tecnico, con le evidenze reali nel CV e le lacune da verificare, e Fit Culturale sulla mappa del team. Prepara le domande per il colloquio e non scarta nessuno in automatico.",
    example: {
      caption: "Scheda di esempio",
      scores: [
        { label: "Fit Tecnico", value: "Alto", tone: "ok" },
        { label: "Fit Team", value: "Medio", tone: "warn" },
      ],
      evidence: "Logistica di 3 eventi aziendali da oltre 400 partecipanti, gestione fornitori e budget.",
      gap: "Nessuna esperienza documentata con fornitori fuori dal proprio paese.",
      questions: [
        "Raccontami di un fornitore che ha mancato una consegna il giorno prima dell'evento.",
        "Come organizzeresti un evento a Londra senza fornitori già noti?",
      ],
    },
    why: "Il recruiting AI è ad alto rischio per l'AI Act: comprarlo già conforme costa meno che costruirlo e mantenerlo in casa.",
  },
  wispr: {
    badge: "aiIsolated",
    title: "Colloqui + Wispr Flow",
    what: "Dopo la call l'intervistatore detta 60 secondi di note a caldo con Wispr Flow. Un micro-step AI le trasforma in un Hiring Brief strutturato con punti forti, rischi ed esito proposto.",
    voice: "«Molto solida sui fornitori, ha gestito da sola un cambio location a due giorni dall'evento. Inglese buono. Unico dubbio: mai lavorato su eventi all'estero. Io andrei avanti con l'offerta.»",
    brief: {
      candidate_ref: "cand_1187",
      strengths: ["Gestione fornitori sotto pressione", "Autonomia operativa"],
      risks: ["Nessun evento internazionale"],
      suggested_outcome: "advance_to_offer",
      decision: "pending_human",
    },
    why: "Nessuno compila scorecard lunghe in una startup veloce. L'AI qui sintetizza soltanto, e il campo decision resta in attesa di una persona.",
  },
  offer: {
    badge: "humanGate",
    title: "Decisione Offerta",
    what: "FA o CEO leggono l'Hiring Brief e decidono. Solo dopo la loro approvazione il recruiting emette l'HirePayload verso l'onboarding.",
    facts: [
      ["Input", "Hiring Brief strutturato"],
      ["Chi decide", "Founder Associate / CEO"],
      ["Output", "HirePayload (JSON)"],
    ],
    why: "La decisione di assumere resta umana: l'AI prepara il materiale, non sceglie.",
  },
  payload: {
    badge: "iface",
    title: "HirePayload (JSON)",
    what: "Tutto ciò che viene prima dell'onboarding si ferma qui ed emette sempre questo stesso oggetto. Cambiare tool di recruiting o aggiungere un nuovo paese non rompe il flusso.",
    idempotency:
      "Ogni chiamata a valle porta questa chiave. Se l'esecuzione viene ripetuta, per esempio dopo un errore di rete, i sistemi riconoscono la richiesta e non creano un secondo contratto o un secondo account.",
    why: "Un contratto dati unico separa recruiting e onboarding: ciascun lato può cambiare tool senza toccare l'altro.",
  },
  core: {
    badge: "det",
    title: "Core Onboarding",
    what: "Uguale per Milano, Londra e Barcellona. Parte solo dopo l'approvazione finale ed esegue tre chiamate idempotenti, tutte con la stessa chiave del payload.",
    why: "Tra l'approvazione e la creazione degli account non c'è AI: sono passi fissi, che devono dare lo stesso risultato ogni volta.",
  },
  intake: {
    badge: "aiRead",
    title: "Intake AI · Document Intake Agent",
    what: "Legge PDF e foto caricati dal neoassunto e li normalizza nei campi attesi dall'adapter.",
    can: ["Leggere i file caricati dal neoassunto", "Compilare i campi normalizzati dell'adapter"],
    cannot: ["Inviare email", "Scrivere su OneDrive, M365 o payroll"],
    why: "L'AI serve a estrarre dati da documenti eterogenei, dove il codice da solo fatica. Isolata in sola lettura, un suo errore resta un campo sbagliato che il controllo successivo intercetta.",
  },
  compliance: {
    badge: "code",
    title: "Compliance · Controllo deterministico",
    what: "Controlla con codice, senza AI, che i documenti bloccanti per il paese ci siano e siano validi.",
    ok: "Tutti i requisiti locali verificati. Pronto per l'approvazione umana.",
    why: "Le regole di legge sono fisse e verificabili: il codice dà lo stesso esito ogni volta e si può testare.",
  },
  gate: {
    badge: "humanGate",
    title: "Human Gate · Conferma finale",
    what: "Nessun contratto viene inviato e nessun account viene creato senza una conferma esplicita. Il referente controlla il riepilogo e avvia l'esecuzione con un click.",
    why: "Contratti e account non si annullano con un click: una conferma umana costa pochi secondi ed evita di inviarli alla persona sbagliata.",
  },
  handoff: {
    badge: "saasApi",
    title: "Handoff · Contratto e payroll locale",
    what: "Invia contratto e pacchetto amministrativo ai servizi locali del paese, con la stessa chiave di idempotenza.",
    why: "Firma digitale e payroll locale sono prodotti maturi: si integrano via API invece di ricostruirli.",
  },
  fourth: {
    badge: "module",
    title: "Aggiungere un 4° paese",
    what: "Per aprire in un nuovo paese non si tocca né la selezione né il Core: basta aggiungere un nuovo Country Adapter con le sue 4 regole locali.",
    rules: [
      "Documenti richiesti e quali sono bloccanti",
      "Regola di compliance deterministica",
      "Bozza di promemoria nella lingua locale",
      "Azioni di handoff: firma e payroll locali",
    ],
    unchanged: "Selezione, HirePayload e Core Onboarding",
    why: "Workday costa troppo per 20–80 persone; costruire tutto da zero crea debito operativo. Un adapter per paese tiene il costo di espansione proporzionale al paese.",
  },
};

// Tempi (ms) della sequenza dopo "Approva": ~1.2 s in totale.
export const EXECUTION_TIMELINE = [
  { at: 250, target: "core", id: "onedrive" },
  { at: 450, target: "action", id: 0 },
  { at: 600, target: "core", id: "m365" },
  { at: 900, target: "action", id: 1 },
  { at: 950, target: "core", id: "day1" },
];
export const EXECUTION_TOTAL_MS = 1200;
