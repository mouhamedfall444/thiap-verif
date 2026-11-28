const bcrypt = require('bcryptjs');
const { db, json, getUser, sessionCookie, jwt } = require('./_lib');

exports.handler = async (event) => {
  const action = (event.queryStringParameters || {}).action;

  if (action === 'me') {
    const u = await getUser(event);
    return u ? json(200, { user: u }) : json(401, { error: 'Non connecté' });
  }
  if (action === 'logout') {
    return json(200, { ok: true }, { 'Set-Cookie': sessionCookie('', 0) });
  }
  if (action === 'login' && event.httpMethod === 'POST') {
    const { username, password } = JSON.parse(event.body || '{}');
    const { data: a } = await db.from('agents').select('*')
      .eq('username', String(username || '').trim().toLowerCase()).maybeSingle();
    const ok = a && a.active && bcrypt.compareSync(String(password || ''), a.password_hash);
    if (!ok) return json(401, { error: 'Identifiants incorrects' });
    const token = jwt.sign({ id: a.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    return json(200, { ok: true, role: a.role }, { 'Set-Cookie': sessionCookie(token) });
  }
  return json(400, { error: 'Action inconnue' });
};
