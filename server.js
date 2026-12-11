// Badges · Les Rencontres sur le Fleuve 2026
// Serveur sans dépendance : node server.js
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const PORT = +process.env.PORT || 3000;
const DATA = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));
const PUB = path.join(__dirname, 'public');
// Adresse publique utilisée dans les QR codes (ex. https://www.exemple.com) ; sinon l'adresse du navigateur.
const PUBLIC_URL = String(process.env.PUBLIC_URL || '').trim().replace(/\/+$/, '');
const CAT_L = { crois: 'Croisiériste', etap: 'Étapiste', presse: 'Presse', coord: 'Coordination', orga: 'Organisation', acc: 'Accompagnant', benev: 'Bénévole', parrain: 'Parrainage', invite: 'Invité' };
const CATS = Object.keys(CAT_L);
const ETAPES = ['', '1', '2', 'v'];

fs.mkdirSync(DATA, { recursive: true });

// ---------- secret de signature des QR codes ----------
// Fixé par SECRET, sinon généré une fois et gardé dans le volume.
// Le changer invalide tous les badges déjà imprimés.
let SECRET = process.env.SECRET;
if (!SECRET) {
  const f = path.join(DATA, 'secret');
  if (fs.existsSync(f)) SECRET = fs.readFileSync(f, 'utf8').trim();
  else { SECRET = crypto.randomBytes(32).toString('hex'); fs.writeFileSync(f, SECRET, { mode: 0o600 }); }
}
const pad = n => String(n).padStart(3, '0');
const sig = id => crypto.createHmac('sha256', SECRET).update('badge:' + id).digest('base64url').slice(0, 12);
const tokenOf = id => `RSF26-${pad(id)}-${sig(id)}`;
function parseToken(t) {
  const m = /^RSF26-(\d{1,6})-([A-Za-z0-9_-]{12})$/.exec(String(t || '').trim());
  if (!m) return null;
  const id = +m[1], a = Buffer.from(m[2]), b = Buffer.from(sig(id));
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? id : null;
}

// ---------- stockage JSON (écriture atomique) ----------
const fP = path.join(DATA, 'people.json'), fC = path.join(DATA, 'checkins.json');
function readJSON(f, def) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return def; } }
function writeJSON(f, v) { const t = f + '.tmp'; fs.writeFileSync(t, JSON.stringify(v)); fs.renameSync(t, f); }
const SEED = readJSON(path.join(__dirname, 'seed.json'), []);
const seedDB = () => ({ version: 1, next: SEED.length + 1, people: SEED.map(o => ({ id: o.id, p: o.p, n: o.n, f: o.f, c: o.c, m: o.m || '', e: o.e || '', rv: false })) });
let db = readJSON(fP, null);
if (!db) { db = seedDB(); writeJSON(fP, db); }
let checkins = readJSON(fC, []);
const cids = new Set(checkins.map(c => c.cid));
const withTokens = () => db.people.map(p => ({ ...p, t: tokenOf(p.id) }));
const pubPerson = p => p && { id: p.id, p: p.p, n: p.n, f: p.f, c: p.c, m: p.m, e: p.e };
const historyOf = id => checkins.filter(c => c.pid === id).slice(-8).reverse().map(c => ({ at: c.at, place: c.place }));

function status(token) {
  const id = parseToken(token);
  if (id == null) return { status: 'invalid' };
  const p = db.people.find(x => x.id === id);
  if (!p) return { status: 'deleted', id };
  return { status: p.rv ? 'revoked' : 'valid', person: pubPerson(p), history: historyOf(id) };
}

const str = (v, max = 140) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
function cleanPeople(list) {
  if (!Array.isArray(list) || list.length > 5000) throw new Error('liste invalide');
  const seen = new Set(); let next = db.next;
  const out = list.map(o => {
    let id = Number.isInteger(o.id) && o.id > 0 && o.id < next && !seen.has(o.id) ? o.id : next++;
    seen.add(id);
    return { id, p: str(o.p), n: str(o.n), f: str(o.f, 200), c: CATS.includes(o.c) ? o.c : 'crois', m: str(o.m, 60), e: ETAPES.includes(o.e) ? o.e : '', rv: !!o.rv };
  });
  return { out, next };
}

