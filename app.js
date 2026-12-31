// Jarvis — hub personale di David.
// Nessuna build: questo file viene servito così com'è da GitHub Pages.
// Dati su Supabase (tabelle: tasks, captures, expenses, health_daily) protetti da RLS.

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.117.2/+esm';

// La chiave "publishable" è pubblica per definizione: i dati sono protetti dalle regole RLS del database.
const SUPABASE_URL = 'https://ywebxcgltxvxgqptjuxk.supabase.co';
const SUPABASE_KEY = 'sb_publishable_DwYEydqU99Tkku7IsLyEiA_VSasIE9Z';
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } });

// Roma, per il calcolo dell'alba/tramonto (tema giorno/sera).
const LAT = 41.9028, LON = 12.4964;

// Stesse categorie dei database spese su Notion.
// Università, Svapo e Giorgia tolte (ott 2026): restano solo nello storico.
const CATEGORIES = ['Cibo', 'Spesa', 'Benza', 'Auto', 'Shopping', 'Abbonamenti', 'Salute', 'Esperienze', 'Fun', 'Cinema', 'Formazione',
  'Regali', 'Home', 'Lavanderia', 'Burocrazie', 'Yugi', 'Investimenti'];
// Tetto mensile per categoria (mese finanziario da stipendio a stipendio). Solo queste hanno un tetto; le altre (spese saltuarie,
// Investimenti, categorie vecchie) no. Abbonamenti e Formazione = importi ricorrenti degli ultimi mesi su Notion.
const CAT_CAP = { Benza: 130, Cibo: 130, Spesa: 70, Shopping: 50, Fun: 50, Yugi: 50, Abbonamenti: 40.94, Formazione: 89 };
const capOf = (c) => CAT_CAP[c] ?? null;
// Budget del mese = somma dei tetti; modificabile per un singolo mese (ls 'budget:YYYY-MM').
const CAPS_TOTAL = Math.round(Object.values(CAT_CAP).reduce((a, v) => a + v, 0) * 100) / 100;
const budgetFor = (key) => ls.get('budget:' + key, null) ?? CAPS_TOTAL;
const KINDS = [
  { id: 'task', label: 'To-do' },
  { id: 'idea', label: 'Idea' }
];
// Senza tag: in Oggi (dove ci sono i to-do) è un to-do, nelle altre pagine un'idea nella Mente.
const defaultKind = () => (S.view === 'oggi' ? 'task' : 'idea');
const KIND_LABEL = { task: 'Task', studio: 'Idea', frase: 'Frase', idea: 'Idea', auto: 'Jarvis' };
const DOW = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
const DOW_LONG = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];
const MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const TIMES = ['09:00', '12:00', '15:30', '18:00', '21:00'];

// ---------------------------------------------------------------- Icone
const I = {
  pencil: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/><path d="M14.5 5.5l3 3"/></svg>',
  moon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
  sunSmall: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  check: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>',
  clock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/></svg>',
  mic: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  image: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-8 8"/></svg>',
  x: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  up: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
  plus: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  left: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  right: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  x: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  ext: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg>',
  search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  nfc: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 7a7 7 0 0 1 0 10M12 4a11 11 0 0 1 0 16M4 10a3 3 0 0 1 0 4"/></svg>',
  pen: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  cart: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l2.4 11h10.2L20 8H6.2"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/></svg>',
  mail: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7.5l8 6 8-6"/></svg>',
  tray: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 13.5l3-8h11l3 8v3a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3z"/><path d="M3.5 13.5H8l1.5 2.5h5l1.5-2.5h4.5"/></svg>',
  alert: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4.5L3.5 19h17z"/><path d="M12 10.5v3.5M12 16.6v.1"/></svg>',
  brief: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="M8 8.5h8M8 12.5h8M8 16.5h5"/></svg>',
  sun: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  cal: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M7 14h2M11 14h2M15 14h2M7 17h2M11 17h2"/></svg>',
  week: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  wallet: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M15 15h3"/></svg>',
  mind: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3a4 4 0 0 0-4 4 4 4 0 0 0-2 7 4 4 0 0 0 6 5V3zM15 3a4 4 0 0 1 4 4 4 4 0 0 1 2 7 4 4 0 0 1-6 5V3z"/></svg>',
  heart: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h4l2-4 3 8 2-4h7"/></svg>',
  run: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="15" cy="4.5" r="2"/><path d="M13.5 8 10.5 13l3.5 2.5-1 5"/><path d="M10.5 13 8 17H4.5"/><path d="m13.5 8 3.5 2.5 2.5-1.5"/><path d="M13.5 8 10 8.5 8 10.5"/></svg>',
  barbell: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12h20"/><rect x="5" y="7" width="3" height="10" rx="1"/><rect x="16" y="7" width="3" height="10" rx="1"/><path d="M3.5 9.5v5M20.5 9.5v5"/></svg>',
  checkBig: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  cloud: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 19a4.5 4.5 0 0 1-.7-8.95A6 6 0 0 1 17.8 9 4.6 4.6 0 0 1 17.5 19z"/></svg>',
  refresh: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16M20 20v-4h-4"/></svg>',
  gauge: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 18.5a9 9 0 1 1 15 0"/><path d="M12 14l4-5"/><circle cx="12" cy="14" r="1.6"/></svg>',
  trash: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  heartFill: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  battery: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="16" height="10" rx="2.5"/><path d="M21 10.5v3M6.5 10v4M10 10v4M13.5 10v4"/></svg>',
  doc: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/></svg>',
  logout: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"/></svg>',
  logo: '<svg width="44" height="44" viewBox="0 0 100 100" role="img" aria-label="Jarvis"><rect width="100" height="100" rx="23" fill="var(--logo-bg, #2E5BDB)"/><g transform="skewX(-12) translate(10 0)"><path d="M56 16 H72 V56 A26 26 0 0 1 20 56 H36 A10 10 0 0 0 56 56 Z" fill="#FFFFFF"/></g><path d="M10 76 L90 32" stroke="var(--logo-bg, #2E5BDB)" stroke-width="6.5"/></svg>'
};

// ---------------------------------------------------------------- Date
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const todayYmd = () => ymd(new Date());
const dowIdx = (d) => (d.getDay() + 6) % 7;
const mondayOf = (d) => addDays(new Date(d.getFullYear(), d.getMonth(), d.getDate()), -dowIdx(d));
const hhmm = (t) => (t ? t.slice(0, 5) : '');
const nowHHMM = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const dayLabel = (s) => {
  const t = todayYmd();
  if (s === t) return 'oggi';
  if (s === ymd(addDays(new Date(), 1))) return 'domani';
  if (s === ymd(addDays(new Date(), -1))) return 'ieri';
  const d = parseYmd(s);
  return `${DOW[dowIdx(d)].toLowerCase()} ${d.getDate()}`;
};
const longDate = (d) => `${DOW_LONG[dowIdx(d)]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
const eur = (n) => Number(n).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = {
  get(k, d) { try { const v = localStorage.getItem('jarvis.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('jarvis.' + k, JSON.stringify(v)); } catch { /* ignore */ } }
};

// ---------------------------------------------------------------- Tema giorno/sera
function sunTimes(date) {
  const rad = Math.PI / 180;
  const noon = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  const J = noon.getTime() / 864e5 + 2440587.5;
  const n = Math.ceil(J - 2451545.0 + 0.0008);
  const Js = n - LON / 360;
  const M = (357.5291 + 0.98560028 * Js) % 360;
  const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
  const L = (M + C + 180 + 102.9372) % 360;
  const Jt = 2451545 + Js + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * L * rad);
  const sinD = Math.sin(L * rad) * Math.sin(23.44 * rad);
  const cosD = Math.cos(Math.asin(sinD));
  const w = Math.acos((Math.sin(-0.833 * rad) - Math.sin(LAT * rad) * sinD) / (Math.cos(LAT * rad) * cosD)) / rad;
  const toDate = (j) => new Date((j - 2440587.5) * 864e5);
  return { rise: toDate(Jt - w / 360), set: toDate(Jt + w / 360) };
}
// Tema: automatico (scuro dal tramonto all'alba, Roma). Il pulsante sole/luna lo forza fino al prossimo tramonto o alba.
function autoDark(now) { const { rise, set } = sunTimes(now); return now < rise || now > set; }
function nextSunChange(now) {
  const { rise, set } = sunTimes(now);
  if (now < rise) return rise.getTime();
  if (now < set) return set.getTime();
  const t = new Date(now); t.setDate(t.getDate() + 1);
  return sunTimes(t).rise.getTime();
}
function isDark() {
  const now = new Date();
  const o = ls.get('themeOverride', null);
  if (o && Date.now() < o.until) return o.theme === 'dark';
  return autoDark(now);
}
let metaTimer = null;
// metaDelay: ritardo per il colore della barra di stato (ora, batteria), che non si può animare:
// durante la transizione a cerchio cambia quando il cerchio arriva in cima allo schermo.
function applyTheme(metaDelay = 0) {
  const dark = isDark();
  const theme = dark ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.setProperty('--logo-bg', dark ? '#17171A' : '#2E5BDB');
  const meta = document.getElementById('theme-color');
  clearTimeout(metaTimer);
  const setMeta = () => { if (meta) meta.content = dark ? '#0F0F11' : '#EFEFEC'; };
  if (metaDelay > 0) metaTimer = setTimeout(setMeta, metaDelay); else setMeta();
}
// Pulsante sole/luna: luna di giorno (porta alla notte), sole di sera (porta al giorno).
let themeAnimUntil = 0; // l'icona ruota solo subito dopo il cambio, non a ogni render
function themeBtnHtml(cls = '') {
  const dark = isDark();
  return `<button class="theme-btn ${cls} ${Date.now() < themeAnimUntil ? 'anim' : ''}" data-action="toggleTheme" aria-label="${dark ? 'Passa al tema chiaro' : 'Passa al tema scuro'}">
    <span class="ti ti-moon ${dark ? '' : 'show'}">${I.moon}</span><span class="ti ti-sun ${dark ? 'show' : ''}">${I.sunSmall}</span>${cls === 'rail-theme' ? `<span class="rl">${dark ? 'Giorno' : 'Notte'}</span>` : ''}</button>`;
}

// ---------------------------------------------------------------- Stato
const S = {
  session: null,
  loading: true,
  view: ls.get('view', 'oggi'),
  tasks: [],
  captures: [],
  expenses: [],
  health: null,
  notion: { state: 'idle', lastSync: 0, msg: '' },
  notes: [],                                         // Second brain (tabella brain_notes, copia del database Notion)
  brain: { state: 'idle', lastSync: 0, msg: '' },
  loadedMonths: new Set(), loadedCats: new Set(),
  healthDays: [],
  briefings: [],                                     // Briefing del mattino, dal più recente
  garminSync: 'idle',
  activities: [],
  gcal: { configured: false, connected: ls.get('gcalConnected', false), calendars: [], loaded: false },
  events: [],
  evRange: null,
  ui: {
    showDay: false, briefDay: null,
    schedId: null, schedDay: null, schedTime: '',
    draft: '', kind: 'auto', capOpen: false, listening: false, capImgs: [], viewImg: null,
    toast: '',
    newTask: '',
    weekTodosOpen: ls.get('weekTodosOpen', true),
    weekOffset: 0, weekSel: todayYmd(),
    monthOffset: 0, calSel: todayYmd(),
    spMonth: 0, spCat: null, spCatAll: false, adding: false, exAmount: '', exDesc: '', exCat: 'Cibo', exMethod: 'manual',
    mFilter: 'tutto', bSearch: '', noteId: null, bArea: '', bAll: false,
    // Modifica nota (neId = id della nota o 'new' per una nota nuova)
    neId: null, neTitle: '', neArea: '', neBody: '', neBusy: false,
    editId: null, editText: '',
    loginErr: '', loginBusy: false
  }
};
const wideMq = window.matchMedia('(min-width: 1000px)');
const isWide = () => wideMq.matches;

let toastTimer = null;
let toastUndo = null;
let toastAct = null;   // pulsante momentaneo nella notifica: { label, run }
function toast(msg, undo = null, act = null) {
  S.ui.toast = msg;
  toastUndo = undo;
  toastAct = act;
  render();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { S.ui.toast = ''; toastUndo = null; toastAct = null; render(); }, undo || act ? 4500 : 2800);
}
const toastHtml = (cls) => `<p class="toast ${cls}" role="status">${esc(S.ui.toast)}${toastUndo ? ' <button class="toast-undo" data-action="undo">Annulla</button>' : ''}${toastAct ? ` <button class="toast-act" data-action="toastAct">${esc(toastAct.label)}</button>` : ''}</p>`;
// "Smista ora": apre Settimana e scorre fino a "Da smistare", che pulsa un attimo.
function openInbox() {
  actions.go('settimana');
  requestAnimationFrame(() => setTimeout(() => {
    const card = document.getElementById('inboxCard'); if (!card) return;
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    card.classList.remove('pulse'); void card.offsetWidth; card.classList.add('pulse');
    setTimeout(() => card.classList.remove('pulse'), 1400);
  }, 260));
}
// Una voce smistata esce dalla lista: si accende, sale e svanisce, poi la riga si chiude.
function smistaOut(row, done) {
  if (!row || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { done(); return; }
  const h = row.offsetHeight;
  row.style.pointerEvents = 'none';
  const hex = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim().replace('#', '');
  const tint = hex.length === 6 ? `rgba(${parseInt(hex.slice(0, 2), 16)}, ${parseInt(hex.slice(2, 4), 16)}, ${parseInt(hex.slice(4, 6), 16)}, .14)` : 'rgba(46, 91, 219, .14)';
  row.style.borderRadius = '12px';
  row.animate([
    { transform: 'none', opacity: 1, backgroundColor: 'rgba(0,0,0,0)' },
    { transform: 'none', opacity: 1, backgroundColor: tint, offset: 0.35 },
    { transform: 'translateY(-10px) scale(.94)', opacity: 0, backgroundColor: tint }
  ], { duration: 380, easing: 'cubic-bezier(.3, 0, .2, 1)', fill: 'forwards' }).onfinish = () => {
    row.style.overflow = 'hidden';
    row.animate([{ height: h + 'px', minHeight: h + 'px' }, { height: '0px', minHeight: '0px', paddingTop: '0px', paddingBottom: '0px', borderTopWidth: '0px' }],
      { duration: 220, easing: 'ease-out', fill: 'forwards' }).onfinish = done;
  };
}
function fail(err) {
  console.error(err);
  toast('Errore: ' + (err?.message || 'qualcosa è andato storto'));
}

// ---------------------------------------------------------------- Dati
async function loadAll() {
  const since = new Date(); since.setDate(since.getDate() - 75);
  const sinceIso = since.toISOString();
  const sinceDay = ymd(since);
  const [t, c, e, h, a, b] = await Promise.all([
    sb.from('tasks').select('*').or(`done.eq.false,done_at.gte.${sinceIso},due_date.gte.${sinceDay}`).order('created_at').limit(2000),
    sb.from('captures').select('*').in('status', ['inbox', 'archived']).order('created_at', { ascending: false }).limit(1000),
    sb.from('expenses').select('*').gte('spent_at', sinceIso).order('spent_at', { ascending: false }).limit(2000),
    // Corpo: un anno di storico per trovare i pattern nel tempo.
    sb.from('health_daily').select('*').gte('day', ymd(addDays(new Date(), -365))).order('day', { ascending: false }).limit(400),
    sb.from('activities').select('*').gte('day', ymd(addDays(new Date(), -365))).order('start_time', { ascending: false }).limit(1500),
    sb.from('briefings').select('day, headline, items, updated_at').order('day', { ascending: false }).limit(30)
  ]);
  for (const r of [t, c, e]) if (r.error) throw r.error;
  S.tasks = t.data || [];
  S.captures = c.data || [];
  S.expenses = e.data || [];
  S.healthDays = h.data || [];
  S.activities = a.data || [];
  if (b.error) console.warn('briefings', b.error.message); else S.briefings = b.data || [];
  S.health = S.healthDays.find((x) => x.day === todayYmd()) || null;
  await loadNotes();
}

// Second brain: tutte le note (sono poche centinaia, la ricerca avviene nel browser ed è istantanea).
async function loadNotes() {
  const { data, error } = await sb.from('brain_notes').select('id, title, body, area, has_images, archived, edited_at, notion_url')
    .order('edited_at', { ascending: false }).limit(5000);
  if (error) { console.warn('brain_notes', error.message); return; }
  // La nota "Turni ADR" serve solo alla scheda del turno: non compare tra le note della Mente.
  S.shiftNote = (data || []).find((n) => n.title === SHIFT_NOTE) || null;
  S.notes = (data || []).filter((n) => n.title !== SHIFT_NOTE);
}
// Turni aggiornati da Notion senza passare dalla Mente: all'apertura e al ritorno nell'app, al massimo ogni 30 minuti.
const SHIFT_NOTE = 'Turni ADR';
let shiftSyncAt = 0;
async function shiftSync() {
  if (Date.now() - Math.max(shiftSyncAt, S.brain.lastSync) < 30 * 60 * 1000 || S.brain.state === 'running' || thoughtBusy) return;
  shiftSyncAt = Date.now();
  thoughtBusy = true;
  try {
    const r = await brainCall('sync');
    const before = S.shiftNote?.body;
    await loadNotes();
    const t = r.thoughts || {}, moved = t.pulled || t.imported || t.removed;
    if (moved) await loadCaptures();
    if ((moved || before !== S.shiftNote?.body) && !S.ui.editId && !S.ui.neId && !S.ui.evEdit) render();
  } catch (err) { console.warn('turni da Notion', err.message); }
  thoughtBusy = false;
}
async function loadCaptures() {
  const { data, error } = await sb.from('captures').select('*').in('status', ['inbox', 'archived']).order('created_at', { ascending: false }).limit(1000);
  if (!error) S.captures = data || [];
}
// Funzione "brain" con il messaggio d'errore leggibile.
async function brainCall(action, payload = {}) {
  const { data, error } = await sb.functions.invoke('brain', { body: { action, ...payload } });
  if (error) { let m = error.message; try { const b = await error.context.json(); m = b.hint || b.error || m; } catch { /* */ } throw new Error(m); }
  if (data?.status === 'not_configured') throw new Error('Notion non è collegato');
  return data;
}
// Pensieri ↔ Notion: dopo ogni modifica nella Mente, allinea il database "Pensieri" (raggruppa le modifiche vicine).
let thoughtTimer = null, thoughtBusy = false;
function thoughtSync(delay = 1500) {
  clearTimeout(thoughtTimer);
  thoughtTimer = setTimeout(async () => {
    if (S.brain.state === 'running' || thoughtBusy) { thoughtSync(2000); return; } // una sincronizzazione alla volta
    thoughtBusy = true;
    try {
      const r = await brainCall('thoughts');
      if (r.pulled || r.imported || r.removed) { await loadCaptures(); if (!S.ui.editId) render(); }
    } catch (err) { console.warn('pensieri → Notion', err.message); }
    thoughtBusy = false;
  }, delay);
}
// Aggiorna la copia delle note da Notion (funzione "brain"); in automatico al massimo ogni 10 minuti aprendo la Mente.
async function brainSync(manual = false) {
  if (S.brain.state === 'running') return;
  if (thoughtBusy) { setTimeout(() => brainSync(manual), 1500); return; }
  S.brain.state = 'running'; render();
  try {
    let r;
    for (let i = 0; i < 5; i++) {
      const { data, error } = await sb.functions.invoke('brain', { body: { action: 'sync' } });
      if (error) { let m = error.message; try { const b = await error.context.json(); m = b.hint || b.error || m; } catch { /* */ } throw new Error(m); }
      r = data;
      if (r.status === 'not_configured' || !r.remaining) break;
    }
    S.brain = { state: r.status === 'not_configured' ? 'off' : 'ok', lastSync: Date.now(), msg: '' };
    await loadNotes();
    if (r.thoughts && (r.thoughts.pulled || r.thoughts.imported || r.thoughts.removed)) await loadCaptures();
    render();
    if (manual) toast(r.updated ? `Note aggiornate da Notion: ${r.updated}` : 'Le note sono già aggiornate');
  } catch (err) {
    console.warn(err);
    S.brain = { state: 'error', lastSync: Date.now(), msg: err.message };
    render();
    if (manual) toast('Notion: ' + err.message);
  }
}

// ---------------------------------------------------------------- Garmin
const ACT_LABEL = {
  running: 'Corsa', trail_running: 'Trail', treadmill_running: 'Tapis roulant', track_running: 'Pista', walking: 'Camminata', hiking: 'Escursione',
  cycling: 'Bici', indoor_cycling: 'Bici indoor', road_biking: 'Bici', strength_training: 'Forza', indoor_cardio: 'Cardio', hiit: 'HIIT',
  yoga: 'Yoga', pilates: 'Pilates', lap_swimming: 'Nuoto', open_water_swimming: 'Nuoto', breathwork: 'Respirazione', other: 'Allenamento'
};
// Per David tutto ciò che non è corsa è un allenamento di forza.
const actLabel = (a) => (RUN_TYPES_ALL().includes(a.type) ? (ACT_LABEL[a.type] || 'Corsa') : 'Forza');
function RUN_TYPES_ALL() { return RUN_TYPES; }
const RUN_TYPES = ['running', 'trail_running', 'treadmill_running', 'track_running', 'indoor_running', 'virtual_run'];
const STRENGTH_TYPES = ['strength_training', 'weight_training'];
function actIcon(a) {
  const run = RUN_TYPES.includes(a.type);
  const str = !run;
  const svg = run ? I.run : str ? I.barbell : I.heart;
  return `<span class="act-icon ${run ? 'run' : str ? 'str' : ''}" aria-label="${run ? 'Corsa' : str ? 'Forza' : 'Allenamento'}">${svg}</span>`;
}
const actZone = (a) => { const z = a.zones_s || []; if (!z.some((v) => v > 0)) return 0; return z.indexOf(Math.max(...z)) + 1; };
const durLabel = (s) => { if (!s) return ''; const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)}h${pad(m % 60)}` : `${m}'`; };
const kmLabel = (m) => (m ? `${(m / 1000).toLocaleString('it-IT', { maximumFractionDigits: 1 })} km` : '');
const sleepLabel = (mins) => (mins ? `${Math.floor(mins / 60)}h${pad(mins % 60)}` : '—');
const READY_IT = { PRIME: 'Ottima', HIGH: 'Alta', MODERATE: 'Moderata', LOW: 'Bassa', POOR: 'Scarsa' };
const HRV_IT = { BALANCED: 'Bilanciato', UNBALANCED: 'Sbilanciato', LOW: 'Basso', POOR: 'Scarso' };
const activitiesOn = (day) => (S.activities || []).filter((a) => a.day === day);
const garminLinked = () => (S.healthDays || []).length > 0 || (S.activities || []).length > 0;

// Aggiornamento Garmin su richiesta: avvia la sync (funzione garmin-refresh → GitHub Actions) e attende i dati nuovi.
let garminPoll = null;
async function refreshGarmin(manual = false) {
  if (S.garminSync === 'running') return;
  const startedAt = Date.now();
  ls.set('garminAuto', startedAt);
  S.garminSync = 'running'; render();
  let res;
  try {
    const { data, error } = await sb.functions.invoke('garmin-refresh', { body: { days: 2 } });
    if (error) throw error;
    res = data;
  } catch (err) {
    console.warn(err); S.garminSync = 'error'; render();
    if (manual) toast('Aggiornamento Garmin non riuscito');
    return;
  }
  if (res.status === 'not_configured') { S.garminSync = 'idle'; render(); if (manual) toast('Aggiornamento su richiesta non ancora attivo'); return; }
  if (res.status === 'error') { S.garminSync = 'error'; render(); if (manual) toast('Aggiornamento Garmin non riuscito'); return; }
  const before = S.health?.updated_at || '';
  let tries = 0;
  clearInterval(garminPoll);
  garminPoll = setInterval(async () => {
    tries++;
    const { data } = await sb.from('health_daily').select('updated_at').eq('day', todayYmd()).maybeSingle();
    const fresh = data && data.updated_at !== before && new Date(data.updated_at).getTime() > startedAt - 60000;
    if (fresh || tries >= 16) {
      clearInterval(garminPoll);
      try { await loadAll(); } catch { /* offline */ }
      S.garminSync = fresh ? 'done' : 'error';
      render();
      if (manual || fresh) toast(fresh ? 'Dati Garmin aggiornati' : 'Garmin non ha risposto, riprova tra poco');
    }
  }, 15000);
}
// Al mattino, se il sonno di stanotte non c'è ancora, aggiorna da solo (al massimo ogni 20 minuti).
function maybeAutoRefreshGarmin() {
  if (!garminLinked()) return;
  const h = new Date().getHours();
  if (h < 4 || h >= 14) return;
  if (S.health?.sleep_minutes) return;
  if (Date.now() - (ls.get('garminAuto', 0) || 0) < 20 * 60 * 1000) return;
  refreshGarmin(false);
}

