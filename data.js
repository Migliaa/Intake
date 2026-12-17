// Tutti i contenuti della demo: testi, paesi, payload e tempi di simulazione.
// app.js legge solo da qui, così aggiungere un paese significa aggiungere un oggetto a COUNTRIES.

export const COMMON_PAYLOAD = {
  hire_id: "AF-2026-042",
  department: "Operations",
  start_date: "2027-02-01",
  contract_type: "Full-time",
  idempotency_key: "onb_AF-2026-042_v1",
};

// Ordine dei campi nel JSON mostrato all'utente.
export const PAYLOAD_KEYS = [
  "hire_id",
  "full_name",
  "role",
  "department",
  "country",
  "office",
  "start_date",
  "contract_type",
  "idempotency_key",
];

// Campi che cambiano al cambio paese: vengono evidenziati nel JSON.
export const COUNTRY_SPECIFIC_KEYS = ["full_name", "role", "country", "office"];

export const COUNTRY_ORDER = ["IT", "UK", "ES"];

export const COUNTRIES = {
  IT: {
    code: "IT",
    selectorLabel: "Italia · Milano",
    adapterTitle: "Country Adapter · Italia (Milano)",
    hire: {
      full_name: "Elena Rossi",
      first_name: "Elena",
      folder_name: "Elena-Rossi",
      country: "IT",
      office: "Milano",
      role: "Event Operations Specialist",
    },
    docs: [
      { id: "id-card", label: "Carta d'identità" },
      { id: "cf", label: "Codice Fiscale", blocker: true },
      { id: "iban", label: "IBAN SEPA" },
    ],
    rule: "Controllo formale Codice Fiscale, formato IBAN e validità documento d'identità.",
    blockTitle: "Flusso bloccato: Codice Fiscale mancante o non valido",
    reminder:
      "Ciao Elena, per preparare il contratto e la comunicazione UNILAV ci manca ancora il tuo Codice Fiscale. Puoi caricarlo da questo link sicuro?",
    reminderLang: "it",
    actions: [
      {
        id: "sign",
        tool: "Firma digitale (Yousign / DocuSign):",
        text: "invio lettera di assunzione + NDA (CCNL).",
      },
      {
        id: "payroll",
        tool: "Payroll & Burocrazia (Jet HR / Consulente del Lavoro):",
        text: "invio pacchetto documenti pronto per comunicazione <strong>UNILAV</strong> entro il giorno precedente l'inizio.",
      },
    ],
  },
  UK: {
    code: "UK",
    selectorLabel: "UK · Londra",
    adapterTitle: "Country Adapter · UK (Londra)",
    hire: {
      full_name: "Oliver Grant",
      first_name: "Oliver",
      folder_name: "Oliver-Grant",
      country: "UK",
      office: "London",
      role: "Account Executive",
    },
    docs: [
      { id: "passport", label: "Passaporto" },
      { id: "rtw", label: "Right-to-Work Share Code", blocker: true },
      { id: "nin", label: "NIN" },
      { id: "p45", label: "P45 / Starter Checklist" },
    ],
    rule: "Verifica presenza Right-to-Work Share Code (obbligatorio per legge prima del Day-1) e NIN.",
    blockTitle: "Flusso bloccato: Right-to-Work Share Code mancante",
    reminder:
      "Hi Oliver, before we can issue your UK contract we need your Right-to-Work share code (required prior to Day 1). Could you upload it via this secure link?",
    reminderLang: "en",
    actions: [
      {
        id: "sign",
        tool: "Firma digitale (Yousign / DocuSign):",
        text: "invio UK Employment Agreement + NDA.",
      },
      {
        id: "payroll",
        tool: "Payroll UK (Deel / Payroll locale):",
        text: "invio dati per <strong>PAYE</strong> e pension auto-enrolment.",
      },
    ],
  },
  ES: {
    code: "ES",
    selectorLabel: "Spagna · Barcellona",
    adapterTitle: "Country Adapter · Spagna (Barcellona)",
    hire: {
      full_name: "Lucía Navarro",
      first_name: "Lucía",
      folder_name: "Lucia-Navarro",
      country: "ES",
      office: "Barcelona",
      role: "Event Producer",
    },
    docs: [
      { id: "dni", label: "DNI / NIE" },
      { id: "nuss", label: "Numero Seguridad Social (NUSS)", blocker: true },
      { id: "iban", label: "IBAN SEPA" },
    ],
    rule: "Verifica presenza NIE e numero Seguridad Social (NUSS), bloccanti per l'Alta lavorativa.",
    blockTitle: "Flusso bloccato: Numero Seguridad Social (NUSS) mancante",
    reminder:
      "Hola Lucía, para tramitar el contrato y el Alta en la Seguridad Social nos falta tu número NUSS. ¿Puedes subirlo en este enlace seguro?",
    reminderLang: "es",
    actions: [
      {
        id: "sign",
        tool: "Firma digitale (Yousign / DocuSign):",
        text: "invio Contrato de trabajo + NDA.",
      },
      {
        id: "gestoria",
        tool: "Gestoría locale:",
        text: "invio pacchetto pronto per <strong>Alta Seguridad Social</strong> e registrazione <strong>SEPE</strong>.",
      },
    ],
  },
};

