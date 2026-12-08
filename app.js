{
/* ---------- Hilfsfunktionen ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = o => JSON.parse(JSON.stringify(o));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
const has = v => v !== '' && v !== null && v !== undefined && isFinite(parseFloat(String(v).replace(',', '.')));
const dayStr = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12).getTime(); };
const fmt = (n, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toLocaleString('de-DE');
const fmtD = t => new Date(t).toLocaleDateString('de-DE', {day: '2-digit', month: '2-digit'});
const fmtDL = t => new Date(t).toLocaleDateString('de-DE', {weekday: 'short', day: '2-digit', month: '2-digit', year: '2-digit'});
const fmtClock = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + pad(m) : m) + ':' + pad(x); };
const fmtRest = s => s ? (s >= 60 ? Math.floor(s / 60) + ':' + pad(s % 60) : s + ' s') : 'keine';
const DAY = 864e5, HOUR = 36e5;
const weekStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
const dayNo = t => { const d = new Date(t); return Math.round(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / DAY); };
const ago = t => { const d = dayNo(Date.now()) - dayNo(t); return d <= 0 ? 'heute' : d === 1 ? 'gestern' : 'vor ' + d + ' Tagen'; };
const GREEK = ['Α', 'Β', 'Γ', 'Δ', 'Ε', 'Ζ', 'Η', 'Θ', 'Ι', 'Κ', 'Λ', 'Μ'];

let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

/* ---------- Zustand ---------- */
let S = {templates: clone(LM.DEFAULT_TEMPLATES), customEx: [], workouts: [], deleted: [], weights: [], measures: [], active: null, settings: {dailies: {}}, upd: {}};
let EXMAP = {};
function buildEx() { EXMAP = {}; LM.EX.forEach(e => EXMAP[e.id] = e); (S.customEx || []).forEach(e => EXMAP[e.id] = e); }
const EX = id => EXMAP[id] || {id, n: 'Unbekannte Übung', de: '', t: 'w', p: [], s: [], steps: [], tips: []};
const allEx = () => Object.values(EXMAP);

/* ---------- Speichern: Gerät + Cloud (db) ---------- */
const LS = 'lm_train_v1';
let col = null, dirty = new Set(), flushT = null, writing = false;
function saveLocal() { LMAuth.save(JSON.stringify(S)).catch(() => toast('Speichern fehlgeschlagen. Bitte eine Sicherung als Datei speichern.')); }
function loadLocal() { return window.LMAuth ? LMAuth.data : null; }
const monthKey = t => { const d = new Date(t); return 'w_' + d.getFullYear() + '-' + pad(d.getMonth() + 1); };
function docBody(k) {
  const u = S.upd[k] || 0;
  if (k === 'meta') return {upd: u, templates: S.templates, customEx: S.customEx, settings: S.settings, deleted: S.deleted.slice(-300)};
  if (k === 'body') return {upd: u, weights: S.weights, measures: S.measures};
  if (k === 'active') return {upd: u, w: S.active || null};
  return {upd: u, list: S.workouts.filter(w => monthKey(w.start) === k)};
}
function mark(...keys) {
  keys.forEach(k => { dirty.add(k); S.upd[k] = Date.now(); });
  saveLocal();
  if (col) { setSync('busy'); clearTimeout(flushT); flushT = setTimeout(flush, 1200); }
}
async function flush() {
  if (!col || writing) return;
  writing = true;
  try {
    while (dirty.size) {
      const k = [...dirty][0]; dirty.delete(k);
      const body = docBody(k);
      try {
        if (body.list && !body.list.length) await col.doc(k).delete(); else await col.doc(k).set(body);
      } catch (e) {
        if (e && e.code === 'unavailable') { await sleep(1200 + Math.random() * 1500); try { await col.doc(k).set(body); continue; } catch (e2) {} }
        dirty.add(k);
        if (e && (e.code === 'invalid_argument' || e.code === 'revoked' || e.code === 'not_granted')) { col = null; setSync('loc'); }
        else { setSync('err'); if (e && e.code === 'quota_exceeded') toast('Cloud-Speicher ist voll. Daten bleiben auf diesem Gerät.'); }
        return;
      }
    }
    setSync('ok');
  } finally {
    writing = false;
    if (dirty.size && col) { clearTimeout(flushT); flushT = setTimeout(flush, 5000); }
  }
}
function setSync(st) {
  const el = $('#sync'); el.className = 'sync' + (st === 'err' ? ' err' : '');
  el.querySelector('span').textContent = {ok: 'Gespeichert', loc: 'Gespeichert', err: 'Speichern fehlgeschlagen', busy: 'Speichert…'}[st] || '';
}
function normalize() {
  S.templates = S.templates || clone(LM.DEFAULT_TEMPLATES);
  S.workouts = S.workouts || []; S.deleted = S.deleted || []; S.weights = S.weights || []; S.measures = S.measures || [];
  S.settings = S.settings || {}; S.settings.dailies = S.settings.dailies || {}; S.upd = S.upd || {}; S.customEx = S.customEx || [];
  const del = new Set(S.deleted); S.workouts = S.workouts.filter(w => !del.has(w.id));
  S.workouts.sort((a, b) => a.start - b.start);
  buildEx();
  if (S.settings.skin) applySkin(S.settings.skin);
}
async function initStore() {
  const loc = loadLocal();
  if (loc) S = Object.assign(S, loc);
  normalize(); renderAll();
  if (S.active) openWork();
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
  const c = window.claude;
  if (!c || !c.use) { setSync('loc'); return; }
  const lim = p => Promise.race([p, sleep(10000).then(() => null)]);
  try {
    const db = await lim(c.use('db'));
    const user = await lim(c.use('user'));
    const id = user ? await lim(user.id()) : null;
    if (!db || !id) { setSync('loc'); return; }
    const cc = db.collection('data/users/' + id);
    const snap = await lim(cc.get());
    if (!snap) { setSync('err'); return; }
    col = cc;
    const cloud = {}; let ws = [];
    snap.docs.forEach(d => { const v = d.data() || {}; if (d.id.startsWith('w_')) ws = ws.concat(v.list || []); else cloud[d.id] = v; });
    const toPush = [];
    for (const k of ['meta', 'body', 'active']) {
      const cv = cloud[k], lu = S.upd[k] || 0;
      if (cv && (cv.upd || 0) >= lu) {
        if (k === 'meta') { S.templates = cv.templates || S.templates; S.customEx = cv.customEx || []; S.settings = cv.settings || S.settings; S.deleted = [...new Set([...(S.deleted || []), ...(cv.deleted || [])])]; }
        if (k === 'body') { S.weights = cv.weights || []; S.measures = cv.measures || []; }
        if (k === 'active') S.active = cv.w || null;
        S.upd[k] = cv.upd || 0;
      } else if (lu) toPush.push(k);
    }
    const byId = new Map(); ws.forEach(w => byId.set(w.id, w));
    const localOnly = S.workouts.filter(w => !byId.has(w.id));
    localOnly.forEach(w => { byId.set(w.id, w); toPush.push(monthKey(w.start)); });
    S.workouts = [...byId.values()];
    normalize(); saveLocal(); renderAll();
    if (S.active) openWork(); else closeWork(true);
    if (toPush.length) mark(...new Set(toPush)); else setSync('ok');
  } catch (e) { col = null; setSync('loc'); }
}

/* ---------- Berechnungen ---------- */
const e1 = (kg, reps) => reps <= 0 ? 0 : reps === 1 ? kg : kg * (1 + reps / 30);
function bodyW(t = Date.now()) { const l = S.weights.filter(w => w.t <= t + DAY).sort((a, b) => a.t - b.t); return l.length ? l[l.length - 1].kg : 0; }
function setMetric(ex, s, bw) {
  if (ex.t === 'r') return s.reps;
  const load = ex.t === 'bw' ? s.kg + (bw || 0) : s.kg;
  return e1(load, s.reps);
}
function exHistory(exId) {
  const ex = EX(exId), out = [];
  for (const w of S.workouts) for (const it of w.items) if (it.ex === exId && it.sets.length) {
    const bw = w.bw || bodyW(w.start);
    let best = 0, top = null, vol = 0;
    it.sets.forEach(s => { const m = setMetric(ex, s, bw); if (m > best) { best = m; top = s; } vol += (ex.t === 'r' ? 0 : s.kg) * s.reps; });
    out.push({t: w.start, wid: w.id, best, top, vol, sets: it.sets, min: it.min, max: it.max});
  }
  return out.sort((a, b) => a.t - b.t);
}
function lastPerf(exId) { const h = exHistory(exId); return h.length ? h[h.length - 1] : null; }
function bestE1(exId) { return exHistory(exId).reduce((m, h) => Math.max(m, h.best), 0); }
function suggest(exId, min, max) {
  const lp = lastPerf(exId); if (!lp) return null;
  const ex = EX(exId);
  const allTop = lp.sets.length && lp.sets.every(s => s.reps >= (lp.max || max));
  const kg = lp.top ? lp.top.kg : 0;
  if (ex.t !== 'r' && allTop) { const inc = Math.abs(kg) < 12 ? 1 : 2.5; return {kg: kg + inc, up: true, txt: 'Letztes Mal alle Sätze am oberen Ende geschafft: heute ' + fmt(kg + inc) + ' kg versuchen.'}; }
  if (ex.t === 'r' && allTop) return {up: true, txt: 'Letztes Mal alle Sätze oben geschafft: langsamer ausführen oder mehr Wiederholungen.'};
  return null;
}
function rate(w) {
  const planned = w.planned || 1;
  const done = w.items.reduce((a, it) => a + it.sets.length, 0);
  const comp = Math.min(1, done / planned) * 30;
  let imp = 0, eq = 0, worse = 0, n = 0; const prs = [];
  w.items.forEach(it => {
    const ex = EX(it.ex), bw = w.bw || bodyW(w.start);
    const cur = it.sets.reduce((m, s) => Math.max(m, setMetric(ex, s, bw)), 0);
    const prevH = exHistory(it.ex).filter(h => h.t < w.start);
    if (!prevH.length || !cur) return;
    n++;
    const last = prevH[prevH.length - 1].best, allBest = prevH.reduce((m, h) => Math.max(m, h.best), 0);
    if (cur > last * 1.005) imp++; else if (cur < last * 0.98) worse++; else eq++;
    if (cur > allBest * 1.001) prs.push({ex: it.ex, v: cur, unit: ex.t === 'r' ? 'Wdh' : 'kg'});
  });
  const prog = n ? Math.max(0, Math.min(30, 15 + 15 * (imp - worse) / n + 5 * eq / n)) : 20;
  const all = w.items.flatMap(it => it.sets.map(s => ({...s, min: it.min, max: it.max})));
  const withRir = all.filter(s => s.rir !== null && s.rir !== undefined);
  let int;
  if (withRir.length) { const a = withRir.reduce((x, s) => x + s.rir, 0) / withRir.length; int = a <= 2 ? 20 : a <= 3 ? 14 : 8; }
  else { const ok = all.filter(s => s.reps >= (s.min || 0)).length; int = all.length ? 10 + 10 * ok / all.length : 10; }
  const dur = ((w.end || Date.now()) - w.start) / 60000;
  const eff = dur <= 55 ? 20 : dur <= 75 ? 20 - (dur - 55) * 0.5 : 8;
  const total = Math.round(comp + prog + int + eff);
  const grade = total >= 90 ? ['S', 'Olympisch'] : total >= 80 ? ['A', 'Heroisch'] : total >= 65 ? ['B', 'Stark'] : total >= 50 ? ['C', 'Solide'] : ['D', 'Ausbaufähig'];
  return {total, grade, parts: [['Vollständigkeit', comp, 30], ['Progression', prog, 30], ['Intensität', int, 20], ['Effizienz (Zeit)', eff, 20]], prs, imp, worse, n, done, planned, dur};
}
function avgRest(w) {
  const ts = w.items.flatMap(it => it.sets.map(s => s.at)).filter(Boolean).sort((a, b) => a - b);
  const gaps = []; for (let i = 1; i < ts.length; i++) { const g = (ts[i] - ts[i - 1]) / 1000; if (g > 15 && g < 600) gaps.push(g); }
  return gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : null;
}
const vol = w => w.items.reduce((a, it) => a + (EX(it.ex).t === 'r' ? 0 : it.sets.reduce((x, s) => x + Math.max(0, s.kg) * s.reps, 0)), 0);
const estMin = tpl => Math.round(4 + tpl.items.reduce((a, it) => a + it.sets * (0.75 + (it.ss ? 0.25 : it.rest / 60)), 0));
function groupSessions() {
  const out = {};
  for (const w of S.workouts) {
    const st = {};
    for (const it of w.items) { const ex = EX(it.ex), c = it.sets.length; ex.p.forEach(g => st[g] = (st[g] || 0) + c); ex.s.forEach(g => st[g] = (st[g] || 0) + c * 0.5); }
    for (const g in st) (out[g] = out[g] || []).push({t: w.end || w.start, n: st[g]});
  }
  for (const g in out) out[g].sort((a, b) => a.t - b.t);
  return out;
}
function skVal(g, ses, t) {
  const G = LM.GROUPS[g], R = G.R * HOUR, Wd = (G.P - G.R) * HOUR; let v = 0;
  for (const s of ses) {
    const tau = t - s.t; if (tau < 0 || tau > 21 * DAY) continue;
    const D = Math.min(40, 6 + 4 * s.n), Sp = Math.min(10, 1.5 + 0.9 * s.n);
    if (tau < R) v -= D * Math.pow(1 - tau / R, 1.6); else { const x = (tau - R) / Wd; v += Sp * x * Math.exp(1 - x); }
  }
  return v;
}
function skStatus(g, ses) {
  const G = LM.GROUPS[g], last = ses && ses.length ? ses[ses.length - 1] : null;
  if (!last || Date.now() - last.t > 14 * DAY) return {c: '', txt: 'Kein Training in 14 Tagen', h: null};
  const h = (Date.now() - last.t) / HOUR, W = G.P - G.R;
  if (h < G.R) return {c: 'r', txt: 'Erholt sich · bereit in ' + Math.ceil(G.R - h) + ' h', h};
  if (h <= G.P + W * 1.2) return {c: 'g', txt: 'Superkompensation · jetzt ideal', h};
  if (h <= G.P + W * 3) return {c: 'b', txt: 'Bereit', h};
  return {c: 'y', txt: 'Effekt lässt nach · trainieren', h};
}

/* ---------- Muskelkarte ---------- */
const FRONT = new Set(LM.BODY.front.map(x => x[0])), BACK = new Set(LM.BODY.back.map(x => x[0]));
function mm(ex, mode, view) {
  const p = new Set(ex.p), s = new Set(ex.s);
  const fig = (cx, parts) => {
    let o = `<g transform="translate(${cx},6)"><ellipse class="hd" cx="0" cy="13" rx="9" ry="11"/>`;
    for (const sx of [1, -1]) {
      o += `<g transform="scale(${sx},1)"><path class="b0" d="M-6,22 L0,22 L0,37 L-7,37Z"/>` + LM.BODY.base.map(d => `<path class="b0" d="${d}"/>`).join('') +
        parts.map(([k, d]) => `<path class="${p.has(k) ? 'p' : s.has(k) ? 's' : 'm'}" d="${d}"/>`).join('') + '</g>';
    }
    return o + '</g>';
  };
  const label = 'Muskelkarte ' + esc(ex.n);
  if (mode === 'thumb') {
    const back = view ? view === 'back' : ex.p.some(k => BACK.has(k) && !FRONT.has(k));
    return `<svg class="mm" viewBox="10 4 80 200" role="img" aria-label="${label}">${back ? fig(50, LM.BODY.back) : fig(50, LM.BODY.front)}</svg>`;
  }
  return `<svg class="mm" viewBox="0 0 200 206" role="img" aria-label="${label}">${fig(50, LM.BODY.front)}${fig(150, LM.BODY.back)}</svg>`;
}

/* ---------- Diagramme ---------- */
function ticks(a, b, n) {
  if (a === b) { a -= 1; b += 1; }
  const step0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(step0)), f = step0 / mag;
  const st = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * mag, out = [];
  for (let v = Math.ceil(a / st) * st; v <= b + 1e-9; v += st) out.push(+v.toFixed(10));
  return out;
}
function chart(el, cfg) {
  const draw = () => {
    const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
    const small = W < 420, m = {l: 42, r: 12, t: 12, b: 24};
    const pts = cfg.series.flatMap(s => s.pts);
    if (!pts.length) { el.innerHTML = ''; return; }
    let x0 = cfg.xMin ?? Math.min(...pts.map(p => p[0])), x1 = cfg.xMax ?? Math.max(...pts.map(p => p[0]));
    if (x0 === x1) { x0 -= DAY; x1 += DAY; }
    let y0 = cfg.yMin ?? Math.min(...pts.map(p => p[1])), y1 = cfg.yMax ?? Math.max(...pts.map(p => p[1]));
    if (cfg.yMin === undefined) { const pd = (y1 - y0) * 0.12 || Math.abs(y1) * 0.05 || 1; y0 -= pd; y1 += pd; }
    const yt = ticks(y0, y1, small ? 3 : 4); y0 = Math.min(y0, yt[0]); y1 = Math.max(y1, yt[yt.length - 1]);
    const X = x => m.l + (x - x0) / (x1 - x0) * (W - m.l - m.r), Y = y => m.t + (1 - (y - y0) / (y1 - y0)) * (H - m.t - m.b);
    let o = '';
    (cfg.bands || []).forEach(b => { const a = Math.max(x0, b.x0), c = Math.min(x1, b.x1); if (c > a) o += `<rect x="${X(a)}" y="${m.t}" width="${X(c) - X(a)}" height="${H - m.t - m.b}" fill="${b.c}" opacity="${b.o ?? 1}"/>`; });
    yt.forEach(v => { o += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="var(--mut)">${esc((cfg.yFmt || fmt)(v))}</text>`; });
    if (cfg.hline !== undefined) o += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(cfg.hline)}" y2="${Y(cfg.hline)}" stroke="var(--mut)" stroke-dasharray="4 4"/>`;
    const nx = small ? 3 : 5, span = x1 - x0;
    for (let i = 0; i <= nx; i++) { const x = x0 + span * i / nx; o += `<text x="${X(x)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === nx ? 'end' : 'middle'}" font-size="11" fill="var(--mut)">${esc((cfg.xFmt || fmtD)(x))}</text>`; }
    (cfg.vlines || []).forEach(v => { if (v.x >= x0 && v.x <= x1) o += `<line x1="${X(v.x)}" x2="${X(v.x)}" y1="${m.t}" y2="${H - m.b}" stroke="${v.c || 'var(--ink)'}" stroke-dasharray="${v.dash || ''}"/>` + (v.label ? `<text x="${X(v.x) + 4}" y="${m.t + 11}" font-size="11" font-weight="600" fill="${v.c || 'var(--ink)'}">${esc(v.label)}</text>` : ''); });
    cfg.series.forEach(s => {
      if (!s.pts.length) return;
      const d = s.pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join('');
      if (s.area) o += `<path d="${d}L${X(s.pts[s.pts.length - 1][0])},${Y(Math.max(y0, s.area))}L${X(s.pts[0][0])},${Y(Math.max(y0, s.area))}Z" fill="${s.c}" opacity=".12"/>`;
      o += `<path d="${d}" fill="none" stroke="${s.c}" stroke-width="${s.w || 2.5}" stroke-dasharray="${s.dash || ''}" stroke-linejoin="round" stroke-linecap="round"/>`;
      if (s.dots) s.pts.forEach(p => { o += `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="${s.r || 3.5}" fill="var(--card)" stroke="${s.c}" stroke-width="2"/>`; });
    });
    (cfg.marks || []).forEach(k => { if (k.x >= x0 && k.x <= x1) o += `<circle cx="${X(k.x)}" cy="${Y(k.y)}" r="5" fill="${k.c}"/>` + (k.label && !small ? `<text x="${X(k.x)}" y="${Y(k.y) + 18}" text-anchor="middle" font-size="10" fill="var(--mut)">${esc(k.label)}</text>` : ''); });
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(cfg.label || 'Diagramm')}">${o}</svg>`;
  };
  draw();
  if (el._ro) el._ro.disconnect();
  el._ro = new ResizeObserver(draw); el._ro.observe(el);
}

/* ---------- Sheet (Dialog) ---------- */
function openSheet(html, onBind) { const sh = $('#sheet'); sh.onclick = sh.oninput = sh.onchange = null; sh.innerHTML = html; $('#sheetbg').classList.add('on'); sh.scrollTop = 0; if (onBind) onBind(sh); }
function closeSheet() { $('#sheetbg').classList.remove('on'); $('#sheet').innerHTML = ''; }
$('#sheetbg').addEventListener('click', e => { if (e.target.id === 'sheetbg' || e.target.closest('[data-close]')) closeSheet(); });
const sheetHead = t => `<div class="sh"><h2 class="grow" style="margin:0">${t}</h2><button class="btn s" data-close>Schließen</button></div>`;

/* ---------- Navigation ---------- */
let view = 'train';
const TITLES = {train: 'Training', hist: 'Verlauf', prog: 'Fortschritt', body: 'Körper', ex: 'Übungen'};
$('#tabs').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) go(b.dataset.v); });
function go(v) {
  view = v;
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  $$('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
  $('#ttl').textContent = TITLES[v];
  window.scrollTo(0, 0);
  renderView();
}
function renderView() { ({train: renderTrain, hist: renderHist, prog: renderProg, body: renderBody, ex: renderExList})[view](); }
function renderAll() { renderView(); }

/* ---------- Training ---------- */
function nextTemplate() {
  const ids = S.templates.map(t => t.id);
  for (let i = S.workouts.length - 1; i >= 0; i--) { const k = ids.indexOf(S.workouts[i].tplId); if (k >= 0) return S.templates[(k + 1) % ids.length]; }
  return S.templates[0];
}
const CLOCK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
function tplMuscles(items, name) {
  const w = {};
  items.forEach(it => { const ex = EX(it.ex), n = typeof it.sets === 'number' ? it.sets : it.sets.length; ex.p.forEach(g => w[g] = (w[g] || 0) + n); ex.s.forEach(g => w[g] = (w[g] || 0) + n * 0.4); });
  const p = Object.keys(w).filter(g => w[g] >= 2.5), s = Object.keys(w).filter(g => w[g] > 0 && w[g] < 2.5);
  let f = 0, b = 0; p.forEach(g => { const fr = FRONT.has(g), bk = BACK.has(g); if (fr && !bk) f += w[g]; if (bk && !fr) b += w[g]; });
  return {n: name || 'Training', p, s, view: b > f ? 'back' : 'front'};
}
function medal(items, name, letter) { const m = tplMuscles(items, name); return `<div class="med" aria-hidden="true">${mm(m, 'thumb', m.view)}${letter ? `<span class="gl">${letter}</span>` : ''}</div>`; }
function laborsSvg(done, items, name) {
  const R = 46, c = 56, seg = Math.PI * 2 / 12, gap = 0.09; let o = '';
  for (let i = 0; i < 12; i++) {
    const a0 = -Math.PI / 2 + i * seg + gap / 2, a1 = a0 + seg - gap;
    const p = (a, r) => (c + r * Math.cos(a)).toFixed(2) + ',' + (c + r * Math.sin(a)).toFixed(2);
    o += `<path d="M${p(a0, R)} A${R},${R} 0 0 1 ${p(a1, R)}" fill="none" stroke="${i < done ? 'var(--red)' : 'var(--line)'}" stroke-width="10" stroke-linecap="butt"/>`;
  }
  const m = items ? tplMuscles(items, name) : null;
  return `<div class="lab"><svg class="labors" viewBox="0 0 112 112" role="img" aria-label="${done} von 12 Arbeiten in diesem Zyklus">${o}</svg>${m ? `<div class="lfig">${mm(m, 'full')}</div>` : ''}</div>`;
}
function renderTrain() {
  const wk = S.workouts.filter(w => w.start >= weekStart(Date.now())).length;
  const n = S.workouts.length, inC = n % 12;
  let h;
  if (S.active) {
    h = `<div class="hero"><div class="in"><div><div class="xs mut">Arbeit ${inC + 1} von 12 läuft seit ${fmtClock((Date.now() - S.active.start) / 1000)}</div><div class="big">${esc(S.active.name)}</div><button class="btn p" style="margin-top:12px" id="resume">Fortsetzen</button></div>${laborsSvg(inC, S.active.items, S.active.name)}</div></div>`;
  } else {
    const nt = nextTemplate();
    h = nt ? `<div class="hero"><div class="in"><div><div class="xs mut">Als Nächstes · Arbeit ${inC + 1} von 12</div><div class="big">${esc(nt.name)}</div><div class="mut sm">${esc(nt.sub || '')}${nt.sub ? ' · ' : ''}<span style="white-space:nowrap">${CLOCK}${estMin(nt)} Min.</span></div>
      <button class="btn p" style="margin-top:14px" data-start="${esc(nt.id)}">Training starten</button></div>${laborsSvg(inC, nt.items, nt.name)}</div>
      <div class="foot"><span class="chip ${wk >= 4 ? 'g' : ''}">${wk} von 4 Trainings diese Woche</span></div></div>` : '';
  }
  $('#trainHero').innerHTML = h;
  const td = dayStr(), on = !!S.settings.dailies[td];
  let streak = 0; for (let d = new Date(); ; d.setDate(d.getDate() - 1)) { if (S.settings.dailies[dayStr(d)]) streak++; else if (dayStr(d) !== td) break; if (streak > 999) break; }
  $('#dailyCard').innerHTML = `<button class="check ${on ? 'on' : ''}" id="dailyBtn" aria-label="Chin Tucks heute erledigt">${on ? '✓' : ''}</button>
    <div class="grow"><div style="font-weight:600">Täglich: Chin Tucks 3 × 10</div><div class="xs mut">${streak ? streak + ' Tage in Folge' : 'Für Haltung und Kieferlinie'}</div></div>
    <button class="btn g s" data-info="chin_tuck">Anleitung</button>`;
  $('#tplList').innerHTML = S.templates.map((t, i) => {
    const last = [...S.workouts].reverse().find(w => w.tplId === t.id);
    return `<div class="card tpl">${medal(t.items, t.name, GREEK[i % GREEK.length])}
      <div><h3>${esc(t.name)}</h3><div class="xs mut">${esc(t.sub || '')}${t.sub ? ' · ' : ''}${t.items.length} Übungen · <span style="white-space:nowrap">${CLOCK}${estMin(t)} Min.</span>${last ? ' · ' + ago(last.start) : ''}</div></div>
      <div class="row acts"><button class="btn s p" data-start="${esc(t.id)}">Start</button><button class="btn s g" data-edit="${esc(t.id)}">Bearbeiten</button></div></div>`;
  }).join('') + `<button class="btn g s" id="resetTpl">Standard-Vorlagen wiederherstellen</button>`;
}
$('#v-train').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'resume') return openWork();
  if (b.dataset.start) return startWorkout(S.templates.find(t => t.id === b.dataset.start));
  if (b.dataset.edit) return openEditor(S.templates.find(t => t.id === b.dataset.edit));
  if (b.dataset.info) return openInfo(b.dataset.info);
  if (b.id === 'dailyBtn') { const td = dayStr(); if (S.settings.dailies[td]) delete S.settings.dailies[td]; else S.settings.dailies[td] = true; mark('meta'); renderTrain(); return; }
  if (b.id === 'newTpl') return openEditor(null);
  if (b.id === 'emptyWorkout') return startWorkout(null);
  if (b.id === 'resetTpl') return confirmSheet('Standard-Vorlagen wiederherstellen?', 'Upper A, Lower A, Upper B und Lower B werden auf den Plan zurückgesetzt. Eigene Vorlagen bleiben erhalten.', 'Wiederherstellen', () => {
    const ids = LM.DEFAULT_TEMPLATES.map(t => t.id); S.templates = [...clone(LM.DEFAULT_TEMPLATES), ...S.templates.filter(t => !ids.includes(t.id))]; mark('meta'); renderTrain(); toast('Vorlagen wiederhergestellt');
  });
});
function confirmSheet(title, text, btn, fn) {
  openSheet(`${sheetHead(esc(title))}<p>${esc(text)}</p><div class="row"><button class="btn p" id="cOk">${esc(btn)}</button><button class="btn" data-close>Abbrechen</button></div>`,
    sh => $('#cOk', sh).onclick = () => { closeSheet(); fn(); });
}