// ---------------------------------------------------------------- Google Calendar (Edge Function "gcal")
async function gcal(action, payload = {}) {
  const { data, error } = await sb.functions.invoke('gcal', { body: { action, ...payload } });
  if (error) {
    let msg = error.message;
    try { const b = await error.context.json(); msg = b.error || msg; if (b.code === 'not_connected') S.gcal.connected = false; } catch { /* no body */ }
    throw new Error(msg);
  }
  return data;
}
function monthStart(offset) { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(1); d.setMonth(d.getMonth() + offset); return d; }
async function loadEvents(force = false) {
  if (!S.gcal.connected) return;
  const lo = Math.min(0, S.ui.monthOffset) - 1, hi = Math.max(0, S.ui.monthOffset) + 2;
  if (!force && S.evRange && S.evRange[0] <= lo && S.evRange[1] >= hi) return;
  try {
    const r = await gcal('events', { from: monthStart(lo).toISOString(), to: monthStart(hi).toISOString() });
    S.events = r.events || [];
    S.evRange = [lo, hi];
  } catch (err) { console.warn(err); }
}
async function loadGcal() {
  try {
    S.gcal = { ...(await gcal('status')), loaded: true };
    ls.set('gcalConnected', !!S.gcal.connected);
    S.evRange = null;
    await loadEvents(true);
  } catch (err) { console.warn('gcal', err); }
}
async function syncTask(id) {
  if (!S.gcal.connected) return;
  try {
    const r = await gcal('syncTask', { taskId: id });
    const t = S.tasks.find((x) => x.id === id);
    if (t) t.gcal_event_id = r.eventId;
  } catch (err) { toast('Calendario: ' + err.message); }
}
// Eventi Google di un giorno (esclusi quelli creati da Jarvis per una task, già mostrati come task).
const evGone = new Set(); // eventi in eliminazione (chiave evKey)
function eventsOn(day) {
  return S.events.filter((e) => !e.taskId && !evGone.has(`${e.cal}|${e.id}`) && (e.allDay ? e.start <= day && day < e.end : ymd(new Date(e.start)) === day))
    .sort((a, b) => (a.allDay ? '0' : '1' + a.start).localeCompare(b.allDay ? '0' : '1' + b.start));
}
const evTime = (e) => (e.allDay ? 'giorno' : hhmm(new Date(e.start).toTimeString()));
const evEnd = (e) => (e.allDay ? '' : hhmm(new Date(e.end).toTimeString()));

async function addTask(title, extra = {}) {
  const row = { title, ...extra };
  const { data, error } = await sb.from('tasks').insert(row).select().single();
  if (error) throw error;
  S.tasks.push(data);
  markNewTask(data.id);
  return data;
}
// La task appena aggiunta entra con un'animazione (una sola volta, anche se nel frattempo si ridisegna).
let newTaskId = null, newTaskTimer = null;
function markNewTask(id) {
  newTaskId = id; clearTimeout(newTaskTimer);
  newTaskTimer = setTimeout(() => { newTaskId = null; document.querySelectorAll('.task.is-new').forEach((el) => el.classList.remove('is-new')); }, 1100);
}
async function updateTask(id, patch) {
  const t = S.tasks.find((x) => x.id === id);
  if (t) Object.assign(t, patch);
  render();
  const { error } = await sb.from('tasks').update(patch).eq('id', id);
  if (error) fail(error);
}

