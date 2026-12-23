// OstavDesk calculations: working time (Poland), SLA, job costing and KPIs.
// Pure functions without DOM access, so they can be tested in Node.
(function (root) {
  'use strict';

  const TZ = 'Europe/Warsaw';
  const MIN = 60 * 1000;
  const DAY = 24 * 60 * MIN;
  const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

  // ---- Calendar ----------------------------------------------------------
  function easter(year) { // Anonymous Gregorian algorithm
    const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return Date.UTC(year, month - 1, day);
  }
  const holidayCache = new Map();
  function holidays(year) {
    if (holidayCache.has(year)) return holidayCache.get(year);
    const iso = (t) => new Date(t).toISOString().slice(0, 10);
    const e = easter(year);
    const fixed = ['01-01', '01-06', '05-01', '05-03', '08-15', '11-01', '11-11', '12-25', '12-26'];
    if (year >= 2025) fixed.push('12-24'); // Wigilia is a public holiday from 2025.
    const set = new Set([...fixed.map((d) => `${year}-${d}`), iso(e), iso(e + DAY), iso(e + 49 * DAY), iso(e + 60 * DAY)]);
    holidayCache.set(year, set);
    return set;
  }
  // "Local" values are Date objects whose UTC fields hold Warsaw wall-clock time.
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  function toLocal(instant) {
    const p = Object.fromEntries(parts.formatToParts(new Date(instant)).map((x) => [x.type, x.value]));
    return new Date(Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute, +p.second));
  }
  function fromLocal(local) {
    let guess = local.getTime();
    for (let i = 0; i < 2; i++) guess = local.getTime() - (toLocal(guess).getTime() - guess);
    return new Date(guess);
  }
  const dayKey = (local) => local.toISOString().slice(0, 10);
  function isWorkday(local) {
    const wd = local.getUTCDay();
    return wd !== 0 && wd !== 6 && !holidays(local.getUTCFullYear()).has(dayKey(local));
  }
  const at = (local, hour) => new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), 0, 0) + hour * 60 * MIN);

  /** Adds working hours (Mon–Fri, without Polish holidays, inside the working day) to an instant. */
  function addWorkHours(instant, hours, day = { start: 8, end: 18 }) {
    let cursor = toLocal(instant);
    let left = Math.round(hours * 60);
    for (let guard = 0; guard < 4000; guard++) {
      if (!isWorkday(cursor) || cursor >= at(cursor, day.end)) { cursor = at(new Date(cursor.getTime() + DAY), day.start); continue; }
      if (cursor < at(cursor, day.start)) cursor = at(cursor, day.start);
      const available = (at(cursor, day.end) - cursor) / MIN;
      if (left <= available) return fromLocal(new Date(cursor.getTime() + left * MIN));
      left -= available;
      cursor = at(new Date(cursor.getTime() + DAY), day.start);
    }
    throw new Error('Working time range is too long.');
  }
  /** Working minutes between two instants (0 when b <= a). */
  function workMinutes(a, b, day = { start: 8, end: 18 }) {
    let cursor = toLocal(a);
    const stop = toLocal(b);
    let total = 0;
    for (let guard = 0; cursor < stop && guard < 4000; guard++) {
      if (isWorkday(cursor)) {
        const from = new Date(Math.max(cursor, at(cursor, day.start)));
        const to = new Date(Math.min(stop, at(cursor, day.end)));
        if (to > from) total += (to - from) / MIN;
      }
      cursor = at(new Date(cursor.getTime() + DAY), 0);
    }
    return Math.round(total);
  }
  function workdaysBetween(fromDate, toDate) { // inclusive, YYYY-MM-DD
    let n = 0;
    for (let t = Date.parse(`${fromDate}T12:00:00Z`); t <= Date.parse(`${toDate}T12:00:00Z`); t += DAY) if (isWorkday(new Date(t))) n++;
    return n;
  }

  // ---- SLA -----------------------------------------------------------------
  function slaTargets(settings, priority, contract) {
    const base = settings.sla[priority] ?? settings.sla.normal;
    const factor = contract?.level === 'premium' ? 0.5 : 1;
    return { react: base.react * factor, fix: base.fix * factor };
  }
  /**
   * Reaction = from creation until a crew is assigned. Resolution = until the report is submitted.
   * level: met | missed (finished), ok (<70% used), warn (70–100%), late (over the limit).
   */
  function sla(order, settings, contract, now = Date.now()) {
    if (!order.createdAt) return null;
    const targets = slaTargets(settings, order.priority ?? 'normal', contract);
    const day = settings.workday;
    const reactDue = addWorkHours(order.createdAt, targets.react, day);
    const fixDue = addWorkHours(order.createdAt, targets.fix, day);
    const reactEnd = order.assignedAt ? Date.parse(order.assignedAt) : now;
    const fixEnd = order.completedAt ? Date.parse(order.completedAt) : now;
    const used = (end, hours) => workMinutes(order.createdAt, end, day) / (hours * 60);
    const level = (end, due, finished, hours) => finished ? (end <= due.getTime() ? 'met' : 'missed') : (end > due.getTime() ? 'late' : used(end, hours) >= 0.7 ? 'warn' : 'ok');
    const reaction = { due: reactDue.toISOString(), used: used(reactEnd, targets.react), level: level(reactEnd, reactDue, Boolean(order.assignedAt), targets.react), minutes: workMinutes(order.createdAt, reactEnd, day) };
    const resolution = { due: fixDue.toISOString(), used: used(fixEnd, targets.fix), level: level(fixEnd, fixDue, Boolean(order.completedAt), targets.fix), minutesLeft: Math.max(0, targets.fix * 60 - workMinutes(order.createdAt, fixEnd, day)) };
    return { targets, reaction, resolution };
  }

  // ---- Money -----------------------------------------------------------------
  /**
   * Job costing. Labour = hours × people × rate; materials and travel use catalogue/settings rates.
   * Sale prices are net (PLN); the contract discount applies to labour and travel only.
   */
  function costing(order, ctx) {
    const { settings, items, contract, crewSize = 1 } = ctx;
    const hours = Number(order.report?.hours ?? order.duration ?? 0);
    const km = Number(order.report?.km ?? 0);
    const people = Math.max(1, crewSize);
    const rate = contract?.hourRate || settings.hourRate;
    const discount = Math.min(50, Math.max(0, contract?.discount ?? 0)) / 100;
    const materials = (order.report?.materials ?? order.materials ?? []).map((m) => {
      const item = items.find((i) => i.id === m.itemId);
      return item ? { name: item.name, unit: item.unit, qty: Number(m.qty), cost: round2(item.cost * m.qty), sale: round2(item.price * m.qty) } : null;
    }).filter(Boolean);
    const lines = {
      labour: { qty: round2(hours * people), cost: round2(hours * people * settings.costRate), sale: round2(hours * people * rate * (1 - discount)) },
      travel: { qty: km, cost: round2(km * settings.kmCost), sale: round2(km * settings.kmRate * (1 - discount)) },
      materials: { cost: round2(materials.reduce((s, m) => s + m.cost, 0)), sale: round2(materials.reduce((s, m) => s + m.sale, 0)), list: materials },
    };
    // Price of the job: 'none' (not set, stays out of every total), 'fixed' (typed in the order) or 'auto' (from rates).
    const pricing = order.pricing ?? ctx.defaultPricing ?? 'auto';
    const base = { pricing, priced: pricing !== 'none', hours, people, km, rate, discount, lines };
    if (pricing === 'none') return { ...base, cost: 0, net: 0, vat: 0, gross: 0, margin: 0, marginPct: 0 };
    const cost = round2(lines.labour.cost + lines.travel.cost + lines.materials.cost);
    const typed = Number(order.price ?? 0), gross = pricing === 'fixed' && order.priceKind === 'gross';
    const net = pricing === 'fixed' ? round2(gross ? typed / (1 + settings.vat / 100) : typed) : round2(lines.labour.sale + lines.travel.sale + lines.materials.sale);
    const vat = gross ? round2(typed - net) : round2(net * settings.vat / 100);
    const margin = round2(net - cost);
    return { ...base, cost, net, vat, gross: gross ? round2(typed) : round2(net + vat), margin, marginPct: net ? round2(margin / net * 100) : 0 };
  }

  // ---- KPIs ------------------------------------------------------------------
  function kpis(orders, ctx, from, to) {
    const inRange = (iso) => iso && iso.slice(0, 10) >= from && iso.slice(0, 10) <= to;
    const done = orders.filter((o) => o.status === 'closed' && inRange(o.completedAt));
    const created = orders.filter((o) => inRange(o.createdAt));
    const slas = done.map((o) => sla(o, ctx.settings, ctx.contractFor(o))).filter(Boolean);
    const money = done.map((o) => costing(o, { ...ctx, contract: ctx.contractFor(o), crewSize: ctx.crewSizeFor(o) }));
    const pct = (n, d) => d ? round2(n / d * 100) : 0;
    const sum = (list, key) => round2(list.reduce((s, x) => s + x[key], 0));
    const priced = money.filter((m) => m.priced).length;
    const net = sum(money, 'net'), margin = sum(money, 'margin');
    return {
      created: created.length,
      done: done.length,
      onTime: pct(slas.filter((s) => s.resolution.level === 'met').length, slas.length),
      reactionMet: pct(slas.filter((s) => s.reaction.level === 'met').length, slas.length),
      avgReactionH: slas.length ? round2(slas.reduce((s, x) => s + x.reaction.minutes, 0) / slas.length / 60) : 0,
      firstTimeFix: pct(done.filter((o) => !o.wasReturned).length, done.length),
      returns: pct(done.filter((o) => o.wasReturned).length, done.length),
      net, margin, marginPct: pct(margin, net), avgTicket: priced ? round2(net / priced) : 0,
    };
  }
  /** Share of crew working time that is planned: planned hours / (workdays × working-day length). */
  function utilization(orders, from, to, settings) {
    const capacity = workdaysBetween(from, to) * (settings.workday.end - settings.workday.start);
    const planned = orders.filter((o) => o.date >= from && o.date <= to).reduce((s, o) => s + Number(o.duration || 0), 0);
    return { planned: round2(planned), capacity, pct: capacity ? round2(planned / capacity * 100) : 0 };
  }
  /** Finds orders of one crew/day whose time ranges overlap. */
  function conflicts(list) {
    const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
    const sorted = [...list].sort((a, b) => toMin(a.start) - toMin(b.start));
    const bad = new Set();
    for (let i = 0; i < sorted.length; i++) for (let j = i + 1; j < sorted.length; j++) {
      if (toMin(sorted[j].start) < toMin(sorted[i].start) + Number(sorted[i].duration || 0) * 60) { bad.add(sorted[i].id); bad.add(sorted[j].id); }
    }
    return bad;
  }

  const api = { holidays, easter, isWorkday, toLocal, fromLocal, addWorkHours, workMinutes, workdaysBetween, slaTargets, sla, costing, kpis, utilization, conflicts, round2 };
  if (typeof module !== 'undefined') module.exports = api;
  root.OstavCalc = api;
})(typeof window !== 'undefined' ? window : globalThis);