// ---------- HTTP ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };
function send(res, code, body, type = 'application/json; charset=utf-8', extra = {}) {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
  res.writeHead(code, { 'Content-Type': type, 'Content-Length': buf.length, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Permissions-Policy': 'camera=(self)', ...extra });
  res.end(buf);
}
function file(res, rel, cache) {
  const f = path.normalize(path.join(PUB, rel));
  if (!f.startsWith(PUB + path.sep)) return send(res, 404, { error: 'introuvable' });
  fs.readFile(f, (err, buf) => {
    if (err) return send(res, 404, 'Page introuvable', 'text/plain; charset=utf-8');
    send(res, 200, buf, TYPES[path.extname(f)] || 'application/octet-stream', { 'Cache-Control': cache ? 'public, max-age=604800' : 'no-cache' });
  });
}
function body(req) {
  return new Promise((ok, ko) => {
    let n = 0; const parts = [];
    req.on('data', c => { n += c.length; if (n > 3e6) { ko(new Error('trop gros')); req.destroy(); } else parts.push(c); });
    req.on('end', () => { try { ok(parts.length ? JSON.parse(Buffer.concat(parts)) : {}); } catch { ko(new Error('JSON invalide')); } });
    req.on('error', ko);
  });
}
const csvCell = v => { const s = String(v ?? ''); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const dakar = ms => new Date(ms).toLocaleString('fr-FR', { timeZone: 'Africa/Dakar' });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname, M = req.method;
  try {
    if (p === '/healthz') return send(res, 200, { ok: true });
    if (p === '/' ) return send(res, 302, '', 'text/plain', { Location: '/admin' });
    if (p === '/admin' || p === '/admin/') return file(res, 'admin.html');
    if (p === '/scan' || p === '/scan/') return file(res, 'scan.html');
    if (/^\/v\/[^/]+$/.test(p)) return file(res, 'verify.html');
    if (/^\/(vendor|fonts|assets)\//.test(p)) return file(res, decodeURIComponent(p.slice(1)), p.startsWith('/vendor') || p.startsWith('/fonts'));
    if (p === '/manifest.webmanifest') return file(res, 'manifest.webmanifest');

    // --- API ---
    if (p === '/api/people' && M === 'GET') return send(res, 200, { base: PUBLIC_URL, version: db.version, next: db.next, people: withTokens(), seen: Object.fromEntries(db.people.map(x => [x.id, checkins.filter(c => c.pid === x.id).length])) });
    if (p === '/api/people' && M === 'PUT') {
      const b = await body(req);
      if (b.version !== db.version) return send(res, 409, { error: 'conflit', version: db.version });
      const { out, next } = cleanPeople(b.people);
      db = { version: db.version + 1, next, people: out }; writeJSON(fP, db);
      return send(res, 200, { version: db.version, next: db.next, people: withTokens() });
    }
    if (p === '/api/reset' && M === 'POST') {
      const keep = db.next; db = seedDB(); db.version = Date.now(); db.next = Math.max(db.next, keep);
      writeJSON(fP, db); return send(res, 200, { ok: true });
    }
    const mv = /^\/api\/verify\/([^/]+)$/.exec(p);
    if (mv && M === 'GET') return send(res, 200, status(decodeURIComponent(mv[1])));
    if (p === '/api/checkin' && M === 'POST') {
      const b = await body(req), s = status(b.token);
      const cid = str(b.cid, 64) || crypto.randomUUID();
      if (s.status !== 'valid') return send(res, 200, s);
      if (cids.has(cid)) return send(res, 200, { ...s, dup: true });
      const now = Date.now(), at = Number.isFinite(b.at) && b.at <= now && b.at > now - 14 * 864e5 ? b.at : now;
      const prev = s.history, pl = str(b.place, 60) || 'Contrôle';
      // même badge, même point de contrôle, moins de 30 min : pas de double comptage
      const recent = checkins.findLast(c => c.pid === s.person.id && c.place === pl);
      if (recent && Math.abs(at - recent.at) < 30 * 60e3) { cids.add(cid); return send(res, 200, { ...s, dup: true }); }
      checkins.push({ cid, pid: s.person.id, at, place: pl, dev: str(b.dev, 40) });
      cids.add(cid); writeJSON(fC, checkins);
      return send(res, 200, { ...s, recorded: true, history: prev });
    }
    if (p === '/api/offline' && M === 'GET') {
      const last = {};
      for (const c of checkins) last[c.pid] = { at: c.at, place: c.place };
      return send(res, 200, { at: Date.now(), people: db.people.map(x => ({ ...pubPerson(x), t: tokenOf(x.id), rv: x.rv, last: last[x.id] || null })) });
    }
    if (p === '/api/checkins' && M === 'GET') return send(res, 200, checkins.slice(-2000));
    if (p === '/api/checkins.csv' && M === 'GET') {
      const byId = Object.fromEntries(db.people.map(x => [x.id, x]));
      const rows = [['Date et heure (Dakar)', 'N°', 'Prénom', 'Nom', 'Catégorie', 'Point de contrôle']]
        .concat(checkins.map(c => { const x = byId[c.pid] || {}; return [dakar(c.at), 'RSF26-' + pad(c.pid), x.p, (x.n || '').toUpperCase(), x.m || CAT_L[x.c] || '', c.place]; }));
      return send(res, 200, '﻿' + rows.map(r => r.map(csvCell).join(';')).join('\r\n'), 'text/csv; charset=utf-8', { 'Content-Disposition': 'attachment; filename="passages-RSF2026.csv"' });
    }
    if (p.startsWith('/api/')) return send(res, 404, { error: 'introuvable' });
    return send(res, 404, 'Page introuvable', 'text/plain; charset=utf-8');
  } catch (e) {
    return send(res, 400, { error: e.message || 'requête invalide' });
  }
});
server.listen(PORT, () => console.log(`Badges RSF 2026 sur le port ${PORT} · données dans ${DATA}`));