// "Decide Jarvis": smistamento semplice a parole chiave (in futuro: AI).
function classify(text) {
  // "Decide Jarvis": nel dubbio è una task. Gli altri tipi solo quando sono evidenti.
  const s = text.toLowerCase().trim();
  if (/^["“«'‘]/.test(s) || /["”»’]$/.test(s)) return 'frase';
  if (/^(idea|idee|e se|potrei|sarebbe bello|mi piacerebbe)\b/.test(s)) return 'idea';
  if (/\?$/.test(s) || /^(cos'è|cosa è|cos è|che cos|che cosa|come funziona|perch[eé]|studiare|approfondire|imparare|capire come|capire cosa|leggere su|scoprire)\b/.test(s)) return 'idea'; // "Da studiare" è confluito in Idea
  // Inizia con un verbo (infinito o imperativo comune) → task.
  const first = s.split(/\s+/)[0];
  if (/(are|ere|ire|rre)$/.test(first) || /^(ricorda|ricordami|devo|dovrei|compra|chiama|paga|prenota|fai|porta|manda|scrivi|rinnova|sistema|pulisci|vai|prendi|controlla|finisci|todo)$/.test(first)) return 'task';
  // Due-quattro parole senza verbo: una parola chiave da approfondire.
  if (s.split(/\s+/).length <= 4 && !/\d/.test(s)) return 'idea';
  return 'task';
}
function cleanTaskTitle(text) {
  const t = text.trim().replace(/^(ricordami di|ricorda di|ricordami|devo|todo:?|to do:?)\s+/i, '');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

// Animazione della cattura: una pillola col testo parte dalla barra e vola verso la sezione di destinazione.
function flyCapture(text, target, fromEl) {
  const from = fromEl || document.querySelector('.capture');
  if (!from || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const a = from.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'fly'; el.textContent = text;
  document.body.appendChild(el);
  const w = el.offsetWidth, h = el.offsetHeight;
  const x0 = a.left + 20, y0 = a.top + (a.height - h) / 2;
  el.style.left = x0 + 'px'; el.style.top = y0 + 'px';
  setTimeout(() => {
    // La destinazione si cerca dopo il render (la barra viene ridisegnata).
    const sel = isWide() ? `.rail [data-id="${target}"]` : `.nav-bottom [data-id="${target}"]`;
    const t = document.querySelector(sel);
    const cap = document.querySelector('.capture');
    if (cap) { cap.classList.remove('sent'); void cap.offsetWidth; cap.classList.add('sent'); }
    const b = t ? t.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight, width: 0, height: 0 };
    const dx = b.left + b.width / 2 - (x0 + w / 2), dy = b.top + b.height / 2 - (y0 + h / 2);
    const anim = el.animate([
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(.8)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(.2)`, opacity: 0.2 }
    ], { duration: 650, easing: 'cubic-bezier(.45, 0, .25, 1)' });
    anim.onfinish = () => {
      el.remove();
      const t2 = document.querySelector(sel);
      if (t2) { t2.classList.remove('bump'); void t2.offsetWidth; t2.classList.add('bump'); setTimeout(() => t2.classList.remove('bump'), 500); }
    };
  }, 30);
}

async function saveCapture() {
  const text = S.ui.draft.trim();
  const imgs = S.ui.capImgs;
  if (!text && !imgs.length) { S.ui.capOpen = false; render(); return; }
  const chosen = S.ui.kind;
  const kind = chosen === 'auto' ? defaultKind() : chosen;
  flyCapture(text || (imgs.length > 1 ? `${imgs.length} foto` : 'Foto'), kind === 'task' ? 'oggi' : 'mente');
  S.ui.draft = ''; S.ui.capOpen = false; S.ui.kind = 'auto'; S.ui.capImgs = [];
  stopListening();
  document.activeElement?.blur();
  try {
    const images = imgs.length ? await uploadImages(imgs) : [];
    const extra = images.length ? { images } : {};
    const title = text || 'Foto';
    if (kind === 'task') {
      await addTask(cleanTaskTitle(title), { source: 'capture', ...extra });
    } else {
      const { data, error } = await sb.from('captures').insert({ body: title, kind, status: 'archived', ...extra }).select().single();
      if (error) throw error;
      S.captures.unshift(data);
      thoughtSync();
    }
    toast(kind === 'task' ? 'Salvato nei To-do' : 'Salvato nella Mente');
  } catch (err) { fail(err); }
}

// ---------------------------------------------------------------- Immagini
// Le foto vanno nel bucket privato "media" di Supabase, in una cartella col proprio id utente.
// Nel database si salva solo il percorso (colonna images); per mostrarle si usano link firmati temporanei.
const MAX_IMG_SIDE = 1800;
const imgCache = new Map(); // percorso → { url, exp }
const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
function loadImage(src) {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
}
// Riduce la foto (max 1800 px sul lato lungo) e la converte in JPEG: upload veloce anche col telefono.
async function shrinkImage(file) {
  if (file.type === 'image/gif') return file;
  const src = URL.createObjectURL(file);
  try {
    const im = await loadImage(src);
    const k = Math.min(1, MAX_IMG_SIDE / Math.max(im.naturalWidth, im.naturalHeight));
    const w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(im, 0, 0, w, h);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
    return blob || file;
  } catch { return file; } finally { URL.revokeObjectURL(src); }
}
async function addCapImages(files) {
  const list = [...files].filter((f) => f && f.type.startsWith('image/'));
  if (!list.length) return;
  if (S.ui.capImgs.length + list.length > 6) toast('Massimo 6 foto per spunto');
  const room = Math.max(0, 6 - S.ui.capImgs.length);
  S.ui.capOpen = true;
  for (const f of list.slice(0, room)) {
    const blob = await shrinkImage(f);
    S.ui.capImgs.push({ id: newId(), blob, url: URL.createObjectURL(blob) });
  }
  if (!isWide()) focusLater('cap');
  render();
}
async function uploadImages(imgs) {
  const uid = S.session.user.id;
  const paths = [];
  for (const im of imgs) {
    const ext = im.blob.type === 'image/gif' ? 'gif' : im.blob.type === 'image/png' ? 'png' : 'jpg';
    const path = `${uid}/${im.id}.${ext}`;
    const { error } = await sb.storage.from('media').upload(path, im.blob, { contentType: im.blob.type || 'image/jpeg', cacheControl: '31536000' });
    if (error) throw error;
    imgCache.set(path, { url: im.url, exp: Infinity }); // già in memoria: si vede subito senza scaricarla
    paths.push(path);
  }
  return paths;
}
function thumbsHtml(paths) {
  if (!paths || !paths.length) return '';
  return `<div class="thumbs">${paths.map((p) => `<button class="thumb" data-action="viewImg" data-id="${esc(p)}" aria-label="Apri foto"><img data-img="${esc(p)}" alt=""></button>`).join('')}</div>`;
}
// Dopo ogni render: mette i link alle foto (dalla cache, o chiedendo a Supabase i link firmati che mancano).
async function hydrateImages() {
  const els = [...app.querySelectorAll('img[data-img]')];
  if (!els.length) return;
  const now = Date.now();
  const missing = new Set();
  els.forEach((el) => {
    const c = imgCache.get(el.dataset.img);
    if (c && c.exp > now) { if (el.getAttribute('src') !== c.url) el.src = c.url; } else missing.add(el.dataset.img);
  });
  if (!missing.size) return;
  const { data, error } = await sb.storage.from('media').createSignedUrls([...missing], 3600);
  if (error || !data) return;
  data.forEach((d) => { if (d.signedUrl) imgCache.set(d.path, { url: d.signedUrl, exp: Date.now() + 50 * 60000 }); });
  app.querySelectorAll('img[data-img]').forEach((el) => { const c = imgCache.get(el.dataset.img); if (c && el.getAttribute('src') !== c.url) el.src = c.url; });
}
function lightboxHtml() {
  if (!S.ui.viewImg) return '';
  return `<div class="lightbox" data-action="closeImg" role="dialog" aria-label="Foto"><img data-img="${esc(S.ui.viewImg)}" alt=""><button class="lb-close" data-action="closeImg" aria-label="Chiudi">${I.x}</button></div>`;
}

// ---------------------------------------------------------------- Dettatura
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
function startListening() {
  S.ui.capOpen = true;
  if (!SR) {
    toast('Usa il microfono della tastiera per dettare');
    focusLater('cap');
    return;
  }
  try {
    rec = new SR();
    rec.lang = 'it-IT';
    rec.interimResults = true;
    rec.continuous = false;
    const base = S.ui.draft ? S.ui.draft.trim() + ' ' : '';
    rec.onresult = (ev) => {
      let txt = '';
      for (let i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript;
      S.ui.draft = base + txt;
      const el = document.getElementById('cap');
      if (el) el.value = S.ui.draft;
    };
    rec.onerror = () => { S.ui.listening = false; render(); };
    rec.onend = () => { S.ui.listening = false; render(); };
    rec.start();
    S.ui.listening = true;
    render();
  } catch (err) {
    S.ui.listening = false;
    toast('Dettatura non disponibile: usa il microfono della tastiera');
  }
}
function stopListening() {
  if (rec) { try { rec.stop(); } catch { /* ignore */ } rec = null; }
  S.ui.listening = false;
}

let focusTarget = null;
function focusLater(id) { focusTarget = id; }

// ---------------------------------------------------------------- Selettori
function todayTasks() {
  const t = todayYmd();
  const list = S.tasks.filter((x) => {
    if (x.done) return x.done_at && ymd(new Date(x.done_at)) === t && (!x.due_date || x.due_date <= t);
    return !x.due_date || x.due_date <= t; // programmate per un altro giorno: stanno in Settimana
  });
  const rank = (x) => (x.done ? 3 : 1);
  // Prima le task da fare, dalla più recente; in fondo le fatte.
  return list.sort((a, b) => rank(a) - rank(b) || b.created_at.localeCompare(a.created_at));
}
const tasksOn = (day) => S.tasks.filter((x) => x.due_date === day).sort((a, b) => (a.due_time || '99').localeCompare(b.due_time || '99'));
const inbox = () => S.captures.filter((c) => c.status === 'inbox');

function taskWhen(x) {
  const t = todayYmd();
  if (!x.due_date) return '';
  if (x.due_date > t) { const l = dayLabel(x.due_date); return `${l.charAt(0).toUpperCase() + l.slice(1)}${x.due_time ? ' alle ' + hhmm(x.due_time) : ''}`; }
  if (x.due_date < t && !x.done) return `In sospeso da ${dayLabel(x.due_date)}`;
  return x.due_time ? `Oggi alle ${hhmm(x.due_time)}` : '';
}

// ---------------------------------------------------------------- Pezzi di interfaccia
function headHtml(date, title, extra = '') {
  if (isWide()) return `<div class="head wide">
    <div>${date ? `<p class="h-date">${esc(date)}</p>` : ""}<h1 class="h-title">${esc(title)}</h1></div>
    ${extra}${captureHtml()}${themeBtnHtml()}
  </div>`;
  // Sole/luna sempre per primo in alto a destra, in ogni sezione (sopra gli altri pulsanti).
  return `<div class="head">
    <div>${date ? `<p class="h-date">${esc(date)}</p>` : ""}<h1 class="h-title">${esc(title)}</h1></div>
    <div class="h-side">${themeBtnHtml()}${extra}</div>
  </div>`;
}

function captureHtml() {
  const u = S.ui;
  const kinds = u.capOpen ? `<div class="kinds"><p>Dove lo metto? Se non scegli: ${defaultKind() === 'task' ? 'To-do' : 'Mente'}</p><div class="chips">${KINDS.map((k) =>
    `<button class="chip ${u.kind === k.id ? 'on' : ''}" data-action="kind" data-id="${k.id}">${k.label}</button>`).join('')}</div></div>` : '';
  const tst = u.toast && !isWide() ? toastHtml('') : '';
  const pics = u.capImgs.length ? `<div class="cap-imgs">${u.capImgs.map((im) => `<div class="cap-img"><img src="${im.url}" alt=""><button data-action="rmCapImg" data-id="${im.id}" aria-label="Togli foto">${I.x}</button></div>`).join('')}</div>` : '';
  return `<div class="capture-wrap">
    ${isWide() ? '' : tst}${isWide() ? '' : kinds}${isWide() ? '' : pics}
    <div class="capture">
      <label for="cap" class="sr-only">Cattura</label>
      <input id="cap" data-model="draft" value="${esc(u.draft)}" placeholder="${u.listening ? 'Sto ascoltando…' : 'Cattura qualcosa…'}" autocomplete="off" enterkeyhint="send">
      ${u.capOpen || u.capImgs.length ? `<button class="round send" data-action="saveCapture" aria-label="Salva">${I.up}</button>` : ''}
      <label class="round pic" title="Foto: scatta, scegli o incolla"><span class="sr-only">Aggiungi foto</span>${I.image}<input id="capFile" type="file" accept="image/*" multiple hidden></label>
      <button class="round mic ${u.listening ? 'on' : ''}" data-action="mic" aria-label="Detta">${I.mic}</button>
    </div>
    ${isWide() && (pics || kinds) ? `<div class="cap-pop">${pics}${kinds}</div>` : ''}
  </div>`;
}

// Barra in basso: indicatore che scivola tra le sezioni, anche trascinando il dito sulla barra.
const BOTTOM = ['briefing', 'oggi', 'settimana', 'spese', 'mente'];
const bottomOf = (v) => v === 'calendario' ? 'settimana' : v === 'corpo' ? 'oggi' : v;
let navPrevIdx = -1;      // posizione dell'indicatore nel render precedente (per animarlo verso la nuova)
let lastView = null;      // sezione mostrata nel render precedente (per l'animazione d'entrata)
let navDrag = null;

function navHtml() {
  const items = [
    { id: 'briefing', label: 'Briefing', icon: I.brief },
    { id: 'oggi', label: 'Oggi', icon: I.sun },
    { id: 'calendario', label: 'Calendario', icon: I.cal, wideOnly: true },
    { id: 'settimana', label: 'Settimana', icon: I.week },
    { id: 'spese', label: 'Spese', icon: I.wallet },
    { id: 'mente', label: 'Mente', icon: I.mind },
    { id: 'corpo', label: 'Corpo', icon: I.heart, wideOnly: true }
  ];
  const bottomView = S.view === 'calendario' ? 'settimana' : S.view === 'corpo' ? 'oggi' : S.view;
  return `
  <nav class="rail" aria-label="Sezioni">
    <div class="logo">${I.logo}</div>
    ${items.map((i) => `<button class="${S.view === i.id ? 'on' : ''}" data-action="go" data-id="${i.id}">${i.icon}${i.label}</button>`).join('')}
    <div class="spacer"></div>
    <button data-action="logout" aria-label="Esci">${I.logout}Esci</button>
  </nav>
  <nav class="nav-bottom" aria-label="Sezioni" style="--i:${navPrevIdx < 0 ? BOTTOM.indexOf(bottomView) : navPrevIdx}">
    <span class="nav-ind" aria-hidden="true"></span>
    ${BOTTOM.map((id) => { const i = items.find((x) => x.id === id); return `<button class="${bottomView === id ? 'on' : ''}" data-action="go" data-id="${id}" ${bottomView === id ? 'aria-current="page"' : ''}>${i.label}</button>`; }).join('')}
  </nav>`;
}

function taskRowHtml(x, opts) {
  const t = todayYmd();
  const moved = false; // le task programmate per altri giorni non sono più in Oggi
  const when = opts && opts.timeOnly === true ? (x.due_time ? `Alle ${hhmm(x.due_time)}` : '') : taskWhen(x);
  const open = S.ui.schedId === x.id;
  const clockCls = open ? 'open' : (x.due_time || moved ? 'set' : '');
  const editing = S.ui.editId === x.id;
  const drag = isWide() && !editing ? ` data-dragtask="${x.id}"` : '';
  return `<div class="task ${x.done ? 'done' : ''} ${moved ? 'moved' : ''} ${x.id === newTaskId ? 'is-new' : ''} ${drag ? 'draggable' : ''}"${drag}>
    <div class="task-line">
      <button class="check-btn" data-action="toggleTask" data-id="${x.id}" aria-pressed="${x.done}" aria-label="${x.done ? 'Segna da fare' : 'Segna fatta'}: ${esc(x.title)}"><span class="check">${x.done ? I.check : ''}</span></button>
      <span class="task-text">
        ${editing
          ? `<label for="edit-${x.id}" class="sr-only">Modifica task</label><input id="edit-${x.id}" class="task-edit" data-model="editText" data-edit="${x.id}" value="${esc(S.ui.editText)}" enterkeyhint="done" autocomplete="off">`
          : `<button class="task-title" data-action="editTask" data-id="${x.id}" title="Tocca per modificare">${esc(x.title)}</button>`}
        ${when && !editing ? `<span class="task-when">${esc(when)}</span>` : ''}
        ${thumbsHtml(x.images)}
      </span>
      <button class="icon-btn mind-btn" data-action="toMind" data-id="${x.id}" aria-label="Sposta nella Mente: ${esc(x.title)}" title="Sposta nella Mente">${I.mind}</button>
      <button class="icon-btn trash" data-action="deleteTask" data-id="${x.id}" aria-label="Elimina: ${esc(x.title)}">${I.trash}</button>
      <button class="icon-btn ${clockCls}" data-action="openSched" data-id="${x.id}" aria-label="Metti in calendario: ${esc(x.title)}">${I.clock}</button>
    </div>
    ${open ? schedHtml() : ''}
  </div>`;
}

function schedHtml() {
  const u = S.ui;
  const base = new Date();
  const days = [0, 1, 2, 3, 4].map((n) => {
    const d = addDays(base, n);
    const id = ymd(d);
    const label = n === 0 ? 'Oggi' : n === 1 ? 'Domani' : `${DOW[dowIdx(d)]} ${d.getDate()}`;
    return `<button class="chip blue ${u.schedDay === id ? 'on' : ''}" data-action="schedDay" data-id="${id}">${label}</button>`;
  }).join('');
  const customDay = [0, 1, 2, 3, 4].every((n) => ymd(addDays(base, n)) !== u.schedDay);
  const times = TIMES.map((h) => `<button class="chip blue ${u.schedTime === h ? 'on' : ''}" data-action="schedTime" data-id="${h}">${h}</button>`).join('');
  const customTime = u.schedTime && !TIMES.includes(u.schedTime);
  return `<div class="sched">
    <p>Quando?</p>
    <div class="chips">${days}
      <label class="chip blue ${customDay ? 'on' : ''}"><span class="sr-only">Altro giorno</span><input type="date" data-model="schedDay" value="${esc(u.schedDay || '')}"></label>
    </div>
    <p>A che ora?</p>
    <div class="chips">${times}
      <label class="chip blue ${customTime ? 'on' : ''}"><span class="sr-only">Altro orario</span><input type="time" data-model="schedTime" value="${esc(u.schedTime || '')}"></label>
      <button class="chip blue ${!u.schedTime ? 'on' : ''}" data-action="schedTime" data-id="">Senza orario</button>
    </div>
    <div class="row-btns">
      <button class="btn grow" data-action="closeSched">Annulla</button>
      <button class="btn primary grow2" data-action="confirmSched">Metti in calendario</button>
    </div>
  </div>`;
}

// Settimana: to-do già programmati (stessa grafica delle task di oggi), della settimana mostrata o tutti, raggruppati per giorno.
function weekTodosHtml(mon) {
  const t = todayYmd(), a = ymd(mon), b = ymd(addDays(mon, 6));
  const all = S.ui.wtAll;
  const list = S.tasks.filter((x) => x.due_date && x.due_date > t && (all || (x.due_date >= a && x.due_date <= b)))
    .sort((x, y) => x.due_date.localeCompare(y.due_date) || (x.done - y.done) || (x.due_time || '99').localeCompare(y.due_time || '99'));
  const open = S.ui.weekTodosOpen !== false;
  const doneN = list.filter((x) => x.done).length;
  let body = '';
  if (open) {
    const groups = [];
    list.forEach((x) => { const g = groups[groups.length - 1]; if (g && g.day === x.due_date) g.items.push(x); else groups.push({ day: x.due_date, items: [x] }); });
    const head = (d) => { const l = dayLabel(d); const dt = parseYmd(d); return `${l.charAt(0).toUpperCase() + l.slice(1)}${all && !['oggi', 'domani'].includes(l) ? ' ' + MONTHS[dt.getMonth()].slice(0, 3) : ''}`; };
    body = `<div class="chips wt-tabs"><button class="chip ${all ? '' : 'on'}" data-action="wtAll" data-id="0">Questa settimana</button><button class="chip ${all ? 'on' : ''}" data-action="wtAll" data-id="1">Tutti i programmati</button></div>
    ${groups.length ? groups.map((g) => `<p class="wt-day">${head(g.day)}</p>${g.items.map((x) => taskRowHtml(x, { timeOnly: true })).join('')}`).join('') : `<p class="empty">${all ? 'Nessun to-do programmato.' : 'Nessun to-do programmato in questa settimana.'}</p>`}`;
  }
  return `<div class="card tasks week-todos ${open ? 'open' : ''}">
    <button class="card-label wt-head" data-action="weekTodos" aria-expanded="${open}"><span>To-do programmati</span><span class="mono">${doneN} / ${list.length} <span class="wt-chev">${I.right}</span></span></button>
    ${body}
  </div>`;
}

function tasksCardHtml() {
  const list = todayTasks();
  const doneN = list.filter((x) => x.done).length;
  return `<div class="card tasks span2">
    <p class="card-label"><span>Task di oggi</span><span class="mono">${doneN} / ${list.length}</span></p>
    ${(S.ui.tasksAll ? list : list.slice(0, 3)).map(taskRowHtml).join('')}
    ${list.length > 3 ? `<button class="more-btn" data-action="tasksAll">${S.ui.tasksAll ? 'Mostra meno' : `Mostra tutte · altre ${list.length - 3}`}</button>` : ''}
    <div class="add-task">
      <span class="plus">${I.plus}</span>
      <label for="newTask" class="sr-only">Nuova task</label>
      <input id="newTask" data-model="newTask" value="${esc(S.ui.newTask)}" placeholder="Aggiungi una task…" autocomplete="off" enterkeyhint="done">
    </div>
  </div>`;
}

// Colore evento: azzurro = calendario personale, verde = Famiglia ma riguarda David, viola = Famiglia.
const evTone = (e) => (e.primary ? 'c-me' : e.david || /david/i.test(e.title || '') ? 'c-david' : 'c-fam');
function timelineHtml(day, withNow) {
  const n = nowHHMM();
  const isToday = day === todayYmd();
  const items = tasksOn(day).filter((x) => x.due_time).map((x) => ({
    time: hhmm(x.due_time), title: x.title, meta: x.done ? 'Fatto' : 'Task', cls: x.done ? 'past' : 'is-task'
  }));
  const evs = eventsOn(day);
  evs.filter((e) => !e.allDay).forEach((e) => items.push({
    time: evTime(e), title: e.title, meta: `${e.calName} · fino alle ${evEnd(e)}`,
    cls: `is-event ${evTone(e)} ${isToday && evEnd(e) <= n ? 'past' : ''}`
  }));
  items.sort((a, b) => a.time.localeCompare(b.time));
  evs.filter((e) => e.allDay).reverse().forEach((e) => items.unshift({ time: '—', title: e.title, meta: `${e.calName} · tutto il giorno`, cls: `is-event ${evTone(e)}` }));
  if (withNow) {
    const idx = items.findIndex((i) => i.time !== '—' && i.time > n);
    const nowRow = { time: 'ora', title: n, meta: 'Adesso', cls: 'now' };
    if (idx < 0) items.push(nowRow); else items.splice(idx, 0, nowRow);
  }
  if (!items.length) return '<p class="empty">Nessun orario. Usa l\'orologio accanto a una task per metterla in calendario.</p>';
  return `<div class="tl">${items.map((i) => `<div class="tl-row ${i.cls}">
    <span class="tl-time">${esc(i.time)}</span>
    <div class="tl-axis"><span class="tl-dot"></span><span class="tl-line"></span></div>
    <div class="tl-body"><span class="tl-title">${esc(i.title)}</span><span class="tl-meta">${esc(i.meta)}</span></div>
  </div>`).join('')}</div>`;
}

function zonesBar(zone) {
  return `<div class="zones" aria-hidden="true">${[1, 2, 3, 4, 5].map((z) => `<span class="${z === zone ? 'on' : z < zone ? 'soft' : ''}"></span>`).join('')}</div>`;
}

function trainingCardHtml(cls = '') {
  const today = activitiesOn(todayYmd());
  let body;
  if (today.length) {
    const a = today[0];
    body = `<span class="act-head">${actIcon(a)}<span class="card-strong">${esc(actLabel(a))} · ${durLabel(a.duration_s)}</span></span>
      <p class="card-label push"><span>Fatto${a.distance_m ? ' · ' + kmLabel(a.distance_m) : ''}${today.length > 1 ? ` · +${today.length - 1}` : ''}</span></p>
      <p class="card-label"><span>${a.avg_hr ? `FC media ${a.avg_hr}` : ''}</span></p>`;
  } else if (garminLinked()) {
    // Nessun allenamento oggi: "Riposo" (la prontezza è già nella scheda Corpo).
    body = `<span class="rest-wrap"><span class="act-icon rest" aria-hidden="true">${I.moon}</span><span class="card-strong rest-big">Riposo</span></span>`;
  } else {
    body = '<p class="card-strong">Garmin</p><p class="card-label push"><span>Da collegare</span></p>';
  }
  return `<button class="card tall tile-btn ${cls}" data-action="go" data-id="corpo">
    <span class="card-label"><span>Allenamento</span></span>${body}</button>`;
}

const SLEEP_Q = (sc) => (sc >= 90 ? 'Ottimo' : sc >= 80 ? 'Buono' : sc >= 60 ? 'Discreto' : 'Scarso');
function avgOf(key) {
  const vals = (S.healthDays || []).filter((d) => d.day !== todayYmd() && d[key] != null).slice(0, 30).map((d) => d[key]);
  return vals.length >= 3 ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}
function vsAvg(key, val, higherIsGood) {
  const a = avgOf(key);
  if (a == null || val == null) return '';
  const d = Math.round(val - a);
  if (d === 0) return '<span class="trend" title="Uguale alla media degli ultimi 30 giorni">=</span>';
  const good = higherIsGood ? d > 0 : d < 0;
  return `<span class="trend ${good ? 'good' : 'bad'}" title="Rispetto alla media degli ultimi 30 giorni">${d > 0 ? '+' : '−'}${Math.abs(d)}</span>`;
}
function metricRow(kind, icon, label, val, unit, trend) {
  return `<div class="m-row"><span class="m-icon ${kind}">${icon}</span><span class="m-label">${label}</span>
    <span class="m-val">${val ?? '—'}${val != null && unit ? `<small>${unit}</small>` : ''}</span>${trend || '<span class="trend"></span>'}</div>`;
}
function bodyCardHtml(cls = 'span2') {
  const h = S.health || {};
  const running = S.garminSync === 'running';
  const linked = garminLinked();
  const hasSleep = !!h.sleep_minutes;
  const note = running ? 'Aggiorno i dati del Garmin…'
    : linked && !hasSleep && S.garminSync === 'done' ? 'Garmin non ha ancora il sonno di stanotte: apri Garmin Connect per sincronizzare l\'orologio, poi aggiorna.' : '';
  const st = [['deep', h.deep_min, 'Profondo'], ['light', h.light_min, 'Leggero'], ['rem', h.rem_min, 'REM'], ['awake', h.awake_min, 'Sveglio']].filter((x) => x[1]);
  const stages = st.length ? `<div class="stage-bar" aria-hidden="true">${st.map(([k, m]) => `<span class="st-${k}" style="flex:${m}"></span>`).join('')}</div>
    <div class="stage-legend">${st.filter(([k]) => k !== 'awake').map(([k, m, l]) => `<span><i class="st-${k}"></i>${l} ${sleepLabel(m)}</span>`).join('')}</div>` : '';
  // Sonno di giorno (riposini da Garmin) + totale delle 24 ore.
  const napMin = h.nap_minutes || 0;
  const napTimes = (Array.isArray(h.naps) ? h.naps : []).filter((n) => n.start && n.end)
    .map((n) => `${hhmm(new Date(n.start).toTimeString())}–${hhmm(new Date(n.end).toTimeString())}`).join(', ');
  const napRow = napMin ? `<span class="nap-row"><span class="m-icon nap" aria-hidden="true">${I.sun}</span>
    <span class="nap-txt"><span class="stat-l">Di giorno</span><span class="nap-v">${napMin >= 60 ? sleepLabel(napMin) : napMin + ' min'}${napTimes ? ` <small>· ${esc(napTimes)}</small>` : ''}</span></span>
    ${hasSleep ? `<span class="nap-tot"><span class="stat-l">Totale</span><span class="nap-v">${sleepLabel(h.sleep_minutes + napMin)}</span></span>` : ''}</span>` : '';
  const rl = h.readiness_level;
  const readyTrend = rl ? `<span class="trend ${['PRIME', 'HIGH'].includes(rl) ? 'good' : ['LOW', 'POOR'].includes(rl) ? 'bad' : ''}">${READY_IT[rl] || ''}</span>` : '';
  return `<div class="card body-card ${cls}">
    <div class="card-label"><span>Corpo</span>
      <span class="card-actions">
        ${linked ? `<button class="mini-btn ${running ? 'spin' : ''}" data-action="garminRefresh" aria-label="Aggiorna dati Garmin" ${running ? 'disabled' : ''}>${I.refresh}</button>
        <button class="link" data-action="go" data-id="corpo">Vedi settimana →</button>` : '<span>Garmin da collegare</span>'}
      </span>
    </div>
    <button class="tile-btn plain sleep-hero" data-action="go" data-id="corpo" aria-label="Apri la sezione Corpo">
      ${hasSleep ? `<span class="sleep-top"><span><span class="stat-l">Stanotte hai dormito</span><span class="sleep-big">${sleepLabel(h.sleep_minutes)}</span></span>
        ${h.sleep_score ? `<span class="pill-badge">Punteggio ${h.sleep_score} · ${SLEEP_Q(h.sleep_score)}</span>` : ''}</span>${stages}${napRow}`
      : `<span class="stat-l">Stanotte</span><span class="card-strong">${linked ? 'Il sonno non è ancora arrivato' : 'Collega Garmin per vedere il sonno'}</span>${napRow}`}
    </button>
    <div class="m-list">
      ${metricRow('heart', I.heartFill, 'FC a riposo', h.resting_hr, ' bpm', vsAvg('resting_hr', h.resting_hr, false))}
      ${metricRow('wave', I.heart, 'HRV notturna', h.hrv, ' ms', vsAvg('hrv', h.hrv, true))}
      ${metricRow('batt', I.battery, 'Body Battery', h.body_battery_wake ?? h.body_battery_high, '', vsAvg('body_battery_wake', h.body_battery_wake, true))}
      ${metricRow('gauge', I.gauge, 'Prontezza', h.readiness, '', readyTrend)}
    </div>
    ${note ? `<p class="sync-note">${note}</p>` : ''}
  </div>`;
}

// Grafico a barre semplice per 7 giorni.
function barsHtml(title, days, key, fmt, note = '') {
  const vals = days.map((d) => d.h?.[key] ?? null);
  const max = Math.max(...vals.filter((v) => v != null), 1);
  const min = key === 'resting_hr' ? Math.max(0, Math.min(...vals.filter((v) => v != null), max) - 8) : 0;
  const last = [...vals].reverse().find((v) => v != null);
  return `<div class="card chart">
    <p class="card-label"><span>${title}</span><span class="mono">${last != null ? fmt(last) : '—'}</span></p>
    <div class="bars">${days.map((d, i) => {
      const v = vals[i];
      const pct = v == null ? 0 : Math.max(6, Math.round(((v - min) / (max - min || 1)) * 100));
      return `<div class="bar-col ${d.today ? 'today' : ''}"><span class="bar-v">${v != null ? fmt(v) : ''}</span><span class="bar-track"><span style="height:${pct}%"></span></span><span class="bar-l ${d.act || ''}">${d.dow}</span></div>`;
    }).join('')}</div>
    ${note ? `<p class="card-label"><span>${note}</span></p>` : ''}
  </div>`;
}

// ---------------------------------------------------------------- Valutazioni Corpo
// Tutto calcolato sul dispositivo dai dati Garmin: confronto con la propria media e pattern nel tempo.
// Sono correlazioni, non diagnosi: le frasi usano "probabilmente", "di solito".
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const quant = (a, q) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
const r0 = (v) => Math.round(v);
const hm = (m) => sleepLabel(Math.round(m));
const sgn = (v, unit = '') => `${v > 0 ? '+' : '−'}${Math.abs(Math.round(v))}${unit}`;
function bodyModel() {
  const H = new Map((S.healthDays || []).map((h) => [h.day, h]));
  const A = new Map();
  (S.activities || []).forEach((a) => {
    const x = A.get(a.day) || { load: 0, dur: 0, n: 0, run: 0 };
    x.load += Number(a.training_load || 0); x.dur += a.duration_s || 0; x.n++; if (RUN_TYPES.includes(a.type)) x.run++;
    A.set(a.day, x);
  });
  const loads = [...A.values()].map((x) => x.load).filter((v) => v > 0);
  return { H, A, p25: quant(loads, 0.25) ?? 30, p75: quant(loads, 0.75) ?? 80, prev: (d) => ymd(addDays(parseYmd(d), -1)) };
}
const intensity = (M, x) => (!x ? 'riposo' : x.load >= M.p75 ? 'intenso' : x.load <= M.p25 ? 'leggero' : 'moderato');
// Allenamento coerente con la prontezza del giorno: intenso solo con prontezza alta, leggero o riposo con prontezza bassa.
function coherent(M, x, readiness) {
  if (readiness == null) return null;
  const k = intensity(M, x);
  if (readiness >= 70) return true;
  if (readiness >= 50) return k !== 'intenso';
  return k === 'riposo' || k === 'leggero';
}
function baseline(M, day, key, n = 30) {
  const v = []; for (let i = 1; i <= n; i++) { const h = M.H.get(ymd(addDays(parseYmd(day), -i))); if (h && h[key] != null) v.push(Number(h[key])); }
  return v.length >= 5 ? avg(v) : null;
}
// Lettura del giorno: cosa si discosta dalla tua media e perché, probabilmente.
function dayReading(M, day) {
  const h = M.H.get(day); if (!h) return null;
  const y = M.prev(day), yx = M.A.get(y), yh = M.H.get(y);
  const out = [];
  const d = (key) => { const b = baseline(M, day, key); return b != null && h[key] != null ? { v: Number(h[key]), b, diff: Number(h[key]) - b } : null; };
  const hrv = d('hrv'), rhr = d('resting_hr'), sl = d('sleep_minutes'), bb = d('body_battery_wake'), rd = d('readiness');
  const causes = (good) => {
    const c = [];
    const k = intensity(M, yx);
    const coh = coherent(M, yx, yh?.readiness);
    if (k === 'riposo') { if (good) c.push('ieri ti sei riposato'); }
    else if (coh === true) c.push(good ? `ieri hai fatto un allenamento ${k} coerente con la tua prontezza (${yh.readiness})` : `ieri hai fatto un allenamento ${k}, anche se adatto alla prontezza (${yh.readiness})`);
    else if (coh === false) c.push(`ieri l'allenamento ${k} era più impegnativo di quanto suggeriva la prontezza (${yh.readiness})`);
    else c.push(`ieri hai fatto un allenamento ${k}`);
    if (sl && Math.abs(sl.diff) >= 20 && (sl.diff > 0) === good) c.push(`stanotte hai dormito ${hm(sl.v)}, ${sl.diff > 0 ? 'più' : 'meno'} del solito (${hm(sl.b)})`);
    return c;
  };
  if (hrv && Math.abs(hrv.diff) >= Math.max(3, hrv.b * 0.06)) {
    const good = hrv.diff > 0;
    const c = causes(good);
    const head = `HRV ${r0(hrv.v)} ms, ${good ? 'sopra' : 'sotto'} la tua media di 30 giorni (${r0(hrv.b)}).`;
    out.push(c.length ? `${head} Probabilmente ${good ? 'aiuta' : 'pesa'} che ${c.join(' e ')}.`
      : `${head} ${good ? '' : 'Ieri eri a riposo e il sonno è nella norma: il calo viene probabilmente da altro (stress, cena tardi, alcol, un po\u2019 di malessere).'}`.trim());
  }
  if (rhr && Math.abs(rhr.diff) >= 2) out.push(`FC a riposo ${r0(rhr.v)}, ${sgn(rhr.diff)} rispetto alla media${rhr.diff > 0 ? ': spesso succede dopo poco sonno, un allenamento duro o un po’ di stanchezza' : ': buon segno di recupero'}.`);
  if (!hrv && sl && Math.abs(sl.diff) >= 30) out.push(`Hai dormito ${hm(sl.v)}, ${sgn(sl.diff, "'")} rispetto alla tua media.`);
  if (rd && h.readiness != null) {
    const k = h.readiness >= 70 ? 'Prontezza alta: oggi va bene anche un allenamento intenso.' : h.readiness >= 50 ? 'Prontezza media: meglio un allenamento moderato.' : 'Prontezza bassa: oggi meglio riposo o qualcosa di leggero.';
    out.push(k);
  }
  return out;
}
// Pattern nel tempo: confronti tra gruppi di giorni, mostrati solo con abbastanza dati e una differenza sensata.
function bodyPatterns(M) {
  // Solo i giorni con dati veri del Forerunner (lo storico più vecchio ha righe vuote).
  const days = [...M.H.keys()].filter((d) => { const h = M.H.get(d); return h.sleep_minutes != null || h.hrv != null; }).sort();
  const pat = [];
  const pair = (label, a, b, key, min, fmt, text) => {
    const va = a.map((d) => M.H.get(d)?.[key]).filter((v) => v != null).map(Number);
    const vb = b.map((d) => M.H.get(d)?.[key]).filter((v) => v != null).map(Number);
    if (va.length < 4 || vb.length < 4) return;
    const ma = avg(va), mb = avg(vb);
    if (Math.abs(ma - mb) < min) return;
    pat.push({ w: Math.abs(ma - mb) / min, t: text(ma, mb, fmt), n: va.length + vb.length });
  };
  // 1. Giorno dopo allenamento vs giorno dopo riposo
  const afterT = days.filter((d) => M.A.get(M.prev(d))), afterR = days.filter((d) => !M.A.get(M.prev(d)) && M.H.has(M.prev(d)));
  pair('hrv', afterT, afterR, 'hrv', 3, r0, (a, b) => `Il giorno dopo un allenamento la tua HRV è di solito ${a > b ? 'più alta' : 'più bassa'} (${r0(a)} contro ${r0(b)} dopo un giorno di riposo).`);
  pair('rd', afterT, afterR, 'readiness', 5, r0, (a, b) => `Dopo un giorno di allenamento la prontezza del mattino è in media ${r0(a)}, dopo un riposo ${r0(b)}.`);
  // 2. Allenamenti intensi vs leggeri
  const hard = days.filter((d) => intensity(M, M.A.get(M.prev(d))) === 'intenso'), easy = days.filter((d) => ['leggero', 'moderato'].includes(intensity(M, M.A.get(M.prev(d)))));
  pair('hrvh', hard, easy, 'hrv', 3, r0, (a, b) => `Dopo gli allenamenti intensi l'HRV del giorno dopo è ${a < b ? 'più bassa' : 'più alta'} che dopo quelli leggeri o moderati (${r0(a)} contro ${r0(b)}).`);
  // 3. Sonno e prontezza / Body Battery
  const sm = quant(days.map((d) => M.H.get(d)?.sleep_minutes).filter((v) => v != null), 0.5);
  if (sm) {
    const thr = Math.max(420, sm); // almeno 7 ore
    const lots = days.filter((d) => (M.H.get(d)?.sleep_minutes ?? -1) >= thr), few = days.filter((d) => { const v = M.H.get(d)?.sleep_minutes; return v != null && v < thr; });
    pair('bb', lots, few, 'body_battery_wake', 6, r0, (a, b) => `Quando dormi almeno ${hm(thr)} ti svegli con Body Battery ${r0(a)}, contro ${r0(b)} nelle notti più corte.`);
    pair('rds', lots, few, 'readiness', 6, r0, (a, b) => `Con almeno ${hm(thr)} di sonno la prontezza del mattino è in media ${r0(a)}, con meno ${r0(b)}.`);
  }
  // 4. Allenarsi con prontezza bassa
  const lowT = days.filter((d) => { const x = M.A.get(M.prev(d)), r = M.H.get(M.prev(d))?.readiness; return x && r != null && r < 50; });
  const okT = days.filter((d) => { const x = M.A.get(M.prev(d)), r = M.H.get(M.prev(d))?.readiness; return x && r != null && r >= 50; });
  pair('low', lowT, okT, 'readiness', 6, r0, (a, b) => `Quando ti alleni con prontezza sotto 50, il giorno dopo la prontezza resta ${a < b ? 'più bassa' : 'simile'} (${r0(a)} contro ${r0(b)}): in quei giorni conviene andare leggero.`);
  // 5. Corsa vs forza
  const runD = days.filter((d) => M.A.get(M.prev(d))?.run), strD = days.filter((d) => { const x = M.A.get(M.prev(d)); return x && !x.run; });
  pair('rs', runD, strD, 'hrv', 3, r0, (a, b) => `Il giorno dopo una corsa l'HRV è ${a > b ? 'più alta' : 'più bassa'} che dopo un allenamento di forza (${r0(a)} contro ${r0(b)}).`);
  // 6. Giorno della settimana con meno sonno (turni)
  const byDow = DOW.map((_, i) => days.filter((d) => dowIdx(parseYmd(d)) === i).map((d) => M.H.get(d)?.sleep_minutes).filter((v) => v != null));
  const dm = byDow.map((v) => (v.length >= 3 ? avg(v) : null));
  const valid = dm.filter((v) => v != null);
  if (valid.length >= 5) {
    const lo = Math.min(...valid), hi = Math.max(...valid);
    if (hi - lo >= 40) {
      const li = dm.indexOf(lo), longD = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'];
      pat.push({ w: (hi - lo) / 40, t: `La notte prima del ${longD[li]} dormi di solito meno: ${hm(lo)} contro ${hm(hi)} nel giorno migliore. Potrebbe dipendere dai turni.`, n: byDow[li].length });
    }
  }
  // 7. Andamento: ultime 2 settimane contro le 2 precedenti
  const recent = days.slice(-14), before = days.slice(-28, -14);
  pair('trh', recent, before, 'hrv', 3, r0, (a, b) => `Tendenza: nelle ultime 2 settimane l'HRV media è ${a > b ? 'salita' : 'scesa'} (${r0(b)} → ${r0(a)}).`);
  pair('trr', recent, before, 'resting_hr', 2, r0, (a, b) => `Tendenza: la FC a riposo è ${a < b ? 'scesa' : 'salita'} nelle ultime 2 settimane (${r0(b)} → ${r0(a)})${a < b ? ', segno di forma in miglioramento' : ''}.`);
  return { list: pat.sort((x, y) => y.w - x.w).slice(0, 5), days: days.length };
}
// Riepilogo della settimana mostrata, rispetto alla precedente.
function weekReading(M, mon) {
  const ids = [0, 1, 2, 3, 4, 5, 6].map((i) => ymd(addDays(mon, i)));
  const prev = ids.map((d) => ymd(addDays(parseYmd(d), -7)));
  const m = (list, key) => avg(list.map((d) => M.H.get(d)?.[key]).filter((v) => v != null).map(Number));
  const out = [];
  const sl = m(ids, 'sleep_minutes'), slp = m(prev, 'sleep_minutes');
  if (sl != null) out.push(`Sonno medio ${hm(sl)}${slp != null && Math.abs(sl - slp) >= 15 ? ` (${sgn(sl - slp, "'")} rispetto alla settimana prima)` : ''}.`);
  const hv = m(ids, 'hrv'), hvp = m(prev, 'hrv');
  if (hv != null && hvp != null && Math.abs(hv - hvp) >= 2) out.push(`HRV media ${r0(hv)} ms, ${hv > hvp ? 'in salita' : 'in calo'} rispetto a ${r0(hvp)}.`);
  const tr = ids.filter((d) => M.A.get(d)), incoh = tr.filter((d) => coherent(M, M.A.get(d), M.H.get(d)?.readiness) === false);
  if (tr.length) out.push(incoh.length ? `${incoh.length} allenament${incoh.length === 1 ? 'o' : 'i'} su ${tr.length} più dur${incoh.length === 1 ? 'o' : 'i'} di quanto suggeriva la prontezza del giorno.` : `Tutti gli allenamenti (${tr.length}) erano coerenti con la prontezza del giorno.`);
  return out;
}
function insightsHtml(mon, isCurrent) {
  const M = bodyModel();
  const today = isCurrent ? dayReading(M, todayYmd()) : null;
  const week = weekReading(M, mon);
  const P = bodyPatterns(M);
  const block = (title, lines) => (lines && lines.length ? `<div class="ins-block"><p class="ins-h">${title}</p>${lines.map((l) => `<p class="ins-l">${esc(l)}</p>`).join('')}</div>` : '');
  return `<div class="card insights">
    <p class="card-label"><span>Valutazioni</span><span>dai tuoi dati Garmin</span></p>
    ${block('Oggi', today)}
    ${block(isCurrent ? 'Questa settimana' : 'Quella settimana', week)}
    ${P.list.length ? block('Pattern nel tempo', P.list.map((x) => x.t)) : `<div class="ins-block"><p class="ins-h">Pattern nel tempo</p><p class="ins-l muted">${P.days < 45 ? `Per trovare pattern affidabili servono più giorni di dati (ora ${P.days}). Compariranno qui man mano.` : 'Nessun pattern netto per ora: i tuoi valori restano simili tra un tipo di giornata e l\u2019altro.'}</p></div>`}
    <p class="ins-foot">Correlazioni dai tuoi numeri, non diagnosi.</p>
  </div>`;
}

function viewCorpo() {
  const off = S.ui.corpoWeek || 0;
  const mon = addDays(mondayOf(new Date()), off * 7);
  const sun = addDays(mon, 6);
  const t = todayYmd();
  const days = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const id = ymd(addDays(mon, i));
    return { id, dow: DOW[i].charAt(0), today: id === t, h: (S.healthDays || []).find((x) => x.day === id) };
  });
  const acts = (S.activities || []).filter((a) => a.day >= ymd(mon) && a.day <= ymd(sun)).sort((a, b) => a.start_time.localeCompare(b.start_time));
  // Giorno colorato come l'icona dell'allenamento: verde corsa, giallo forza (corsa prevale se ci sono entrambi).
  days.forEach((d) => { const da = acts.filter((a) => a.day === d.id); d.act = da.some((a) => RUN_TYPES.includes(a.type)) ? 'run' : da.length ? 'str' : ''; });
  const totS = acts.reduce((s, a) => s + (a.duration_s || 0), 0);
  const totM = acts.reduce((s, a) => s + Number(a.distance_m || 0), 0);
  const load = acts.reduce((s, a) => s + Number(a.training_load || 0), 0);
  const range = `${mon.getDate()} ${MONTHS[mon.getMonth()].slice(0, 3)} – ${sun.getDate()} ${MONTHS[sun.getMonth()].slice(0, 3)}`;
  const last = (S.healthDays || [])[0];
  const hrvNote = last?.hrv_status ? `Stato HRV: ${HRV_IT[last.hrv_status] || last.hrv_status}` : '';
  if (!garminLinked()) {
    return `${headHtml('Garmin', 'Corpo')}
    <div class="card"><p class="card-strong">Garmin non è ancora collegato.</p><p class="empty">Appena la sincronizzazione è attiva, qui trovi allenamenti della settimana, sonno, FC a riposo, HRV e Body Battery.</p></div>`;
  }
  return `${headHtml(range, 'Corpo', `<div class="week-nav">
      <button data-action="corpoWeek" data-id="-1" aria-label="Settimana precedente">${I.left}</button>
      <button data-action="corpoWeek" data-id="1" aria-label="Settimana successiva" ${off >= 0 ? 'disabled' : ''}>${I.right}</button></div>`)}
  <div class="grid2" style="grid-template-columns:repeat(4,minmax(0,1fr))">
    <div class="card"><p class="stat-l">Allenamenti</p><p class="stat-v">${acts.length}</p></div>
    <div class="card"><p class="stat-l">Tempo</p><p class="stat-v">${durLabel(totS) || '0\''}</p></div>
    <div class="card"><p class="stat-l">Distanza</p><p class="stat-v">${totM ? (totM / 1000).toLocaleString('it-IT', { maximumFractionDigits: 1 }) : '0'}</p></div>
    <div class="card"><p class="stat-l">Carico</p><p class="stat-v">${Math.round(load)}</p></div>
  </div>
  <div class="card">
    <p class="card-label"><span>Allenamenti della settimana</span></p>
    <div class="list">${acts.map((a) => {
      return `<div class="li">${actIcon(a)}<div class="li-main">
        <span class="li-title">${esc(actLabel(a))}${a.name && a.name !== actLabel(a) ? ` <span class="muted">· ${esc(a.name)}</span>` : ''}</span>
        <span class="li-meta">${dayLabel(a.day)} · ${durLabel(a.duration_s)}${a.distance_m ? ' · ' + kmLabel(a.distance_m) : ''}${a.avg_hr ? ` · FC ${a.avg_hr}` : ''}${a.aerobic_te ? ` · TE ${String(a.aerobic_te).replace('.', ',')}` : ''}</span>
      </div></div>`;
    }).join('') || '<p class="empty">Nessun allenamento questa settimana.</p>'}</div>
  </div>
  <div class="charts">
    ${barsHtml('Sonno', days, 'sleep_minutes', sleepLabel)}
    ${barsHtml('FC a riposo', days, 'resting_hr', (v) => String(v))}
    ${barsHtml('HRV notturna', days, 'hrv', (v) => String(v), hrvNote)}
    ${barsHtml('Body Battery al risveglio', days, 'body_battery_wake', (v) => String(v))}
  </div>
  ${insightsHtml(mon, off === 0)}`;
}

function nextCardHtml() {
  const n = nowHHMM();
  const day = todayYmd();
  const cands = tasksOn(day).filter((x) => x.due_time && !x.done && hhmm(x.due_time) >= n).map((x) => ({ time: hhmm(x.due_time), title: x.title, meta: 'Task' }))
    .concat(eventsOn(day).filter((e) => !e.allDay && evEnd(e) > n).map((e) => ({ time: evTime(e), title: e.title, meta: evTime(e) < n ? `In corso · fino alle ${evEnd(e)}` : e.calName })));
  cands.sort((a, b) => a.time.localeCompare(b.time));
  const next = cands[0];
  const hadToday = tasksOn(day).some((x) => x.due_time) || eventsOn(day).some((e) => !e.allDay);
  return `<button class="card tall tile-btn" data-action="toggleDay" aria-expanded="${S.ui.showDay}">
    <span class="card-label"><span>Prossimo</span></span>
    ${next ? `<span class="card-big">${next.time}</span><span class="card-strong push">${esc(next.title)}</span><span class="tl-meta">${esc(next.meta)}</span>`
      : `<span class="done-badge" aria-hidden="true">${I.checkBig}</span><span class="card-strong push">${hadToday ? 'Per oggi hai fatto tutto' : 'Giornata libera'}</span>${hadToday ? '' : '<span class="tl-meta">Nessun impegno oggi</span>'}`}
    <span class="link">${S.ui.showDay ? 'Chiudi giornata ↑' : 'Vedi giornata ↓'}</span>
  </button>`;
}

function inboxBarHtml() {
  const n = inbox().length;
  return `<button class="inbox-bar span2" data-action="go" data-id="settimana">
    <span class="mono">${n}</span><span class="grow">${n === 1 ? 'Spunto da smistare' : 'Spunti da smistare'}</span><span class="go">Smista ora →</span>
  </button>`;
}

function inboxListHtml(limit = 6, withActions = false, dayForPlan = null) {
  const items = inbox().filter((c) => !c._out); // quelle in uscita: se si ridisegna a metà animazione non ricompaiono
  if (!items.length) return '<p class="empty">Niente da smistare.</p>';
  const lbl = dayForPlan ? dayLabel(dayForPlan) : '';
  return `<div class="list">${items.slice(0, limit).map((c) => `<div class="li" data-inbox="${c.id}">
    <div class="li-main"><span class="li-title">${esc(c.body)}</span>${thumbsHtml(c.images)}<span class="tag ${c.kind}">${KIND_LABEL[c.kind]}</span></div>
    ${withActions ? `<button class="small-btn" data-action="planCapture" data-id="${c.id}">Metti ${esc(lbl)}</button>
      <button class="small-btn ghost" data-action="archiveCapture" data-id="${c.id}" aria-label="Sposta in Mente">Mente</button>` : ''}
  </div>`).join('')}</div>${items.length > limit ? `<p class="empty">+${items.length - limit} altri</p>` : ''}`;
}

// ---------------------------------------------------------------- Calendario (mese)
function monthGridHtml(offset, sel, compact = false) {
  const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + offset);
  const y = base.getFullYear(), m = base.getMonth();
  const first = new Date(y, m, 1);
  const days = new Date(y, m + 1, 0).getDate();
  const lead = dowIdx(first);
  const t = todayYmd();
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(`<div class="cell out"><span class="n">${addDays(first, i - lead).getDate()}</span></div>`);
  for (let d = 1; d <= days; d++) {
    const id = ymd(new Date(y, m, d));
    const items = eventsOn(id).map((e) => ({ cls: evTone(e), time: e.allDay ? '' : evTime(e), title: e.title }))
      .concat(tasksOn(id).map((x) => ({ cls: x.done ? 'done' : '', time: x.due_time ? hhmm(x.due_time) : '', title: x.title })));
    const max = compact ? 2 : 3;
    const evs = items.slice(0, max).map((x) => `<span class="ev ${x.cls}">${x.time ? x.time + ' ' : ''}${esc(x.title)}</span>`).join('');
    const more = items.length > max ? `<span class="more">+${items.length - max}</span>` : '';
    const dots = items.length ? `<span class="dots">${items.slice(0, 3).map(() => '<i></i>').join('')}</span>` : '';
    cells.push(`<button class="cell ${id === sel ? 'sel' : ''} ${id === t ? 'today' : ''} ${id < t ? 'past' : ''}" data-action="calSel" data-id="${id}"><span class="n">${d}</span>${evs}${more}${dots}</button>`);
  }
  let k = 1;
  while (cells.length % 7) cells.push(`<div class="cell out"><span class="n">${k++}</span></div>`);
  return `<div class="cal-wd">${DOW.map((w) => `<span>${w}</span>`).join('')}</div><div class="cal-grid">${cells.join('')}</div>`;
}
const monthTitle = (offset) => { const b = new Date(); b.setDate(1); b.setMonth(b.getMonth() + offset); return `${MONTHS[b.getMonth()].replace(/^./, (c) => c.toUpperCase())} ${b.getFullYear()}`; };

function dayPanelHtml(day) {
  const d = parseYmd(day);
  const diff = Math.round((d - parseYmd(todayYmd())) / 864e5);
  const sub = diff === 0 ? 'Oggi' : diff === 1 ? 'Domani' : diff < 0 ? 'Passato' : `Tra ${diff} giorni`;
  const list = tasksOn(day);
  const evs = eventsOn(day);
  return `<div class="card">
    <p class="card-label"><span>${sub}</span></p>
    <h2 style="margin:0;font-size:18px;font-weight:600">${longDate(d)}</h2>
    ${!list.length && !evs.length ? `<p class="empty">Giornata libera.${isWide() ? ' Trascina qui una task per darle un orario.' : ''}</p>` : ''}
    ${evs.length || list.some((x) => x.due_time) || isWide() ? dayBlocksHtml(day, evs, list, isWide()) : ''}
    ${list.length ? `<div>${list.map(taskRowHtml).join('')}</div>` : ''}
  </div>`;
}

// Vista a blocchi di tempo: altezza = durata, così si vedono gli spazi liberi tra un impegno e l'altro.
const PPH = 46; // pixel per ora
const toMin = (d) => d.getHours() * 60 + d.getMinutes();
const durText = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? pad(m % 60) : ''}` : `${m}'`);
function dayBlocksHtml(day, evs, tasks = [], grid = false) {
  const allDay = evs.filter((e) => e.allDay);
  const items = evs.filter((e) => !e.allDay).map((e) => {
    const st = new Date(e.start), en = new Date(e.end);
    const a = toMin(st);
    const b = ymd(en) > day ? 24 * 60 : Math.max(a + 15, toMin(en)); // oltre mezzanotte: fino a fine giornata
    return { a, b, title: e.title, tone: evTone(e), meta: `${evTime(e)} – ${evEnd(e)}`, sub: e.calName, ev: e };
  });
  tasks.filter((x) => x.due_time).forEach((x) => {
    const [h, m] = hhmm(x.due_time).split(':').map(Number); const a = h * 60 + m;
    items.push({ a, b: Math.min(a + 30, 24 * 60), title: x.title, tone: 'c-task' + (x.done ? ' done' : ''), meta: `${hhmm(x.due_time)} · task`, sub: '', task: x });
  });
  const chips = allDay.length ? `<div class="tb-allday">${allDay.map((e) => `<button class="tb-chip ${evTone(e)}" data-action="evOpen" data-id="${esc(evKey(e))}">${esc(e.title)}</button>`).join('')}</div>` : '';
  if (!items.length && !grid) return chips;
  items.sort((x, y) => x.a - y.a || y.b - x.b);
  // Colonne per gli eventi sovrapposti (per gruppi che si toccano).
  let group = [], groupEnd = -1;
  const flush = () => { const n = Math.max(...group.map((g) => g.col)) + 1; group.forEach((g) => { g.n = n; }); group = []; };
  items.forEach((it) => {
    if (group.length && it.a >= groupEnd) flush();
    const cols = []; group.forEach((g) => { if (g.b > it.a) cols[g.col] = true; });
    let c = 0; while (cols[c]) c++;
    it.col = c; group.push(it); groupEnd = Math.max(groupEnd, it.b);
  });
  if (group.length) flush();
  const h0 = items.length ? Math.min(8, Math.floor(items[0].a / 60)) : 8;
  const h1 = items.length ? Math.max(22, Math.ceil(Math.max(...items.map((i) => i.b)) / 60)) : 22;
  const y = (m) => ((m - h0 * 60) / 60) * PPH;
  // Spazi liberi tra un impegno e l'altro (da 30 minuti in su).
  const gaps = []; let end = items.length ? items[0].b : 0;
  items.forEach((it) => { if (it.a - end >= 30) gaps.push([end, it.a]); end = Math.max(end, it.b); });
  const hours = []; for (let h = h0; h <= h1; h++) hours.push(`<div class="tb-hour" style="top:${y(h * 60)}px"><span>${pad(h % 24)}</span></div>`);
  const now = new Date(); const nm = toMin(now);
  const nowLine = day === todayYmd() && nm >= h0 * 60 && nm <= h1 * 60 ? `<div class="tb-now" style="top:${y(nm)}px"></div>` : '';
  return `${chips}<div class="tb" data-day="${day}" data-h0="${h0}" data-h1="${h1}" style="height:${(h1 - h0) * PPH}px">
    ${hours.join('')}
    <div class="tb-lane">
      ${gaps.map(([a, b]) => `<div class="tb-gap" style="top:${y(a)}px;height:${y(b) - y(a)}px"><span>Libero · ${durText(b - a)}</span></div>`).join('')}
      ${items.map((it) => {
        const h = Math.max(20, y(it.b) - y(it.a) - 2);
        const edit = it.ev ? ` data-evkey="${esc(evKey(it.ev))}"` : it.task && isWide() ? ` data-dragtask="${it.task.id}"` : '';
        return `<div class="tb-ev ${it.tone} ${h < 34 ? 'short' : ''} ${it.ev || (it.task && isWide()) ? 'editable' : ''}"${edit} style="top:${y(it.a) + 1}px;height:${h}px;left:calc(${(it.col / it.n) * 100}% + 2px);width:calc(${100 / it.n}% - 4px)" title="${esc(it.title)} · ${esc(it.meta)}">
          <span class="tb-t">${esc(it.title)}</span><span class="tb-m">${esc(it.meta)}${it.sub ? ' · ' + esc(it.sub) : ''}</span>${it.ev ? '<span class="tb-rs" aria-hidden="true"></span>' : ''}</div>`;
      }).join('')}
      ${nowLine}
    </div>
  </div>`;
}

// ---- Modifica eventi (due vie con Google Calendar)
const evKey = (e) => `${e.cal}|${e.id}`;
const findEv = (k) => S.events.find((e) => evKey(e) === k);
const localDT = (d) => `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
const addDaysYmd = (day, n) => ymd(addDays(parseYmd(day), n));
// Aggiorna subito in Jarvis e poi su Google; se Google rifiuta, torna com'era.
async function saveEvent(e, { title, start, end }) {
  const before = { title: e.title, start: e.start, end: e.end };
  const payload = { calendarId: e.cal, eventId: e.id };
  if (title != null && title !== e.title) { payload.title = title; e.title = title; }
  if (start && end) {
    if (e.allDay) { payload.start = { date: start }; payload.end = { date: end }; }
    else { payload.start = { dateTime: localDT(start) }; payload.end = { dateTime: localDT(end) }; }
    e.start = e.allDay ? start : start.toISOString(); e.end = e.allDay ? end : end.toISOString();
  }
  render();
  if (!payload.title && !payload.start) return;
  try {
    await gcal('updateEvent', payload);
  } catch (err) {
    Object.assign(e, before); render();
    toast('Calendario: ' + err.message);
  }
}
function evEditorHtml() {
  const k = S.ui.evEdit; if (!k) return '';
  const e = findEv(k); if (!e) { S.ui.evEdit = null; return ''; }
  const u = S.ui;
  return `<div class="ev-sheet-bg" data-action="evCancel"></div>
  <div class="ev-sheet card ${evTone(e)}" role="dialog" aria-label="Modifica evento">
    <p class="card-label"><span><span class="ev-dot ${evTone(e)}"></span> ${esc(e.calName)}</span></p>
    <label for="evTitle" class="sr-only">Titolo</label>
    <input id="evTitle" class="field ev-title-in" data-model="evTitle" value="${esc(u.evTitle)}" placeholder="Titolo" autocomplete="off" enterkeyhint="done">
    <div class="form-row">
      <label class="ev-f"><span>Giorno</span><input type="date" class="field" data-model="evDay" value="${esc(u.evDay)}"></label>
      ${e.allDay ? '' : `<label class="ev-f"><span>Inizio</span><input type="time" class="field" data-model="evStart" value="${esc(u.evStart)}" step="300"></label>
      <label class="ev-f"><span>Fine</span><input type="time" class="field" data-model="evEnd" value="${esc(u.evEnd)}" step="300"></label>`}
    </div>
    <div class="row-btns"><button class="btn ev-del" data-action="evDelete" aria-label="Elimina evento" title="Elimina evento">${I.trash}</button><button class="btn grow" data-action="evCancel">Annulla</button><button class="btn primary grow2" data-action="evSave">Salva</button></div>
  </div>`;
}

function eventListHtml(evs) {
  return `<div class="list">${evs.map((e) => `<div class="li">
    <span class="ev-dot ${evTone(e)}"></span>
    <div class="li-main"><span class="li-title">${esc(e.title)}</span><span class="li-meta">${e.allDay ? 'Tutto il giorno' : `${evTime(e)} – ${evEnd(e)}`} · ${esc(e.calName)}${e.location ? ' · ' + esc(e.location) : ''}</span></div>
  </div>`).join('')}</div>`;
}

function gcalCardHtml(cls = 'span2') {
  if (!S.gcal.loaded || S.gcal.connected) return '';
  return `<div class="card ${cls}">
    <p class="card-label"><span>Google Calendar</span><span>anche Notion Calendar</span></p>
    <p class="card-strong">Collega il calendario per vedere i tuoi eventi qui e mettere in calendario le task.</p>
    ${S.gcal.configured ? '' : '<p class="card-label"><span>Se non funziona: controlla le chiavi Google nei segreti di Supabase.</span></p>'}
    <button class="btn primary" data-action="connectGoogle">Collega Google Calendar</button>
  </div>`;
}

function calendarsCardHtml() {
  if (!S.gcal.connected) return gcalCardHtml('');
  return `<div class="card">
    <p class="card-label"><span>Calendari mostrati</span></p>
    <div class="chips">${S.gcal.calendars.map((c) => `<button class="chip ${c.enabled ? 'on' : ''}" data-action="toggleCal" data-id="${esc(c.calendar_id)}">${esc(c.is_primary ? 'Personale' : c.summary)}</button>`).join('')}</div>
  </div>`;
}

// ---------------------------------------------------------------- Viste
// Turno del giorno: righe "GG/MM/AAAA · codice · HH:MM–HH:MM · postazione · HH:MM–HH:MM" della nota "Turni ADR" (la scrive l'automazione serale).
// Più postazioni nello stesso turno: in ordine, separate da " + ". Il secondo orario, facoltativo, è quello della prima: da lì viene la durata.
// Se nella nota manca oggi, valgono gli eventi "Turno …" del calendario principale. Senza turni la scheda non compare.
function shiftList() {
  const rows = [];
  for (const line of (S.shiftNote?.body || '').split('\n')) {
    const m = line.match(/^\s*(\d\d)\/(\d\d)\/(\d{4})\s*·\s*([^·]+?)\s*·\s*([^·]+?)\s*·\s*([^·]+?)(?:\s*·\s*([^·]+?))?\s*$/);
    if (!m) continue;
    const [, d, mo, y, code, hours, post, postHours] = m;
    const h = hours.match(/^(\d\d):(\d\d)\s*[–-]\s*(\d\d):(\d\d)$/);
    const row = { day: `${y}-${mo}-${d}`, title: h ? `Turno ${code}` : code, posts: post === '-' ? [] : post.split(/\s+\+\s+/).filter(Boolean) };
    if (h) {
      row.start = new Date(+y, mo - 1, +d, +h[1], +h[2]);
      row.end = new Date(+y, mo - 1, +d, +h[3], +h[4]);
      if (row.end <= row.start) row.end.setDate(row.end.getDate() + 1); // finisce dopo mezzanotte
    }
    const p = row.posts.length && (postHours || '').match(/^(\d\d):(\d\d)\s*[–-]\s*(\d\d):(\d\d)$/);
    if (p) {
      const min = ((+p[3] * 60 + +p[4]) - (+p[1] * 60 + +p[2]) + 1440) % 1440; // anche a cavallo di mezzanotte
      if (min) { row.postMin = min; row.postFrom = `${p[1]}:${p[2]}`; row.postTo = `${p[3]}:${p[4]}`; }
    }
    rows.push(row);
  }
  if (rows.some((x) => x.day === todayYmd())) return rows.sort((a, b) => a.day.localeCompare(b.day));
  return S.events.filter((e) => e.primary && !e.allDay && !e.taskId && /^turno\b/i.test(e.title || '') && !evGone.has(`${e.cal}|${e.id}`))
    .map((e) => ({ day: ymd(new Date(e.start)), title: e.title, posts: e.location ? [e.location] : [], start: new Date(e.start), end: new Date(e.end) }))
    .sort((a, b) => a.start - b.start);
}
const postDur = (min) => [min >= 60 ? `${Math.floor(min / 60)} h` : '', min % 60 ? `${min % 60} min` : ''].filter(Boolean).join(' ');
function shiftCardHtml() {
  const now = Date.now(), day = todayYmd();
  const t2 = (d) => d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  const shifts = shiftList();
  const today = shifts.find((e) => e.day === day);
  const work = today?.start ? today : null;
  const next = shifts.find((e) => e.start && e.day > day);
  if (!today && !next) return '';
  const state = !work ? '' : work.end <= now ? 'Finito' : work.start <= now ? 'In corso' : 'Oggi';
  const nextLabel = next ? `Prossimo: ${next.day === ymd(addDays(new Date(), 1)) ? 'domani' : longDate(parseYmd(next.day)).toLowerCase()}, ${t2(next.start)}–${t2(next.end)}` : '';
  return `<button class="card span2 tile-btn" id="shiftCard" data-action="toggleDay" aria-expanded="${S.ui.showDay}">
    <span class="card-label"><span>${work ? esc(work.title) : 'Turno'}</span><span>${state}</span></span>
    ${work ? `<span class="card-big">${t2(work.start)}–${t2(work.end)}</span>` : `<span class="card-strong">${today ? `Oggi ${esc(today.title.toLowerCase())}` : 'Nessun turno oggi'}</span>`}
    ${work && !work.posts.length ? '<span class="card-strong">Postazione non ancora disponibile</span>' : ''}
    ${work?.posts.length ? `<span class="shift-posts">${work.posts.map((p, i) => `<span class="shift-post"><span class="n">${i + 1}</span><span><span class="card-strong">${esc(p)}</span>${!i && work.postMin ? `<span class="tl-meta">${postDur(work.postMin)} · ${work.postFrom}–${work.postTo}</span>` : ''}</span></span>`).join('')}</span>` : ''}
    ${nextLabel ? `<span class="tl-meta">${nextLabel}${next.posts.length ? ' · ' + esc(next.posts[0]) + (next.postMin ? ` (${postDur(next.postMin)})` : '') + next.posts.slice(1).map((p) => ', ' + esc(p)).join('') : ''}</span>` : ''}
  </button>`;
}

// Briefing del mattino (tabella briefings, scritta dall'attività programmata): copertina con frase e dati del giorno,
// "Oggi" come linea del tempo, poi una scheda per argomento. Frecce nella copertina per i giorni passati.
const BRIEF_SECTIONS = {
  'Urgente': { icon: 'alert', tone: 'urgent' }, 'Oggi': { icon: 'sun', tone: 'blue' }, 'Corpo': { icon: 'heart', tone: 'green' },
  'Dalle mail': { icon: 'mail', tone: 'violet' }, 'Smistato': { icon: 'tray', tone: 'gray' }, 'Settimana': { icon: 'week', tone: 'amber' }, 'Note': { icon: 'brief', tone: 'gray' }
};
const BRIEF_ORDER = Object.keys(BRIEF_SECTIONS);
const briefText = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
// "12:15 Cosa" o "**10:00–11:00** Cosa" → { from, to, text }
function briefTime(t) {
  const m = String(t ?? '').match(/^\**(\d{1,2}):(\d{2})(?:\s*[–-]\s*(\d{1,2}):(\d{2}))?\**\s*[·:]?\s+([\s\S]+)$/);
  if (!m) return { text: String(t ?? '') };
  const from = `${pad(+m[1])}:${m[2]}`, to = m[3] ? `${pad(+m[3])}:${m[4]}` : '';
  return { from, to, text: m[5].charAt(0).toUpperCase() + m[5].slice(1) };
}
function briefTimeline(xs, day) {
  const rows = xs.map(briefTime).sort((a, b) => (a.from || '99').localeCompare(b.from || '99')); // senza orario in fondo
  const now = nowHHMM(), t = todayYmd();
  // Senza fine: vale mezz'ora. Se la fine è prima dell'inizio, finisce dopo mezzanotte.
  const endOf = (r) => {
    if (r.to) return r.to < r.from ? '24:00' : r.to;
    const m = +r.from.slice(0, 2) * 60 + +r.from.slice(3) + 30;
    return m >= 1440 ? '24:00' : `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  };
  const past = (r) => !!r.from && day === t && endOf(r) <= now;
  const cur = day === t ? rows.filter((r) => r.from && !past(r)).sort((a, b) => a.from.localeCompare(b.from))[0] : null;
  return `<ol class="bt">${rows.map((r) => {
    const live = r === cur && r.from <= now;
    return `<li class="${past(r) ? 'past' : ''} ${r === cur ? 'cur' : ''} ${r.from ? '' : 'free'}">
      <span class="bt-t">${r.from || ''}${r.to ? `<small>${r.to}</small>` : ''}</span><span class="bt-dot" aria-hidden="true"></span>
      <span class="bt-x">${briefText(r.text)}${r === cur ? `<em>${live ? 'In corso' : 'Prossimo'}</em>` : ''}</span></li>`;
  }).join('')}</ol>`;
}
// Mail: mittente in evidenza, sotto cosa conta. Altre sezioni: righe semplici, con l'orario in una pastiglia.
function briefRows(k, xs) {
  return `<ul class="brief-list">${xs.map((x) => {
    const m = k === 'Dalle mail' && String(x).match(/^\*\*(.+?):?\*\*:?\s*([\s\S]+)$/);
    if (m) return `<li class="brief-mail"><span class="brief-av" aria-hidden="true">${esc([...m[1]][0].toUpperCase())}</span><span><strong>${esc(m[1])}</strong><span>${briefText(m[2].charAt(0).toUpperCase() + m[2].slice(1))}</span></span></li>`;
    const r = briefTime(x);
    return `<li>${r.from ? `<span class="brief-pill">${r.from}${r.to ? '–' + r.to : ''}</span>` : ''}<span>${briefText(r.text)}</span></li>`;
  }).join('')}</ul>`;
}
// Turno completo nella copertina: codice, orario, tutte le postazioni e (solo per oggi) stato e prossimo turno.
function briefShiftHtml(day) {
  const t2 = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const shifts = shiftList(), sh = shifts.find((x) => x.day === day), isToday = day === todayYmd(), now = Date.now();
  const next = isToday ? shifts.find((x) => x.start && x.day > day) : null;
  if (!sh && !next) return '';
  const work = sh?.start ? sh : null;
  const state = !work || !isToday ? '' : work.end <= now ? 'Finito' : work.start <= now ? 'In corso' : 'Oggi';
  const posts = (x) => x.posts.map((p, i) => esc(p) + (!i && x.postMin ? ` (${postDur(x.postMin)})` : '')).join(', ');
  const nextDay = next && (next.day === ymd(addDays(new Date(), 1)) ? 'domani' : longDate(parseYmd(next.day)).toLowerCase());
  return `<section class="brief-shift" aria-label="Turno">
    <p class="bs-top"><span>${work ? esc(work.title) : 'Turno'}</span><span>${state}</span></p>
    <p class="bs-big">${work ? `${t2(work.start)}–${t2(work.end)}` : sh ? esc(sh.title) : 'Nessun turno oggi'}</p>
    ${work?.posts.length ? `<ol>${work.posts.map((p, i) => `<li><span>${i + 1}</span><span><strong>${esc(p)}</strong>${!i && work.postMin ? `<small>${postDur(work.postMin)} · ${work.postFrom}–${work.postTo}</small>` : ''}</span></li>`).join('')}</ol>` : ''}
    ${work && !work.posts.length && isToday ? '<p class="bs-next">Postazione non ancora disponibile</p>' : ''}
    ${next ? `<p class="bs-next">Prossimo: ${nextDay}, ${t2(next.start)}–${t2(next.end)}${next.posts.length ? ' · ' + posts(next) : ''}</p>` : ''}
  </section>`;
}
function viewBriefing() {
  const list = S.briefings, t = todayYmd();
  const at = Math.max(0, list.findIndex((x) => x.day === S.ui.briefDay));
  const b = list[at];
  if (!b) return `${headHtml(longDate(new Date()), 'Briefing')}<div class="card"><p class="empty">Il primo briefing arriva domattina, verso le 6:45.</p></div>${shiftCardHtml()}`;
  const groups = new Map();
  for (const x of Array.isArray(b.items) ? b.items : []) {
    if (!x?.text) continue;
    const k = x.section || 'Note';
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(x.text);
  }
  const rank = (k) => { const i = BRIEF_ORDER.indexOf(k); return i < 0 ? BRIEF_ORDER.length : i; };
  const sections = [...groups].sort((x, y) => rank(x[0]) - rank(y[0]));
  const older = list[at + 1], newer = list[at - 1];
  // Dati del giorno presi dall'app (aggiornati anche dopo l'arrivo del briefing).
  const h = S.healthDays.find((x) => x.day === b.day);
  const stats = [
    h?.sleep_minutes && ['Sonno', sleepLabel(h.sleep_minutes)],
    h?.readiness != null && ['Prontezza', h.readiness]
  ].filter(Boolean);
  const eyebrow = b.day === t ? 'Il punto di oggi' : newer ? 'Briefing passato' : 'Ultimo briefing';
  const card = ([k, xs]) => {
    const c = BRIEF_SECTIONS[k] || BRIEF_SECTIONS.Note;
    return `<section class="card brief-card tone-${c.tone}"><h2><span class="brief-ic">${I[c.icon]}</span>${esc(k)}</h2>${k === 'Oggi' ? briefTimeline(xs, b.day) : briefRows(k, xs)}</section>`;
  };
  const main = sections.filter(([k]) => k === 'Urgente' || k === 'Oggi'), side = sections.filter(([k]) => k !== 'Urgente' && k !== 'Oggi');
  return `${headHtml(longDate(parseYmd(b.day)), 'Briefing')}
  <div class="brief">
    <div class="brief-hero">
      <div class="brief-bar"><span>${eyebrow}</span>${list.length > 1 ? `<span class="brief-nav">
        <button data-action="briefDay" data-id="${older?.day || ''}" aria-label="Briefing precedente" ${older ? '' : 'disabled'}>${I.left}</button>
        <button data-action="briefDay" data-id="${newer?.day || ''}" aria-label="Briefing successivo" ${newer ? '' : 'disabled'}>${I.right}</button></span>` : ''}</div>
      <p class="brief-line">${briefText(b.headline)}</p>
      ${!newer && b.day !== t ? '<p class="brief-note">Quello di oggi non è ancora arrivato.</p>' : ''}
      ${briefShiftHtml(newer ? b.day : t)}
      ${stats.length ? `<dl class="brief-stats">${stats.map(([l, v]) => `<div><dt>${l}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
    </div>
    <div class="brief-cols ${main.length && side.length ? '' : 'one'}">
      ${main.length ? `<div>${main.map(card).join('')}</div>` : ''}${side.length ? `<div>${side.map(card).join('')}</div>` : ''}
    </div>
  </div>`;
}

function viewOggi() {
  const d = new Date();
  const wide = isWide();
  const toggled = S.ui.showDay ? `<div class="card span2"><p class="card-label"><span>La tua giornata</span></p>${timelineHtml(todayYmd(), true)}</div>` : '';
  if (!wide) {
    return `${headHtml(longDate(d), 'Oggi')}
    <div class="grid2">
      ${shiftCardHtml()}
      ${nextCardHtml()}
      ${trainingCardHtml()}
      ${toggled}
      ${tasksCardHtml()}
      ${gcalCardHtml()}
      ${inboxBarHtml()}
      ${bodyCardHtml()}
    </div>`;
  }
  return `${headHtml(longDate(d), 'Oggi')}
  <div class="desk">
    <div class="desk-left">
      <div class="grid2">${shiftCardHtml()}${nextCardHtml()}${trainingCardHtml()}${toggled}${tasksCardHtml()}${gcalCardHtml()}${bodyCardHtml()}</div>
      <div class="card"><p class="card-label"><span>Da smistare</span><span class="mono">${inbox().length}</span></p>${inboxListHtml(5)}
        <button class="link" data-action="go" data-id="settimana" style="align-self:flex-start">Smista in Settimana →</button></div>
    </div>
    <div class="desk-right">
      <div class="cal">
        <div class="cal-head">
          <button class="sq" data-action="month" data-id="-1" aria-label="Mese precedente">${I.left}</button>
          <h2 style="margin:0;font-size:18px;font-weight:600;min-width:150px">${monthTitle(S.ui.monthOffset)}</h2>
          <button class="sq" data-action="month" data-id="1" aria-label="Mese successivo">${I.right}</button>
          <button class="link" data-action="go" data-id="calendario" style="margin-left:8px">Apri a tutto schermo →</button>
        </div>
        ${monthGridHtml(S.ui.monthOffset, S.ui.calSel, true)}
      </div>
      ${dayPanelHtml(S.ui.calSel)}
    </div>
  </div>`;
}

function viewCalendario() {
  return `<div class="head ${isWide() ? 'wide' : ''}">
    <div class="cal-head">
      <button class="sq" data-action="month" data-id="-1" aria-label="Mese precedente">${I.left}</button>
      <h1>${monthTitle(S.ui.monthOffset)}</h1>
      <button class="sq" data-action="month" data-id="1" aria-label="Mese successivo">${I.right}</button>
      <button class="btn" data-action="monthToday">Oggi</button>
    </div>
    ${isWide() ? captureHtml() : ''}
  </div>
  <div class="cal-wrap">
    <div class="cal">${monthGridHtml(S.ui.monthOffset, S.ui.calSel)}</div>
    <div class="cal-side">
      ${isWide() ? tasksCardHtml() : ''}
      ${dayPanelHtml(S.ui.calSel)}
      ${calendarsCardHtml()}
      <div class="card"><p class="card-label"><span>Da smistare · metti nel giorno scelto</span><span class="mono">${inbox().length}</span></p>${inboxListHtml(8, true, S.ui.calSel)}</div>
    </div>
  </div>`;
}

function viewSettimana() {
  const u = S.ui;
  const mon = addDays(mondayOf(new Date()), u.weekOffset * 7);
  const sun = addDays(mon, 6);
  const range = mon.getMonth() === sun.getMonth()
    ? `${mon.getDate()} – ${sun.getDate()} ${MONTHS[sun.getMonth()]}`
    : `${mon.getDate()} ${MONTHS[mon.getMonth()]} – ${sun.getDate()} ${MONTHS[sun.getMonth()]}`;
  const t = todayYmd();
  const strip = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const d = addDays(mon, i); const id = ymd(d);
    return `<button class="day-btn ${id === u.weekSel ? 'on' : ''} ${tasksOn(id).length || eventsOn(id).length ? 'busy' : ''} ${id === t ? 'today' : ''}" data-action="weekSel" data-id="${id}">
      <span class="dow">${DOW[i].charAt(0)}</span><span class="num">${d.getDate()}</span><span class="dot"></span></button>`;
  }).join('');
  const sel = parseYmd(u.weekSel);
  const list = tasksOn(u.weekSel);
  const dayEvs = eventsOn(u.weekSel);

  // Riepilogo settimana scorsa
  const pMon = addDays(mondayOf(new Date()), -7); const pSun = addDays(pMon, 6);
  const inPrev = (iso) => { const d = ymd(new Date(iso)); return d >= ymd(pMon) && d <= ymd(pSun); };
  // La settimana scorsa può cadere nel mese finanziario precedente: carichiamo i mesi che tocca. Le entrate non sono spese.
  ensureMonthLoaded(financialKey(pMon)); ensureMonthLoaded(financialKey(pSun));
  const spent = S.expenses.filter((e) => e.direction !== 'in' && inPrev(e.spent_at)).reduce((a, e) => a + Number(e.amount), 0);

  return `${headHtml(range, 'Settimana', `<div class="week-nav">
      <button data-action="week" data-id="-1" aria-label="Settimana precedente">${I.left}</button>
      <button data-action="week" data-id="1" aria-label="Settimana successiva">${I.right}</button>
      <button class="pill-badge" data-action="go" data-id="calendario">Mese</button></div>`)}
  <div class="week-strip">${strip}</div>
  ${weekTodosHtml(mon)}
  <div class="card">
    <p class="card-label"><span>${longDate(sel)}</span><span>${list.length + dayEvs.length} ${list.length + dayEvs.length === 1 ? 'cosa' : 'cose'}</span></p>
    ${dayEvs.length || list.some((x) => x.due_time) ? dayBlocksHtml(u.weekSel, dayEvs, list) : ''}
    ${list.map(taskRowHtml).join('')}
    ${!list.length && !dayEvs.length ? '<p class="empty">Niente in programma.</p>' : ''}
  </div>
  <div class="card" id="inboxCard">
    <p class="card-label"><span>Inbox · da smistare</span><span class="mono">${inbox().length}</span></p>
    ${inboxListHtml(50, true, u.weekSel)}
  </div>
  <div class="card"><p class="stat-l">Speso la settimana scorsa</p><p class="stat-v">€${eur(spent)}</p></div>`;
}

