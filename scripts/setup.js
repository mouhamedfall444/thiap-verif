// Crée les 60 tickets, les comptes admin + agents, et la liste de distribution (Excel).
// Usage : npm run setup
require('./env');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const bcrypt = require('bcryptjs');
const ExcelJS = require('exceljs');
const { createClient } = require('@supabase/supabase-js');

const N = 60;
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const rnd = (len) => Array.from({ length: len }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('');

(async () => {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) throw new Error('Remplissez le fichier .env (voir .env.example)');
  const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY, { auth: { persistSession: false } });
  const out = path.join(__dirname, '..', 'output');
  fs.mkdirSync(out, { recursive: true });

  const { count, error: e0 } = await db.from('tickets').select('*', { count: 'exact', head: true });
  if (e0) throw new Error('Base inaccessible : ' + e0.message + ' (avez-vous exécuté schema.sql ?)');
  if (count > 0) throw new Error(`${count} tickets existent déjà. Les mots de passe ne peuvent plus être relus : utilisez « Nouveau mot de passe » dans l'admin. Aucune action effectuée.`);

  // 1) Comptes
  const accounts = [{ username: 'admin', full_name: 'Administrateur', role: 'admin' },
    ...[1, 2, 3, 4].map((i) => ({ username: 'agent' + i, full_name: 'Agent ' + i, role: 'agent' }))];
  const lines = ['COMPTES THIAP EVENTS – à conserver en lieu sûr puis supprimer ce fichier', ''];
  for (const a of accounts) {
    const pw = rnd(8);
    const { error } = await db.from('agents').insert({ ...a, password_hash: bcrypt.hashSync(pw, 10) });
    if (error) throw new Error('Compte ' + a.username + ' : ' + error.message);
    lines.push(`${a.username.padEnd(8)} mot de passe : ${pw}   (${a.role})`);
  }
  fs.writeFileSync(path.join(out, 'comptes-agents.txt'), lines.join('\n'));

  // 2) Tickets (mot de passe haché côté base de données)
  const used = new Set(), tickets = [];
  for (let i = 1; i <= N; i++) {
    let pw; do { pw = rnd(6); } while (used.has(pw)); used.add(pw);
    const code = 'MOMO-2026-' + i;
    const { error } = await db.rpc('create_ticket', { p_code: code, p_password: pw });
    if (error) throw new Error(code + ' : ' + error.message);
    tickets.push({ code, pw });
  }

  // 3) Liste de distribution Excel
  const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Distribution');
  ws.columns = [
    { header: 'Ticket', key: 'c', width: 16 }, { header: 'Mot de passe', key: 'p', width: 16 },
    { header: 'Acheteur', key: 'n', width: 24 }, { header: 'Téléphone (221XXXXXXXXX)', key: 't', width: 24 },
    { header: 'Envoyer par WhatsApp', key: 'w', width: 22 }, { header: 'Message', key: 'm', width: 70 },
    { header: 'enc', key: 'e', width: 5, hidden: true },
  ];
  tickets.forEach((t, i) => {
    const msg = `Bonjour, voici votre ticket pour la SOIRÉE NOËL 100% LIVE AVEC MOMO DIENG (25 décembre 2026, Camp militaire de Bargny).\nTicket : ${t.code}\nMot de passe : ${t.pw}\nGardez ce mot de passe secret : il vous sera demandé à l'entrée. – THIAP EVENTS`;
    const r = i + 2;
    ws.addRow({ c: t.code, p: t.pw, m: msg, e: encodeURIComponent(msg) });
    ws.getCell('E' + r).value = { formula: `HYPERLINK("https://wa.me/"&D${r}&"?text="&G${r},"Envoyer")` };
    ws.getCell('E' + r).font = { color: { argb: 'FF0563C1' }, underline: true };
  });
  ws.getRow(1).font = { bold: true };
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  await wb.xlsx.writeFile(path.join(out, 'distribution-mots-de-passe.xlsx'));

  console.log('\nTerminé. Fichiers créés dans le dossier "output" :');
  console.log(' - comptes-agents.txt (admin + agent1 à agent4)');
  console.log(' - distribution-mots-de-passe.xlsx (60 tickets + liens WhatsApp)');
  console.log('Conservez-les en lieu sûr et supprimez-les après l\'envoi des messages.');
})().catch((e) => { console.error('\nERREUR :', e.message); process.exit(1); });
