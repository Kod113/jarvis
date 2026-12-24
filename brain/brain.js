// Brain — il second brain di David. Stesso database e stesso login di Jarvis (Supabase, progetto jarvis).
// - Note (brain_notes): Supabase è la fonte. Ogni modifica va subito sul database con dirty = true; la funzione brain (azione push)
//   la copia su Notion. Archivio = note con archived = true (fuori dalla vista di tutti i giorni, sempre cercabili).
// - Pensieri (captures con status 'archived'): sono gli stessi della Mente di Jarvis. Da qui diventano note, si uniscono a una nota,
//   vanno in "Da smistare" di Jarvis (status 'inbox') o si buttano (status 'done').
// - Offline: note e pensieri restano nel localStorage; le modifiche vanno in una coda (outbox) e partono appena torna la rete.
// - Come Obsidian: [[Titolo]] collega due note; nel foglio della nota ci sono i collegamenti in entrata, le menzioni e le note simili
//   (calcolate nel browser, senza AI). Lo smistamento con l'AI lo fa Claude in chat.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.117.2/+esm';

const SUPABASE_URL = 'https://ywebxcgltxvxgqptjuxk.supabase.co';
const SUPABASE_KEY = 'sb_publishable_DwYEydqU99Tkku7IsLyEiA_VSasIE9Z';
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } });

const AREAS = [
  ['Crescita personale', 'cres'], ['Comunicazione e relazioni', 'com'], ['Corso Mind', 'mind'], ['Università', 'uni'], ['Tech', 'tech'],
  ['Gaming', 'game'], ['Salute e fitness', 'salute'], ['Casa', 'casa'], ['Acquisti e liste', 'acq'], ['Viaggi e tempo libero', 'viaggi'],
  ['Media', 'media'], ['Varie', 'varie']
];
const areaCls = (a) => 't-' + ((AREAS.find((x) => x[0] === a) || [0, 'none'])[1]);

// ---------------------------------------------------------------- utilità
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
const ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* pieno o non disponibile */ } }
};
const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
function when(iso) {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso);
  const days = Math.round((new Date(ymd()) - new Date(ymd(d))) / 864e5);
  if (days === 0) return 'oggi';
  if (days === 1) return 'ieri';
  if (days < 7) return `${days} giorni fa`;
  return `${d.getDate()} ${MESI[d.getMonth()]}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}`;
}

// ---------------------------------------------------------------- tema (stesso di Jarvis: scuro dal tramonto all'alba a Roma)
const LAT = 41.9, LON = 12.5;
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
function nextSunChange(now) {
  const { rise, set } = sunTimes(now);
  if (now < rise) return rise.getTime();
  if (now < set) return set.getTime();
  const t = new Date(now); t.setDate(t.getDate() + 1);
  return sunTimes(t).rise.getTime();
}
function isDark() {
  const o = ls.get('jarvis.themeOverride', null); // condiviso con Jarvis
  if (o && Date.now() < o.until) return o.theme === 'dark';
  const now = new Date(); const { rise, set } = sunTimes(now);
  return now < rise || now > set;
}
function applyTheme() {
  const dark = isDark();
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.style.setProperty('--logo-bg', dark ? '#26262B' : '#2E5BDB');
  const m = $('#theme-color'); if (m) m.content = dark ? '#0F0F11' : '#EFEFEC';
}

// ---------------------------------------------------------------- icone
const I = {
  logo: '<svg aria-hidden="true" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="var(--logo-bg,#2E5BDB)"/><path d="M150 112h162l70 70v210a26 26 0 0 1-26 26H150a26 26 0 0 1-26-26V138a26 26 0 0 1 26-26z" fill="#fff"/><path d="M312 112v70h70" fill="none" stroke="#C9D6FA" stroke-width="18" stroke-linejoin="round"/><path d="M172 176h104M172 214h150" stroke="#C9D6FA" stroke-width="18" stroke-linecap="round"/><path d="M196 300l108-22M304 278l-52 80M196 300l56 58" stroke="#2E5BDB" stroke-width="14" stroke-linecap="round"/><circle cx="196" cy="300" r="25" fill="#2E5BDB"/><circle cx="304" cy="278" r="25" fill="#2E5BDB"/><circle cx="252" cy="358" r="22" fill="#8FA9F0"/></svg>',
  search: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  x: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  pin: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h6l-1 6 4 3v2H6v-2l4-3z"/><path d="M12 15v6"/></svg>',
  pinOn: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h6l-1 6 4 3v2H6v-2l4-3z"/><path d="M12 15v6" fill="none"/></svg>',
  box: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/></svg>',
  unbox: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M12 18v-6M9.5 14.5 12 12l2.5 2.5"/></svg>',
  trash: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  note: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M9 12h6M9 16h4"/></svg>',
  jarvis: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h12M12 6l6 6-6 6"/><path d="M20 4v16"/></svg>',
  check: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  moon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
  sun: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  ext: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>'
};

// ---------------------------------------------------------------- stato
const cache = ls.get('brain.cache', { notes: [], caps: [] });
const S = {
  session: null,
  notes: cache.notes || [],
  caps: cache.caps || [],
  tab: ls.get('brain.tab', 'note'),
  area: null,
  q: '',
  open: null,        // id della nota aperta
  editing: false,
  composing: false,
  clean: null,       // { i, list, picking }
  outbox: ls.get('brain.outbox', []),
  online: navigator.onLine,
  loaded: false
};
const saveCache = () => ls.set('brain.cache', { notes: S.notes, caps: S.caps, at: Date.now() });
const liveNotes = () => S.notes.filter((n) => !n.deleted);
const noteById = (id) => S.notes.find((n) => n.id === id);