// ---------------------------------------------------------------- Spese: mese finanziario (da stipendio a stipendio)
// Stipendio il 27, a dicembre il 20; se cade di sabato o domenica arriva il venerdì prima.
// Il mese prende il nome da quello in cui finisce: 27 ott – 26 nov = Novembre (come su Notion).
function payday(y, m0) {
  const d = new Date(y, m0, m0 === 11 ? 20 : 27);
  const wd = d.getDay();
  if (wd === 6) d.setDate(d.getDate() - 1); else if (wd === 0) d.setDate(d.getDate() - 2);
  return d;
}
function financialKey(d) {
  const day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const x = new Date(d.getFullYear(), d.getMonth() + (day >= payday(d.getFullYear(), d.getMonth()) ? 1 : 0), 1);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}`;
}
function shiftKey(key, n) { const [y, m] = key.split('-').map(Number); const x = new Date(y, m - 1 + n, 1); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}`; }
function keyRange(key) {
  const [y, m] = key.split('-').map(Number);
  const prev = new Date(y, m - 2, 1);
  const end = payday(y, m - 1); end.setDate(end.getDate() - 1);
  return { start: payday(prev.getFullYear(), prev.getMonth()), end };
}
const keyName = (key) => { const [y, m] = key.split('-').map(Number); return `${MONTHS[m - 1].replace(/^./, (c) => c.toUpperCase())} ${y}`; };
const shortDate = (d) => `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
function daysToPayday() {
  const now = new Date(); const t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let p = payday(t.getFullYear(), t.getMonth());
  if (t >= p) { const n = new Date(t.getFullYear(), t.getMonth() + 1, 1); p = payday(n.getFullYear(), n.getMonth()); }
  return Math.round((p - t) / 864e5);
}
async function ensureMonthLoaded(key) {
  if (S.loadedMonths.has(key)) return;
  S.loadedMonths.add(key);
  const { data, error } = await sb.from('expenses').select('*').eq('month_key', key).order('spent_at', { ascending: false }).limit(1000);
  if (error) { S.loadedMonths.delete(key); return; }
  const ids = new Set(S.expenses.map((e) => e.id));
  S.expenses.push(...(data || []).filter((e) => !ids.has(e.id)));
  render();
}

// Sincronizzazione con Notion (funzione notion-sync): invia le spese nuove, crea il database del mese, importa lo storico.
// Spese Jarvis finite nel mese sbagliato (es. arrivate dall'iPhone dopo uno stipendio anticipato): le sposta nel mese giusto.
// Se erano già su Notion, la riga vecchia viene archiviata e la sync la ricrea nel database del mese giusto.
async function fixMonthKeys() {
  const wrong = S.expenses.filter((e) => e.source === 'jarvis' && e.month_key && Date.now() - new Date(e.spent_at) < 40 * 864e5
    && e.month_key !== financialKey(new Date(e.spent_at)));
  for (const e of wrong) {
    const right = financialKey(new Date(e.spent_at)); const pageId = e.notion_page_id;
    const { data, error } = await sb.from('expenses').update({ month_key: right, notion_page_id: null, sent_to_notion_at: null }).eq('id', e.id).select('month_key').single();
    if (error || data?.month_key !== right) { console.warn('month_key', error?.message || data?.month_key); return; }
    Object.assign(e, { month_key: right, notion_page_id: null });
    if (pageId) { try { await sb.functions.invoke('notion-sync', { body: { action: 'archive', pageId } }); } catch (err) { console.warn(err); } }
  }
}
async function notionSync(manual = false) {
  if (S.notion.state === 'running') return;
  S.notion.state = 'running'; render();
  try {
    await fixMonthKeys();
    let r;
    for (let i = 0; i < 6; i++) {
      const { data, error } = await sb.functions.invoke('notion-sync', { body: { action: 'sync' } });
      if (error) { let m = error.message; try { const b = await error.context.json(); m = b.hint || b.error || m; } catch { /* */ } throw new Error(m); }
      r = data;
      if (r.status === 'not_configured' || !r.remaining) break;
    }
    if (r.status === 'not_configured') { S.notion = { state: 'off', lastSync: Date.now(), msg: '' }; render(); return; }
    S.notion = { state: 'ok', lastSync: Date.now(), msg: '' };
    S.loadedMonths = new Set(); S.loadedCats = new Set();
    await loadAll();
    await ensureMonthLoaded(shiftKey(financialKey(new Date()), S.ui.spMonth));
    render();
    if (manual) toast(r.pushed ? `Inviate a Notion: ${r.pushed}` : 'Notion è aggiornato');
  } catch (err) {
    console.warn(err);
    S.notion = { state: 'error', lastSync: Date.now(), msg: err.message };
    render();
    if (manual) toast('Notion: ' + err.message);
  }
}

// ---------------------------------------------------------------- Comandi Rapidi (iPhone)
// Su iPhone/iPad "Aggiungi spesa" apre il comando rapido "Spesa manuale"; sul computer resta il modulo dentro l'app.
const IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const SHORTCUT_URL = 'shortcuts://run-shortcut?name=' + encodeURIComponent('Spesa manuale');

// Icone delle categorie spese (stesse categorie di Notion). Il colore del riquadro indica il metodo: blu = Apple Pay, verde = entrata.
const CAT_PATHS = {
  Home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  Spesa: '<path d="M4 9h16l-2 10H6z"/><path d="M8 9l3-5M16 9l-3-5M9 13v3M15 13v3"/>',
  Shopping: '<path d="M6 8h12l-1 12H7z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
  Auto: '<path d="M4 16v-4l2-5h12l2 5v4z"/><circle cx="8" cy="17" r="1.6"/><circle cx="16" cy="17" r="1.6"/><path d="M4 12h16"/>',
  Benza: '<path d="M5 20V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v15M4 20h11M5 10h9M14 8l3 3v6a1.5 1.5 0 0 0 3 0V9l-3-3"/>',
  Cibo: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2 1-3.5 4-3.5 8H17"/>',
  Esperienze: '<path d="M3 19l6-9 4 5 3-4 5 8z"/><circle cx="17" cy="6" r="1.5"/>',
  Entrate: '<path d="M12 4v10M8 10l4 4 4-4M4 16v3h16v-3"/>',
  Lavanderia: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="13" r="4"/><path d="M8 6h2"/>',
  'Università': '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5M22 9v5"/>',
  Giorgia: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  Formazione: '<path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>',
  Abbonamenti: '<path d="M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4"/>',
  Investimenti: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
  Salute: '<path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z"/>',
  Yugi: '<rect x="4" y="6" width="11" height="15" rx="2"/><path d="M8 3h9a2 2 0 0 1 2 2v12"/>',
  Regali: '<path d="M4 9h16v4H4zM6 13v7h12v-7M12 9v11M12 9c-1.5-4-5-4-4.5-1.5M12 9c1.5-4 5-4 4.5-1.5"/>',
  Svapo: '<path d="M6 18h10a3.5 3.5 0 0 0 .5-7 5 5 0 0 0-9.6-1A4 4 0 0 0 6 18z"/>',
  Fun: '<path d="M6.5 9h11a4 4 0 0 1 3.9 4.9l-.5 2.2a2.4 2.4 0 0 1-4.2 1L15 15H9l-1.7 2.1a2.4 2.4 0 0 1-4.2-1l-.5-2.2A4 4 0 0 1 6.5 9z"/><path d="M8 11v3M6.5 12.5h3M16 12h.01M18 13.5h.01"/>',
  Burocrazie: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  Cinema: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M3 11h18M7 7l2 4M13 7l2 4M19 7l-1 4"/>'
};
const CAT_DEFAULT = '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="7.5" r="1.5"/>';
const catIcon = (cat) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CAT_PATHS[cat] || CAT_DEFAULT}</svg>`;

