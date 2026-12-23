(function () {
  'use strict';

  const types = {
    installation: 'Montaż', service: 'Serwis', inspection: 'Przegląd',
    repair: 'Naprawa', other: 'Inne',
  };
  const statuses = {
    new: 'Nowe', assigned: 'Przydzielone', active: 'W realizacji',
    review: 'Do weryfikacji', returned: 'Do poprawy', closed: 'Zakończone', moved: 'Przełożone',
  };
  const checklists = {
    installation: ['Zabezpieczenie stanowiska', 'Zamontowanie i podłączenie urządzenia', 'Test uruchomienia', 'Instruktaż dla klienta'],
    service: ['Odczyt parametrów pracy', 'Czyszczenie i konserwacja', 'Test po serwisie', 'Przekazanie zaleceń klientowi'],
    inspection: ['Oględziny instalacji', 'Pomiary kontrolne', 'Przekazanie zaleceń klientowi'],
    repair: ['Diagnoza usterki', 'Usunięcie usterki', 'Test działania'],
    other: ['Sprawdzenie zakresu prac', 'Potwierdzenie wykonania'],
  };
  const warsaw = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw', dateStyle: 'short' });
  const today = () => warsaw.format(new Date());
  const shift = (date, days) => {
    const utc = new Date(`${date}T12:00:00Z`);
    utc.setUTCDate(utc.getUTCDate() + days);
    return utc.toISOString().slice(0, 10);
  };
  const time = () => new Date().toISOString();
  const uid = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const fail = (message) => { throw new Error(message); };
  const clean = (value) => String(value ?? '').trim();

  const SCHEMA = 3;
  const priorities = { critical: 'Krytyczny', high: 'Wysoki', normal: 'Normalny', low: 'Niski' };
  const DEFAULT_SETTINGS = {
    vat: 23, hourRate: 140, costRate: 65, kmRate: 2.2, kmCost: 1.1, workday: { start: 8, end: 18 },
    sla: { critical: { react: 2, fix: 8 }, high: { react: 4, fix: 16 }, normal: { react: 8, fix: 40 }, low: { react: 24, fix: 80 } },
    durations: { installation: 4, service: 2, inspection: 1.5, repair: 2, other: 1 },
  };
  function rng(seed) { // mulberry32 — deterministic demo data
    return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const iso = (ms) => new Date(ms).toISOString();
  const addMonths = (date, months) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() + months); return d.toISOString().slice(0, 10); };
  const nextService = (eq) => addMonths(eq.lastService, eq.intervalMonths);

  function emptyState(companyName = '') {
    return { version: SCHEMA, nextNumber: 1, company: companyName, settings: structuredClone(DEFAULT_SETTINGS), clients: [], teams: [], people: [], equipment: [], items: [], stock: { main: {} }, moves: [], audit: [], orders: [] };
  }
  function seed() {
    const names = ['Piotr Nowak', 'Marek Lis', 'Kamil Wójcik', 'Anna Kowal', 'Michał Król', 'Tomasz Zając', 'Julia Wrona', 'Jakub Mazur', 'Paweł Sikora', 'Marta Wilk', 'Adam Leśniak', 'Ola Bednarek', 'Filip Górecki', 'Karol Urban', 'Ewa Sowa'];
    const teams = [
      { id: 'm1', name: 'Ekipa Montaż A', specialty: 'Montaż i uruchomienia', color: 'blue' },
      { id: 's1', name: 'Ekipa Serwis B', specialty: 'Przeglądy i naprawy', color: 'teal' },
      { id: 'm2', name: 'Ekipa Montaż C', specialty: 'Modernizacje instalacji', color: 'purple' },
    ];
    const people = names.map((name, i) => ({
      id: `p${i+1}`, name, teamId: i < 12 ? teams[Math.floor(i/4)].id : '',
      title: i < 12 ? (i % 4 === 0 ? 'Lider ekipy' : 'Technik') : ['Biuro', 'Biuro', 'Kierownik'][i-12],
      phone: `+48 000 100 ${String(i+1).padStart(3, '0')}`,
      email: `pracownik.${i+1}@ostavdesk.example`,
    }));
    const contracts = {
      0: { number: 'UM/2026/014', from: '2026-01-01', until: '2026-12-31', level: 'premium', hourRate: 150, discount: 5 },
      2: { number: 'UM/2026/021', from: '2026-03-01', until: '2027-02-28', level: 'standard', hourRate: 140, discount: 0 },
      4: { number: 'UM/2026/030', from: '2026-05-01', until: '2027-04-30', level: 'premium', hourRate: 135, discount: 10 },
    };
    const clients = [
      ['NordHaus Sp. z o.o.', 'Biuro NordHaus', 'ul. Księcia Witolda 48, Wrocław', 51.1162, 17.0405],
      ['Alicja Krawiec', 'Dom przy Morelowej', 'ul. Morelowa 12, Wrocław', 51.0745, 17.0061],
      ['Browar Nadodrze', 'Lokal Nadodrze', 'ul. Jedności Narodowej 87, Wrocław', 51.1214, 17.0447],
      ['Forma Studio', 'Studio przy Świdnickiej', 'ul. Świdnicka 40, Wrocław', 51.1047, 17.0302],
      ['Osiedle Zielona Przystań', 'Budynek B', 'ul. Krzycka 65, Wrocław', 51.0793, 16.9874],
      ['Mateusz Zieliński', 'Dom na Ołtaszynie', 'ul. Zwycięska 14, Wrocław', 51.0587, 17.0241],
    ].map(([name, location, address, lat, lng], i) => ({
      id: `c${i+1}`, name, phone: `+48 000 200 00${i+1}`, email: `kontakt${i+1}@ostavdesk.example`,
      sites: [{ id: `s${i+1}`, name: location, address, lat, lng }], contract: contracts[i] ?? null,
    }));
    const date = today();
    const now = Date.now();
    const H = 3600 * 1000;
    const equipment = [
      ['e1', 0, 'Klimatyzator ścienny', 'Daikin FTXM35R', 12, -340], ['e2', 0, 'Agregat multi-split', 'Daikin 3MXM68A', 12, -400],
      ['e3', 1, 'Pompa ciepła powietrze-woda', 'Vaillant aroTHERM 7 kW', 12, -200], ['e4', 2, 'Centrala wentylacyjna', 'Komfovent Verso 2000', 6, -172],
      ['e5', 2, 'Klimatyzator kasetonowy', 'LG UT36F', 12, -30], ['e6', 3, 'Sterownik BMS', 'Siemens Desigo PXC', 24, -500],
      ['e7', 4, 'Jednostka zewnętrzna', 'Mitsubishi PUZ-ZM100', 12, -380], ['e8', 4, 'Rekuperator', 'Brink Flair 325', 6, -190],
      ['e9', 5, 'Pompa ciepła', 'Panasonic Aquarea 9 kW', 12, -352], ['e10', 3, 'Klimatyzator ścienny', 'Gree Pular 3,5 kW', 12, -90],
    ].map(([id, ci, name, model, intervalMonths, last], n) => ({
      id, clientId: clients[ci].id, siteId: clients[ci].sites[0].id, name, model, serial: `SN-${(48213 + n * 7919).toString(36).toUpperCase()}`,
      installed: shift(date, last - 365), intervalMonths, lastService: shift(date, last),
    }));
    const items = [
      ['i1', 'Czynnik chłodniczy R32', 'kg', 58, 110, 5], ['i2', 'Rura miedziana 1/4"', 'm', 14, 26, 30], ['i3', 'Rura miedziana 3/8"', 'm', 19, 34, 30],
      ['i4', 'Kabel YDY 3×1,5', 'm', 3.2, 6.5, 50], ['i5', 'Izolacja kauczukowa 9 mm', 'm', 4.5, 9, 40], ['i6', 'Wspornik ścienny', 'szt.', 65, 120, 6],
      ['i7', 'Pompka skroplin', 'szt.', 180, 320, 3], ['i8', 'Filtr G4', 'szt.', 22, 45, 20], ['i9', 'Siłownik przepustnicy', 'szt.', 240, 420, 2], ['i10', 'Sterownik przewodowy', 'szt.', 210, 390, 2],
    ].map(([id, name, unit, cost, price, min]) => ({ id, name, unit, cost, price, min }));
    const stock = {
      main: { i1: 18, i2: 120, i3: 95, i4: 300, i5: 140, i6: 14, i7: 6, i8: 48, i9: 3, i10: 4 },
      m1: { i1: 4, i2: 22, i3: 18, i4: 40, i5: 25, i6: 4, i7: 1, i8: 0, i9: 0, i10: 1 },
      s1: { i1: 2, i2: 6, i3: 4, i4: 10, i5: 8, i6: 0, i7: 1, i8: 12, i9: 1, i10: 0 },
      m2: { i1: 3, i2: 14, i3: 12, i4: 35, i5: 20, i6: 2, i7: 0, i8: 2, i9: 0, i10: 1 },
    };
    // [number, title, client, type, status, dayOffset, start, assignment, description, priority, createdHoursAgo, equipment]
    const live = [
      [1048, 'Montaż klimatyzacji', 0, 'installation', 'assigned', 0, '08:30', 'team:m1', 'Montaż dwóch jednostek klimatyzacji i sprawdzenie parametrów.', 'high', 30, ''],
      [1047, 'Przegląd instalacji', 1, 'inspection', 'active', 0, '10:00', 'team:s1', 'Przegląd instalacji wentylacyjnej oraz pomiary przepływu.', 'critical', 5, 'e3'],
      [1046, 'Serwis wentylacji', 2, 'service', 'review', -1, '12:00', 'team:s1', 'Czyszczenie centrali i kontrola filtrów na zapleczu.', 'normal', 40, 'e4'],
      [1045, 'Wymiana sterownika', 3, 'repair', 'assigned', 0, '13:30', 'person:p2', 'Diagnoza błędu i wymiana sterownika w sali głównej.', 'high', 20, 'e6'],
      [1044, 'Montaż jednostki zewnętrznej', 4, 'installation', 'new', 1, '09:00', '', 'Wymiana jednostki i uruchomienie instalacji w budynku B.', 'high', 6, 'e7'],
      [1043, 'Kontrola szczelności', 5, 'inspection', 'returned', -2, '15:00', 'team:m1', 'Kontrola połączeń instalacji chłodniczej.', 'normal', 72, 'e9'],
      [1042, 'Wymiana filtra', 0, 'service', 'closed', -5, '09:30', 'team:s1', 'Wymiana filtra nawiewu na drugim piętrze.', 'low', 150, ''],
      [1041, 'Przegląd centrali', 4, 'inspection', 'moved', 2, '11:00', 'team:s1', 'Kontrola centrali po zmianie terminu z klientem.', 'normal', 50, 'e8'],
      [1040, 'Uruchomienie pompy ciepła', 5, 'installation', 'active', 1, '11:30', 'team:m2', 'Pierwsze uruchomienie oraz instruktaż dla właściciela.', 'normal', 26, 'e9'],
      [1039, 'Diagnostyka układu', 3, 'repair', 'review', -2, '08:00', 'person:p3', 'Sprawdzenie przyczyny wahań temperatury.', 'high', 60, 'e10'],
      [1038, 'Ocena miejsca montażu', 1, 'other', 'new', 3, '14:00', '', 'Ocena dostępu i możliwości montażu jednostki przy tarasie.', 'normal', 2, ''],
      [1049, 'Montaż rekuperatora', 3, 'installation', 'assigned', 2, '08:00', 'team:m1', 'Montaż centrali rekuperacyjnej i kanałów w pomieszczeniu technicznym.', 'normal', 22, ''],
      [1050, 'Przegląd klimatyzacji', 0, 'inspection', 'assigned', 3, '09:30', 'team:s1', 'Coroczny przegląd czterech jednostek wewnętrznych.', 'low', 28, 'e1'],
      [1051, 'Modernizacja kotłowni', 2, 'installation', 'assigned', 0, '07:30', 'team:m2', 'Wymiana rozdzielacza i armatury, próba ciśnieniowa.', 'normal', 48, ''],
      [1052, 'Naprawa nawiewu', 4, 'repair', 'assigned', 4, '12:30', 'team:m2', 'Wymiana uszkodzonego siłownika przepustnicy.', 'high', 8, ''],
      [1053, 'Serwis pompy ciepła', 5, 'service', 'assigned', 1, '13:00', 'team:s1', 'Serwis okresowy, kontrola ciśnień i czyszczenie wymiennika.', 'normal', 18, 'e9'],
      [1054, 'Wycena instalacji', 2, 'other', 'new', 2, '16:00', '', 'Oględziny pod nową instalację klimatyzacji sali.', 'low', 1, ''],
    ];
    const orders = live.map(([number, title, ci, type, status, days, start, assignment, description, priority, ago, equipmentId]) => {
      const client = clients[ci];
      const createdAt = iso(now - ago * H);
      const assignedAt = assignment ? iso(now - ago * H + Math.min(ago * 0.4, 3) * H) : null;
      const order = {
        id: `o${number}`, number, title, clientId: client.id, siteId: client.sites[0].id,
        phone: client.phone, type, status, date: shift(date, days), start, assignment, description,
        priority, pricing: 'auto', duration: DEFAULT_SETTINGS.durations[type], equipmentId, createdAt, assignedAt, completedAt: null, approvedAt: null, wasReturned: status === 'returned',
        log: [], photos: [], comments: [], history: [{ label: 'Utworzono zlecenie', by: 'Biuro', at: createdAt }], report: null,
      };
      if (assignment) order.history.push({ label: 'Przydzielono wykonawcę', by: 'Biuro', at: assignedAt });
      if (status === 'active') order.log.push({ state: 'travel', at: iso(now - 1.5 * H), by: 'Ekipa' }, { state: 'onsite', at: iso(now - 1 * H), by: 'Ekipa' });
      if (['review', 'returned', 'closed'].includes(status)) {
        const eventTime = `${order.date}T${start}:00+01:00`;
        const finished = iso(Date.parse(eventTime) + order.duration * H);
        order.completedAt = finished;
        order.report = {
          work: status === 'returned' ? 'Wykonano oględziny i pomiary w punktach kontrolnych.' : 'Wykonano prace zgodnie z zakresem. Sprawdzono działanie instalacji po zakończeniu.',
          checks: checklists[type].slice(0, status === 'returned' ? 2 : undefined), notes: '',
          hours: order.duration, km: 14, materials: type === 'service' ? [{ itemId: 'i8', qty: 2 }] : [],
          before: [], after: [], submittedAt: finished,
          decision: status === 'returned' ? 'Uzupełnij wynik pomiaru i dodaj zdjęcie po wykonaniu prac.' : '',
        };
        order.history.push({ label: 'Wysłano raport do weryfikacji', by: 'Technik', at: finished });
        if (status === 'returned') order.history.push({ label: 'Zwrócono raport do poprawy', detail: order.report.decision, by: 'Kierownik', at: finished });
        if (status === 'closed') { order.approvedAt = finished; order.history.push({ label: 'Zaakceptowano raport i zakończono zlecenie', by: 'Kierownik', at: finished }); }
      }
      return order;
    });
    // Eight weeks of finished work so analytics has real numbers to show.
    const rand = rng(20261215);
    const pick = (list) => list[Math.floor(rand() * list.length)];
    const weighted = (pairs) => { let r = rand(); for (const [v, w] of pairs) { if ((r -= w) <= 0) return v; } return pairs[0][0]; };
    const past = [];
    let number = 700;
    const titles = { installation: ['Montaż klimatyzacji', 'Montaż pompy ciepła', 'Montaż rekuperatora'], service: ['Serwis klimatyzacji', 'Serwis pompy ciepła', 'Wymiana filtrów'], inspection: ['Przegląd okresowy', 'Przegląd instalacji'], repair: ['Naprawa wycieku', 'Wymiana sterownika', 'Naprawa wentylatora'], other: ['Oględziny', 'Wycena prac'] };
    for (let d = 56; d >= 1; d--) {
      const day = shift(date, -d);
      const wd = new Date(`${day}T12:00:00Z`).getUTCDay();
      if (wd === 0 || wd === 6 || globalThis.OstavCalc?.holidays(Number(day.slice(0, 4))).has(day)) continue;
      for (const team of teams) {
        const count = rand() < 0.5 ? 1 : 2;
        for (let k = 0; k < count; k++) {
          const type = weighted(team.id === 's1' ? [['service', .45], ['inspection', .3], ['repair', .2], ['other', .05]] : [['installation', .55], ['repair', .2], ['service', .15], ['other', .1]]);
          const ci = Math.floor(rand() * clients.length);
          const client = clients[ci];
          const duration = DEFAULT_SETTINGS.durations[type];
          const start = k === 0 ? '08:00' : (duration > 3 ? '13:00' : '12:30');
          const priority = weighted([['normal', .6], ['high', .25], ['low', .1], ['critical', .05]]);
          const createdAt = iso(Date.parse(`${shift(day, -1 - Math.floor(rand() * 2))}T${String(8 + Math.floor(rand() * 8)).padStart(2, '0')}:15:00+01:00`));
          const assignedAt = iso(Date.parse(createdAt) + (0.3 + rand() * (priority === 'low' ? 20 : 7)) * H);
          const hours = Math.round(duration * (0.8 + rand() * 0.5) * 4) / 4;
          const completedAt = iso(Date.parse(`${day}T${start}:00+01:00`) + hours * H + (rand() < 0.08 ? 30 * H : 0));
          const wasReturned = rand() < 0.1;
          const materials = type === 'installation' ? [{ itemId: 'i1', qty: Math.round((0.5 + rand()) * 10) / 10 }, { itemId: 'i2', qty: 4 + Math.floor(rand() * 6) }, { itemId: 'i5', qty: 4 + Math.floor(rand() * 6) }, ...(rand() < 0.5 ? [{ itemId: 'i6', qty: 1 }] : [])]
            : type === 'service' ? [{ itemId: 'i8', qty: 1 + Math.floor(rand() * 3) }] : type === 'repair' && rand() < 0.5 ? [{ itemId: pick(['i7', 'i9', 'i10']), qty: 1 }] : [];
          past.push({
            id: `h${number}`, number: number++, title: pick(titles[type]), clientId: client.id, siteId: client.sites[0].id, phone: client.phone,
            type, status: 'closed', date: day, start, assignment: `team:${team.id}`, description: 'Zlecenie archiwalne (dane demonstracyjne).',
            priority, pricing: 'auto', duration, equipmentId: '', createdAt, assignedAt, completedAt, approvedAt: completedAt, wasReturned, log: [], photos: [], comments: [],
            history: [{ label: 'Utworzono zlecenie', by: 'Biuro', at: createdAt }, { label: 'Zaakceptowano raport i zakończono zlecenie', by: 'Kierownik', at: completedAt }],
            report: { work: 'Prace wykonane zgodnie z zakresem.', checks: checklists[type], notes: '', hours, km: 6 + Math.floor(rand() * 40), materials, before: [], after: [], submittedAt: completedAt, decision: '' },
          });
        }
      }
    }
    return { version: SCHEMA, nextNumber: 1055, settings: structuredClone(DEFAULT_SETTINGS), clients, teams, people, equipment, items, stock, moves: [], audit: [], orders: [...orders, ...past.reverse()] };
  }

  // Only this repository talks to IndexedDB. Domain operations below are synchronous transactions.
  let connection;
  const channel = location.protocol !== 'file:' && typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('ostavdesk-v1') : null;
  const open = () => connection ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('ostavdesk', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('application');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error('Nie można otworzyć pamięci tej przeglądarki.'));
    request.onblocked = () => reject(new Error('Zamknij inne karty OstavDesk i spróbuj ponownie.'));
  });

  // mode 'demo': one local state with sample data. mode 'cloud': a company copy synced by cloud.js (onCommit pushes changes).
  const repository = {
    mode: 'demo', key: 'state', onCommit: null,
    configure(options) { Object.assign(this, options); },
    async get(key) { const db = await open(); return new Promise((resolve, reject) => { const r = db.transaction('application').objectStore('application').get(key); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); }); },
    async put(key, value) { const db = await open(); return new Promise((resolve, reject) => { const t = db.transaction('application', 'readwrite'); t.objectStore('application').put(value, key); t.oncomplete = () => resolve(); t.onabort = () => reject(t.error ?? new Error('Zapis nie powiódł się.')); }); },
    async read() { return this.write(null); },
    async write(change) {
      const db = await open();
      return new Promise((resolve, reject) => {
        const transaction = db.transaction('application', 'readwrite');
        const store = transaction.objectStore('application');
        const request = store.get(this.key);
        let state;
        let error;
        transaction.oncomplete = () => {
          if (change) { channel?.postMessage('change'); this.onCommit?.(state); }
          resolve(state);
        };
        transaction.onabort = () => reject(error ?? new Error('Zapis nie powiódł się. Sprawdź dostępne miejsce w przeglądarce.'));
        request.onsuccess = () => {
          const previous = request.result;
          try {
            if (this.mode === 'cloud' && !previous) throw new Error('Brak danych firmy na tym urządzeniu. Zaloguj się ponownie.');
            const fresh = this.mode === 'demo' && previous?.version !== SCHEMA;
            state = fresh ? seed() : previous;
            change?.(state);
              if (change || fresh) store.put(state, this.key);
          } catch (failure) {
            error = failure;
            transaction.abort();
          }
        };
      });
    },
    subscribe(callback) { channel?.addEventListener('message', callback); },
  };

  const clientFor = (state, order) => state.clients.find((item) => item.id === order.clientId);
  const siteFor = (state, order) => clientFor(state, order)?.sites.find((item) => item.id === order.siteId);
  const personFor = (state, id) => state.people.find((person) => person.id === id);
  function assigneeFor(state, assignment) {
    const [kind, id] = (assignment ?? '').split(':');
    return kind === 'team' ? state.teams.find((team) => team.id === id) : personFor(state, id);
  }
  function assignedTo(state, order, personId) {
    const person = personFor(state, personId);
    return Boolean(person && (order.assignment === `person:${personId}` || order.assignment === `team:${person.teamId}`));
  }
  const contractFor = (state, order) => clientFor(state, order)?.contract ?? null;
  const crewSizeFor = (state, order) => order.assignment?.startsWith('team:') ? Math.max(1, state.people.filter((p) => `team:${p.teamId}` === order.assignment).length) : 1;
  const stockKey = (order) => order.assignment?.startsWith('team:') ? order.assignment.slice(5) : 'main';
  const equipmentDue = (eq) => nextService(eq);
  const orderFor = (state, id) => state.orders.find((order) => order.id === id) ?? fail('Nie znaleziono zlecenia.');
  const history = (order, label, by, detail = '') => order.history.push({ label, by, detail, at: time() });
  function audit(state, by, text) {
    state.audit.unshift({ at: time(), by, text });
    if (state.audit.length > 300) state.audit.length = 300; // keeps the stored state small
  }
  const num = (value, label, min = 0, max = 1e6) => {
    const n = Number(String(value ?? '').replace(',', '.'));
    if (!Number.isFinite(n) || n < min || n > max) fail(`Nieprawidłowa wartość: ${label}.`);
    return Math.round(n * 100) / 100;
  };
  function markAssigned(order, assignment) {
    if (assignment && !order.assignedAt) order.assignedAt = time();
  }

  const actions = {
    siteFields(fields) {
      const zip = clean(fields.zip), city = clean(fields.city), street = clean(fields.street), name = clean(fields.location) || 'Adres główny';
      if (zip && !/^\d{2}-\d{3}$/.test(zip)) fail('Kod pocztowy musi mieć format 00-000.');
      if (!city) fail('Podaj miejscowość.');
      const lat = fields.lat ? Number(fields.lat) : null, lng = fields.lng ? Number(fields.lng) : null;
      const exact = Number.isFinite(lat) && Number.isFinite(lng) && lat && lng;
      return { name, street, zip, city, address: [street, [zip, city].filter(Boolean).join(' ')].filter(Boolean).join(', '), lat: exact ? lat : null, lng: exact ? lng : null };
    },
    saveClient(state, fields, id, by = 'Biuro') {
      const name = clean(fields.name), phone = clean(fields.phone), email = clean(fields.email);
      if (!name) fail('Podaj nazwę firmy lub imię i nazwisko.');
      if (id) {
        const client = state.clients.find((item) => item.id === id) ?? fail('Nie znaleziono klienta.');
        Object.assign(client, { name, phone, email });
        audit(state, by, `Zmieniono dane klienta ${name}`);
        return;
      }
      state.clients.push({ id: uid(), name, phone, email, sites: [{ id: uid(), ...actions.siteFields(fields) }], contract: null });
      audit(state, by, `Utworzono klienta ${name}`);
    },
    saveSite(state, fields, clientId, siteId, by = 'Biuro') {
      const client = state.clients.find((item) => item.id === clientId) ?? fail('Nie znaleziono klienta.');
      const data = actions.siteFields(fields);
      if (siteId) Object.assign(client.sites.find((item) => item.id === siteId) ?? fail('Nie znaleziono obiektu.'), data);
      else client.sites.push({ id: uid(), ...data });
      audit(state, by, `${siteId ? 'Zmieniono' : 'Dodano'} obiekt „${data.name}” (${client.name})`);
    },
    saveContract(state, clientId, fields, by) {
      const client = state.clients.find((item) => item.id === clientId) ?? fail('Nie znaleziono klienta.');
      if (fields.remove) { client.contract = null; audit(state, by, `Usunięto umowę klienta ${client.name}`); return; }
      const number = clean(fields.number);
      if (!number || !/^\d{4}-\d{2}-\d{2}$/.test(fields.from) || !/^\d{4}-\d{2}-\d{2}$/.test(fields.until) || fields.until < fields.from) fail('Uzupełnij numer i okres umowy.');
      client.contract = { number, from: fields.from, until: fields.until, level: fields.level === 'premium' ? 'premium' : 'standard', hourRate: num(fields.hourRate, 'stawka', 0, 5000), discount: num(fields.discount, 'rabat', 0, 50) };
      audit(state, by, `Zapisano umowę ${number} (${client.name})`);
    },
    saveSettings(state, fields, by) {
      const s = state.settings;
      s.vat = num(fields.vat, 'VAT', 0, 50); s.hourRate = num(fields.hourRate, 'stawka godzinowa', 0, 5000); s.costRate = num(fields.costRate, 'koszt godziny', 0, 5000);
      s.kmRate = num(fields.kmRate, 'stawka za km', 0, 100); s.kmCost = num(fields.kmCost, 'koszt km', 0, 100);
      const start = num(fields.dayStart, 'początek dnia', 0, 23), end = num(fields.dayEnd, 'koniec dnia', 1, 24);
      if (end <= start) fail('Koniec dnia pracy musi być po jego początku.');
      s.workday = { start, end };
      for (const p of Object.keys(priorities)) {
        const react = num(fields[`react_${p}`], `reakcja (${priorities[p]})`, 0.25, 500), fix = num(fields[`fix_${p}`], `realizacja (${priorities[p]})`, 0.25, 2000);
        if (fix < react) fail(`Czas realizacji (${priorities[p]}) nie może być krótszy niż czas reakcji.`);
        s.sla[p] = { react, fix };
      }
      for (const t of Object.keys(types)) s.durations[t] = num(fields[`dur_${t}`], `czas (${types[t]})`, 0.25, 24);
      audit(state, by, 'Zmieniono ustawienia firmy');
    },
    priceFields(fields) {
      const pricing = ['fixed', 'auto'].includes(fields.pricing) ? fields.pricing : 'none';
      if (pricing !== 'fixed') return { pricing, price: null, priceKind: 'net' };
      if (!String(fields.price ?? '').trim()) fail('Wpisz kwotę albo wybierz „Bez ceny”.');
      return { pricing, price: num(fields.price, 'cena', 0, 1e7), priceKind: fields.priceKind === 'gross' ? 'gross' : 'net' };
    },
    setPrice(state, id, fields, by) {
      const order = orderFor(state, id);
      Object.assign(order, actions.priceFields(fields));
      history(order, order.pricing === 'none' ? 'Usunięto cenę' : 'Zmieniono cenę', by);
    },
    saveOrder(state, fields, id, by, photos = []) {
      const title = clean(fields.title), description = clean(fields.description), phone = clean(fields.phone);
      const { clientId, siteId, type, date, start, assignment } = fields;
      if (!title || !description || !types[type] || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !start) fail('Uzupełnij dane zlecenia.');
      if (!siteFor(state, { clientId, siteId })) fail('Wybierz prawidłowy obiekt klienta.');
      if (assignment && !assigneeFor(state, assignment)) fail('Wybierz prawidłowego wykonawcę.');
      const priority = priorities[fields.priority] ? fields.priority : 'normal';
      const duration = num(fields.duration || state.settings.durations[type], 'czas trwania', 0.25, 24);
      const equipmentId = state.equipment.some((e) => e.id === fields.equipmentId && e.clientId === clientId) ? fields.equipmentId : '';
      const info = { title, description, phone, clientId, siteId, type, date, start, assignment, priority, duration, equipmentId, ...(fields.pricing ? actions.priceFields(fields) : {}) };
      if (!id) {
        const order = { ...info, id: uid(), number: state.nextNumber++, status: assignment ? 'assigned' : 'new', createdAt: time(), assignedAt: null, completedAt: null, approvedAt: null, wasReturned: false, log: [], photos, comments: [], history: [], report: null };
        markAssigned(order, assignment);
        history(order, 'Utworzono zlecenie', by);
        if (assignment) history(order, 'Przydzielono wykonawcę', by, assigneeFor(state, assignment).name);
        state.orders.unshift(order);
        audit(state, by, `Utworzono zlecenie ZL-${order.number}`);
        return;
      }
      const order = orderFor(state, id);
      if (['review', 'closed'].includes(order.status)) fail('To zlecenie jest dostępne tylko do odczytu.');
      if (order.type !== type && order.report) fail('Typu zlecenia z raportem nie można zmienić.');
      if (order.assignment !== assignment) history(order, 'Zmieniono wykonawcę', by, assigneeFor(state, assignment)?.name ?? 'Brak wykonawcy');
      if (order.date !== date || order.start !== start) history(order, 'Zmieniono termin', by, `${date}, ${start}`);
      if (order.priority !== priority) history(order, 'Zmieniono priorytet', by, priorities[priority]);
      Object.assign(order, info);
      markAssigned(order, assignment);
      order.photos.push(...photos);
      if (['new', 'assigned'].includes(order.status)) order.status = assignment ? 'assigned' : 'new';
      history(order, 'Zapisano dane zlecenia', by);
      audit(state, by, `Zmieniono zlecenie ZL-${order.number}`);
    },
    addComment(state, id, comment, by, photos = []) {
      const order = orderFor(state, id);
      const value = clean(comment);
      if (!value && !photos.length) fail('Wpisz komentarz lub dodaj zdjęcie.');
      if (value) order.comments.push({ text: value, by, at: time() });
      order.photos.push(...photos);
      history(order, value ? 'Dodano komentarz' : 'Dodano zdjęcia', by);
    },
    travel(state, id, personId, by) {
      const order = orderFor(state, id);
      if (!assignedTo(state, order, personId) || !['assigned', 'moved'].includes(order.status)) fail('Tego zlecenia nie można teraz rozpocząć.');
      if (order.log.some((l) => l.state === 'travel')) fail('Wyjazd jest już zapisany.');
      order.log.push({ state: 'travel', at: time(), by });
      history(order, 'Ekipa w drodze', by);
    },
    begin(state, id, personId, by) {
      const order = orderFor(state, id);
      if (!assignedTo(state, order, personId) || !['assigned', 'moved'].includes(order.status)) fail('Tego zlecenia nie można rozpocząć.');
      order.status = 'active';
      order.log.push({ state: 'onsite', at: time(), by });
      history(order, 'Rozpoczęto pracę na miejscu', by);
    },
    move(state, id, fields, by) {
      const order = orderFor(state, id);
      if (!['new','assigned','moved'].includes(order.status)) fail('Tego zlecenia nie można przełożyć.');
      if (!fields.date || !fields.start) fail('Podaj nową datę i godzinę.');
      if (fields.date === order.date && fields.start === order.start) fail('Wybierz inny termin.');
      order.date = fields.date;
      order.start = fields.start;
      order.status = 'moved';
      history(order, 'Przełożono zlecenie', by, `${fields.date}, ${fields.start}${clean(fields.reason) ? ` · ${clean(fields.reason)}` : ''}`);
      audit(state, by, `Przełożono ZL-${order.number} na ${fields.date}`);
    },
    saveReport(state, id, fields, photos, submit, personId, by) {
      const order = orderFor(state, id);
      if (!assignedTo(state, order, personId) || !['active', 'returned', 'review'].includes(order.status)) fail('Raportu nie można teraz edytować.');
      const previous = order.report, correction = order.status === 'review';
      const materials = (fields.materials ?? []).filter((m) => m.itemId && Number(m.qty) > 0).map((m) => {
        if (!state.items.some((i) => i.id === m.itemId)) fail('Wybierz materiał z listy.');
        return { itemId: m.itemId, qty: num(m.qty, 'ilość materiału', 0.01, 10000) };
      });
      const report = {
        work: clean(fields.work), checks: fields.checks.filter((item) => checklists[order.type].includes(item)), notes: clean(fields.notes),
        hours: num(fields.hours || 0, 'czas pracy', 0, 48), km: num(fields.km || 0, 'kilometry', 0, 2000), materials,
        before: [...(previous?.before ?? []), ...photos.before], after: [...(previous?.after ?? []), ...photos.after],
        decision: previous?.decision ?? '', submittedAt: previous?.submittedAt ?? null,
        signature: fields.signature?.image ? { name: clean(fields.signature.name), image: String(fields.signature.image), at: time() } : fields.noSignature ? null : (previous?.signature ?? null),
      };
      if (report.signature?.image && !report.signature.image.startsWith('data:image/png;base64,')) fail('Nieprawidłowy podpis.');
      submit ||= correction;
      if (submit && !report.work && !report.before.length && !report.after.length) fail('Dodaj zdjęcie albo opis prac.');
      if (submit && !report.hours) fail('Podaj czas pracy na miejscu.');
      if (correction) {
        history(order, 'Poprawiono raport przed weryfikacją', by);
      } else if (submit) {
        report.submittedAt = time();
        report.decision = '';
        order.status = 'review';
        order.completedAt = report.submittedAt;
        order.log.push({ state: 'done', at: report.submittedAt, by });
        history(order, 'Wysłano raport do weryfikacji', by);
      } else {
        history(order, 'Zapisano szkic raportu', by);
      }
      order.report = report;
    },
    plan(state, id, assignment, date, by, start, duration) {
      const order = orderFor(state, id);
      if (!['new', 'assigned', 'moved'].includes(order.status)) fail('Tego zlecenia nie można już przeplanować.');
      if (assignment && !assigneeFor(state, assignment)) fail('Wybierz prawidłową ekipę.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail('Nieprawidłowa data.');
      if (start && !/^\d{2}:\d{2}$/.test(start)) fail('Nieprawidłowa godzina.');
      if (order.assignment !== assignment) history(order, 'Zmieniono wykonawcę', by, assigneeFor(state, assignment)?.name ?? 'Brak wykonawcy');
      if (order.date !== date || (start && start !== order.start)) history(order, 'Zmieniono termin', by, `${date}, ${start || order.start}`);
      order.assignment = assignment;
      order.date = date;
      if (start) order.start = start;
      if (duration) order.duration = num(duration, 'czas trwania', 0.25, 24);
      markAssigned(order, assignment);
      if (order.status !== 'moved') order.status = assignment ? 'assigned' : 'new';
      audit(state, by, `Zaplanowano ZL-${order.number}: ${assigneeFor(state, assignment)?.name ?? 'bez ekipy'}, ${date}`);
    },
    resetDemo(state) {
      Object.keys(state).forEach((key) => delete state[key]);
      Object.assign(state, seed());
    },
    review(state, id, approved, message, by) {
      const order = orderFor(state, id);
      if (order.status !== 'review' || !order.report?.submittedAt) fail('Raport nie oczekuje na weryfikację.');
      const reason = clean(message);
      if (!approved && !reason) fail('Podaj przyczynę zwrotu raportu.');
      order.status = approved ? 'closed' : 'returned';
      order.report.decision = reason;
      if (!approved) order.wasReturned = true;
      if (approved) {
        order.approvedAt = time();
        const where = stockKey(order);
        state.stock[where] ??= {};
        for (const m of order.report.materials ?? []) {
          state.stock[where][m.itemId] = Math.round(((state.stock[where][m.itemId] ?? 0) - m.qty) * 100) / 100;
          state.moves.unshift({ at: time(), itemId: m.itemId, qty: -m.qty, from: where, to: '', note: `ZL-${order.number}`, by });
        }
        if (state.moves.length > 300) state.moves.length = 300;
        const eq = state.equipment.find((e) => e.id === order.equipmentId);
        if (eq && ['service', 'inspection'].includes(order.type)) eq.lastService = order.completedAt.slice(0, 10);
      }
      history(order, approved ? 'Zaakceptowano raport i zakończono zlecenie' : 'Zwrócono raport do poprawy', by, reason);
      audit(state, by, `${approved ? 'Zaakceptowano' : 'Zwrócono'} raport ZL-${order.number}`);
    },
    saveEquipment(state, fields, id, by) {
      const name = clean(fields.name), model = clean(fields.model), serial = clean(fields.serial);
      const client = state.clients.find((c) => c.id === fields.clientId) ?? fail('Wybierz klienta.');
      const site = client.sites.find((s) => s.id === fields.siteId) ?? client.sites[0];
      if (!name || !model || !/^\d{4}-\d{2}-\d{2}$/.test(fields.lastService)) fail('Uzupełnij nazwę, model i datę ostatniego serwisu.');
      const data = { clientId: client.id, siteId: site.id, name, model, serial, intervalMonths: num(fields.intervalMonths, 'interwał', 1, 120), lastService: fields.lastService, installed: fields.installed || fields.lastService };
      if (id) Object.assign(state.equipment.find((e) => e.id === id) ?? fail('Nie znaleziono urządzenia.'), data);
      else state.equipment.push({ id: uid(), ...data });
      audit(state, by, `${id ? 'Zmieniono' : 'Dodano'} urządzenie ${name} (${client.name})`);
    },
    planMaintenance(state, by, horizon = 30) {
      const limit = shift(today(), horizon);
      const open = new Set(state.orders.filter((o) => o.equipmentId && o.status !== 'closed').map((o) => o.equipmentId));
      let created = 0;
      for (const eq of state.equipment) {
        const due = nextService(eq);
        if (due > limit || open.has(eq.id)) continue;
        const client = state.clients.find((c) => c.id === eq.clientId);
        const order = {
          id: uid(), number: state.nextNumber++, title: `Przegląd okresowy: ${eq.name}`, clientId: eq.clientId, siteId: eq.siteId, phone: client.phone,
          type: 'inspection', status: 'new', date: due < today() ? today() : due, start: '09:00', assignment: '', description: `Przegląd zgodnie z planem co ${eq.intervalMonths} mies. Urządzenie: ${eq.model}, nr ${eq.serial}.`,
          priority: due < today() ? 'high' : 'normal', duration: state.settings.durations.inspection, equipmentId: eq.id,
          createdAt: time(), assignedAt: null, completedAt: null, approvedAt: null, wasReturned: false, log: [], photos: [], comments: [], history: [], report: null,
        };
        history(order, 'Utworzono z planu przeglądów', by);
        state.orders.unshift(order);
        created++;
      }
      if (created) audit(state, by, `Utworzono ${created} zleceń z planu przeglądów`);
      return created;
    },
    saveTeam(state, fields, id, by) {
      const name = clean(fields.name), specialty = clean(fields.specialty);
      if (!name) fail('Podaj nazwę ekipy.');
      const color = ['blue', 'teal', 'purple'].includes(fields.color) ? fields.color : 'blue';
      if (id) Object.assign(state.teams.find((t) => t.id === id) ?? fail('Nie znaleziono ekipy.'), { name, specialty, color });
      else { const team = { id: uid(), name, specialty, color }; state.teams.push(team); state.stock[team.id] ??= {}; }
      audit(state, by, `${id ? 'Zmieniono' : 'Dodano'} ekipę ${name}`);
    },
    savePerson(state, fields, id, by) {
      const name = clean(fields.name), title = clean(fields.title), phone = clean(fields.phone), email = clean(fields.email);
      if (!name || !title) fail('Podaj imię, nazwisko i stanowisko.');
      const teamId = state.teams.some((t) => t.id === fields.teamId) ? fields.teamId : '';
      const data = { name, title, phone, email, teamId };
      if (id) Object.assign(personFor(state, id) ?? fail('Nie znaleziono pracownika.'), data);
      else { const person = { id: uid(), ...data }; state.people.push(person); audit(state, by, `Dodano pracownika ${name}`); return person.id; }
      audit(state, by, `Zmieniono dane pracownika ${name}`);
      return id;
    },
    saveItem(state, fields, id, by) {
      const name = clean(fields.name), unit = clean(fields.unit);
      if (!name || !unit) fail('Podaj nazwę i jednostkę.');
      const data = { name, unit, cost: num(fields.cost, 'cena zakupu', 0, 1e6), price: num(fields.price, 'cena sprzedaży', 0, 1e6), min: num(fields.min, 'stan minimalny', 0, 1e6) };
      if (id) Object.assign(state.items.find((i) => i.id === id) ?? fail('Nie znaleziono materiału.'), data);
      else state.items.push({ id: uid(), ...data });
      audit(state, by, `${id ? 'Zmieniono' : 'Dodano'} materiał ${name}`);
    },
    stockMove(state, fields, by) {
      const item = state.items.find((i) => i.id === fields.itemId) ?? fail('Wybierz materiał.');
      const qty = num(fields.qty, 'ilość', 0.01, 1e6);
      const from = fields.from || '', to = fields.to || '';
      const places = ['main', ...state.teams.map((t) => t.id)];
      if ((from && !places.includes(from)) || !places.includes(to) || from === to) fail('Wybierz prawidłowe miejsca.');
      if (from) {
        const have = state.stock[from]?.[item.id] ?? 0;
        if (have < qty) fail(`Za mało na stanie: dostępne ${have} ${item.unit}.`);
        state.stock[from][item.id] = Math.round((have - qty) * 100) / 100;
      }
      state.stock[to] ??= {};
      state.stock[to][item.id] = Math.round(((state.stock[to][item.id] ?? 0) + qty) * 100) / 100;
      state.moves.unshift({ at: time(), itemId: item.id, qty, from, to, note: clean(fields.note), by });
      if (state.moves.length > 300) state.moves.length = 300;
      audit(state, by, `${from ? 'Przesunięto' : 'Przyjęto'} ${qty} ${item.unit} — ${item.name}`);
    },
  };

  window.Ostav = { seed, emptyState, SCHEMA, types, statuses, priorities, checklists, today, shift, uid, repository, actions, clientFor, siteFor, assigneeFor, assignedTo, personFor, contractFor, crewSizeFor, stockKey, nextService: equipmentDue, addMonths };
})();
