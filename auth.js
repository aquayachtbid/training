/* Anmeldung, Sperre nach 3 Fehlversuchen und Verschlüsselung der Daten (AES-GCM, Schlüssel aus dem Passwort per PBKDF2) */
{
const K_ACC = 'lm_acc', K_DATA = 'lm_data_enc', K_LOCK = 'lm_lock', K_PLAIN = 'lm_train_v1';
const MAX_FAILS = 3, LOCK_MS = 24 * 3600e3, SESSION_MS = 60 * 60e3, ITER = 250000;
/* Sitzung: Nach der Anmeldung bleibt man 1 Stunde angemeldet, auch wenn die App geschlossen wird.
   Gespeichert wird nur der Schlüssel als nicht auslesbares CryptoKey-Objekt in IndexedDB, nie das Passwort. */
const IDB = 'lm_auth', STORE = 's';
let sessUntil = 0;
function idb() { return new Promise((res, rej) => { const r = indexedDB.open(IDB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function sessGet() { try { const db = await idb(); return await new Promise(res => { const g = db.transaction(STORE).objectStore(STORE).get('session'); g.onsuccess = () => res(g.result || null); g.onerror = () => res(null); }); } catch (e) { return null; } }
async function sessPut(v) { try { const db = await idb(); await new Promise(res => { const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put(v, 'session'); tx.oncomplete = res; tx.onerror = res; tx.onabort = res; }); } catch (e) {} }
async function sessClear() { sessUntil = 0; try { const db = await idb(); await new Promise(res => { const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).delete('session'); tx.oncomplete = res; tx.onerror = res; tx.onabort = res; }); } catch (e) {} }
async function sessStart(k, salt) { sessUntil = Date.now() + SESSION_MS; await sessPut({key: k, until: sessUntil, salt}); }
const te = new TextEncoder(), td = new TextDecoder();
const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const put = (k, v) => localStorage.setItem(k, v);
const del = k => { try { localStorage.removeItem(k); } catch (e) {} };
const b64 = buf => { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

let key = null;
async function derive(pw, salt) {
  const base = await crypto.subtle.importKey('raw', te.encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256'}, base, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
}
async function enc(k, text) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({name: 'AES-GCM', iv}, k, te.encode(text)); return {iv: b64(iv), ct: b64(ct)}; }
async function decr(k, box) { const pt = await crypto.subtle.decrypt({name: 'AES-GCM', iv: unb64(box.iv)}, k, unb64(box.ct)); return td.decode(pt); }
const acc = () => { try { return JSON.parse(get(K_ACC)); } catch (e) { return null; } };
const lockState = () => { try { return JSON.parse(get(K_LOCK)) || {fails: 0, until: 0}; } catch (e) { return {fails: 0, until: 0}; } };

/* Oberfläche */
const css = document.createElement('style');
css.textContent = `#auth{position:fixed;inset:0;z-index:100;background:var(--bg);overflow-y:auto;display:flex;align-items:flex-start;justify-content:center;padding:calc(env(safe-area-inset-top) + 40px) 20px 40px}
#auth .box{width:100%;max-width:420px}#auth .emb{width:72px;height:72px;margin-bottom:14px}#auth .wm{font-family:var(--disp);font-weight:var(--dispw);letter-spacing:.18em;color:var(--red);font-size:14px;margin-bottom:4px}#auth .gr{color:var(--mut);font-size:13px;font-style:italic;margin:2px 0 12px}#auth .mq{height:10px;background:var(--red);-webkit-mask:var(--meander) repeat-x 0 0/20px 10px;mask:var(--meander) repeat-x 0 0/20px 10px;opacity:.85;margin:18px 0 6px}
#auth h1{font-size:38px;margin-bottom:6px}#auth .err{color:var(--red);font-weight:600;min-height:24px;margin:10px 0 0}#auth .lock{background:var(--redbg);color:var(--red);border-radius:12px;padding:14px;margin-top:14px;font-weight:600}
#auth .lnk{background:none;border:0;color:var(--blue);font-weight:600;padding:12px 0;min-height:44px}`;
document.head.appendChild(css);
const root = document.createElement('div'); root.id = 'auth'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
document.body.appendChild(root);
const head = (t, sub) => `<div class="emb" aria-hidden="true">${(window.LM && LM.EMBLEM) || ''}</div><div class="wm">HERAKLES</div><h1>${t}</h1><div class="gr">ἆθλοι, die Arbeiten des Herakles. Daher kommt das Wort Athlet.</div><p class="mut" style="margin:0 0 8px">${sub}</p><div class="mq" aria-hidden="true"></div>`;
const $a = s => root.querySelector(s);
let onOpen = null, tickT = null;

function fmtUntil(t) { return new Date(t).toLocaleString('de-DE', {weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'}) + ' Uhr'; }
function fmtLeft(ms) { const h = Math.floor(ms / 3600e3), m = Math.floor(ms % 3600e3 / 60e3), s = Math.floor(ms % 60e3 / 1000); return h + ' h ' + String(m).padStart(2, '0') + ' min ' + String(s).padStart(2, '0') + ' s'; }

function showCreate() {
  root.innerHTML = `<form class="box" id="aF" autocomplete="off">${head('Konto anlegen', 'Lege Benutzername und Passwort für diese App fest. Deine Trainingsdaten werden damit auf dem Handy verschlüsselt.')}
    <label class="l" for="aU">Benutzername</label><input class="f" id="aU" autocomplete="username" autocapitalize="none" required minlength="3">
    <label class="l" for="aP">Passwort (mindestens 6 Zeichen)</label><input class="f" id="aP" type="password" autocomplete="new-password" required minlength="6">
    <label class="l" for="aP2">Passwort wiederholen</label><input class="f" id="aP2" type="password" autocomplete="new-password" required>
    <div class="card" style="margin-top:14px;background:var(--yelbg);border-color:transparent"><b>Wichtig</b><div class="sm">Schreib dir das Passwort auf. Ohne Passwort kommt niemand mehr an die Daten, auch du nicht. Nach 3 falschen Versuchen ist die App 24 Stunden gesperrt.</div></div>
    <p class="err" id="aE" aria-live="polite"></p><button class="btn p full" id="aB">Konto anlegen</button></form>`;
  $a('#aF').onsubmit = async e => {
    e.preventDefault();
    const u = $a('#aU').value.trim(), p = $a('#aP').value, p2 = $a('#aP2').value;
    if (u.length < 3) return $a('#aE').textContent = 'Der Benutzername braucht mindestens 3 Zeichen.';
    if (p.length < 6) return $a('#aE').textContent = 'Das Passwort braucht mindestens 6 Zeichen.';
    if (p !== p2) return $a('#aE').textContent = 'Die Passwörter stimmen nicht überein.';
    $a('#aB').disabled = true; $a('#aB').textContent = 'Wird eingerichtet…';
    try {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const k = await derive(p, salt);
      const plain = get(K_PLAIN);
      if (plain) { put(K_DATA, JSON.stringify(await enc(k, plain))); }
      put(K_ACC, JSON.stringify({v: 1, user: u, salt: b64(salt), check: await enc(k, 'lm-ok')}));
      del(K_PLAIN); del(K_LOCK);
      key = k; await sessStart(k, b64(salt)); open(plain ? JSON.parse(plain) : null);
    } catch (er) { $a('#aB').disabled = false; $a('#aB').textContent = 'Konto anlegen'; $a('#aE').textContent = 'Das hat nicht geklappt. Bitte die App in Chrome über https öffnen.'; }
  };
}

function showLogin(msg) {
  const a = acc(), ls = lockState(), locked = ls.until > Date.now();
  root.innerHTML = `<form class="box" id="aF">${head('Anmelden', 'Gib Benutzername und Passwort ein.')}
    <label class="l" for="aU">Benutzername</label><input class="f" id="aU" autocomplete="username" autocapitalize="none" ${locked ? 'disabled' : ''}>
    <label class="l" for="aP">Passwort</label><input class="f" id="aP" type="password" autocomplete="current-password" ${locked ? 'disabled' : ''}>
    ${locked ? `<div class="lock" id="aL">Zu viele falsche Versuche. Gesperrt bis ${esc(fmtUntil(ls.until))}.<br><span id="aT"></span></div>` : ''}
    <p class="err" id="aE" aria-live="polite">${esc(msg || '')}</p>
    <button class="btn p full" id="aB" ${locked ? 'disabled' : ''}>Anmelden</button>
    <button type="button" class="lnk" id="aForgot">Passwort vergessen?</button></form>`;
  clearInterval(tickT);
  if (locked) { const up = () => { const left = lockState().until - Date.now(); if (left <= 0) { clearInterval(tickT); showLogin(''); } else $a('#aT').textContent = 'Noch ' + fmtLeft(left); }; up(); tickT = setInterval(up, 1000); }
  else setTimeout(() => $a('#aU') && $a('#aU').focus(), 50);
  $a('#aForgot').onclick = showForgot;
  $a('#aF').onsubmit = async e => {
    e.preventDefault();
    if (lockState().until > Date.now()) return showLogin('');
    const u = $a('#aU').value.trim(), p = $a('#aP').value;
    if (!u || !p) return $a('#aE').textContent = 'Bitte Benutzername und Passwort eingeben.';
    $a('#aB').disabled = true; $a('#aB').textContent = 'Prüfe…';
    let ok = false, k = null;
    try { k = await derive(p, unb64(a.salt)); ok = u.toLowerCase() === String(a.user).toLowerCase() && (await decr(k, a.check)) === 'lm-ok'; } catch (er) { ok = false; }
    if (!ok) {
      const st = lockState(); st.fails = (st.fails || 0) + 1;
      if (st.fails >= MAX_FAILS) { st.until = Date.now() + LOCK_MS; st.fails = 0; }
      put(K_LOCK, JSON.stringify(st));
      return showLogin(st.until > Date.now() ? '' : 'Benutzername oder Passwort falsch. Noch ' + (MAX_FAILS - st.fails) + (MAX_FAILS - st.fails === 1 ? ' Versuch.' : ' Versuche.'));
    }
    del(K_LOCK); key = k;
    let data = null;
    try { const box = get(K_DATA); if (box) data = JSON.parse(await decr(k, JSON.parse(box))); }
    catch (er) { return showLogin('Die gespeicherten Daten konnten nicht entschlüsselt werden.'); }
    await sessStart(k, a.salt);
    open(data);
  };
}

function showForgot() {
  clearInterval(tickT);
  root.innerHTML = `<div class="box">${head('Passwort vergessen', 'Deine Daten sind mit dem Passwort verschlüsselt. Ohne Passwort lassen sie sich nicht wiederherstellen.')}
    <div class="card"><b>Was du tun kannst</b><div class="sm">Du kannst die App zurücksetzen. Dabei werden alle Daten auf diesem Handy gelöscht. Danach legst du ein neues Konto an und lädst, falls vorhanden, deine letzte Sicherungsdatei unter Verlauf → Daten sichern.</div></div>
    <label class="l" for="aC">Zum Bestätigen LÖSCHEN eingeben</label><input class="f" id="aC" autocapitalize="characters">
    <p class="err" id="aE"></p><button class="btn d full" id="aR">App zurücksetzen und alle Daten löschen</button>
    <button type="button" class="lnk" id="aBack">Zurück zur Anmeldung</button></div>`;
  $a('#aBack').onclick = () => showLogin('');
  $a('#aR').onclick = () => {
    if ($a('#aC').value.trim().toUpperCase() !== 'LÖSCHEN') { $a('#aE').textContent = 'Bitte LÖSCHEN eingeben.'; return; }
    [K_ACC, K_DATA, K_LOCK, K_PLAIN].forEach(del); sessClear().then(() => { try { indexedDB.deleteDatabase(IDB); } catch (e) {} location.reload(); });
  };
}

async function resume() {
  const a = acc();
  if (!a) return showCreate();
  root.innerHTML = '<div class="box"><p class="mut">Lädt…</p></div>';
  const se = await sessGet();
  if (se && se.key && se.until > Date.now() && se.until - Date.now() <= SESSION_MS + 60e3 && se.salt === a.salt && !(lockState().until > Date.now())) {
    try {
      if ((await decr(se.key, a.check)) !== 'lm-ok') throw 0;
      const box = get(K_DATA); const data = box ? JSON.parse(await decr(se.key, JSON.parse(box))) : null;
      key = se.key; sessUntil = se.until; return open(data);
    } catch (e) { /* ungültige Sitzung: neu anmelden */ }
  }
  await sessClear();
  showLogin('');
}
function open(data) {
  clearInterval(tickT);
  root.remove();
  document.body.style.overflow = '';
  window.LMAuth.data = data;
  if (onOpen) onOpen();
}

/* Schnittstelle für die App */
let q = Promise.resolve();
window.LMAuth = {
  data: null,
  start(cb) { onOpen = cb; document.body.style.overflow = 'hidden'; if (!window.crypto || !crypto.subtle) { root.innerHTML = `<div class="box">${head('Nicht unterstützt', 'Bitte öffne die App über https in Chrome oder Samsung Internet.')}</div>`; return; } resume(); },
  until() { return sessUntil; },
  save(json) { if (!key) return Promise.resolve(); q = q.then(async () => put(K_DATA, JSON.stringify(await enc(key, json)))); return q; },
  user() { const a = acc(); return a ? a.user : ''; },
  async changePassword(oldPw, newPw, json) {
    const a = acc();
    const k0 = await derive(oldPw, unb64(a.salt));
    try { if ((await decr(k0, a.check)) !== 'lm-ok') throw 0; } catch (e) { return 'Das aktuelle Passwort ist falsch.'; }
    const salt = crypto.getRandomValues(new Uint8Array(16)), k = await derive(newPw, salt);
    put(K_DATA, JSON.stringify(await enc(k, json)));
    put(K_ACC, JSON.stringify({v: 1, user: a.user, salt: b64(salt), check: await enc(k, 'lm-ok')}));
    key = k; await sessPut({key: k, until: sessUntil, salt: b64(salt)}); return '';
  },
  async lock() { await q.catch(() => {}); await sessClear(); location.reload(); }
};
/* Nach Ablauf der Stunde abmelden: beim Zurückkehren in die App und laufend während sie offen ist. Gespeicherte Daten bleiben erhalten. */
function expireCheck() { if (key && sessUntil && Date.now() >= sessUntil) window.LMAuth.lock(); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) expireCheck(); });
setInterval(expireCheck, 15000);
}