/* ---------- Vorlagen-Editor ---------- */
let edit = null;
function openEditor(tpl) { edit = tpl ? clone(tpl) : {id: 't_' + uid(), name: 'Neue Vorlage', sub: '', items: [], isNew: true}; drawEditor(); }
function drawEditor() {
  const rows = edit.items.map((it, i) => `<div class="card" style="padding:12px;${it.ss ? 'border-left:5px solid var(--blue)' : ''}">
    <div class="row"><b class="grow">${esc(EX(it.ex).n)}</b><button class="btn s" data-up="${i}" aria-label="nach oben">↑</button><button class="btn s" data-down="${i}" aria-label="nach unten">↓</button><button class="btn s d" data-del="${i}">Entfernen</button></div>
    <div class="grid2" style="grid-template-columns:repeat(4,minmax(0,1fr))">
      <div><label class="l">Sätze</label><input class="f" inputmode="numeric" data-f="sets" data-i="${i}" value="${it.sets}"></div>
      <div><label class="l">Wdh. min</label><input class="f" inputmode="numeric" data-f="min" data-i="${i}" value="${it.min}"></div>
      <div><label class="l">Wdh. max</label><input class="f" inputmode="numeric" data-f="max" data-i="${i}" value="${it.max}"></div>
      <div><label class="l">Pause (s)</label><input class="f" inputmode="numeric" data-f="rest" data-i="${i}" value="${it.rest}"></div></div>
    <label class="row sm" style="margin-top:8px;gap:8px"><input type="checkbox" data-ss="${i}" ${it.ss ? 'checked' : ''} style="width:22px;height:22px"> Supersatz mit der nächsten Übung (keine Pause dazwischen)</label></div>`).join('');
  openSheet(`${sheetHead(edit.isNew ? 'Neue Vorlage' : 'Vorlage bearbeiten')}
    <label class="l" for="eName">Name</label><input class="f" id="eName" value="${esc(edit.name)}">
    <label class="l" for="eSub">Beschreibung</label><input class="f" id="eSub" value="${esc(edit.sub || '')}">
    <div class="row" style="margin:14px 0 8px"><h3 class="grow">Übungen</h3><span class="xs mut">${CLOCK}${estMin({items: edit.items})} Min.</span></div>
    ${rows || '<div class="empty">Noch keine Übungen.</div>'}
    <button class="btn full" id="eAdd">Übung hinzufügen</button>
    <div class="row" style="margin-top:14px"><button class="btn p grow" id="eSave">Speichern</button>${edit.isNew ? '' : '<button class="btn d" id="eDel">Vorlage löschen</button>'}</div>`, sh => {
    const sync = () => { edit.name = $('#eName', sh).value.trim() || 'Vorlage'; edit.sub = $('#eSub', sh).value.trim(); };
    sh.oninput = e => { const f = e.target.dataset.f; if (f) { edit.items[+e.target.dataset.i][f] = Math.max(f === 'sets' ? 1 : 0, Math.round(num(e.target.value))); } };
    sh.onchange = e => { if (e.target.dataset.ss !== undefined) { const it = edit.items[+e.target.dataset.ss]; it.ss = e.target.checked; if (it.ss) it.rest = 0; sync(); drawEditor(); } };
    sh.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; sync();
      const i = +(b.dataset.up ?? b.dataset.down ?? b.dataset.del ?? -1);
      if (b.dataset.up !== undefined && i > 0) { [edit.items[i - 1], edit.items[i]] = [edit.items[i], edit.items[i - 1]]; drawEditor(); }
      else if (b.dataset.down !== undefined && i < edit.items.length - 1) { [edit.items[i + 1], edit.items[i]] = [edit.items[i], edit.items[i + 1]]; drawEditor(); }
      else if (b.dataset.del !== undefined) { edit.items.splice(i, 1); drawEditor(); }
      else if (b.id === 'eAdd') openPicker(id => { edit.items.push({ex: id, sets: 3, min: 8, max: 12, rest: 90}); drawEditor(); }, drawEditor);
      else if (b.id === 'eSave') {
        edit.items.forEach(it => { if (it.max < it.min) it.max = it.min; });
        const t = clone(edit); delete t.isNew; const k = S.templates.findIndex(x => x.id === t.id);
        if (k >= 0) S.templates[k] = t; else S.templates.push(t);
        mark('meta'); closeSheet(); renderTrain(); toast('Vorlage gespeichert');
      } else if (b.id === 'eDel') confirmSheet('Vorlage löschen?', '„' + edit.name + '“ wird gelöscht. Deine bisherigen Workouts bleiben erhalten.', 'Löschen', () => { S.templates = S.templates.filter(t => t.id !== edit.id); mark('meta'); renderTrain(); });
    };
  });
}
function openPicker(cb, back) {
  const draw = q => allEx().filter(e => !q || (e.n + ' ' + (e.de || '')).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.n.localeCompare(b.n)).map(e => `<button class="exl" data-pick="${esc(e.id)}"><span class="thumb">${mm(e, 'thumb')}</span><span><b>${esc(e.n)}</b><br><span class="xs mut">${esc(e.de || '')}</span></span><span class="chip">${esc(LM.GROUPS[e.p[0]]?.de || '')}</span></button>`).join('');
  openSheet(`<div class="sh"><h2 class="grow" style="margin:0">Übung wählen</h2><button class="btn s" id="pBack">Zurück</button></div><input class="f" id="pq" placeholder="Suchen" style="margin-bottom:8px"><div id="pl">${draw('')}</div>`, sh => {
    $('#pq', sh).oninput = e => $('#pl', sh).innerHTML = draw(e.target.value);
    sh.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'pBack') { back ? back() : closeSheet(); } else if (b.dataset.pick) cb(b.dataset.pick); };
  });
}

