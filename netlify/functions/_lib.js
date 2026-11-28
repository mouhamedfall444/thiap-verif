const { createClient } = require('@supabase/supabase-js');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY, {
  auth: { persistSession: false },
});

const COOKIE = 'thiap_session';
const MAX_AGE = 60 * 60 * 24 * 7; // 7 jours

const json = (statusCode, body, headers = {}) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  body: JSON.stringify(body),
});

function sessionCookie(token, maxAge = MAX_AGE) {
  return `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}

// Retourne l'agent connecté (ou null) et vérifie que son compte est toujours actif.
async function getUser(event) {
  const raw = event.headers.cookie || event.headers.Cookie || '';
  const m = raw.split(';').map((s) => s.trim()).find((s) => s.startsWith(COOKIE + '='));
  if (!m) return null;
  try {
    const p = jwt.verify(m.slice(COOKIE.length + 1), process.env.JWT_SECRET);
    const { data } = await db.from('agents').select('id,username,full_name,role,active').eq('id', p.id).single();
    return data && data.active ? data : null;
  } catch {
    return null;
  }
}

// Mot de passe facile à dicter : sans 0/O, 1/I/L
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function randomPassword(len = 6) {
  let s = '';
  for (let i = 0; i < len; i++) s += ALPHABET[crypto.randomInt(ALPHABET.length)];
  return s;
}

module.exports = { db, json, getUser, sessionCookie, COOKIE, randomPassword, jwt };
