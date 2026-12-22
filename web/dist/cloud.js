// OstavDesk cloud: company accounts and data sync with the server (Supabase RPC functions desk_*).
// The app keeps working from the local copy; changes are pushed record by record and pulled every few seconds.
(function () {
  'use strict';

  const URL_BASE = window.OSTAV_API_URL ?? 'https://jfbnlorupiexserzcevk.supabase.co/rest/v1/rpc/';
  const KEY = 'sb_publishable_7Ca348yk_-AJab_XOYxrOg_B5baA8ol';
  const LISTS = { orders: 'order', clients: 'client', teams: 'team', people: 'person', equipment: 'equipment', items: 'item' };
  const KINDS = Object.fromEntries(Object.entries(LISTS).map(([list, kind]) => [kind, list]));
  const POLL_MS = 15000;

  const store = {
    get(key) { try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; } },
    set(key, value) { try { value == null ? localStorage.removeItem(key) : localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } },
  };

  class CloudError extends Error { constructor(message, code) { super(message); this.code = code; } }

  async function rpc(name, args = {}) {
    let response;
    try {
      response = await fetch(URL_BASE + name, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
    } catch {
      throw new CloudError('Brak połączenia z serwerem. Sprawdź internet.', 'OFFLINE');
    }
    const text = await response.text();
    let body = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = text; }
    if (!response.ok) {
      const code = body?.message ?? 'ERROR';
      if (response.status === 404 || code === 'PGRST202') throw new CloudError('Serwer OstavDesk nie jest jeszcze uruchomiony (brak funkcji w bazie).', 'SETUP');
      throw new CloudError(body?.hint || 'Błąd serwera. Spróbuj ponownie.', code);
    }
    if (body && typeof body === 'object' && body.error) throw new CloudError(body.error, 'AUTH');
    return body;
  }

  // ---------- Session ----------
  const session = () => store.get('ostav-session');
  const token = () => session()?.token;
  function remember(result) { store.set('ostav-session', { token: result.token, user: result.user }); return result; }

  // ---------- Records ----------
  const isPhoto = (v) => v && typeof v === 'object' && 'name' in v && ('blob' in v || 'pid' in v || 'id' in v) && Object.keys(v).every((k) => ['name', 'blob', 'pid', 'id'].includes(k));
  const replacer = (key, value) => {
    if (typeof Blob !== 'undefined' && value instanceof Blob) return undefined;
    if (isPhoto(value)) return { name: value.name, id: value.id };
    return value;
  };
  const json = (value) => JSON.stringify(value, replacer);
  function toRecords(state) {
    const map = new Map();
    for (const [list, kind] of Object.entries(LISTS)) for (const item of state[list] ?? []) map.set(`${kind}:${item.id}`, { kind, key: String(item.id), data: item });
    map.set('doc:settings', { kind: 'doc', key: 'settings', data: state.settings });
    map.set('doc:stock', { kind: 'doc', key: 'stock', data: state.stock });
    map.set('doc:moves', { kind: 'doc', key: 'moves', data: { list: state.moves } });
    map.set('doc:audit', { kind: 'doc', key: 'audit', data: { list: state.audit } });
    map.set('doc:meta', { kind: 'doc', key: 'meta', data: { nextNumber: state.nextNumber, version: state.version, company: state.company ?? '' } });
    return map;
  }
  function applyRecord(state, r) {
    if (r.kind === 'doc') {
      if (r.deleted || !r.data) return;
      if (r.key === 'settings') state.settings = r.data;
      else if (r.key === 'stock') state.stock = r.data;
      else if (r.key === 'moves') state.moves = r.data.list ?? [];
      else if (r.key === 'audit') state.audit = r.data.list ?? [];
      else if (r.key === 'meta') { state.nextNumber = Math.max(state.nextNumber ?? 1, r.data.nextNumber ?? 1); state.company = r.data.company ?? state.company; }
      return;
    }
    const list = KINDS[r.kind];
    if (!list) return;
    state[list] ??= [];
    const index = state[list].findIndex((x) => String(x.id) === r.key);
    if (r.deleted) { if (index >= 0) state[list].splice(index, 1); return; }
    // keep photos already cached on this device
    if (index >= 0 && list === 'orders') keepBlobs(state[list][index], r.data);
    if (index >= 0) state[list][index] = r.data; else if (list === 'orders') state[list].unshift(r.data); else state[list].push(r.data);
  }
  function keepBlobs(local, remote) {
    const cache = new Map();
    for (const p of photosOf(local)) if (p.id && p.blob) cache.set(p.id, p.blob);
    for (const p of photosOf(remote)) if (p.id && cache.has(p.id)) p.blob = cache.get(p.id);
  }
  function photosOf(order) {
    return [...(order?.photos ?? []), ...(order?.report?.before ?? []), ...(order?.report?.after ?? [])];
  }

  // ---------- Sync engine ----------
  let repo = null, companyId = '', rev = 0, synced = new Map(), timer = 0, pushing = null, pushAgain = false, listeners = new Set(), status = 'ok', stopped = false;
  const setStatus = (s) => { if (status !== s) { status = s; listeners.forEach((f) => f({ type: 'status', status })); } };
  const metaKey = () => `cloud-meta:${companyId}`;
  async function saveMeta() { await repo.put(metaKey(), { rev, synced: [...synced] }); }

  async function start(repository, onEvent) {
    repo = repository;
    listeners.add(onEvent);
    stopped = false;
    const s = session();
    if (!s?.token) throw new CloudError('Zaloguj się.', 'SESSION');
    const user = await rpc('desk_me', { p_token: s.token }).catch((e) => { if (e.code === 'OFFLINE') return s.user; throw e; });
    remember({ token: s.token, user });
    companyId = user.company.id;
    repo.configure({ mode: 'cloud', key: `company:${companyId}`, onCommit: () => schedulePush() });
    const cached = await repo.get(repo.key);
    const meta = await repo.get(metaKey());
    if (cached && meta) {
      rev = meta.rev; synced = new Map(meta.synced);
      if (user.role === 'crew') {
        // Send edits made offline first; only then reload, because newly assigned orders need a full load.
        await push();
        if (status === 'ok') await fullLoad().catch((e) => { if (e.code !== 'OFFLINE') throw e; });
      } else pull().catch(() => {});
    } else {
      await fullLoad();
    }
    schedulePush();
    loop();
    return user;
  }
  async function fullLoad() {
    const data = await rpc('desk_load', { p_token: token() });
    const state = window.Ostav.emptyState(data.user.company.name);
    for (const r of data.records) applyRecord(state, r);
    const local = await repo.get(repo.key);
    if (local) for (const o of local.orders ?? []) { const remote = state.orders.find((x) => x.id === o.id); if (remote) keepBlobs(o, remote); }
    await repo.put(repo.key, state);
    rev = data.rev;
    synced = new Map([...toRecords(state)].map(([k, r]) => [k, json(r.data)]));
    await saveMeta();
  }
  function loop() {
    clearTimeout(timer);
    if (stopped) return;
    timer = setTimeout(async () => { if (!document.hidden) { await pull().catch(() => {}); } loop(); }, POLL_MS);
  }
  async function pull() {
    if (!token() || stopped) return;
    let result;
    try { result = await rpc('desk_changes', { p_token: token(), p_since: rev }); }
    catch (e) { handleError(e); return; }
    setStatus(pushing || pending() ? 'saving' : 'ok');
    if (!result.records.length) { rev = Math.max(rev, result.rev); return; }
    const current = toRecords(await repo.get(repo.key));
    const incoming = result.records.filter((r) => {
      const k = `${r.kind}:${r.key}`;
      const local = current.get(k);
      const localChanged = local ? json(local.data) !== synced.get(k) : synced.has(k);
      return !localChanged; // local edits not yet sent win; they are pushed next
    });
    if (incoming.length) {
      await repo.write((state) => { for (const r of incoming) applyRecord(state, r); }).catch(() => {});
      for (const r of incoming) { const k = `${r.kind}:${r.key}`; if (r.deleted) synced.delete(k); else synced.set(k, json(r.data)); }
      listeners.forEach((f) => f({ type: 'remote', count: incoming.length }));
    }
    rev = Math.max(rev, result.rev);
    await saveMeta();
  }
  function pending() { return pushAgain; }
  function schedulePush() {
    if (pushing) { pushAgain = true; return; }
    pushing = push().finally(() => { pushing = null; if (pushAgain) { pushAgain = false; schedulePush(); } });
  }
  async function uploadPhotos() {
    const state = await repo.get(repo.key);
    const todo = state.orders.flatMap(photosOf).filter((p) => p.blob && !p.id);
    if (!todo.length) return;
    const ids = new Map();
    for (const p of todo) {
      p.pid ??= crypto.randomUUID();
      const base64 = await blobToBase64(p.blob);
      ids.set(p.pid, await rpc('desk_photo_put', { p_token: token(), p_name: p.name, p_base64: base64 }));
    }
    await repo.write((s) => {
      for (const p of s.orders.flatMap(photosOf)) {
        if (!p.id && p.blob) {
          // match by pid when present, otherwise by name and size of the stored blob
          const hit = todo.find((t) => (p.pid && t.pid === p.pid) || (!p.pid && t.name === p.name && t.blob.size === p.blob.size));
          if (hit && ids.has(hit.pid)) p.id = ids.get(hit.pid);
        }
      }
    });
  }
  async function push() {
    if (!token() || stopped) return;
    setStatus('saving');
    try {
      await uploadPhotos();
      const current = toRecords(await repo.get(repo.key));
      const changes = [];
      for (const [k, r] of current) { const s = json(r.data); if (synced.get(k) !== s) changes.push({ kind: r.kind, key: r.key, data: JSON.parse(s), _k: k, _s: s }); }
      for (const k of synced.keys()) if (!current.has(k)) { const [kind, ...rest] = k.split(':'); changes.push({ kind, key: rest.join(':'), deleted: true, _k: k }); }
      for (let i = 0; i < changes.length; i += 300) {
        const chunk = changes.slice(i, i + 300);
        const result = await rpc('desk_save', { p_token: token(), p_changes: chunk.map(({ _k, _s, ...c }) => c) });
        for (const c of chunk) { if (c.deleted) synced.delete(c._k); else synced.set(c._k, c._s); }
        if (result.adjusted?.length) {
          await repo.write((state) => { for (const r of result.adjusted) applyRecord(state, r); });
          for (const r of result.adjusted) synced.set(`${r.kind}:${r.key}`, json(r.data));
          listeners.forEach((f) => f({ type: 'remote', count: result.adjusted.length }));
        }
      }
      await saveMeta();
      setStatus('ok');
    } catch (e) {
      handleError(e);
      if (e.code === 'FORBIDDEN') {
        // the server refused: restore the server version on this device
        listeners.forEach((f) => f({ type: 'error', message: e.message }));
        await fullLoad().catch(() => {});
        listeners.forEach((f) => f({ type: 'remote', count: 1 }));
      } else if (e.code === 'OFFLINE') {
        setTimeout(() => schedulePush(), 20000);
      }
    }
  }
  function handleError(e) {
    if (['SESSION', 'INACTIVE', 'BLOCKED'].includes(e.code)) { stop(); if (e.code !== 'BLOCKED') store.set('ostav-session', null); listeners.forEach((f) => f({ type: 'logout', message: e.message })); return; }
    setStatus(e.code === 'OFFLINE' ? 'offline' : 'error');
  }
  function stop() { stopped = true; clearTimeout(timer); }

  // ---------- Photos ----------
  function blobToBase64(blob) {
    return new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result).split(',')[1]); r.onerror = () => reject(r.error); r.readAsDataURL(blob); });
  }
  const photoCache = new Map();
  async function photoUrl(id) {
    if (!photoCache.has(id)) {
      photoCache.set(id, rpc('desk_photo_get', { p_token: token(), p_id: id }).then((b64) => {
        const bin = atob(String(b64).replace(/\s+/g, ''));
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' }));
      }).catch((e) => { photoCache.delete(id); throw e; }));
    }
    return photoCache.get(id);
  }

  // ---------- Platform owner ----------
  const ownerToken = () => store.get('ostav-owner')?.token;
  async function ownerCall(name, args = {}) {
    try { return await rpc(name, { p_token: ownerToken() ?? '', ...args }); }
    catch (e) { if (e.code === 'SESSION') store.set('ostav-owner', null); throw e; }
  }

  // ---------- Accounts ----------
  const api = {
    CloudError, rpc, session, token, status: () => status, start, stop, pull, push: schedulePush, photoUrl, toRecords,
    ownerSession: () => store.get('ostav-owner'),
    async ownerLogin(login, password) { const r = await rpc('desk_owner_login', { p_login: login, p_password: password }); store.set('ostav-owner', r); return r; },
    async ownerSetup(code, name, login, password) { const r = await rpc('desk_owner_setup', { p_code: code, p_name: name, p_login: login, p_password: password }); store.set('ostav-owner', r); return r; },
    async ownerLogout() { const t = ownerToken(); store.set('ostav-owner', null); if (t) await rpc('desk_owner_logout', { p_token: t }).catch(() => {}); },
    ownerOverview: () => ownerCall('desk_owner_overview'),
    ownerCompany: (id, blocked, reason, quota) => ownerCall('desk_owner_company', { p_company: id, p_blocked: blocked, p_reason: reason, p_quota: quota }),
    ownerPassword: (oldPass, newPass) => ownerCall('desk_owner_password', { p_old: oldPass, p_new: newPass }),
    async register(fields) { return remember(await rpc('desk_register', { p_company: fields.company, p_name: fields.name, p_login: fields.login, p_password: fields.password })); },
    async login(login, password) { return remember(await rpc('desk_login', { p_login: login, p_password: password })); },
    async logout() { stop(); const t = token(); store.set('ostav-session', null); if (t) await rpc('desk_logout', { p_token: t }).catch(() => {}); },
    async recover(login, code, password) { return remember(await rpc('desk_recover', { p_login: login, p_code: code, p_new: password })); },
    inviteInfo: (invite) => rpc('desk_invite_info', { p_invite: invite }),
    async acceptInvite(invite, login, password) { return remember(await rpc('desk_accept_invite', { p_invite: invite, p_login: login, p_password: password })); },
    users: () => rpc('desk_users', { p_token: token() }),
    invite: (name, role, personId) => rpc('desk_invite', { p_token: token(), p_name: name, p_role: role, p_person: personId ?? '' }),
    cancelInvite: (id) => rpc('desk_invite_cancel', { p_token: token(), p_id: id }),
    updateUser: (id, role, active, personId) => rpc('desk_user_update', { p_token: token(), p_user: id, p_role: role, p_active: active, p_person: personId ?? '' }),
    resetLink: (id) => rpc('desk_reset_link', { p_token: token(), p_user: id }),
    newRecovery: () => rpc('desk_new_recovery', { p_token: token() }),
    changePassword: (oldPass, newPass) => rpc('desk_change_password', { p_token: token(), p_old: oldPass, p_new: newPass }),
  };
  window.OstavCloud = api;
})();
