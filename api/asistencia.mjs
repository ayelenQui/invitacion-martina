const avatars = new Set(['rosa', 'lila', 'miel', 'menta', 'celeste', 'blanco']);
const guestIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const namePattern = /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .’'_-]{0,31}$/u;

function respond(data, status = 200, extraHeaders = {}) {
  return Response.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store', ...extraHeaders },
  });
}

async function redis(command) {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw new Error('Redis is not configured');

  const response = await fetch(url.replace(/\/$/, ''), {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error('Redis request failed');

  const payload = await response.json();
  if (!Object.hasOwn(payload, 'result')) throw new Error('Invalid Redis response');
  return payload.result;
}

export default {
  async fetch(request) {
    if (!['POST', 'GET'].includes(request.method)) {
      return respond({ error: 'Método no disponible.' }, 405, { Allow: 'GET, POST' });
    }

    const environment = process.env.VERCEL_ENV || 'development';
    const key = `martina:2027-01-17:${environment}:asistencia`;
    try {
      if (request.method === 'GET') {
        const values = await redis(['HVALS', key]);
        const guests = values.map(value => JSON.parse(value))
          .sort((a, b) => a.name.localeCompare(b.name, 'es'));
        return respond({ count: guests.length, guests });
      }

      const type = request.headers.get('content-type')?.split(';')[0];
      const origin = request.headers.get('origin');
      if (type !== 'application/json' || (origin && origin !== new URL(request.url).origin)) {
        return respond({ error: 'No se pudo aceptar la confirmación.' }, 400);
      }
      if (Number(request.headers.get('content-length')) > 1024) {
        return respond({ error: 'La confirmación es demasiado larga.' }, 413);
      }

      const body = await request.json().catch(() => null);
      const { id, avatar } = body || {};
      const name = typeof body?.name === 'string' ? body.name.normalize('NFC').trim().replace(/\s+/g, ' ') : '';
      if (typeof id !== 'string' || !guestIdPattern.test(id) || !namePattern.test(name) || !avatars.has(avatar)) {
        return respond({ error: 'Ingresá un nombre de hasta 32 caracteres y elegí un gatito.' }, 400);
      }

      const guest = { name, avatar };
      await redis(['HSET', key, id.toLowerCase(), JSON.stringify(guest)]);
      return respond({ guest });
    } catch {
      return respond({ error: 'No pudimos conectar con la lista. Probá de nuevo en un ratito.' }, 503);
    }
  },
};