// ---------------------------------------------------------------- dati
async function load() {
  const [n, c] = await Promise.all([
    sb.from('brain_notes').select('*').order('updated_at', { ascending: false }).limit(2000),
    sb.from('captures').select('*').eq('status', 'archived').order('created_at', { ascending: false }).limit(1000)
  ]);
  if (n.error) throw n.error;
  if (c.error) throw c.error;
  // Le modifiche ancora in coda vincono su quello che arriva dal server.
  const pending = new Map(S.outbox.filter((o) => o.t === 'note').map((o) => [o.row.id, o.row]));
  const notes = (n.data || []).map((r) => pending.has(r.id) ? { ...r, ...pending.get(r.id) } : r);
  for (const [id, row] of pending) if (!notes.some((x) => x.id === id)) notes.push(row);
  S.notes = notes.filter((x) => !x.deleted);
  const capPending = new Map(S.outbox.filter((o) => o.t === 'cap').map((o) => [o.id, o.patch]));
  const capNew = S.outbox.filter((o) => o.t === 'capNew').map((o) => o.row);
  S.caps = [...capNew, ...(c.data || [])].filter((x) => !(capPending.get(x.id)?.status && capPending.get(x.id).status !== 'archived'))
    .map((x) => capPending.has(x.id) ? { ...x, ...capPending.get(x.id) } : x);
  S.loaded = true;
  saveCache();
  render();
}

// Coda delle modifiche: parte subito se c'è rete, altrimenti appena torna.
function enqueue(op) {
  if (op.t === 'note') {
    const prev = S.outbox.find((o) => o.t === 'note' && o.row.id === op.row.id);
    if (prev) { Object.assign(prev.row, op.row); prev.tries = 0; } else S.outbox.push(op);
  } else S.outbox.push(op);
  ls.set('brain.outbox', S.outbox);
  saveCache();
  paintSync();
  flushSoon();
}
let flushTimer = null, flushing = false;
const flushSoon = (ms = 400) => { clearTimeout(flushTimer); flushTimer = setTimeout(flush, ms); };
async function flush() {
  if (flushing || !S.session || !S.outbox.length) return;
  flushing = true;
  let notes = false, caps = false;
  try {
    while (S.outbox.length) {
      const op = S.outbox[0];
      let error = null;
      if (op.t === 'note') { ({ error } = await sb.from('brain_notes').upsert(op.row)); notes = true; }
      else if (op.t === 'cap') { ({ error } = await sb.from('captures').update(op.patch).eq('id', op.id)); caps = true; }
      else if (op.t === 'capNew') { ({ error } = await sb.from('captures').insert(op.row)); caps = true; }
      if (error) {
        op.tries = (op.tries || 0) + 1;
        if (op.tries >= 6) { S.outbox.shift(); toast('Una modifica non è stata salvata: ' + (error.message || 'errore')); }
        break;
      }
      S.outbox.shift();
      ls.set('brain.outbox', S.outbox);
    }
  } catch (e) { console.warn('flush', e); }
  flushing = false;
  ls.set('brain.outbox', S.outbox);
  paintSync();
  if (notes) callBrainSoon('push');
  if (caps) callBrainSoon('thoughts');
  if (S.outbox.length) flushSoon(S.online ? 15000 : 60000);
}
// Copia su Notion (funzione brain): raggruppata, una alla volta, mai bloccante.
const brainTimers = {};
function callBrainSoon(action) {
  clearTimeout(brainTimers[action]);
  brainTimers[action] = setTimeout(async () => {
    try { await sb.functions.invoke('brain', { body: { action } }); } catch (e) { console.warn('brain', action, e); }
  }, action === 'push' ? 4000 : 1500);
}

// ---------------------------------------------------------------- note
function saveNote(n, patch, { silent = false } = {}) {
  const now = new Date().toISOString();
  Object.assign(n, patch, { updated_at: now, edited_at: ymd(), dirty: true });
  if (!S.notes.includes(n)) S.notes.unshift(n);
  enqueue({ t: 'note', row: { id: n.id, title: n.title || '', body: n.body || '', area: n.area || null, archived: !!n.archived, pinned: !!n.pinned,
    edited_at: n.edited_at, updated_at: now, dirty: true, deleted: !!n.deleted, ...(n.source ? { source: n.source } : {}), ...(n.created_at ? { created_at: n.created_at } : {}) } });
  if (!silent) render();
}
function newNote(fields = {}) {
  return { id: uuid(), title: '', body: '', area: null, archived: false, pinned: false, source: 'Brain', created_at: new Date().toISOString(), ...fields };
}
function deleteNote(n) {
  S.notes = S.notes.filter((x) => x !== n);
  S.open = null; render();
  let undone = false;
  toast('Nota eliminata', 'Annulla', () => { undone = true; S.notes.unshift(n); render(); });
  setTimeout(() => { if (!undone) { n.deleted = true; saveNote(n, { deleted: true }, { silent: true }); S.notes = S.notes.filter((x) => x !== n); } }, 5200);
}

