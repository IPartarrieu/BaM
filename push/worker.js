// Recordatorios de BaM: guarda suscripciones Web Push y las despierta a las 9, 14 y 21 h de Chile.
const ORIGEN = 'https://ipartarrieu.github.io';
const HORAS = [9, 14, 21];
// Solo servicios push reales: evita que el Worker llame a URLs arbitrarias.
export const valido = u => { try { const x = new URL(u); return x.protocol === 'https:' && /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com)$/.test(x.hostname); } catch { return false; } };
const b64 = x => btoa(String.fromCharCode(...new Uint8Array(x))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const texto = o => b64(new TextEncoder().encode(JSON.stringify(o)));
export async function vapid(endpoint, jwk) {
  const clave = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const datos = `${texto({ typ: 'JWT', alg: 'ES256' })}.${texto({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: ORIGEN })}`;
  const firma = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, clave, new TextEncoder().encode(datos));
  return `${datos}.${b64(firma)}`;
}

export default {
  async fetch(req, env) {
    const cors = { 'Access-Control-Allow-Origin': ORIGEN };
    if (req.method !== 'POST' || new URL(req.url).pathname !== '/sub' || req.headers.get('Origin') !== ORIGEN) return new Response('no', { status: 404 });
    const s = await req.json().catch(() => null);
    if (!valido(s?.endpoint) || s.endpoint.length > 500) return new Response('suscripción inválida', { status: 400, headers: cors });
    await env.SUBS.put(s.endpoint, '1');
    return new Response('ok', { headers: cors });
  },
  async scheduled(ev, env) {
    const hora = +new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'America/Santiago' }).format(ev.scheduledTime);
    if (!HORAS.includes(hora)) return;
    const jwk = JSON.parse(env.VAPID_JWK);
    for (const { name } of (await env.SUBS.list()).keys) {
      const r = await fetch(name, { method: 'POST', headers: { TTL: '7200', Urgency: 'normal', Authorization: `vapid t=${await vapid(name, jwk)}, k=${env.VAPID_PUB}` } });
      if (r.status === 404 || r.status === 410) await env.SUBS.delete(name);
      else if (!r.ok) console.log('push', r.status, await r.text());
    }
  },
};