/* ---------- Aktives Workout ---------- */
function startWorkout(tpl) {
  if (S.active) { toast('Es läuft schon ein Workout'); return openWork(); }
  S.active = {id: uid(), tplId: tpl ? tpl.id : null, name: tpl ? tpl.name : 'Freies Training', start: Date.now(), note: '', rest: null,
    items: (tpl ? tpl.items : []).map(it => ({ex: it.ex, min: it.min, max: it.max, rest: it.rest, ss: !!it.ss, sets: Array.from({length: it.sets}, () => ({kg: '', reps: '', rir: '', done: false}))}))};
  mark('active'); openWork();
}
let tickT = null, ac = null, restNotified = false;
function openWork() { if (!S.active) return; $('#work').classList.add('on'); document.body.style.overflow = 'hidden'; renderWork(); clearInterval(tickT); tickT = setInterval(tick, 250); tick(); }
function closeWork(silent) { $('#work').classList.remove('on'); document.body.style.overflow = ''; clearInterval(tickT); if (!silent) renderView(); }
function renderWork() {
  const a = S.active; if (!a) return;
  $('#wName').textContent = a.name;
  $('#wSub').textContent = new Date(a.start).toLocaleDateString('de-DE', {weekday: 'short', day: '2-digit', month: '2-digit'});
  $('#wNote').value = a.note || '';
  $('#wList').innerHTML = a.items.map((it, i) => workCard(it, i)).join('') || '<div class="empty">Füge deine erste Übung hinzu.</div>';
}
function workCard(it, i) {
  const ex = EX(it.ex), lp = lastPerf(it.ex), sg = suggest(it.ex, it.min, it.max), best = bestE1(it.ex);
  const prev = lp ? lp.sets : [];
  const partner = it.ss ? S.active.items[i + 1] : null, isB = i > 0 && S.active.items[i - 1].ss;
  const rows = it.sets.map((s, j) => {
    const p = prev[j] || prev[prev.length - 1];
    const phKg = sg && sg.kg !== undefined ? fmt(sg.kg) : p ? fmt(p.kg) : '';
    const phR = p ? p.reps : it.min;
    return `<tr class="${s.done ? 'dn' : ''}" data-i="${i}" data-j="${j}"><td class="no">${j + 1}</td>
      <td class="prev">${p ? (ex.t === 'r' ? p.reps + ' Wdh' : fmt(p.kg) + ' × ' + p.reps) : '–'}</td>
      <td>${ex.t === 'r' ? '<span class="mut">–</span>' : `<input inputmode="decimal" data-k="kg" value="${esc(s.kg)}" placeholder="${esc(phKg)}" aria-label="Gewicht Satz ${j + 1}">`}</td>
      <td><input inputmode="numeric" data-k="reps" value="${esc(s.reps)}" placeholder="${esc(phR)}" aria-label="Wiederholungen Satz ${j + 1}"></td>
      <td><select data-k="rir" aria-label="Wiederholungen in Reserve"><option value="">–</option>${[0, 1, 2, 3, 4].map(r => `<option value="${r}" ${String(s.rir) === String(r) ? 'selected' : ''}>${r === 4 ? '4+' : r}</option>`).join('')}</select></td>
      <td><button class="ok" data-ok aria-label="Satz ${j + 1} erledigt">✓</button></td></tr>`;
  }).join('');
  return `<div class="exc ${it.ss || isB ? 'ss' : ''}">
    <div class="exh"><button class="thumb" data-info="${esc(it.ex)}" aria-label="Anleitung">${mm(ex, 'thumb')}</button>
      <div><button class="nm" data-info="${esc(it.ex)}">${esc(ex.n)}</button><div class="xs mut">${it.sets.length} × ${it.min}–${it.max} · Pause ${fmtRest(it.rest)}${partner ? ' · Supersatz mit ' + esc(EX(partner.ex).n) : ''}</div></div>
      ${best && ex.t !== 'r' ? `<span class="chip b" title="Geschätztes 1RM">1RM ${fmt(best, 0)}</span>` : ''}</div>
    ${sg ? `<div class="hint chip y" style="display:block;white-space:normal">${esc(sg.txt)}</div>` : ''}
    <table class="sets"><thead><tr><th>Satz</th><th>Vorher</th><th>${ex.t === 'bw' ? '+kg' : 'kg'}</th><th>Wdh</th><th>RIR</th><th>✓</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="exf"><button class="btn s" data-addset="${i}">+ Satz</button><button class="btn s" data-delset="${i}">− Satz</button><span class="grow"></span><button class="btn s d" data-rmex="${i}">Entfernen</button></div></div>`;
}
$('#wList').addEventListener('input', e => {
  const tr = e.target.closest('tr[data-i]'); if (!tr) return;
  const s = S.active.items[+tr.dataset.i].sets[+tr.dataset.j]; s[e.target.dataset.k] = e.target.value;
  mark('active');
});
$('#wList').addEventListener('change', e => { if (e.target.tagName === 'SELECT') { const tr = e.target.closest('tr[data-i]'); S.active.items[+tr.dataset.i].sets[+tr.dataset.j].rir = e.target.value; mark('active'); } });
$('#wList').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  unlockAudio();
  if (b.dataset.info) return openInfo(b.dataset.info);
  const a = S.active;
  if (b.dataset.ok !== undefined) {
    const tr = b.closest('tr'), i = +tr.dataset.i, j = +tr.dataset.j, it = a.items[i], s = it.sets[j], ex = EX(it.ex);
    if (s.done) { s.done = false; mark('active'); renderWork(); return; }
    const kgIn = $('input[data-k=kg]', tr), rIn = $('input[data-k=reps]', tr);
    if (kgIn && !has(s.kg) && has(kgIn.placeholder)) s.kg = kgIn.placeholder;
    if (!has(s.reps) && has(rIn.placeholder)) s.reps = rIn.placeholder;
    if (!has(s.reps)) { toast('Bitte Wiederholungen eintragen'); rIn.focus(); return; }
    if (ex.t === 'w' && !has(s.kg)) { toast('Bitte Gewicht eintragen'); kgIn && kgIn.focus(); return; }
    if (ex.t === 'bw' && !has(s.kg)) s.kg = '0';
    s.done = true; s.at = Date.now();
    if (it.ss && a.items[i + 1]) { toast('Weiter mit ' + EX(a.items[i + 1].ex).n); stopRest(); }
    else if (it.rest > 0) startRest(it.rest);
    mark('active'); renderWork();
    return;
  }
  if (b.dataset.addset) { const it = a.items[+b.dataset.addset]; it.sets.push({kg: '', reps: '', rir: '', done: false}); mark('active'); renderWork(); }
  if (b.dataset.delset) { const it = a.items[+b.dataset.delset]; if (it.sets.length > 1) { it.sets.pop(); mark('active'); renderWork(); } }
  if (b.dataset.rmex) { const k = +b.dataset.rmex; confirmSheet('Übung entfernen?', EX(a.items[k].ex).n + ' wird aus diesem Workout entfernt.', 'Entfernen', () => { a.items.splice(k, 1); mark('active'); renderWork(); }); }
});
$('#wHide').onclick = () => closeWork();
$('#wNote').addEventListener('input', e => { S.active.note = e.target.value; mark('active'); });
$('#wAddEx').onclick = () => openPicker(id => { S.active.items.push({ex: id, min: 8, max: 12, rest: 90, ss: false, sets: [0, 1, 2].map(() => ({kg: '', reps: '', rir: '', done: false}))}); mark('active'); closeSheet(); renderWork(); });
$('#wCancel').onclick = () => confirmSheet('Workout verwerfen?', 'Alle Einträge dieses Workouts gehen verloren.', 'Verwerfen', () => { S.active = null; mark('active'); closeWork(); });
$('#wFinish').onclick = () => {
  const a = S.active, done = a.items.reduce((x, it) => x + it.sets.filter(s => s.done).length, 0);
  if (!done) return confirmSheet('Noch kein Satz erledigt', 'Hake erledigte Sätze mit ✓ ab. Ohne erledigte Sätze kann das Workout nicht gespeichert werden.', 'Workout verwerfen', () => { S.active = null; mark('active'); closeWork(); });
  const open = a.items.reduce((x, it) => x + it.sets.filter(s => !s.done).length, 0);
  if (open) return confirmSheet('Workout beenden?', open + ' Sätze sind noch nicht abgehakt. Sie werden nicht gespeichert.', 'Beenden und speichern', finish);
  finish();
};
function finish() {
  const a = S.active;
  const w = {id: a.id, tplId: a.tplId, name: a.name, start: a.start, end: Date.now(), note: a.note || '', bw: bodyW(),
    planned: a.items.reduce((x, it) => x + it.sets.length, 0),
    items: a.items.map(it => ({ex: it.ex, min: it.min, max: it.max, sets: it.sets.filter(s => s.done).map(s => ({kg: num(s.kg), reps: Math.round(num(s.reps)), rir: s.rir === '' || s.rir === undefined ? null : +s.rir, at: s.at || null}))})).filter(it => it.sets.length)};
  const r = rate(w); w.score = r.total;
  S.workouts.push(w); S.active = null; stopRest();
  mark('active', monthKey(w.start)); closeWork();
  showResult(w, r, true);
  if (S.workouts.length % 12 === 0) setTimeout(() => toast('Zwölf Arbeiten vollbracht. Zyklus ' + (S.workouts.length / 12) + ' abgeschlossen!'), 600);
}
function ringSvg(v, c) { const R = 46, C = 2 * Math.PI * R; return `<svg class="ring" viewBox="0 0 110 110"><circle cx="55" cy="55" r="${R}" fill="none" stroke="var(--line)" stroke-width="10"/><circle cx="55" cy="55" r="${R}" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C * v / 100} ${C}" transform="rotate(-90 55 55)"/><text x="55" y="64" text-anchor="middle" style="font-family:var(--disp);font-weight:var(--dispw)" font-size="30" fill="var(--ink)">${v}</text></svg>`; }
const scoreCol = v => v >= 80 ? 'var(--grn)' : v >= 65 ? 'var(--blue)' : v >= 50 ? 'var(--yel)' : 'var(--red)';
function showResult(w, r, fresh) {
  const parts = r.parts.map(([n, v, mx]) => `<div class="br"><span>${n}</span><span class="tr"><i style="width:${v / mx * 100}%;background:${scoreCol(v / mx * 100)}"></i></span><span class="v">${Math.round(v)}/${mx}</span></div>`).join('');
  const prs = r.prs.length ? `<div class="card" style="background:var(--grnbg);border-color:transparent"><b>Neue Rekorde</b>${r.prs.map(p => `<div class="sm">${esc(EX(p.ex).n)}: ${p.unit === 'kg' ? 'geschätztes 1RM ' + fmt(p.v, 1) + ' kg' : fmt(p.v, 0) + ' Wdh'}</div>`).join('')}</div>` : '';
  const items = w.items.map(it => { const ex = EX(it.ex); return `<tr><td>${esc(ex.n)}</td><td class="n">${it.sets.map(s => ex.t === 'r' ? s.reps : fmt(s.kg) + '×' + s.reps).join(', ')}</td></tr>`; }).join('');
  const tip = r.parts[1][1] < 15 ? 'Diesmal weniger geschafft als letztes Mal. Prüf Schlaf, Essen und ob die Pausen lang genug waren.' : r.parts[0][1] < 25 ? 'Nicht alle geplanten Sätze geschafft. Lieber ein Gewicht runter und alle Sätze machen.' : r.parts[3][1] < 15 ? 'Das Training hat lange gedauert. Halte die Pausen mit dem Timer ein.' : 'Weiter so. Steigere das Gewicht, sobald du oben im Wiederholungsbereich bist.';
  openSheet(`${sheetHead(fresh ? 'Workout gespeichert' : esc(w.name))}
    <div class="score card"><div>${ringSvg(r.total, scoreCol(r.total))}</div><div><div class="num" style="font-size:24px;line-height:1.15">${r.grade[0]} · ${r.grade[1]}</div>
      <div class="sm mut">${esc(w.name)} · ${fmtDL(w.start)} · ${Math.round(r.dur)} Min. · ${fmt(vol(w) / 1000, 2)} t Volumen${avgRest(w) ? ' · Ø Satzpause ' + fmtClock(avgRest(w)) : ''}</div>
      <div class="sm mut">${r.n ? r.imp + ' von ' + r.n + ' Übungen verbessert' : 'Erstes Training mit diesen Übungen: Vergleich ab dem nächsten Mal'}</div></div></div>
    <div class="card bars">${parts}<div class="xs mut" style="margin-top:8px">${esc(tip)}</div></div>${prs}
    <div class="card"><b>Wie hast du dich gefühlt?</b><div class="row" id="feel" style="margin-top:8px">${[1, 2, 3, 4, 5].map(n => `<button class="btn s ${w.feel === n ? 'b' : ''}" data-feel="${n}">${['Schlecht', 'Mäßig', 'Okay', 'Gut', 'Stark'][n - 1]}</button>`).join('')}</div></div>
    <div class="card"><table class="t">${items}</table>${w.note ? `<p class="sm mut">${esc(w.note)}</p>` : ''}</div>
    ${fresh ? '<button class="btn p full" data-close>Fertig</button>' : '<button class="btn d full" id="delW">Workout löschen</button>'}`, sh => {
    sh.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.feel) { w.feel = +b.dataset.feel; mark(monthKey(w.start)); $$('[data-feel]', sh).forEach(x => x.classList.toggle('b', x === b)); }
      if (b.id === 'delW') confirmSheet('Workout löschen?', w.name + ' vom ' + fmtDL(w.start) + ' wird endgültig gelöscht.', 'Löschen', () => { S.workouts = S.workouts.filter(x => x.id !== w.id); S.deleted.push(w.id); mark('meta', monthKey(w.start)); renderView(); toast('Workout gelöscht'); });
    };
  });
}
/* Pausen-Timer */
function unlockAudio() { try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} }
function beep() {
  try { if (!ac) return; [0, 0.25, 0.5].forEach(d => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.value = 0.2; o.connect(g); g.connect(ac.destination); o.start(ac.currentTime + d); o.stop(ac.currentTime + d + 0.15); }); } catch (e) {}
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
}
function startRest(sec) { S.active.rest = {end: Date.now() + sec * 1000, dur: sec}; restNotified = false; tick(); }
function stopRest() { if (S.active) S.active.rest = null; $('#rest').classList.remove('on', 'done'); }
$('#rest').addEventListener('click', e => {
  const b = e.target.closest('button[data-rest]'); if (!b || !S.active || !S.active.rest) return;
  const d = +b.dataset.rest; if (!d) { stopRest(); mark('active'); return; }
  S.active.rest.end += d * 1000; S.active.rest.dur = Math.max(1, S.active.rest.dur + d); restNotified = false; mark('active'); tick();
});
function tick() {
  const a = S.active; if (!a) return;
  $('#wClock').textContent = fmtClock((Date.now() - a.start) / 1000);
  const r = a.rest, el = $('#rest');
  if (!r) { el.classList.remove('on', 'done'); return; }
  const left = (r.end - Date.now()) / 1000;
  el.classList.add('on');
  if (left > 0) { el.classList.remove('done'); $('#restT').textContent = fmtClock(left); $('#restBar').style.width = Math.max(0, 100 - left / r.dur * 100) + '%'; }
  else {
    el.classList.add('done'); $('#restT').textContent = 'Los!'; $('#restBar').style.width = '100%';
    if (!restNotified) { restNotified = true; beep(); }
    if (left < -8) { a.rest = null; el.classList.remove('on', 'done'); }
  }
}