// Riga di un movimento (usata nella lista del mese e nella pagina di una categoria).
const METH_LABEL = { nfc: 'Apple Pay', manual: 'manuale', online: 'online', notion: 'Notion' };
function expIconHtml(e) {
  const cat = e.direction === 'in' ? 'Entrate' : e.category;
  const tint = e.direction === 'in' ? ' in' : e.method === 'nfc' ? ' nfc' : '';
  return `<span class="mv-icon${tint}" title="${esc(cat)}">${catIcon(cat)}</span>`;
}
function expRowHtml(e) {
  const u = S.ui;
  const d = new Date(e.spent_at);
  const when = e.source === 'notion' ? `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}` : `${dayLabel(ymd(d))} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const ed = u.exEdit;
  if (ed && ed.id === e.id) return `<div class="exp-edit">
    <p class="card-label"><span>Modifica movimento</span></p>
    <div class="form-row">
      <label for="edAmount" class="sr-only">Importo</label>
      <input id="edAmount" class="field amount" data-model="edAmount" value="${esc(u.edAmount)}" inputmode="decimal">
      <label for="edDesc" class="sr-only">Cosa</label>
      <input id="edDesc" class="field grow" data-model="edDesc" value="${esc(u.edDesc)}">
    </div>
    ${e.direction === 'in' ? '' : `<div class="chips">${[...new Set([...CATEGORIES, e.category])].map((c) => `<button class="chip ${ed.cat === c ? 'on' : ''}" data-action="edCat" data-id="${esc(c)}">${esc(c)}</button>`).join('')}</div>`}
    <div class="row-btns"><button class="btn grow" data-action="edCancel">Annulla</button><button class="btn dark grow2" data-action="edSave">Salva</button></div>
  </div>`;
  return `<div class="li" data-exp="${e.id}">${expIconHtml(e)}
    <div class="li-main"><span class="li-title">${esc(e.description)}</span><span class="li-meta">${esc(e.direction === 'in' ? 'Entrata' : e.category)} · ${METH_LABEL[e.method] || e.method} · ${when}</span></div>
    <span class="mono ${e.direction === 'in' ? 'pos' : ''}">${e.direction === 'in' ? '+' : '−'}${eur(e.amount)}</span>
    <button class="x-btn" data-action="delExpense" data-id="${e.id}" aria-label="Elimina ${esc(e.description)}">${I.x}</button>
  </div>`;
}
const expMonthKey = (e) => e.month_key || financialKey(new Date(e.spent_at));

// Tutto lo storico di una categoria (per "Tutti i mesi"): caricato una volta per categoria.
async function ensureCatLoaded(cat) {
  if (S.loadedCats.has(cat)) return;
  S.loadedCats.add(cat);
  const { data, error } = await sb.from('expenses').select('*').eq('category', cat).order('spent_at', { ascending: false }).limit(5000);
  if (error) { S.loadedCats.delete(cat); toast('Non riesco a caricare lo storico'); return; }
  const ids = new Set(S.expenses.map((e) => e.id));
  S.expenses.push(...(data || []).filter((e) => !ids.has(e.id)));
  render();
}

// Pagina di una categoria: tocca una categoria in "Per categoria". Mese scelto oppure tutti i mesi, raggruppati per mese.
function viewSpeseCat() {
  const u = S.ui, cat = u.spCat;
  const curKey = financialKey(new Date());
  const key = shiftKey(curKey, u.spMonth);
  const { start, end } = keyRange(key);
  const isIn = cat === 'Entrate';
  const match = (e) => (isIn ? (e.direction === 'in' || e.category === 'Entrate') : (e.direction !== 'in' && e.category === cat));
  if (u.spCatAll) ensureCatLoaded(cat); else ensureMonthLoaded(key);
  const rows = S.expenses.filter((e) => match(e) && (u.spCatAll || expMonthKey(e) === key)).sort((a, b) => b.spent_at.localeCompare(a.spent_at));
  const total = rows.reduce((a, e) => a + Number(e.amount), 0);
  const cap = u.spCatAll || isIn ? null : capOf(cat);
  const isCurrent = u.spMonth === 0;
  const back = `<button class="cat-back" data-action="closeCat" aria-label="Torna a Spese">${I.left}<span>Spese</span></button>`;
  const nav = u.spCatAll ? '' : `<div class="week-nav">
      <button data-action="spMonth" data-id="-1" aria-label="Mese precedente">${I.left}</button>
      <button data-action="spMonth" data-id="1" aria-label="Mese successivo" ${isCurrent ? 'disabled' : ''}>${I.right}</button></div>`;
  let hero;
  if (u.spCatAll) {
    const months = [...new Set(rows.map(expMonthKey))];
    const avg = months.length ? total / months.length : 0;
    hero = `<div class="hero">
      <p class="lbl">Tutti i mesi · ${rows.length} ${rows.length === 1 ? 'movimento' : 'movimenti'}</p>
      <span class="big">€${eur(total)}</span>
      <div class="foot"><span>${months.length} ${months.length === 1 ? 'mese' : 'mesi'}</span><span>Media €${eur(avg)} al mese</span></div>
    </div>`;
  } else {
    const r = cap ? total / cap : 0;
    hero = `<div class="hero">
      <p class="lbl">${keyName(key)}${isCurrent ? ' · mese in corso' : ''} · ${rows.length} ${rows.length === 1 ? 'movimento' : 'movimenti'}</p>
      <div style="display:flex;align-items:baseline;gap:8px"><span class="big">€${eur(total)}</span>${cap ? `<span class="of" style="text-decoration:none">di €${Number.isInteger(cap) ? cap : eur(cap)}</span>` : ''}</div>
      ${cap ? `<div class="bar"><div style="width:${Math.min(100, Math.round(r * 100))}%"></div></div>
      <div class="foot"><span>${total <= cap ? `Restano €${eur(cap - total)}` : `Sforato di €${eur(total - cap)}`}</span><span>${rows.length ? `Media €${eur(total / rows.length)} a movimento` : ''}</span></div>` : ''}
    </div>`;
  }
  let list;
  if (!rows.length) list = `<p class="empty">${u.spCatAll && !S.loadedCats.has(cat) ? 'Carico…' : 'Nessun movimento.'}</p>`;
  else if (u.spCatAll) {
    const groups = [];
    rows.forEach((e) => { const k = expMonthKey(e); const g = groups[groups.length - 1]; if (g && g.k === k) g.items.push(e); else groups.push({ k, items: [e] }); });
    list = groups.map((g) => `<div class="cat-month"><span>${keyName(g.k)}</span><span class="mono">€${eur(g.items.reduce((a, e) => a + Number(e.amount), 0))}</span></div>${g.items.map(expRowHtml).join('')}`).join('');
  } else list = rows.map(expRowHtml).join('');
  return `${headHtml(u.spCatAll ? 'Tutto lo storico' : `${shortDate(start)} – ${shortDate(end)}`, cat, nav)}
  <div class="cat-head">${back}<span class="mv-icon${isIn ? ' in' : ''}">${catIcon(cat)}</span></div>
  ${hero}
  <div class="chips">${[[false, keyName(key)], [true, 'Tutti i mesi']].map(([v, l]) => `<button class="chip blue ${u.spCatAll === v ? 'on' : ''}" data-action="catRange" data-id="${v ? 1 : 0}">${esc(l)}</button>`).join('')}</div>
  <div class="card">
    <p class="card-label"><span>Movimenti</span><span>${rows.length}</span></p>
    <div class="list">${list}</div>
  </div>`;
}

function viewSpese() {
  if (S.ui.spCat) return viewSpeseCat();
  const u = S.ui;
  const curKey = financialKey(new Date());
  const key = shiftKey(curKey, u.spMonth);
  const { start, end } = keyRange(key);
  ensureMonthLoaded(key);
  const all = S.expenses.filter((e) => (e.month_key || financialKey(new Date(e.spent_at))) === key).sort((a, b) => b.spent_at.localeCompare(a.spent_at));
  const outs = all.filter((e) => e.direction !== 'in');
  const ins = all.filter((e) => e.direction === 'in');
  const total = outs.reduce((a, e) => a + Number(e.amount), 0);
  const income = ins.reduce((a, e) => a + Number(e.amount), 0);
  const budget = budgetFor(key);
  const pct = Math.min(100, Math.round((total / budget) * 100));
  const isCurrent = u.spMonth === 0;
  const dl = daysToPayday();
  const byCat = {};
  outs.forEach((e) => { byCat[e.category] = (byCat[e.category] || 0) + Number(e.amount); });
  const cats = Object.entries(byCat).sort((a, c) => c[1] - a[1]);
  const ns = S.notion;
  const notionLine = ns.state === 'off' ? '<span>Notion non ancora collegato</span>'
    : ns.state === 'running' ? '<span>Sincronizzo con Notion…</span>'
    : ns.state === 'error' ? `<span class="err">${esc(ns.msg || 'Errore con Notion')}</span>`
    : ns.state === 'ok' ? `<span>Allineato con Notion · ${pad(new Date(ns.lastSync).getHours())}:${pad(new Date(ns.lastSync).getMinutes())}</span>` : '<span></span>';
  const addForm = u.adding ? `<div class="card">
    <p class="card-label"><span>${u.exMethod === 'in' ? 'Nuova entrata' : 'Nuova spesa'}</span></p>
    <div class="form-row">
      <label for="exAmount" class="sr-only">Importo</label>
      <input id="exAmount" class="field amount" data-model="exAmount" value="${esc(u.exAmount)}" inputmode="decimal" placeholder="0,00">
      <label for="exDesc" class="sr-only">Cosa</label>
      <input id="exDesc" class="field grow" data-model="exDesc" value="${esc(u.exDesc)}" placeholder="${u.exMethod === 'in' ? 'Da dove? (es. Stipendio)' : 'Cosa? (es. Amazon · libro)'}">
    </div>
    <div class="chips">${[['manual', 'In negozio'], ['online', 'Online'], ['in', 'Entrata']].map(([id, l]) => `<button class="chip blue ${u.exMethod === id ? 'on' : ''}" data-action="exMethod" data-id="${id}">${l}</button>`).join('')}</div>
    ${u.exMethod === 'in' ? '' : `<div class="chips">${CATEGORIES.map((c) => `<button class="chip ${u.exCat === c ? 'on' : ''}" data-action="exCat" data-id="${c}">${c}</button>`).join('')}</div>`}
    <div class="row-btns"><button class="btn grow" data-action="cancelExpense">Annulla</button><button class="btn dark grow2" data-action="saveExpense">Salva</button></div>
  </div>` : '';
  return `${headHtml(`${shortDate(start)} – ${shortDate(end)}`, 'Spese', `<div class="week-nav">
      <button data-action="spMonth" data-id="-1" aria-label="Mese precedente">${I.left}</button>
      <button data-action="spMonth" data-id="1" aria-label="Mese successivo" ${isCurrent ? 'disabled' : ''}>${I.right}</button></div>`)}
  <button class="btn primary add-big" data-action="addExpense">${I.plus} Aggiungi spesa</button>
  ${addForm}
  <div class="hero">
    <p class="lbl">${keyName(key)}${isCurrent ? ' · mese in corso' : ''}</p>
    <div style="display:flex;align-items:baseline;gap:8px"><span class="big">€${eur(total)}</span><button class="of" data-action="budget">di €${eur(budget).replace(',00', '')}</button></div>
    <div class="bar"><div style="width:${pct}%"></div></div>
    <div class="foot"><span>${total <= budget ? `Restano €${eur(budget - total)}` : `Sforato di €${eur(total - budget)}`}</span>
      <span>${isCurrent ? (dl === 0 ? 'Oggi arriva lo stipendio' : `${dl} ${dl === 1 ? 'giorno' : 'giorni'} allo stipendio`) : ''}</span></div>
    ${income ? `<div class="foot"><button class="of" data-action="openCat" data-id="Entrate">Entrate €${eur(income)}</button><span>Saldo ${income - total >= 0 ? '+' : '−'}€${eur(Math.abs(income - total))}</span></div>` : ''}
  </div>
  <div class="card">
    <p class="card-label"><span>Per categoria</span></p>
    ${cats.length ? cats.map(([c, v]) => {
      const cap = capOf(c);
      if (cap == null) return `<button class="cat-row" data-action="openCat" data-id="${esc(c)}"><div class="cat-top"><span>${esc(c)}${I.right}</span><span class="mono"><b>€${eur(v)}</b></span></div></button>`;
      const r = v / cap;
      const st = r > 1 ? 'over' : r >= 0.8 ? 'near' : '';
      const note = r > 1 ? `Sforato di €${eur(v - cap)}` : `Restano €${eur(cap - v)}`;
      return `<button class="cat-row ${st}" data-action="openCat" data-id="${esc(c)}"><div class="cat-top"><span>${esc(c)}${I.right}</span><span class="mono"><b>€${eur(v)}</b> <span class="muted">/ €${Number.isInteger(cap) ? cap : eur(cap)}</span></span></div><div class="cat-bar"><div style="width:${Math.min(100, Math.round(r * 100))}%"></div></div>${isCurrent || r > 1 ? `<span class="cat-note">${note}</span>` : ''}</button>`;
    }).join('') : '<p class="empty">Ancora nessuna spesa in questo mese.</p>'}
  </div>
  <div class="card">
    <p class="card-label"><span>Movimenti</span><span>${all.length}</span></p>
    <div class="list">${all.map(expRowHtml).join('') || '<p class="empty">Nessun movimento.</p>'}</div>
  </div>
  <div class="notion-row">${notionLine}
    <button class="btn" data-action="notionSync" ${ns.state === 'running' ? 'disabled' : ''}>${ns.state === 'off' ? 'Riprova' : 'Sincronizza con Notion'}</button></div>`;
}

// ---------------------------------------------------------------- Second brain (note da Notion)
const SECOND_BRAIN_URL = 'https://www.notion.so/40c9756b457b81c0a091f88739fbafa1';
// Ricerca senza accenti e maiuscole: "citta" trova "città".
const fold = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const qWords = (q) => fold(q).split(/\s+/).filter((w) => w.length > 0);
// Una nota corrisponde se contiene tutte le parole cercate (titolo, testo o area). Il titolo pesa di più.
function noteScore(n, words) {
  const t = fold(n.title), b = fold(n.body), a = fold(n.area);
  let score = 0;
  for (const w of words) {
    const inT = t.includes(w), inB = b.includes(w), inA = a.includes(w);
    if (!inT && !inB && !inA) return 0;
    score += (inT ? 10 : 0) + (inA ? 3 : 0) + (inB ? 1 + Math.min(4, b.split(w).length - 1) : 0);
  }
  return score;
}
// Evidenzia le parole cercate in un testo già da mostrare (escape incluso), confrontando senza accenti.
function markHtml(text, words) {
  if (!words.length) return esc(text);
  const f = fold(text);
  const hits = [];
  for (const w of words) { let i = f.indexOf(w); while (i >= 0) { hits.push([i, i + w.length]); i = f.indexOf(w, i + w.length); } }
  if (!hits.length) return esc(text);
  hits.sort((x, y) => x[0] - y[0]);
  let out = '', pos = 0;
  for (const [s, e] of hits) { if (s < pos) continue; out += esc(text.slice(pos, s)) + `<mark>${esc(text.slice(s, e))}</mark>`; pos = e; }
  return out + esc(text.slice(pos));
}
// Riga di anteprima: attorno alla prima parola trovata nel testo, altrimenti l'inizio della nota.
function noteSnippet(n, words) {
  const body = (n.body || '').replace(/^\s*\[( |x)\]\s?/gim, '').replace(/^-{3,}$/gm, '·').replace(/\s+/g, ' ').trim();
  if (!body) return n.has_images ? 'Solo immagini' : '';
  const f = fold(body);
  let at = -1;
  for (const w of words) { const i = f.indexOf(w); if (i >= 0 && (at < 0 || i < at)) at = i; }
  if (at < 0) return esc(body.slice(0, 110)) + (body.length > 110 ? '…' : '');
  const s = Math.max(0, at - 40), e = Math.min(body.length, at + 90);
  return (s > 0 ? '…' : '') + markHtml(body.slice(s, e), words) + (e < body.length ? '…' : '');
}
// Testo della nota con link cliccabili, liste a spunta e parole cercate evidenziate.
function noteBodyHtml(body, words) {
  const URL_RE = /(https?:\/\/[^\s<>"')\]]+)/g;
  const inline = (line) => line.split(URL_RE).map((part, i) => i % 2
    ? `<a href="${esc(part)}" target="_blank" rel="noopener">${esc(part.replace(/^https?:\/\/(www\.)?/, '').slice(0, 48))}${part.length > 56 ? '…' : ''}</a>`
    : markHtml(part, words)).join('');
  return (body || '').split('\n').map((raw) => {
    const line = raw.replace(/\s+$/, '');
    if (!line.trim()) return '<div class="nb-gap"></div>';
    const todo = line.match(/^\s*\[( |x)\]\s?(.*)$/i);
    if (todo) return `<div class="nb-todo ${todo[1].toLowerCase() === 'x' ? 'done' : ''}"><span class="nb-box">${todo[1].toLowerCase() === 'x' ? I.check : ''}</span><span>${inline(todo[2])}</span></div>`;
    if (/^-{3,}$/.test(line.trim())) return '<hr class="nb-hr">';
    return `<p class="nb-line">${inline(line)}</p>`;
  }).join('');
}
const noteDate = (d) => { if (!d) return ''; const [y, m, g] = d.split('-').map(Number); return `${g} ${MONTHS[m - 1]} ${y}`; };
function noteRowHtml(n, words) {
  return `<button class="li note-row" data-action="openNote" data-id="${n.id}">
    <div class="li-main"><span class="li-title">${markHtml(n.title, words)}</span>
    <span class="note-snip">${noteSnippet(n, words)}</span>
    <span class="li-meta">${esc(n.area || 'Senza area')} · ${noteDate(n.edited_at)}${n.has_images ? ' · con immagini' : ''}</span></div>
  </button>`;
}
function brainCardHtml() {
  const u = S.ui;
  const q = u.bSearch.trim();
  const words = qWords(q);
  const notes = S.notes || [];
  const areas = [...new Set(notes.map((n) => n.area).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'it'));
  const pool = notes.filter((n) => !u.bArea || n.area === u.bArea);
  let list, label;
  if (words.length) {
    list = pool.map((n) => [n, noteScore(n, words)]).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).map(([n]) => n);
    label = `${list.length} ${list.length === 1 ? 'nota trovata' : 'note trovate'}`;
  } else {
    list = pool; label = `${pool.length} note${u.bArea ? ' · ' + esc(u.bArea) : ''}`;
  }
  const LIMIT = 8;
  const shown = words.length || u.bAll ? list.slice(0, 200) : list.slice(0, LIMIT);
  const syncLine = S.brain.state === 'running' ? 'Aggiorno da Notion…'
    : S.brain.state === 'error' ? esc(S.brain.msg || 'Notion non raggiungibile')
    : S.brain.lastSync ? 'Collegato a Notion · le modifiche valgono dai due lati' : '';
  return `<div class="card brain">
    <div class="brain-head">
      <div><p class="card-label">Second brain</p><p class="brain-count">${label}</p></div>
      <div class="brain-acts">
        <button class="mini-btn" data-action="newNote" aria-label="Nuova nota" title="Nuova nota">${I.plus}</button>
        <button class="mini-btn ${S.brain.state === 'running' ? 'spin' : ''}" data-action="brainSync" aria-label="Aggiorna da Notion" title="Aggiorna da Notion">${I.refresh}</button>
        <a class="btn notion-link" href="${SECOND_BRAIN_URL}" target="_blank" rel="noopener">Notion ${I.ext}</a>
      </div>
    </div>
    <div class="search brain-search">${I.search}<label for="bSearch" class="sr-only">Cerca nel second brain</label><input id="bSearch" type="search" data-model="bSearch" value="${esc(u.bSearch)}" placeholder="Cerca nel second brain…" autocomplete="off" enterkeyhint="search">${q ? `<button class="mini-btn clear-q" data-action="clearSearch" aria-label="Cancella ricerca">${I.x}</button>` : ''}</div>
    ${areas.length ? `<div class="chips area-chips">${areas.map((a) => `<button class="chip ${u.bArea === a ? 'on' : ''}" data-action="bArea" data-id="${esc(a)}">${esc(a)}</button>`).join('')}</div>` : ''}
    <div class="list">${shown.map((n) => noteRowHtml(n, words)).join('') || `<p class="empty">${notes.length ? 'Nessuna nota corrisponde.' : 'Le note di Notion compariranno qui dopo il primo aggiornamento.'}</p>`}</div>
    ${!words.length && list.length > LIMIT ? `<button class="btn ghost more" data-action="bAll">${u.bAll ? 'Mostra meno' : `Mostra tutte (${list.length})`}</button>` : ''}
    ${syncLine ? `<p class="sync-note">${syncLine}</p>` : ''}
  </div>`;
}
// Modifica (o creazione) di una nota: titolo, area e testo vanno su Notion al salvataggio.
function noteEditorHtml() {
  const u = S.ui;
  const n = u.neId !== 'new' && (S.notes || []).find((x) => x.id === u.neId);
  const areas = [...new Set((S.notes || []).map((x) => x.area).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'it'));
  return `<div class="ev-sheet-bg" data-action="cancelNoteEdit"></div>
  <article class="note-sheet card note-edit" role="dialog" aria-modal="true" aria-label="${n ? 'Modifica nota' : 'Nuova nota'}">
    <header class="note-top">
      <div class="note-meta"><span class="note-area">${n ? 'Modifica nota' : 'Nuova nota'}</span><span>va su Notion</span></div>
      <button class="icon-btn" data-action="cancelNoteEdit" aria-label="Annulla">${I.x}</button>
    </header>
    <div class="note-body ne-body">
      <label for="neTitle" class="sr-only">Titolo</label>
      <input id="neTitle" class="ne-title" data-model="neTitle" value="${esc(u.neTitle)}" placeholder="Titolo" autocomplete="off" enterkeyhint="next">
      <div class="chips ne-areas">${areas.map((a) => `<button class="chip ${u.neArea === a ? 'on' : ''}" data-action="neArea" data-id="${esc(a)}">${esc(a)}</button>`).join('')}
        <label class="chip ne-area-new ${u.neArea && !areas.includes(u.neArea) ? 'on' : ''}"><span class="sr-only">Nuova area</span><input id="neArea" data-model="neArea" value="${esc(areas.includes(u.neArea) ? '' : u.neArea)}" placeholder="+ area" autocomplete="off"></label></div>
      <label for="neBody" class="sr-only">Testo</label>
      <textarea id="neBody" class="ne-text" data-model="neBody" placeholder="Scrivi… ([ ] per una casella, • per un elenco)">${esc(u.neBody)}</textarea>
      ${n?.has_images ? '<p class="note-img-hint">Le immagini restano su Notion al loro posto.</p>' : ''}
    </div>
    <footer class="note-foot">
      <button class="btn grow" data-action="cancelNoteEdit">Annulla</button>
      <button class="btn primary grow2" data-action="saveNote" ${u.neBusy ? 'disabled' : ''}>${u.neBusy ? 'Salvo su Notion…' : 'Salva'}</button>
    </footer>
  </article>`;
}
// Lettore della nota: foglio a tutto schermo su telefono, finestra centrale su computer.
function noteReaderHtml() {
  if (S.ui.neId) return noteEditorHtml();
  const n = S.ui.noteId && (S.notes || []).find((x) => x.id === S.ui.noteId);
  if (!n) return '';
  const words = qWords(S.ui.bSearch);
  return `<div class="ev-sheet-bg" data-action="closeNote"></div>
  <article class="note-sheet card" role="dialog" aria-modal="true" aria-label="${esc(n.title)}">
    <header class="note-top">
      <div class="note-meta"><span class="note-area">${esc(n.area || 'Nota')}</span><span>${noteDate(n.edited_at)}</span></div>
      <button class="icon-btn" data-action="editNote" data-id="${n.id}" aria-label="Modifica nota" title="Modifica">${I.pencil}</button>
      <button class="icon-btn" data-action="closeNote" aria-label="Chiudi">${I.x}</button>
    </header>
    <h2 class="note-title">${markHtml(n.title, words)}</h2>
    <div class="note-body">${noteBodyHtml(n.body, words) || '<p class="empty">Nota senza testo.</p>'}
      ${n.has_images ? '<p class="note-img-hint">Questa nota ha immagini: le trovi su Notion.</p>' : ''}</div>
    <footer class="note-foot">
      <button class="btn grow" data-action="copyNote">Copia testo</button>
      ${n.notion_url ? `<a class="btn primary grow2" href="${esc(n.notion_url)}" target="_blank" rel="noopener">Apri in Notion ${I.ext}</a>` : ''}
    </footer>
  </article>`;
}

function thoughtRowHtml(c) {
  const editing = S.ui.editId === c.id;
  return `<div class="li" data-cap="${c.id}"><div class="li-main">
    ${editing
      ? `<label for="edit-${c.id}" class="sr-only">Modifica pensiero</label><input id="edit-${c.id}" class="task-edit" data-model="editText" data-edit="${c.id}" value="${esc(S.ui.editText)}" enterkeyhint="done" autocomplete="off">`
      : `<button class="task-title li-title" data-action="editCap" data-id="${c.id}" title="Tocca per modificare">${esc(c.body)}</button>`}
    ${thumbsHtml(c.images)}<span class="li-meta">${dayLabel(ymd(new Date(c.created_at)))}</span></div>
    <button class="icon-btn m-btn" data-action="toBrain" data-id="${c.id}" aria-label="Nel second brain: ${esc(c.body)}" title="Smista nel second brain">${I.cloud}</button>
    <button class="icon-btn m-btn" data-action="toInbox" data-id="${c.id}" aria-label="Metti da smistare: ${esc(c.body)}" title="Metti da smistare">${I.pencil}</button>
    <button class="icon-btn m-btn" data-action="capDone" data-id="${c.id}" aria-label="Togli: ${esc(c.body)}" title="Non serve più">${I.checkBig}</button></div>`;
}

function viewMente() {
  // Frasi e idee trattate allo stesso modo: sono pensieri, da tenere qui, mandare nel second brain o spostare nei To-do.
  const all = S.captures.filter((c) => c.kind !== 'task' && c.status === 'archived');
  const thoughts = `<div class="card">
    <div class="brain-head"><p class="card-label">Pensieri</p><a class="btn notion-link" href="${SECOND_BRAIN_URL}" target="_blank" rel="noopener">Notion ${I.ext}</a></div>
    <div class="list">${all.map(thoughtRowHtml).join('') || '<p class="empty">Niente qui, per ora. Cattura un pensiero dalla barra.</p>'}</div>
    ${all.length ? `<p class="sync-note">Tocca un pensiero per modificarlo · ${I.cloud.replace('width="20" height="20"', 'width="13" height="13"')} lo manda nel second brain</p>` : ''}
  </div>`;
  return `${headHtml('', 'Mente')}
  <div class="mente-grid">
    ${thoughts}${brainCardHtml()}
  </div>`;
}

function viewLogin() {
  const u = S.ui;
  return `<div class="login"><form class="login-card" data-form="login">
    ${I.logo}
    <h1>Jarvis</h1>
    <p>Accedi con la tua email. La prima volta scegli una password con "Primo accesso".</p>
    <label for="email" class="sr-only">Email</label>
    <input id="email" name="email" class="field" type="email" autocomplete="email" placeholder="Email" required>
    <label for="password" class="sr-only">Password</label>
    <input id="password" name="password" class="field" type="password" autocomplete="current-password" placeholder="Password (min. 8 caratteri)" minlength="8" required>
    ${u.loginErr ? `<p class="err" role="alert">${esc(u.loginErr)}</p>` : ''}
    <button class="btn dark" type="submit" ${u.loginBusy ? 'disabled' : ''}>Accedi</button>
    <button class="btn" type="button" data-action="signup" ${u.loginBusy ? 'disabled' : ''}>Primo accesso</button>
  </form></div>`;
}

// ---------------------------------------------------------------- Render
function afterRenderNav() {
  const target = BOTTOM.indexOf(bottomOf(S.view));
  const nav = app.querySelector('.nav-bottom');
  if (nav && navPrevIdx !== target) requestAnimationFrame(() => requestAnimationFrame(() => nav.style.setProperty('--i', target)));
  if (lastView && lastView !== S.view) {
    const main = app.querySelector('.main');
    const dir = BOTTOM.indexOf(bottomOf(S.view)) >= BOTTOM.indexOf(bottomOf(lastView)) ? 'r' : 'l';
    if (main) main.classList.add('enter-' + dir);
  }
  navPrevIdx = target;
  lastView = S.view;
}
const app = document.getElementById('app');
let rendering = false; // mentre si ridisegna, il campo in modifica perde il fuoco: non è un salvataggio
function render() {
  if (S.loading) { app.innerHTML = '<div class="boot">Jarvis</div>'; return; }
  if (!S.session) { app.innerHTML = viewLogin(); return; }
  const active = document.activeElement;
  const keepId = focusTarget || (active && active.id && app.contains(active) ? active.id : null);
  const sel = active && 'selectionStart' in active ? [active.selectionStart, active.selectionEnd] : null;
  const views = { briefing: viewBriefing, oggi: viewOggi, calendario: viewCalendario, settimana: viewSettimana, spese: viewSpese, mente: viewMente, corpo: viewCorpo };
  const body = (views[S.view] || viewOggi)();
  const floatToast = S.ui.toast && isWide() ? toastHtml('float') : '';
  rendering = true;
  try {
  app.innerHTML = `<div class="shell">${navHtml()}<main class="main">${body}</main>${isWide() || S.ui.editId ? '' : captureHtml()}${floatToast}${evEditorHtml()}${noteReaderHtml()}${lightboxHtml()}</div>`;
  } finally { rendering = false; }
  afterRenderNav();
  hydrateImages();
  if (keepId) {
    const el = document.getElementById(keepId);
    if (el) {
      el.focus({ preventScroll: true });
      try { if (sel && el.setSelectionRange && keepId === active?.id) el.setSelectionRange(sel[0], sel[1]); else if (el.setSelectionRange) el.setSelectionRange(el.value.length, el.value.length); } catch { /* date inputs */ }
    }
  }
  focusTarget = null;
}

// ---------------------------------------------------------------- Azioni
const actions = {
  briefDay(id) { S.ui.briefDay = id; render(); },
  go(id) {
    S.ui.briefDay = null; // Briefing: si riparte sempre dal più recente
    // Settimana: il selettore torna sempre su oggi. Sezione già aperta: torna in cima.
    if (id === 'settimana') { S.ui.weekOffset = 0; S.ui.weekSel = todayYmd(); }
    S.ui.spCat = null; S.ui.spCatAll = false;
    if (id === S.view) { render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (id === 'spese' && Date.now() - S.notion.lastSync > 10 * 60 * 1000) setTimeout(() => notionSync(false), 300);
    if (id === 'mente' && Date.now() - S.brain.lastSync > 10 * 60 * 1000) setTimeout(() => brainSync(false), 300);
    else if (id === 'mente') thoughtSync(300); // pensieri scritti o cambiati su Notion
    S.view = id; ls.set('view', id); S.ui.schedId = null; window.scrollTo(0, 0); render(); },
  // Un tag si seleziona e si deseleziona: senza tag vale la pagina (Oggi → To-do, altrove → Mente).
  kind(id) { S.ui.kind = S.ui.kind === id ? 'auto' : id; focusLater('cap'); render(); },
  // Second brain
  openNote(id) { S.ui.noteId = id; document.activeElement?.blur(); render(); },
  closeNote() { S.ui.noteId = null; render(); },
  editNote(id) {
    const n = (S.notes || []).find((x) => x.id === id); if (!n) return;
    Object.assign(S.ui, { neId: id, neTitle: n.title, neArea: n.area || '', neBody: n.body || '', neBusy: false });
    focusLater('neBody'); render();
  },
  newNote() {
    Object.assign(S.ui, { neId: 'new', neTitle: '', neArea: S.ui.bArea || '', neBody: '', neBusy: false, noteId: null });
    focusLater('neTitle'); render();
  },
  cancelNoteEdit() { S.ui.neId = null; render(); },
  neArea(id) { S.ui.neArea = S.ui.neArea === id ? '' : id; render(); },
  async saveNote() {
    const u = S.ui; if (u.neBusy) return;
    const id = u.neId === 'new' ? null : u.neId;
    if (!u.neTitle.trim() && !u.neBody.trim()) { u.neId = null; render(); return; }
    u.neBusy = true; render();
    try {
      const r = await brainCall('saveNote', { id, title: u.neTitle, area: u.neArea.trim(), body: u.neBody });
      const n = r.note;
      S.notes = [n, ...(S.notes || []).filter((x) => x.id !== n.id)];
      Object.assign(S.ui, { neId: null, neBusy: false, noteId: n.id });
      toast(id ? 'Nota salvata su Notion' : 'Nota creata su Notion');
    } catch (err) { u.neBusy = false; render(); toast('Notion: ' + err.message); }
  },
  editCap(id) {
    const c = S.captures.find((x) => x.id === id); if (!c) return;
    S.ui.editId = id; S.ui.editText = c.body; focusLater('edit-' + id); render();
  },
  // Nuvola: il pensiero diventa una nota del second brain (su Notion, con le sue foto) ed esce dai Pensieri.
  async toBrain(id) {
    const c = S.captures.find((x) => x.id === id); if (!c || c._out) return;
    c._out = true;
    const row = app.querySelector(`[data-cap="${id}"]`);
    const target = app.querySelector('.card.brain');
    if (row && target && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const a = row.getBoundingClientRect(), t = target.getBoundingClientRect();
      row.style.position = 'relative'; row.style.zIndex = '5';
      row.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${(t.left + t.width / 2) - (a.left + a.width / 2)}px, ${(t.top + 40) - a.top}px) scale(.3)`, opacity: 0 }],
        { duration: 520, easing: 'cubic-bezier(.45, 0, .25, 1)', fill: 'forwards' });
    }
    await new Promise((r) => setTimeout(r, 480));
    S.captures = S.captures.filter((x) => x.id !== id); render();
    try {
      const r = await brainCall('toBrain', { captureId: id });
      S.notes = [r.note, ...(S.notes || []).filter((x) => x.id !== r.note.id)];
      render();
      toast(r.lostImages ? 'Nel second brain (alcune foto non sono passate)' : 'Nel second brain', null, { label: 'Apri →', run: () => { S.ui.noteId = r.note.id; render(); } });
    } catch (err) { delete c._out; S.captures.unshift(c); S.captures.sort((x, y) => y.created_at.localeCompare(x.created_at)); render(); toast('Notion: ' + err.message); }
  },
  bArea(id) { S.ui.bArea = S.ui.bArea === id ? '' : id; S.ui.bAll = false; render(); },
  bAll() { S.ui.bAll = !S.ui.bAll; render(); },
  brainSync() { brainSync(true); },
  clearSearch() { S.ui.bSearch = ''; focusLater('bSearch'); render(); },
  async copyNote() {
    const n = (S.notes || []).find((x) => x.id === S.ui.noteId); if (!n) return;
    try { await navigator.clipboard.writeText(`${n.title}\n\n${n.body}`); toast('Nota copiata'); } catch { toast('Copia non riuscita'); }
  },
  saveCapture() { saveCapture(); },
  mic() { if (S.ui.listening) { stopListening(); render(); } else startListening(); },
  toggleDay() { S.ui.showDay = !S.ui.showDay; render(); },
  toggleTask(id) {
    const t = S.tasks.find((x) => x.id === id); if (!t) return;
    const done = !t.done;
    updateTask(id, { done, done_at: done ? new Date().toISOString() : null });
  },
  openSched(id) {
    if (S.ui.schedId === id) { S.ui.schedId = null; render(); return; }
    const t = S.tasks.find((x) => x.id === id);
    S.ui.schedId = id;
    S.ui.schedDay = t?.due_date && t.due_date >= todayYmd() ? t.due_date : todayYmd();
    S.ui.schedTime = t?.due_time ? hhmm(t.due_time) : '12:00';
    render();
  },
  schedDay(id) { S.ui.schedDay = id; render(); },
  schedTime(id) { S.ui.schedTime = id; render(); },
  closeSched() { S.ui.schedId = null; render(); },
  async confirmSched() {
    const id = S.ui.schedId; if (!id) return;
    const day = S.ui.schedDay || todayYmd();
    const time = S.ui.schedTime || null;
    const isToday = day === todayYmd();
    S.ui.schedId = null;
    if (isToday && time) S.ui.showDay = true;
    const g = S.gcal.connected && time ? ' · anche su Google' : '';
    toast(isToday ? (time ? `In calendario oggi alle ${time}${g}` : 'Messa per oggi') : `Spostata a ${dayLabel(day)}${time ? ' alle ' + time : ''}${g}`);
    await updateTask(id, { due_date: day, due_time: time, rescheduled_at: isToday ? null : new Date().toISOString() });
    await syncTask(id);
  },
  async connectGoogle() {
    try { const r = await gcal('authUrl'); window.location.href = r.url; } catch (err) { fail(err); }
  },
  async toggleCal(id) {
    const c = S.gcal.calendars.find((x) => x.calendar_id === id); if (!c) return;
    c.enabled = !c.enabled; render();
    try { await gcal('setCalendar', { calendarId: id, enabled: c.enabled }); await loadEvents(true); render(); } catch (err) { fail(err); }
  },
  week(id) {
    S.ui.weekOffset += Number(id);
    const mon = addDays(mondayOf(new Date()), S.ui.weekOffset * 7);
    S.ui.weekSel = S.ui.weekOffset === 0 ? todayYmd() : ymd(mon);
    render();
  },
  weekSel(id) { S.ui.weekSel = id; render(); },
  async month(id) { S.ui.monthOffset += Number(id); render(); await loadEvents(); render(); },
  monthToday() { S.ui.monthOffset = 0; S.ui.calSel = todayYmd(); render(); },
  calSel(id) { S.ui.calSel = id; render(); },
  // Cambio tema con transizione: un cerchio che si allarga dal pulsante (View Transitions), altrimenti dissolvenza.
  toggleTheme(_id, el) {
    const goDark = !isDark();
    const now = new Date();
    const btn = el || document.querySelector('.theme-btn');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const useVT = document.startViewTransition && !reduce && btn;
    const DUR = 520;
    let x = 0, y = 0, end = 0, metaDelay = 0;
    if (useVT) {
      const r = btn.getBoundingClientRect();
      x = r.left + r.width / 2; y = r.top + r.height / 2;
      end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      // Quando il cerchio copre tutta la fascia in alto (fino all'angolo più lontano): lì cambia anche la barra di stato.
      const topReach = Math.hypot(Math.max(x, innerWidth - x), y);
      metaDelay = Math.round(DUR * Math.sqrt(Math.min(1, topReach / end)) * 0.85);
    }
    const switchIt = () => {
      // Se il nuovo tema coincide con quello automatico, niente override; altrimenti vale fino al prossimo tramonto/alba.
      if (goDark === autoDark(now)) ls.set('themeOverride', null);
      else ls.set('themeOverride', { theme: goDark ? 'dark' : 'light', until: nextSunChange(now) });
      themeAnimUntil = Date.now() + 700;
      applyTheme(metaDelay); render();
    };
    if (useVT) {
      const vt = document.startViewTransition(switchIt);
      vt.ready.then(() => {
        document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
          { duration: DUR, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' });
      }).catch(() => {});
    } else {
      document.documentElement.classList.add('theme-fade');
      switchIt();
      setTimeout(() => document.documentElement.classList.remove('theme-fade'), 450);
    }
  },
  evOpen(k) {
    const e = findEv(k); if (!e) return;
    const st = new Date(e.start), en = new Date(e.end);
    Object.assign(S.ui, { evEdit: k, evTitle: e.title, evDay: e.allDay ? e.start : ymd(st), evStart: e.allDay ? '' : `${pad(st.getHours())}:${pad(st.getMinutes())}`, evEnd: e.allDay ? '' : `${pad(en.getHours())}:${pad(en.getMinutes())}` });
    render();
  },
  evCancel() { S.ui.evEdit = null; render(); },
  // Elimina l'evento anche da Google Calendar, con qualche secondo per annullare.
  evDelete() {
    const k = S.ui.evEdit; const e = findEv(k); if (!e) return;
    S.ui.evEdit = null; evGone.add(k);
    let undone = false;
    toast('Evento eliminato', () => { undone = true; evGone.delete(k); render(); });
    render();
    setTimeout(async () => {
      if (undone) return;
      try {
        await gcal('deleteEvent', { calendarId: e.cal, eventId: e.id });
        S.events = S.events.filter((x) => evKey(x) !== k);
      } catch (err) { toast('Calendario: ' + err.message); }
      evGone.delete(k); render();
    }, 4600);
  },
  evSave() {
    const u = S.ui; const e = findEv(u.evEdit); if (!e) return;
    const title = u.evTitle.trim() || e.title;
    let start, end;
    if (e.allDay) {
      const len = Math.max(1, Math.round((parseYmd(e.end) - parseYmd(e.start)) / 864e5));
      if (u.evDay && u.evDay !== e.start) { start = u.evDay; end = addDaysYmd(u.evDay, len); }
    } else if (u.evDay && u.evStart && u.evEnd) {
      start = new Date(`${u.evDay}T${u.evStart}:00`); end = new Date(`${u.evDay}T${u.evEnd}:00`);
      if (end <= start) end = addDays(end, 1); // finisce dopo mezzanotte
      if (start.getTime() === new Date(e.start).getTime() && end.getTime() === new Date(e.end).getTime()) { start = end = null; }
    }
    u.evEdit = null;
    saveEvent(e, { title, start, end });
  },
  rmCapImg(id) {
    const im = S.ui.capImgs.find((x) => x.id === id);
    if (im) URL.revokeObjectURL(im.url);
    S.ui.capImgs = S.ui.capImgs.filter((x) => x.id !== id);
    render();
  },
  viewImg(path) { S.ui.viewImg = path; render(); },
  closeImg() { S.ui.viewImg = null; render(); },
  // Da task di oggi alla Mente (il contrario di "To-do").
  async toMind(id) {
    const t = S.tasks.find((x) => x.id === id); if (!t) return;
    S.tasks = S.tasks.filter((x) => x.id !== id);
    if (S.ui.schedId === id) S.ui.schedId = null;
    render();
    try {
      const { data, error } = await sb.from('captures').insert({ body: t.title, kind: 'idea', status: 'archived', ...(t.images?.length ? { images: t.images } : {}) }).select().single();
      if (error) throw error;
      S.captures.unshift(data);
      toast('Spostata nella Mente');
      thoughtSync();
      if (t.gcal_event_id && S.gcal.connected) {
        try { await sb.from('tasks').update({ due_time: null }).eq('id', id); await gcal('syncTask', { taskId: id }); } catch (err) { console.warn(err); }
      }
      const { error: e2 } = await sb.from('tasks').delete().eq('id', id);
      if (e2) throw e2;
    } catch (err) { S.tasks.push(t); render(); fail(err); }
  },
  // Dalla Mente al blocco "Da smistare" di Settimana: la voce vola verso Settimana.
  async toInbox(id) {
    const c = S.captures.find((x) => x.id === id); if (!c) return;
    const row = app.querySelector(`[data-cap="${id}"]`);
    if (row) flyCapture(c.body, 'settimana', row.querySelector('.li-title') || row);
    c.status = 'inbox'; render();
    const { error } = await sb.from('captures').update({ status: 'inbox' }).eq('id', id);
    if (error) { c.status = 'archived'; render(); fail(error); }
    else { toast('Spostato in Da smistare', null, { label: 'Smista ora →', run: openInbox }); thoughtSync(); }
  },
  toastAct() {
    const a = toastAct; toastAct = null; toastUndo = null; S.ui.toast = ''; clearTimeout(toastTimer);
    if (a) a.run(); else render();
  },
  // Non serve più: la voce scorre a destra e sparisce (non si cancella: esce dalla Mente).
  async capDone(id) {
    const c = S.captures.find((x) => x.id === id); if (!c) return;
    const row = app.querySelector(`[data-cap="${id}"]`);
    const finish = () => { S.captures = S.captures.filter((x) => x.id !== id); render(); };
    if (row && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const h = row.offsetHeight;
      const a = row.animate([{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(110%)', opacity: 0 }], { duration: 320, easing: 'cubic-bezier(.4, 0, .6, 1)', fill: 'forwards' });
      a.onfinish = () => {
        row.style.overflow = 'hidden';
        row.animate([{ height: h + 'px', minHeight: h + 'px' }, { height: '0px', minHeight: '0px', borderTopWidth: '0px' }], { duration: 200, easing: 'ease-out', fill: 'forwards' }).onfinish = finish;
      };
    } else finish();
    const { error } = await sb.from('captures').update({ status: 'done' }).eq('id', id);
    if (error) { S.captures.unshift(c); render(); fail(error); } else thoughtSync();
  },
  // Dalla Mente alle task di oggi con un tocco.
  async toTodo(id) {
    const c = S.captures.find((x) => x.id === id); if (!c) return;
    try {
      const t = await addTask(cleanTaskTitle(c.body), { source: 'inbox', ...(c.images?.length ? { images: c.images } : {}) });
      S.captures = S.captures.filter((x) => x.id !== id);
      render();
      toast('Spostato nelle task di oggi');
      const { error } = await sb.from('captures').update({ status: 'planned', planned_task_id: t.id }).eq('id', id);
      if (error) throw error;
      thoughtSync();
    } catch (err) { fail(err); }
  },
  // Smistata: la riga si accende, sale e sparisce (animazione diversa dalla spunta della Mente).
  async planCapture(id) {
    const c = S.captures.find((x) => x.id === id); if (!c || c._out) return;
    const day = S.view === 'calendario' ? S.ui.calSel : S.ui.weekSel;
    c._out = true;
    const gone = new Promise((r) => smistaOut(app.querySelector(`[data-inbox="${id}"]`), r));
    try {
      const prefix = c.kind === 'studio' ? 'Studiare: ' : '';
      const t = await addTask(prefix + c.body, { due_date: day, source: 'inbox', ...(c.images?.length ? { images: c.images } : {}) });
      await gone;
      c.status = 'planned';
      S.captures = S.captures.filter((x) => x.id !== id);
      render();
      toast(`Messo ${dayLabel(day)}`);
      const { error } = await sb.from('captures').update({ status: 'planned', planned_task_id: t.id }).eq('id', id);
      if (error) throw error;
    } catch (err) { delete c._out; render(); fail(err); }
  },
  async archiveCapture(id) {
    const c = S.captures.find((x) => x.id === id); if (!c || c._out) return;
    c._out = true;
    await new Promise((r) => smistaOut(app.querySelector(`[data-inbox="${id}"]`), r));
    delete c._out;
    c.status = 'archived'; render();
    const { error } = await sb.from('captures').update({ status: 'archived' }).eq('id', id);
    if (error) { c.status = 'inbox'; render(); fail(error); } else { toast('Spostato in Mente'); thoughtSync(); }
  },
  spMonth(id) { S.ui.spMonth = Math.min(0, S.ui.spMonth + Number(id)); render(); },
  openCat(id) { Object.assign(S.ui, { spCat: id, spCatAll: false, exEdit: null, adding: false }); render(); window.scrollTo({ top: 0 }); },
  closeCat() { Object.assign(S.ui, { spCat: null, exEdit: null }); render(); window.scrollTo({ top: 0 }); },
  catRange(id) { S.ui.spCatAll = id === '1'; S.ui.exEdit = null; render(); },
  addExpense() {
    // Al ritorno nell'app la spesa compare da sola (ricarica su visibilitychange).
    if (IS_IOS && !S.ui.adding) { location.href = SHORTCUT_URL; return; }
    S.ui.adding = !S.ui.adding; if (S.ui.adding) focusLater('exAmount'); render();
  },
  cancelExpense() { S.ui.adding = false; render(); },
  exCat(id) { S.ui.exCat = id; render(); },
  exMethod(id) { S.ui.exMethod = id; render(); },
  async saveExpense() {
    const u = S.ui;
    const amount = Number(String(u.exAmount).replace(/\s/g, '').replace(',', '.'));
    if (!amount || amount < 0) { toast('Scrivi un importo valido'); return; }
    if (!u.exDesc.trim()) { toast(u.exMethod === 'in' ? 'Scrivi da dove arriva' : 'Scrivi cosa hai comprato'); return; }
    const isIn = u.exMethod === 'in';
    try {
      const { data, error } = await sb.from('expenses').insert({
        amount, month_key: financialKey(new Date()), description: u.exDesc.trim(), category: isIn ? 'Entrate' : u.exCat, method: isIn ? 'manual' : u.exMethod, direction: isIn ? 'in' : 'out'
      }).select().single();
      if (error) throw error;
      S.expenses.unshift(data);
      Object.assign(u, { adding: false, exAmount: '', exDesc: '', spMonth: 0, exMethod: 'manual' });
      toast(isIn ? `Entrata salvata: €${eur(amount)}` : `Salvata: €${eur(amount)} in ${data.category}`);
      if (S.notion.state !== 'off') notionSync(false);
    } catch (err) { fail(err); }
  },
  edCat(id) { S.ui.exEdit.cat = id; render(); },
  edCancel() { S.ui.exEdit = null; render(); },
  async edSave() {
    const ed = S.ui.exEdit; const e = ed && S.expenses.find((x) => x.id === ed.id); if (!e) return;
    const amount = Number(String(S.ui.edAmount).replace(/[€\s]/g, '').replace(',', '.'));
    if (!amount || amount < 0) { toast('Scrivi un importo valido'); return; }
    if (!S.ui.edDesc.trim()) { toast('Scrivi una descrizione'); return; }
    const patch = { amount, description: S.ui.edDesc.trim(), category: e.direction === 'in' ? e.category : ed.cat };
    const old = { amount: e.amount, description: e.description, category: e.category };
    Object.assign(e, patch); S.ui.exEdit = null; render();
    const { error } = await sb.from('expenses').update(patch).eq('id', e.id);
    if (error) { Object.assign(e, old); render(); fail(error); return; }
    toast(old.category !== patch.category ? `Spostata in ${patch.category}` : 'Movimento aggiornato');
    try {
      const { data, error: err } = await sb.functions.invoke('notion-sync', { body: { action: 'update', id: e.id } });
      if (err || data?.error) throw err || new Error(data.error);
    } catch (err) { console.warn(err); toast('Salvata in Jarvis, ma non su Notion: riprova a sincronizzare'); }
  },
  async delExpense(id) {
    const e = S.expenses.find((x) => x.id === id); if (!e) return;
    if (!confirm(`Eliminare "${e.description}" (€${eur(e.amount)})?${e.notion_page_id ? ' Verrà tolta anche da Notion.' : ''}`)) return;
    S.expenses = S.expenses.filter((x) => x.id !== id); render();
    if (e.notion_page_id) {
      try { await sb.functions.invoke('notion-sync', { body: { action: 'archive', pageId: e.notion_page_id } }); } catch (err) { console.warn(err); }
    }
    const { error } = await sb.from('expenses').delete().eq('id', id);
    if (error) fail(error);
  },
  notionSync() { notionSync(true); },
  budget() {
    const key = shiftKey(financialKey(new Date()), S.ui.spMonth);
    const v = prompt(`Budget di ${keyName(key)} in euro (vuoto = somma dei tetti, €${eur(CAPS_TOTAL)})`, String(budgetFor(key)));
    if (v === null) return;
    const n = Number(String(v).replace(/[€\s]/g, '').replace(',', '.'));
    if (!String(v).trim() || n === CAPS_TOTAL) ls.set('budget:' + key, null);
    else if (n > 0) ls.set('budget:' + key, n);
    render();
  },
  mFilter(id) { S.ui.mFilter = id; render(); },
  tasksAll() { S.ui.tasksAll = !S.ui.tasksAll; render(); },
  editTask(id) {
    const t = S.tasks.find((x) => x.id === id); if (!t) return;
    S.ui.editId = id; S.ui.editText = t.title; focusLater('edit-' + id); render();
  },
  deleteTask(id) {
    const i = S.tasks.findIndex((x) => x.id === id); if (i < 0) return;
    const t = S.tasks[i];
    S.tasks.splice(i, 1);
    if (S.ui.schedId === id) S.ui.schedId = null;
    let undone = false;
    toast('Task eliminata', () => { undone = true; S.tasks.splice(i, 0, t); render(); });
    setTimeout(async () => {
      if (undone) return;
      if (t.gcal_event_id && S.gcal.connected) {
        try { await sb.from('tasks').update({ due_time: null }).eq('id', id); await gcal('syncTask', { taskId: id }); } catch (err) { console.warn(err); }
      }
      const { error } = await sb.from('tasks').delete().eq('id', id);
      if (error) { S.tasks.splice(i, 0, t); fail(error); }
    }, 4600);
  },
  undo() { const f = toastUndo; toastUndo = null; S.ui.toast = ''; clearTimeout(toastTimer); if (f) f(); render(); },
  garminRefresh() { refreshGarmin(true); },
  wtAll(id) { S.ui.wtAll = id === '1'; render(); },
  weekTodos() { S.ui.weekTodosOpen = S.ui.weekTodosOpen === false; ls.set('weekTodosOpen', S.ui.weekTodosOpen); render(); },
  corpoWeek(id) { S.ui.corpoWeek = Math.min(0, (S.ui.corpoWeek || 0) + Number(id)); render(); },
  async logout() { await sb.auth.signOut(); },
  async signup() {
    const form = app.querySelector('[data-form="login"]');
    const email = form.email.value.trim(), password = form.password.value;
    if (!email || password.length < 8) { S.ui.loginErr = 'Inserisci email e una password di almeno 8 caratteri.'; render(); return; }
    S.ui.loginBusy = true; S.ui.loginErr = ''; render();
    const { error } = await sb.auth.signUp({ email, password });
    if (error) { S.ui.loginBusy = false; S.ui.loginErr = error.message.includes('Registrazione') || error.message.includes('Database error') ? 'Questa email non può registrarsi.' : error.message; render(); return; }
    const r = await sb.auth.signInWithPassword({ email, password });
    S.ui.loginBusy = false;
    if (r.error) { S.ui.loginErr = r.error.message; render(); }
  }
};

function navIndexAt(nav, x) {
  const r = nav.getBoundingClientRect();
  const w = (r.width - 12) / BOTTOM.length;
  return Math.max(0, Math.min(BOTTOM.length - 1, (x - r.left - 6) / w - 0.5));
}
app.addEventListener('pointerdown', (e) => {
  const nav = e.target.closest('.nav-bottom');
  if (!nav) return;
  navDrag = { nav, x0: e.clientX, moved: false, id: e.pointerId };
});
app.addEventListener('pointermove', (e) => {
  if (!navDrag || e.pointerId !== navDrag.id) return;
  if (!navDrag.moved && Math.abs(e.clientX - navDrag.x0) < 8) return;
  if (!navDrag.moved) { navDrag.moved = true; navDrag.nav.classList.add('dragging'); try { navDrag.nav.setPointerCapture(e.pointerId); } catch { /* ok */ } }
  navDrag.nav.style.setProperty('--i', navIndexAt(navDrag.nav, e.clientX));
});
const endNavDrag = (e) => {
  if (!navDrag || e.pointerId !== navDrag.id) return;
  const d = navDrag; navDrag = null;
  if (!d.moved) return;
  d.nav.classList.remove('dragging');
  const idx = Math.round(navIndexAt(d.nav, e.clientX));
  d.nav.style.setProperty('--i', idx);
  navPrevIdx = idx;
  suppressNavClick = true; setTimeout(() => { suppressNavClick = false; }, 350);
  if (bottomOf(S.view) !== BOTTOM[idx]) actions.go(BOTTOM[idx]);
};
let suppressNavClick = false;

// Telefono: swipe orizzontale in mezzo alla pagina → sezione dopo (sinistra) o prima (destra).
// Esclusi barra in basso, cattura, campi di testo, foglio evento, eventi trascinabili ed elementi che scorrono in orizzontale.
let swipe = null;
const scrollsX = (el) => { for (let n = el; n && n !== app; n = n.parentElement) { if (n.scrollWidth > n.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return true; } return false; };
document.addEventListener('touchstart', (e) => {
  swipe = null;
  if (isWide() || !S.session || e.touches.length !== 1 || S.ui.editId || S.ui.evEdit || S.ui.capOpen || S.ui.noteId || S.ui.neId) return;
  const t = e.target;
  if (t.closest('.nav-bottom, .capture-wrap, input, textarea, select, .ev-sheet, [data-evkey], .fly, .lightbox') || scrollsX(t)) return;
  const p = e.touches[0];
  swipe = { x: p.clientX, y: p.clientY, t: Date.now() };
}, { passive: true });
document.addEventListener('touchend', (e) => {
  if (!swipe) return;
  const p = e.changedTouches[0];
  const dx = p.clientX - swipe.x, dy = p.clientY - swipe.y, dt = Date.now() - swipe.t;
  swipe = null;
  if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8 || dt > 700) return;
  const i = BOTTOM.indexOf(bottomOf(S.view)) + (dx < 0 ? 1 : -1);
  if (i < 0 || i >= BOTTOM.length) return;
  suppressNavClick = true; setTimeout(() => { suppressNavClick = false; }, 350);
  actions.go(BOTTOM[i]);
}, { passive: true });
document.addEventListener('touchcancel', () => { swipe = null; }, { passive: true });
app.addEventListener('pointerup', endNavDrag);
app.addEventListener('pointercancel', endNavDrag);

app.addEventListener('click', (e) => {
  if (suppressNavClick && e.target.closest('.nav-bottom')) { e.preventDefault(); return; }
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.action];
  if (fn) { e.preventDefault(); fn(el.dataset.id, el); }
});

app.addEventListener('input', (e) => {
  const el = e.target;
  const key = el.dataset?.model; if (!key) return;
  S.ui[key] = el.value;
  if (key === 'draft' && !S.ui.capOpen && el.value) { S.ui.capOpen = true; render(); }
  if (key === 'bSearch') render();
  if (key === 'schedDay' || key === 'schedTime') render();
});

// Foto nella cattura: dal pulsante (fotocamera o libreria), incollate o trascinate sulla barra.
app.addEventListener('change', (e) => {
  if (e.target.id !== 'capFile') return;
  const files = [...e.target.files]; e.target.value = '';
  addCapImages(files);
});
document.addEventListener('paste', (e) => {
  if (!S.session) return;
  const files = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith('image/'));
  if (!files.length) return;
  const t = e.target;
  // Incolla nella barra di cattura, o ovunque se non stai scrivendo in un altro campo.
  if (t.id !== 'cap' && t.closest && t.closest('input, textarea, [contenteditable]')) return;
  e.preventDefault();
  addCapImages(files);
});
app.addEventListener('dragover', (e) => { if (e.target.closest('.capture-wrap') && [...(e.dataTransfer?.types || [])].includes('Files')) e.preventDefault(); });
app.addEventListener('drop', (e) => {
  if (!e.target.closest('.capture-wrap')) return;
  e.preventDefault();
  addCapImages(e.dataTransfer.files);
});

app.addEventListener('focusout', (e) => {
  if (rendering) return;
  const id = e.target.dataset?.edit;
  if (id && S.ui.editId === id) saveTaskEdit(id);
});

async function saveTaskEdit(id) {
  const c = S.captures.find((x) => x.id === id);
  if (c) {
    const body = S.ui.editText.trim();
    S.ui.editId = null;
    if (!body || body === c.body) { render(); return; }
    const old = c.body; c.body = body; render();
    const { error } = await sb.from('captures').update({ body }).eq('id', id);
    if (error) { c.body = old; render(); fail(error); } else thoughtSync();
    return;
  }
  const t = S.tasks.find((x) => x.id === id);
  const title = S.ui.editText.trim();
  S.ui.editId = null;
  if (!t || !title || title === t.title) { render(); return; }
  await updateTask(id, { title });
  if (t.gcal_event_id) syncTask(id);
}

// Niente zoom col pizzico su iPhone (Safari ignora user-scalable=no): blocchiamo il gesto.
['gesturestart', 'gesturechange'].forEach((t) => document.addEventListener(t, (e) => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', (e) => { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });

// Telefono: tocco fuori dalla barra di cattura mentre scrivi → salva (se c'è testo) e chiude la tastiera.
// I tag, l'invio e il microfono stanno dentro la barra, quindi toccarli non salva.
document.addEventListener('pointerdown', (e) => {
  if (isWide() || !S.ui.capOpen || e.target.closest('.capture-wrap')) return;
  if (S.ui.draft.trim() || S.ui.capImgs.length) { saveCapture(); return; }
  S.ui.capOpen = false; S.ui.kind = 'auto'; stopListening();
  document.activeElement?.blur();
  render();
}, true);

app.addEventListener('focusin', (e) => {
  if (e.target.id === 'cap' && !S.ui.capOpen) { S.ui.capOpen = true; render(); }
});

app.addEventListener('keydown', async (e) => {
  if (e.key === 'Escape' && S.ui.capOpen) { S.ui.capOpen = false; stopListening(); document.activeElement?.blur(); render(); return; }
  if (e.target.dataset?.edit && e.key === 'Escape') { S.ui.editId = null; render(); return; }
  if (e.key !== 'Enter' || e.isComposing) return;
  const id = e.target.id;
  if (e.target.dataset?.edit) { e.preventDefault(); e.target.blur(); return; }
  if (id === 'cap') { e.preventDefault(); saveCapture(); }
  if (id === 'newTask') {
    e.preventDefault();
    const title = S.ui.newTask.trim(); if (!title) return;
    S.ui.newTask = ''; focusLater('newTask');
    try { await addTask(title); render(); } catch (err) { fail(err); }
  }
  if (id === 'exAmount' || id === 'exDesc') { e.preventDefault(); actions.saveExpense(); }
  if (id === 'edAmount' || id === 'edDesc') { e.preventDefault(); actions.edSave(); }
});

// Chiudi il pannello dei tag toccando fuori dalla barra di cattura (senza rubare il tocco ai pulsanti).
document.addEventListener('click', (e) => {
  if (!S.ui.capOpen || S.ui.draft || S.ui.capImgs.length) return;
  if (e.target.closest('.capture-wrap')) return;
  S.ui.capOpen = false;
  if (!e.target.closest('[data-action]')) render();
}, true);

app.addEventListener('submit', async (e) => {
  if (e.target.dataset.form !== 'login') return;
  e.preventDefault();
  const email = e.target.email.value.trim(), password = e.target.password.value;
  S.ui.loginBusy = true; S.ui.loginErr = ''; render();
  const { error } = await sb.auth.signInWithPassword({ email, password });
  S.ui.loginBusy = false;
  if (error) { S.ui.loginErr = error.message === 'Invalid login credentials' ? 'Email o password non corretti.' : error.message; render(); }
});

// Cmd/Ctrl+K apre la cattura su computer.
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && S.ui.viewImg) { S.ui.viewImg = null; render(); return; }
  if (e.key === 'Escape' && S.ui.neId) { S.ui.neId = null; render(); return; }
  if (e.key === 'Escape' && S.ui.noteId) { S.ui.noteId = null; render(); return; }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); S.ui.capOpen = true; focusLater('cap'); render(); }
});

