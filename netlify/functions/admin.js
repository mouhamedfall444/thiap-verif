const bcrypt = require('bcryptjs');
const { db, json, getUser, randomPassword } = require('./_lib');

exports.handler = async (event) => {
  const user = await getUser(event);
  if (!user || user.role !== 'admin') return json(403, { error: "Accès réservé à l'administrateur" });
  const q = event.queryStringParameters || {};
  const body = event.body ? JSON.parse(event.body) : {};

  switch (q.action) {
    case 'stats': {
      const { data: t } = await db.from('tickets').select('status');
      const n = (s) => t.filter((x) => x.status === s).length;
      const { data: h } = await db.from('validations')
        .select('ticket_code,result,created_at,agents(username,full_name)')
        .order('created_at', { ascending: false }).limit(50);
      return json(200, { total: t.length, utilises: n('UTILISE'), restants: n('NON_UTILISE'), annules: n('ANNULE'), historique: h });
    }
    case 'tickets': {
      const { data } = await db.from('tickets')
        .select('ticket_code,status,used_at,buyer_name,buyer_phone,locked_until,agents:used_by(username,full_name)');
      data.sort((a, b) => Number(a.ticket_code.split('-')[2]) - Number(b.ticket_code.split('-')[2]));
      return json(200, { tickets: data });
    }
    case 'ticket_cancel':
      await db.from('tickets').update({ status: 'ANNULE' }).eq('ticket_code', body.code).neq('status', 'UTILISE');
      return json(200, { ok: true });
    case 'ticket_restore': // un ticket UTILISÉ ne redevient jamais disponible
      await db.from('tickets').update({ status: 'NON_UTILISE' }).eq('ticket_code', body.code).eq('status', 'ANNULE');
      return json(200, { ok: true });
    case 'ticket_buyer':
      await db.from('tickets').update({ buyer_name: body.name || null, buyer_phone: body.phone || null }).eq('ticket_code', body.code);
      return json(200, { ok: true });
    case 'ticket_reset': {
      const pw = randomPassword();
      const { error } = await db.rpc('reset_ticket_password', { p_code: body.code, p_password: pw });
      return error ? json(500, { error: 'Échec' }) : json(200, { password: pw });
    }
    case 'agents': {
      const { data } = await db.from('agents').select('id,username,full_name,role,active').order('username');
      return json(200, { agents: data });
    }
    case 'agent_create': {
      const username = String(body.username || '').trim().toLowerCase();
      if (!/^[a-z0-9_.-]{3,30}$/.test(username)) return json(400, { error: "Nom d'utilisateur invalide" });
      const pw = randomPassword(8);
      const { error } = await db.from('agents').insert({
        username, full_name: body.full_name || username, role: 'agent', password_hash: bcrypt.hashSync(pw, 10),
      });
      return error ? json(400, { error: 'Ce nom existe déjà' }) : json(200, { password: pw });
    }
    case 'agent_password': {
      const pw = randomPassword(8);
      await db.from('agents').update({ password_hash: bcrypt.hashSync(pw, 10) }).eq('id', body.id);
      return json(200, { password: pw });
    }
    case 'agent_toggle':
      if (body.id === user.id) return json(400, { error: 'Vous ne pouvez pas désactiver votre propre compte' });
      await db.from('agents').update({ active: !!body.active }).eq('id', body.id);
      return json(200, { ok: true });
    default:
      return json(400, { error: 'Action inconnue' });
  }
};
