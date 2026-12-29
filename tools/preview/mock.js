// Finto client Supabase per provare l'interfaccia senza toccare il database vero.
const today = new Date(); const pad=n=>String(n).padStart(2,'0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const add = n => { const d = new Date(); d.setDate(d.getDate()+n); return ymd(d); };
const db = {
  tasks: [
    { id:'t1', title:'Pagare bollo auto', done:true, done_at:new Date().toISOString(), due_date:null, due_time:null, created_at:'2026-10-28T08:00:00Z', rescheduled_at:null },
    { id:'t2', title:'Rinnovare assicurazione auto', done:false, due_date:ymd(today), due_time:'21:30', created_at:'2026-10-28T08:01:00Z', rescheduled_at:null },
    { id:'t3', title:'Finire modulo TryHackMe', done:false, due_date:add(2), due_time:'10:00', created_at:'2026-10-28T08:02:00Z', rescheduled_at:new Date().toISOString() },
    { id:'t5', title:'Lavare la macchina', done:false, due_date:null, due_time:null, created_at:'2026-10-28T09:00:00Z', rescheduled_at:null },
    { id:'t6', title:'Comprare il latte', images:['u1/foto1.jpg'], done:false, due_date:null, due_time:null, created_at:'2026-10-28T09:05:00Z', rescheduled_at:null },
    { id:'t4', title:'Chiamare il meccanico', done:false, due_date:add(5), due_time:'09:00', created_at:'2026-10-28T08:03:00Z', rescheduled_at:null },
  ],
  captures: [
    { id:'c1', body:'Zero-knowledge proof', kind:'studio', status:'inbox', created_at:new Date().toISOString() },
    { id:'c2', body:'Idea per il sync Garmin', kind:'idea', status:'inbox', created_at:new Date().toISOString() },
    { id:'c4', body:'App per tracciare i libri letti', images:['u1/foto2.jpg','u1/foto3.jpg'], kind:'idea', status:'archived', created_at:new Date().toISOString() },
    { id:'c3', body:'"La disciplina è scegliere tra ciò che vuoi ora e ciò che vuoi di più"', kind:'frase', status:'archived', created_at:new Date().toISOString() },
  ],
  expenses: [
    { id:'e1', amount:3.2, description:'Bar Aeroporto', category:'Cibo', method:'nfc', spent_at:new Date().toISOString() },
    { id:'e2', amount:50, description:'Benzina', category:'Auto', method:'nfc', spent_at:new Date(Date.now()-3*864e5).toISOString() },
    { id:'e4', amount:1450, description:'Stipendio', category:'Entrate', method:'manual', direction:'in', spent_at:new Date(Date.now()-2*864e5).toISOString() },
    { id:'e3', amount:10.99, description:'Spotify', category:'Abbonamenti', method:'manual', spent_at:new Date(Date.now()-864e5).toISOString() },
  ],
  brain_notes: [
    { id: 'bt', title: 'Turni ADR', area: 'Varie', edited_at: '2026-12-01', has_images: false, notion_url: null, body: window.__SHIFTS ?? ['Formato: data · codice · orario · postazione', ...[[0, 'X100 · 10:00–16:10 · T9 PROVA + T8 PROVA · 10:00–12:30'], [1, 'Riposo · - · -'], [2, 'X180 · 18:00–00:10 · -']].map(([n, t]) => add(n).split('-').reverse().join('/') + ' · ' + t)].join('\n') },
    { id: 'b1', title: 'FRASI DA SMISTARE', area: 'Crescita personale', edited_at: '2026-10-12', has_images: false, notion_url: 'https://www.notion.so/x', body: 'Cosa farebbe al mio posto una persona che stimo?\n---\nUccidi il mostro quando è piccolo\n\nLibertà è fare ciò che scegli' },
    { id: 'b2', title: 'Canzoni musica video genio mind', area: 'Corso Mind', edited_at: '2026-10-17', has_images: false, notion_url: 'https://www.notion.so/y', body: '[ ] working day and night\n[ ] the middle\n[x] bones\n[x] cant hold us\nLink: https://www.youtube.com/watch?v=abc' },
    { id: 'b3', title: 'Negoziazione', area: 'Comunicazione e relazioni', edited_at: '2026-02-11', has_images: false, notion_url: 'https://www.notion.so/z', body: 'Avversione alla perdita\n\nMirroring\n\nSilenzio (dopo proposte o domande)\n\nLabeling di emozioni' },
    { id: 'b4', title: 'Caratteristiche casa', area: 'Casa', edited_at: '2026-08-22', has_images: true, notion_url: 'https://www.notion.so/w', body: 'ZONA\nnatura\nparco per correre\nfibra potente\nfacilità parcheggio' },
    ...Array.from({length: 10}, (_, i) => ({ id: 'bx'+i, title: 'Nota di prova ' + (i+1), area: ['Tech','Gaming','Università'][i%3], edited_at: '2025-0' + (1+i%9) + '-10', has_images: false, notion_url: null, body: 'Testo di esempio numero ' + i + ' con la parola città dentro.' }))
  ],
  briefings: [0, 1].map((n) => ({ day: add(-n), headline: n ? 'Turno di pomeriggio e forza al mattino.' : 'Giornata libera: corsa al mattino e commissioni.', updated_at: new Date().toISOString(), items: [
    { section: 'Oggi', text: '00:00–00:01 Impegno passato' }, { section: 'Oggi', text: '**10:00–23:58** Turno X100' }, { section: 'Oggi', text: '23:59 Impegno di prova' }, { section: 'Oggi', text: 'Task senza orario' }, { section: 'Smistato', text: 'Uno spunto spostato nella Mente' }, { section: 'Settimana', text: '**Idea:** proposta di prova' }, { section: 'Oggi', text: '**18:00** Due impegni insieme' }, { section: 'Corpo', text: '10:00–10:55 Corsa lunga <prova>' }, { section: 'Dalle mail', text: '**Negozio:** ordine in viaggio' }, { section: 'Urgente', text: 'Esempio urgente · entro oggi' }] })),
  health_daily: Array.from({length: 60}, (_, i) => i).map(i => ({ day: add(-i), sleep_minutes: 350 + (i*37) % 110, deep_min: 80, light_min: 250, rem_min: 100, awake_min: 15, sleep_score: 70 + (i*7)%20, resting_hr: 50 + (i*3)%6, hrv: 42 + (i*5)%14, hrv_status: 'BALANCED', body_battery_wake: 60 + (i*11)%35, readiness: 55 + (i*9)%40, readiness_level: 'MODERATE', steps: 6000 + i*900, ...(i===0 ? { nap_minutes: 35, naps: [{ start: new Date(new Date().setHours(13,10,0,0)).toISOString(), end: new Date(new Date().setHours(13,45,0,0)).toISOString(), min: 35 }] } : {}) })),
  activities: [
    { id: 11, day: ymd(today), start_time: new Date().toISOString(), type: 'running', name: 'Roma Corsa', duration_s: 2460, distance_m: 6200, avg_hr: 141, aerobic_te: 2.8, training_load: 62, zones_s: [120, 1500, 600, 200, 0] },
    ...Array.from({length: 25}, (_, k) => ({ id: 100+k, day: add(-2-2*k), start_time: new Date(Date.now()-(2+2*k)*864e5).toISOString(), type: k%2 ? 'running' : 'strength_training', name: 'x', duration_s: 1800+k*60, distance_m: k%2 ? 5000 : null, avg_hr: 130, training_load: 30 + (k*29)%90, zones_s: [0,0,0,0,0] })),
    { id: 12, day: add(-2), start_time: new Date(Date.now()-2*864e5).toISOString(), type: 'strength_training', name: 'Forza', duration_s: 1800, avg_hr: 112, training_load: 35, zones_s: [900, 600, 100, 0, 0] },
    { id: 13, day: add(-4), start_time: new Date(Date.now()-4*864e5).toISOString(), type: 'running', name: 'Corsa', duration_s: 3000, distance_m: 7800, avg_hr: 148, aerobic_te: 3.2, training_load: 80, zones_s: [60, 900, 1500, 500, 40] }
  ]
};
let uid = 100;
function q(table){
  let rows = db[table]; let op='select'; let payload=null; let single=false; let filt=[];
  const api = {
    select(){ return api; }, or(){ return api; }, order(){ return api; }, limit(){ return api; }, in(){ return api; }, gte(){ return api; },
    eq(k,v){ filt.push([k,v]); return api; },
    insert(p){ op='insert'; payload=p; return api; }, update(p){ op='update'; payload=p; return api; }, delete(){ op='delete'; return api; },
    single(){ single=true; return api; }, maybeSingle(){ single=true; return api; },
    then(res, rej){
      let data;
      if (op==='insert'){ data = { id:'n'+(uid++), created_at:new Date().toISOString(), done:false, status:'inbox', spent_at:new Date().toISOString(), ...payload }; db[table].push(data); }
      else if (op==='update'){ db[table].filter(r=>filt.every(([k,v])=>r[k]===v)).forEach(r=>Object.assign(r,payload)); data=null; }
      else if (op==='delete'){ db[table]=db[table].filter(r=>!filt.every(([k,v])=>r[k]===v)); data=null; }
      else { data = JSON.parse(JSON.stringify(rows)); }
      return Promise.resolve({ data, error:null }).then(res, rej);
    }
  };
  return api;
}
export function createClient(){
  const session = { user:{ id:'u1', email:'test@example.com' } };
  const at = (dayOffset, h, m) => { const d = new Date(); d.setDate(d.getDate() + dayOffset); d.setHours(h, m, 0, 0); return d.toISOString(); };
  const events = [
    { id:'g1', cal:'me', calName:'davsorm@gmail.com', primary:true, title:'Turno · Aeroporto', location:'T1 OVEST', start:at(0,14,0), end:at(0,22,0), allDay:false },
    { id:'g2', cal:'fam', calName:'Famiglia', primary:false, title:'Cena dai nonni', start:at(1,20,0), end:at(1,22,0), allDay:false },
    { id:'g3', cal:'me', calName:'davsorm@gmail.com', primary:true, title:'Turno · Aeroporto', start:at(2,6,0), end:at(2,14,0), allDay:false },
    { id:'g4', cal:'fam', calName:'Famiglia', primary:false, title:'Compleanno zia', start:add(4), end:add(5), allDay:true },
    { id:'g5', cal:'fam', calName:'Famiglia', primary:false, title:'Dentista David', start:at(0,9,0), end:at(0,10,0), allDay:false, david:true },
    { id:'g6', cal:'fam', calName:'Famiglia', primary:false, title:'Lavoro papà', start:at(0,0,0), end:at(0,6,0), allDay:false }, { id:'g7', cal:'fam', calName:'Famiglia', primary:false, title:'David - cena colleghi', start:at(0,20,0), end:at(1,0,30), allDay:false, david:true }, { id:'g8', cal:'me', calName:'davsorm@gmail.com', primary:true, title:'Chiamata', start:at(0,9,30), end:at(0,10,15), allDay:false },
  ];
  const gstate = window.__GCAL === 'off'
    ? { configured:true, connected:false, calendars:[] }
    : { configured:true, connected:true, calendars:[{ calendar_id:'me', summary:'davsorm@gmail.com', enabled:true, is_primary:true }, { calendar_id:'fam', summary:'Famiglia', enabled:true, is_primary:false }] };
  return {
    rpc: async (name) => ({ data: 'jv_' + 'x'.repeat(48), error: null }),
    functions: {
      async invoke(name, { body }) {
        (window.__calls = window.__calls || []).push([name, body]);
        if (name === 'notion-sync') return { data: body.action === 'archive' ? { ok: true } : { ok: true, pushed: 1, imported: 0, remaining: 0 }, error: null };
        if (name === 'brain') {
          if (body.action === 'saveNote' || body.action === 'toBrain') {
            const c = body.captureId && db.captures.find(x => x.id === body.captureId);
            const note = { id: body.id || 'bn' + Date.now(), title: body.title || (c ? c.body : 'Nota'), body: body.body || '', area: body.area || null, edited_at: ymd(new Date()), has_images: false, notion_url: 'https://www.notion.so/n' };
            return { data: { ok: true, note }, error: null };
          }
          if (body.action === 'thoughts') return { data: { ok: true, pushed: 0, pulled: 0, created: 0, imported: 0, removed: 0 }, error: null };
          return { data: { ok: true, total: 14, updated: 0, remaining: 0, thoughts: { ok: true } }, error: null };
        }
        if (name === 'garmin-refresh') return { data: { status: 'started' }, error: null };
        if (body.action === 'status') return { data: gstate, error: null };
        if (body.action === 'events') return { data: { events: gstate.connected ? events : [] }, error: null };
        if (body.action === 'syncTask') return { data: { eventId: 'ev-' + body.taskId }, error: null };
        if (body.action === 'authUrl') return { data: { url: 'about:blank' }, error: null };
        return { data: { ok: true }, error: null };
      }
    },
    storage: { from(){ return {
      async upload(path){ (window.__uploads = window.__uploads || []).push(path); return { data:{ path }, error:null }; },
      async createSignedUrls(paths){ return { data: paths.map(p => ({ path:p, signedUrl:'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="140"><rect width="200" height="140" fill="#4a6fa5"/><circle cx="60" cy="50" r="18" fill="#fff"/></svg>') })), error:null }; }
    }; } },
    from: q,
    auth: {
      onAuthStateChange(cb){ setTimeout(()=>cb('INITIAL_SESSION', window.__NOSESSION ? null : session), 0); return { data:{ subscription:{ unsubscribe(){} } } }; },
      signOut: async()=>({}), signUp: async()=>({}), signInWithPassword: async()=>({})
    }
  };
}