// ---------------------------------------------------------------- ricerca, link, note simili
const terms = (q) => norm(q).split(/\s+/).filter(Boolean);
function matches(text, ts) { const t = norm(text); return ts.every((w) => t.includes(w)); }
function hl(text, ts) {
  let s = esc(text);
  for (const w of ts) {
    if (w.length < 2) continue;
    // evidenzia ignorando gli accenti: si cerca sulla versione normalizzata e si avvolge il pezzo originale
    const n = norm(s); let out = ''; let i = 0; let k;
    while ((k = n.indexOf(w, i)) !== -1) {
      if (/&[a-z#0-9]*$/.test(n.slice(Math.max(0, k - 6), k))) { out += s.slice(i, k + w.length); i = k + w.length; continue; }
      out += s.slice(i, k) + '<mark>' + s.slice(k, k + w.length) + '</mark>'; i = k + w.length;
    }
    s = out + s.slice(i);
  }
  return s;
}
function snippet(body, ts) {
  const b = String(body || '');
  if (!ts.length) return b;
  const n = norm(b); let k = -1;
  for (const w of ts) { k = n.indexOf(w); if (k >= 0) break; }
  if (k < 0) return b;
  const st = Math.max(0, b.lastIndexOf('\n', k) + 1, k - 80);
  return (st > 0 ? '…' : '') + b.slice(st, st + 260);
}
const LINK_RE = /\[\[([^\[\]\n]{1,120})\]\]/g;
const linksOf = (body) => [...String(body || '').matchAll(LINK_RE)].map((m) => m[1].split('|')[0].trim());
const byTitle = (t) => { const k = norm(t).trim(); return liveNotes().find((n) => norm(n.title).trim() === k); };
function backlinks(n) {
  const k = norm(n.title).trim(); if (!k) return [];
  return liveNotes().filter((x) => x !== n && linksOf(x.body).some((l) => norm(l).trim() === k));
}
function mentions(n, exclude) {
  const k = norm(n.title).trim(); if (k.length < 5) return [];
  return liveNotes().filter((x) => x !== n && !exclude.includes(x) && norm(x.title + '\n' + x.body).includes(k)).slice(0, 8);
}
const STOP = new Set('il lo la i gli le un uno una di a da in con su per tra fra e ed o ma se che chi non si mi ti ci vi del dello della dei degli delle al allo alla ai agli alle dal dalla dai nel nella nei sul sulla sui come piu anche cosa questo questa quello quella sono essere ho hai ha abbiamo hanno fare fatto quando dove perche poi gia solo molto tutto tutti ogni mio mia tuo tua suo sua the and of to is'.split(' '));
let idx = null;
function buildIndex() {
  const docs = liveNotes().map((n) => {
    const tf = new Map();
    const add = (t, w) => { for (const tok of norm(t).match(/[a-z0-9]{3,}/g) || []) if (!STOP.has(tok)) tf.set(tok, (tf.get(tok) || 0) + w); };
    add(n.title, 3); add(n.area || '', 1); add(n.body, 1);
    return { n, tf };
  });
  const df = new Map();
  for (const d of docs) for (const t of d.tf.keys()) df.set(t, (df.get(t) || 0) + 1);
  const N = docs.length || 1;
  for (const d of docs) {
    let norm2 = 0; d.v = new Map();
    for (const [t, f] of d.tf) { const w = (1 + Math.log(f)) * Math.log(1 + N / df.get(t)); d.v.set(t, w); norm2 += w * w; }
    d.len = Math.sqrt(norm2) || 1;
  }
  idx = { docs };
}
function similar(n, exclude) {
  buildIndex();
  const me = idx.docs.find((d) => d.n === n); if (!me) return [];
  return idx.docs.filter((d) => d !== me && !exclude.includes(d.n)).map((d) => {
    let dot = 0; for (const [t, w] of me.v) { const o = d.v.get(t); if (o) dot += w * o; }
    return { n: d.n, s: dot / (me.len * d.len) };
  }).filter((x) => x.s > 0.12).sort((a, b) => b.s - a.s).slice(0, 6).map((x) => x.n);
}

// ---------------------------------------------------------------- render
let toastTimer = null;
function toast(msg, action, fn) {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span></span>${action ? '<button type="button"></button>' : ''}`;
  el.firstChild.textContent = msg;
  if (action) { el.querySelector('button').textContent = action; el.querySelector('button').onclick = () => { el.remove(); fn(); }; }
  document.body.appendChild(el);
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.remove(), 5000);
}
function syncLabel() {
  if (!S.online) return ['Offline · salvato sul dispositivo', true];
  if (S.outbox.length) return [`Salvo ${S.outbox.length}…`, false];
  const errs = liveNotes().filter((n) => n.push_error).length;
  if (errs) return [`${errs} non copiate su Notion`, true];
  return ['Tutto salvato', false];
}
function paintSync() { const el = $('#sync'); if (!el) return; const [t, w] = syncLabel(); el.textContent = t; el.classList.toggle('warn', w); }

function cardHtml(n, ts) {
  const links = linksOf(n.body).length;
  const body = ts.length ? snippet(n.body, ts) : n.body;
  return `<button class="card ${areaCls(n.area)}" data-a="open" data-id="${esc(n.id)}">
    ${n.pinned ? `<span class="pin">${I.pinOn}</span>` : ''}
    ${n.title ? `<h3>${hl(n.title, ts)}</h3>` : ''}
    ${body ? `<p class="txt">${cardText(body.slice(0, 700), ts)}</p>` : ''}
    <div class="meta">${n.area && !S.area ? `<span class="tag">${esc(n.area)}</span>` : ''}${links ? `<span class="tag link">${links} ${links === 1 ? 'link' : 'link'}</span>` : ''}${n.push_error ? '<span class="tag err">non copiata su Notion</span>' : ''}${n.archived && S.tab !== 'archivio' ? '<span class="tag">archivio</span>' : ''}</div>
  </button>`;
}
// Testo della scheda: [[link]] evidenziati e spunte come caselle, il resto testo semplice.
function cardText(text, ts) {
  return hl(text, ts)
    .replace(/\[\[(.+?)\]\]/g, (_, t) => `<span class="wl">${t.replace(/\|.*$/, '')}</span>`)
    .replace(/^(\s*)\[ \]\s?/gm, '$1☐ ').replace(/^(\s*)\[x\]\s?/gim, '$1☑ ');
}
function wall(list, ts) { return `<div class="wall">${list.map((n) => cardHtml(n, ts)).join('')}</div>`; }
const sortNotes = (a, b) => (b.updated_at || b.edited_at || '').localeCompare(a.updated_at || a.edited_at || '');

function notesView() {
  const archive = S.tab === 'archivio';
  let list = liveNotes().filter((n) => !!n.archived === archive && (!S.area || n.area === S.area)).sort(sortNotes);
  const composer = archive ? '' : S.composing
    ? `<div class="composer" id="composer"><input class="ttl" id="cTitle" placeholder="Titolo" autocomplete="off"><textarea id="cBody" rows="3" placeholder="Prendi una nota…"></textarea>
        <div class="row"><span class="sp"></span><button class="btn" data-a="closeComposer">Chiudi</button></div></div>`
    : `<div class="composer" id="composer"><textarea id="cBody" rows="1" placeholder="Prendi una nota…" data-a="compose"></textarea></div>`;
  if (!list.length) return composer + `<div class="empty"><b>${archive ? "L'archivio è vuoto" : 'Nessuna nota qui'}</b>${archive ? 'Archivia una nota dal suo foglio: resta cercabile ma non ti ingombra.' : 'Scrivi la prima nota qui sopra.'}</div>`;
  const pinned = list.filter((n) => n.pinned), rest = list.filter((n) => !n.pinned);
  return composer + (pinned.length ? `<div class="label">Fissate</div>${wall(pinned, [])}<div class="label">Altre</div>` : '') + wall(rest, []);
}
function thoughtRow(c, ts = []) {
  const imgs = (c.images || []).length;
  return `<div class="trow"><div><div class="tx">${hl(c.body || (imgs ? 'Foto' : ''), ts)}</div><div class="d">${when(c.created_at)}${imgs ? ` · ${imgs} foto` : ''}</div></div>
    <div class="acts"><button class="ibtn" title="Diventa nota" data-a="capNote" data-id="${esc(c.id)}">${I.note}</button>
    <button class="ibtn" title="Manda a Jarvis (Da smistare)" data-a="capJarvis" data-id="${esc(c.id)}">${I.jarvis}</button>
    <button class="ibtn" title="Fatto, togli" data-a="capDone" data-id="${esc(c.id)}">${I.check}</button></div></div>`;
}
function thoughtsView() {
  const input = `<form class="thought-in" id="thoughtForm"><input id="thoughtIn" placeholder="Scrivi un pensiero…" autocomplete="off" enterkeyhint="done"></form>`;
  if (!S.caps.length) return input + '<div class="empty"><b>Nessun pensiero da pulire</b>Qui arrivano gli spunti veloci, anche quelli scritti in Jarvis.</div>';
  return input + `<div class="cleanbar"><p>${S.caps.length} ${S.caps.length === 1 ? 'pensiero da pulire' : 'pensieri da pulire'}: decidi uno alla volta cosa diventano.</p><button class="btn primary" data-a="startClean">Fai pulizia</button></div>
    <div class="thoughts">${S.caps.map((c) => thoughtRow(c)).join('')}</div>`;
}
function searchView() {
  const ts = terms(S.q);
  const notes = liveNotes().filter((n) => matches(n.title + '\n' + n.body + '\n' + (n.area || ''), ts));
  const score = (n) => ts.filter((w) => norm(n.title).includes(w)).length * 3 + (n.pinned ? 1 : 0);
  notes.sort((a, b) => score(b) - score(a) || sortNotes(a, b));
  const active = notes.filter((n) => !n.archived), arch = notes.filter((n) => n.archived);
  const caps = S.caps.filter((c) => matches(c.body, ts));
  if (!notes.length && !caps.length) return `<div class="empty"><b>Nessun risultato per “${esc(S.q)}”</b>Prova con un'altra parola, o chiedi a Claude in chat di cercare per significato.</div>`;
  return (active.length ? `<div class="label">Note · ${active.length}</div>${wall(active, ts)}` : '')
    + (arch.length ? `<div class="label">Archivio · ${arch.length}</div>${wall(arch, ts)}` : '')
    + (caps.length ? `<div class="label">Pensieri · ${caps.length}</div><div class="thoughts" style="margin:0">${caps.map((c) => thoughtRow(c, ts)).join('')}</div>` : '');
}
function areaChips() {
  if (S.q || S.tab === 'pensieri') return '';
  const used = new Set(liveNotes().filter((n) => !!n.archived === (S.tab === 'archivio')).map((n) => n.area).filter(Boolean));
  const list = AREAS.filter((a) => used.has(a[0]));
  if (!list.length) return '';
  return '<span class="sep"></span>' + list.map(([a, c]) => `<button class="chip t-${c}" aria-pressed="${S.area === a}" data-a="area" data-id="${esc(a)}"><i></i>${esc(a)}</button>`).join('');
}
function render() {
  if (!S.session) return renderLogin();
  const counts = { note: liveNotes().filter((n) => !n.archived).length, pensieri: S.caps.length, archivio: liveNotes().filter((n) => n.archived).length };
  const tab = (id, label) => `<button class="tab" data-a="tab" data-id="${id}" aria-pressed="${!S.q && S.tab === id}">${label}<span class="n">${counts[id]}</span></button>`;
  const searchFocused = document.activeElement?.id === 'q';
  const [syncT, syncW] = syncLabel();
  $('#app').innerHTML = `
    <header class="top"><div class="toprow">
      <div class="brand">${I.logo}<span>Brain</span></div>
      <label class="search">${I.search}<input id="q" type="search" placeholder="Cerca in note, archivio e pensieri" value="${esc(S.q)}" autocomplete="off" aria-label="Cerca">${S.q ? `<button class="ibtn" data-a="clearQ" aria-label="Pulisci">${I.x}</button>` : ''}</label>
      <div class="tools"><span class="sync ${syncW ? 'warn' : ''}" id="sync">${esc(syncT)}</span><a class="ibtn" href="../" title="Apri Jarvis" aria-label="Apri Jarvis">${I.jarvis}</a><button class="ibtn" data-a="theme" aria-label="Cambia tema">${isDark() ? I.sun : I.moon}</button></div>
    </div>
    <nav class="tabs">${tab('note', 'Note')}${tab('pensieri', 'Pensieri')}${tab('archivio', 'Archivio')}${areaChips()}</nav></header>
    <main id="main">${!S.loaded && !S.notes.length ? '<div class="empty">Carico le note…</div>' : S.q ? searchView() : S.tab === 'pensieri' ? thoughtsView() : notesView()}</main>
    ${S.open ? sheetHtml() : ''}${S.clean ? cleanHtml() : ''}`;
  if (searchFocused) { const q = $('#q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  if (S.composing) setTimeout(() => $('#cBody')?.focus(), 0);
  if (S.open && S.editing) { const t = $('#shText'); if (t && document.activeElement !== t) { autoGrow(t); } }
}
function renderLogin(err = '') {
  $('#app').innerHTML = `<form class="login" id="login"><div class="brand">${I.logo}</div><h1>Brain</h1><p>Accedi con lo stesso account di Jarvis.</p>
    <input id="email" type="email" placeholder="Email" autocomplete="username" required><input id="pw" type="password" placeholder="Password" autocomplete="current-password" required>
    ${err ? `<div class="err">${esc(err)}</div>` : ''}<button class="btn primary" type="submit">Accedi</button></form>`;
}

// ---------------------------------------------------------------- foglio nota
function bodyView(text) {
  const lines = String(text || '').split('\n');
  if (!text.trim()) return '<p class="ph" style="color:var(--faint)">Tocca per scrivere…</p>';
  return lines.map((l, i) => {
    const ck = l.match(/^\s*\[( |x)\]\s?(.*)$/i);
    if (ck) return `<label class="ck ${ck[1].trim() ? 'done' : ''}"><input type="checkbox" data-a="tick" data-line="${i}" ${ck[1].trim() ? 'checked' : ''}><span>${inline(ck[2])}</span></label>`;
    if (/^\s*-{3,}\s*$/.test(l)) return '<hr>';
    return `<p>${inline(l)}</p>`;
  }).join('');
}
function inline(s) {
  let out = ''; let i = 0;
  const re = /\[\[([^\[\]\n]{1,120})\]\]|(https?:\/\/[^\s<>"')\]]+)/g; let m;
  while ((m = re.exec(s))) {
    out += esc(s.slice(i, m.index));
    if (m[1]) { const t = m[1].split('|')[0].trim(); const label = (m[1].split('|')[1] || t).trim(); out += `<a class="wl ${byTitle(t) ? '' : 'miss'}" data-a="wiki" data-t="${esc(t)}">${esc(label)}</a>`; }
    else out += `<a class="url" href="${esc(m[2])}" target="_blank" rel="noopener">${esc(m[2])}</a>`;
    i = m.index + m[0].length;
  }
  return out + esc(s.slice(i));
}
function relList(list, empty) {
  if (!list.length) return `<div class="none">${empty}</div>`;
  return `<div class="list">${list.map((x) => `<button class="lk ${areaCls(x.area)}" data-a="open" data-id="${esc(x.id)}"><i></i>${esc(x.title || (x.body || '').slice(0, 40) || 'Senza titolo')}</button>`).join('')}</div>`;
}
function sheetHtml() {
  const n = noteById(S.open); if (!n) return '';
  const out = [...new Set(linksOf(n.body))];
  const outNotes = out.map(byTitle).filter(Boolean);
  const back = backlinks(n);
  const ment = mentions(n, [...back, ...outNotes]);
  const sim = similar(n, [...back, ...outNotes, ...ment]);
  const missing = out.filter((t) => !byTitle(t));
  return `<div class="scrim" data-a="scrim"><div class="sheet ${areaCls(n.area)}" role="dialog" aria-label="Nota">
    <div class="sh-top">
      <button class="ibtn" data-a="close" aria-label="Chiudi">${I.back}</button><span class="sp"></span>
      <select id="shArea" aria-label="Area"><option value="">Nessuna area</option>${AREAS.map(([a]) => `<option ${a === n.area ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>
      <button class="ibtn ${n.pinned ? 'on' : ''}" data-a="pin" title="${n.pinned ? 'Togli da Fissate' : 'Fissa in alto'}">${n.pinned ? I.pinOn : I.pin}</button>
      <button class="ibtn" data-a="archive" title="${n.archived ? "Togli dall'archivio" : 'Archivia'}">${n.archived ? I.unbox : I.box}</button>
      <button class="ibtn" data-a="del" title="Elimina">${I.trash}</button>
    </div>
    <div class="sh-body">
      <input class="sh-title" id="shTitle" placeholder="Titolo" value="${esc(n.title)}" autocomplete="off">
      ${S.editing ? `<textarea class="sh-text" id="shText" placeholder="Scrivi… usa [[ per collegare un'altra nota">${esc(n.body)}</textarea><div id="sugg"></div>`
        : `<div class="view" data-a="edit">${bodyView(n.body)}</div>`}
    </div>
    <div class="rel">
      ${outNotes.length || missing.length ? `<div><h4>Collegamenti</h4><div class="list">${outNotes.map((x) => `<button class="lk ${areaCls(x.area)}" data-a="open" data-id="${esc(x.id)}"><i></i>${esc(x.title)}</button>`).join('')}${missing.map((t) => `<button class="lk" data-a="wiki" data-t="${esc(t)}">+ crea “${esc(t)}”</button>`).join('')}</div></div>` : ''}
      <div><h4>Collegata da</h4>${relList(back, 'Nessuna nota punta qui. Scrivi [[' + esc(n.title || 'titolo') + ']] in un\'altra nota.')}</div>
      ${ment.length ? `<div><h4>Menzionata in</h4>${relList(ment, '')}</div>` : ''}
      <div><h4>Note simili</h4>${relList(sim, 'Nessuna nota simile per ora.')}</div>
    </div>
    <div class="sh-foot"><span>Modificata ${esc(when(n.edited_at || n.updated_at))}${n.source ? ' · ' + esc(n.source) : ''}</span><span class="sp"></span>
      ${n.push_error ? `<span style="color:#C4362B">Notion: ${esc(n.push_error)}</span>` : ''}${n.notion_url ? `<a href="${esc(n.notion_url)}" target="_blank" rel="noopener">Notion ${I.ext}</a>` : ''}</div>
  </div></div>`;
}
function autoGrow(t) { t.style.height = 'auto'; t.style.height = Math.max(220, t.scrollHeight) + 'px'; }
let typeTimer = null;
function commitSheet() {
  const n = noteById(S.open); if (!n) return;
  const title = $('#shTitle')?.value ?? n.title;
  const body = $('#shText') ? $('#shText').value : n.body;
  const area = $('#shArea')?.value || null;
  if (title !== n.title || body !== n.body || area !== (n.area || null)) saveNote(n, { title, body, area }, { silent: true });
}
function openNote(id, editing = false) {
  if (S.open) commitSheet();
  S.open = id; S.editing = editing; render();
  if (editing) setTimeout(() => { const t = $('#shText'); if (t) { autoGrow(t); t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }, 0);
}
function closeSheet() {
  commitSheet();
  const n = noteById(S.open);
  if (n && !n.title.trim() && !n.body.trim() && !n.notion_page_id) { S.notes = S.notes.filter((x) => x !== n); n.deleted = true; saveNote(n, { deleted: true }, { silent: true }); S.notes = S.notes.filter((x) => x !== n); }
  S.open = null; S.editing = false; render();
}
function openWiki(title) {
  const t = byTitle(title);
  if (t) return openNote(t.id);
  commitSheet();
  const n = newNote({ title }); saveNote(n, {}, { silent: true });
  openNote(n.id, true);
}
// Suggerimenti mentre scrivi [[…
function suggestLinks() {
  const t = $('#shText'); const box = $('#sugg'); if (!t || !box) return;
  const before = t.value.slice(0, t.selectionStart);
  const m = before.match(/\[\[([^\[\]\n]{0,60})$/);
  if (!m) { box.innerHTML = ''; return; }
  const ts = terms(m[1]);
  const me = noteById(S.open);
  const list = liveNotes().filter((n) => n !== me && n.title && matches(n.title, ts)).sort(sortNotes).slice(0, 6);
  const exact = m[1].trim() && list.some((n) => norm(n.title) === norm(m[1].trim()));
  box.innerHTML = list.length || m[1].trim() ? `<div class="suggest">${list.map((n, i) => `<button type="button" class="${i === 0 ? 'on' : ''}" data-a="pickLink" data-t="${esc(n.title)}">${esc(n.title)}${n.area ? `<small>${esc(n.area)}</small>` : ''}</button>`).join('')}${m[1].trim() && !exact ? `<button type="button" data-a="pickLink" data-t="${esc(m[1].trim())}">+ Nuova nota “${esc(m[1].trim())}”</button>` : ''}</div>` : '';
}
function pickLink(title) {
  const t = $('#shText'); if (!t) return;
  const pos = t.selectionStart; const before = t.value.slice(0, pos); const after = t.value.slice(pos);
  const start = before.lastIndexOf('[[');
  const rest = after.startsWith(']]') ? after.slice(2) : after;
  t.value = before.slice(0, start) + `[[${title}]]` + rest;
  const caret = start + title.length + 4;
  t.focus(); t.setSelectionRange(caret, caret);
  $('#sugg').innerHTML = '';
  commitSheet();
}

// ---------------------------------------------------------------- pensieri
function capPatch(c, patch, msg) {
  S.caps = S.caps.filter((x) => x !== c);
  enqueue({ t: 'cap', id: c.id, patch });
  render();
  if (msg) toast(msg, 'Annulla', () => { S.caps.unshift(c); enqueue({ t: 'cap', id: c.id, patch: { status: 'archived', brain_note_id: null } }); render(); });
}
function capToNote(c, open = true) {
  const text = String(c.body || '').trim();
  const first = text.split('\n')[0];
  const title = first.length <= 70 ? first : first.slice(0, 60).replace(/\s+\S*$/, '') + '…';
  const body = first.length <= 70 ? text.split('\n').slice(1).join('\n').trim() : text;
  const n = newNote({ title, body, source: 'Pensiero' });
  saveNote(n, {}, { silent: true });
  capPatch(c, { status: 'brain', brain_note_id: n.id });
  if (open) openNote(n.id, true);
  return n;
}
function capMerge(c, n) {
  const add = String(c.body || '').trim();
  saveNote(n, { body: (n.body || '').replace(/\s+$/, '') + (n.body?.trim() ? '\n\n' : '') + add }, { silent: true });
  capPatch(c, { status: 'brain', brain_note_id: n.id });
}

// Pulizia: un pensiero alla volta
function cleanHtml() {
  const C = S.clean; const c = C.list[C.i];
  if (!c) return `<div class="scrim" data-a="endClean"><div class="clean"><div class="big">Fatto. Pensieri puliti.</div><div class="when">${C.done} sistemati · ${C.kept} tenuti per dopo</div><button class="btn primary" data-a="endClean">Chiudi</button></div></div>`;
  const pct = Math.round((C.i / C.list.length) * 100);
  if (C.picking !== null) {
    const ts = terms(C.picking);
    const res = liveNotes().filter((n) => matches(n.title + ' ' + (n.area || ''), ts)).sort(sortNotes).slice(0, 12);
    return `<div class="scrim"><div class="clean"><div class="hd"><span>Unisci a quale nota?</span><button class="ibtn" data-a="unpick" aria-label="Indietro">${I.x}</button></div>
      <div class="picker"><input id="pickQ" placeholder="Cerca una nota" value="${esc(C.picking)}" autocomplete="off"><div class="res">${res.map((n) => `<button data-a="merge" data-id="${esc(n.id)}">${esc(n.title || 'Senza titolo')}${n.area ? ` <small style="color:var(--muted)">· ${esc(n.area)}</small>` : ''}</button>`).join('') || '<div class="none" style="color:var(--faint);padding:8px">Nessuna nota</div>'}</div></div></div></div>`;
  }
  return `<div class="scrim"><div class="clean">
    <div class="hd"><span>${C.i + 1} di ${C.list.length}</span><button class="ibtn" data-a="endClean" aria-label="Chiudi">${I.x}</button></div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <div class="big">${esc(c.body || 'Foto')}</div><div class="when">Scritto ${esc(when(c.created_at))}${(c.images || []).length ? ` · ${(c.images || []).length} foto (restano in Jarvis)` : ''}</div>
    <div class="choices">
      <button data-a="cl" data-id="note"><b>Diventa nota</b><span>Va tra le note, poi la sistemi</span></button>
      <button data-a="cl" data-id="merge"><b>Unisci a una nota</b><span>Si aggiunge in fondo</span></button>
      <button data-a="cl" data-id="jarvis"><b>Manda a Jarvis</b><span>In "Da smistare" della settimana</span></button>
      <button data-a="cl" data-id="keep"><b>Tienilo</b><span>Ci pensi la prossima volta</span></button>
      <button data-a="cl" data-id="done" class="bin" style="grid-column:1/-1"><b>Butta</b><span>Non serve più (resta nello storico di Jarvis)</span></button>
    </div></div></div>`;
}
function cleanStep(kind) {
  const C = S.clean; const c = C.list[C.i]; if (!c) return;
  if (kind === 'merge') { C.picking = ''; render(); setTimeout(() => $('#pickQ')?.focus(), 0); return; }
  if (kind === 'note') capToNote(c, false);
  if (kind === 'jarvis') capPatch(c, { status: 'inbox' });
  if (kind === 'done') capPatch(c, { status: 'done' });
  if (kind === 'keep') C.kept++; else C.done++;
  C.i++; render();
}

// ---------------------------------------------------------------- eventi
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  const a = el.dataset.a, id = el.dataset.id;
  if (a === 'scrim') { if (e.target === el) closeSheet(); return; }
  if (a === 'endClean' && el.classList.contains('scrim') && e.target !== el) return;
  switch (a) {
    case 'tab': S.tab = id; S.area = null; S.q = ''; ls.set('brain.tab', id); render(); window.scrollTo(0, 0); break;
    case 'area': S.area = S.area === id ? null : id; render(); break;
    case 'clearQ': S.q = ''; render(); $('#q')?.focus(); break;
    case 'theme': { const dark = !isDark(); ls.set('jarvis.themeOverride', { theme: dark ? 'dark' : 'light', until: nextSunChange(new Date()) }); applyTheme(); render(); break; }
    case 'compose': if (!S.composing) { S.composing = true; render(); } break;
    case 'closeComposer': finishComposer(); break;
    case 'open': e.preventDefault(); openNote(id); break;
    case 'close': closeSheet(); break;
    case 'edit': if (e.target.closest('a,input,label')) return; S.editing = true; { commitSheet(); render(); const t = $('#shText'); if (t) { autoGrow(t); t.focus(); } } break;
    case 'wiki': e.preventDefault(); openWiki(el.dataset.t); break;
    case 'pickLink': e.preventDefault(); pickLink(el.dataset.t); break;
    case 'pin': { const n = noteById(S.open); commitSheet(); saveNote(n, { pinned: !n.pinned }); break; }
    case 'archive': { const n = noteById(S.open); commitSheet(); saveNote(n, { archived: !n.archived }, { silent: true }); S.open = null; render(); toast(n.archived ? 'Nota archiviata' : "Tolta dall'archivio", 'Annulla', () => saveNote(n, { archived: !n.archived })); break; }
    case 'del': deleteNote(noteById(S.open)); break;
    case 'capNote': capToNote(S.caps.find((c) => c.id === id)); break;
    case 'capJarvis': capPatch(S.caps.find((c) => c.id === id), { status: 'inbox' }, 'Mandato a Jarvis, in Da smistare'); break;
    case 'capDone': capPatch(S.caps.find((c) => c.id === id), { status: 'done' }, 'Pensiero tolto'); break;
    case 'startClean': S.clean = { i: 0, list: [...S.caps].reverse(), done: 0, kept: 0, picking: null }; render(); break;
    case 'cl': cleanStep(id); break;
    case 'unpick': S.clean.picking = null; render(); break;
    case 'merge': { const C = S.clean; capMerge(C.list[C.i], noteById(id)); C.picking = null; C.done++; C.i++; render(); toast('Aggiunto alla nota'); break; }
    case 'endClean': S.clean = null; render(); break;
  }
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'shArea') { commitSheet(); render(); }
  if (e.target.dataset?.a === 'tick') {
    const n = noteById(S.open); const lines = n.body.split('\n'); const i = +e.target.dataset.line;
    lines[i] = lines[i].replace(/\[( |x)\]/i, e.target.checked ? '[x]' : '[ ]');
    saveNote(n, { body: lines.join('\n') });
  }
});
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'q') { S.q = t.value; clearTimeout(typeTimer); typeTimer = setTimeout(() => { const m = $('#main'); if (m) m.innerHTML = S.q ? searchView() : (S.tab === 'pensieri' ? thoughtsView() : notesView()); document.querySelectorAll('.tab').forEach((b) => b.setAttribute('aria-pressed', String(!S.q && S.tab === b.dataset.id))); }, 90); }
  if (t.id === 'shText') { autoGrow(t); suggestLinks(); clearTimeout(typeTimer); typeTimer = setTimeout(commitSheet, 1200); }
  if (t.id === 'shTitle') { clearTimeout(typeTimer); typeTimer = setTimeout(commitSheet, 1200); }
  if (t.id === 'cBody') { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; if (!S.composing) { const v = t.value; S.composing = true; render(); const b = $('#cBody'); b.value = v; b.focus(); } }
  if (t.id === 'pickQ') { S.clean.picking = t.value; const pos = t.selectionStart; render(); const p = $('#pickQ'); p.focus(); p.setSelectionRange(pos, pos); }
});
document.addEventListener('focusin', (e) => { if (e.target.id === 'cBody' && !S.composing) { S.composing = true; render(); } });
document.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (e.target.id === 'thoughtForm') {
    const v = $('#thoughtIn').value.trim(); if (!v) return;
    const row = { id: uuid(), body: v, kind: 'idea', status: 'archived', created_at: new Date().toISOString() };
    S.caps.unshift(row); enqueue({ t: 'capNew', row }); render(); $('#thoughtIn')?.focus();
  }
  if (e.target.id === 'login') {
    const { error } = await sb.auth.signInWithPassword({ email: $('#email').value.trim(), password: $('#pw').value });
    if (error) renderLogin('Email o password non corretti.');
  }
});
// Composer: Chiudi, clic fuori, Esc o Cmd/Ctrl+Invio salvano (come Keep)
function finishComposer() {
  const title = $('#cTitle')?.value.trim() || '', body = $('#cBody')?.value.trim() || '';
  S.composing = false;
  if (title || body) { const n = newNote({ title, body }); saveNote(n, {}, { silent: true }); toast('Nota salvata'); }
  render();
}
document.addEventListener('mousedown', (e) => { if (S.composing && !e.target.closest('#composer')) finishComposer(); });
document.addEventListener('touchstart', (e) => { if (S.composing && !e.target.closest('#composer') && !e.target.closest('.top')) finishComposer(); }, { passive: true });
document.addEventListener('keydown', (e) => {
  if (S.composing && (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey)))) { e.preventDefault(); finishComposer(); return; }
  if (S.composing && e.key === 'Enter' && e.target.id === 'cTitle') { e.preventDefault(); $('#cBody').focus(); return; }
  if (e.key === 'Escape' && S.clean) { if (S.clean.picking !== null) S.clean.picking = null; else S.clean = null; render(); return; }
  if (e.key === 'Escape' && S.open) { closeSheet(); return; }
  if (e.target.id === 'shText' && $('#sugg')?.innerHTML) {
    const items = [...document.querySelectorAll('.suggest button')]; const cur = items.findIndex((b) => b.classList.contains('on'));
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[cur]?.classList.remove('on'); items[(cur + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length]?.classList.add('on'); return; }
    if (e.key === 'Enter' || e.key === 'Tab') { const on = items[cur] || items[0]; if (on) { e.preventDefault(); pickLink(on.dataset.t); } return; }
  }
  if (e.key === '/' && !e.target.closest('input,textarea') && !S.open) { e.preventDefault(); $('#q')?.focus(); }
});

// ---------------------------------------------------------------- avvio
window.addEventListener('online', () => { S.online = true; paintSync(); flush(); });
window.addEventListener('offline', () => { S.online = false; paintSync(); });
let lastLoad = 0;
const refresh = () => { if (S.session && navigator.onLine && Date.now() - lastLoad > 20000 && !S.open && !S.composing) { lastLoad = Date.now(); load().catch((e) => console.warn(e)); } };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { applyTheme(); refresh(); flush(); } else if (S.open) commitSheet(); });
window.addEventListener('pagehide', () => { if (S.open) commitSheet(); });
setInterval(() => { applyTheme(); if (document.visibilityState === 'visible') refresh(); }, 60000);

applyTheme();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
sb.auth.onAuthStateChange((event, session) => {
  const had = !!S.session;
  S.session = session;
  if (!session) { render(); return; }
  if (!had) {
    render();
    lastLoad = Date.now();
    load().catch((e) => { console.warn(e); S.loaded = true; render(); if (navigator.onLine) toast('Non riesco a leggere il database: uso le note salvate sul dispositivo.'); });
    flush();
    // la prima volta (e poi ogni tanto) importa da Notion le modifiche fatte lì
    setTimeout(() => sb.functions.invoke('brain', { body: { action: 'sync' } }).then(() => { lastLoad = 0; refresh(); }).catch(() => {}), 1500);
  }
});
