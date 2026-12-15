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

  const SCHEMA = 2;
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
    const clients = [
      ['NordHaus Sp. z o.o.', 'Biuro NordHaus', 'ul. Księcia Witolda 48, Wrocław'],
      ['Alicja Krawiec', 'Dom przy Morelowej', 'ul. Morelowa 12, Wrocław'],
      ['Browar Nadodrze', 'Lokal Nadodrze', 'ul. Jedności Narodowej 87, Wrocław'],
      ['Forma Studio', 'Studio przy Świdnickiej', 'ul. Świdnicka 40, Wrocław'],
      ['Osiedle Zielona Przystań', 'Budynek B', 'ul. Krzycka 65, Wrocław'],
      ['Mateusz Zieliński', 'Dom na Ołtaszynie', 'ul. Zwycięska 14, Wrocław'],
    ].map(([name, location, address], i) => ({
      id: `c${i+1}`, name, phone: `+48 000 200 00${i+1}`, email: `kontakt${i+1}@ostavdesk.example`,
      sites: [{ id: `s${i+1}`, name: location, address }],
    }));
    const date = today();
    const orders = [
      [1048, 'Montaż klimatyzacji', 0, 'installation', 'assigned', 0, '08:30', 'team:m1', 'Montaż dwóch jednostek klimatyzacji i sprawdzenie parametrów.'],
      [1047, 'Przegląd instalacji', 1, 'inspection', 'active', 0, '10:00', 'team:s1', 'Przegląd instalacji wentylacyjnej oraz pomiary przepływu.'],
      [1046, 'Serwis wentylacji', 2, 'service', 'review', -1, '12:00', 'team:s1', 'Czyszczenie centrali i kontrola filtrów na zapleczu.'],
      [1045, 'Wymiana sterownika', 3, 'repair', 'assigned', 0, '13:30', 'person:p2', 'Diagnoza błędu i wymiana sterownika w sali głównej.'],
      [1044, 'Montaż jednostki zewnętrznej', 4, 'installation', 'new', 1, '09:00', '', 'Wymiana jednostki i uruchomienie instalacji w budynku B.'],
      [1043, 'Kontrola szczelności', 5, 'inspection', 'returned', -2, '15:00', 'team:m1', 'Kontrola połączeń instalacji chłodniczej.'],
      [1042, 'Wymiana filtra', 0, 'service', 'closed', -5, '09:30', 'team:s1', 'Wymiana filtra nawiewu na drugim piętrze.'],
      [1041, 'Przegląd centrali', 4, 'inspection', 'moved', 2, '11:00', 'team:s1', 'Kontrola centrali po zmianie terminu z klientem.'],
      [1040, 'Uruchomienie pompy ciepła', 5, 'installation', 'active', 1, '11:30', 'team:m2', 'Pierwsze uruchomienie oraz instruktaż dla właściciela.'],
      [1039, 'Diagnostyka układu', 3, 'repair', 'review', -2, '08:00', 'person:p3', 'Sprawdzenie przyczyny wahań temperatury.'],
      [1038, 'Ocena miejsca montażu', 1, 'other', 'new', 3, '14:00', '', 'Ocena dostępu i możliwości montażu jednostki przy tarasie.'],
      [1049, 'Montaż rekuperatora', 3, 'installation', 'assigned', 2, '08:00', 'team:m1', 'Montaż centrali rekuperacyjnej i kanałów w pomieszczeniu technicznym.'],
      [1050, 'Przegląd klimatyzacji', 0, 'inspection', 'assigned', 3, '09:30', 'team:s1', 'Coroczny przegląd czterech jednostek wewnętrznych.'],
      [1051, 'Modernizacja kotłowni', 2, 'installation', 'assigned', 0, '07:30', 'team:m2', 'Wymiana rozdzielacza i armatury, próba ciśnieniowa.'],
      [1052, 'Naprawa nawiewu', 4, 'repair', 'assigned', 4, '12:30', 'team:m2', 'Wymiana uszkodzonego siłownika przepustnicy.'],
      [1053, 'Serwis pompy ciepła', 5, 'service', 'assigned', 1, '13:00', 'team:s1', 'Serwis okresowy, kontrola ciśnień i czyszczenie wymiennika.'],
      [1054, 'Wycena instalacji', 2, 'other', 'new', 2, '16:00', '', 'Oględziny pod nową instalację klimatyzacji sali.'],
    ].map(([number, title, clientIndex, type, status, days, start, assignment, description]) => {
      const client = clients[clientIndex];
      const order = {
        id: `o${number}`, number, title, clientId: client.id, siteId: client.sites[0].id,
        phone: client.phone, type, status, date: shift(date, days), start, assignment, description,
        photos: [], comments: [], history: [{ label: 'Utworzono zlecenie', by: 'Biuro', at: `${shift(date, days-2)}T09:00:00+01:00` }], report: null,
      };
      if (assignment) order.history.push({ label: 'Przydzielono wykonawcę', by: 'Biuro', at: `${shift(date, days-1)}T11:00:00+01:00` });
      if (['review', 'returned', 'closed'].includes(status)) {
        const eventTime = `${order.date}T${start}:00+01:00`;
        order.report = {
          work: status === 'returned' ? 'Wykonano oględziny i pomiary w punktach kontrolnych.' : 'Wykonano prace zgodnie z zakresem. Sprawdzono działanie instalacji po zakończeniu.',
          checks: checklists[type].slice(0, status === 'returned' ? 2 : undefined), notes: '',
          before: [], after: [], submittedAt: eventTime,
          decision: status === 'returned' ? 'Uzupełnij wynik pomiaru i dodaj zdjęcie po wykonaniu prac.' : '',
        };
        // An existing example report has the same history a newly submitted one receives.
        order.history.push({ label: 'Wysłano raport do weryfikacji', by: 'Technik', at: eventTime });
        if (status === 'returned') order.history.push({ label: 'Zwrócono raport do poprawy', detail: order.report.decision, by: 'Kierownik', at: eventTime });
        if (status === 'closed') order.history.push({ label: 'Zaakceptowano raport i zakończono zlecenie', by: 'Kierownik', at: eventTime });
      }
      return order;
    });
    return { version: SCHEMA, nextNumber: 1055, clients, teams, people, orders };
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

  const repository = {
    async read() { return this.write(null); },
    async write(change) {
      const db = await open();
      return new Promise((resolve, reject) => {
        const transaction = db.transaction('application', 'readwrite');
        const store = transaction.objectStore('application');
        const request = store.get('state');
        let state;
        let error;
        transaction.oncomplete = () => {
          if (change) channel?.postMessage('change');
          resolve(state);
        };
        transaction.onabort = () => reject(error ?? new Error('Zapis nie powiódł się. Sprawdź dostępne miejsce w przeglądarce.'));
        request.onsuccess = () => {
          const previous = request.result;
          try {
            const fresh = previous?.version !== SCHEMA;
            state = fresh ? seed() : previous;
            change?.(state);
            if (change || fresh) store.put(state, 'state');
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
    const [kind, id] = assignment.split(':');
    return kind === 'team' ? state.teams.find((team) => team.id === id) : personFor(state, id);
  }
  function assignedTo(state, order, personId) {
    const person = personFor(state, personId);
    return Boolean(person && (order.assignment === `person:${personId}` || order.assignment === `team:${person.teamId}`));
  }
  const orderFor = (state, id) => state.orders.find((order) => order.id === id) ?? fail('Nie znaleziono zlecenia.');
  const history = (order, label, by, detail = '') => order.history.push({ label, by, detail, at: time() });

  const actions = {
    saveClient(state, fields, id) {
      const name = clean(fields.name), phone = clean(fields.phone), email = clean(fields.email);
      const location = clean(fields.location), address = clean(fields.address);
      if (!name || !phone || !email || !location || !address) fail('Uzupełnij dane klienta i obiektu.');
      const site = { id: uid(), name: location, address };
      if (id) {
        const client = state.clients.find((item) => item.id === id) ?? fail('Nie znaleziono klienta.');
        client.sites.push(site);
        return;
      }
      state.clients.push({ id: uid(), name, phone, email, sites: [site] });
    },
    saveOrder(state, fields, id, by, photos = []) {
      const title = clean(fields.title), description = clean(fields.description), phone = clean(fields.phone);
      const { clientId, siteId, type, date, start, assignment } = fields;
      if (!title || !description || !phone || !types[type] || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !start) fail('Uzupełnij dane zlecenia.');
      if (!siteFor(state, { clientId, siteId })) fail('Wybierz prawidłowy obiekt klienta.');
      if (assignment && !assigneeFor(state, assignment)) fail('Wybierz prawidłowego wykonawcę.');
      const info = { title, description, phone, clientId, siteId, type, date, start, assignment };
      if (!id) {
        const order = { ...info, id: uid(), number: state.nextNumber++, status: assignment ? 'assigned' : 'new', photos, comments: [], history: [], report: null };
        history(order, 'Utworzono zlecenie', by);
        if (assignment) history(order, 'Przydzielono wykonawcę', by, assigneeFor(state, assignment).name);
        state.orders.unshift(order);
        return;
      }
      const order = orderFor(state, id);
      if (['review', 'closed'].includes(order.status)) fail('To zlecenie jest dostępne tylko do odczytu.');
      if (order.type !== type && order.report) fail('Typu zlecenia z raportem nie można zmienić.');
      if (order.assignment !== assignment) history(order, 'Zmieniono wykonawcę', by, assigneeFor(state, assignment)?.name ?? 'Brak wykonawcy');
      if (order.date !== date || order.start !== start) history(order, 'Zmieniono termin', by, `${date}, ${start}`);
      Object.assign(order, info);
      order.photos.push(...photos);
      if (['new', 'assigned'].includes(order.status)) order.status = assignment ? 'assigned' : 'new';
      history(order, 'Zapisano dane zlecenia', by);
    },
    addComment(state, id, comment, by, photos = []) {
      const order = orderFor(state, id);
      const value = clean(comment);
      if (!value && !photos.length) fail('Wpisz komentarz lub dodaj zdjęcie.');
      if (value) order.comments.push({ text: value, by, at: time() });
      order.photos.push(...photos);
      history(order, value ? 'Dodano komentarz' : 'Dodano zdjęcia', by);
    },
    begin(state, id, personId, by) {
      const order = orderFor(state, id);
      if (!assignedTo(state, order, personId) || !['assigned', 'moved'].includes(order.status)) fail('Tego zlecenia nie można rozpocząć.');
      order.status = 'active';
      history(order, 'Rozpoczęto pracę', by);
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
    },
    saveReport(state, id, fields, photos, submit, personId, by) {
      const order = orderFor(state, id);
      if (!assignedTo(state, order, personId) || !['active', 'returned'].includes(order.status)) fail('Raportu nie można teraz edytować.');
      const previous = order.report;
      const report = {
        work: clean(fields.work), checks: fields.checks.filter((item) => checklists[order.type].includes(item)), notes: clean(fields.notes),
        before: [...(previous?.before ?? []), ...photos.before], after: [...(previous?.after ?? []), ...photos.after],
        decision: previous?.decision ?? '', submittedAt: previous?.submittedAt ?? null,
        signature: fields.signature?.image ? { name: clean(fields.signature.name), image: String(fields.signature.image), at: time() } : (previous?.signature ?? null),
      };
      if (report.signature?.image && !report.signature.image.startsWith('data:image/png;base64,')) fail('Nieprawidłowy podpis.');
      if (submit && report.signature && !report.signature.name) fail('Podaj imię i nazwisko osoby podpisującej.');
      if (submit && !report.work) fail('Opisz wykonane prace przed wysłaniem raportu.');
      if (submit) {
        report.submittedAt = time();
        report.decision = '';
        order.status = 'review';
        history(order, 'Wysłano raport do weryfikacji', by);
      } else {
        history(order, 'Zapisano szkic raportu', by);
      }
      order.report = report;
    },
    plan(state, id, assignment, date, by) {
      const order = orderFor(state, id);
      if (!['new', 'assigned', 'moved'].includes(order.status)) fail('Tego zlecenia nie można już przeplanować.');
      if (assignment && !assigneeFor(state, assignment)) fail('Wybierz prawidłową ekipę.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail('Nieprawidłowa data.');
      if (order.assignment !== assignment) history(order, 'Zmieniono wykonawcę', by, assigneeFor(state, assignment)?.name ?? 'Brak wykonawcy');
      if (order.date !== date) history(order, 'Zmieniono termin', by, `${date}, ${order.start}`);
      order.assignment = assignment;
      order.date = date;
      if (order.status !== 'moved') order.status = assignment ? 'assigned' : 'new';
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
      history(order, approved ? 'Zaakceptowano raport i zakończono zlecenie' : 'Zwrócono raport do poprawy', by, reason);
    },
  };

  window.Ostav = { types, statuses, checklists, today, shift, uid, repository, actions, clientFor, siteFor, assigneeFor, assignedTo, personFor };
})();