// Scrivi ovunque → va nella cattura. Se non stai già scrivendo in un campo, il primo tasto apre "Cattura qualcosa…"
// con quella lettera dentro; i tasti successivi finiscono lì da soli. Vale con ogni tastiera fisica (computer, iPad, iPhone).
document.addEventListener('keydown', (e) => {
  if (!S.session || e.defaultPrevented || e.isComposing || e.metaKey || e.ctrlKey) return;
  if (e.key.length !== 1 || e.key === ' ') return;               // solo caratteri stampabili (niente frecce, Invio, spazio iniziale)
  const t = e.target;
  if (t && t.closest && t.closest('input, textarea, select, [contenteditable]')) return; // stai già scrivendo altrove
  if (S.ui.editId || S.ui.evEdit || S.ui.viewImg || S.ui.noteId || S.ui.neId || !document.getElementById('cap')) return;
  e.preventDefault();
  S.ui.draft += e.key;
  S.ui.capOpen = true;
  focusLater('cap');
  render();
});

wideMq.addEventListener('change', render);

// ---------------------------------------------------------------- Avvio
async function onSession(session) {
  S.session = session;
  if (session) {
    try { await loadAll(); } catch (err) { console.error(err); S.ui.toast = 'Errore nel caricare i dati'; }
  }
  S.loading = false;
  render();
  if (session) {
    maybeAutoRefreshGarmin();
    await loadGcal();
    render();
    shiftSync();
    const g = new URLSearchParams(location.search).get('google');
    if (g) {
      history.replaceState(null, '', location.pathname);
      toast({ ok: 'Google Calendar collegato', denied: 'Collegamento annullato', error: 'Collegamento non riuscito, riprova' }[g] || '');
    }
  }
}

