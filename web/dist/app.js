(function () {
  'use strict';

  const { types, statuses, priorities, checklists, today, shift, repository, actions, clientFor, siteFor, assigneeFor, assignedTo, personFor, contractFor, crewSizeFor, stockKey, nextService } = Ostav;
  const C = OstavCalc;
  const app = document.querySelector('#app');
  const modal = document.querySelector('#modal');
  const toast = document.querySelector('#toast');
  const labels = { dashboard: 'Pulpit', board: 'Dyspozytor', map: 'Mapa', orders: 'Zlecenia', calendar: 'Kalendarz', reports: 'Raporty', clients: 'Klienci', equipment: 'Urządzenia', stock: 'Magazyn', team: 'Zespół', analytics: 'Analityka', settings: 'Ustawienia', share: 'Aplikacja i QR', admin: 'Administracja', protocol: 'Protokół odbioru', mine: 'Moje zlecenia' };
  const paths = {
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
    dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    orders: '<rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6m-6 4h6"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 5h.01m4 0h.01m4 0h.01"/>',
    reports: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Zm0 0v6h6M8 13h8m-8 4h8"/>',
    clients: '<path d="M3 21h18M5 21V7l7-4 7 4v14M9 10h.01m6 0h.01M9 14h.01m6 0h.01m-4 7v-4h2v4"/>',
    team: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/><circle cx="9" cy="7" r="4"/>',
    board: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11m6-11v11"/>',
    print: '<path d="M7 9V3h10v6M7 17H4v-6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6h-3"/><rect x="7" y="14" width="10" height="7" rx="1"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4m-4 5a8 8 0 0 0 14.9 3M20 20v-4h-4"/>',
    sign: '<path d="M3 17c3-3 5-9 7-9s-1 9 2 9 3-4 5-4 2 3 4 3M3 21h18"/>',
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14"/>',
    equipment: '<rect x="4" y="4" width="16" height="12" rx="2"/><path d="M8 20h8M12 16v4M8 9h.01M12 9h4"/>',
    stock: '<path d="m21 8-9-5-9 5v8l9 5 9-5V8ZM3 8l9 5 9-5M12 13v8"/>',
    analytics: '<path d="M4 20V10m6 10V4m6 16v-7m6 7H2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    truck: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2m0 8v2"/>',
    share: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"/>',
    scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10"/>',
    admin: '<path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/>',
    logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9m-4 4 3 3m-6 0 2 2"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    crown: '<path d="m3 7 4.5 4L12 4l4.500 7L21 7l-2 12H5L3 7Z"/>',
    db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.700 3.600 3 8 3s8-1.300 8-3V5M4 12c0 1.700 3.600 3 8 3s8-1.300 8-3"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', chevron: '<path d="m9 18 6-6-6-6"/>', down: '<path d="m6 9 6 6 6-6"/>', left: '<path d="m15 18-6-6 6-6"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    tool: '<path d="M14.7 6.3a4 4 0 0 0-5.3 5.3L4 17a2.1 2.1 0 0 0 3 3l5.4-5.4a4 4 0 0 0 5.3-5.3l-2.6 2.6-2-2 2.6-2.6Z"/>',
    alert: '<path d="M10.3 4.9 3.4 17a2 2 0 0 0 1.7 3h13.8a2 2 0 0 0 1.7-3L13.7 4.9a2 2 0 0 0-3.4 0ZM12 10v4m0 3h.01"/>',
    pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    phone: '<path d="M8 3H5a2 2 0 0 0-2 2c0 9 7 16 16 16a2 2 0 0 0 2-2v-3l-5-2-2 2a14 14 0 0 1-6-6l2-2-2-5Z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>', edit: '<path d="m13 6 5 5M4 20l5-1L20 8l-5-5L4 14v6Z"/>',
    check: '<path d="m5 12 4 4L19 6"/>', x: '<path d="m6 6 12 12M6 18 18 6"/>',
    play: '<path d="m8 5 11 7-11 7V5Z"/>', image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="8" r="1.5"/><path d="m3 17 5-5 4 4 3-3 6 6"/>',
    note: '<path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.5H4l1.5-4A8.5 8.5 0 1 1 21 11.5Z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', brief: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  };
  const icon = (name, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] ?? paths.orders}</svg>`;
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const dt = (value) => new Date(`${value}T12:00:00Z`);
  const format = (value, options) => new Intl.DateTimeFormat('pl-PL', { timeZone: 'Europe/Warsaw', ...options }).format(dt(value));
  const shortDate = (d) => format(d, { day: 'numeric', month: 'short' });
  const longDate = (d) => format(d, { day: 'numeric', month: 'long', year: 'numeric' });
  const stamp = (value) => new Intl.DateTimeFormat('pl-PL', { timeZone: 'Europe/Warsaw', dateStyle: 'short', timeStyle: 'short' }).format(new Date(value));
  const code = (o) => `ZL-${o.number}`;
  const badge = (s) => `<span class="status ${s}"><span></span>${statuses[s]}</span>`;
  const typeTag = (t) => `<span class="type ${t}">${types[t]}</span>`;
  const avatar = (name, tone = 'blue') => `<span class="avatar ${tone}">${esc(name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase())}</span>`;
  const button = (label, action, ico = '', variant = '', attrs = '') => `<button type="button" class="btn ${variant}" data-act="${action}" ${attrs}>${ico ? icon(ico, 17) : ''}<span>${label}</span></button>`;
  const routeLink = (page, id = '') => `#${page}${id ? `/${encodeURIComponent(id)}` : ''}`;
  const actionLink = (label, page, id = '') => `<a class="text-link" href="${routeLink(page, id)}">${label}</a>`;
  const option = (value, label, active = '') => `<option value="${esc(value)}"${value === active ? ' selected' : ''}>${esc(label)}</option>`;
  const opts = (object, active) => Object.entries(object).map(([v, l]) => option(v, l, active)).join('');
  const empty = (text, ico = 'orders') => `<div class="empty">${icon(ico, 27)}<p>${text}</p></div>`;
  const tel = (phone) => `tel:${String(phone).replace(/[^\d+]/g, '')}`;
  const map = (address) => `https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(address)}`;
  function monday(date) { const d = dt(date).getUTCDay(); return shift(date, -((d + 6) % 7)); }
  const money = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN', maximumFractionDigits: 2 });
  const zl = (n) => money.format(n || 0);
  const zl0 = (n) => new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN', maximumFractionDigits: 0 }).format(n || 0);
  const nf = (n, d = 1) => new Intl.NumberFormat('pl-PL', { maximumFractionDigits: d }).format(n || 0);
  const prioTag = (p) => `<span class="prio ${p}">${priorities[p] ?? ''}</span>`;
  const hm = (minutes) => { const m = Math.max(0, Math.round(minutes)); return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`; };
  const byTime = (a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`);

  const prefs = {
    get(key, fallback) { try { return sessionStorage.getItem('ostav-' + key) || fallback; } catch { return fallback; } },
    set(key, value) { try { sessionStorage.setItem('ostav-' + key, value); } catch { /* Optional display preference. */ } },
  };
  const modePref = {
    get() { try { return localStorage.getItem('ostav-mode') || ''; } catch { return ''; } },
    set(value) { try { localStorage.setItem('ostav-mode', value); } catch { /* optional */ } },
  };
  let state;
  let role = prefs.get('role', 'manager');
  let employee = prefs.get('employee', 'p1');
  let selection = today();
  let month = selection.slice(0, 7);
  let filters = {};
  let reportsTab = 'review';
  let boardStart = monday(today());
  let boardMode = 'week';
  let boardDay = today();
  let mapDate = today();
  let statsRange = 30;
  let pendingEquipment = '';
  const SITE = 'https://ostavcorp.github.io/ostavdesk';
  const APK_URL = 'https://github.com/Ostavcorp/ostavdesk/releases/latest/download/OstavDesk.apk';
  const inAndroid = () => Boolean(window.OstavAndroid);
  let tourStep = Number(prefs.get('tour', '-1'));
  let menu = false;
  let images = [];
  let toastTimer;
  let activeModal;
  let deferredRefresh = false;
  const Cloud = window.OstavCloud;
  let user = null;            // logged-in company account (null = demo)
  let syncStatus = 'ok';
  const cloud = () => Boolean(user);
  const isAdmin = () => user?.role === 'admin';
  const staff = () => role === 'employee';
  const actor = () => user ? user.name : staff() ? (personFor(state, employee)?.name ?? 'Pracownik') : (role === 'office' ? 'Biuro' : 'Kierownik');
  const canManage = () => !staff();
  const canReview = () => role === 'manager';
  const canMoney = () => !staff();
  const ctx = () => ({ settings: state.settings, items: state.items, contractFor: (o) => contractFor(state, o), crewSizeFor: (o) => crewSizeFor(state, o) });
  const slaOf = (o) => C.sla(o, state.settings, contractFor(state, o));
  const costOf = (o) => C.costing(o, { settings: state.settings, items: state.items, contract: contractFor(state, o), crewSize: crewSizeFor(state, o) });
  function slaChip(o) {
    const s = slaOf(o);
    if (!s || o.status === 'closed' && !o.completedAt) return '';
    const r = s.resolution;
    if (o.completedAt) return `<span class="sla ${r.level}" title="Termin realizacji: ${stamp(r.due)}">${r.level === 'met' ? 'W terminie' : 'Po terminie'}</span>`;
    if (!o.assignedAt && s.reaction.level !== 'ok') return `<span class="sla ${s.reaction.level}" title="Reakcja do: ${stamp(s.reaction.due)}">${s.reaction.level === 'late' ? 'Brak reakcji' : 'Reakcja wkrótce'}</span>`;
    return `<span class="sla ${r.level}" title="Realizacja do: ${stamp(r.due)}">${r.level === 'late' ? 'Po terminie' : `SLA ${hm(r.minutesLeft)}`}</span>`;
  }
  const viewOrders = () => state.orders.filter((order) => !staff() || assignedTo(state, order, employee));

  function takeEquipmentLink() {
    const m = location.hash.match(/^#eq\/([\w-]+)/);
    if (!m) return false;
    history.replaceState(null, '', staff() ? '#mine' : '#equipment');
    pendingEquipment = m[1];
    return true;
  }
  function route() {
    const [page, encoded] = location.hash.slice(1).split('/');
    const visible = staff() ? ['mine', 'calendar', 'reports', 'order', 'protocol', 'share'] : [...Object.keys(labels).filter((key) => key !== 'mine' && (key !== 'settings' || role === 'manager') && (key !== 'admin' || (cloud() && ['admin', 'manager'].includes(user.role)))), 'order', 'client', 'crew', 'person'];
    let id = '';
    try { id = decodeURIComponent(encoded ?? ''); } catch { /* An invalid URL produces an empty detail page. */ }
    return { page: visible.includes(page) ? page : (staff() ? 'mine' : 'dashboard'), id };
  }

  function navItem(key, active) {
    const n = key === 'reports' && !staff() ? state.orders.filter((o) => o.status === 'review').length
      : key === 'equipment' ? state.equipment.filter((e) => nextService(e) <= today()).length
      : key === 'stock' ? lowStock().length : 0;
    return `<a class="nav-link ${key === active ? 'selected' : ''}" ${key === active ? 'aria-current="page"' : ''} href="${routeLink(key)}">${icon(key === 'mine' ? 'brief' : key, 19)}<span>${labels[key]}</span>${n ? `<b class="nav-count">${n}</b>` : ''}</a>`;
  }

  function render() {
    if (owner) { renderOwner(); return; }
    images.forEach((url) => URL.revokeObjectURL(url));
    images = [];
    const { page, id } = route();
    const active = { order: staff() ? 'mine' : 'orders', protocol: staff() ? 'mine' : 'orders', client: 'clients', crew: 'team', person: 'team' }[page] ?? page;
    const groups = staff() ? [['Praca', ['mine', 'calendar', 'reports']], ['Więcej', ['share']]] : [['Praca', ['dashboard', 'board', 'map', 'orders', 'calendar', 'reports']], ['Zasoby', ['clients', 'equipment', 'stock', 'team']], ['Firma', [...(role === 'manager' ? ['analytics', 'settings'] : ['analytics']), ...(cloud() && ['admin', 'manager'].includes(user.role) ? ['admin'] : []), 'share']]];
    const name = cloud() ? user.name : staff() ? personFor(state, employee).name : (role === 'office' ? 'Biuro' : 'Ewa Sowa');
    const views = { admin: adminView, share: shareView, dashboard, board, map: mapView, equipment: equipmentView, stock: stockView, analytics, settings: settingsView, protocol: protocolView, orders, calendar, reports, clients, team, mine, order: orderDetails, client: clientDetails, crew: (key) => teamDetails(key, true), person: (key) => teamDetails(key, false) };
    app.innerHTML = `<div class="shell ${menu ? 'menu-open' : ''} ${tourStep >= 0 ? 'touring' : ''}">
      <aside class="sidebar" id="sidebar"><a href="${routeLink(staff() ? 'mine' : 'dashboard')}" class="brand"><span class="brand-mark"><svg width="26" height="26" viewBox="0 0 512 512" aria-hidden="true"><defs><linearGradient id="lg" x1="90" y1="80" x2="430" y2="440" gradientUnits="userSpaceOnUse"><stop stop-color="#00e5ff"/><stop offset=".45" stop-color="#00ffdc"/><stop offset=".75" stop-color="#49ff91"/><stop offset="1" stop-color="#b6ff4d"/></linearGradient><linearGradient id="lc" x1="170" y1="200" x2="360" y2="350" gradientUnits="userSpaceOnUse"><stop stop-color="#ffd166"/><stop offset="1" stop-color="#ff9f43"/></linearGradient></defs><path d="M371 141A164 164 0 1 0 420 256" fill="none" stroke="url(#lg)" stroke-width="58" stroke-linecap="round"/><path d="M178 262l56 56 112-124" fill="none" stroke="url(#lc)" stroke-width="56" stroke-linecap="round" stroke-linejoin="round"/><circle cx="404" cy="166" r="38" fill="#b6ff4d"/></svg></span><strong>Ostav<span>Desk</span></strong></a>
      <div class="workspace"><span class="work-icon">${icon('brief', 17)}</span><span><b>${esc(cloud() ? user.company.name : 'OstavDesk')}</b><small>${cloud() ? esc(user.name) : 'Wersja demo'}</small></span></div>
      <nav aria-label="Menu główne">${groups.map(([title, keys]) => `<div class="nav-title">${title}</div>${keys.map((key) => navItem(key, active)).join('')}`).join('')}</nav>
      <div class="sidebar-bottom">${cloud() ? `<div class="demo-chip sync-${syncStatus}">${icon(syncStatus === 'ok' ? 'check' : syncStatus === 'saving' ? 'refresh' : 'alert', 17)}<div><strong>${esc(user.company.name)}</strong><small>${{ ok: 'Dane zsynchronizowane', saving: 'Zapisywanie…', offline: 'Brak internetu — zmiany czekają', error: 'Błąd synchronizacji — spróbujemy ponownie' }[syncStatus]}</small></div></div>${button('Zmień hasło', 'change-password', 'key', 'side-btn')}${button('Wyloguj', 'logout', 'logout', 'side-btn')}` : `<div class="demo-chip">${icon('info', 17)}<div><strong>Tryb demonstracyjny</strong><small>Zmiany zapisują się w tej przeglądarce.</small></div></div>${button('Zaloguj / załóż firmę', 'go-login', 'key', 'side-btn')}${button('Przewodnik demo', 'tour-start', 'play', 'side-btn')}${button('Resetuj dane demo', 'reset-demo', 'refresh', 'side-btn')}`}<a class="btn side-btn apk-link" href="https://github.com/Ostavcorp/ostavdesk/releases/latest/download/OstavDesk.apk">${icon('down', 17)}<span>Pobierz aplikację APK</span></a></div></aside>
      <button class="scrim" data-act="menu" aria-label="Zamknij menu"></button>
      <div class="main-area"><header class="topbar"><div class="crumb"><button class="icon-btn menu-toggle" data-act="menu" aria-expanded="${menu}" aria-controls="sidebar" aria-label="Menu">${icon('menu')}</button><span class="crumb-root">Obszar roboczy</span><span class="crumb-arrow">${icon('chevron', 14)}</span><span>${labels[active]}</span></div>
      <div class="top-actions"><button type="button" class="icon-btn scan-btn" data-act="scan" aria-label="Skanuj kod QR" title="Skanuj kod QR">${icon('scan', 21)}</button>${cloud() ? `<span class="role-chip">${esc(roleNames[user.role])}</span>` : `<button type="button" class="demo-label" data-act="tour-start" title="Przewodnik demo"><i></i> DEMO</button><label class="select role-select">${icon('team', 17)}<select id="role" aria-label="Rola demonstracyjna">${opts({ manager: 'Kierownik', office: 'Biuro', employee: 'Wykonawca' }, role)}</select>${icon('down', 14)}</label>`}<div class="top-avatar" title="${esc(name)}">${avatar(name)}</div></div></header>
      <main id="content" tabindex="-1">${views[page](id)}</main></div>
      <nav class="tabbar" aria-label="Szybka nawigacja">${(staff() ? ['mine', 'calendar', 'reports'] : ['dashboard', 'board', 'orders', 'reports']).map((key) => `<a href="${routeLink(key)}" class="${key === active ? 'selected' : ''}">${icon(key === 'mine' ? 'brief' : key, 21)}<span>${labels[key]}</span></a>`).join('')}<button type="button" data-act="menu">${icon('menu', 21)}<span>Więcej</span></button></nav></div>${tourPanel()}`;
    document.title = `OstavDesk — ${labels[active]}`;
    if (page === 'map') drawMap();
    if (page === 'share') drawShareQr();
    if (page === 'admin') loadAdmin();
    document.querySelectorAll('img[data-photo-id]').forEach((img) => { Cloud.photoUrl(img.dataset.photoId).then((url) => { img.src = url; }).catch(() => { img.alt = 'Zdjęcie niedostępne offline'; }); });
    if (pendingEquipment) { const id = pendingEquipment; pendingEquipment = ''; if (state.equipment.some((e) => e.id === id)) showEquipment(id); else notify('Nie znaleziono urządzenia z kodu QR.'); }
  }

  function heading(title, description = '', tools = '') {
    return `<div class="page-heading"><div><h1>${title}</h1>${description ? `<p>${description}</p>` : ''}</div>${tools ? `<div class="heading-tools">${tools}</div>` : ''}</div>`;
  }
  const panel = (title, body, extra = '', subtitle = '') => `<section class="panel"><div class="panel-head"><div><h2>${title}</h2>${subtitle ? `<p>${subtitle}</p>` : ''}</div>${extra}</div>${body}</section>`;
  const newOrder = () => button('Nowe zlecenie', 'new-order', 'plus', 'primary');

  function orderTable(list, compact = false) {
    if (!list.length) return empty('Brak zleceń do wyświetlenia.');
    return `<table class="order-table ${compact ? 'compact' : ''}"><thead><tr><th>Zlecenie</th><th>${compact ? 'Termin' : 'Klient / obiekt'}</th>${compact ? '' : '<th>Termin</th>'}<th>Wykonawca</th><th>Priorytet / SLA</th><th>Status</th></tr></thead><tbody>${list.map((o) => {
      const owner = assigneeFor(state, o.assignment);
      return `<tr><td><a class="order-title" href="${routeLink('order', o.id)}">${esc(o.title)}</a><div class="order-meta"><span>${code(o)}</span>${typeTag(o.type)}</div></td>
        ${compact ? '' : `<td data-label="Klient"><b>${esc(clientFor(state, o)?.name)}</b><small>${esc(siteFor(state, o)?.name)}</small></td>`}
        <td data-label="Termin"><b>${o.date === today() ? 'Dzisiaj' : shortDate(o.date)}</b><small>${esc(o.start)}</small></td>
        <td class="assignee-cell" data-label="Wykonawca">${owner ? `<span class="assignee">${avatar(owner.name, owner.color ?? 'purple')}<span>${esc(owner.name)}</span></span>` : '<span class="muted">Bez przydziału</span>'}</td>
        <td data-label="SLA"><span class="prio-sla">${prioTag(o.priority)}${slaChip(o)}</span></td><td class="status-cell">${badge(o.status)}</td></tr>`;
    }).join('')}</tbody></table>`;
  }

  function dashboard() {
    const date = today();
    const pending = state.orders.filter((o) => o.status === 'review');
    const stats = [
      ['Nowe zlecenia', 'new', 'orders', 'blue', state.orders.filter((o) => o.status === 'new')],
      ['Na dzisiaj', 'today', 'calendar', 'teal', state.orders.filter((o) => o.date === date)],
      ['W realizacji', 'active', 'tool', 'purple', state.orders.filter((o) => o.status === 'active')],
      ['Do weryfikacji', 'review', 'reports', 'amber', pending],
    ];
    const upcoming = state.orders.filter((o) => o.date >= date && o.status !== 'closed').sort(byTime).slice(0, 6);
    const returned = state.orders.filter((o) => o.status === 'returned');
    const firstNew = state.orders.find((o) => o.status === 'new');
    const slaRisk = state.orders.filter((o) => !['closed', 'review'].includes(o.status)).map((o) => [o, slaOf(o)]).filter(([o, x]) => x && (['late', 'warn'].includes(x.resolution.level) || (!o.assignedAt && ['late', 'warn'].includes(x.reaction.level))));
    const notices = [
      ...slaRisk.map(([o, x]) => [o, x.resolution.level === 'late' ? 'SLA przekroczone' : x.reaction.level === 'late' ? 'Brak reakcji w czasie SLA' : 'SLA zagrożone', 'clock', x.resolution.level === 'late' || x.reaction.level === 'late' ? 'rose' : 'amber']),
      ...pending.map((o) => [o, 'Raport czeka na weryfikację', 'reports', 'amber']),
      ...returned.map((o) => [o, 'Raport zwrócony do poprawy', 'alert', 'rose']),
      ...(firstNew ? [[firstNew, 'Brak przydzielonego wykonawcy', 'team', 'blue']] : []),
    ];
    const todays = state.orders.filter((o) => o.date === date).sort(byTime);
    const hour = Number(new Intl.DateTimeFormat('pl-PL', { timeZone: 'Europe/Warsaw', hour: 'numeric', hour12: false }).format(new Date()));
    const hello = hour < 12 ? 'Dzień dobry' : hour < 18 ? 'Miłego popołudnia' : 'Dobry wieczór';
    const crewToday = state.teams.map((t) => {
      const mine = todays.filter((o) => o.assignment === `team:${t.id}`);
      const done = mine.filter((o) => ['review', 'closed'].includes(o.status)).length;
      const now = mine.find((o) => o.status === 'active') ?? mine.find((o) => !['review', 'closed'].includes(o.status));
      return `<a class="hero-crew" href="${routeLink('crew', t.id)}">${avatar(t.name.replace('Ekipa ', ''), t.color)}<span><b>${esc(t.name)}</b><small>${now ? `${esc(now.start)} · ${esc(now.title)}` : 'Brak zleceń na dziś'}</small><i class="bar"><i style="width:${mine.length ? done / mine.length * 100 : 0}%"></i></i></span><em>${done}/${mine.length}</em></a>`;
    }).join('');
    return `<section class="hero"><div class="hero-copy"><span class="hero-date">${icon('calendar', 16)}${longDate(date)}</span><h1>${hello}, ${cloud() ? esc(user.name.split(' ')[0]) : role === 'office' ? 'Biuro' : 'Ewa'}</h1><p>Dziś <b>${todays.length}</b> zleceń · <b>${stats[2][4].length}</b> w realizacji · <b>${pending.length}</b> raportów czeka na Ciebie.</p><div class="hero-actions">${newOrder()}<a class="btn ghost" href="#board">${icon('board', 17)}<span>Plan ekip</span></a></div></div>
      <div class="hero-panel"><div class="hero-panel-head"><b>Ekipy dziś</b><small>wykonane / zaplanowane</small></div>${crewToday}</div></section>
      <div class="metrics">${stats.map(([label, key, symbol, tone, list]) => `<button class="metric" data-act="metric" data-key="${key}"><span class="metric-top"><span class="tile ${tone}">${icon(symbol, 21)}</span>${icon('chevron', 17)}</span><strong>${list.length}</strong><span>${label}</span></button>`).join('')}</div>
      ${canMoney() ? kpiStrip() : ''}
      <div class="dashboard-grid"><div>${panel('Najbliższe zlecenia', orderTable(upcoming, true), actionLink('Wszystkie zlecenia', 'orders'), 'Harmonogram od dzisiaj')}</div>
      <div class="side-panels">${panel('Wymaga uwagi', notices.length ? `<div class="notices">${notices.slice(0, 6).map(([o, label, ico, tone]) => `<a class="notice" href="${routeLink('order', o.id)}"><span class="tile ${tone}">${icon(ico, 17)}</span><span><b>${label}</b><small>${code(o)} · ${esc(o.title)}</small></span>${icon('chevron', 15)}</a>`).join('')}</div>` : empty('Nie ma spraw wymagających uwagi.'), '', `${notices.length} ${notices.length === 1 ? 'pozycja' : 'pozycje'}`)}
      ${panel('Ekipy', `<div class="team-mini">${state.teams.map((t) => `<a href="${routeLink('crew', t.id)}">${avatar(t.name.replace('Ekipa ', ''), t.color)}<div><b>${esc(t.name)}</b><small>${esc(t.specialty)}</small></div>${icon('chevron', 15)}</a>`).join('')}</div>`, actionLink('Zespół', 'team'))}</div></div>`;
  }

  function kpiStrip() {
    const to = today(), from = shift(to, -29), k = C.kpis(state.orders, ctx(), from, to);
    const cells = [['W terminie SLA', `${nf(k.onTime)}%`, k.onTime >= 90 ? 'good' : k.onTime >= 75 ? 'mid' : 'bad'], ['Naprawa za 1. razem', `${nf(k.firstTimeFix)}%`, k.firstTimeFix >= 90 ? 'good' : 'mid'], ['Śr. czas reakcji', `${nf(k.avgReactionH)} h rob.`, k.avgReactionH <= 4 ? 'good' : 'mid'], ['Przychód netto', zl0(k.net), ''], ['Marża', `${nf(k.marginPct)}%`, k.marginPct >= 35 ? 'good' : 'mid']];
    return `<a class="kpi-strip" href="#analytics" aria-label="Wskaźniki z 30 dni — otwórz analitykę"><span class="kpi-title">${icon('analytics', 17)}Ostatnie 30 dni · ${k.done} zakończonych</span>${cells.map(([l, v, t]) => `<span class="kpi ${t}"><small>${l}</small><b>${v}</b></span>`).join('')}</a>`;
  }

  function assignOptions(active) {
    return `${option('', 'Bez przydziału', active)}<optgroup label="Ekipy">${state.teams.map((t) => option(`team:${t.id}`, t.name, active)).join('')}</optgroup><optgroup label="Pracownicy">${state.people.map((p) => option(`person:${p.id}`, p.name, active)).join('')}</optgroup>`;
  }
  function select(name, display, options, required = false) {
    return `<span class="select field-select"><select name="${name}" aria-label="${display}"${required ? ' required' : ''}>${options}</select>${icon('down', 16)}</span>`;
  }
  function orderResults() {
    const q = (filters.q ?? '').trim().toLocaleLowerCase('pl');
    const list = state.orders.filter((o) => {
      const words = [code(o), o.title, clientFor(state, o)?.name, siteFor(state, o)?.name, siteFor(state, o)?.address].join(' ').toLocaleLowerCase('pl');
      const assignee = filters.assignee ?? '';
      return (!q || words.includes(q)) && (!filters.type || filters.type === o.type)
        && (!filters.status || filters.status === o.status) && (!filters.date || filters.date === o.date) && (!filters.priority || filters.priority === o.priority)
        && (!assignee || assignee === o.assignment || (assignee.startsWith('person:') && assignedTo(state, o, assignee.slice(7))));
    });
    const shown = list.slice(0, 80);
    return `<div class="results-count">Liczba zleceń: ${list.length}${list.length > shown.length ? ` · pokazano ${shown.length} najnowszych, zawęź filtry` : ''}</div>${orderTable(shown)}`;
  }
  function orders() {
    return `${heading('Zlecenia', 'Planuj wizyty i sprawdzaj postęp prac.', newOrder())}<section class="panel">
      <form class="filters" id="filters" role="search"><label class="search-field">${icon('search', 19)}<input name="q" type="search" placeholder="Szukaj zleceń, klientów lub adresów" aria-label="Szukaj zleceń" value="${esc(filters.q)}"></label>
      ${select('type', 'Typ zlecenia', option('', 'Wszystkie typy') + opts(types, filters.type))}${select('status', 'Status zlecenia', option('', 'Wszystkie statusy') + opts(statuses, filters.status))}${select('priority', 'Priorytet', option('', 'Każdy priorytet') + opts(priorities, filters.priority))}
      ${select('assignee', 'Wykonawca', assignOptions(filters.assignee).replace('Bez przydziału', 'Wszyscy wykonawcy'))}
      <input type="date" name="date" aria-label="Data zlecenia" value="${esc(filters.date)}">${button('Wyczyść', 'clear-filters')}</form><div id="order-results" aria-live="polite">${orderResults()}</div></section>`;
  }

  function orderCards(list) {
    if (!list.length) return empty('Brak zleceń w tym widoku.');
    return `<div class="card-grid jobs">${list.map((o) => {
      const site = siteFor(state, o);
      return `<article class="panel job-card ${o.type}"><div class="job-card-top">${typeTag(o.type)}${badge(o.status)}</div><p class="muted job-number">${code(o)} · ${shortDate(o.date)} · ${esc(o.start)}</p><h2><a href="${routeLink('order', o.id)}">${esc(o.title)}</a></h2><p class="job-address">${icon('pin', 17)}${esc(site.address)}</p><div class="job-actions"><a class="btn" target="_blank" rel="noopener" href="${map(site.address)}">${icon('pin', 17)}Mapa</a><a class="btn" href="${tel(o.phone)}">${icon('phone', 17)}Zadzwoń</a><a class="btn primary" href="${routeLink('order', o.id)}">Otwórz</a></div></article>`;
    }).join('')}</div>`;
  }
  function mine() {
    const current = viewOrders().filter((o) => o.status !== 'closed').sort(byTime);
    const completed = viewOrders().filter((o) => o.status === 'closed').sort((a,b) => byTime(b,a));
    return `${heading('Moje zlecenia', 'Sprawdź adres, skontaktuj się z klientem i uzupełnij raport.', `<label class="person-picker"><span>Pracownik demo</span>${select('employee', 'Pracownik demonstracyjny', state.people.map((p) => option(p.id, p.name, employee)).join(''))}</label>`)}<h2 class="section-title">Otwarte zlecenia <small>${current.length}</small></h2>${orderCards(current)}${completed.length ? `<h2 class="section-title">Zakończone</h2>${orderCards(completed)}` : ''}`;
  }

  function reports() {
    const tabs = { review: 'Do weryfikacji', returned: 'Do poprawy', closed: 'Zaakceptowane', draft: 'Szkice' };
    const all = viewOrders().filter((o) => o.report);
    const matches = (o, key) => key === 'draft' ? o.status === 'active' : o.status === key;
    const list = all.filter((o) => matches(o, reportsTab));
    return `${heading('Raporty', 'Sprawdzaj wykonane prace i śledź status weryfikacji.')}<section class="panel">
      <div class="tabs" aria-label="Stan raportu">${Object.entries(tabs).map(([key, title]) => `<button data-act="reports-tab" data-key="${key}" class="${key === reportsTab ? 'selected' : ''}" type="button" aria-pressed="${key === reportsTab}">${title} <small>${all.filter((o) => matches(o, key)).length}</small></button>`).join('')}</div>${list.length ? orderTable(list) : empty('Brak raportów w tej kategorii.', 'reports')}</section>`;
  }

  function calendar() {
    const first = `${month}-01`;
    const firstDay = (dt(first).getUTCDay() + 6) % 7;
    const list = viewOrders();
    const days = Array.from({ length: 42 }, (_, i) => shift(first, i - firstDay));
    const inDay = list.filter((o) => o.date === selection).sort(byTime);
    return `${heading('Kalendarz', 'Sprawdź terminy zleceń i dostępny harmonogram ekip.', canManage() ? newOrder() : '')}
      <div class="calendar-layout"><section class="panel calendar"><div class="panel-head"><h2>${format(first, { month: 'long', year: 'numeric' })}</h2><div class="calendar-nav">${button('Dziś','calendar-today')}<button class="icon-btn" type="button" data-act="calendar-month" data-offset="-1" aria-label="Poprzedni miesiąc">${icon('left')}</button><button class="icon-btn" type="button" data-act="calendar-month" data-offset="1" aria-label="Następny miesiąc">${icon('chevron')}</button></div></div>
      <div class="calendar-grid">${['Pon','Wt','Śr','Czw','Pt','Sob','Ndz'].map((day) => `<span class="weekday">${day}</span>`).join('')}${days.map((day) => {
        const scheduled = list.filter((o) => o.date === day).sort(byTime);
        return `<button type="button" data-act="calendar-day" data-key="${day}" class="day ${day.startsWith(month) ? '' : 'outside'} ${day === selection ? 'selected' : ''}" aria-pressed="${day === selection}" aria-label="${longDate(day)}, liczba zleceń: ${scheduled.length}"><span class="day-number ${day === today() ? 'today' : ''}">${Number(day.slice(-2))}</span>${scheduled.length ? `<small class="day-count">${scheduled.length}</small>` : ''}${scheduled.slice(0, 2).map((o) => `<span class="day-event ${o.type}">${esc(o.start)} · ${types[o.type]}</span>`).join('')}</button>`;
      }).join('')}</div></section>
      ${panel(longDate(selection), inDay.length ? `<div class="notices">${inDay.map((o) => `<a class="notice" href="${routeLink('order', o.id)}"><span class="tile blue">${icon('clock', 17)}</span><span><b>${esc(o.start)} · ${esc(o.title)}</b><small>${types[o.type]} · ${esc(assigneeFor(state, o.assignment)?.name ?? 'Bez przydziału')}</small></span>${icon('chevron', 15)}</a>`).join('')}</div>` : empty('Brak zleceń w tym dniu.', 'calendar'))}</div>`;
  }

  function clients() {
    return `${heading('Klienci', 'Kontakty, obiekty i historia zleceń.', button('Nowy klient', 'new-client', 'plus', 'primary'))}<div class="card-grid">${state.clients.map((c) => `<article class="panel entity"><span class="tile blue">${icon('clients', 22)}</span><h2>${actionLink(esc(c.name), 'client', c.id)}</h2><p>${esc(c.sites[0]?.address)}</p><div class="entity-foot"><span>Obiekty: ${c.sites.length}</span><span>Zlecenia: ${state.orders.filter((o) => o.clientId === c.id).length}</span></div></article>`).join('')}</div>`;
  }

  function clientDetails(id) {
    const client = state.clients.find((c) => c.id === id);
    if (!client) return empty('Nie znaleziono klienta.', 'clients');
    const list = state.orders.filter((o) => o.clientId === id).sort((a, b) => byTime(b, a));
    const k = client.contract;
    const year = today().slice(0, 4);
    const revenue = canMoney() ? list.filter((o) => o.status === 'closed' && o.completedAt?.startsWith(year)).reduce((sum, o) => sum + costOf(o).net, 0) : 0;
    const eqs = state.equipment.filter((e) => e.clientId === id);
    const contractPanel = panel('Umowa serwisowa', k ? `<div class="panel-body contract"><b>${esc(k.number)}</b><span>${longDate(k.from)} – ${longDate(k.until)}${k.until < today() ? ' <span class="sla late">wygasła</span>' : ''}</span><div class="contract-grid"><span><small>Poziom SLA</small><b>${k.level === 'premium' ? 'Premium' : 'Standard'}</b></span><span><small>Stawka</small><b>${zl(k.hourRate)}/h</b></span><span><small>Rabat</small><b>${nf(k.discount)}%</b></span></div></div>` : `<div class="panel-body"><p class="muted">Brak umowy — obowiązują domyślne stawki i czasy SLA.</p></div>`, canManage() ? button(k ? 'Edytuj' : 'Dodaj umowę', 'edit-contract', k ? 'edit' : 'plus', '', `data-key="${esc(id)}"`) : '');
    const eqPanel = panel('Urządzenia', eqs.length ? `<div class="notices">${eqs.map((e) => { const [lvl, txt] = eqStatus(e); return `<button type="button" class="notice" data-act="show-equipment" data-key="${esc(e.id)}"><span class="tile blue">${icon('equipment', 17)}</span><span><b>${esc(e.name)}</b><small>${esc(e.model)} · <span class="sla ${lvl}">${txt}</span></small></span>${icon('chevron', 15)}</button>`; }).join('')}</div>` : empty('Brak urządzeń.', 'equipment'), canManage() ? button('Dodaj', 'new-equipment', 'plus') : '');
    return `<div class="back">${actionLink('Wszyscy klienci', 'clients')}</div>${heading(esc(client.name), '', button('Nowe zlecenie', 'new-order', 'plus', 'primary', `data-client="${esc(id)}"`))}${canMoney() ? `<div class="mini-stats"><span><b>${list.length}</b>zleceń</span><span><b>${list.filter((o) => o.status !== 'closed').length}</b>otwartych</span><span><b>${zl0(revenue)}</b>przychód ${year}</span><span><b>${eqs.length}</b>urządzeń</span></div>` : ''}<div class="details-grid"><div class="stack">${panel('Historia zleceń', orderTable(list.slice(0, 40)))}</div><div class="stack">${contractPanel}${eqPanel}${panel('Dane kontaktowe', `<div class="panel-body contact-links"><a href="${tel(client.phone)}">${icon('phone', 17)}${esc(client.phone)}</a><a href="mailto:${esc(client.email)}">${icon('mail', 17)}${esc(client.email)}</a></div>`)}${panel('Obiekty', `<div class="panel-body sites">${client.sites.map((s) => `<details><summary>${esc(s.name)}</summary><a target="_blank" rel="noopener" href="${map(s.address)}">${esc(s.address)}</a><small>Zakończone zlecenia</small>${list.filter((o) => o.siteId === s.id && o.status === 'closed').map((o) => actionLink(`${code(o)} · ${esc(o.title)}`, 'order', o.id)).join('') || '<span class="muted">Brak zakończonych zleceń.</span>'}</details>`).join('')}</div>`, button('Dodaj obiekt', 'new-site', 'plus', '', `data-key="${esc(id)}"`))}</div></div>`;
  }

  function team() {
    const crews = state.teams.map((t) => `<article class="panel entity"><span class="tile ${t.color}">${icon('team', 22)}</span><h2>${actionLink(esc(t.name), 'crew', t.id)}</h2><p>${esc(t.specialty)}</p>${(() => { const w = monday(today()); const u = C.utilization(state.orders.filter((o) => o.assignment === `team:${t.id}`), w, shift(w, 4), state.settings); return `<div class="util"><span class="meter ${u.pct > 100 ? 'over' : u.pct >= 80 ? 'high' : ''}"><i style="width:${Math.min(100, u.pct)}%"></i></span><small>Obłożenie tygodnia: ${nf(u.pct, 0)}% (${nf(u.planned, 1)} z ${u.capacity} h)</small></div>`; })()}<div class="entity-foot"><span>Pracownicy: ${state.people.filter((p) => p.teamId === t.id).length}</span><span>Otwarte: ${state.orders.filter((o) => o.assignment === `team:${t.id}` && o.status !== 'closed').length}</span></div></article>`).join('');
    return `${heading('Zespół', 'Ekipy, pracownicy i ich przydziały.', canManage() ? `${button('Dodaj ekipę', 'new-team', 'plus')}${button('Dodaj pracownika', 'new-person', 'plus', 'primary')}` : '')}<h2 class="section-title">Ekipy</h2><div class="card-grid">${crews || `<p class="muted">Brak ekip. Dodaj pierwszą ekipę, aby planować zlecenia.</p>`}</div><h2 class="section-title">Pracownicy <small>${state.people.length}</small></h2><div class="card-grid">${state.people.map((p, i) => `<article class="panel entity">${avatar(p.name, ['blue','teal','purple'][i % 3])}<h2>${actionLink(esc(p.name), 'person', p.id)}</h2><p>${esc(p.title)}${p.teamId ? ` · ${esc(state.teams.find((t) => t.id === p.teamId)?.name ?? '')}` : ''}</p>${canManage() ? `<button type="button" class="text-link linkish" data-act="edit-person" data-key="${esc(p.id)}">Edytuj</button>` : ''}<a class="entity-contact" href="${tel(p.phone)}">${icon('phone', 16)}${esc(p.phone)}</a></article>`).join('')}</div>`;
  }

  function teamDetails(id, crew) {
    const member = crew ? state.teams.find((t) => t.id === id) : personFor(state, id);
    if (!member) return empty('Nie znaleziono członka zespołu.', 'team');
    const list = state.orders.filter((o) => crew ? o.assignment === `team:${id}` : assignedTo(state, o, id));
    const contact = crew ? `<div class="team-mini">${state.people.filter((p) => p.teamId === id).map((p) => `<a href="${routeLink('person', p.id)}">${avatar(p.name, member.color)}<div><b>${esc(p.name)}</b><small>${esc(p.title)}</small></div>${icon('chevron', 15)}</a>`).join('')}</div>` : `<div class="panel-body contact-links"><a href="${tel(member.phone)}">${icon('phone', 17)}${esc(member.phone)}</a><a href="mailto:${esc(member.email)}">${icon('mail', 17)}${esc(member.email)}</a></div>`;
    return `<div class="back">${actionLink('Wróć do zespołu', 'team')}</div>${heading(esc(member.name), esc(member.specialty ?? member.title))}<div class="details-grid"><div>${panel('Przydzielone zlecenia', orderTable(list))}</div><div>${panel(crew ? 'Członkowie ekipy' : 'Dane kontaktowe', contact)}</div></div>`;
  }

  function gallery(photos) {
    if (!photos?.length) return '<p class="muted">Brak zdjęć.</p>';
    return `<div class="photos">${photos.map((photo) => {
      if (!photo.blob) return photo.id ? `<button type="button" class="photo" data-act="photo" data-remote="${esc(photo.id)}" data-name="${esc(photo.name)}" aria-label="Powiększ zdjęcie ${esc(photo.name)}"><img data-photo-id="${esc(photo.id)}" alt="${esc(photo.name)}"></button>` : '';
      const url = URL.createObjectURL(photo.blob);
      const index = images.push(url) - 1;
      return `<button type="button" class="photo" data-act="photo" data-key="${index}" data-name="${esc(photo.name)}" aria-label="Powiększ zdjęcie ${esc(photo.name)}"><img src="${url}" alt="${esc(photo.name)}" loading="lazy"></button>`;
    }).join('')}</div>`;
  }

  function orderDetails(id) {
    const o = viewOrders().find((item) => item.id === id);
    if (!o) return empty('Nie znaleziono zlecenia lub nie jest ono przydzielone temu pracownikowi.');
    const key = `data-key="${esc(id)}"`;
    const client = clientFor(state, o);
    const site = siteFor(state, o);
    const assignee = assigneeFor(state, o.assignment);
    const controls = [];
    if (canManage() && !['review','closed'].includes(o.status)) controls.push(button('Edytuj', 'edit-order', 'edit', '', key));
    if (canManage() && ['new','assigned','moved'].includes(o.status)) controls.push(button('Przełóż', 'move-order', 'calendar', '', key));
    if (staff() && ['assigned','moved'].includes(o.status) && !o.log?.some((l) => l.state === 'travel')) controls.push(button('W drodze', 'travel', 'truck', '', key));
    if (staff() && ['assigned','moved'].includes(o.status)) controls.push(button('Na miejscu — rozpocznij', 'begin', 'play', 'primary', key));
    if (staff() && ['active','returned'].includes(o.status)) controls.push(button(o.report ? 'Uzupełnij raport' : 'Wypełnij raport', 'edit-report', 'reports', 'primary', key));
    if (canReview() && o.status === 'review') controls.push(button('Zwróć do poprawy','return-report','note','',key), button('Zaakceptuj raport','approve-report','check','primary',key));
    if (o.report?.submittedAt) controls.push(`<a class="btn" href="${routeLink('protocol', o.id)}">${icon('print', 17)}<span>Protokół odbioru</span></a>`);
    const report = o.report;
    const reportPanel = report ? panel('Raport z wykonania', `<div class="panel-body report-detail">
      ${report.decision ? `<div class="callout ${o.status === 'returned' ? 'rose' : 'teal'}">${icon(o.status === 'returned' ? 'alert' : 'check', 19)}<div><b>${o.status === 'returned' ? 'Powód zwrotu' : 'Uwagi kierownika'}</b><p>${esc(report.decision)}</p></div></div>` : ''}
      <h3>Wykonane prace</h3><p class="preserve">${esc(report.work || 'Brak opisu.')}</p><h3>Etapy prac</h3><ul class="checks">${checklists[o.type].map((check) => `<li>${report.checks.includes(check) ? `<span class="check-icon">${icon('check', 15)}</span>` : '<span class="check-icon unchecked"></span>'}${esc(check)}</li>`).join('')}</ul>
      ${report.notes ? `<h3>Uwagi i problemy</h3><p class="preserve">${esc(report.notes)}</p>` : ''}
      <div class="photo-pair"><div><h3>Przed pracą</h3>${gallery(report.before)}</div><div><h3>Po pracy</h3>${gallery(report.after)}</div></div>
      ${report.signature ? `<h3>Podpis klienta</h3><div class="signature-view"><img src="${esc(report.signature.image)}" alt="Podpis klienta"><span>${esc(report.signature.name)} · ${stamp(report.signature.at)}</span></div>` : ''}
      ${report.submittedAt ? `<p class="muted">Wysłano: ${stamp(report.submittedAt)}</p>` : ''}</div>`) : '';
    return `<div class="back">${actionLink(staff() ? 'Moje zlecenia' : 'Wszystkie zlecenia', staff() ? 'mine' : 'orders')}</div>
      <div class="detail-label">${code(o)} ${typeTag(o.type)} ${prioTag(o.priority)} ${badge(o.status)} ${slaChip(o)}</div>${heading(esc(o.title), '', controls.join(''))}
      <div class="details-grid"><div class="stack">${panel('Zakres prac', `<div class="panel-body"><p class="preserve">${esc(o.description)}</p></div>`)}${reportPanel}
      ${panel('Komentarze i zdjęcia', `<div class="panel-body"><div class="comment-list">${o.comments.map((item) => `<article><div><b>${esc(item.by)}</b><small>${stamp(item.at)}</small></div><p class="preserve">${esc(item.text)}</p></article>`).join('') || '<p class="muted">Brak komentarzy.</p>'}</div><h3>Zdjęcia zlecenia</h3>${gallery(o.photos)}</div>`, button('Dodaj', 'comment', 'plus', '', key))}</div>
      <div class="stack">${slaPanel(o)}${canMoney() ? financePanel(o) : ''}${workPanel(o)}${panel('Szczegóły zlecenia', `<div class="panel-body details-list"><div>${icon('clients', 19)}<div><small>Klient i obiekt</small><b>${staff() ? esc(client.name) : actionLink(esc(client.name), 'client', client.id)}</b><span>${esc(site.name)}</span></div></div><div>${icon('pin', 19)}<div><small>Adres</small><span>${esc(site.address)}</span></div></div><div>${icon('calendar', 19)}<div><small>Termin</small><b>${longDate(o.date)}, ${esc(o.start)}</b></div></div><div>${icon('team', 19)}<div><small>Wykonawca</small><b>${esc(assignee?.name ?? 'Bez przydziału')}</b></div></div>${o.equipmentId ? (() => { const eq = state.equipment.find((e) => e.id === o.equipmentId); return eq ? `<div>${icon('equipment', 19)}<div><small>Urządzenie</small><b>${esc(eq.name)}</b><span>${esc(eq.model)} · ${esc(eq.serial)}</span></div></div>` : ''; })() : ''}<div>${icon('clock', 19)}<div><small>Planowany czas</small><b>${nf(o.duration, 2)} h</b></div></div><div class="contact-actions"><a class="btn" target="_blank" rel="noopener" href="${map(site.address)}">${icon('pin', 17)}Otwórz mapę</a><a class="btn" href="${tel(o.phone)}">${icon('phone', 17)}${esc(o.phone)}</a></div></div>`)}
      ${panel('Historia zmian', `<ol class="timeline">${[...o.history].reverse().map((entry) => `<li><b>${esc(entry.label)}</b><small>${esc(entry.by)} · ${stamp(entry.at)}</small>${entry.detail ? `<p>${esc(entry.detail)}</p>` : ''}</li>`).join('')}</ol>`)}</div></div>`;
  }

  function slaPanel(o) {
    const x = slaOf(o);
    if (!x) return '';
    const contract = contractFor(state, o);
    const bar = (label, part, done, extra) => {
      const pct = Math.min(100, Math.round(part.used * 100));
      const text = done ? (part.level === 'met' ? 'Dotrzymano' : 'Przekroczono') : part.level === 'late' ? 'Po terminie' : `Wykorzystano ${pct}%`;
      return `<div class="sla-row"><div class="sla-label"><b>${label}</b><span class="sla ${part.level}">${text}</span></div><div class="sla-bar ${part.level}"><i style="width:${pct}%"></i></div><small>Termin: ${stamp(part.due)}${extra ? ` · ${extra}` : ''}</small></div>`;
    };
    return panel('SLA', `<div class="panel-body">${bar(`Reakcja · ${nf(x.targets.react, 2)} h rob.`, x.reaction, Boolean(o.assignedAt), o.assignedAt ? `przydzielono po ${hm(x.reaction.minutes)}` : '')}${bar(`Realizacja · ${nf(x.targets.fix, 2)} h rob.`, x.resolution, Boolean(o.completedAt), o.completedAt ? '' : `zostało ${hm(x.resolution.minutesLeft)} roboczych`)}<p class="muted small">${prioTag(o.priority)} ${contract ? `Umowa ${esc(contract.number)} · ${contract.level === 'premium' ? 'Premium (czasy ×0,5)' : 'Standard'}` : 'Bez umowy — czasy domyślne'} · liczone w godzinach pracy ${state.settings.workday.start}:00–${state.settings.workday.end}:00, bez weekendów i świąt.</p></div>`);
  }
  function financePanel(o) {
    const c = costOf(o);
    const row = (label, qty, cost, sale) => `<tr><td>${label}${qty ? `<small>${qty}</small>` : ''}</td><td>${zl(cost)}</td><td>${zl(sale)}</td></tr>`;
    const estimate = !o.report?.submittedAt;
    return panel(estimate ? 'Kosztorys (szacunek)' : 'Rozliczenie', `<div class="panel-body"><table class="money-table"><thead><tr><th></th><th>Koszt</th><th>Sprzedaż</th></tr></thead><tbody>
      ${row('Robocizna', `${nf(c.hours, 2)} h × ${c.people} os. · ${zl(c.rate)}/h${c.discount ? ` · rabat ${nf(c.discount * 100)}%` : ''}`, c.lines.labour.cost, c.lines.labour.sale)}
      ${row('Dojazd', `${nf(c.km)} km`, c.lines.travel.cost, c.lines.travel.sale)}
      ${row('Materiały', c.lines.materials.list.map((m) => `${esc(m.name)} ${nf(m.qty, 2)} ${esc(m.unit)}`).join(', '), c.lines.materials.cost, c.lines.materials.sale)}
      </tbody><tfoot><tr><td>Razem netto</td><td>${zl(c.cost)}</td><td>${zl(c.net)}</td></tr><tr><td>VAT ${nf(state.settings.vat)}%</td><td></td><td>${zl(c.vat)}</td></tr><tr class="gross"><td>Brutto</td><td></td><td>${zl(c.gross)}</td></tr></tfoot></table>
      <div class="margin-box ${c.marginPct >= 35 ? 'good' : c.marginPct >= 15 ? 'mid' : 'bad'}"><span>Marża</span><b>${zl(c.margin)}</b><em>${nf(c.marginPct)}%</em></div></div>`);
  }
  function workPanel(o) {
    const log = o.log ?? [];
    const names = { travel: 'W drodze', onsite: 'Na miejscu', done: 'Zakończono' };
    if (!log.length && !o.report) return '';
    const travel = log.find((l) => l.state === 'travel'), onsite = log.find((l) => l.state === 'onsite'), done = log.find((l) => l.state === 'done');
    const span = (a, b) => a && b ? hm((Date.parse(b.at) - Date.parse(a.at)) / 60000) : '—';
    return panel('Czas pracy', `<div class="panel-body"><ol class="worklog">${log.map((l) => `<li class="${l.state}"><b>${names[l.state]}</b><small>${stamp(l.at)}</small></li>`).join('')}</ol>
      <div class="work-sum"><span><small>Dojazd</small><b>${span(travel, onsite)}</b></span><span><small>Na miejscu</small><b>${done ? span(onsite, done) : onsite ? 'trwa' : '—'}</b></span><span><small>W raporcie</small><b>${o.report?.hours ? `${nf(o.report.hours, 2)} h` : '—'}</b></span></div></div>`);
  }

  function board() {
    if (boardMode === 'day') return boardDayView();
    const days = Array.from({ length: 6 }, (_, i) => shift(boardStart, i));
    const plannable = (o) => ['new', 'assigned', 'moved'].includes(o.status);
    const open = state.orders.filter((o) => o.status !== 'closed');
    const backlog = open.filter((o) => !o.assignment).sort(byTime);
    const rows = [...state.teams.map((t) => ({ key: `team:${t.id}`, name: t.name, sub: t.specialty, color: t.color, match: (o) => o.assignment === `team:${t.id}` })),
      { key: '', name: 'Pracownicy', sub: 'Zlecenia indywidualne', color: 'purple', match: (o) => o.assignment.startsWith('person:'), solo: true }];
    const card = (o) => `<button type="button" class="board-card ${o.type} ${o.status}" data-act="plan" data-key="${esc(o.id)}" ${plannable(o) ? `draggable="true" data-drag="${esc(o.id)}"` : ''}><span class="board-time">${esc(o.start)} · ${code(o)}</span><b>${esc(o.title)}</b><small>${esc(clientFor(state, o)?.name)}${o.assignment.startsWith('person:') ? ` · ${esc(assigneeFor(state, o.assignment)?.name)}` : ''}</small>${badge(o.status)}</button>`;
    const head = days.map((d) => `<div class="board-day ${d === today() ? 'today' : ''}"><b>${format(d, { weekday: 'short' })}</b><span>${shortDate(d)}</span></div>`).join('');
    const body = rows.map((r) => `<div class="board-crew">${avatar(r.name.replace('Ekipa ', ''), r.color)}<div><b>${esc(r.name)}</b><small>${esc(r.sub)}</small></div></div>${days.map((d) => {
      const list = open.filter((o) => r.match(o) && o.date === d).sort(byTime);
      const load = r.solo ? 0 : C.utilization(list, d, d, state.settings).pct;
      return `<div class="board-cell ${d === today() ? 'today' : ''} ${C.conflicts(list).size ? 'has-conflict' : ''}" ${r.solo ? '' : `data-drop="${r.key}" data-date="${d}"`}>${list.map(card).join('')}${r.solo ? '' : `<button type="button" class="board-add" data-act="new-order" data-assign="${r.key}" data-date="${d}" aria-label="Nowe zlecenie: ${esc(r.name)}, ${longDate(d)}">${icon('plus', 15)}</button>`}${!r.solo && list.length ? `<span class="board-load ${load > 100 ? 'over' : load >= 80 ? 'high' : ''}" title="Obłożenie dnia">${nf(load, 0)}%</span>` : ''}</div>`;
    }).join('')}`).join('');
    return `${heading('Dyspozytor', 'Plan tygodnia ekip. Przeciągnij zlecenie na ekipę i dzień albo dotknij karty, aby je zaplanować.', `${modeSwitch()}${button('', 'board-week', 'left', 'icon-only', 'data-offset="-7" aria-label="Poprzedni tydzień"')}${button('Ten tydzień', 'board-week', 'calendar', '', 'data-offset="0"')}${button('', 'board-week', 'chevron', 'icon-only', 'data-offset="7" aria-label="Następny tydzień"')}${newOrder()}`)}
      <div class="board-layout"><section class="panel backlog" data-drop="" data-date=""><div class="panel-head"><div><h2>Do zaplanowania</h2><p>Zlecenia bez ekipy</p></div><b class="nav-count dark">${backlog.length}</b></div><div class="backlog-list">${backlog.map(card).join('') || empty('Wszystko zaplanowane.', 'check')}</div></section>
      <section class="panel board-wrap"><div class="board-scroll"><div class="board-grid"><div class="board-corner">${format(boardStart, { month: 'long', year: 'numeric' })}</div>${head}${body}</div></div></section></div>`;
  }

  const modeSwitch = () => `<label class="select">${icon('board', 17)}<select id="board-mode" aria-label="Widok">${option('week', 'Tydzień', boardMode)}${option('day', 'Dzień (godziny)', boardMode)}</select>${icon('down', 14)}</label>`;
  function boardDayView() {
    const { start: ws, end: we } = state.settings.workday;
    const from = ws - 1, to = we + 1, span = (to - from) * 60;
    const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
    const open = state.orders.filter((o) => o.date === boardDay);
    const rows = [...state.teams.map((t) => ({ key: `team:${t.id}`, name: t.name, color: t.color, list: open.filter((o) => o.assignment === `team:${t.id}`) })),
      ...state.people.filter((p) => open.some((o) => o.assignment === `person:${p.id}`)).map((p) => ({ key: `person:${p.id}`, name: p.name, color: 'purple', list: open.filter((o) => o.assignment === `person:${p.id}`) }))];
    const unassigned = state.orders.filter((o) => !o.assignment && o.status !== 'closed').sort(byTime);
    const hours = Array.from({ length: to - from }, (_, i) => from + i);
    const nowLocal = C.toLocal(Date.now());
    const nowMin = nowLocal.getUTCHours() * 60 + nowLocal.getUTCMinutes();
    const nowLine = boardDay === today() && nowMin >= from * 60 && nowMin <= to * 60 ? `<i class="gantt-now" style="left:${(nowMin - from * 60) / span * 100}%"></i>` : '';
    const body = rows.map((r) => {
      const bad = C.conflicts(r.list);
      const load = C.utilization(r.list, boardDay, boardDay, state.settings);
      return `<div class="gantt-crew">${avatar(r.name.replace('Ekipa ', ''), r.color)}<div><b>${esc(r.name)}</b><small class="${load.pct > 100 ? 'over' : ''}">${nf(load.planned, 2)} h · ${nf(load.pct, 0)}%</small></div></div>
        <div class="gantt-track">${hours.map((h) => `<span class="gantt-hour ${h < ws || h >= we ? 'off' : ''}"></span>`).join('')}${nowLine}${r.list.map((o) => {
          const left = Math.max(0, (toMin(o.start) - from * 60) / span * 100), width = Math.max(4, Number(o.duration) * 60 / span * 100);
          return `<button type="button" class="gantt-job ${o.type} ${o.status} ${bad.has(o.id) ? 'conflict' : ''}" style="left:${left}%;width:${Math.min(width, 100 - left)}%" data-act="plan" data-key="${esc(o.id)}" title="${esc(o.start)} · ${esc(o.title)} (${nf(o.duration, 2)} h)"><b>${esc(o.start)} ${esc(o.title)}</b><small>${esc(clientFor(state, o)?.name)}</small>${bad.has(o.id) ? `<em>${icon('alert', 13)} konflikt</em>` : ''}</button>`;
        }).join('')}</div>`;
    }).join('');
    return `${heading('Dyspozytor', `Plan godzinowy na ${longDate(boardDay)}. Czerwona ramka oznacza nakładające się zlecenia; procent to obłożenie dnia pracy.`, `${modeSwitch()}${button('', 'board-day', 'left', 'icon-only', 'data-offset="-1" aria-label="Poprzedni dzień"')}${button('Dziś', 'board-day', 'calendar', '', 'data-offset="0"')}${button('', 'board-day', 'chevron', 'icon-only', 'data-offset="1" aria-label="Następny dzień"')}${newOrder()}`)}
      <div class="board-layout"><section class="panel backlog"><div class="panel-head"><div><h2>Do zaplanowania</h2><p>Dotknij, aby przydzielić</p></div><b class="nav-count dark">${unassigned.length}</b></div><div class="backlog-list">${unassigned.map((o) => `<button type="button" class="board-card ${o.type}" data-act="plan" data-key="${esc(o.id)}"><span class="board-time">${shortDate(o.date)} · ${code(o)}</span><b>${esc(o.title)}</b><small>${esc(clientFor(state, o)?.name)}</small>${prioTag(o.priority)}</button>`).join('') || empty('Wszystko zaplanowane.', 'check')}</div></section>
      <section class="panel board-wrap"><div class="board-scroll"><div class="gantt" style="--cols:${hours.length}"><div class="gantt-corner">${format(boardDay, { weekday: 'long' })}</div><div class="gantt-head">${hours.map((h) => `<span>${String(h).padStart(2, '0')}:00</span>`).join('')}</div>${body || `<div class="gantt-empty">${empty('Brak zleceń w tym dniu.', 'calendar')}</div>`}</div></div></section></div>`;
  }

  // ---------- Accounts: sign-in screens ----------
  const roleNames = { admin: 'Administrator', manager: 'Kierownik', office: 'Biuro', crew: 'Wykonawca' };
  const inviteLink = (token) => `${SITE}/app/#invite/${token}`;
  function authScreen(mode, info = {}) {
    menu = false;
    const logo = `<div class="auth-logo"><img src="icon-192.png" alt="" onerror="this.remove()"><b>Ostav<span>Desk</span></b></div>`;
    const err = info.error ? `<p class="form-error" role="alert">${esc(info.error)}</p>` : '<p class="form-error" role="alert" hidden></p>';
    const f = (label, name, type = 'text', extra = '') => `<label class="field"><span>${label}</span><input name="${name}" type="${type}" ${extra}></label>`;
    let body = '';
    if (mode === 'login') body = `<h1>Zaloguj się</h1><p class="muted">Konto firmy OstavDesk.</p>${err}<form id="auth-form" data-mode="login">${f('Login (e-mail lub nazwa)', 'login', 'text', 'required autocomplete="username" autocapitalize="none"')}${f('Hasło', 'password', 'password', 'required autocomplete="current-password"')}<button class="btn primary wide" type="submit">Zaloguj się</button></form>
      <div class="auth-links"><button type="button" class="text-link linkish" data-act="auth" data-mode="register">Załóż konto firmy</button><button type="button" class="text-link linkish" data-act="auth" data-mode="recover">Nie pamiętam hasła</button></div>
      <div class="auth-demo"><span>albo</span><button type="button" class="btn wide" data-act="open-demo">${icon('play', 17)}<span>Zobacz wersję demo bez logowania</span></button></div>`;
    if (mode === 'register') body = `<h1>Nowa firma</h1><p class="muted">Zakładasz konto firmy i zostajesz jej administratorem. Pracowników zaprosisz później linkiem lub kodem QR.</p>${err}<form id="auth-form" data-mode="register">${f('Nazwa firmy', 'company', 'text', 'required maxlength="120"')}${f('Imię i nazwisko', 'name', 'text', 'required maxlength="120" autocomplete="name"')}${f('Login (e-mail lub nazwa)', 'login', 'text', 'required maxlength="120" autocomplete="username" autocapitalize="none"')}${f('Hasło (min. 8 znaków)', 'password', 'password', 'required minlength="8" autocomplete="new-password"')}${f('Powtórz hasło', 'password2', 'password', 'required minlength="8" autocomplete="new-password"')}
      <label class="check"><input type="checkbox" name="sample" checked> Dodaj przykładowe dane (klienci, ekipy, zlecenia) — można je później usunąć</label><button class="btn primary wide" type="submit">Utwórz firmę</button></form><div class="auth-links"><button type="button" class="text-link linkish" data-act="auth" data-mode="login">Mam już konto — zaloguj</button></div>`;
    if (mode === 'recover') body = `<h1>Odzyskaj dostęp</h1><p class="muted"><b>Pracownik:</b> poproś administratora firmy o link do zmiany hasła (Administracja → Użytkownicy).<br><b>Administrator:</b> użyj kodu odzyskiwania otrzymanego przy zakładaniu firmy.</p>${err}<form id="auth-form" data-mode="recover">${f('Login administratora', 'login', 'text', 'required autocapitalize="none"')}${f('Kod odzyskiwania', 'code', 'text', 'required placeholder="XXXX-XXXX-XXXX-XXXX" autocapitalize="characters"')}${f('Nowe hasło (min. 8 znaków)', 'password', 'password', 'required minlength="8" autocomplete="new-password"')}<button class="btn primary wide" type="submit">Ustaw nowe hasło</button></form><div class="auth-links"><button type="button" class="text-link linkish" data-act="auth" data-mode="login">Wróć do logowania</button></div>`;
    if (mode === 'invite') body = info.invite ? `<h1>${info.invite.kind === 'reset' ? 'Nowe hasło' : 'Dołącz do firmy'}</h1><p class="muted">${info.invite.kind === 'reset' ? `Ustaw nowe hasło dla konta <b>${esc(info.invite.login)}</b> w firmie <b>${esc(info.invite.company)}</b>.` : `<b>${esc(info.invite.company)}</b> zaprasza: <b>${esc(info.invite.name)}</b> · ${esc(roleNames[info.invite.role] ?? '')}`}</p>${err}
      <form id="auth-form" data-mode="invite" data-token="${esc(info.token)}">${info.invite.kind === 'reset' ? '' : f('Wybierz login (np. imie.nazwisko)', 'login', 'text', 'required maxlength="120" autocomplete="username" autocapitalize="none"')}${f('Hasło (min. 8 znaków)', 'password', 'password', 'required minlength="8" autocomplete="new-password"')}${f('Powtórz hasło', 'password2', 'password', 'required minlength="8" autocomplete="new-password"')}<button class="btn primary wide" type="submit">${info.invite.kind === 'reset' ? 'Zapisz hasło' : 'Utwórz konto'}</button></form>`
      : `<h1>Zaproszenie</h1>${err}<div class="auth-links"><button type="button" class="text-link linkish" data-act="auth" data-mode="login">Przejdź do logowania</button></div>`;
    if (mode === 'owner') body = `<span class="owner-chip">${icon('crown', 15)}Panel właściciela</span><h1>Logowanie właściciela</h1><p class="muted">Tylko dla osoby zarządzającej całą platformą OstavDesk.</p>${err}<form id="auth-form" data-mode="owner">${f('Login', 'login', 'text', 'required autocomplete="username" autocapitalize="none"')}${f('Hasło', 'password', 'password', 'required autocomplete="current-password"')}<button class="btn primary wide" type="submit">Zaloguj się</button></form>
      <div class="auth-links"><button type="button" class="text-link linkish" data-act="auth" data-mode="owner-setup">Mam kod właściciela</button><button type="button" class="text-link linkish" data-act="leave-owner">Wróć</button></div>
      <div class="auth-demo"><button type="button" class="btn wide" data-act="owner-preview">${icon('play', 17)}<span>Zobacz przykładowy panel</span></button></div>`;
    if (mode === 'owner-setup') body = `<span class="owner-chip">${icon('crown', 15)}Panel właściciela</span><h1>Konto właściciela</h1><p class="muted">Wpisz jednorazowy kod z bazy (ważny 24 godziny). Tym samym sposobem ustawisz nowe hasło, jeśli je zapomnisz.</p>${err}<form id="auth-form" data-mode="owner-setup">${f('Kod właściciela', 'code', 'text', 'required placeholder="XXXXX-XXXXX-XXXXX-XXXXX" autocapitalize="characters" autocomplete="off"')}${f('Imię i nazwisko', 'name', 'text', 'required maxlength="120" autocomplete="name"')}${f('Login', 'login', 'text', 'required maxlength="120" autocomplete="username" autocapitalize="none"')}${f('Hasło (min. 10 znaków)', 'password', 'password', 'required minlength="10" autocomplete="new-password"')}${f('Powtórz hasło', 'password2', 'password', 'required minlength="10" autocomplete="new-password"')}<button class="btn primary wide" type="submit">Zapisz konto właściciela</button></form><div class="auth-links"><button type="button" class="text-link linkish" data-act="auth" data-mode="owner">Mam już konto — zaloguj</button></div>`;
    if (mode === 'recovery-code') body = `<h1>Zapisz kod odzyskiwania</h1><p class="muted">Ten kod pozwoli odzyskać konto administratora, jeśli zapomnisz hasła. Pokazujemy go tylko raz — zrób zrzut ekranu lub zapisz w bezpiecznym miejscu.</p><div class="code-box"><b id="recovery-code">${esc(info.code)}</b>${button('Kopiuj', 'copy', 'reports', '', `data-text="${esc(info.code)}"`)}</div><button class="btn primary wide" type="button" data-act="enter-app">Zapisałem kod — przejdź do aplikacji</button>`;
    if (mode === 'welcome-crew') body = `<h1>Konto gotowe</h1><p class="muted">Twój login: <b>${esc(info.login)}</b>. Możesz pracować w przeglądarce albo zainstalować aplikację na Androida i zalogować się tym samym loginem.</p><a class="btn wide" href="${APK_URL}" target="_blank" rel="noopener">${icon('down', 17)}<span>Pobierz aplikację Android</span></a><button class="btn primary wide" type="button" data-act="enter-app">Przejdź do aplikacji</button>`;
    app.innerHTML = `<main class="auth"><section class="auth-card">${logo}${body}</section><p class="auth-foot">OstavDesk · ${new Date().getFullYear()}${mode === 'login' ? ' · <button type="button" class="linkish foot-link" data-act="open-owner">Właściciel platformy</button>' : ''}</p></main>`;
    document.title = 'OstavDesk — logowanie';
    document.querySelector('.auth input')?.focus();
  }
  async function showInvite(token) {
    authScreen('invite', { token, invite: null, error: 'Sprawdzanie zaproszenia…' });
    try { authScreen('invite', { token, invite: await Cloud.inviteInfo(token) }); }
    catch (e) { authScreen('invite', { token, error: e.message }); }
  }
  async function submitAuth(form) {
    const d = Object.fromEntries(new FormData(form));
    const box = form.parentElement.querySelector('.form-error');
    const show = (m) => { box.textContent = m; box.hidden = false; };
    const btn = form.querySelector('button[type=submit]');
    if (d.password2 !== undefined && d.password !== d.password2) { show('Hasła nie są takie same.'); return; }
    btn.disabled = true;
    try {
      const mode = form.dataset.mode;
      if (mode === 'owner') { owner = (await Cloud.ownerLogin(d.login, d.password)).owner; await enterOwner(); }
      if (mode === 'owner-setup') { owner = (await Cloud.ownerSetup(d.code, d.name, d.login, d.password)).owner; await enterOwner(); }
      if (mode === 'login') { await Cloud.login(d.login, d.password); await startCloud(); enterApp(); }
      if (mode === 'recover') { await Cloud.recover(d.login, d.code, d.password); await startCloud(); enterApp(); }
      if (mode === 'register') {
        const r = await Cloud.register(d);
        await startCloud(d.sample ? 'sample' : '');
        authScreen('recovery-code', { code: r.recovery });
      }
      if (mode === 'invite') {
        const r = await Cloud.acceptInvite(form.dataset.token, d.login ?? '', d.password);
        history.replaceState(null, '', location.pathname);
        await startCloud();
        if (r.user.role === 'crew') authScreen('welcome-crew', { login: r.user.login }); else enterApp();
      }
    } catch (e) { show(e.message); btn.disabled = false; }
  }
  async function startCloud(fill = '') {
    authScreen('login', { error: 'Wczytywanie danych firmy…' });
    user = await Cloud.start(repository, onCloud);
    modePref.set('cloud');
    if (fill === 'sample') {
      const company = user.company.name;
      await repository.write((db) => { Object.keys(db).forEach((k) => delete db[k]); Object.assign(db, Ostav.seed(), { company }); });
    }
    applyUser();
    state = await repository.read();
  }
  function applyUser() {
    role = { admin: 'manager', manager: 'manager', office: 'office', crew: 'employee' }[user.role];
    if (user.role === 'crew') employee = user.personId;
    tourStep = -1;
  }
  function onCloud(e) {
    if (e.type === 'status') { syncStatus = e.status; const chip = document.querySelector('.sidebar-bottom .demo-chip'); if (chip && state && !document.querySelector('.auth')) { const tmp = document.createElement('div'); tmp.innerHTML = `<div class="demo-chip sync-${syncStatus}">${icon(syncStatus === 'ok' ? 'check' : syncStatus === 'saving' ? 'refresh' : 'alert', 17)}<div><strong>${esc(user?.company.name ?? '')}</strong><small>${{ ok: 'Dane zsynchronizowane', saving: 'Zapisywanie…', offline: 'Brak internetu — zmiany czekają', error: 'Błąd synchronizacji — spróbujemy ponownie' }[syncStatus]}</small></div></div>`; chip.replaceWith(tmp.firstChild); } }
    if (e.type === 'remote') { repository.read().then((data) => { state = data; if (document.querySelector('.auth')) return; if (modal.open) deferredRefresh = true; else render(); }); }
    if (e.type === 'error') notify(e.message);
    if (e.type === 'logout') { user = null; state = null; authScreen('login', { error: e.message }); }
  }

  // ---------- Administration ----------
  let adminData = null;
  function adminView() {
    return `${heading('Administracja', 'Konta pracowników, zaproszenia, bezpieczeństwo i wykorzystanie miejsca.', button('Zaproś osobę', 'invite', 'plus', 'primary'))}<div id="admin-body">${adminData ? adminBody() : `<div class="panel panel-body"><p class="muted">Wczytywanie…</p></div>`}</div>`;
  }
  async function loadAdmin() {
    try { adminData = await Cloud.users(); const box = document.querySelector('#admin-body'); if (box) box.innerHTML = adminBody(); }
    catch (e) { const box = document.querySelector('#admin-body'); if (box) box.innerHTML = `<div class="panel panel-body"><p class="form-error">${esc(e.message)}</p></div>`; }
  }
  function adminBody() {
    const { users, invites, log, usage } = adminData;
    const pct = usage.quotaMb ? Math.min(100, usage.photosMb / usage.quotaMb * 100) : 0;
    const personName = (id) => personFor(state, id)?.name ?? '';
    const initials = (u) => avatar(u.name, u.role === 'crew' ? 'teal' : u.role === 'office' ? 'blue' : 'purple');
    const rows = users.map((u) => `<tr class="${u.active ? '' : 'off'}"><td><span class="assignee">${initials(u)}<span><b>${esc(u.name)}</b><small>${esc(u.login)}</small></span></span></td><td data-label="Rola"><span class="role-tag ${u.role}">${esc(roleNames[u.role])}</span>${u.personId ? `<small>${esc(state.teams.find((t) => t.id === personFor(state, u.personId)?.teamId)?.name ?? personName(u.personId))}</small>` : ''}</td><td data-label="Status">${u.active ? '<span class="sla ok">Aktywne</span>' : '<span class="sla late">Wyłączone</span>'}</td><td data-label="Ostatnio">${u.lastLogin ? stamp(u.lastLogin) : '—'}</td><td>${isAdmin() ? `<span class="row-actions">${button('Edytuj', 'edit-user', 'edit', '', `data-key="${esc(u.id)}"`)}${u.id !== user.id ? button('Link do hasła', 'reset-user', 'key', '', `data-key="${esc(u.id)}"`) : ''}</span>` : ''}</td></tr>`).join('');
    const levels = [['admin', 'admin', 'Zarządza firmą, kontami i ustawieniami'], ['manager', 'check', 'Kontroluje prace i akceptuje raporty'], ['office', 'orders', 'Tworzy zlecenia i planuje ekipy'], ['crew', 'tool', 'Wykonuje swoje zlecenia i wysyła raporty']];
    return `<div class="admin-stack"><div class="level-grid">${levels.map(([r, ic, text]) => `<div class="level ${r}"><span class="level-icon">${icon(ic, 20)}</span><b>${users.filter((u) => u.active && u.role === r).length}</b><strong>${roleNames[r]}</strong><small>${text}</small></div>`).join('')}</div>
      ${panel('Użytkownicy', `<div class="board-scroll"><table class="order-table users-table"><thead><tr><th>Osoba</th><th>Rola</th><th>Status</th><th>Ostatnie logowanie</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`)}
      ${invites.length ? panel('Zaproszenia i linki do hasła', `<div class="notices">${invites.map((i) => `<div class="notice"><span class="tile amber">${icon(i.kind === 'reset' ? 'key' : 'mail', 17)}</span><span><b>${esc(i.name ?? '')}</b><small>${i.kind === 'reset' ? 'Zmiana hasła' : esc(roleNames[i.role] ?? '')} · ważne do ${stamp(i.expiresAt)}</small></span>${button('Anuluj', 'cancel-invite', 'x', '', `data-key="${esc(i.id)}"`)}</div>`).join('')}</div>`) : ''}
      <div class="admin-two"><div class="admin-stack">${panel('Miejsce na serwerze', `<div class="panel-body"><div class="space-line"><b>${nf(usage.photosMb, 1)} MB</b><span>z ${usage.quotaMb} MB na zdjęcia</span></div><span class="meter ${pct > 95 ? 'over' : pct > 80 ? 'high' : ''}"><i style="width:${pct}%"></i></span><p class="muted small">Zdjęcia: ${usage.photos} · dane: ${nf(usage.dataKb, 0)} KB (${usage.records} rekordów)</p></div>`)}
      ${panel('Bezpieczeństwo', `<div class="panel-body"><ul class="plain sec-list"><li>Hasła są zapisane w bazie tylko jako skrót (bcrypt).</li><li>Po 5 błędnych hasłach konto blokuje się na 15 minut.</li><li>Zaproszenia są jednorazowe i ważne 7 dni, linki do hasła — 2 dni.</li><li>Wykonawca widzi i zmienia tylko swoje zlecenia; biuro nie zmienia ustawień.</li></ul>${isAdmin() ? `<div class="contact-actions">${button('Nowy kod odzyskiwania', 'new-recovery', 'key')}</div>` : ''}</div>`)}</div>
      ${panel('Dziennik bezpieczeństwa', `<ol class="timeline log-scroll">${log.slice(0, 30).map((l) => `<li><b>${esc(l.text)}</b><small>${esc(l.user ?? 'system')} · ${stamp(l.at)}</small></li>`).join('')}</ol>`)}</div></div>`;
  }

  // ---------- Platform owner (above all companies) ----------
  const DB_LIMIT_MB = 500; // Supabase free plan, shared with the game
  let owner = null, ownerData = null, ownerFilter = 'all', ownerQuery = '';
  async function openOwner() {
    Cloud.stop();
    user = null; state = null; menu = false;
    if (location.hash !== '#owner') history.replaceState(null, '', '#owner');
    const saved = Cloud.ownerSession();
    if (!saved?.token) { authScreen('owner'); return; }
    owner = saved.owner;
    await enterOwner();
  }
  async function enterOwner() {
    history.replaceState(null, '', '#owner');
    ownerData = null;
    ownerFilter = 'all'; ownerQuery = '';
    renderOwner();
    await loadOwner();
  }
  async function leaveOwner() {
    owner = null; ownerData = null;
    history.replaceState(null, '', '#dashboard');
    if (!Cloud.session()?.token) { authScreen('login'); return; }
    try { await startCloud(); enterApp(); } catch (e) { user = null; state = null; authScreen('login', { error: e.message }); }
  }
  async function loadOwner() {
    if (!owner || owner.preview) return;
    try { ownerData = await Cloud.ownerOverview(); if (owner) renderOwner(); }
    catch (e) {
      if (e.code === 'SESSION') { owner = null; ownerData = null; authScreen('owner', { error: e.message }); return; }
      if (ownerData) notify(e.message); else renderOwner(e.message);
    }
  }
  function ownerSample() {
    const at = (h) => new Date(Date.now() - h * 3600000).toISOString();
    const c = (id, name, adminName, days, crew, orders, open, mb, hours, blocked) => ({ id, name, createdAt: at(days * 24), blockedAt: blocked ? at(30) : null, blockReason: blocked ? 'Brak płatności' : null, quotaMb: 150, admin: { name: adminName, login: 'admin' + id }, users: crew + 3, activeUsers: crew + 3, admins: 1, managers: 1, office: 1, crew, orders, openOrders: open, dataKb: orders * 1.1, photos: Math.round(mb * 5), photosMb: mb, lastActivity: at(hours) });
    return { dbMb: 243, companies: [c('1', 'Klimat Serwis Sp. z o.o.', 'Ewa Sowa', 64, 12, 412, 38, 96.4, 0.3), c('2', 'Instal-Bud Wrocław', 'Marek Lis', 31, 6, 148, 21, 139.2, 5), c('3', 'Zielony Dach', 'Anna Kowal', 12, 4, 37, 9, 11.8, 27), c('4', 'Wod-Kan Express', 'Piotr Wilk', 88, 3, 64, 2, 40.1, 700, true)], log: [{ at: at(2), text: 'Logowanie właściciela' }, { at: at(30), text: 'Zablokowano firmę: Wod-Kan Express — Brak płatności' }, { at: at(200), text: 'Limit zdjęć Instal-Bud Wrocław: 100 → 150 MB' }] };
  }
  function ago(iso) {
    if (!iso) return 'brak aktywności';
    const min = Math.max(0, (Date.now() - Date.parse(iso)) / 60000);
    if (min < 60) return min < 2 ? 'przed chwilą' : `${Math.round(min)} min temu`;
    if (min < 1440) return `${Math.round(min / 60)} godz. temu`;
    const d = Math.round(min / 1440);
    return d === 1 ? 'wczoraj' : d < 60 ? `${d} dni temu` : stamp(iso).split(',')[0];
  }
  function ownerCompanies() {
    const q = ownerQuery.trim().toLocaleLowerCase('pl');
    const list = ownerData.companies.filter((c) => (ownerFilter === 'all' || (ownerFilter === 'blocked') === Boolean(c.blockedAt)) && (!q || `${c.name} ${c.admin?.name ?? ''} ${c.admin?.login ?? ''}`.toLocaleLowerCase('pl').includes(q)));
    if (!ownerData.companies.length) return `<div class="panel">${empty('Nie ma jeszcze żadnej firmy. Pojawi się tutaj, gdy klient założy konto.', 'clients')}</div>`;
    if (!list.length) return `<div class="panel">${empty('Brak firm pasujących do wyszukiwania.', 'clients')}</div>`;
    return `<div class="company-grid">${list.map((c) => {
      const pct = c.quotaMb ? Math.min(100, c.photosMb / c.quotaMb * 100) : 0;
      return `<article class="panel company ${c.blockedAt ? 'blocked' : ''}"><header>${avatar(c.name, 'blue')}<div><h3>${esc(c.name)}</h3><small>od ${longDate(new Date(c.createdAt).toLocaleDateString('en-CA', { timeZone: 'Europe/Warsaw' }))}</small></div>${c.blockedAt ? '<span class="sla late">Zablokowana</span>' : '<span class="sla ok">Aktywna</span>'}</header>
        ${c.blockedAt && c.blockReason ? `<p class="block-note">${icon('lock', 15)}<span>${esc(c.blockReason)}</span></p>` : ''}
        <div class="company-numbers"><span><b>${c.activeUsers}</b><small>aktywne konta</small></span><span><b>${c.orders}</b><small>zlecenia</small></span><span><b>${c.openOrders}</b><small>otwarte</small></span></div>
        <div class="company-space"><div><small>Zdjęcia</small><small>${nf(c.photosMb, 1)} / ${c.quotaMb} MB</small></div><span class="meter ${pct > 95 ? 'over' : pct > 80 ? 'high' : ''}"><i style="width:${pct}%"></i></span></div>
        <footer><div><small>Administrator</small><b>${esc(c.admin?.name ?? '—')}</b><small>${esc(c.admin?.login ?? '')} · ${ago(c.lastActivity)}</small></div>${button('Zarządzaj', 'owner-company', 'settings', '', `data-key="${esc(c.id)}"`)}</footer></article>`;
    }).join('')}</div>`;
  }
  function renderOwner(error = '') {
    const top = `<header class="owner-top"><div class="auth-logo"><img src="icon-192.png" alt="" onerror="this.remove()"><b>Ostav<span>Desk</span></b></div><span class="owner-chip">${icon('crown', 15)}<span>Właściciel</span></span><div class="owner-actions">${owner.preview ? '' : `${button('Odśwież', 'owner-refresh', 'refresh', '', 'aria-label="Odśwież"')}${button('Hasło', 'owner-password', 'key', '', 'aria-label="Zmień hasło"')}`}${button(owner.preview ? 'Zamknij' : 'Wyloguj', 'owner-logout', 'logout', '', `aria-label="${owner.preview ? 'Zamknij' : 'Wyloguj'}"`)}</div></header>`;
    document.title = 'OstavDesk — panel właściciela';
    if (!ownerData) { app.innerHTML = `<div class="owner">${top}<main><div class="panel panel-body">${error ? `<p class="form-error" role="alert">${esc(error)}</p>` : '<p class="muted">Wczytywanie firm…</p>'}</div></main></div>`; return; }
    const { companies, log, dbMb } = ownerData;
    const sum = (key) => companies.reduce((n, c) => n + Number(c[key] ?? 0), 0);
    const blocked = companies.filter((c) => c.blockedAt).length;
    const dbPct = Math.min(100, dbMb / DB_LIMIT_MB * 100);
    const tile = (ic, value, label, extra = '') => `<div class="metric"><span class="metric-top"><span class="tile">${icon(ic, 20)}</span></span><strong>${value}</strong>${extra}<span>${label}</span></div>`;
    const tabs = [['all', 'Wszystkie', companies.length], ['active', 'Aktywne', companies.length - blocked], ['blocked', 'Zablokowane', blocked]];
    app.innerHTML = `<div class="owner">${top}<main id="content" tabindex="-1">
      ${owner.preview ? `<p class="preview-note">${icon('info', 16)}<span>Przykładowe dane. Prawdziwe firmy zobaczysz po zalogowaniu.</span></p>` : ''}
      ${heading('Panel właściciela', 'Wszystkie firmy korzystające z OstavDesk. Widzisz liczby i kontakt do administratora, bez treści zleceń i zdjęć klientów.')}
      <div class="metrics">${tile('clients', companies.length, 'Firmy')}${tile('team', sum('activeUsers'), 'Aktywne konta')}${tile('orders', sum('orders'), 'Zlecenia')}${tile('db', `${nf(dbMb, 0)} MB`, `Baza z ${DB_LIMIT_MB} MB, wspólna z grą`, `<div class="meter ${dbPct > 95 ? 'over' : dbPct > 80 ? 'high' : ''}"><i style="width:${dbPct}%"></i></div>`)}</div>
      <div class="owner-tools"><div class="tabs" role="group" aria-label="Filtr firm">${tabs.map(([v, l, n]) => `<button type="button" class="${ownerFilter === v ? 'selected' : ''}" aria-pressed="${ownerFilter === v}" data-act="owner-filter" data-value="${v}">${l} ${n}</button>`).join('')}</div><input id="owner-search" type="search" placeholder="Szukaj firmy lub administratora" aria-label="Szukaj firmy" value="${esc(ownerQuery)}"></div>
      <div id="owner-list">${ownerCompanies()}</div>
      ${panel('Dziennik właściciela', log.length ? `<ol class="timeline log-scroll">${log.map((l) => `<li><b>${esc(l.text)}</b><small>${stamp(l.at)}</small></li>`).join('')}</ol>` : empty('Brak wpisów.', 'reports'))}
      </main></div>`;
  }
  function ownerCompanyForm(c) {
    const row = (l, v) => `<div><dt>${l}</dt><dd>${v}</dd></div>`;
    dialog(esc(c.name), `<dl class="company-facts">${row('Administrator', `${esc(c.admin?.name ?? '—')} (${esc(c.admin?.login ?? '')})`)}${row('Aktywne konta', `administratorzy ${c.admins}, kierownicy ${c.managers}, biuro ${c.office}, wykonawcy ${c.crew}`)}${row('Zlecenia', `${c.orders}, w tym otwarte ${c.openOrders}`)}${row('Miejsce', `zdjęcia ${nf(c.photosMb, 1)} MB (${c.photos}), dane ${nf(c.dataKb, 0)} KB`)}${row('Ostatnia aktywność', c.lastActivity ? stamp(c.lastActivity) : '—')}</dl>
      <div class="form-grid">${field('Dostęp firmy', select('blocked', 'Dostęp', option('no', 'Aktywny', c.blockedAt ? 'yes' : 'no') + option('yes', 'Zablokowany', c.blockedAt ? 'yes' : 'no'), true))}${field('Limit zdjęć (MB)', input('quota', c.quotaMb, 'number', 'min="10" max="100000" step="10" required'))}</div>
      <div class="block-reason" ${c.blockedAt ? '' : 'hidden'}>${field('Powód blokady (zobaczą go pracownicy firmy)', input('reason', c.blockReason ?? '', 'text', 'maxlength="200" placeholder="np. Brak płatności"'))}<p class="muted small">Blokada działa od razu: nikt z firmy nie zaloguje się ani nie zapisze zmian. Dane zostają i wrócą po odblokowaniu.</p></div>`,
      submitButton('Zapisz'), async (data) => {
        const blocked = data.get('blocked') === 'yes', reason = String(data.get('reason') ?? '').trim(), quota = Number(data.get('quota'));
        if (owner.preview) Object.assign(c, { blockedAt: blocked ? c.blockedAt ?? new Date().toISOString() : null, blockReason: blocked ? reason : null, quotaMb: quota });
        else { await Cloud.ownerCompany(c.id, blocked, reason, quota); await loadOwner(); }
        notify('Zapisano ustawienia firmy.');
      });
  }
  function ownerPasswordForm() {
    dialog('Zmień hasło właściciela', `${field('Obecne hasło', input('old', '', 'password', 'required autocomplete="current-password"'))}${field('Nowe hasło (min. 10 znaków)', input('new1', '', 'password', 'required minlength="10" autocomplete="new-password"'))}${field('Powtórz nowe hasło', input('new2', '', 'password', 'required minlength="10" autocomplete="new-password"'))}`,
      submitButton('Zmień hasło'), async (data) => {
        if (data.get('new1') !== data.get('new2')) throw new Error('Nowe hasła nie są takie same.');
        await Cloud.ownerPassword(data.get('old'), data.get('new1'));
        notify('Hasło zmienione. Inne urządzenia zostały wylogowane.');
      });
  }
  function inviteForm() {
    const roles = isAdmin() ? ['crew', 'office', 'manager', 'admin'] : ['crew', 'office'];
    const linked = new Set((adminData?.users ?? []).map((u) => u.personId).filter(Boolean));
    dialog('Zaproś osobę', `<p class="muted small">Utworzymy jednorazowy link (ważny 7 dni). Wyślij go albo pokaż kod QR — osoba sama ustawi login i hasło.</p>
      ${field('Rola', select('role', 'Rola', roles.map((r) => option(r, roleNames[r], 'crew')).join(''), true))}
      ${field('Pracownik z zespołu (wymagany dla wykonawcy)', select('person', 'Pracownik', option('', '— wybierz —') + state.people.map((p) => option(p.id, `${p.name}${p.teamId ? ` · ${state.teams.find((t) => t.id === p.teamId)?.name ?? ''}` : ''}${linked.has(p.id) ? ' (ma już konto)' : ''}`)).join('') + option('__new', '+ Nowy pracownik…')))}
      <div class="new-person" hidden><div class="form-grid">${field('Imię i nazwisko', input('newName', '', 'text', 'maxlength="100"'))}${field('Ekipa', select('newTeam', 'Ekipa', option('', 'Bez ekipy') + state.teams.map((t) => option(t.id, t.name)).join('')))}</div></div>
      ${field('Imię i nazwisko (dla biura / kierownika)', input('name', '', 'text', 'maxlength="120"'))}`,
      submitButton('Utwórz zaproszenie'), async (data) => {
        const r = data.get('role');
        let personId = data.get('person');
        let name = String(data.get('name') || '').trim();
        if (personId === '__new') {
          const nn = String(data.get('newName') || '').trim();
          if (!nn) throw new Error('Podaj imię i nazwisko nowego pracownika.');
          let created = '';
          state = await repository.write((db) => { created = actions.savePerson(db, { name: nn, title: r === 'crew' ? 'Technik' : roleNames[r], teamId: data.get('newTeam') }, null, actor()); });
          personId = created;
        }
        if (personId) name = name || personFor(state, personId)?.name || '';
        if (r === 'crew' && !personId) throw new Error('Wybierz pracownika z zespołu albo dodaj nowego.');
        const inv = await Cloud.invite(name, r, personId);
        await loadAdmin();
        setTimeout(() => showLink('Zaproszenie gotowe', `${esc(name)} · ${esc(roleNames[r])}`, inviteLink(inv.token)), 50);
      });
  }
  function showLink(title, who, url) {
    dialog(title, `<p>${who}</p><div class="qr big center" id="link-qr">QR</div><div class="code-box small"><span class="link-text">${esc(url)}</span></div><p class="muted small">Link działa jeden raz. Osoba otwiera go na swoim telefonie, ustawia login i hasło, a potem może zalogować się w aplikacji.</p>`,
      `${button('Kopiuj link', 'copy', 'reports', '', `data-text="${esc(url)}"`)}${navigator.share ? button('Wyślij…', 'share-link', 'share', 'primary', `data-text="${esc(url)}"`) : ''}`, null, true);
    loadQr().then((qrcode) => { const q = qrcode(0, 'M'); q.addData(url); q.make(); const el = document.querySelector('#link-qr'); if (el) el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }).catch(() => { const el = document.querySelector('#link-qr'); if (el) el.remove(); });
  }
  function userForm(u) {
    dialog(`Konto: ${esc(u.name)}`, `<p class="muted small">${esc(u.login)}</p>${field('Rola', select('role', 'Rola', Object.entries(roleNames).map(([k, v]) => option(k, v, u.role)).join(''), true))}
      ${field('Powiązany pracownik (dla wykonawcy)', select('person', 'Pracownik', option('', '— brak —', u.personId ?? '') + state.people.map((p) => option(p.id, p.name, u.personId ?? '')).join('')))}
      <label class="check"><input type="checkbox" name="active" ${u.active ? 'checked' : ''}> Konto aktywne (wyłączenie natychmiast wylogowuje)</label>`,
      submitButton('Zapisz'), async (data) => {
        await Cloud.updateUser(u.id, data.get('role'), data.get('active') === 'on', data.get('person'));
        await loadAdmin();
        notify('Zapisano konto.');
      });
  }
  function teamForm(t) {
    dialog(t ? 'Edytuj ekipę' : 'Nowa ekipa', `<div class="form-grid">${field('Nazwa', input('name', t?.name ?? '', 'text', 'required maxlength="80" placeholder="np. Ekipa Montaż A"'))}${field('Specjalizacja', input('specialty', t?.specialty ?? '', 'text', 'maxlength="100"'))}</div>${field('Kolor', select('color', 'Kolor', option('blue', 'Niebieski', t?.color ?? 'blue') + option('teal', 'Zielony', t?.color) + option('purple', 'Fioletowy', t?.color), true))}`,
      submitButton('Zapisz'), async (data) => { state = await repository.write((db) => actions.saveTeam(db, Object.fromEntries(data), t?.id, actor())); notify('Zapisano ekipę.'); });
  }
  function personForm(p) {
    dialog(p ? 'Edytuj pracownika' : 'Nowy pracownik', `<div class="form-grid">${field('Imię i nazwisko', input('name', p?.name ?? '', 'text', 'required maxlength="100"'))}${field('Stanowisko', input('title', p?.title ?? 'Technik', 'text', 'required maxlength="60"'))}</div>
      <div class="form-grid">${field('Telefon', input('phone', p?.phone ?? '', 'tel', 'maxlength="40"'))}${field('E-mail', input('email', p?.email ?? '', 'email', 'maxlength="120"'))}</div>${field('Ekipa', select('teamId', 'Ekipa', option('', 'Bez ekipy (biuro, kierownik)', p?.teamId ?? '') + state.teams.map((t) => option(t.id, t.name, p?.teamId ?? '')).join('')))}`,
      submitButton('Zapisz'), async (data) => { state = await repository.write((db) => actions.savePerson(db, Object.fromEntries(data), p?.id, actor())); notify('Zapisano pracownika.'); });
  }
  function passwordForm() {
    dialog('Zmień hasło', `${field('Obecne hasło', input('old', '', 'password', 'required autocomplete="current-password"'))}${field('Nowe hasło (min. 8 znaków)', input('new1', '', 'password', 'required minlength="8" autocomplete="new-password"'))}${field('Powtórz nowe hasło', input('new2', '', 'password', 'required minlength="8" autocomplete="new-password"'))}`,
      submitButton('Zmień hasło'), async (data) => {
        if (data.get('new1') !== data.get('new2')) throw new Error('Nowe hasła nie są takie same.');
        await Cloud.changePassword(data.get('old'), data.get('new1'));
        notify('Hasło zmienione. Inne urządzenia zostały wylogowane.');
      });
  }

  // ---------- App, links and QR ----------
  const qrLib = () => loadQr();
  function shareView() {
    const demo = `${SITE}/app/#demo`;
    const version = inAndroid() && window.OstavAndroid.version ? window.OstavAndroid.version() : '';
    const box = (id, title, sub, url) => `<a class="panel qr-card" href="${url}" target="_blank" rel="noopener"><div class="qr big" id="${id}" data-url="${esc(url)}">QR</div><b>${title}</b><small>${sub}</small><span class="text-link">${esc(url.replace('https://', ''))}</span></a>`;
    return `${heading('Aplikacja i kody QR', 'Pokaż kod klientowi lub pracownikowi — zeskanuje go aparatem i od razu pobierze aplikację albo otworzy demo.', button('Skanuj kod QR', 'scan', 'scan', 'primary'))}
      <div class="qr-grid">${box('qr-apk', 'Aplikacja Android', 'Pobierz plik APK (Android 8+)', APK_URL)}${box('qr-demo', 'Demo w przeglądarce', 'Telefon lub komputer, bez instalacji', demo)}${box('qr-site', 'Strona OstavDesk', 'Opis funkcji, zrzuty ekranu, lista zmian', `${SITE}/`)}</div>
      ${panel('Informacje', `<div class="panel-body details-list"><div>${icon('share', 19)}<div><small>Wersja</small><b>${version ? esc(version) : inAndroid() ? 'Aplikacja Android' : 'Wersja w przeglądarce'}</b></div></div><div>${icon('refresh', 19)}<div><small>Aktualizacje</small><span>${inAndroid() ? 'Aplikacja sprawdza nowe wersje przy każdym uruchomieniu i proponuje instalację.' : 'Strona zawsze otwiera najnowszą wersję.'}</span></div></div><div>${icon('scan', 19)}<div><small>Kody QR urządzeń</small><span>Każde urządzenie ma własny kod (Urządzenia → karta urządzenia). Skan otwiera jego historię i pozwala od razu założyć zlecenie.</span></div></div>
      <div class="contact-actions"><a class="btn" href="${SITE}/" target="_blank" rel="noopener">${icon('chevron', 17)}Strona produktu</a><a class="btn" href="https://github.com/Ostavcorp/ostavdesk/releases" target="_blank" rel="noopener">${icon('reports', 17)}Lista wydań</a></div></div>`)}`;
  }
  function drawShareQr() {
    qrLib().then((qrcode) => document.querySelectorAll('.qr[data-url]').forEach((el) => { const q = qrcode(0, 'M'); q.addData(el.dataset.url); q.make(); el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }))
      .catch(() => document.querySelectorAll('.qr[data-url]').forEach((el) => { el.innerHTML = '<small>Kod QR wymaga internetu</small>'; }));
  }

  let scanStream = null, scanTimer = 0, scanDone = false;
  let jsqrReady;
  const loadJsQr = () => jsqrReady ??= new Promise((resolve, reject) => { const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js'; sc.onload = () => resolve(window.jsQR); sc.onerror = () => { jsqrReady = null; reject(new Error('offline')); }; document.head.append(sc); });
  async function qrDecoder() {
    if ('BarcodeDetector' in window) {
      try {
        if ((await BarcodeDetector.getSupportedFormats()).includes('qr_code')) {
          const detector = new BarcodeDetector({ formats: ['qr_code'] });
          return async (source) => (await detector.detect(source))[0]?.rawValue ?? '';
        }
      } catch { /* fall back to jsQR */ }
    }
    const jsQR = await loadJsQr();
    const canvas = document.createElement('canvas');
    const ctx2 = canvas.getContext('2d', { willReadFrequently: true });
    return async (source) => {
      const w = source.videoWidth || source.naturalWidth, h = source.videoHeight || source.naturalHeight;
      if (!w || !h) return '';
      const k = Math.min(1, 720 / Math.max(w, h));
      canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
      ctx2.drawImage(source, 0, 0, canvas.width, canvas.height);
      const img = ctx2.getImageData(0, 0, canvas.width, canvas.height);
      return jsQR(img.data, img.width, img.height, { inversionAttempts: 'attemptBoth' })?.data ?? '';
    };
  }
  function stopScan() {
    clearTimeout(scanTimer);
    scanStream?.getTracks().forEach((t) => t.stop());
    scanStream = null;
  }
  async function openScanner() {
    stopScan();
    scanDone = false;
    dialog('Skanuj kod QR', `<div class="scanner"><video id="scan-video" playsinline muted autoplay></video><span class="scan-frame"></span></div><p class="muted small" id="scan-hint">Uruchamianie aparatu…</p>
      <label class="btn scan-photo">${icon('camera', 17)}<span>Zrób zdjęcie kodu</span><input type="file" accept="image/*" capture="environment" id="scan-file" hidden></label>`, '', null);
    modal.addEventListener('close', stopScan, { once: true });
    const hint = (t) => { const el = document.querySelector('#scan-hint'); if (el) el.textContent = t; };
    let decode;
    try { decode = await qrDecoder(); } catch { hint('Skaner wymaga połączenia z internetem przy pierwszym użyciu.'); return; }
    scanDecode = decode;
    try {
      scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      const video = document.querySelector('#scan-video');
      if (!video) { stopScan(); return; }
      video.srcObject = scanStream;
      await video.play();
      hint('Skieruj aparat na kod QR urządzenia.');
      const tick = async () => {
        if (!scanStream || scanDone) return;
        try { const text = video.readyState >= 2 ? await decode(video) : ''; if (text) { handleScan(text); return; } } catch { /* next frame */ }
        scanTimer = setTimeout(tick, 220);
      };
      tick();
    } catch {
      hint('Brak dostępu do aparatu. Zezwól na aparat albo użyj przycisku „Zrób zdjęcie kodu”.');
    }
  }
  let scanDecode = null;
  async function scanPhoto(fileInput) {
    const f = fileInput.files?.[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    try {
      const img = new Image(); img.src = url; await img.decode();
      const decode = scanDecode ?? await qrDecoder();
      const text = await decode(img);
      if (text) handleScan(text); else notify('Nie znaleziono kodu QR na zdjęciu. Spróbuj bliżej i ostrzej.');
    } catch { notify('Nie udało się odczytać zdjęcia.'); }
    finally { URL.revokeObjectURL(url); }
  }
  function handleScan(text) {
    scanDone = true;
    stopScan();
    if (modal.open) modal.close();
    const inv = String(text).match(/#invite\/([\w]+)/);
    if (inv && !cloud()) { showInvite(inv[1]); return; }
    const m = String(text).match(/(?:#eq\/|EQ:)([\w-]+)/);
    if (m && state.equipment.some((e) => e.id === m[1])) { showEquipment(m[1]); return; }
    if (/^https?:\/\//.test(text)) {
      dialog('Zeskanowano link', `<p class="preserve">${esc(text)}</p>`, `<a class="btn primary" href="${esc(text)}" target="_blank" rel="noopener">Otwórz</a>`, null);
      return;
    }
    dialog('Zeskanowany kod', `<p class="preserve">${esc(text)}</p><p class="muted small">To nie jest kod urządzenia OstavDesk.</p>`, '', null);
  }

  // ---------- Map ----------
  const BASE = { lat: 51.1079, lng: 17.0385, name: 'Baza firmy' };
  const km = (a, b) => { const R = 6371, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r; const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
  const ROAD = 1.3; // straight line → typical city road distance
  function routeFor(list) {
    const stops = list.map((o) => ({ o, site: siteFor(state, o) })).filter((x) => x.site?.lat).sort((a, b) => a.o.start.localeCompare(b.o.start));
    let dist = 0, prev = BASE;
    for (const st of stops) { dist += km(prev, st.site); prev = st.site; }
    if (stops.length) dist += km(prev, BASE);
    return { stops, km: Math.round(dist * ROAD * 10) / 10 };
  }
  let leafletReady;
  const loadLeaflet = () => leafletReady ??= new Promise((resolve, reject) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'; document.head.append(css);
    const script = document.createElement('script'); script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
    script.onload = () => resolve(window.L); script.onerror = () => { leafletReady = null; reject(new Error('offline')); };
    document.head.append(script);
  });
  const statusColor = { new: '#c9d8e0', assigned: '#00e5ff', active: '#00ffdc', review: '#ffd166', returned: '#ff6b6b', closed: '#b6ff4d', moved: '#c18bff' };
  function mapView() {
    const list = state.orders.filter((o) => o.date === mapDate).sort(byTime);
    const crews = [...state.teams.map((t) => ({ name: t.name, color: t.color, list: list.filter((o) => o.assignment === `team:${t.id}`) })), { name: 'Bez ekipy / indywidualne', color: 'purple', list: list.filter((o) => !o.assignment.startsWith('team:')) }].filter((c) => c.list.length);
    const total = crews.reduce((sum, c) => sum + (c.name.startsWith('Bez') ? 0 : routeFor(c.list).km), 0);
    return `${heading('Mapa zleceń', 'Gdzie dziś pracują ekipy. Kolejność wizyt według godzin, z szacowaną trasą z bazy i z powrotem.', `<input type="date" id="map-date" value="${mapDate}" aria-label="Dzień">${newOrder()}`)}
      <div class="map-layout"><section class="panel map-panel"><div id="map" class="map" role="img" aria-label="Mapa zleceń"><div class="map-loading">Ładowanie mapy…</div></div></section>
      <aside class="stack">${panel('Trasy ekip', crews.length ? `<div class="routes">${crews.map((c) => { const r = routeFor(c.list); return `<div class="route"><div class="route-head">${avatar(c.name.replace('Ekipa ', ''), c.color)}<b>${esc(c.name)}</b>${c.name.startsWith('Bez') ? '' : `<em>≈ ${nf(r.km)} km</em>`}</div><ol>${c.list.map((o) => `<li><a href="${routeLink('order', o.id)}"><span class="dot" style="background:${statusColor[o.status]}"></span><b>${esc(o.start)}</b> ${esc(o.title)}<small>${esc(siteFor(state, o)?.address)}</small></a></li>`).join('')}</ol></div>`; }).join('')}</div>` : empty('Brak zleceń w tym dniu.', 'map'), '', `${list.length} zleceń · łącznie ≈ ${nf(total)} km`)}
      ${panel('Legenda', `<div class="panel-body legend">${Object.entries(statuses).map(([k, v]) => `<span><i style="background:${statusColor[k]}"></i>${v}</span>`).join('')}</div>`)}</aside></div>`;
  }
  async function drawMap() {
    const box = document.querySelector('#map');
    if (!box) return;
    try {
      const L = await loadLeaflet();
      if (!document.body.contains(box)) return;
      box.innerHTML = '';
      const m = L.map(box, { zoomControl: true, attributionControl: true }).setView([BASE.lat, BASE.lng], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
      L.circleMarker([BASE.lat, BASE.lng], { radius: 7, color: '#b6ff4d', fillColor: '#020b16', fillOpacity: 1, weight: 3 }).addTo(m).bindTooltip(BASE.name);
      const points = [[BASE.lat, BASE.lng]];
      for (const o of state.orders.filter((x) => x.date === mapDate)) {
        const site = siteFor(state, o);
        if (!site?.lat) continue;
        points.push([site.lat, site.lng]);
        L.circleMarker([site.lat, site.lng], { radius: 10, color: '#020b16', weight: 2, fillColor: statusColor[o.status], fillOpacity: .95 }).addTo(m)
          .bindPopup(`<b>${esc(o.start)} · ${esc(o.title)}</b><br>${esc(clientFor(state, o).name)}<br>${esc(site.address)}<br><a href="${routeLink('order', o.id)}">Otwórz zlecenie</a>`);
      }
      if (points.length > 1) m.fitBounds(points, { padding: [40, 40] });
    } catch {
      box.innerHTML = `<div class="map-loading">${icon('map', 30)}<p>Mapa wymaga połączenia z internetem.</p></div>`;
    }
  }

  // ---------- Equipment ----------
  function eqStatus(eq) {
    const due = nextService(eq), t = today();
    if (due < t) return ['late', `Po terminie ${Math.round((Date.parse(t) - Date.parse(due)) / 864e5)} dni`];
    if (due <= shift(t, 30)) return ['warn', `Za ${Math.round((Date.parse(due) - Date.parse(t)) / 864e5)} dni`];
    return ['ok', 'Aktualny'];
  }
  function equipmentView() {
    const list = [...state.equipment].sort((a, b) => nextService(a).localeCompare(nextService(b)));
    const openEq = new Set(state.orders.filter((o) => o.equipmentId && o.status !== 'closed').map((o) => o.equipmentId));
    const toPlan = list.filter((e) => nextService(e) <= shift(today(), 30) && !openEq.has(e.id)).length;
    const counts = { late: list.filter((e) => eqStatus(e)[0] === 'late').length, warn: list.filter((e) => eqStatus(e)[0] === 'warn').length };
    return `${heading('Urządzenia', 'Rejestr urządzeń u klientów, historia serwisu i plan przeglądów okresowych.', `${button(`Zaplanuj przeglądy${toPlan ? ` (${toPlan})` : ''}`, 'plan-maintenance', 'calendar', toPlan ? 'primary' : '', toPlan ? '' : 'disabled')}${button('Dodaj urządzenie', 'new-equipment', 'plus')}`)}
      <div class="mini-stats"><span><b>${list.length}</b>urządzeń</span><span class="late"><b>${counts.late}</b>po terminie</span><span class="warn"><b>${counts.warn}</b>w ciągu 30 dni</span><span><b>${toPlan}</b>bez zlecenia</span></div>
      <section class="panel"><table class="order-table"><thead><tr><th>Urządzenie</th><th>Klient / obiekt</th><th>Ostatni serwis</th><th>Następny</th><th>Status</th></tr></thead><tbody>${list.map((e) => {
        const c = state.clients.find((x) => x.id === e.clientId), site = c?.sites.find((x) => x.id === e.siteId), [lvl, txt] = eqStatus(e);
        return `<tr><td><button type="button" class="order-title linkish" data-act="show-equipment" data-key="${esc(e.id)}">${esc(e.name)}</button><div class="order-meta"><span>${esc(e.model)}</span><span>${esc(e.serial)}</span></div></td><td data-label="Klient"><b>${esc(c?.name)}</b><small>${esc(site?.name)}</small></td><td data-label="Ostatni">${shortDate(e.lastService)}</td><td data-label="Następny"><b>${shortDate(nextService(e))}</b><small>co ${e.intervalMonths} mies.</small></td><td><span class="sla ${lvl}">${txt}</span>${openEq.has(e.id) ? ' <span class="type">zlecenie otwarte</span>' : ''}</td></tr>`;
      }).join('')}</tbody></table></section>`;
  }
  let qrReady;
  const loadQr = () => qrReady ??= new Promise((resolve, reject) => { const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'; sc.onload = () => resolve(window.qrcode); sc.onerror = () => { qrReady = null; reject(new Error('offline')); }; document.head.append(sc); });
  function showEquipment(id) {
    const e = state.equipment.find((x) => x.id === id);
    if (!e || modal.open) return;
    const c = state.clients.find((x) => x.id === e.clientId), site = c?.sites.find((x) => x.id === e.siteId), [lvl, txt] = eqStatus(e);
    const jobs = state.orders.filter((o) => o.equipmentId === id).sort((a, b) => byTime(b, a));
    dialog(esc(e.name), `<div class="eq-card"><div class="qr" id="eq-qr" aria-label="Kod QR urządzenia"></div><dl class="eq-data"><dt>Model</dt><dd>${esc(e.model)}</dd><dt>Nr seryjny</dt><dd>${esc(e.serial)}</dd><dt>Klient</dt><dd>${staff() ? esc(c.name) : actionLink(esc(c.name), 'client', c.id)}</dd><dt>Obiekt</dt><dd>${esc(site?.name)} — ${esc(site?.address)}</dd><dt>Zainstalowano</dt><dd>${longDate(e.installed)}</dd><dt>Przegląd</dt><dd>co ${e.intervalMonths} mies. · ostatni ${longDate(e.lastService)}</dd><dt>Następny</dt><dd><b>${longDate(nextService(e))}</b> <span class="sla ${lvl}">${txt}</span></dd></dl></div>
      <p class="muted small">Wydrukuj kod i naklej na obudowę. Skanuj go przyciskiem „Skanuj” w aplikacji albo zwykłym aparatem telefonu — otworzy się karta urządzenia.</p>
      <h3>Historia zleceń</h3>${jobs.length ? `<div class="notices">${jobs.map((o) => `<a class="notice" href="${routeLink('order', o.id)}"><span class="tile blue">${icon('orders', 17)}</span><span><b>${esc(o.title)}</b><small>${code(o)} · ${shortDate(o.date)} · ${statuses[o.status]}</small></span>${icon('chevron', 15)}</a>`).join('')}</div>` : '<p class="muted">Brak zleceń dla tego urządzenia.</p>'}`,
      canManage() ? `${button('Edytuj', 'edit-equipment', 'edit', '', `data-key="${esc(id)}"`)}${button('Nowe zlecenie', 'new-order', 'plus', 'primary', `data-client="${esc(e.clientId)}" data-equipment="${esc(id)}"`)}` : '', null, true);
    loadQr().then((qrcode) => { const q = qrcode(0, 'M'); q.addData(`${SITE}/app/#eq/${e.id}`); q.make(); const box = document.querySelector('#eq-qr'); if (box) box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }).catch(() => { const box = document.querySelector('#eq-qr'); if (box) box.innerHTML = `<small>${esc(e.serial)}</small>`; });
  }
  function equipmentForm(e) {
    const c = state.clients.find((x) => x.id === (e?.clientId)) ?? state.clients[0];
    dialog(e ? 'Edytuj urządzenie' : 'Nowe urządzenie', `${field('Nazwa', input('name', e?.name, 'text', 'required maxlength="100" placeholder="np. Klimatyzator ścienny"'))}<div class="form-grid">${field('Model', input('model', e?.model, 'text', 'required maxlength="100"'))}${field('Nr seryjny', input('serial', e?.serial, 'text', 'maxlength="60"'))}</div>
      <div class="form-grid">${field('Klient', select('clientId', 'Klient', state.clients.map((x) => option(x.id, x.name, c.id)).join(''), true))}${field('Obiekt', select('siteId', 'Obiekt', c.sites.map((x) => option(x.id, x.name, e?.siteId)).join(''), true))}</div>
      <div class="form-grid three">${field('Ostatni serwis', input('lastService', e?.lastService ?? today(), 'date', 'required'))}${field('Przegląd co (mies.)', input('intervalMonths', e?.intervalMonths ?? 12, 'number', 'min="1" max="120" required'))}${field('Instalacja', input('installed', e?.installed ?? '', 'date'))}</div>`,
      submitButton(e ? 'Zapisz' : 'Dodaj urządzenie'), async (data) => {
        state = await repository.write((db) => actions.saveEquipment(db, Object.fromEntries(data), e?.id, actor()));
        notify('Zapisano urządzenie.');
      });
  }

  // ---------- Stock ----------
  const lowStock = () => state.items.filter((i) => (state.stock.main?.[i.id] ?? 0) < i.min);
  function stockView() {
    const places = [['main', 'Magazyn'], ...state.teams.map((t) => [t.id, t.name.replace('Ekipa ', '')])];
    const total = (id) => places.reduce((sum, [p]) => sum + (state.stock[p]?.[id] ?? 0), 0);
    const value = state.items.reduce((sum, i) => sum + total(i.id) * i.cost, 0);
    const low = lowStock();
    return `${heading('Magazyn', 'Stany materiałów w magazynie i w samochodach ekip. Materiały z zaakceptowanych raportów schodzą ze stanu automatycznie.', `${button('Przyjęcie', 'stock-in', 'plus')}${button('Przesunięcie', 'stock-move', 'truck')}${button('Nowy materiał', 'new-item', 'plus', 'primary')}`)}
      <div class="mini-stats"><span><b>${state.items.length}</b>pozycji</span><span class="${low.length ? 'late' : ''}"><b>${low.length}</b>poniżej minimum</span><span><b>${zl0(value)}</b>wartość (cena zakupu)</span></div>
      <section class="panel"><div class="board-scroll"><table class="order-table stock-table"><thead><tr><th>Materiał</th>${places.map(([, n]) => `<th>${esc(n)}</th>`).join('')}<th>Razem</th><th>Min.</th><th>Zakup / sprzedaż</th></tr></thead><tbody>${state.items.map((i) => `<tr class="${(state.stock.main?.[i.id] ?? 0) < i.min ? 'low' : ''}"><td><button type="button" class="order-title linkish" data-act="edit-item" data-key="${esc(i.id)}">${esc(i.name)}</button><div class="order-meta"><span>${esc(i.unit)}</span></div></td>${places.map(([p]) => { const q = state.stock[p]?.[i.id] ?? 0; return `<td class="num ${q <= 0 ? 'zero' : ''}">${nf(q, 2)}</td>`; }).join('')}<td class="num"><b>${nf(total(i.id), 2)}</b></td><td class="num">${nf(i.min, 2)}</td><td class="num">${zl(i.cost)} / ${zl(i.price)}</td></tr>`).join('')}</tbody></table></div></section>
      ${panel('Ostatnie ruchy', state.moves.length ? `<div class="notices">${state.moves.slice(0, 15).map((m) => { const it = state.items.find((i) => i.id === m.itemId); return `<div class="notice"><span class="tile ${m.qty < 0 ? 'rose' : m.from ? 'blue' : 'teal'}">${icon(m.qty < 0 ? 'tool' : m.from ? 'truck' : 'plus', 17)}</span><span><b>${m.qty < 0 ? 'Zużycie' : m.from ? 'Przesunięcie' : 'Przyjęcie'}: ${esc(it?.name)} ${nf(Math.abs(m.qty), 2)} ${esc(it?.unit)}</b><small>${m.from ? esc(stockName(m.from)) : 'dostawa'}${m.to ? ` → ${esc(stockName(m.to))}` : ''}${m.note ? ` · ${esc(m.note)}` : ''} · ${esc(m.by)} · ${stamp(m.at)}</small></span></div>`; }).join('')}</div>` : empty('Brak ruchów magazynowych.', 'stock'))}`;
  }
  function stockForm(move) {
    const places = [['main', 'Magazyn główny'], ...state.teams.map((t) => [t.id, t.name])];
    dialog(move ? 'Przesunięcie materiału' : 'Przyjęcie do magazynu', `${field('Materiał', select('itemId', 'Materiał', state.items.map((i) => option(i.id, `${i.name} (${i.unit})`)).join(''), true))}
      <div class="form-grid">${move ? field('Skąd', select('from', 'Skąd', places.map(([v, n]) => option(v, n, 'main')).join(''), true)) : ''}${field(move ? 'Dokąd' : 'Na stan', select('to', 'Dokąd', places.map(([v, n]) => option(v, n, move ? 'm1' : 'main')).join(''), true))}${field('Ilość', input('qty', '', 'number', 'min="0.01" step="0.01" required'))}</div>${field('Uwagi (np. nr faktury)', input('note', '', 'text', 'maxlength="120"'))}`,
      submitButton(move ? 'Przesuń' : 'Przyjmij'), async (data) => {
        state = await repository.write((db) => actions.stockMove(db, Object.fromEntries(data), actor()));
        notify('Zapisano ruch magazynowy.');
      });
  }
  function itemForm(item) {
    dialog(item ? 'Edytuj materiał' : 'Nowy materiał', `<div class="form-grid">${field('Nazwa', input('name', item?.name, 'text', 'required maxlength="100"'))}${field('Jednostka', input('unit', item?.unit ?? 'szt.', 'text', 'required maxlength="10"'))}</div>
      <div class="form-grid three">${field('Cena zakupu netto', input('cost', item?.cost ?? '', 'number', 'min="0" step="0.01" required'))}${field('Cena sprzedaży netto', input('price', item?.price ?? '', 'number', 'min="0" step="0.01" required'))}${field('Stan minimalny', input('min', item?.min ?? 0, 'number', 'min="0" step="0.01" required'))}</div>`,
      submitButton('Zapisz'), async (data) => {
        state = await repository.write((db) => actions.saveItem(db, Object.fromEntries(data), item?.id, actor()));
        notify('Zapisano materiał.');
      });
  }

  // ---------- Analytics ----------
  function bars(rows, fmt = (v) => nf(v), max = Math.max(1, ...rows.map((r) => r[1]))) {
    return `<div class="bars">${rows.map(([label, value, extra, tone]) => `<div class="bar-row"><span class="bar-label">${label}</span><span class="bar-track"><i class="${tone ?? ''}" style="width:${Math.max(0, Math.min(100, value / max * 100))}%"></i></span><b>${fmt(value)}</b>${extra ? `<small>${extra}</small>` : ''}</div>`).join('')}</div>`;
  }
  function analytics() {
    const to = today(), from = shift(to, -(statsRange - 1));
    const base = ctx();
    const k = C.kpis(state.orders, base, from, to);
    const prev = C.kpis(state.orders, base, shift(from, -statsRange), shift(from, -1));
    const delta = (a, b, unit = '') => { const d = Math.round((a - b) * 10) / 10; return d ? `<small class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'} ${nf(Math.abs(d))}${unit}</small>` : '<small>bez zmian</small>'; };
    const tiles = [['Zakończone', k.done, prev.done, ''], ['W terminie SLA', k.onTime, prev.onTime, '%'], ['Reakcja w SLA', k.reactionMet, prev.reactionMet, '%'], ['Śr. reakcja (h rob.)', k.avgReactionH, prev.avgReactionH, ''], ['Naprawa za 1. razem', k.firstTimeFix, prev.firstTimeFix, '%'], ['Przychód netto', k.net, prev.net, 'zł'], ['Marża', k.marginPct, prev.marginPct, '%'], ['Śr. wartość zlecenia', k.avgTicket, prev.avgTicket, 'zł']];
    const done = state.orders.filter((o) => o.status === 'closed' && o.completedAt && o.completedAt.slice(0, 10) >= from && o.completedAt.slice(0, 10) <= to);
    const costs = new Map(done.map((o) => [o.id, costOf(o)]));
    const crewRows = state.teams.map((t) => {
      const mine = done.filter((o) => o.assignment === `team:${t.id}`);
      const planned = state.orders.filter((o) => o.assignment === `team:${t.id}`);
      const kk = C.kpis(mine, base, from, to);
      const u = C.utilization(planned, from, to, state.settings);
      return { t, n: mine.length, kk, u };
    });
    const weeks = Array.from({ length: 8 }, (_, i) => { const start = shift(monday(to), -7 * (7 - i)); const end = shift(start, 6); const list = state.orders.filter((o) => o.status === 'closed' && o.completedAt && o.completedAt.slice(0, 10) >= start && o.completedAt.slice(0, 10) <= end); return { start, n: list.length, net: list.reduce((s, o) => s + costOf(o).net, 0) }; });
    const wmax = Math.max(1, ...weeks.map((w) => w.net));
    const byClient = state.clients.map((c) => [esc(c.name), done.filter((o) => o.clientId === c.id).reduce((s, o) => s + costs.get(o.id).net, 0)]).sort((a, b) => b[1] - a[1]);
    const byType = Object.entries(types).map(([key, name]) => [name, done.filter((o) => o.type === key).length]);
    const byPrio = Object.entries(priorities).map(([key, name]) => { const list = done.filter((o) => o.priority === key); const met = list.filter((o) => slaOf(o)?.resolution.level === 'met').length; return [name, list.length ? met / list.length * 100 : 0, `${list.length} zleceń`, 'neon']; });
    return `${heading('Analityka', `Wskaźniki za okres ${shortDate(from)} – ${shortDate(to)}, porównane z poprzednim okresem tej samej długości.`, `<label class="select">${icon('calendar', 17)}<select id="stats-range" aria-label="Okres">${[7, 30, 90].map((d) => option(String(d), `Ostatnie ${d} dni`, String(statsRange))).join('')}</select>${icon('down', 14)}</label>`)}
      <div class="kpi-grid">${tiles.map(([label, v, p, unit]) => `<div class="panel kpi-tile"><small>${label}</small><b>${unit === 'zł' ? zl0(v) : `${nf(v)}${unit}`}</b>${delta(v, p, unit === 'zł' ? ' zł' : unit === '%' ? ' p.p.' : '')}</div>`).join('')}</div>
      <div class="analytics-grid">
      ${panel('Przychód i zlecenia — 8 tygodni', `<div class="panel-body"><div class="columns">${weeks.map((w) => `<div class="col"><span class="col-val">${zl0(w.net)}</span><span class="col-bar" style="height:${Math.max(3, w.net / wmax * 100)}%"><em>${w.n}</em></span><small>${shortDate(w.start)}</small></div>`).join('')}</div><p class="muted small">Słupek = przychód netto tygodnia, liczba = zakończone zlecenia.</p></div>`)}
      ${panel('Ekipy', `<div class="board-scroll"><table class="order-table crew-table"><thead><tr><th>Ekipa</th><th>Zakończone</th><th>W terminie</th><th>1. raz</th><th>Obłożenie</th><th>Przychód</th><th>Marża</th></tr></thead><tbody>${crewRows.map(({ t, n, kk, u }) => `<tr><td><span class="assignee">${avatar(t.name.replace('Ekipa ', ''), t.color)}<span>${esc(t.name)}</span></span></td><td class="num">${n}</td><td class="num">${nf(kk.onTime)}%</td><td class="num">${nf(kk.firstTimeFix)}%</td><td><span class="meter ${u.pct > 100 ? 'over' : u.pct >= 80 ? 'high' : ''}"><i style="width:${Math.min(100, u.pct)}%"></i></span><small>${nf(u.pct, 0)}% · ${nf(u.planned, 0)}/${u.capacity} h</small></td><td class="num">${zl0(kk.net)}</td><td class="num">${nf(kk.marginPct)}%</td></tr>`).join('')}</tbody></table></div><p class="muted small pad">Obłożenie = zaplanowane godziny / (dni robocze × ${state.settings.workday.end - state.settings.workday.start} h).</p>`)}
      ${panel('Klienci — przychód netto', `<div class="panel-body">${bars(byClient, zl0)}</div>`)}
      ${panel('Dotrzymanie SLA według priorytetu', `<div class="panel-body">${bars(byPrio, (v) => `${nf(v)}%`, 100)}</div>`)}
      ${panel('Rodzaje prac', `<div class="panel-body">${bars(byType, (v) => `${v}`)}</div>`)}
      </div>`;
  }

  // ---------- Settings ----------
  function settingsView() {
    const st = state.settings;
    const matrix = [['Tworzenie i edycja zleceń', 1, 1, 0], ['Planowanie ekip (Dyspozytor)', 1, 1, 0], ['Raport z wykonania, podpis klienta', 0, 0, 1], ['Akceptacja / zwrot raportu', 1, 0, 0], ['Ceny, koszty i marże', 1, 1, 0], ['Magazyn i urządzenia', 1, 1, 0], ['Analityka', 1, 1, 0], ['Ustawienia firmy', 1, 0, 0]];
    return `${heading('Ustawienia', 'Stawki, godziny pracy i czasy SLA używane we wszystkich obliczeniach.')}
      <form id="settings-form" class="settings-grid">
      ${panel('Stawki i podatek', `<div class="panel-body"><div class="form-grid">${field('Stawka sprzedaży (zł/h na osobę)', input('hourRate', st.hourRate, 'number', 'min="0" step="0.01" required'))}${field('Koszt pracy (zł/h na osobę)', input('costRate', st.costRate, 'number', 'min="0" step="0.01" required'))}</div><div class="form-grid three">${field('Dojazd — sprzedaż (zł/km)', input('kmRate', st.kmRate, 'number', 'min="0" step="0.01" required'))}${field('Dojazd — koszt (zł/km)', input('kmCost', st.kmCost, 'number', 'min="0" step="0.01" required'))}${field('VAT (%)', input('vat', st.vat, 'number', 'min="0" max="50" step="1" required'))}</div><div class="form-grid">${field('Początek dnia pracy (godz.)', input('dayStart', st.workday.start, 'number', 'min="0" max="23" required'))}${field('Koniec dnia pracy (godz.)', input('dayEnd', st.workday.end, 'number', 'min="1" max="24" required'))}</div></div>`)}
      ${panel('Czasy SLA (godziny robocze)', `<div class="panel-body"><table class="order-table sla-table"><thead><tr><th>Priorytet</th><th>Reakcja</th><th>Realizacja</th></tr></thead><tbody>${Object.entries(priorities).map(([p, n]) => `<tr><td>${prioTag(p)}</td><td>${input(`react_${p}`, st.sla[p].react, 'number', `min="0.25" step="0.25" required aria-label="Reakcja ${n}"`)}</td><td>${input(`fix_${p}`, st.sla[p].fix, 'number', `min="0.25" step="0.25" required aria-label="Realizacja ${n}"`)}</td></tr>`).join('')}</tbody></table><p class="muted small">Umowa Premium skraca te czasy o połowę. Liczone bez weekendów i świąt ustawowych w Polsce.</p></div>`)}
      ${panel('Domyślny czas prac (h)', `<div class="panel-body"><div class="form-grid five">${Object.entries(types).map(([t, n]) => field(n, input(`dur_${t}`, st.durations[t], 'number', 'min="0.25" max="24" step="0.25" required'))).join('')}</div></div>`)}
      <div class="settings-save">${submitButton('Zapisz ustawienia')}<p class="form-error" role="alert" hidden></p></div></form>
      ${panel('Uprawnienia ról', `<div class="board-scroll"><table class="order-table roles-table"><thead><tr><th>Funkcja</th><th>Kierownik</th><th>Biuro</th><th>Wykonawca</th></tr></thead><tbody>${matrix.map(([n, ...r]) => `<tr><td>${n}</td>${r.map((v) => `<td class="num">${v ? `<span class="check-icon">${icon('check', 14)}</span>` : '—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`)}
      ${panel('Dziennik zmian', state.audit.length ? `<ol class="timeline">${state.audit.slice(0, 40).map((a) => `<li><b>${esc(a.text)}</b><small>${esc(a.by)} · ${stamp(a.at)}</small></li>`).join('')}</ol>` : empty('Brak zapisanych zmian.', 'settings'), '', 'Ostatnie 40 operacji')}`;
  }

  function contractForm(client) {
    const k = client.contract;
    dialog(k ? 'Umowa serwisowa' : 'Nowa umowa serwisowa', `<div class="form-grid three">${field('Numer umowy', input('number', k?.number ?? `UM/${today().slice(0, 4)}/`, 'text', 'required maxlength="40"'))}${field('Od', input('from', k?.from ?? today(), 'date', 'required'))}${field('Do', input('until', k?.until ?? shift(today(), 365), 'date', 'required'))}</div>
      <div class="form-grid three">${field('Poziom SLA', select('level', 'Poziom', option('standard', 'Standard', k?.level) + option('premium', 'Premium (czasy ×0,5)', k?.level), true))}${field('Stawka (zł/h)', input('hourRate', k?.hourRate ?? state.settings.hourRate, 'number', 'min="0" step="0.01" required'))}${field('Rabat na robociznę i dojazd (%)', input('discount', k?.discount ?? 0, 'number', 'min="0" max="50" step="0.5" required'))}</div>`,
      `${k ? button('Usuń umowę', 'remove-contract', 'x', '', `data-key="${esc(client.id)}"`) : ''}${submitButton('Zapisz umowę')}`, async (data) => {
        state = await repository.write((db) => actions.saveContract(db, client.id, Object.fromEntries(data), actor()));
        notify('Zapisano umowę.');
      });
  }

  function planForm(order) {
    const plannable = ['new', 'assigned', 'moved'].includes(order.status);
    const teamOptions = `${option('', 'Do zaplanowania (bez ekipy)', order.assignment)}<optgroup label="Ekipy">${state.teams.map((t) => option(`team:${t.id}`, t.name, order.assignment)).join('')}</optgroup><optgroup label="Pracownicy">${state.people.map((p) => option(`person:${p.id}`, p.name, order.assignment)).join('')}</optgroup>`;
    dialog(`${code(order)} · ${esc(order.title)}`, `<div class="detail-label">${typeTag(order.type)} ${badge(order.status)}</div><p>${esc(clientFor(state, order)?.name)} — ${esc(siteFor(state, order)?.address)}</p>
      ${plannable ? `<div class="form-grid">${field('Ekipa / wykonawca', select('assignment', 'Wykonawca', teamOptions))}${field('Dzień', input('date', order.date, 'date', 'required'))}</div><div class="form-grid">${field('Godzina', input('start', order.start, 'time', 'required'))}${field('Czas (h)', input('duration', order.duration, 'number', 'min="0.25" max="24" step="0.25" required'))}</div>` : '<p class="muted">Zlecenie jest w realizacji lub po raporcie — termin nie podlega zmianie.</p>'}
      <a class="text-link" href="${routeLink('order', order.id)}">Otwórz pełne zlecenie</a>`,
      plannable ? submitButton('Zapisz plan') : '', plannable ? async (data) => {
        state = await repository.write((db) => actions.plan(db, order.id, data.get('assignment'), data.get('date'), actor(), data.get('start'), data.get('duration')));
        notify('Zaktualizowano plan ekip.');
      } : null);
  }

  function protocolView(id) {
    const o = viewOrders().find((item) => item.id === id);
    if (!o?.report?.submittedAt) return empty('Protokół jest dostępny po wysłaniu raportu.', 'reports');
    const r = o.report, client = clientFor(state, o), site = siteFor(state, o), owner = assigneeFor(state, o.assignment);
    const accepted = [...o.history].reverse().find((h) => h.label.startsWith('Zaakceptowano'));
    return `<div class="back no-print">${actionLink('Wróć do zlecenia', 'order', o.id)}</div>
      <div class="heading-tools no-print protocol-tools">${button('Drukuj / zapisz PDF', 'print', 'print', 'primary')}</div>
      <article class="protocol panel"><header><div class="brand-print"><span class="brand-mark"><svg width="26" height="26" viewBox="0 0 512 512" aria-hidden="true"><defs><linearGradient id="lg" x1="90" y1="80" x2="430" y2="440" gradientUnits="userSpaceOnUse"><stop stop-color="#00e5ff"/><stop offset=".45" stop-color="#00ffdc"/><stop offset=".75" stop-color="#49ff91"/><stop offset="1" stop-color="#b6ff4d"/></linearGradient><linearGradient id="lc" x1="170" y1="200" x2="360" y2="350" gradientUnits="userSpaceOnUse"><stop stop-color="#ffd166"/><stop offset="1" stop-color="#ff9f43"/></linearGradient></defs><path d="M371 141A164 164 0 1 0 420 256" fill="none" stroke="url(#lg)" stroke-width="58" stroke-linecap="round"/><path d="M178 262l56 56 112-124" fill="none" stroke="url(#lc)" stroke-width="56" stroke-linecap="round" stroke-linejoin="round"/><circle cx="404" cy="166" r="38" fill="#b6ff4d"/></svg></span><strong>OstavDesk</strong></div><div><h1>Protokół odbioru prac</h1><p>Nr ${code(o)}-P · ${longDate(o.date)}</p></div></header>
      <dl class="protocol-grid"><div><dt>Zleceniodawca</dt><dd>${esc(client.name)}<br>${esc(client.phone)}</dd></div><div><dt>Obiekt</dt><dd>${esc(site.name)}<br>${esc(site.address)}</dd></div><div><dt>Rodzaj prac</dt><dd>${types[o.type]} — ${esc(o.title)}</dd></div><div><dt>Wykonawca</dt><dd>${esc(owner?.name ?? '—')}</dd></div></dl>
      <h3>Zakres zlecenia</h3><p class="preserve">${esc(o.description)}</p>
      <h3>Wykonane prace</h3><p class="preserve">${esc(r.work)}</p>
      <h3>Etapy prac</h3><ul class="checks">${checklists[o.type].map((c) => `<li>${r.checks.includes(c) ? `<span class="check-icon">${icon('check', 15)}</span>` : '<span class="check-icon unchecked"></span>'}${esc(c)}</li>`).join('')}</ul>
      ${r.notes ? `<h3>Uwagi</h3><p class="preserve">${esc(r.notes)}</p>` : ''}
      <h3>Czas pracy i materiały</h3><p>Czas pracy na miejscu: <b>${nf(r.hours ?? 0, 2)} h</b>${r.km ? ` · dojazd ${nf(r.km)} km` : ''}</p>${r.materials?.length ? `<ul class="plain">${r.materials.map((m) => { const it = state.items.find((i) => i.id === m.itemId); return `<li>${esc(it?.name)} — ${nf(m.qty, 2)} ${esc(it?.unit)}</li>`; }).join('')}</ul>` : ''}
      ${r.after.length ? `<h3>Dokumentacja zdjęciowa</h3>${gallery(r.after)}` : ''}
      <div class="protocol-sign"><div><span class="sign-box">${r.signature ? `<img src="${esc(r.signature.image)}" alt="Podpis">` : ''}</span><small>Podpis zleceniodawcy${r.signature ? `: ${esc(r.signature.name)}, ${stamp(r.signature.at)}` : ''}</small></div>
      <div><span class="sign-box accept">${accepted ? `${icon('check', 22)} Zaakceptowano` : 'Oczekuje na weryfikację'}</span><small>${accepted ? `${esc(accepted.by)}, ${stamp(accepted.at)}` : 'Kierownik'}</small></div></div>
      <footer>Dokument wygenerowany w OstavDesk (wersja demonstracyjna).</footer></article>`;
  }

  const tour = [
    ['manager', 'dashboard', 'Panel kierownika', 'Liczby dnia, ekipy w pracy, wskaźniki z 30 dni (SLA, naprawa za 1. razem, przychód, marża) i lista spraw wymagających uwagi — w tym zlecenia z zagrożonym SLA.'],
    ['manager', 'board', 'Dyspozytor ekip', 'Plan tygodnia: wiersze to ekipy, kolumny to dni, procent to obłożenie dnia. Przeciągnij kartę na ekipę i dzień. Przełącz na widok „Dzień”, aby zobaczyć plan godzinowy i konflikty.'],
    ['manager', 'map', 'Mapa i trasy', 'Zlecenia dnia na mapie, kolejność wizyt każdej ekipy i szacowana długość trasy z bazy.'],
    ['office', 'orders', 'Zlecenia z SLA', 'Każde zlecenie ma priorytet i licznik SLA w godzinach roboczych (bez weekendów i świąt). Biuro tworzy zlecenie, wybiera klienta, urządzenie i ekipę.'],
    ['employee', 'mine', 'Ekipa w terenie', 'Lider ekipy: „W drodze” → „Na miejscu — rozpocznij” → raport. Czas pracy zapisuje się sam. Otwórz „Montaż klimatyzacji”.'],
    ['employee', 'mine', 'Raport, materiały i podpis', 'W raporcie: opis, etapy, godziny, kilometry, zużyte materiały z auta ekipy, zdjęcia i podpis klienta palcem.'],
    ['manager', 'reports', 'Weryfikacja i rozliczenie', 'Kierownik akceptuje albo zwraca raport. Po akceptacji materiały schodzą ze stanu, a zlecenie ma gotowe rozliczenie: koszt, sprzedaż, VAT i marżę.'],
    ['manager', 'equipment', 'Urządzenia i przeglądy', 'Rejestr urządzeń z kodami QR i historią. „Zaplanuj przeglądy” tworzy zlecenia dla urządzeń, którym kończy się termin.'],
    ['manager', 'stock', 'Magazyn', 'Stany w magazynie i w autach ekip, przyjęcia, przesunięcia i alarm przy stanie minimalnym.'],
    ['manager', 'analytics', 'Analityka', 'Wyniki ekip, dotrzymanie SLA, przychód tygodniowy, klienci i rodzaje prac — z porównaniem do poprzedniego okresu.'],
  ];

  function tourPanel() {
    if (tourStep < 0 || !tour[tourStep]) return '';
    const [, , title, text] = tour[tourStep];
    return `<aside class="tour" aria-label="Przewodnik demo"><div class="tour-head"><span>Krok ${tourStep + 1} z ${tour.length}</span><button class="icon-btn" type="button" data-act="tour-close" aria-label="Zamknij przewodnik">${icon('x', 17)}</button></div><h2>${title}</h2><p>${text}</p><div class="tour-progress"><i style="width:${(tourStep + 1) / tour.length * 100}%"></i></div><div class="tour-nav">${tourStep ? button('Wstecz', 'tour-go', 'left', '', `data-offset="-1"`) : ''}${tourStep < tour.length - 1 ? button('Dalej', 'tour-go', 'chevron', 'primary', `data-offset="1"`) : button('Zakończ', 'tour-close', 'check', 'primary')}</div></aside>`;
  }
  function goTour(step) {
    tourStep = step;
    prefs.set('tour', String(step));
    const [nextRole, page] = tour[step];
    role = nextRole; prefs.set('role', role);
    if (role === 'employee') { employee = 'p1'; prefs.set('employee', employee); }
    if (page === 'reports') reportsTab = 'review';
    if (location.hash === `#${page}`) render(); else location.hash = `#${page}`;
  }
  function printPage() {
    if (window.OstavAndroid?.print) window.OstavAndroid.print(document.title);
    else window.print();
  }

  const field = (label, input) => `<label class="field"><span>${label}</span>${input}</label>`;
  const input = (name, value = '', type = 'text', attrs = '') => `<input type="${type}" name="${name}" value="${esc(value)}" ${attrs}>`;
  const area = (name, value = '', attrs = '') => `<textarea rows="4" name="${name}" ${attrs}>${esc(value)}</textarea>`;
  const file = (name) => `<input type="file" name="${name}" accept="image/*" multiple><small>Do 6 zdjęć jednorazowo, do 15 MB na plik.</small>`;
  const submitButton = (label, variant = 'primary', value = 'save') => `<button type="submit" class="btn ${variant}" value="${value}">${label}</button>`;
  function dialog(title, body, buttons, submit, wide = false) {
    activeModal = { submit };
    modal.className = wide ? 'wide' : '';
    modal.innerHTML = `<form id="dialog-form"><header><h2 id="modal-title">${title}</h2><button class="icon-btn" type="button" data-act="close" aria-label="Zamknij">${icon('x')}</button></header><div class="modal-body">${body}<p class="form-error" role="alert" hidden></p></div><footer>${button('Anuluj', 'close')}${buttons}</footer></form>`;
    modal.showModal();
  }

  function orderForm(order, clientId = '', presetAssign, presetDate, presetEquipment = '') {
    if (!state.clients.length) { notify('Najpierw dodaj klienta (Klienci → Nowy klient).'); location.hash = '#clients'; return; }
    const c = state.clients.find((item) => item.id === (order?.clientId ?? clientId)) ?? state.clients[0];
    const key = order?.id;
    dialog(order ? 'Edytuj zlecenie' : 'Nowe zlecenie', `
      ${field('Nazwa zlecenia', input('title', order?.title, 'text', 'required maxlength="100" placeholder="np. Montaż klimatyzacji"'))}
      <div class="form-grid">${field('Klient', select('clientId','Klient',state.clients.map((item) => option(item.id,item.name,c.id)).join(''),true))}${field('Obiekt', select('siteId','Obiekt',c.sites.map((s) => option(s.id,`${s.name} — ${s.address}`,order?.siteId)).join(''),true))}</div>
      <div class="form-grid three">${field('Typ zlecenia', select('type','Typ zlecenia',opts(types,order?.type),true))}${field('Priorytet', select('priority','Priorytet',opts(priorities,order?.priority ?? 'normal'),true))}${field('Telefon kontaktowy', input('phone', order?.phone ?? c.phone,'tel','required maxlength="40"'))}</div>
      <div class="form-grid">${field('Urządzenie (opcjonalnie)', select('equipmentId','Urządzenie', equipmentOptions(c.id, order?.equipmentId ?? presetEquipment)))}${field('Planowany czas (h)', input('duration', order?.duration ?? state.settings.durations[order?.type ?? 'installation'], 'number', 'min="0.25" max="24" step="0.25" required'))}</div>
      <div class="form-grid time-fields">${field('Data',input('date',order?.date ?? presetDate ?? today(),'date','required'))}${field('Godzina',input('start',order?.start ?? '09:00','time','required'))}${field('Wykonawca',select('assignment','Wykonawca',assignOptions(order?.assignment ?? presetAssign)))}</div>
      ${field('Opis prac',area('description',order?.description,'required maxlength="4000"'))}${field('Zdjęcia zlecenia',file('photos'))}`,
      submitButton(order ? 'Zapisz zmiany' : 'Utwórz zlecenie'), async (data) => {
        const photos = await readPhotos(data, 'photos');
        state = await repository.write((db) => actions.saveOrder(db, Object.fromEntries(data), key, actor(), photos));
        location.hash = routeLink('order', key ?? state.orders[0].id);
        notify(order ? 'Zapisano zlecenie.' : 'Utworzono zlecenie.');
      }, true);
  }

  const equipmentOptions = (clientId, active = '') => option('', 'Brak', active) + state.equipment.filter((e) => e.clientId === clientId).map((e) => option(e.id, `${e.name} — ${e.model}`, active)).join('');

  function clientForm(client) {
    dialog(client ? 'Dodaj obiekt' : 'Nowy klient', `${client ? '' : `${field('Nazwa firmy lub imię i nazwisko', input('name', '', 'text','required maxlength="100"'))}<div class="form-grid">${field('Telefon',input('phone','','tel','required maxlength="40"'))}${field('E-mail',input('email','','email','required maxlength="150"'))}</div>`}
      ${field('Nazwa obiektu',input('location','','text','required maxlength="100"'))}${field('Adres obiektu',input('address','','text','required maxlength="200" placeholder="Ulica, numer, miasto"'))}`,
      submitButton(client ? 'Dodaj obiekt' : 'Utwórz klienta'), async (data) => {
        state = await repository.write((db) => actions.saveClient(db, Object.fromEntries(data), client?.id));
        location.hash = routeLink('client', client?.id ?? state.clients.at(-1).id);
        notify(client ? 'Dodano obiekt.' : 'Utworzono klienta.');
      });
  }

  function reportForm(order) {
    const report = order.report;
    dialog('Raport z wykonania', `${report?.decision ? `<div class="callout rose">${icon('alert',19)}<div><b>Powód zwrotu</b><p>${esc(report.decision)}</p></div></div>` : ''}
      ${field('Opis wykonanych prac', area('work', report?.work, 'maxlength="5000"'))}
      <fieldset><legend>Etapy prac</legend>${checklists[order.type].map((check) => `<label class="checkbox"><input name="checks" type="checkbox" value="${esc(check)}" ${report?.checks.includes(check) ? 'checked' : ''}>${esc(check)}</label>`).join('')}</fieldset>
      ${field('Uwagi i wykryte problemy', area('notes', report?.notes, 'maxlength="3000"'))}
      <div class="form-grid">${field('Czas pracy na miejscu (h)', input('hours', report?.hours ?? suggestedHours(order), 'number', 'min="0" max="48" step="0.25" required'))}${field('Dojazd (km)', input('km', report?.km ?? '', 'number', 'min="0" max="2000" step="1" placeholder="np. 18"'))}</div>
      <fieldset><legend>Zużyte materiały <small>z magazynu: ${esc(stockName(stockKey(order)))}</small></legend>${[0, 1, 2, 3].map((i) => { const m = report?.materials?.[i]; return `<div class="material-row">${select(`mat_${i}`, 'Materiał', option('', '— wybierz —', m?.itemId ?? '') + state.items.map((it) => option(it.id, `${it.name} (${it.unit}) · na stanie ${nf(state.stock[stockKey(order)]?.[it.id] ?? 0, 2)}`, m?.itemId ?? '')).join(''))}${input(`qty_${i}`, m?.qty ?? '', 'number', 'min="0" step="0.1" placeholder="Ilość" aria-label="Ilość"')}</div>`; }).join('')}</fieldset>
      <div class="form-grid">${field(`Zdjęcia przed pracą${report?.before.length ? ` · zapisane: ${report.before.length}` : ''}`,file('before'))}${field(`Zdjęcia po pracy${report?.after.length ? ` · zapisane: ${report.after.length}` : ''}`,file('after'))}</div>
      <fieldset class="signature"><legend>Podpis klienta (odbiór prac)</legend>${report?.signature ? `<p class="muted">Zapisany podpis: ${esc(report.signature.name)}. Narysuj nowy, aby go zastąpić.</p>` : ''}
      <canvas id="signature-pad" width="600" height="190" aria-label="Pole podpisu klienta"></canvas><div class="signature-tools">${input('signer', report?.signature?.name ?? '', 'text', 'maxlength="100" placeholder="Imię i nazwisko klienta" aria-label="Imię i nazwisko podpisującego"')}${button('Wyczyść', 'clear-signature', 'x')}</div></fieldset>`,
      `${submitButton('Zapisz szkic', '', 'draft')}${submitButton('Wyślij do weryfikacji', 'primary', 'send')}`, async (data, command) => {
        const pad = document.querySelector('#signature-pad');
        const fields = { work: data.get('work'), notes: data.get('notes'), checks: data.getAll('checks'), hours: data.get('hours'), km: data.get('km'), materials: [0, 1, 2, 3].map((i) => ({ itemId: data.get(`mat_${i}`), qty: data.get(`qty_${i}`) })), signature: pad?.dataset.signed ? { name: data.get('signer'), image: pad.toDataURL('image/png') } : null };
        const send = command === 'send';
        if (send && !String(fields.work).trim()) throw new Error('Opisz wykonane prace przed wysłaniem raportu.');
        const [before, after] = await Promise.all(['before','after'].map((name) => readPhotos(data, name)));
        state = await repository.write((db) => actions.saveReport(db, order.id, fields, { before, after }, send, employee, actor()));
        notify(send ? 'Wysłano raport do weryfikacji.' : 'Zapisano szkic raportu.');
      }, true);
    setupSignature();
  }

  function suggestedHours(order) {
    const onsite = order.log?.find((l) => l.state === 'onsite');
    if (!onsite) return order.duration;
    const h = (Date.now() - Date.parse(onsite.at)) / 3600000;
    return h > 0.1 && h < 14 ? Math.max(0.25, Math.round(h * 4) / 4) : order.duration;
  }
  const stockName = (key) => key === 'main' ? 'Magazyn główny' : state.teams.find((t) => t.id === key)?.name ?? key;

  function setupSignature() {
    const pad = document.querySelector('#signature-pad');
    if (!pad) return;
    const ctx = pad.getContext('2d');
    ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0c1f2b';
    let drawing = false;
    const point = (e) => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * pad.width / r.width, (e.clientY - r.top) * pad.height / r.height]; };
    pad.addEventListener('pointerdown', (e) => { drawing = true; pad.setPointerCapture(e.pointerId); ctx.beginPath(); ctx.moveTo(...point(e)); e.preventDefault(); });
    pad.addEventListener('pointermove', (e) => { if (!drawing) return; ctx.lineTo(...point(e)); ctx.stroke(); pad.dataset.signed = '1'; e.preventDefault(); });
    const stop = () => { drawing = false; };
    pad.addEventListener('pointerup', stop);
    pad.addEventListener('pointercancel', stop);
  }

  async function readPhotos(data, name) {
    const files = data.getAll(name).filter((entry) => entry instanceof File && entry.size);
    if (files.length > 6) throw new Error('Wybierz maksymalnie 6 zdjęć w każdym polu.');
    const photos = [];
    for (const original of files) {
      if (original.size > 15 * 1024 * 1024) throw new Error(`Plik ${original.name} przekracza 15 MB.`);
      const url = URL.createObjectURL(original);
      try {
        const img = new Image();
        img.src = url;
        await img.decode();
        const scale = Math.min(1, (cloud() ? 1280 : 1440) / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const context = canvas.getContext('2d');
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(img, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', cloud() ? 0.72 : 0.84));
        if (!blob) throw new Error('Nie można zapisać obrazu.');
        photos.push({ name: original.name, blob, pid: Ostav.uid() });
      } catch {
        throw new Error(`Nie można otworzyć zdjęcia ${original.name}. Użyj pliku JPG, PNG lub WebP.`);
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    return photos;
  }

  function notify(message) {
    toast.innerHTML = `${icon('check', 19)}<span>${esc(message)}</span>`;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 4400);
  }

  const interactions = {
    menu() { menu = !menu; render(); document.querySelector('.menu-toggle')?.focus(); },
    metric(el) {
      filters = {};
      if (el.dataset.key === 'review') { reportsTab = 'review'; location.hash = '#reports'; return; }
      if (el.dataset.key === 'today') filters.date = today();
      else filters.status = el.dataset.key;
      location.hash = '#orders';
    },
    'clear-filters'() { filters = {}; render(); document.querySelector('[name=q]')?.focus(); },
    'reports-tab'(el) { reportsTab = el.dataset.key; render(); document.querySelector('.tabs .selected')?.focus(); },
    'calendar-day'(el) { selection = el.dataset.key; month = selection.slice(0, 7); render(); document.querySelector('.day.selected')?.focus(); },
    'calendar-today'() { selection = today(); month = selection.slice(0, 7); render(); document.querySelector('.day.selected')?.focus(); },
    'calendar-month'(el) {
      const next = new Date(`${month}-01T12:00:00Z`);
      next.setUTCMonth(next.getUTCMonth() + Number(el.dataset.offset));
      selection = next.toISOString().slice(0,10);
      month = selection.slice(0, 7);
      render();
      document.querySelector(`[data-offset="${el.dataset.offset}"]`)?.focus();
    },
    'new-client'() { if (canManage()) clientForm(); },
    'new-site'(el) { if (canManage()) clientForm(state.clients.find((c) => c.id === el.dataset.key)); },
    'new-order'(el) { if (canManage()) { if (modal.open) modal.close(); orderForm(null, el.dataset.client, el.dataset.assign, el.dataset.date, el.dataset.equipment); } },
    async 'plan-maintenance'() {
      let created = 0;
      state = await repository.write((db) => { created = actions.planMaintenance(db, actor()); });
      render();
      notify(created ? `Utworzono zleceń przeglądów: ${created}. Znajdziesz je w Dyspozytorze.` : 'Brak urządzeń do zaplanowania.');
    },
    'new-equipment'() { if (canManage()) equipmentForm(); },
    'show-equipment'(el) { showEquipment(el.dataset.key); },
    'edit-equipment'(el) { const e = state.equipment.find((x) => x.id === el.dataset.key); if (e && canManage()) { modal.close(); equipmentForm(e); } },
    'stock-in'() { if (canManage()) stockForm(false); },
    'stock-move'() { if (canManage()) stockForm(true); },
    'new-item'() { if (canManage()) itemForm(); },
    'edit-item'(el) { const i = state.items.find((x) => x.id === el.dataset.key); if (i && canManage()) itemForm(i); },
    'edit-contract'(el) { const c = state.clients.find((x) => x.id === el.dataset.key); if (c && canManage()) contractForm(c); },
    async 'remove-contract'(el) {
      state = await repository.write((db) => actions.saveContract(db, el.dataset.key, { remove: true }, actor()));
      modal.close(); render(); notify('Usunięto umowę.');
    },
    'edit-order'(el, order) { if (canManage() && order) orderForm(order); },
    'move-order'(el, order) {
      if (!canManage() || !order) return;
      dialog('Przełóż zlecenie', `<div class="form-grid">${field('Nowa data',input('date',order.date,'date','required'))}${field('Nowa godzina',input('start',order.start,'time','required'))}</div>${field('Powód zmiany terminu',area('reason','','maxlength="1000"'))}`, submitButton('Zapisz termin'), async (data) => {
        state = await repository.write((db) => actions.move(db, order.id, Object.fromEntries(data), actor()));
        notify('Przełożono zlecenie.');
      });
    },
    async begin(el, order) {
      if (!staff() || !order || el.disabled) return;
      el.disabled = true;
      try {
        state = await repository.write((db) => actions.begin(db, order.id, employee, actor()));
        render();
        notify('Rozpoczęto pracę.');
      } catch (error) {
        notify(error.message);
        el.disabled = false;
      }
    },
    async travel(el, order) {
      if (!staff() || !order || el.disabled) return;
      el.disabled = true;
      try { state = await repository.write((db) => actions.travel(db, order.id, employee, actor())); render(); notify('Zapisano wyjazd do klienta.'); }
      catch (error) { notify(error.message); el.disabled = false; }
    },
    'edit-report'(el, order) { if (staff() && order) reportForm(order); },
    'approve-report'(el, order) { if (canReview() && order) verifyForm(order, true); },
    'return-report'(el, order) { if (canReview() && order) verifyForm(order, false); },
    comment(el, order) {
      if (!order) return;
      dialog('Dodaj komentarz lub zdjęcie', `${field('Komentarz',area('comment','','maxlength="2000"'))}${field('Zdjęcia',file('photos'))}`,submitButton('Dodaj'),async (data) => {
        const photos = await readPhotos(data, 'photos');
        state = await repository.write((db) => actions.addComment(db, order.id, data.get('comment'), actor(), photos));
        notify('Zapisano wpis.');
      });
    },
    photo(el) {
      const source = el.dataset.remote ? el.querySelector('img')?.src : images[Number(el.dataset.key)];
      if (!source) return;
      if (source) dialog(esc(el.dataset.name), `<img class="lightbox" src="${source}" alt="${esc(el.dataset.name)}">`, '', null, true);
    },
    plan(el, order) { const o = state.orders.find((item) => item.id === el.dataset.key); if (o) planForm(o); },
    'board-day'(el) { const off = Number(el.dataset.offset); boardDay = off ? shift(boardDay, off) : today(); render(); },
    'board-week'(el) { const off = Number(el.dataset.offset); boardStart = off ? shift(boardStart, off) : monday(today()); render(); },
    print() { printPage(); },
    'clear-signature'() { const pad = document.querySelector('#signature-pad'); if (pad) { pad.getContext('2d').clearRect(0, 0, pad.width, pad.height); delete pad.dataset.signed; } },
    scan() { openScanner(); },
    auth(el) { authScreen(el.dataset.mode); },
    'open-owner'() { openOwner(); },
    'leave-owner'() { leaveOwner(); },
    'owner-preview'() { owner = { name: 'Jan Przykładowy', login: 'wlasciciel', preview: true }; ownerData = ownerSample(); renderOwner(); },
    async 'owner-logout'() { if (!owner?.preview) await Cloud.ownerLogout(); owner = null; ownerData = null; authScreen('owner'); },
    async 'owner-refresh'() { await loadOwner(); if (owner) notify('Odświeżono dane.'); },
    'owner-filter'(el) { ownerFilter = el.dataset.value; renderOwner(); },
    'owner-company'(el) { const c = ownerData?.companies.find((x) => x.id === el.dataset.key); if (c) ownerCompanyForm(c); },
    'owner-password'() { ownerPasswordForm(); },
    'go-login'() { modePref.set(''); state = null; authScreen('login'); },
    'open-demo'() { modePref.set('demo'); repository.configure({ mode: 'demo', key: 'state', onCommit: null }); role = prefs.get('role', 'manager'); repository.read().then((data) => { state = data; enterApp(); }); },
    'enter-app'() { enterApp(); },
    async logout() { await Cloud.logout(); user = null; modePref.set(''); repository.configure({ mode: 'demo', key: 'state', onCommit: null }); state = null; authScreen('login'); },
    'change-password'() { passwordForm(); },
    invite() { inviteForm(); },
    'edit-user'(el) { const u = adminData?.users.find((x) => x.id === el.dataset.key); if (u) userForm(u); },
    async 'reset-user'(el) {
      const u = adminData?.users.find((x) => x.id === el.dataset.key);
      try { const r = await Cloud.resetLink(u.id); await loadAdmin(); showLink('Link do zmiany hasła', `${esc(u.name)} · ważny 2 dni`, inviteLink(r.token)); } catch (e) { notify(e.message); }
    },
    async 'cancel-invite'(el) { try { await Cloud.cancelInvite(el.dataset.key); await loadAdmin(); notify('Anulowano.'); } catch (e) { notify(e.message); } },
    async 'new-recovery'() {
      try { const code = await Cloud.newRecovery(); dialog('Nowy kod odzyskiwania', `<p class="muted">Poprzedni kod przestał działać. Zapisz nowy:</p><div class="code-box"><b>${esc(code)}</b></div>`, button('Kopiuj', 'copy', 'reports', 'primary', `data-text="${esc(code)}"`), null); } catch (e) { notify(e.message); }
    },
    async copy(el) { try { await navigator.clipboard.writeText(el.dataset.text); notify('Skopiowano.'); } catch { notify('Zaznacz i skopiuj tekst ręcznie.'); } },
    async 'share-link'(el) { try { await navigator.share({ title: 'OstavDesk', text: 'Zaproszenie do OstavDesk', url: el.dataset.text }); } catch { /* cancelled */ } },
    'new-team'() { if (canManage()) teamForm(); },
    'new-person'() { if (canManage()) personForm(); },
    'edit-person'(el) { const p = personFor(state, el.dataset.key); if (p && canManage()) personForm(p); },
    'tour-start'() { menu = false; goTour(0); },
    'tour-go'(el) { goTour(Math.max(0, Math.min(tour.length - 1, tourStep + Number(el.dataset.offset)))); },
    'tour-close'() { tourStep = -1; prefs.set('tour', '-1'); try { localStorage.setItem('ostav-tour-seen', '1'); } catch { /* optional */ } render(); },
    'reset-demo'() {
      dialog('Resetuj dane demo', '<p>Wszystkie zmiany w tej przeglądarce zostaną usunięte, a przykładowe zlecenia, klienci i raporty wrócą do stanu początkowego.</p>', submitButton('Resetuj dane'), async () => {
        state = await repository.write((db) => actions.resetDemo(db));
        menu = false;
        location.hash = '#dashboard';
        notify('Przywrócono dane demonstracyjne.');
      });
    },
    close() { if (modal.open && !activeModal?.busy) modal.close(); },
  };

  function verifyForm(order, approved) {
    dialog(approved ? 'Zaakceptuj raport' : 'Zwróć raport do poprawy', `${approved ? `<p>Zlecenie ${code(order)} zostanie zakończone.</p>` : ''}${field(approved ? 'Uwagi kierownika (opcjonalnie)' : 'Powód zwrotu',area('reason','',`maxlength="2000" ${approved ? '' : 'required'}`))}`,
      submitButton(approved ? 'Zaakceptuj i zakończ' : 'Zwróć do poprawy'), async (data) => {
        state = await repository.write((db) => actions.review(db, order.id, approved, data.get('reason'), actor()));
        notify(approved ? 'Zaakceptowano raport i zakończono zlecenie.' : 'Zwrócono raport do poprawy.');
      });
  }

  document.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-act]');
    if (!button) return;
    interactions[button.dataset.act]?.(button, state ? viewOrders().find((o) => o.id === button.dataset.key) : undefined);
  });
  document.addEventListener('change', (event) => {
    const item = event.target;
    if (item.id === 'role') {
      role = item.value;
      prefs.set('role', role);
      const next = routeLink(staff() ? 'mine' : 'dashboard');
      if (location.hash === next) render();
      else location.hash = next;
    }
    if (item.form?.id === 'dialog-form' && item.name === 'type' && item.form.elements.duration) item.form.elements.duration.value = state.settings.durations[item.value];
    if (item.name === 'blocked' && item.form?.id === 'dialog-form') { item.form.querySelector('.block-reason').hidden = item.value !== 'yes'; return; }
    if (item.id === 'scan-file') { scanPhoto(item); return; }
    if (item.name === 'person' && item.form?.id === 'dialog-form') { const box = item.form.querySelector('.new-person'); if (box) box.hidden = item.value !== '__new'; }
    if (item.id === 'board-mode') { boardMode = item.value; render(); }
    if (item.id === 'map-date') { mapDate = item.value || today(); render(); }
    if (item.id === 'stats-range') { statsRange = Number(item.value); render(); }
    if (item.name === 'employee') { employee = item.value; prefs.set('employee', employee); render(); document.querySelector('[name=employee]')?.focus(); }
    if (item.form?.id === 'dialog-form' && item.name === 'clientId') {
      const client = state.clients.find((c) => c.id === item.value);
      item.form.elements.siteId.innerHTML = client.sites.map((s) => option(s.id, `${s.name} — ${s.address}`)).join('');
      if (item.form.elements.phone) item.form.elements.phone.value = client.phone;
      if (item.form.elements.equipmentId) item.form.elements.equipmentId.innerHTML = equipmentOptions(client.id);
    }
  });
  document.addEventListener('input', (event) => {
    if (event.target.form?.id !== 'filters') return;
    filters = Object.fromEntries(new FormData(event.target.form));
    document.querySelector('#order-results').innerHTML = orderResults();
  });
  document.addEventListener('submit', async (event) => {
    if (event.target.id === 'auth-form') { event.preventDefault(); submitAuth(event.target); return; }
    if (event.target.id === 'filters') event.preventDefault();
    if (event.target.id !== 'settings-form') return;
    event.preventDefault();
    const box = event.target.querySelector('.form-error');
    try {
      state = await repository.write((db) => actions.saveSettings(db, Object.fromEntries(new FormData(event.target)), actor()));
      render();
      notify('Zapisano ustawienia. Wszystkie wyliczenia zostały odświeżone.');
    } catch (error) { box.textContent = error.message; box.hidden = false; }
  });
  modal.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!activeModal?.submit || activeModal.busy) return;
    const form = event.target;
    const errorBox = form.querySelector('.form-error');
    const data = new FormData(form);
    activeModal.busy = true;
    errorBox.hidden = true;
    const controls = [...form.querySelectorAll('button')];
    controls.forEach((element) => { element.disabled = true; });
    try {
      await activeModal.submit(data, event.submitter?.value);
      modal.close();
      render();
    } catch (error) {
      errorBox.textContent = error.message || 'Nie udało się zapisać zmian.';
      errorBox.hidden = false;
      errorBox.scrollIntoView({ block: 'nearest' });
    } finally {
      if (activeModal) activeModal.busy = false;
      controls.forEach((element) => { element.disabled = false; });
    }
  });
  modal.addEventListener('cancel', (event) => { if (activeModal?.busy) event.preventDefault(); });
  modal.addEventListener('close', () => {
    activeModal = null;
    if (deferredRefresh) { deferredRefresh = false; render(); }
  });
  document.addEventListener('input', (event) => {
    if (event.target.id !== 'owner-search' || !ownerData) return;
    ownerQuery = event.target.value;
    document.querySelector('#owner-list').innerHTML = ownerCompanies();
  });
  document.addEventListener('dragstart', (event) => {
    const card = event.target.closest?.('[data-drag]');
    if (card) { event.dataTransfer.setData('text/plain', card.dataset.drag); event.dataTransfer.effectAllowed = 'move'; card.classList.add('dragging'); }
  });
  document.addEventListener('dragend', () => document.querySelectorAll('.dragging, .drop-over').forEach((el) => el.classList.remove('dragging', 'drop-over')));
  document.addEventListener('dragover', (event) => {
    const zone = event.target.closest?.('[data-drop]');
    if (!zone) return;
    event.preventDefault();
    document.querySelectorAll('.drop-over').forEach((el) => el !== zone && el.classList.remove('drop-over'));
    zone.classList.add('drop-over');
  });
  document.addEventListener('drop', async (event) => {
    const zone = event.target.closest?.('[data-drop]');
    const id = event.dataTransfer?.getData('text/plain');
    if (!zone || !id) return;
    event.preventDefault();
    const order = state.orders.find((o) => o.id === id);
    if (!order) return;
    try {
      state = await repository.write((db) => actions.plan(db, id, zone.dataset.drop, zone.dataset.date || order.date, actor()));
      render();
      notify(zone.dataset.drop ? 'Przydzielono ekipę i termin.' : 'Przeniesiono do planowania.');
    } catch (error) { notify(error.message); render(); }
  });
  window.addEventListener('hashchange', () => {
    if (location.hash === '#owner') { if (!owner) openOwner(); return; }
    if (owner) return;
    const inv = location.hash.match(/^#invite\/(\w+)/);
    if (inv) { if (!cloud()) { state = null; showInvite(inv[1]); } return; }
    if (!state) return;
    takeEquipmentLink();
    menu = false;
    render();
    document.querySelector('#content').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });

  function enterApp() {
    if (!state) return;
    if (!cloud() && !personFor(state, employee)) employee = state.people[0]?.id ?? '';
    if (cloud() && staff() && !personFor(state, employee)) { app.innerHTML = `<main class="auth"><section class="auth-card"><h1>Brak przypisania</h1><p class="muted">Twoje konto nie jest powiązane z pracownikiem w zespole firmy. Poproś administratora o przypisanie (Administracja → Edytuj).</p>${button('Wyloguj', 'logout', 'logout', 'wide')}</section></main>`; return; }
    takeEquipmentLink();
    let seen = true;
    try { seen = Boolean(localStorage.getItem('ostav-tour-seen')); } catch { /* optional */ }
    if (!cloud() && !seen && tourStep < 0 && (!location.hash || location.hash === '#demo')) { tourStep = 0; prefs.set('tour', '0'); role = 'manager'; prefs.set('role', role); }
    if (location.hash === '#demo') history.replaceState(null, '', '#dashboard');
    render();
  }
  async function boot() {
    if ('serviceWorker' in navigator && location.protocol !== 'file:' && !document.documentElement.hasAttribute('data-preview')) {
      navigator.serviceWorker.register('./sw.js').catch(() => { /* Core functionality remains available online. */ });
    }
    repository.subscribe(async () => {
      if (!state) return;
      try {
        state = await repository.read();
        if (modal.open) deferredRefresh = true;
        else render();
      } catch { notify('Nie udało się odświeżyć danych.'); }
    });
    if (location.hash === '#owner') { await openOwner(); return; }
    const invite = location.hash.match(/^#invite\/(\w+)/);
    if (invite) { await Cloud.logout().catch(() => {}); showInvite(invite[1]); return; }
    if (Cloud.session()?.token) {
      try { await startCloud(); enterApp(); }
      catch (e) { user = null; state = null; authScreen('login', { error: e.message }); }
      return;
    }
    const wantsDemo = location.hash === '#demo' || new URLSearchParams(location.search).has('demo');
    if (wantsDemo) modePref.set('demo');
    if (modePref.get() !== 'demo') { authScreen('login'); return; }
    state = await repository.read();
    enterApp();
  }
  boot().catch((error) => {
    app.innerHTML = `<div class="fatal-error"><h1>OstavDesk</h1><p>${esc(error.message || 'Nie można wczytać aplikacji.')}</p><button class="btn primary" id="retry">Spróbuj ponownie</button></div>`;
    document.querySelector('#retry').onclick = () => location.reload();
  });
})();
