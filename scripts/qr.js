// Génère les 60 QR Codes en PNG. Usage : npm run qr
require('./env');
const fs = require('fs'), path = require('path');
const QRCode = require('qrcode');
(async () => {
  const site = (process.env.SITE_URL || '').replace(/\/+$/, '');
  if (!/^https:\/\//.test(site)) throw new Error('SITE_URL doit commencer par https:// (voir .env)');
  const dir = path.join(__dirname, '..', 'output', 'qrcodes');
  fs.mkdirSync(dir, { recursive: true });
  for (let i = 1; i <= 60; i++) {
    const code = 'MOMO-2026-' + i;
    await QRCode.toFile(path.join(dir, `QR_${String(i).padStart(2, '0')}_${code}.png`), `${site}/verify/${code}`,
      { width: 1000, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#FFFFFF' } });
  }
  console.log('60 QR Codes créés dans output/qrcodes/ pour : ' + site + '/verify/MOMO-2026-N');
})().catch((e) => { console.error('ERREUR :', e.message); process.exit(1); });