applyTheme();
setInterval(applyTheme, 5 * 60 * 1000);
// A mezzanotte (o al ritorno sull'app) aggiorna la giornata.
let lastDay = todayYmd();
// Tastiera su iPhone: la barra "Cattura qualcosa…" sale sopra la tastiera, così vedi cosa scrivi; la barra in basso si nasconde.
function fitKeyboard() {
  const vv = window.visualViewport;
  if (!vv) return;
  const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
  document.documentElement.style.setProperty('--kb', kb + 'px');
  document.documentElement.classList.toggle('kb-open', kb > 80);
}
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', fitKeyboard);
  window.visualViewport.addEventListener('scroll', fitKeyboard);
}

// ---- Movimenti: tieni premuto (o tasto destro sul computer) per modificare categoria, importo e descrizione.
let expPress = null;
function openExpEdit(id) {
  const e = S.expenses.find((x) => x.id === id); if (!e) return;
  S.ui.exEdit = { id, cat: e.category }; S.ui.edAmount = Number(e.amount).toFixed(2).replace('.', ','); S.ui.edDesc = e.description;
  if (navigator.vibrate) navigator.vibrate(10);
  render(); focusLater('edDesc');
}
app.addEventListener('pointerdown', (e) => {
  const li = e.target.closest('.li[data-exp]'); if (!li || e.button > 0 || e.target.closest('button')) return;
  li.classList.add('pressing');
  expPress = { li, x: e.clientX, y: e.clientY, timer: setTimeout(() => { expPress = null; li.classList.remove('pressing'); openExpEdit(li.dataset.exp); }, 450) };
});
const expPressEnd = () => { if (expPress) { clearTimeout(expPress.timer); expPress.li.classList.remove('pressing'); expPress = null; } };
app.addEventListener('pointermove', (e) => { if (expPress && Math.hypot(e.clientX - expPress.x, e.clientY - expPress.y) > 8) expPressEnd(); });
app.addEventListener('pointerup', expPressEnd);
app.addEventListener('pointercancel', expPressEnd);
app.addEventListener('contextmenu', (e) => {
  const li = e.target.closest('.li[data-exp]'); if (!li) return;
  e.preventDefault(); expPressEnd(); if (!S.ui.exEdit || S.ui.exEdit.id !== li.dataset.exp) openExpEdit(li.dataset.exp);
});

