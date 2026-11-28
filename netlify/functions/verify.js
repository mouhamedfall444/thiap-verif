const { db, json, getUser } = require('./_lib');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Méthode non autorisée' });
  const user = await getUser(event);
  if (!user) return json(401, { result: 'NON_CONNECTE' });

  const { code, password } = JSON.parse(event.body || '{}');
  const c = String(code || '').trim().toUpperCase();
  const p = String(password || '').trim().toUpperCase();
  if (!/^MOMO-2026-\d{1,3}$/.test(c) || !p || p.length > 40) return json(200, { result: 'INVALIDE' });

  const { data, error } = await db.rpc('validate_ticket', { p_code: c, p_password: p, p_agent: user.id });
  // En cas de problème technique : jamais "valide"
  if (error || !data) return json(200, { result: 'ERREUR' });
  return json(200, data);
};
