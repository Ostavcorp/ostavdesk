(function () {
  'use strict';

  const { types, statuses, checklists, today, shift, repository, actions, clientFor, siteFor, assigneeFor, assignedTo, personFor } = Ostav;
  const app = document.querySelector('#app');
  const modal = document.querySelector('#modal');
  const toast = document.querySelector('#toast');
  const labels = { dashboard: 'Pulpit', orders: 'Zlecenia', calendar: 'Kalendarz', reports: 'Raporty', clients: 'Klienci', team: 'Zespół', mine: 'Moje zlecenia' };
  const paths = {
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
    dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    orders: '<rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6m-6 4h6"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 5h.01m4 0h.01m4 0h.01"/>',
    reports: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Zm0 0v6h6M8 13h8m-8 4h8"/>',
    clients: '<path d="M3 21h18M5 21V7l7-4 7 4v14M9 10h.01m6 0h.01M9 14h.01m6 0h.01m-4 7v-4h2v4"/>',
    team: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/><circle cx="9" cy="7" r="4"/>',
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
  const byTime = (a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`);

  const prefs = {
    get(key, fallback) { try { return sessionStorage.getItem('ostav-' + key) || fallback; } catch { return fallback; } },
    set(key, value) { try { sessionStorage.setItem('ostav-' + key, value); } catch { /* Optional display preference. */ } },
  };
  let state;
  let role = prefs.get('role', 'manager');
  let employee = prefs.get('employee', 'p1');
  let selection = today();
  let month = selection.slice(0, 7);
  let filters = {};
  let reportsTab = 'review';
  let menu = false;
  let images = [];
  let toastTimer;
  let activeModal;
  let deferredRefresh = false;
  const staff = () => role === 'employee';
  const actor = () => staff() ? personFor(state, employee).name : (role === 'office' ? 'Biuro' : 'Kierownik');
  const canManage = () => !staff();
  const canReview = () => role === 'manager';
  const viewOrders = () => state.orders.filter((order) => !staff() || assignedTo(state, order, employee));

  function route() {
    const [page, encoded] = location.hash.slice(1).split('/');
    const visible = staff() ? ['mine', 'calendar', 'reports', 'order'] : [...Object.keys(labels).filter((key) => key !== 'mine'), 'order', 'client', 'crew', 'person'];
    let id = '';
    try { id = decodeURIComponent(encoded ?? ''); } catch { /* An invalid URL produces an empty detail page. */ }
    return { page: visible.includes(page) ? page : (staff() ? 'mine' : 'dashboard'), id };
  }

  function navItem(key, active) {
    const n = key === 'reports' && !staff() ? state.orders.filter((o) => o.status === 'review').length : 0;
    return `<a class="nav-link ${key === active ? 'selected' : ''}" ${key === active ? 'aria-current="page"' : ''} href="${routeLink(key)}">${icon(key === 'mine' ? 'brief' : key, 19)}<span>${labels[key]}</span>${n ? `<b class="nav-count">${n}</b>` : ''}</a>`;
  }

  function render() {
    images.forEach((url) => URL.revokeObjectURL(url));
    images = [];
    const { page, id } = route();
    const active = { order: staff() ? 'mine' : 'orders', client: 'clients', crew: 'team', person: 'team' }[page] ?? page;
    const links = staff() ? ['mine', 'calendar', 'reports'] : ['dashboard', 'orders', 'calendar', 'reports', 'clients', 'team'];
    const name = staff() ? personFor(state, employee).name : (role === 'office' ? 'Biuro' : 'Ewa Sowa');
    const views = { dashboard, orders, calendar, reports, clients, team, mine, order: orderDetails, client: clientDetails, crew: (key) => teamDetails(key, true), person: (key) => teamDetails(key, false) };
    app.innerHTML = `<div class="shell ${menu ? 'menu-open' : ''}">
      <aside class="sidebar" id="sidebar"><a href="${routeLink(staff() ? 'mine' : 'dashboard')}" class="brand"><span class="brand-mark">${icon('layers', 23)}</span><strong>Ostav<span>Desk</span></strong></a>
      <div class="workspace"><span class="work-icon">${icon('brief', 17)}</span><span><b>OstavDesk</b><small>Panel firmy</small></span></div>
      <div class="nav-title">Nawigacja</div><nav aria-label="Menu główne">${links.map((key) => navItem(key, active)).join('')}</nav>
      <div class="sidebar-bottom"><div class="demo-chip">${icon('info', 17)}<div><strong>Tryb demonstracyjny</strong><small>Zmiany zapisują się w tej przeglądarce.</small></div></div></div></aside>
      <button class="scrim" data-act="menu" aria-label="Zamknij menu"></button>
      <div class="main-area"><header class="topbar"><div class="crumb"><button class="icon-btn menu-toggle" data-act="menu" aria-expanded="${menu}" aria-controls="sidebar" aria-label="Menu">${icon('menu')}</button><span class="crumb-root">Obszar roboczy</span><span class="crumb-arrow">${icon('chevron', 14)}</span><span>${labels[active]}</span></div>
      <div class="top-actions"><span class="demo-label"><i></i> DEMO</span><label class="select role-select">${icon('team', 17)}<select id="role" aria-label="Rola demonstracyjna">${opts({ manager: 'Kierownik', office: 'Biuro', employee: 'Pracownik' }, role)}</select>${icon('down', 14)}</label><div class="top-avatar" title="${esc(name)}">${avatar(name)}</div></div></header>
      <main id="content" tabindex="-1">${views[page](id)}</main></div></div>`;
    document.title = `OstavDesk — ${labels[active]}`;
  }

  function heading(title, description = '', tools = '') {
    return `<div class="page-heading"><div><h1>${title}</h1>${description ? `<p>${description}</p>` : ''}</div>${tools ? `<div class="heading-tools">${tools}</div>` : ''}</div>`;
  }
  const panel = (title, body, extra = '', subtitle = '') => `<section class="panel"><div class="panel-head"><div><h2>${title}</h2>${subtitle ? `<p>${subtitle}</p>` : ''}</div>${extra}</div>${body}</section>`;
  const newOrder = () => button('Nowe zlecenie', 'new-order', 'plus', 'primary');

  function orderTable(list, compact = false) {
    if (!list.length) return empty('Brak zleceń do wyświetlenia.');
    return `<table class="order-table ${compact ? 'compact' : ''}"><thead><tr><th>Zlecenie</th><th>${compact ? 'Termin' : 'Klient / obiekt'}</th>${compact ? '' : '<th>Termin</th>'}<th>Wykonawca</th><th>Status</th></tr></thead><tbody>${list.map((o) => {
      const owner = assigneeFor(state, o.assignment);
      return `<tr><td><a class="order-title" href="${routeLink('order', o.id)}">${esc(o.title)}</a><div class="order-meta"><span>${code(o)}</span>${typeTag(o.type)}</div></td>
        ${compact ? '' : `<td data-label="Klient"><b>${esc(clientFor(state, o)?.name)}</b><small>${esc(siteFor(state, o)?.name)}</small></td>`}
        <td data-label="Termin"><b>${o.date === today() ? 'Dzisiaj' : shortDate(o.date)}</b><small>${esc(o.start)}</small></td>
        <td class="assignee-cell" data-label="Wykonawca">${owner ? `<span class="assignee">${avatar(owner.name, owner.color ?? 'purple')}<span>${esc(owner.name)}</span></span>` : '<span class="muted">Bez przydziału</span>'}</td>
        <td class="status-cell">${badge(o.status)}</td></tr>`;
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
    const notices = [
      ...pending.map((o) => [o, 'Raport czeka na weryfikację', 'reports', 'amber']),
      ...returned.map((o) => [o, 'Raport zwrócony do poprawy', 'alert', 'rose']),
      ...(firstNew ? [[firstNew, 'Brak przydzielonego wykonawcy', 'team', 'blue']] : []),
    ];
    return `${heading('Panel operacyjny', 'Zlecenia, harmonogram ekip i raporty do sprawdzenia.', `<span class="date-pill">${icon('calendar', 17)}${longDate(date)}</span>${newOrder()}`)}
      <div class="metrics">${stats.map(([label, key, symbol, tone, list]) => `<button class="metric" data-act="metric" data-key="${key}"><span class="metric-top"><span class="tile ${tone}">${icon(symbol, 21)}</span>${icon('chevron', 17)}</span><strong>${list.length}</strong><span>${label}</span></button>`).join('')}</div>
      <div class="dashboard-grid"><div>${panel('Najbliższe zlecenia', orderTable(upcoming, true), actionLink('Wszystkie zlecenia', 'orders'), 'Harmonogram od dzisiaj')}</div>
      <div class="side-panels">${panel('Wymaga uwagi', notices.length ? `<div class="notices">${notices.slice(0, 4).map(([o, label, ico, tone]) => `<a class="notice" href="${routeLink('order', o.id)}"><span class="tile ${tone}">${icon(ico, 17)}</span><span><b>${label}</b><small>${code(o)} · ${esc(o.title)}</small></span>${icon('chevron', 15)}</a>`).join('')}</div>` : empty('Nie ma spraw wymagających uwagi.'), '', `${notices.length} ${notices.length === 1 ? 'pozycja' : 'pozycje'}`)}
      ${panel('Ekipy', `<div class="team-mini">${state.teams.map((t) => `<a href="${routeLink('crew', t.id)}">${avatar(t.name.replace('Ekipa ', ''), t.color)}<div><b>${esc(t.name)}</b><small>${esc(t.specialty)}</small></div>${icon('chevron', 15)}</a>`).join('')}</div>`, actionLink('Zespół', 'team'))}</div></div>`;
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
        && (!filters.status || filters.status === o.status) && (!filters.date || filters.date === o.date)
        && (!assignee || assignee === o.assignment || (assignee.startsWith('person:') && assignedTo(state, o, assignee.slice(7))));
    });
    return `<div class="results-count">Liczba zleceń: ${list.length}</div>${orderTable(list)}`;
  }
  function orders() {
    return `${heading('Zlecenia', 'Planuj wizyty i sprawdzaj postęp prac.', newOrder())}<section class="panel">
      <form class="filters" id="filters" role="search"><label class="search-field">${icon('search', 19)}<input name="q" type="search" placeholder="Szukaj zleceń, klientów lub adresów" aria-label="Szukaj zleceń" value="${esc(filters.q)}"></label>
      ${select('type', 'Typ zlecenia', option('', 'Wszystkie typy') + opts(types, filters.type))}${select('status', 'Status zlecenia', option('', 'Wszystkie statusy') + opts(statuses, filters.status))}
      ${select('assignee', 'Wykonawca', assignOptions(filters.assignee).replace('Bez przydziału', 'Wszyscy wykonawcy'))}
      <input type="date" name="date" aria-label="Data zlecenia" value="${esc(filters.date)}">${button('Wyczyść', 'clear-filters')}</form><div id="order-results" aria-live="polite">${orderResults()}</div></section>`;
  }

  function orderCards(list) {
    if (!list.length) return empty('Brak zleceń w tym widoku.');
    return `<div class="card-grid jobs">${list.map((o) => {
      const site = siteFor(state, o);
      return `<article class="panel job-card"><div class="job-card-top">${typeTag(o.type)}${badge(o.status)}</div><p class="muted job-number">${code(o)} · ${shortDate(o.date)} · ${esc(o.start)}</p><h2><a href="${routeLink('order', o.id)}">${esc(o.title)}</a></h2><p class="job-address">${icon('pin', 17)}${esc(site.address)}</p><div class="job-actions"><a class="btn" target="_blank" rel="noopener" href="${map(site.address)}">${icon('pin', 17)}Mapa</a><a class="btn" href="${tel(o.phone)}">${icon('phone', 17)}Zadzwoń</a><a class="btn primary" href="${routeLink('order', o.id)}">Otwórz</a></div></article>`;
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
    const list = state.orders.filter((o) => o.clientId === id);
    return `<div class="back">${actionLink('Wszyscy klienci', 'clients')}</div>${heading(esc(client.name), '', button('Nowe zlecenie', 'new-order', 'plus', 'primary', `data-client="${esc(id)}"`))}<div class="details-grid"><div class="stack">${panel('Historia zleceń', orderTable(list))}</div><div class="stack">${panel('Dane kontaktowe', `<div class="panel-body contact-links"><a href="${tel(client.phone)}">${icon('phone', 17)}${esc(client.phone)}</a><a href="mailto:${esc(client.email)}">${icon('mail', 17)}${esc(client.email)}</a></div>`)}${panel('Obiekty', `<div class="panel-body sites">${client.sites.map((s) => `<details><summary>${esc(s.name)}</summary><a target="_blank" rel="noopener" href="${map(s.address)}">${esc(s.address)}</a><small>Zakończone zlecenia</small>${list.filter((o) => o.siteId === s.id && o.status === 'closed').map((o) => actionLink(`${code(o)} · ${esc(o.title)}`, 'order', o.id)).join('') || '<span class="muted">Brak zakończonych zleceń.</span>'}</details>`).join('')}</div>`, button('Dodaj obiekt', 'new-site', 'plus', '', `data-key="${esc(id)}"`))}</div></div>`;
  }

  function team() {
    const crews = state.teams.map((t) => `<article class="panel entity"><span class="tile ${t.color}">${icon('team', 22)}</span><h2>${actionLink(esc(t.name), 'crew', t.id)}</h2><p>${esc(t.specialty)}</p><div class="entity-foot"><span>Pracownicy: ${state.people.filter((p) => p.teamId === t.id).length}</span><span>Zlecenia: ${state.orders.filter((o) => o.assignment === `team:${t.id}`).length}</span></div></article>`).join('');
    return `${heading('Zespół', 'Ekipy, pracownicy i ich przydziały.')}<h2 class="section-title">Ekipy</h2><div class="card-grid">${crews}</div><h2 class="section-title">Pracownicy <small>${state.people.length}</small></h2><div class="card-grid">${state.people.map((p, i) => `<article class="panel entity">${avatar(p.name, ['blue','teal','purple'][i % 3])}<h2>${actionLink(esc(p.name), 'person', p.id)}</h2><p>${esc(p.title)}${p.teamId ? ` · ${esc(state.teams.find((t) => t.id === p.teamId).name)}` : ''}</p><a class="entity-contact" href="${tel(p.phone)}">${icon('phone', 16)}${esc(p.phone)}</a></article>`).join('')}</div>`;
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
    if (staff() && ['assigned','moved'].includes(o.status)) controls.push(button('Rozpocznij pracę', 'begin', 'play', 'primary', key));
    if (staff() && ['active','returned'].includes(o.status)) controls.push(button(o.report ? 'Uzupełnij raport' : 'Wypełnij raport', 'edit-report', 'reports', 'primary', key));
    if (canReview() && o.status === 'review') controls.push(button('Zwróć do poprawy','return-report','note','',key), button('Zaakceptuj raport','approve-report','check','primary',key));
    const report = o.report;
    const reportPanel = report ? panel('Raport z wykonania', `<div class="panel-body report-detail">
      ${report.decision ? `<div class="callout ${o.status === 'returned' ? 'rose' : 'teal'}">${icon(o.status === 'returned' ? 'alert' : 'check', 19)}<div><b>${o.status === 'returned' ? 'Powód zwrotu' : 'Uwagi kierownika'}</b><p>${esc(report.decision)}</p></div></div>` : ''}
      <h3>Wykonane prace</h3><p class="preserve">${esc(report.work || 'Brak opisu.')}</p><h3>Etapy prac</h3><ul class="checks">${checklists[o.type].map((check) => `<li>${report.checks.includes(check) ? `<span class="check-icon">${icon('check', 15)}</span>` : '<span class="check-icon unchecked"></span>'}${esc(check)}</li>`).join('')}</ul>
      ${report.notes ? `<h3>Uwagi i problemy</h3><p class="preserve">${esc(report.notes)}</p>` : ''}
      <div class="photo-pair"><div><h3>Przed pracą</h3>${gallery(report.before)}</div><div><h3>Po pracy</h3>${gallery(report.after)}</div></div>
      ${report.submittedAt ? `<p class="muted">Wysłano: ${stamp(report.submittedAt)}</p>` : ''}</div>`) : '';
    return `<div class="back">${actionLink(staff() ? 'Moje zlecenia' : 'Wszystkie zlecenia', staff() ? 'mine' : 'orders')}</div>
      <div class="detail-label">${code(o)} ${typeTag(o.type)} ${badge(o.status)}</div>${heading(esc(o.title), '', controls.join(''))}
      <div class="details-grid"><div class="stack">${panel('Zakres prac', `<div class="panel-body"><p class="preserve">${esc(o.description)}</p></div>`)}${reportPanel}
      ${panel('Komentarze i zdjęcia', `<div class="panel-body"><div class="comment-list">${o.comments.map((item) => `<article><div><b>${esc(item.by)}</b><small>${stamp(item.at)}</small></div><p class="preserve">${esc(item.text)}</p></article>`).join('') || '<p class="muted">Brak komentarzy.</p>'}</div><h3>Zdjęcia zlecenia</h3>${gallery(o.photos)}</div>`, button('Dodaj', 'comment', 'plus', '', key))}</div>
      <div class="stack">${panel('Szczegóły zlecenia', `<div class="panel-body details-list"><div>${icon('clients', 19)}<div><small>Klient i obiekt</small><b>${staff() ? esc(client.name) : actionLink(esc(client.name), 'client', client.id)}</b><span>${esc(site.name)}</span></div></div><div>${icon('pin', 19)}<div><small>Adres</small><span>${esc(site.address)}</span></div></div><div>${icon('calendar', 19)}<div><small>Termin</small><b>${longDate(o.date)}, ${esc(o.start)}</b></div></div><div>${icon('team', 19)}<div><small>Wykonawca</small><b>${esc(assignee?.name ?? 'Bez przydziału')}</b></div></div><div class="contact-actions"><a class="btn" target="_blank" rel="noopener" href="${map(site.address)}">${icon('pin', 17)}Otwórz mapę</a><a class="btn" href="${tel(o.phone)}">${icon('phone', 17)}${esc(o.phone)}</a></div></div>`)}
      ${panel('Historia zmian', `<ol class="timeline">${[...o.history].reverse().map((entry) => `<li><b>${esc(entry.label)}</b><small>${esc(entry.by)} · ${stamp(entry.at)}</small>${entry.detail ? `<p>${esc(entry.detail)}</p>` : ''}</li>`).join('')}</ol>`)}</div></div>`;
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

  function orderForm(order, clientId = '') {
    const c = state.clients.find((item) => item.id === (order?.clientId ?? clientId)) ?? state.clients[0];
    const key = order?.id;
    dialog(order ? 'Edytuj zlecenie' : 'Nowe zlecenie', `
      ${field('Nazwa zlecenia', input('title', order?.title, 'text', 'required maxlength="100" placeholder="np. Montaż klimatyzacji"'))}
      <div class="form-grid">${field('Klient', select('clientId','Klient',state.clients.map((item) => option(item.id,item.name,c.id)).join(''),true))}${field('Obiekt', select('siteId','Obiekt',c.sites.map((s) => option(s.id,`${s.name} — ${s.address}`,order?.siteId)).join(''),true))}</div>
      <div class="form-grid">${field('Typ zlecenia', select('type','Typ zlecenia',opts(types,order?.type),true))}${field('Telefon kontaktowy', input('phone', order?.phone ?? c.phone,'tel','required maxlength="40"'))}</div>
      <div class="form-grid time-fields">${field('Data',input('date',order?.date ?? today(),'date','required'))}${field('Godzina',input('start',order?.start ?? '09:00','time','required'))}${field('Wykonawca',select('assignment','Wykonawca',assignOptions(order?.assignment)))}</div>
      ${field('Opis prac',area('description',order?.description,'required maxlength="4000"'))}${field('Zdjęcia zlecenia',file('photos'))}`,
      submitButton(order ? 'Zapisz zmiany' : 'Utwórz zlecenie'), async (data) => {
        const photos = await readPhotos(data, 'photos');
        state = await repository.write((db) => actions.saveOrder(db, Object.fromEntries(data), key, actor(), photos));
        location.hash = routeLink('order', key ?? state.orders[0].id);
        notify(order ? 'Zapisano zlecenie.' : 'Utworzono zlecenie.');
      }, true);
  }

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
      <div class="form-grid">${field(`Zdjęcia przed pracą${report?.before.length ? ` · zapisane: ${report.before.length}` : ''}`,file('before'))}${field(`Zdjęcia po pracy${report?.after.length ? ` · zapisane: ${report.after.length}` : ''}`,file('after'))}</div>`,
      `${submitButton('Zapisz szkic', '', 'draft')}${submitButton('Wyślij do weryfikacji', 'primary', 'send')}`, async (data, command) => {
        const fields = { work: data.get('work'), notes: data.get('notes'), checks: data.getAll('checks') };
        const send = command === 'send';
        if (send && !String(fields.work).trim()) throw new Error('Opisz wykonane prace przed wysłaniem raportu.');
        const [before, after] = await Promise.all(['before','after'].map((name) => readPhotos(data, name)));
        state = await repository.write((db) => actions.saveReport(db, order.id, fields, { before, after }, send, employee, actor()));
        notify(send ? 'Wysłano raport do weryfikacji.' : 'Zapisano szkic raportu.');
      }, true);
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
        const scale = Math.min(1, 1440 / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const context = canvas.getContext('2d');
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(img, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.84));
        if (!blob) throw new Error('Nie można zapisać obrazu.');
        photos.push({ name: original.name, blob });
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
    'new-order'(el) { if (canManage()) orderForm(null, el.dataset.client); },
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
        window.alert(error.message);
        el.disabled = false;
      }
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
      const source = images[Number(el.dataset.key)];
      if (source) dialog(esc(el.dataset.name), `<img class="lightbox" src="${source}" alt="${esc(el.dataset.name)}">`, '', null, true);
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
    interactions[button.dataset.act]?.(button, viewOrders().find((o) => o.id === button.dataset.key));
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
    if (item.name === 'employee') { employee = item.value; prefs.set('employee', employee); render(); document.querySelector('[name=employee]')?.focus(); }
    if (item.form?.id === 'dialog-form' && item.name === 'clientId') {
      const client = state.clients.find((c) => c.id === item.value);
      item.form.elements.siteId.innerHTML = client.sites.map((s) => option(s.id, `${s.name} — ${s.address}`)).join('');
      item.form.elements.phone.value = client.phone;
    }
  });
  document.addEventListener('input', (event) => {
    if (event.target.form?.id !== 'filters') return;
    filters = Object.fromEntries(new FormData(event.target.form));
    document.querySelector('#order-results').innerHTML = orderResults();
  });
  document.addEventListener('submit', (event) => { if (event.target.id === 'filters') event.preventDefault(); });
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
  window.addEventListener('hashchange', () => {
    if (!state) return;
    menu = false;
    render();
    document.querySelector('#content').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });

  repository.read().then((data) => {
    state = data;
    if (!personFor(state, employee)) employee = state.people[0].id;
    render();
    if ('serviceWorker' in navigator && location.protocol !== 'file:' && !document.documentElement.hasAttribute('data-preview')) {
      navigator.serviceWorker.register('./sw.js').catch(() => { /* Core functionality remains available online. */ });
    }
    repository.subscribe(async () => {
      try {
        state = await repository.read();
        if (modal.open) deferredRefresh = true;
        else render();
      } catch { notify('Nie udało się odświeżyć danych.'); }
    });
  }).catch((error) => {
    app.innerHTML = `<div class="fatal-error"><h1>OstavDesk</h1><p>${esc(error.message || 'Nie można wczytać aplikacji.')}</p><button class="btn primary" id="retry">Spróbuj ponownie</button></div>`;
    document.querySelector('#retry').onclick = () => location.reload();
  });
})();
