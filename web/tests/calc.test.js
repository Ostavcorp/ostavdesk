const assert = require('node:assert/strict');
const C = require('../dist/calc.js');
const day = { start: 8, end: 18 };
// Holidays 2026: Easter Sunday 5 April, Monday 6 April, Corpus Christi 4 June, Wigilia 24 Dec
assert.equal(new Date(C.easter(2026)).toISOString().slice(0,10), '2026-04-05');
assert.ok(C.holidays(2026).has('2026-04-06'));
assert.ok(C.holidays(2026).has('2026-06-04'));
assert.ok(C.holidays(2026).has('2026-12-24'));
assert.ok(!C.holidays(2024).has('2024-12-24'));
// Friday 2026-12-11 16:00 Warsaw + 4 work hours -> Monday 14 Dec 10:00 Warsaw (09:00Z)
assert.equal(C.addWorkHours('2026-12-11T15:00:00Z', 4, day).toISOString(), '2026-12-14T09:00:00.000Z');
// Wednesday 23 Dec 17:00 + 2h -> skips 24, 25, 26(Sat), 27(Sun) -> Monday 28 Dec 09:00 local (08:00Z)
assert.equal(C.addWorkHours('2026-12-23T16:00:00Z', 2, day).toISOString(), '2026-12-28T08:00:00.000Z');
// Summer time: 2026-07-01 07:00 local (05:00Z) before work -> +1h -> 09:00 local = 07:00Z
assert.equal(C.addWorkHours('2026-07-01T05:00:00Z', 1, day).toISOString(), '2026-07-01T07:00:00.000Z');
// Work minutes Fri 16:00 -> Mon 10:00 = 2h + 2h = 240
assert.equal(C.workMinutes('2026-12-11T15:00:00Z', '2026-12-14T09:00:00Z', day), 240);
assert.equal(C.workMinutes('2026-12-14T09:00:00Z', '2026-12-11T15:00:00Z', day), 0);
assert.equal(C.workdaysBetween('2026-12-21', '2026-12-31'), 7);
const settings = { vat: 23, hourRate: 140, costRate: 65, kmRate: 2.2, kmCost: 1.1, workday: day,
  sla: { critical: { react: 2, fix: 8 }, high: { react: 4, fix: 16 }, normal: { react: 8, fix: 40 }, low: { react: 24, fix: 80 } } };
const items = [{ id: 'i1', name: 'Freon', unit: 'kg', cost: 60, price: 110 }];
// 2h × 4 people, 20 km, 1.5 kg freon, 10% discount, contract rate 150
const c = C.costing({ duration: 3, report: { hours: 2, km: 20, materials: [{ itemId: 'i1', qty: 1.5 }] } }, { settings, items, contract: { hourRate: 150, discount: 10 }, crewSize: 4 });
assert.equal(c.lines.labour.cost, 520);        // 8 h × 65
assert.equal(c.lines.labour.sale, 1080);       // 8 h × 150 × 0.9
assert.equal(c.lines.travel.cost, 22);
assert.equal(c.lines.travel.sale, 39.6);       // 20 × 2.2 × 0.9
assert.equal(c.lines.materials.cost, 90);
assert.equal(c.lines.materials.sale, 165);
assert.equal(c.cost, 632); assert.equal(c.net, 1284.6); assert.equal(c.vat, 295.46); assert.equal(c.gross, 1580.06);
// price modes
const job = { duration: 2, report: { hours: 2, km: 0, materials: [] } }, px = { settings, items };
const none = C.costing({ ...job, pricing: 'none' }, px); assert.equal(none.priced, false); assert.equal(none.net + none.gross + none.margin, 0);
const fixed = C.costing({ ...job, pricing: 'fixed', price: 1000 }, px); assert.equal(fixed.net, 1000); assert.equal(fixed.vat, 230); assert.equal(fixed.gross, 1230); assert.equal(fixed.margin, 870);
const gross = C.costing({ ...job, pricing: 'fixed', price: 999.99, priceKind: 'gross' }, px); assert.equal(gross.gross, 999.99); assert.equal(C.round2(gross.net + gross.vat), 999.99);
assert.equal(C.costing(job, { ...px, defaultPricing: 'none' }).priced, false);
assert.equal(c.margin, 652.6); assert.equal(c.marginPct, 50.8);
// SLA: created Mon 14 Dec 09:00 local, normal (react 8h), assigned same day 13:00 -> met; premium halves
const o = { createdAt: '2026-12-14T08:00:00Z', assignedAt: '2026-12-14T12:00:00Z', priority: 'normal' };
let s = C.sla(o, settings, null, Date.parse('2026-12-14T13:00:00Z'));
assert.equal(s.reaction.level, 'met'); assert.equal(s.reaction.minutes, 240);
assert.equal(s.reaction.due, '2026-12-14T16:00:00.000Z');   // 09:00 + 8h = 17:00 local
assert.equal(s.resolution.due, '2026-12-18T08:00:00.000Z');  // 9+10+10+10 = 39h, +1h -> Fri 09:00 local
s = C.sla({ ...o, assignedAt: null }, settings, { level: 'premium' }, Date.parse('2026-12-14T11:30:00Z'));
assert.equal(s.reaction.level, 'warn'); // 3.5h of 4h used = 87.5%
s = C.sla({ ...o, assignedAt: null }, settings, { level: 'premium' }, Date.parse('2026-12-14T13:30:00Z'));
assert.equal(s.reaction.level, 'late');
// Conflicts and utilisation
const bad = C.conflicts([{ id: 'a', start: '08:00', duration: 3 }, { id: 'b', start: '10:30', duration: 1 }, { id: 'c', start: '12:00', duration: 1 }]);
assert.deepEqual([...bad].sort(), ['a', 'b']);
const u = C.utilization([{ date: '2026-12-14', duration: 5 }, { date: '2026-12-15', duration: 10 }], '2026-12-14', '2026-12-18', settings);
assert.equal(u.capacity, 50); assert.equal(u.pct, 30);
console.log('calc tests: OK');