/* ---------- Übungs-Info ---------- */
function openInfo(id) {
  const ex = EX(id), h = exHistory(id), best = h.reduce((m, x) => Math.max(m, x.best), 0), last = h[h.length - 1];
  const yt = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(ex.n + ' Ausführung');
  openSheet(`${sheetHead(esc(ex.n))}<div class="mut" style="margin-top:-6px">${esc(ex.de || '')}</div>
    <div class="card" style="margin-top:10px">${mm(ex)}<div class="legend" style="justify-content:center"><span><i style="background:var(--red);height:10px;width:10px;border-radius:2px"></i>Hauptmuskel: ${esc(ex.p.map(g => LM.GROUPS[g]?.de).join(', '))}</span>${ex.s.length ? `<span><i style="background:var(--red);opacity:.38;height:10px;width:10px;border-radius:2px"></i>Mitbeteiligt: ${esc(ex.s.map(g => LM.GROUPS[g]?.de).join(', '))}</span>` : ''}</div>
      <div class="row xs mut" style="justify-content:space-around;margin-top:4px"><span>Vorne</span><span>Hinten</span></div></div>
    ${ex.steps && ex.steps.length ? `<div class="card"><h3>Ausführung</h3><ol class="steps">${ex.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>` : ''}
    ${ex.tips && ex.tips.length ? `<div class="card"><h3>Tipps</h3><ul class="steps">${ex.tips.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
    ${h.length ? `<div class="kpis"><div class="kpi"><div class="n">${ex.t === 'r' ? fmt(best, 0) : fmt(best, 1)}</div><div class="k">${ex.t === 'r' ? 'Beste Wdh' : 'Bestes 1RM (kg)'}</div></div><div class="kpi"><div class="n">${h.length}</div><div class="k">Einheiten</div></div><div class="kpi"><div class="n">${last.top ? (ex.t === 'r' ? last.top.reps : fmt(last.top.kg) + '×' + last.top.reps) : '–'}</div><div class="k">Letzter Topsatz</div></div></div>` : ''}
    <a class="btn full" href="${yt}" target="_blank" rel="noopener">Video zur Ausführung auf YouTube suchen</a>`);
}

/* ---------- Übungsliste ---------- */
function renderExList() {
  const q = $('#exSearch').value.trim().toLowerCase();
  const list = allEx().filter(e => !q || (e.n + ' ' + (e.de || '') + ' ' + e.p.map(g => LM.GROUPS[g]?.de).join(' ')).toLowerCase().includes(q));
  const byG = {};
  list.forEach(e => (byG[e.p[0] || 'abs'] = byG[e.p[0] || 'abs'] || []).push(e));
  $('#exList').innerHTML = Object.keys(LM.GROUPS).filter(g => byG[g]).map(g => `<div class="xs mut" style="padding:12px 4px 2px;font-weight:600">${esc(LM.GROUPS[g].de)}</div>` +
    byG[g].sort((a, b) => a.n.localeCompare(b.n)).map(e => { const b = bestE1(e.id); return `<button class="exl" data-info="${esc(e.id)}"><span class="thumb">${mm(e, 'thumb')}</span><span><b>${esc(e.n)}</b><br><span class="xs mut">${esc(e.de || '')}</span></span>${b && e.t !== 'r' ? `<span class="chip b">1RM ${fmt(b, 0)}</span>` : '<span></span>'}</button>`; }).join('')).join('') || '<div class="empty">Keine Übung gefunden.</div>';
}
$('#exSearch').addEventListener('input', renderExList);
$('#exList').addEventListener('click', e => { const b = e.target.closest('[data-info]'); if (b) openInfo(b.dataset.info); });
$('#newEx').onclick = () => {
  const gs = Object.entries(LM.GROUPS);
  openSheet(`${sheetHead('Eigene Übung')}
    <label class="l" for="nxN">Name</label><input class="f" id="nxN" placeholder="z. B. Cable Fly (Low to High)">
    <label class="l" for="nxT">Art</label><select class="f" id="nxT"><option value="w">Mit Gewicht</option><option value="bw">Körpergewicht + Zusatzgewicht</option><option value="r">Nur Wiederholungen</option></select>
    <label class="l" for="nxP">Hauptmuskel</label><select class="f" id="nxP">${gs.map(([k, g]) => `<option value="${k}">${esc(g.de)}</option>`).join('')}</select>
    <label class="l">Mitbeteiligte Muskeln</label><div class="grid2">${gs.map(([k, g]) => `<label class="row sm" style="gap:8px"><input type="checkbox" value="${k}" class="nxS" style="width:20px;height:20px">${esc(g.de)}</label>`).join('')}</div>
    <label class="l" for="nxD">Ausführung (eine Zeile pro Schritt)</label><textarea class="f" id="nxD" rows="4"></textarea>
    <button class="btn p full" id="nxSave" style="margin-top:12px">Speichern</button>`, sh => {
    $('#nxSave', sh).onclick = () => {
      const n = $('#nxN', sh).value.trim(); if (!n) { toast('Bitte einen Namen eingeben'); return; }
      const p = $('#nxP', sh).value;
      S.customEx.push({id: 'c_' + uid(), n, de: 'Eigene Übung', t: $('#nxT', sh).value, p: [p], s: $$('.nxS:checked', sh).map(x => x.value).filter(x => x !== p), steps: $('#nxD', sh).value.split('\n').map(x => x.trim()).filter(Boolean), tips: []});
      buildEx(); mark('meta'); closeSheet(); renderExList(); toast('Übung angelegt');
    };
  });
};

/* ---------- Verlauf ---------- */
function renderHist() {
  const ws = [...S.workouts].reverse();
  const wk = S.workouts.filter(w => w.start >= weekStart(Date.now())).length;
  const last10 = ws.slice(0, 10).filter(w => w.score !== undefined);
  const avg = last10.length ? Math.round(last10.reduce((a, w) => a + w.score, 0) / last10.length) : null;
  $('#histStats').innerHTML = `<div class="kpis"><div class="kpi"><div class="n">${S.workouts.length}</div><div class="k">Trainings gesamt</div></div><div class="kpi"><div class="n">${wk}/4</div><div class="k">Diese Woche</div></div><div class="kpi"><div class="n">${avg ?? '–'}</div><div class="k">Ø Bewertung (10)</div></div></div>${S.workouts.length ? '<button class="btn b full" id="sumBtn" style="margin-bottom:6px">Zusammenfassung ansehen</button>' : ''}`;
  if (!ws.length) { $('#histList').innerHTML = '<div class="card empty">Noch keine Workouts. Starte unter Training dein erstes.</div><button class="btn full" id="backup">Daten aus der alten App übernehmen</button><button class="btn g full" id="pwBtn">Passwort ändern</button>'; return; }
  let html = '', curM = '';
  ws.forEach(w => {
    const m = new Date(w.start).toLocaleDateString('de-DE', {month: 'long', year: 'numeric'});
    if (m !== curM) { html += `<h3 style="margin:16px 0 8px">${esc(m)}</h3>`; curM = m; }
    const sets = w.items.reduce((a, it) => a + it.sets.length, 0);
    html += `<button class="card" style="width:100%;text-align:left;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center" data-w="${esc(w.id)}">
      <span><b>${esc(w.name)}</b><br><span class="xs mut">${fmtDL(w.start)} · ${Math.round(((w.end || w.start) - w.start) / 60000)} Min. · ${sets} Sätze · ${fmt(vol(w) / 1000, 2)} t</span></span>
      ${w.score !== undefined ? `<span class="num" style="font-size:28px;color:${scoreCol(w.score)}">${w.score}</span>` : ''}</button>`;
  });
  const lb = S.settings.lastBackup, old = !lb || Date.now() - lb > 7 * DAY;
  $('#histList').innerHTML = html + (old ? `<div class="card" style="background:var(--yelbg);border-color:transparent"><b>Sicherung empfohlen</b><div class="sm">${lb ? 'Letzte Sicherung ' + ago(lb) + '.' : 'Du hast noch keine Sicherung gespeichert.'} Deine Daten liegen nur auf diesem Handy.</div><button class="btn p s" id="backup" style="margin-top:8px">Jetzt sichern</button></div>` : '<button class="btn g full" id="backup">Daten sichern oder übertragen</button>') + '<button class="btn g full" id="pwBtn">Passwort ändern</button>';
}
function openBackup() {
  const data = JSON.stringify({v: 1, templates: S.templates, customEx: S.customEx, workouts: S.workouts, weights: S.weights, measures: S.measures, settings: S.settings});
  openSheet(`${sheetHead('Daten sichern')}<p class="sm">Deine Daten liegen verschlüsselt nur auf diesem Handy. Die Sicherungsdatei ist nicht verschlüsselt, bewahre sie also gut auf. Speichere regelmäßig eine Sicherung als Datei, zum Beispiel einmal pro Woche, damit nichts verloren geht, wenn du den Browser-Speicher löschst oder ein neues Handy bekommst.</p>
    <button class="btn p full" id="bkFile">Sicherung als Datei speichern</button><label class="btn full" for="bkPick" style="margin:8px 0 14px">Sicherungsdatei laden</label><input type="file" id="bkPick" accept=".json,application/json" hidden>
    <textarea class="f" id="bkOut" rows="4" readonly>${esc(data)}</textarea><button class="btn b full" id="bkCopy" style="margin-top:8px">Sicherung kopieren</button>
    <label class="l" for="bkIn">Sicherung einfügen</label><textarea class="f" id="bkIn" rows="4" placeholder="Kopierte Sicherung hier einfügen"></textarea>
    <button class="btn full" id="bkLoad" style="margin-top:8px">Sicherung laden (ersetzt die aktuellen Daten)</button>`, sh => {
    sh.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'bkCopy') { try { await navigator.clipboard.writeText(data); toast('Kopiert'); } catch (er) { const t = $('#bkOut', sh); t.select(); toast('Text markiert: jetzt kopieren'); } }
      if (b.id === 'bkLoad') {
        let d; try { d = JSON.parse($('#bkIn', sh).value); } catch (er) { toast('Das ist keine gültige Sicherung'); return; }
        if (!d || !Array.isArray(d.workouts)) { toast('Das ist keine gültige Sicherung'); return; }
        const months = new Set([...S.workouts, ...d.workouts].map(w => monthKey(w.start)));
        S.templates = d.templates || S.templates; S.customEx = d.customEx || []; S.workouts = d.workouts; S.weights = d.weights || []; S.measures = d.measures || []; S.settings = d.settings || S.settings; S.deleted = [];
        normalize(); mark('meta', 'body', ...months); closeSheet(); renderView(); toast('Sicherung geladen');
      }
      if (b.id === 'bkFile') {
        const url = URL.createObjectURL(new Blob([data], {type: 'application/json'}));
        const l = document.createElement('a'); l.href = url; l.download = 'training-sicherung-' + dayStr() + '.json';
        document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
        S.settings.lastBackup = Date.now(); mark('meta'); toast('Sicherung gespeichert (Ordner Downloads)');
      }
    };
    $('#bkPick', sh).onchange = async e => { const f = e.target.files[0]; if (!f) return; $('#bkIn', sh).value = await f.text(); $('#bkLoad', sh).click(); };
  });
}
$('#histStats').addEventListener('click', e => { if (e.target.closest('#sumBtn')) openSummary('all'); });
const durMin = w => w.end ? (w.end - w.start) / 60000 : 0;
const scoreOf = w => w.score !== undefined ? w.score : rate(w).total;
function prCounts() {
  const best = {}, out = new Map();
  for (const w of S.workouts) {
    let n = 0; const bw = w.bw || bodyW(w.start);
    for (const it of w.items) {
      const ex = EX(it.ex), cur = it.sets.reduce((m, s) => Math.max(m, setMetric(ex, s, bw)), 0);
      if (!cur) continue;
      if (best[it.ex] !== undefined && cur > best[it.ex] * 1.001) n++;
      best[it.ex] = Math.max(best[it.ex] || 0, cur);
    }
    out.set(w.id, n);
  }
  return out;
}
function strengthIndex(from) {
  const used = [...new Set(S.workouts.flatMap(w => w.items.map(i => i.ex)))];
  const hist = used.map(id => exHistory(id)).filter(h => h.length && h[0].best > 0);
  if (!hist.length) return [];
  const pts = [];
  for (let ws = weekStart(Math.max(from, S.workouts[0].start)); ws <= Date.now(); ws += 7 * DAY) {
    const we = ws + 7 * DAY; let sum = 0, n = 0;
    hist.forEach(h => { const l = h.filter(x => x.t < we); if (l.length) { sum += l[l.length - 1].best / h[0].best; n++; } });
    if (n) pts.push([ws, sum / n * 100]);
  }
  return pts;
}
function openSummary(per) {
  const from = per === 'all' ? 0 : Date.now() - (per === '90' ? 90 : 30) * DAY;
  const ws = S.workouts.filter(w => w.start >= from);
  const seg = `<div class="seg" id="sumSeg" style="margin-bottom:12px">${[['all', 'Gesamt'], ['90', '90 Tage'], ['30', '30 Tage']].map(([k, l]) => `<button data-per="${k}" class="${k === per ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  if (!ws.length) return openSheet(`${sheetHead('Zusammenfassung')}${seg}<div class="card empty">Keine Trainings in diesem Zeitraum.</div>`, bindSum);
  const prs = prCounts(), prIn = ws.reduce((x, w) => x + (prs.get(w.id) || 0), 0);
  const totMin = ws.reduce((x, w) => x + durMin(w), 0), totVol = ws.reduce((x, w) => x + vol(w), 0), totSets = ws.reduce((x, w) => x + w.items.reduce((y, it) => y + it.sets.length, 0), 0);
  const avgScore = Math.round(ws.reduce((x, w) => x + scoreOf(w), 0) / ws.length);
  const top = (f) => ws.reduce((b, w) => (f(w) > f(b) ? w : b), ws[0]);
  const longest = top(durMin), bestW = top(scoreOf), heavy = top(vol), mostPr = top(w => prs.get(w.id) || 0);
  const byMonth = {}; ws.forEach(w => { const k = new Date(w.start).toLocaleDateString('de-DE', {month: 'long', year: 'numeric'}); byMonth[k] = (byMonth[k] || 0) + (prs.get(w.id) || 0); });
  const prMonth = Object.entries(byMonth).sort((x, y) => y[1] - x[1])[0];
  const byWeek = {}; ws.forEach(w => { const k = weekStart(w.start); byWeek[k] = (byWeek[k] || 0) + 1; });
  const bestWeek = Object.entries(byWeek).sort((x, y) => y[1] - x[1] || y[0] - x[0])[0];
  const wkKeys = Object.keys(byWeek).map(Number).sort((x, y) => x - y); let streak = 0, run = 0, prev = null;
  wkKeys.forEach(k => { run = prev !== null && Math.round((k - prev) / (7 * DAY)) === 1 ? run + 1 : 1; streak = Math.max(streak, run); prev = k; });
  const setsBy = {}; ws.forEach(w => w.items.forEach(it => setsBy[it.ex] = (setsBy[it.ex] || 0) + it.sets.length));
  const fav = Object.entries(setsBy).sort((x, y) => y[1] - x[1])[0];
  const gains = Object.keys(setsBy).map(id => { const h = exHistory(id); const inP = h.filter(x => x.t >= from); if (h.length < 2 || !inP.length) return null; const base = from ? (h.filter(x => x.t < from).pop() || inP[0]) : h[0]; const last = h[h.length - 1]; if (!base.best || last === base) return null; return {id, pct: (last.best / base.best - 1) * 100, a: base.best, b: last.best}; })
    .filter(Boolean).sort((x, y) => y.pct - x.pct).slice(0, 3);
  const wl = [...S.weights].sort((x, y) => x.t - y.t).filter(x => x.t >= from);
  const rec = (label, w, val) => `<button class="card" data-w="${esc(w.id)}" style="width:100%;text-align:left;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;padding:12px 14px;margin-bottom:8px">
      <span><span class="xs mut">${label}</span><br><b>${esc(w.name)}</b> <span class="xs mut">· ${fmtDL(w.start)}</span></span><span class="num" style="font-size:20px;white-space:nowrap;color:var(--red)">${val}</span></button>`;
  const idx = strengthIndex(from), lastIdx = idx.length ? idx[idx.length - 1][1] : 100, firstIdx = idx.length ? idx[0][1] : 100;
  openSheet(`${sheetHead('Zusammenfassung')}${seg}
    <div class="kpis"><div class="kpi"><div class="n">${ws.length}</div><div class="k">Trainings</div></div><div class="kpi"><div class="n">${fmt(totMin / 60, 1)} h</div><div class="k">Trainingszeit</div></div><div class="kpi"><div class="n">${fmt(totVol / 1000, 1)} t</div><div class="k">Bewegtes Gewicht</div></div>
      <div class="kpi"><div class="n">${totSets}</div><div class="k">Sätze</div></div><div class="kpi"><div class="n">${avgScore}</div><div class="k">Ø Bewertung</div></div><div class="kpi"><div class="n">${prIn}</div><div class="k">Rekorde (PRs)</div></div></div>
    <div class="card"><h3>Fortschritt</h3><p class="xs mut" style="margin:2px 0 6px">Kraft-Index: Durchschnitt deines geschätzten 1RM über alle Übungen, Start = 100.</p>
      ${idx.length >= 2 ? `<div class="fig t" id="sumFig"></div><p class="sm" style="margin:8px 0 0">${lastIdx >= firstIdx ? 'Plus' : 'Minus'} <b>${fmt(Math.abs(lastIdx - firstIdx), 1)} Punkte</b> im Zeitraum. Aktuell <b>${fmt(lastIdx, 0)}</b>, also ${lastIdx >= 100 ? fmt(lastIdx - 100, 0) + ' % stärker' : fmt(100 - lastIdx, 0) + ' % schwächer'} als zu Beginn.</p>` : '<div class="empty">Ab zwei Trainingswochen erscheint hier dein Fortschritt.</div>'}</div>
    <h3 style="margin:14px 0 8px">Bestleistungen</h3>
    ${rec('Bestes Training (Bewertung)', bestW, scoreOf(bestW) + ' Pkt.')}
    ${rec('Intensivstes Training (meistes bewegtes Gewicht)', heavy, fmt(vol(heavy) / 1000, 2) + ' t')}
    ${rec('Längstes Training', longest, Math.round(durMin(longest)) + ' Min.')}
    ${(prs.get(mostPr.id) || 0) ? rec('Meiste Rekorde in einem Training', mostPr, (prs.get(mostPr.id)) + ' PRs') : ''}
    <div class="card"><table class="t"><tbody>
      ${prMonth && prMonth[1] ? `<tr><td>Meiste Rekorde</td><td class="n">${esc(prMonth[0])} · ${prMonth[1]} PRs</td></tr>` : ''}
      <tr><td>Aktivste Woche</td><td class="n">ab ${fmtD(+bestWeek[0])} · ${bestWeek[1]} Trainings</td></tr>
      <tr><td>Längste Serie</td><td class="n">${streak} ${streak === 1 ? 'Woche' : 'Wochen'} in Folge</td></tr>
      <tr><td>Lieblingsübung</td><td class="n">${esc(EX(fav[0]).n)} · ${fav[1]} Sätze</td></tr>
      ${wl.length >= 2 ? `<tr><td>Körpergewicht</td><td class="n">${wl[wl.length - 1].kg - wl[0].kg > 0 ? '+' : ''}${fmt(wl[wl.length - 1].kg - wl[0].kg, 1)} kg</td></tr>` : ''}
    </tbody></table></div>
    ${gains.length ? `<h3 style="margin:14px 0 8px">Größte Fortschritte</h3><div class="card"><table class="t"><tbody>${gains.map(g => { const r = EX(g.id).t === 'r'; return `<tr><td>${esc(EX(g.id).n)}</td><td class="n">${fmt(g.a, r ? 0 : 1)} → ${fmt(g.b, r ? 0 : 1)}${r ? ' Wdh' : ' kg'}</td><td class="n" style="color:${g.pct >= 0 ? 'var(--grn)' : 'var(--red)'}">${g.pct >= 0 ? '+' : ''}${fmt(g.pct, 0)} %</td></tr>`; }).join('')}</tbody></table><p class="xs mut">Geschätztes 1RM, bei reinen Wiederholungsübungen die besten Wiederholungen.</p></div>` : ''}`, sh => {
    bindSum(sh);
    if (idx.length >= 2) chart($('#sumFig', sh), {label: 'Kraft-Index', hline: 100, series: [{pts: idx, c: 'var(--red)', dots: idx.length <= 16, area: 100}], yFmt: v => fmt(v, 0)});
  });
}
function bindSum(sh) {
  sh.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.per) return openSummary(b.dataset.per);
    if (b.dataset.w) { const w = S.workouts.find(x => x.id === b.dataset.w); if (w) showResult(w, rate(w), false); }
  };
}
function openPw() {
  openSheet(`${sheetHead('Passwort ändern')}<p class="sm mut">Angemeldet als ${esc(LMAuth.user())}</p>
    <label class="l" for="pw0">Aktuelles Passwort</label><input class="f" id="pw0" type="password" autocomplete="current-password">
    <label class="l" for="pw1">Neues Passwort (mindestens 6 Zeichen)</label><input class="f" id="pw1" type="password" autocomplete="new-password">
    <label class="l" for="pw2">Neues Passwort wiederholen</label><input class="f" id="pw2" type="password" autocomplete="new-password">
    <button class="btn p full" id="pwSave" style="margin-top:12px">Passwort ändern</button>`, sh => {
    $('#pwSave', sh).onclick = async () => {
      const o = $('#pw0', sh).value, n = $('#pw1', sh).value;
      if (n.length < 6) return toast('Das neue Passwort braucht mindestens 6 Zeichen');
      if (n !== $('#pw2', sh).value) return toast('Die neuen Passwörter stimmen nicht überein');
      $('#pwSave', sh).disabled = true;
      const err = await LMAuth.changePassword(o, n, JSON.stringify(S));
      if (err) { $('#pwSave', sh).disabled = false; return toast(err); }
      closeSheet(); toast('Passwort geändert');
    };
  });
}
$('#histList').addEventListener('click', e => { if (e.target.closest('#pwBtn')) return openPw(); if (e.target.closest('#backup')) return openBackup(); const b = e.target.closest('[data-w]'); if (!b) return; const w = S.workouts.find(x => x.id === b.dataset.w); if (w) showResult(w, rate(w), false); });

/* ---------- Fortschritt ---------- */
let prog = 'sk', skSel = 'chest', exSel = null;
$('#progSeg').addEventListener('click', e => { const b = e.target.closest('button[data-p]'); if (!b) return; prog = b.dataset.p; $$('#progSeg button').forEach(x => x.classList.toggle('on', x === b)); renderProg(); });
function renderProg() {
  const el = $('#progBody');
  if (prog === 'sk') {
    const ses = groupSessions();
    const order = Object.keys(LM.GROUPS).sort((a, b) => (ses[b] ? 1 : 0) - (ses[a] ? 1 : 0));
    if (!LM.GROUPS[skSel]) skSel = 'chest';
    el.innerHTML = `<div class="card"><h2>Superkompensation: ${esc(LM.GROUPS[skSel].de)}</h2><div class="fig" id="skFig"></div>
      <div class="legend"><span><i style="background:var(--red)"></i>Leistungsfähigkeit</span><span><i style="background:var(--grn);height:10px;opacity:.5"></i>Superkompensation: ideal für das nächste Training</span><span><i style="background:var(--blue);height:8px;width:8px;border-radius:50%"></i>Training (Sätze)</span></div>
      ${ses[skSel] ? '' : '<p class="sm mut">Für diesen Muskel gibt es noch kein Training. Die Kurve erscheint nach dem ersten Workout.</p>'}</div>
      <h3 style="margin:14px 0 8px">Erholungsstatus</h3><div class="rec">${order.map(g => { const st = skStatus(g, ses[g]); return `<button class="${g === skSel ? 'on' : ''}" data-g="${g}"><b>${esc(LM.GROUPS[g].de)}</b><span class="st chip ${st.c}" style="white-space:normal">${esc(st.txt)}</span></button>`; }).join('')}</div>
      <p class="xs mut" style="margin-top:12px">Vereinfachtes Modell: Nach dem Training sinkt die Leistungsfähigkeit, steigt nach ${LM.GROUPS[skSel].R} h wieder auf das Ausgangsniveau und erreicht nach etwa ${LM.GROUPS[skSel].P} h ihren Höhepunkt über dem alten Niveau. Mehr Sätze bedeuten eine tiefere Ermüdung und einen größeren Effekt. Die echten Zeiten hängen von Schlaf, Ernährung und Trainingserfahrung ab.</p>`;
    $('.rec', el).onclick = e => { const b = e.target.closest('button[data-g]'); if (b) { skSel = b.dataset.g; renderProg(); } };
    const s = ses[skSel] || [], now = Date.now(), x0 = now - 10 * DAY, x1 = now + 4 * DAY, pts = [], bands = [];
    let inB = null;
    for (let t = x0; t <= x1; t += 2 * HOUR) { const v = 100 + skVal(skSel, s, t); pts.push([t, v]); if (v > 100.3 && inB === null) inB = t; if (v <= 100.3 && inB !== null) { bands.push({x0: inB, x1: t, c: 'var(--grnbg)'}); inB = null; } }
    if (inB !== null) bands.push({x0: inB, x1: x1, c: 'var(--grnbg)'});
    bands.push({x0: now, x1: x1, c: 'var(--card2)', o: 0.6});
    chart($('#skFig'), {label: 'Superkompensation ' + LM.GROUPS[skSel].de, xMin: x0, xMax: x1, yMin: Math.min(55, ...pts.map(p => p[1]) ) - 2, yMax: Math.max(112, ...pts.map(p => p[1])) + 2, hline: 100, yFmt: v => fmt(v, 0) + ' %', bands,
      vlines: [{x: now, label: 'Jetzt', c: 'var(--ink)', dash: '3 3'}], series: [{pts, c: 'var(--red)', w: 2.5}],
      marks: s.filter(q => q.t >= x0).map(q => ({x: q.t, y: 100 + skVal(skSel, s, q.t + 1), c: 'var(--blue)', label: fmt(q.n, 1) + ' S.'}))});
  }
  if (prog === 'ex') {
    const used = [...new Set(S.workouts.flatMap(w => w.items.map(i => i.ex)))];
    if (!exSel || !EXMAP[exSel]) exSel = used[0] || 'incline_db_press';
    const opts = [...used.map(id => EX(id)), ...allEx().filter(e => !used.includes(e.id))];
    const ex = EX(exSel), h = exHistory(exSel), r = ex.t === 'r';
    const first = h[0], last = h[h.length - 1], best = h.reduce((m, x) => Math.max(m, x.best), 0);
    el.innerHTML = `<select class="f" id="exSel" style="margin-bottom:12px">${opts.map(e => `<option value="${esc(e.id)}" ${e.id === exSel ? 'selected' : ''}>${esc(e.n)}${used.includes(e.id) ? '' : ' (keine Daten)'}</option>`).join('')}</select>
      ${h.length ? `<div class="kpis"><div class="kpi"><div class="n">${fmt(last.best, r ? 0 : 1)}</div><div class="k">${r ? 'Wdh zuletzt' : 'Akt. 1RM (kg)'}</div></div><div class="kpi"><div class="n">${fmt(best, r ? 0 : 1)}</div><div class="k">Bestwert</div></div><div class="kpi"><div class="n" style="color:${last.best >= first.best ? 'var(--grn)' : 'var(--red)'}">${last.best >= first.best ? '+' : ''}${first.best ? fmt((last.best / first.best - 1) * 100, 0) : 0} %</div><div class="k">Seit Start</div></div></div>
      <div class="card"><h3>${r ? 'Beste Wiederholungen' : 'Geschätztes 1RM und Topsatz'}</h3><div class="fig" id="exFig"></div>
      <div class="legend"><span><i style="background:var(--red)"></i>${r ? 'Wiederholungen' : 'Geschätztes 1RM'}</span>${r ? '' : '<span><i style="background:var(--blue)"></i>Gewicht im Topsatz</span>'}</div></div>
      <div class="card"><table class="t"><thead><tr><th>Datum</th><th class="n">Sätze</th><th class="n">${r ? 'Beste' : '1RM'}</th></tr></thead><tbody>${[...h].reverse().slice(0, 12).map(x => `<tr><td>${fmtDL(x.t)}</td><td class="n">${x.sets.map(s => r ? s.reps : fmt(s.kg) + '×' + s.reps).join(', ')}</td><td class="n">${fmt(x.best, r ? 0 : 1)}</td></tr>`).join('')}</tbody></table>
      <p class="xs mut">1RM geschätzt mit der Epley-Formel: Gewicht × (1 + Wdh / 30).${ex.t === 'bw' ? ' Bei Körpergewichtsübungen inklusive deines eingetragenen Körpergewichts.' : ''}</p></div>`
      : '<div class="card empty">Für diese Übung gibt es noch keine Einträge.</div>'}`;
    $('#exSel').onchange = e => { exSel = e.target.value; renderProg(); };
    if (h.length) chart($('#exFig'), {label: 'Verlauf ' + ex.n, series: [{pts: h.map(x => [x.t, x.best]), c: 'var(--red)', dots: true}, ...(r ? [] : [{pts: h.filter(x => x.top).map(x => [x.t, x.top.kg]), c: 'var(--blue)', dots: true, w: 2, dash: '5 4'}])], yFmt: v => fmt(v, 0)});
  }
  if (prog === 'vol') {
    const since = Date.now() - 7 * DAY, cnt = {};
    S.workouts.filter(w => w.start >= since).forEach(w => w.items.forEach(it => { const ex = EX(it.ex); ex.p.forEach(g => cnt[g] = (cnt[g] || 0) + it.sets.length); ex.s.forEach(g => cnt[g] = (cnt[g] || 0) + it.sets.length * 0.5); }));
    const mx = 20;
    const weeks = []; const ws0 = weekStart(Date.now());
    for (let i = 11; i >= 0; i--) { const a = ws0 - i * 7 * DAY, b = a + 7 * DAY; const l = S.workouts.filter(w => w.start >= a && w.start < b); weeks.push([a, l.reduce((x, w) => x + vol(w), 0) / 1000, l.length]); }
    el.innerHTML = `<div class="card bars"><h2>Sätze pro Muskel, letzte 7 Tage</h2><p class="xs mut" style="margin-top:-4px">Grüner Bereich: 8–15 harte Sätze pro Woche. Mitbeteiligte Muskeln zählen halb.</p>
      ${Object.keys(LM.GROUPS).map(g => { const v = cnt[g] || 0; const c = v >= 8 && v <= 15 ? 'var(--grn)' : v > 15 ? 'var(--yel)' : 'var(--red)'; return `<div class="br"><span>${esc(LM.GROUPS[g].de)}</span><span class="tr"><span class="zone" style="left:${8 / mx * 100}%;width:${7 / mx * 100}%"></span><i style="width:${Math.min(100, v / mx * 100)}%;background:${c};opacity:.85"></i></span><span class="v">${fmt(v, 1)}</span></div>`; }).join('')}</div>
      <div class="card"><h2>Volumen pro Woche</h2><div class="fig t" id="volFig"></div><div class="legend"><span><i style="background:var(--blue)"></i>Gewicht × Wiederholungen in Tonnen</span></div>
      <div class="row xs mut" style="margin-top:6px">${weeks.slice(-4).map(w => `<span class="chip">${fmtD(w[0])}: ${w[2]} Trainings</span>`).join('')}</div></div>`;
    chart($('#volFig'), {label: 'Wochenvolumen', yMin: 0, series: [{pts: weeks.map(w => [w[0], w[1]]), c: 'var(--blue)', dots: true, area: 0}], yFmt: v => fmt(v, 1) + ' t'});
  }
  if (prog === 'calc') {
    el.innerHTML = `<div class="card"><h2>1RM-Rechner</h2><div class="grid2"><div><label class="l" for="cKg">Gewicht (kg)</label><input class="f" id="cKg" inputmode="decimal" value="60"></div><div><label class="l" for="cR">Wiederholungen</label><input class="f" id="cR" inputmode="numeric" value="8"></div></div>
      <div id="cOut" style="margin-top:14px"></div></div>`;
    const upd = () => {
      const kg = num($('#cKg').value), r = Math.round(num($('#cR').value));
      if (!kg || r < 1) { $('#cOut').innerHTML = '<p class="mut">Gewicht und Wiederholungen eingeben.</p>'; return; }
      const ep = e1(kg, r), br = r < 37 ? kg * 36 / (37 - r) : ep, lo = kg * r ** 0.1, avg = r === 1 ? kg : (ep + br + lo) / 3;
      const rows = [100, 95, 90, 85, 80, 75, 70, 65, 60, 50].map(p => `<tr><td>${p} %</td><td class="n">${fmt(avg * p / 100, 1)} kg</td><td class="n">${p === 100 ? 1 : Math.max(1, Math.round(30 * (100 / p - 1)))}</td><td>${p >= 90 ? 'Maximalkraft' : p >= 75 ? 'Kraft und Muskelaufbau' : p >= 65 ? 'Muskelaufbau' : 'Technik, Aufwärmen'}</td></tr>`).join('');
      $('#cOut').innerHTML = `<div class="row"><div><div class="xs mut">Geschätztes 1RM</div><div class="num" style="font-size:52px;line-height:1;color:var(--red)">${fmt(avg, 1)} kg</div></div>
        <div class="xs mut">Epley ${fmt(ep, 1)} · Brzycki ${fmt(br, 1)} · Lombardi ${fmt(lo, 1)}</div></div>
        <table class="t" style="margin-top:12px"><thead><tr><th>% 1RM</th><th class="n">Gewicht</th><th class="n">Wdh ca.</th><th>Bereich</th></tr></thead><tbody>${rows}</tbody></table>
        <p class="xs mut">Am genauesten bei 2–10 Wiederholungen. Ein echter 1RM-Test ist für Muskelaufbau nicht nötig.</p>`;
    };
    $('#cKg').oninput = upd; $('#cR').oninput = upd; upd();
  }
}

/* ---------- Körper ---------- */
let bodyTab = 'w', mSel = 'waist';
$('#bodySeg').addEventListener('click', e => { const b = e.target.closest('button[data-b]'); if (!b) return; bodyTab = b.dataset.b; $$('#bodySeg button').forEach(x => x.classList.toggle('on', x === b)); renderBody(); });
function delta(a, b, unit) { if (a === undefined || b === undefined) return '–'; const d = a - b; return `<span style="color:${d <= 0 ? 'var(--ink)' : 'var(--ink)'}">${d > 0 ? '+' : ''}${fmt(d, 1)} ${unit}</span>`; }
function renderBody() {
  const el = $('#bodyBody');
  if (bodyTab === 'w') {
    const l = [...S.weights].sort((a, b) => a.t - b.t), last = l[l.length - 1], first = l[0];
    const m30 = l.filter(w => w.t <= Date.now() - 30 * DAY).pop() || first;
    el.innerHTML = `<div class="card"><h2>Gewicht eintragen</h2><div class="grid2"><div><label class="l" for="wD">Datum</label><input class="f" type="date" id="wD" value="${dayStr()}"></div><div><label class="l" for="wK">Gewicht (kg)</label><input class="f" id="wK" inputmode="decimal" placeholder="${last ? fmt(last.kg) : '75'}"></div></div>
      <button class="btn p full" id="wSave" style="margin-top:12px">Speichern</button><p class="xs mut">Am besten morgens nach dem Aufstehen wiegen, immer unter gleichen Bedingungen.</p></div>
      ${l.length ? `<div class="kpis"><div class="kpi"><div class="n">${fmt(last.kg)} kg</div><div class="k">Aktuell</div></div><div class="kpi"><div class="n">${delta(last.kg, m30.kg, 'kg')}</div><div class="k">30 Tage</div></div><div class="kpi"><div class="n">${delta(last.kg, first.kg, 'kg')}</div><div class="k">Seit Start</div></div></div>
      <div class="card"><h3>Verlauf</h3><div class="fig" id="wFig"></div><div class="legend"><span><i style="background:var(--blue)"></i>Gewicht</span><span><i style="background:var(--red)"></i>Durchschnitt der letzten 7 Einträge</span></div></div>
      <div class="card"><table class="t"><tbody>${[...l].reverse().slice(0, 30).map(w => `<tr><td>${fmtDL(w.t)}</td><td class="n">${fmt(w.kg)} kg</td><td class="n"><button class="btn s g" data-dw="${esc(w.id)}" aria-label="Eintrag löschen">Löschen</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="card empty">Noch keine Einträge. Trag oben dein Gewicht ein.</div>'}`;
    $('#wSave').onclick = () => {
      const kg = num($('#wK').value), d = $('#wD').value; if (!kg || !d) { toast('Bitte Gewicht eingeben'); return; }
      const t = parseDay(d); S.weights = S.weights.filter(w => dayStr(new Date(w.t)) !== d); S.weights.push({id: uid(), t, kg}); mark('body'); renderBody(); toast('Gewicht gespeichert');
    };
    el.onclick = e => { const b = e.target.closest('[data-dw]'); if (b) { S.weights = S.weights.filter(w => w.id !== b.dataset.dw); mark('body'); renderBody(); } };
    if (l.length) { const avg = l.map((w, i) => { const s = l.slice(Math.max(0, i - 6), i + 1); return [w.t, s.reduce((a, x) => a + x.kg, 0) / s.length]; });
      chart($('#wFig'), {label: 'Gewichtsverlauf', series: [{pts: l.map(w => [w.t, w.kg]), c: 'var(--blue)', dots: true, w: 1.5}, {pts: avg, c: 'var(--red)', w: 3}], yFmt: v => fmt(v, 1)}); }
  } else {
    const l = [...S.measures].sort((a, b) => a.t - b.t), last = l[l.length - 1], first = l[0], prev = l[l.length - 2];
    const meta = LM.MEASURES.find(m => m.k === mSel) || LM.MEASURES[0], unit = k => (LM.MEASURES.find(m => m.k === k).unit || 'cm');
    const ser = l.filter(x => x.v[mSel] !== undefined).map(x => [x.t, x.v[mSel]]);
    el.innerHTML = `<div class="card"><h2>Umfänge messen</h2><label class="l" for="mD">Datum</label><input class="f" type="date" id="mD" value="${dayStr()}">
      <div class="grid2">${LM.MEASURES.map(m => `<div><label class="l" for="m_${m.k}">${esc(m.de)} (${m.unit || 'cm'})</label><input class="f" id="m_${m.k}" inputmode="decimal" placeholder="${last && last.v[m.k] !== undefined ? fmt(last.v[m.k]) : ''}"></div>`).join('')}</div>
      <button class="btn p full" id="mSave" style="margin-top:12px">Speichern</button><p class="xs mut">Leere Felder werden nicht gespeichert. Maßband locker anlegen, morgens messen, Arme angespannt an der dicksten Stelle.</p></div>
      ${l.length ? `<div class="card"><table class="t"><thead><tr><th>Maß</th><th class="n">Aktuell</th><th class="n">Zuletzt</th><th class="n">Seit Start</th></tr></thead><tbody>${LM.MEASURES.map(m => { const cur = [...l].reverse().find(x => x.v[m.k] !== undefined); const hist = l.filter(x => x.v[m.k] !== undefined); if (!cur) return ''; const p2 = hist[hist.length - 2], f = hist[0]; return `<tr><td>${esc(m.de)}</td><td class="n">${fmt(cur.v[m.k])} ${unit(m.k)}</td><td class="n">${p2 ? delta(cur.v[m.k], p2.v[m.k], '') : '–'}</td><td class="n">${hist.length > 1 ? delta(cur.v[m.k], f.v[m.k], '') : '–'}</td></tr>`; }).join('')}</tbody></table></div>
      <div class="card"><div class="row"><h3 class="grow">Verlauf</h3><select class="f" id="mSel" style="width:auto">${LM.MEASURES.map(m => `<option value="${m.k}" ${m.k === mSel ? 'selected' : ''}>${esc(m.de)}</option>`).join('')}</select></div>
      ${ser.length ? '<div class="fig t" id="mFig"></div>' : `<div class="empty">Noch keine Werte für ${esc(meta.de)}.</div>`}</div>
      <div class="card"><h3>Messungen</h3><table class="t"><tbody>${[...l].reverse().map(x => `<tr><td>${fmtDL(x.t)}</td><td class="sm mut">${Object.keys(x.v).length} Werte</td><td class="n"><button class="btn s g" data-dm="${esc(x.id)}">Löschen</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="card empty">Noch keine Messungen.</div>'}`;
    $('#mSave').onclick = () => {
      const v = {}; LM.MEASURES.forEach(m => { const x = $('#m_' + m.k).value; if (has(x)) v[m.k] = num(x); });
      if (!Object.keys(v).length) { toast('Mindestens ein Maß eintragen'); return; }
      const d = $('#mD').value; const t = parseDay(d); const ex = S.measures.find(x => dayStr(new Date(x.t)) === d);
      if (ex) Object.assign(ex.v, v); else S.measures.push({id: uid(), t, v});
      mark('body'); renderBody(); toast('Maße gespeichert');
    };
    const ms = $('#mSel'); if (ms) ms.onchange = e => { mSel = e.target.value; renderBody(); };
    el.onclick = e => { const b = e.target.closest('[data-dm]'); if (b) confirmSheet('Messung löschen?', 'Alle Werte dieses Tages werden gelöscht.', 'Löschen', () => { S.measures = S.measures.filter(x => x.id !== b.dataset.dm); mark('body'); renderBody(); }); };
    if (ser.length) chart($('#mFig'), {label: 'Verlauf ' + meta.de, series: [{pts: ser, c: 'var(--red)', dots: true}], yFmt: v => fmt(v, 1)});
  }
}

/* ---------- Design und Einstellungen ---------- */
const SKINS = [
  {id: 'aegaeis', n: 'Ägäis', d: 'Frisch und sportlich, Blau und Weiß wie Santorini (Standard)', c: ['#f4f7fb', '#0d5eaf', '#f0b228']},
  {id: 'marmor', n: 'Marmor & Gold', d: 'Hell und edel, wie ein Tempel in Olympia', c: ['#f7f6f3', '#8f6a14', '#1b1b1e']},
  {id: 'bronze', n: 'Bronze & Patina', d: 'Dunkel, wie eine antike Bronzestatue bei Nacht', c: ['#101413', '#c98f4e', '#5fb9a3']},
  {id: 'vase', n: 'Amphora', d: 'Terrakotta und Schwarz, das bisherige Design', c: ['#f4f2ee', '#b4501f', '#16110e']}
];
function applySkin(id) { if (!SKINS.some(s => s.id === id)) id = 'aegaeis'; document.documentElement.dataset.skin = id; try { localStorage.setItem('lm_skin', id); } catch (e) {} }
function openSettings() {
  const cur = document.documentElement.dataset.skin;
  const extra = (window.LM_SETTINGS_EXTRA || []).map((x, i) => `<button class="btn full" data-x="${i}" style="margin-bottom:8px">${esc(x.label)}</button>`).join('');
  openSheet(`${sheetHead('Einstellungen')}<h3 style="margin:4px 0 10px">Design</h3>
    ${SKINS.map(s => `<button class="skin ${s.id === cur ? 'on' : ''}" data-skin="${s.id}"><span class="sw" aria-hidden="true">${s.c.map(c => `<i style="background:${c}"></i>`).join('')}</span><span><b>${esc(s.n)}</b><br><span class="xs mut">${esc(s.d)}</span></span><span class="chip ${s.id === cur ? 'g' : ''}">${s.id === cur ? 'Aktiv' : 'Wählen'}</span></button>`).join('')}
    <h3 style="margin:16px 0 10px">Daten und Sicherheit</h3>${window.LM_SETTINGS_INFO ? `<p class="sm mut" style="margin-top:-4px">${esc(window.LM_SETTINGS_INFO())}</p>` : ''}${extra}<button class="btn full" id="setBackup">Daten sichern oder übertragen</button>`, sh => {
    sh.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.skin) { applySkin(b.dataset.skin); S.settings.skin = b.dataset.skin; mark('meta'); renderView(); openSettings(); toast('Design: ' + SKINS.find(s => s.id === b.dataset.skin).n); }
      if (b.dataset.x !== undefined) { closeSheet(); window.LM_SETTINGS_EXTRA[+b.dataset.x].fn(); }
      if (b.id === 'setBackup') openBackup();
    };
  });
}
$('#gear').onclick = openSettings;

/* ---------- Start ---------- */
$('#emb').innerHTML = LM.EMBLEM;
$('#work').addEventListener('click', unlockAudio);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
window.addEventListener('pagehide', saveLocal);
setSync('busy');
window.LM_SETTINGS_EXTRA = [{label: 'App jetzt sperren', fn: () => LMAuth.lock()}, {label: 'Passwort ändern', fn: openPw}];
window.LM_SETTINGS_INFO = () => LMAuth.until() ? 'Angemeldet bis ' + new Date(LMAuth.until()).toLocaleTimeString('de-DE', {hour: '2-digit', minute: '2-digit'}) + ' Uhr. Danach fragt die App wieder nach Benutzername und Passwort.' : '';
LMAuth.start(initStore);
}