// ---- Blocchi evento: trascina per spostare, maniglia in basso per allungare/accorciare, tocco per modificare.
// Su telefono il trascinamento parte con una pressione prolungata (così lo scorrimento della pagina resta normale).
let tbDrag = null;
const SNAP = PPH / 4; // 15 minuti
app.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('.tb-ev[data-evkey]'); if (!el || e.button > 0) return;
  const ev = findEv(el.dataset.evkey); if (!ev) return;
  tbDrag = { el, ev, mode: e.target.closest('.tb-rs') ? 'resize' : 'move', x0: e.clientX, y0: e.clientY, top0: parseFloat(el.style.top), h0: parseFloat(el.style.height),
    laneH: el.parentElement.offsetHeight, active: false, moved: false, pid: e.pointerId, touch: e.pointerType !== 'mouse', delta: 0, timer: null };
  if (tbDrag.touch) tbDrag.timer = setTimeout(() => { if (tbDrag && !tbDrag.moved) startTbDrag(); }, tbDrag.mode === 'resize' ? 150 : 350);
});
function startTbDrag() {
  tbDrag.active = true; tbDrag.el.classList.add('dragging');
  try { tbDrag.el.setPointerCapture(tbDrag.pid); } catch { /* ok */ }
  if (navigator.vibrate) navigator.vibrate(8);
}
app.addEventListener('pointermove', (e) => {
  const d = tbDrag; if (!d || e.pointerId !== d.pid) return;
  const dy = e.clientY - d.y0, dx = e.clientX - d.x0;
  if (!d.active) {
    if (Math.abs(dy) > 6 || Math.abs(dx) > 6) {
      d.moved = true;
      if (d.touch) { clearTimeout(d.timer); tbDrag = null; return; } // era uno scorrimento
      startTbDrag();
    } else return;
  }
  e.preventDefault();
  const steps = Math.round(dy / SNAP);
  if (d.mode === 'move') {
    const top = Math.max(1, Math.min(d.laneH - d.h0, d.top0 + steps * SNAP));
    d.delta = Math.round((top - d.top0) / SNAP) * 15;
    d.el.style.top = top + 'px';
  } else {
    const h = Math.max(SNAP - 2, Math.min(d.laneH - d.top0, d.h0 + steps * SNAP));
    d.delta = Math.round((h - d.h0) / SNAP) * 15;
    d.el.style.height = h + 'px';
  }
  const st = new Date(d.ev.start), en = new Date(d.ev.end);
  const ns = d.mode === 'move' ? new Date(st.getTime() + d.delta * 60000) : st;
  let ne = new Date(en.getTime() + d.delta * 60000);
  if (ne - ns < 15 * 60000) ne = new Date(ns.getTime() + 15 * 60000);
  const m = d.el.querySelector('.tb-m'); if (m) m.textContent = `${hhmm(ns.toTimeString())} – ${hhmm(ne.toTimeString())}`;
  d.ns = ns; d.ne = ne;
});
function endTbDrag(e, cancelled) {
  const d = tbDrag; if (!d || (e && e.pointerId !== d.pid)) return;
  clearTimeout(d.timer); tbDrag = null;
  if (d.active) {
    if (!cancelled && d.delta) saveEvent(d.ev, { start: d.ns, end: d.ne }); else render();
  } else if (!d.moved && !cancelled) actions.evOpen(d.el.dataset.evkey);
}
app.addEventListener('pointerup', (e) => endTbDrag(e, false));
app.addEventListener('pointercancel', (e) => endTbDrag(e, true));
// Durante il trascinamento col dito la pagina non deve scorrere.
document.addEventListener('touchmove', (e) => { if (tbDrag && tbDrag.active) e.preventDefault(); }, { passive: false });
app.addEventListener('contextmenu', (e) => { if (e.target.closest('.tb-ev[data-evkey]')) e.preventDefault(); });
app.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && S.ui.evEdit) actions.evCancel();
  if (e.key === 'Enter' && e.target.id === 'evTitle') { e.preventDefault(); actions.evSave(); }
});

// ---- Task trascinabili sul calendario: sul giorno del mese = cambia data, sulla giornata a blocchi = data + orario (a 15').
// Col mouse parte muovendo, col dito con pressione prolungata. Una task con orario finisce anche su Google Calendar.
let tkDrag = null, tkSuppressClick = false;
app.addEventListener('pointerdown', (e) => {
  if (e.button > 0 || tbDrag || S.ui.editId) return;
  const src = e.target.closest('[data-dragtask]'); if (!src) return;
  if (e.target.closest('input, .icon-btn, .check-btn, .sched, .thumbs, .thumb')) return;
  const t = S.tasks.find((x) => x.id === src.dataset.dragtask); if (!t) return;
  tkDrag = { t, src, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, pid: e.pointerId, touch: e.pointerType !== 'mouse', active: false, moved: false, timer: null, ghost: null, drop: null };
  if (tkDrag.touch) tkDrag.timer = setTimeout(() => { if (tkDrag && !tkDrag.moved) startTkDrag(); }, 350);
});
// Vicino al bordo alto/basso la pagina (o il riquadro che scorre) scorre da sola, per arrivare alle ore più avanti.
function scrollerAt(x, y) {
  let el = document.elementFromPoint(x, y);
  while (el && el !== document.body) {
    const cs = getComputedStyle(el);
    if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2) return el;
    el = el.parentElement;
  }
  return document.scrollingElement;
}
function tkAutoScroll() {
  const d = tkDrag; if (!d || !d.active) return;
  const edge = 70, h = window.innerHeight;
  const v = d.y < edge ? -Math.ceil((edge - d.y) / 5) : d.y > h - edge ? Math.ceil((d.y - (h - edge)) / 5) : 0;
  if (v) { d.ghost.style.visibility = 'hidden'; const sc = scrollerAt(d.x, d.y); d.ghost.style.visibility = ''; sc.scrollTop += v; moveTkDrag(d.x, d.y); }
  d.raf = requestAnimationFrame(tkAutoScroll);
}
function startTkDrag() {
  const d = tkDrag; d.active = true;
  d.ghost = document.createElement('div');
  d.ghost.className = 'tk-ghost';
  d.ghost.textContent = d.t.title;
  document.body.appendChild(d.ghost);
  d.src.classList.add('drag-src');
  document.documentElement.classList.add('tk-dragging');
  if (navigator.vibrate) navigator.vibrate(8);
  moveTkDrag(d.x, d.y);
  d.raf = requestAnimationFrame(tkAutoScroll);
}
function clearTkTarget() {
  document.querySelectorAll('.cell.drop').forEach((c) => c.classList.remove('drop'));
  document.querySelectorAll('.tb-drop').forEach((c) => c.remove());
}
function moveTkDrag(x, y) {
  const d = tkDrag;
  d.ghost.style.transform = `translate(${x + 12}px, ${y + 12}px)`;
  const el = document.elementFromPoint(x, y);
  clearTkTarget(); d.drop = null;
  const cell = el && el.closest('.cell[data-id]');
  const tb = el && el.closest('.tb[data-day]');
  if (cell) {
    cell.classList.add('drop');
    d.drop = { day: cell.dataset.id };
  } else if (tb) {
    const lane = tb.querySelector('.tb-lane'); const r = lane.getBoundingClientRect();
    const h0 = Number(tb.dataset.h0), h1 = Number(tb.dataset.h1);
    let m = h0 * 60 + Math.round(((y - r.top) / PPH) * 60 / 15) * 15;
    m = Math.max(h0 * 60, Math.min(h1 * 60 - 30, m, 23 * 60 + 30));
    const time = `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
    const p = document.createElement('div');
    p.className = 'tb-drop';
    p.style.top = `${((m - h0 * 60) / 60) * PPH + 1}px`; p.style.height = `${PPH / 2 - 2}px`;
    p.textContent = `${time} · ${d.t.title}`;
    lane.appendChild(p);
    d.drop = { day: tb.dataset.day, time };
  }
  d.ghost.classList.toggle('on-target', !!d.drop);
}
window.addEventListener('pointermove', (e) => {
  const d = tkDrag; if (!d || e.pointerId !== d.pid) return;
  d.x = e.clientX; d.y = e.clientY;
  if (!d.active) {
    if (Math.abs(e.clientX - d.x0) > 6 || Math.abs(e.clientY - d.y0) > 6) {
      d.moved = true;
      if (d.touch) { clearTimeout(d.timer); tkDrag = null; return; } // era uno scorrimento
      startTkDrag();
    } else return;
  }
  e.preventDefault();
  moveTkDrag(e.clientX, e.clientY);
});
function endTkDrag(e, cancelled) {
  const d = tkDrag; if (!d || (e && e.pointerId !== d.pid)) return;
  clearTimeout(d.timer); cancelAnimationFrame(d.raf); tkDrag = null;
  if (!d.active) return;
  clearTkTarget(); d.ghost.remove(); d.src.classList.remove('drag-src');
  document.documentElement.classList.remove('tk-dragging');
  tkSuppressClick = true; setTimeout(() => { tkSuppressClick = false; }, 60);
  if (!cancelled && d.drop) dropTask(d.t, d.drop.day, d.drop.time);
}
window.addEventListener('pointerup', (e) => endTkDrag(e, false));
window.addEventListener('pointercancel', (e) => endTkDrag(e, true));
document.addEventListener('touchmove', (e) => { if (tkDrag && tkDrag.active) e.preventDefault(); }, { passive: false });
// Dopo un trascinamento il "clic" finale non deve aprire la modifica della task o selezionare il giorno.
app.addEventListener('click', (e) => { if (tkSuppressClick) { e.stopPropagation(); e.preventDefault(); tkSuppressClick = false; } }, true);
app.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-dragtask]') && isWide()) e.preventDefault(); });
async function dropTask(t, day, time) {
  const due_time = time !== undefined ? time : (t.due_time ? hhmm(t.due_time) : null);
  if (t.due_date === day && (t.due_time ? hhmm(t.due_time) : null) === due_time) return;
  const isToday = day === todayYmd();
  S.ui.calSel = day;
  const g = S.gcal.connected && due_time ? ' · anche su Google' : '';
  toast(isToday ? (due_time ? `In calendario oggi alle ${due_time}${g}` : 'Messa per oggi') : `Spostata a ${dayLabel(day)}${due_time ? ' alle ' + due_time : ''}${g}`);
  await updateTask(t.id, { due_date: day, due_time, rescheduled_at: isToday ? null : new Date().toISOString() });
  await syncTask(t.id);
}

// Le modifiche fatte su Google (o da altri dispositivi) arrivano da sole: ricarico gli eventi ogni minuto.
setInterval(async () => {
  if (document.visibilityState !== 'visible' || !S.session || !S.gcal.connected || tbDrag || tkDrag || S.ui.evEdit) return;
  const before = JSON.stringify(S.events);
  await loadEvents(true);
  if (!tbDrag && !tkDrag && !S.ui.evEdit && JSON.stringify(S.events) !== before) render();
}, 60 * 1000);

document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible' || !S.session) return;
  applyTheme();
  if (todayYmd() !== lastDay) { lastDay = todayYmd(); S.ui.weekSel = lastDay; S.ui.calSel = lastDay; }
  try { await loadAll(); await loadEvents(true); render(); maybeAutoRefreshGarmin(); shiftSync(); } catch { /* offline */ }
});

sb.auth.onAuthStateChange((event, session) => {
  if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
    if ((S.session?.user?.id || null) !== (session?.user?.id || null) || S.loading) onSession(session);
  }
});
