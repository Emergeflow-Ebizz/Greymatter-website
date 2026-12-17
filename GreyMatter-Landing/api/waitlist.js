// POST /api/waitlist { email } adds an address to the waiting list.
// Runs as a Vercel function in production, and inside the dev server locally (vite.config.js).
// The list has its own database (WAITLIST_DATABASE_URL), apart from the product's accounts.
import pg from 'pg';

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 10;
const MAX_BODY = 4096;

const TABLE = `CREATE TABLE IF NOT EXISTS waitlist (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
)`;

let pool = null;
let ready = null;

async function saveToDatabase(email) {
  if (!process.env.WAITLIST_DATABASE_URL) throw new Error('WAITLIST_DATABASE_URL is not set');
  pool ||= new pg.Pool({ connectionString: process.env.WAITLIST_DATABASE_URL, max: 3, connectionTimeoutMillis: 8000 });
  ready ||= pool.query(TABLE).catch((err) => { ready = null; throw err; });
  await ready;
  await pool.query('INSERT INTO waitlist (email) VALUES ($1) ON CONFLICT (email) DO NOTHING', [email]);
}

// Slows down one sender. Counts live in this process only, so it is a first line, not a wall.
const hits = new Map();
function tooMany(ip, now = Date.now()) {
  for (const [key, entry] of hits) if (now - entry.since > WINDOW_MS) hits.delete(key);
  const entry = hits.get(ip) || { since: now, count: 0 };
  entry.count += 1;
  hits.set(ip, entry);
  return entry.count > MAX_PER_WINDOW;
}

async function readBody(req) {
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body; // parsed by Vercel
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > MAX_BODY) throw new Error('Body too large');
  }
  return JSON.parse(raw);
}

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export function createHandler(save) {
  return async function handler(req, res) {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return send(res, 405, { error: 'Use POST.' });
    }
    // A form on another site can't send JSON without permission, so this keeps those out.
    if (!String(req.headers['content-type'] || '').startsWith('application/json')) {
      return send(res, 415, { error: 'Send JSON.' });
    }
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket?.remoteAddress || 'unknown';
    if (tooMany(ip)) return send(res, 429, { error: 'Too many attempts. Please try again in a few minutes.' });

    let body;
    try {
      body = await readBody(req);
    } catch {
      return send(res, 400, { error: 'We couldn’t read that. Please try again.' });
    }
    if (body?.website) return send(res, 200, { ok: true }); // a bot filled the hidden field: nothing is saved
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (email.length > 254 || !EMAIL_OK.test(email)) {
      return send(res, 400, { error: 'Enter a valid email address, like name@clinic.in.' });
    }
    try {
      await save(email);
    } catch (err) {
      console.error('Waiting list: could not save an address:', err.message);
      return send(res, 503, { error: 'We couldn’t add you just now. Please try again in a moment.' });
    }
    // The same answer for a new address and one already listed, so nobody can check who is on it.
    return send(res, 200, { ok: true });
  };
}

export default createHandler(saveToDatabase);
