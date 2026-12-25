// Riceve uno spunto dettato da iPhone ("Ehi Siri, Jarvis") e lo mette in "Da smistare".
// verify_jwt = false. Autenticazione: header x-jarvis-token, come expense-ingest (hash in device_tokens).
// Body JSON: { text }. Lo smistamento lo fa poi l'assistente.
import { admin } from '../_shared/google.ts';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const fail = (message: string, status: number) => json({ ok: false, error: message, message }, status);

async function sha256(s: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return fail('Metodo sbagliato: nel comando imposta Metodo = POST', 405);
  try {
    const token = (req.headers.get('x-jarvis-token') || '').replace(/[\s"'“”‘’]/g, '');
    if (!token.startsWith('jv_')) return fail('Codice mancante o non valido', 401);
    const db = admin();
    const { data: dev } = await db.from('device_tokens').select('id, user_id').eq('token_hash', await sha256(token)).maybeSingle();
    if (!dev) return fail('Codice non riconosciuto', 401);
    const body = await req.json().catch(() => ({}));
    const text = String(body.text ?? '').trim().slice(0, 4000);
    if (!text) return fail('Non ho sentito niente: riprova', 400);
    const { error } = await db.from('captures').insert({ user_id: dev.user_id, body: text, kind: 'idea', status: 'inbox' });
    if (error) throw error;
    await db.from('device_tokens').update({ last_used_at: new Date().toISOString() }).eq('id', dev.id);
    return json({ ok: true, message: 'Salvato in Jarvis' });
  } catch (e) {
    console.error(e);
    return fail('Errore di Jarvis: spunto non salvato', 500);
  }
});
