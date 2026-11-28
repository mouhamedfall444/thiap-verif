async function api(path, body) {
  try {
    const r = await fetch('/api/' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
    let d = {}; try { d = await r.json(); } catch (e) {}
    return Object.assign({ status: r.status }, d);
  } catch (e) { return { status: 0, offline: true }; }
}
function brand() {
  return '<header class="brand"><img src="/logo.png" alt="THIAP EVENTS"><h1>THIAP EVENTS</h1></header>';
}
async function guard(role, active) {
  const r = await api('auth?action=me');
  if (r.status !== 200) { location.href = '/login?next=' + encodeURIComponent(location.pathname); return null; }
  if (role && r.user.role !== role) { location.href = '/scan'; return null; }
  const links = [['/scan', 'Scanner']];
  if (r.user.role === 'admin') links.push(['/dashboard', 'Tableau de bord'], ['/admin/tickets', 'Tickets'], ['/admin/agents', 'Agents']);
  document.getElementById('top').innerHTML = brand() + '<nav>' + links.map(l => `<a href="${l[0]}" class="${l[0] === active ? 'on' : ''}">${l[1]}</a>`).join('') +
    `<button onclick="logout()">Déconnexion (${r.user.username})</button></nav>`;
  return r.user;
}
async function logout() { await api('auth?action=logout'); location.href = '/login'; }
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = d => d ? new Date(d).toLocaleString('fr-FR', { timeZone: 'Africa/Dakar', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '';
