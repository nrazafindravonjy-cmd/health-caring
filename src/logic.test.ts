import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.ts';

const S = L.DEFAULTS.settings;
const at = (s: L.Settings, id: string) => L.hhmm(L.steps(s).find((x) => x.id === id)!.at);

test('horaires calés sur le coucher et le réveil', () => {
  assert.equal(at(S, 'lastmeal'), '18:00');
  assert.equal(at(S, 'screens'), '21:00');
  assert.equal(at(S, 'caffeine'), '12:00');
  const strict = { ...S, bed: 20 * 60 + 30, wake: 5 * 60, strictFasting: true };
  assert.equal(at(strict, 'lastmeal'), '12:00');
  assert.equal(at(strict, 'greens'), '11:00');
  assert.equal(at(strict, 'fluids'), '16:00');
});

test('coucher après minuit : reste la dernière étape', () => {
  const late = { ...S, bed: 30, wake: 8 * 60 };
  assert.equal(L.steps(late).at(-1)!.id, 'bed');
  assert.equal(at(late, 'screens'), '23:30');
});

test('les étapes payantes sont masquées par défaut', () => {
  assert.ok(!L.steps(S).some((x) => x.extra));
  assert.ok(L.steps({ ...S, extras: ['sauna'] }).some((x) => x.id === 'sauna'));
});

test('bascule du jour', () => {
  assert.equal(L.logicalToday(new Date(2026, 0, 1, 1, 0), S), '2025-12-31');
  assert.equal(L.logicalToday(new Date(2026, 0, 1, 5, 0), S), '2026-01-01');
  assert.equal(L.logicalToday(new Date(2026, 0, 1, 2, 30), { ...S, wake: 180 }), '2026-01-01');
});

test('travail de nuit et prochaine étape', () => {
  const night = { ...S, bed: 8 * 60, wake: 16 * 60 };
  assert.equal(L.logicalToday(new Date(2026, 0, 2, 8, 0), night), '2026-01-01');
  assert.equal(L.nextStep(4 * 60 + 30, [], S)!.id, 'breathe');
  assert.equal(L.nextStep(14 * 60, [], S)!.id, 'fluids');
  assert.equal(L.nextStep(23 * 60, [], S), undefined);
});

test('semaine du lundi au dimanche', () => {
  const w = L.weekOf('2026-12-27');
  assert.deepEqual([w[0], w[6]], ['2026-12-21', '2026-12-27']);
  const days = {
    '2026-12-21': { workouts: [{ id: 'a', kind: 'strength', min: 45 }, { id: 'b', kind: 'zone2', min: 25 }] },
    '2026-12-28': { workouts: [{ id: 'c', kind: 'zone2', min: 99 }] },
  } as L.Data['days'];
  assert.deepEqual(L.weekTotals(days, '2026-12-24'), { strength: 1, zone2: 25, vigorous: 0, total: 70 });
});

test('sommeil à travers minuit', () => {
  assert.equal(L.duration(22 * 60, 6 * 60), 480);
  assert.equal(L.gap(23 * 60 + 50, 10), 20);
  const r = L.sleepStats({ '2026-12-24': { sleep: { bed: 10, wake: 490 } } }, '2026-12-24', 1430);
  assert.deepEqual([r.avg, r.drift, r.nights.length], [480, 20, 7]);
  assert.equal(L.sleepStats({}, '2026-12-24', 0).avg, null);
});

test('sauvegarde : aller-retour et rejet des données invalides', () => {
  assert.deepEqual(L.parseData(JSON.stringify(L.DEFAULTS)), L.DEFAULTS);
  for (const bad of ['{}', 'x', '{"v":1,"settings":{"bed":"x"},"days":{}}', '{"v":1,"settings":{},"days":{"2026-01-01":{"meals":[{}]}}}'])
    assert.throws(() => L.parseData(bad));
});