export const CORE_STEPS = [
  {
    id: "onedrive",
    title: "Archivio OneDrive",
    text: "crea <code>/People/{Country}/2027/{Nome}</code> e imposta i permessi della cartella.",
    // Percorso risolto mostrato dopo l'esecuzione.
    resolved: (c) => `/People/${c.code}/2027/${c.hire.folder_name}`,
  },
  {
    id: "accounts",
    title: "Account & Accessi IT",
    text: "provisioning <code>Microsoft 365</code> + invito su <code>Slack</code> nei canali del team.",
    resolved: (c) => `M365 · Slack #ops-${c.hire.office.toLowerCase()}`,
  },
  {
    id: "day1",
    title: "Setup Day-1",
    text: "invio Welcome Pack e blocco in calendario delle call di onboarding.",
    resolved: () => "Welcome Pack · 3 call in calendario",
  },
];

export const ADAPTER_STEP_TEXT = {
  intake:
    "Legge PDF e foto caricati dal neoassunto e li normalizza nei campi attesi dall'adapter. Accesso in sola lettura: non può inviare email né scrivere su altri sistemi.",
  gateOk: "Tutti i requisiti locali verificati. Pronto per l'approvazione umana.",
  human:
    "Nessun contratto viene inviato e nessun account viene creato senza una conferma esplicita. Il referente controlla il riepilogo e avvia l'esecuzione con un click.",
};

export const FOURTH_COUNTRY_NOTE =
  "Per aprire in un nuovo paese non si tocca né la selezione né il Core: basta aggiungere un nuovo Country Adapter con le sue 4 regole locali.";

// Esempi mostrati espandendo le card della selezione (non dipendono dal paese).
export const UPSTREAM_DETAILS = {
  screening: {
    caption: "Esempio di lettura di una candidatura",
    rows: [
      {
        label: "Fit Tecnico · evidenze",
        value: "Logistica di 3 eventi aziendali da oltre 400 partecipanti, gestione fornitori e budget (CV, 2023–2025).",
      },
      {
        label: "Fit Tecnico · da verificare",
        value: "Nessuna esperienza documentata con fornitori fuori dal proprio paese.",
      },
      {
        label: "Fit Culturale",
        value: "Vicino al profilo del team Operations: alta autonomia, abituata a cambi di piano a ridosso dell'evento.",
      },
      {
        label: "Domande per il colloquio",
        value:
          "«Raccontami di un fornitore che ha mancato una consegna il giorno prima dell'evento.» · «Come organizzeresti un evento a Londra senza fornitori già noti?»",
      },
    ],
    footnote: "Il punteggio ordina e spiega, la decisione su chi sentire resta al recruiter.",
  },
  brief: {
    caption: "Hiring Brief generato da 58 secondi di note dettate",
    json: {
      candidate_ref: "cand_1187",
      interviewer: "Founder Associate",
      strengths: ["Gestione fornitori sotto pressione", "Comunicazione chiara con il cliente"],
      risks: ["Poca esperienza su eventi internazionali"],
      suggested_outcome: "advance_to_offer",
      decision: "pending_human",
    },
    footnote: "Il campo decision resta in attesa finché FA o CEO non approvano l'offerta.",
  },
};

// Tempi (ms) della sequenza di esecuzione dopo "Approva": ~1.2 s in totale.
export const EXECUTION_TIMELINE = [
  { at: 250, target: "core", id: "onedrive" },
  { at: 450, target: "adapter", id: 0 },
  { at: 600, target: "core", id: "accounts" },
  { at: 900, target: "adapter", id: 1 },
  { at: 950, target: "core", id: "day1" },
];
export const EXECUTION_TOTAL_MS = 1200;
