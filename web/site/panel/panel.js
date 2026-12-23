// OstavDesk managers' panel (website only): companies, their access, and the managers themselves.
(function () {
  'use strict';
  const { rpc } = window.OstavCloud;
  const DB_LIMIT_MB = 500; // Supabase free plan, shared with the game
  const app = document.querySelector('#app'), modal = document.querySelector('#modal'), toast = document.querySelector('#toast');
  const paths = {
    crown: '<path d="m3 7 4.5 4L12 4l4.500 7L21 7l-2 12H5L3 7Z"/>', building: '<path d="M5 21V5l8-2v18m0-12 6 2v10M3 21h18M8 8h2m-2 4h2m-2 4h2"/>',
    people: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.5-4 3-6 6.500-6s6 2 6.500 6M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.500c2 .8 3.200 2.700 3.500 5.500"/>',
    orders: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9zM9 11h6m-6 4h4"/>', db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.700 3.600 3 8 3s8-1.300 8-3V5M4 12c0 1.700 3.600 3 8 3s8-1.300 8-3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9m-4 4 3 3m-6 0 2 2"/>', out: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.900-3M4 4v4h4m-4 5a8 8 0 0 0 14.900 3M20 20v-4h-4"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    edit: '<path d="m4 20 1-5L16 4l4 4L9 19l-5 1Z"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', check: '<path d="m5 12 5 5 9-10"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 7 9-7"/>', copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h9"/>',
  };
  const icon = (n, size = 17) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[n]}</svg>`;
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const nf = (n, d = 0) => new Intl.NumberFormat('pl-PL', { maximumFractionDigits: d }).format(n || 0);
  const stamp = (v) => new Intl.DateTimeFormat('pl-PL', { timeZone: 'Europe/Warsaw', dateStyle: 'short', timeStyle: 'short' }).format(new Date(v));
  const day = (v) => new Intl.DateTimeFormat('pl-PL', { timeZone: 'Europe/Warsaw', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(v));
  const avatar = (name, tone = 'blue') => `<span class="avatar ${tone}">${esc(String(name).trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase())}</span>`;
  const button = (label, act, ico = '', cls = '', attrs = '') => `<button type="button" class="btn ${cls}" data-act="${act}" aria-label="${esc(label)}" ${attrs}>${ico ? icon(ico) : ''}<span>${label}</span></button>`;
  const field = (label, name, type = 'text', value = '', attrs = '') => { const html = `<input name="${name}" type="${type}" value="${esc(value)}" ${attrs}>`; return `<label class="field"><span>${label}</span>${type === 'password' ? OstavCloud.passwordBox(html) : html}</label>`; };
  const panel = (title, body, extra = '') => `<section class="panel"><div class="panel-head"><div><h2>${title}</h2></div>${extra}</div>${body}</section>`;
  const empty = (text) => `<div class="empty">${icon('building', 27)}<p>${text}</p></div>`;
  const meter = (pct) => `<span class="meter ${pct > 95 ? 'over' : pct > 80 ? 'high' : ''}"><i style="width:${Math.min(100, pct)}%"></i></span>`;
  function ago(iso) {
    if (!iso) return 'brak aktywności';
    const min = Math.max(0, (Date.now() - Date.parse(iso)) / 60000);
    if (min < 2) return 'przed chwilą';
    if (min < 60) return `${Math.round(min)} min temu`;
    if (min < 1440) return `${Math.round(min / 60)} godz. temu`;
    const d = Math.round(min / 1440);
    return d === 1 ? 'wczoraj' : d < 60 ? `${d} dni temu` : day(iso);
  }

  // ---------- Session ----------
  const store = { get() { try { return JSON.parse(localStorage.getItem('ostav-owner') ?? 'null'); } catch { return null; } }, set(v) { try { v ? localStorage.setItem('ostav-owner', JSON.stringify(v)) : localStorage.removeItem('ostav-owner'); } catch { /* private mode */ } } };
  let session = store.get(), data = null, filter = 'all', query = '';
  const remember = (r) => { session = r; store.set(r); };
  const call = (name, args = {}) => rpc(name, { p_token: session?.token ?? '', ...args });
  const me = () => data?.owner ?? session?.owner;

  // ---------- Sign-in ----------
  const logo = '<div class="auth-logo"><img src="../app/icon-192.png" alt=""><b>Ostav<span>Desk</span></b></div>';
  function auth(mode, info = {}) {
    const pass = (label) => field(label, 'password', 'password', '', 'required minlength="10" autocomplete="new-password"') + field('Powtórz hasło', 'password2', 'password', '', 'required minlength="10" autocomplete="new-password"');
    const login = (label = 'Login') => field(label, 'login', 'text', '', 'required maxlength="120" autocomplete="username" autocapitalize="none"');
    const save = (label) => `<button class="btn primary wide" type="submit">${label}</button>`;
    const views = {
      login: () => ['Panel zarządzania', 'Tylko dla zespołu OstavDesk.', login() + field('Hasło', 'password', 'password', '', 'required autocomplete="current-password"') + save('Zaloguj się'), 'setup', 'Mam kod z bazy'],
      setup: () => ['Główne konto', 'Wpisz jednorazowy kod z bazy (ważny 24 godziny). Tak samo ustawisz nowe hasło, jeśli je zapomnisz.', field('Kod', 'code', 'text', '', 'required placeholder="XXXXX-XXXXX-XXXXX-XXXXX" autocomplete="off"') + field('Imię i nazwisko', 'name', 'text', '', 'required maxlength="120" autocomplete="name"') + login() + pass('Hasło (min. 10 znaków)') + save('Zapisz konto'), 'login', 'Mam już konto'],
      invite: () => [info.reset ? 'Nowe hasło' : 'Dołącz do zespołu', info.reset ? `Konto: <b>${esc(info.login)}</b>` : `Zaproszenie dla: <b>${esc(info.name)}</b>`, (info.reset ? '' : login('Wymyśl login')) + pass('Hasło (min. 10 znaków)') + save(info.reset ? 'Zapisz hasło' : 'Utwórz konto'), 'login', 'Przejdź do logowania'],
      message: () => ['Panel zarządzania', '', '', 'login', 'Przejdź do logowania'],
    };
    const [title, text, form, other, otherLabel] = views[mode]();
    app.innerHTML = `<main class="auth"><section class="auth-card">${logo}<span class="owner-chip">${icon('crown', 15)}Zespół OstavDesk</span><h1>${title}</h1>${text ? `<p class="muted">${text}</p>` : ''}<p class="form-error" role="alert" ${info.error ? '' : 'hidden'}>${esc(info.error)}</p>${form ? `<form id="auth-form" data-mode="${mode}" data-token="${esc(info.token)}">${form}</form>` : ''}<div class="auth-links"><button type="button" class="text-link linkish" data-act="auth" data-mode="${other}">${otherLabel}</button></div></section></main>`;
    app.querySelector('input')?.focus();
  }
  async function submitAuth(form) {
    const d = Object.fromEntries(new FormData(form)), box = app.querySelector('.form-error'), btn = form.querySelector('[type=submit]');
    const show = (m) => { box.textContent = m; box.hidden = false; };
    if (d.password2 !== undefined && d.password !== d.password2) { show('Hasła nie są takie same.'); return; }
    btn.disabled = true;
    try {
      const mode = form.dataset.mode;
      if (mode === 'login') remember(await rpc('desk_owner_login', { p_login: d.login, p_password: d.password }));
      if (mode === 'setup') remember(await rpc('desk_owner_setup', { p_code: d.code, p_name: d.name, p_login: d.login, p_password: d.password }));
      if (mode === 'invite') remember(await rpc('desk_owner_accept', { p_invite: form.dataset.token, p_login: d.login ?? '', p_password: d.password }));
      history.replaceState(null, '', location.pathname);
      await enter();
    } catch (e) { show(e.message); btn.disabled = false; }
  }
  async function enter() { data = null; filter = 'all'; query = ''; render(); await load(); }
  async function load() {
    try { data = await call('desk_owner_overview'); render(); }
    catch (e) {
      if (e.code === 'SESSION') { store.set(null); session = null; data = null; if (modal.open) modal.close(); auth('login', { error: e.message }); }
      else if (data) notify(e.message); else render(e.message);
    }
  }

  // ---------- Main view ----------
  const stateOf = (c) => c.blockedAt ? 'blocked' : c.users ? 'active' : 'waiting';
  function companies() {
    const q = query.trim().toLocaleLowerCase('pl');
    const list = data.companies.filter((c) => (filter === 'all' || filter === stateOf(c)) && (!q || [c.name, c.contactName, c.contactEmail, c.contactPhone, c.taxId, c.admin?.login].join(' ').toLocaleLowerCase('pl').includes(q)));
    if (!data.companies.length) return `<div class="panel">${empty('Nie ma jeszcze żadnej firmy. Kliknij „Dodaj firmę”.')}</div>`;
    if (!list.length) return `<div class="panel">${empty('Brak firm pasujących do wyszukiwania.')}</div>`;
    const chip = { active: '<span class="sla ok">Aktywna</span>', waiting: '<span class="sla warn">Czeka na start</span>', blocked: '<span class="sla late">Zablokowana</span>' };
    return `<div class="company-grid">${list.map((c) => {
      const st = stateOf(c), key = `data-key="${esc(c.id)}"`;
      return `<article class="panel company ${st}"><header>${avatar(c.name)}<div><h3>${esc(c.name)}</h3><small>od ${day(c.createdAt)}</small></div>${chip[st]}</header>
        ${st === 'blocked' && c.blockReason ? `<p class="block-note">${icon('lock', 15)}<span>${esc(c.blockReason)}</span></p>` : ''}
        ${st === 'waiting' ? `<p class="wait-note"><span>${c.linkUntil ? `Link dostępu ważny do ${stamp(c.linkUntil)}` : 'Link dostępu wygasł'}</span>${button('Nowy link', 'link', 'key', '', key)}</p>` : ''}
        <div class="company-numbers"><span><b>${c.activeUsers}</b><small>aktywne konta</small></span><span><b>${c.orders}</b><small>zlecenia</small></span><span><b>${c.openOrders}</b><small>otwarte</small></span></div>
        <div class="company-space"><div><small>Zdjęcia</small><small>${nf(c.photosMb, 1)} / ${c.quotaMb} MB</small></div>${meter(c.photosMb / c.quotaMb * 100)}</div>
        <footer><div><small>Administrator</small><b>${esc(c.admin?.name ?? c.contactName ?? '—')}</b><small>${st === 'waiting' ? esc(c.contactEmail ?? c.contactPhone ?? '') : ago(c.lastActivity)}</small></div>${button('Zarządzaj', 'company', 'edit', '', key)}</footer></article>`;
    }).join('')}</div>`;
  }
  function render(error = '') {
    const top = `<header class="owner-top">${logo}<span class="owner-chip">${icon('crown', 15)}<span>${me()?.main ? 'Główny zarządzający' : 'Zarządzający'}</span></span><div class="owner-actions">${button('Odśwież', 'refresh', 'refresh')}${button('Hasło', 'password', 'key')}${button('Wyloguj', 'logout', 'out')}</div></header>`;
    if (!data) { app.innerHTML = `<div class="owner">${top}<main><div class="panel panel-body">${error ? `<p class="form-error" role="alert">${esc(error)}</p>` : '<p class="muted">Wczytywanie firm…</p>'}</div></main></div>`; return; }
    const all = data.companies, count = (s) => all.filter((c) => stateOf(c) === s).length, sum = (k) => all.reduce((n, c) => n + Number(c[k] ?? 0), 0);
    const tile = (ic, value, label, extra = '') => `<div class="metric"><span class="metric-top"><span class="tile">${icon(ic, 20)}</span></span><strong>${value}</strong>${extra}<span>${label}</span></div>`;
    const tabs = [['all', 'Wszystkie', all.length], ['active', 'Aktywne', count('active')], ['waiting', 'Czekają', count('waiting')], ['blocked', 'Zablokowane', count('blocked')]];
    const main = me().main;
    const managers = data.owners.map((o) => `<div class="manager ${o.active ? '' : 'off'}">${avatar(o.name, o.main ? 'purple' : 'teal')}<div><b>${esc(o.name)}</b><small>${esc(o.login)} · ${o.main ? 'główny' : o.active ? 'aktywny' : 'wyłączony'} · ${ago(o.lastLogin)}</small></div>${main && !o.main ? button('Zmień', 'manager', 'edit', '', `data-key="${esc(o.id)}"`) : ''}</div>`).join('');
    app.innerHTML = `<div class="owner">${top}<main id="content">
      <div class="page-heading"><div><h1>Firmy</h1><p>Widzisz liczby i kontakt do administratora, bez treści zleceń i zdjęć klientów.</p></div><div class="heading-tools">${button('Dodaj firmę', 'add-company', 'plus', 'primary')}</div></div>
      <div class="metrics">${tile('building', all.length, 'Firmy')}${tile('people', sum('activeUsers'), 'Aktywne konta')}${tile('orders', sum('orders'), 'Zlecenia')}${tile('db', `${nf(data.dbMb)} MB`, `Baza z ${DB_LIMIT_MB} MB, wspólna z grą`, `<div>${meter(data.dbMb / DB_LIMIT_MB * 100)}</div>`)}</div>
      <div class="owner-tools"><div class="tabs" role="group" aria-label="Filtr firm">${tabs.map(([v, l, n]) => `<button type="button" class="${filter === v ? 'selected' : ''}" aria-pressed="${filter === v}" data-act="filter" data-value="${v}">${l} ${n}</button>`).join('')}</div><input id="owner-search" type="search" placeholder="Szukaj firmy" aria-label="Szukaj firmy" value="${esc(query)}"></div>
      <div id="owner-list">${companies()}</div>
      <div class="owner-two"><div class="owner-side">${panel('Zespół OstavDesk', managers, main ? button('Dodaj osobę', 'add-manager', 'plus') : '')}
        ${panel('Adres na zgłoszenia firm', `<div class="panel-body"><div class="mail-line"><b>${data.contactEmail ? esc(data.contactEmail) : 'Nie ustawiono'}</b>${main ? button('Zmień', 'contact', 'mail') : ''}</div><p class="muted small">${data.contactEmail ? 'Na ten adres trafiają zgłoszenia z formularza na stronie.' : 'Formularz „Poproś o dostęp” na stronie zacznie działać, gdy podasz adres.'}</p></div>`)}</div>
      ${panel('Dziennik', data.log.length ? `<ol class="timeline log-scroll">${data.log.map((l) => `<li><b>${esc(l.text)}</b><small>${esc(l.who ?? '')} · ${stamp(l.at)}</small></li>`).join('')}</ol>` : '<div class="panel-body"><p class="muted">Brak wpisów.</p></div>')}</div>
    </main></div>`;
  }

  // ---------- Dialogs ----------
  let submit = null, toastTimer = 0;
  function notify(text) { toast.innerHTML = `${icon('check', 19)}<span>${esc(text)}</span>`; toast.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toast.hidden = true; }, 4400); }
  function dialog(title, body, action, onSubmit) {
    submit = onSubmit;
    modal.innerHTML = `<form id="dialog-form"><header><h2 id="modal-title">${title}</h2><button class="icon-btn" type="button" data-act="close" aria-label="Zamknij">${icon('x', 20)}</button></header><div class="modal-body">${body}<p class="form-error" role="alert" hidden></p></div><footer>${button(onSubmit ? 'Anuluj' : 'Zamknij', 'close')}${onSubmit ? `<button type="submit" class="btn primary">${action}</button>` : ''}</footer></form>`;
    if (!modal.open) modal.showModal();
  }
  const facts = (c = {}) => `${field('Nazwa firmy', 'name', 'text', c.name, 'required minlength="2" maxlength="120"')}
    <div class="form-grid">${field('Administrator (imię i nazwisko)', 'contact', 'text', c.contactName ?? c.admin?.name, 'required minlength="2" maxlength="120"')}${field('NIP', 'tax', 'text', c.taxId, 'maxlength="30" inputmode="numeric"')}</div>
    <div class="form-grid">${field('E-mail', 'email', 'email', c.contactEmail, 'maxlength="150"')}${field('Telefon', 'phone', 'tel', c.contactPhone, 'maxlength="40"')}</div>`;
  const factArgs = (d) => ({ p_name: d.name, p_contact: d.contact, p_email: d.email, p_phone: d.phone, p_tax: d.tax, p_quota: Number(d.quota) });

  /** Shows a one-time link with copy, e-mail and QR. */
  function showLink({ title, who, url, days, email, subject, text }) {
    dialog(title, `<p>${who}</p><div class="qr big center" id="link-qr" hidden></div><div class="code-box small"><span class="link-text">${esc(url)}</span></div><p class="muted small">Link działa jeden raz i jest ważny ${days} dni. Login i hasło ustawia osoba, która go otworzy.</p>
      <div class="link-tools">${button('Kopiuj link', 'copy', 'copy', 'primary', `data-text="${esc(url)}"`)}<a class="btn" href="mailto:${encodeURIComponent(email ?? '').replace('%40', '@')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}">${icon('mail')}<span>Napisz e-mail</span></a></div>`);
    const draw = () => { const q = window.qrcode(0, 'M'); q.addData(url); q.make(); const el = document.querySelector('#link-qr'); if (el) { el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); el.hidden = false; } };
    if (window.qrcode) draw(); else { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'; s.onload = draw; document.head.append(s); }
  }
  function companyLink(c, r) {
    const url = new URL('../app/', location.href).href + `#invite/${r.token}`;
    const text = `Dzień dobry,\n\n${r.reset ? `przesyłam link do ustawienia nowego hasła w OstavDesk dla firmy ${c.name}` : `konto firmy ${c.name} w OstavDesk jest gotowe. Proszę otworzyć link i ustawić własny login i hasło`}:\n${url}\n\nLink działa jeden raz i jest ważny ${r.reset ? 2 : 14} dni.\n\nPozdrawiam\n${me().name}\nOstavDesk`;
    showLink({ title: r.reset ? 'Link do nowego hasła' : 'Link dostępu dla firmy', who: `<b>${esc(c.name)}</b> · ${esc(c.contactName ?? c.admin?.name ?? '')}`, url, days: r.reset ? 2 : 14, email: c.contactEmail, subject: r.reset ? 'OstavDesk — nowe hasło' : 'OstavDesk — dostęp dla firmy', text });
  }
  function managerLink(name, token) {
    const url = new URL('./', location.href).href + `#invite/${token}`;
    showLink({ title: 'Link do panelu', who: `<b>${esc(name)}</b>`, url, days: 7, subject: 'OstavDesk — dostęp do panelu', text: `Cześć,\n\nto Twój link do panelu zarządzania OstavDesk. Otwórz go i ustaw hasło:\n${url}\n\nLink działa jeden raz i jest ważny 7 dni.` });
  }
  const acts = {
    auth(el) { auth(el.dataset.mode); },
    close() { modal.close(); },
    async refresh() { await load(); if (data) notify('Odświeżono dane.'); },
    async logout() { const t = session?.token; store.set(null); session = null; data = null; auth('login'); if (t) await rpc('desk_owner_logout', { p_token: t }).catch(() => {}); },
    filter(el) { filter = el.dataset.value; render(); },
    async copy(el) { try { await navigator.clipboard.writeText(el.dataset.text); notify('Skopiowano link.'); } catch { notify('Zaznacz i skopiuj link ręcznie.'); } },
    'add-company'() {
      dialog('Nowa firma', `${facts()}${field('Limit zdjęć (MB)', 'quota', 'number', 150, 'min="10" max="100000" required')}<p class="muted small">Po zapisaniu dostaniesz link dla administratora firmy. Sam ustawi login i hasło.</p>`, 'Utwórz firmę', async (d) => {
        const r = await call('desk_owner_create', factArgs(d));
        await load();
        companyLink(data.companies.find((c) => c.id === r.id) ?? { name: d.name, contactName: d.contact, contactEmail: d.email }, r);
        return true;
      });
    },
    async link(el) {
      const c = data.companies.find((x) => x.id === el.dataset.key);
      const r = await call('desk_owner_link', { p_company: c.id });
      await load(); companyLink(c, r);
    },
    company(el) {
      const c = data.companies.find((x) => x.id === el.dataset.key), on = Boolean(c.blockedAt);
      dialog(esc(c.name), `<dl class="company-facts"><div><dt>Login administratora</dt><dd>${esc(c.admin?.login ?? 'jeszcze nie ustawiony')}</dd></div><div><dt>Aktywne konta</dt><dd>administratorzy ${c.admins}, kierownicy ${c.managers}, biuro ${c.office}, wykonawcy ${c.crew}</dd></div><div><dt>Zlecenia</dt><dd>${c.orders}, w tym otwarte ${c.openOrders}</dd></div><div><dt>Miejsce</dt><dd>zdjęcia ${nf(c.photosMb, 1)} MB (${c.photos}), dane ${nf(c.dataKb)} KB</dd></div></dl>
        ${facts(c)}<div class="form-grid"><label class="field"><span>Dostęp firmy</span><select name="blocked" class="plain-select"><option value="no">Aktywny</option><option value="yes" ${on ? 'selected' : ''}>Zablokowany</option></select></label>${field('Limit zdjęć (MB)', 'quota', 'number', c.quotaMb, 'min="10" max="100000" required')}</div>
        <div class="block-reason" ${on ? '' : 'hidden'}>${field('Powód blokady (zobaczą go pracownicy firmy)', 'reason', 'text', c.blockReason, 'maxlength="200" placeholder="np. Brak płatności"')}<p class="muted small">Blokada działa od razu: nikt z firmy nie zaloguje się ani nie zapisze zmian. Dane zostają i wrócą po odblokowaniu.</p></div>
        ${on ? '' : `<div class="link-tools">${button(c.users ? 'Link do nowego hasła administratora' : 'Nowy link dostępu', 'link', 'key', '', `data-key="${esc(c.id)}"`)}</div>`}`, 'Zapisz', async (d) => {
        await call('desk_owner_company', { p_company: c.id, ...factArgs(d), p_blocked: d.blocked === 'yes', p_reason: d.reason });
        await load(); notify('Zapisano firmę.');
      });
    },
    'add-manager'() { dialog('Nowa osoba w zespole', `${field('Imię i nazwisko', 'name', 'text', '', 'required minlength="2" maxlength="120"')}<p class="muted small">Zobaczy wszystkie firmy, może je dodawać, zmieniać i blokować. Nie może zmieniać zespołu ani adresu na zgłoszenia.</p>`, 'Utwórz link', async (d) => { const r = await call('desk_owner_invite', { p_name: d.name, p_owner: null }); await load(); managerLink(r.name, r.token); return true; }); },
    manager(el) {
      const o = data.owners.find((x) => x.id === el.dataset.key), key = `data-key="${esc(o.id)}"`;
      dialog(esc(o.name), `<p class="muted">${esc(o.login)} · ${o.active ? 'konto aktywne' : 'konto wyłączone'}</p><div class="link-tools">${o.active ? button('Link do nowego hasła', 'manager-link', 'key', '', key) : ''}${button(o.active ? 'Wyłącz konto' : 'Włącz konto', 'manager-toggle', 'lock', '', key)}</div>`);
    },
    async 'manager-link'(el) { const r = await call('desk_owner_invite', { p_name: '', p_owner: el.dataset.key }); await load(); managerLink(r.name, r.token); },
    async 'manager-toggle'(el) { const o = data.owners.find((x) => x.id === el.dataset.key); await call('desk_owner_active', { p_owner: o.id, p_active: !o.active }); modal.close(); await load(); notify(o.active ? 'Konto wyłączone.' : 'Konto włączone.'); },
    contact() { dialog('Adres na zgłoszenia firm', `${field('E-mail', 'email', 'email', data.contactEmail, 'maxlength="150"')}<p class="muted small">Adres będzie widoczny publicznie na stronie w formularzu „Poproś o dostęp”.</p>`, 'Zapisz', async (d) => { await call('desk_owner_contact', { p_email: d.email }); await load(); notify('Zapisano adres.'); }); },
    password() { dialog('Zmień hasło', field('Obecne hasło', 'old', 'password', '', 'required autocomplete="current-password"') + field('Nowe hasło (min. 10 znaków)', 'new1', 'password', '', 'required minlength="10" autocomplete="new-password"') + field('Powtórz nowe hasło', 'new2', 'password', '', 'required minlength="10" autocomplete="new-password"'), 'Zmień hasło', async (d) => { if (d.new1 !== d.new2) throw new Error('Nowe hasła nie są takie same.'); await call('desk_owner_password', { p_old: d.old, p_new: d.new1 }); notify('Hasło zmienione. Inne urządzenia zostały wylogowane.'); }); },
  };
  document.addEventListener('click', async (e) => {
    const el = e.target.closest('button[data-act]');
    if (!el || el.disabled) return;
    el.disabled = true;
    try { await acts[el.dataset.act]?.(el); } catch (err) { notify(err.message); if (err.code === 'SESSION') load(); } finally { el.disabled = false; }
  });
  document.addEventListener('submit', (e) => { if (e.target.id === 'auth-form') { e.preventDefault(); submitAuth(e.target); } });
  modal.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!submit) return;
    const form = e.target, box = form.querySelector('.form-error'), btn = form.querySelector('[type=submit]');
    btn.disabled = true; box.hidden = true;
    try { if (!await submit(Object.fromEntries(new FormData(form)))) modal.close(); }
    catch (err) { box.textContent = err.message; box.hidden = false; box.scrollIntoView({ block: 'nearest' }); btn.disabled = false; }
  });
  modal.addEventListener('change', (e) => { if (e.target.name === 'blocked') modal.querySelector('.block-reason').hidden = e.target.value !== 'yes'; });
  document.addEventListener('input', (e) => { if (e.target.id === 'owner-search') { query = e.target.value; document.querySelector('#owner-list').innerHTML = companies(); } });

  async function boot() {
    const token = location.hash.match(/^#invite\/(\w+)$/)?.[1];
    if (token) {
      store.set(null); session = null; data = null;
      try { auth('invite', { token, ...await rpc('desk_owner_invite_info', { p_invite: token }) }); } catch (e) { auth('message', { error: e.message }); }
      return;
    }
    if (session?.token) await enter(); else auth('login');
  }
  window.addEventListener('hashchange', () => { if (location.hash.startsWith('#invite/')) boot(); });
  boot();
})();
