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

test('travail de nuit', () => {
  const night = { ...S, bed: 8 * 60, wake: 16 * 60 };
  assert.equal(L.logicalToday(new Date(2026, 0, 2, 8, 0), night), '2026-01-01');
});

test('étape du moment', () => {
  const ids = (m: number, day: L.Day = {}, snoozed: string[] = [], s = S) => {
    const a = L.agenda(m, day, snoozed, s);
    return [a.focus?.id, a.next?.id, a.missed];
  };
  assert.deepEqual(ids(5 * 60), [undefined, 'breathe', 0]);
  assert.deepEqual(ids(6 * 60 + 15), ['breathe', 'light', 0]);
  assert.deepEqual(ids(6 * 60 + 15, { done: ['breathe'] }), ['light', 'breakfast', 0]);
  assert.deepEqual(ids(6 * 60 + 15, { skipped: ['breathe'] }, ['light']), [undefined, 'breakfast', 0]);
  assert.deepEqual(ids(15 * 60), [undefined, 'fluids', 8]);
  assert.deepEqual(ids(23 * 60, { done: ['screens', 'walk', 'teeth'] })[0], 'bed');
  assert.deepEqual(ids(60, { done: ['bed'] })[1], undefined);
  assert.equal(ids(30, {}, [], { ...S, bed: 30, wake: 480 })[0], 'screens');
});

test('moments de la journée', () => {
  const count = (s: L.Settings) => L.MOMENTS.map((m) => L.steps(s).filter((x) => L.momentOf(x.at, s) === m).length);
  assert.deepEqual(count(S), [5, 3, 6]);
  assert.equal(L.momentOf(3 * 60, S), 'soir');
  assert.equal(L.momentOf(S.wake, S), 'matin');
  assert.equal(L.momentOf(30, { ...S, bed: 30, wake: 480 }), 'soir');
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

test('durées arrondies sans perdre une heure', () => assert.equal(L.hm(479.6), '8 h 00'));

test('sauvegarde : champs abîmés rejetés', () => {
  const day = (d: unknown, key = '2026-01-01') => JSON.stringify({ v: 1, settings: {}, days: { [key]: d } });
  assert.doesNotThrow(() => L.parseData(day({ sleep: { bed: 1, wake: 2, rhr: 55 }, weight: 70 })));
  for (const bad of [day({ sleep: { bed: 1, wake: 2, rhr: {} } }), day({ sleep: { bed: 1.5, wake: 2 } }), day({}, '2026-99-99'), day({ weight: 0 }), day({ meals: [{ name: 'x', kcal: 1, protein: 1 }] }), '{"v":1,"settings":{"extras":[{}]},"days":{}}', '{"v":1,"settings":{"reminders":"x"},"days":{}}'])
    assert.throws(() => L.parseData(bad), bad);
});

test('étape repoussée : annoncée, puis de retour', () => {
  const day = { done: L.steps(S).filter((x) => x.id !== 'bed').map((x) => x.id) };
  assert.deepEqual(L.agenda(S.bed, day, ['bed'], S).waiting.map((x) => x.id), ['bed']);
  assert.equal(L.agenda(S.bed + 30, day, [], S).focus?.id, 'bed');
});

test('tous les horaires permis : ordre, bon jour et étape du moment', () => {
  for (let bed = 0; bed < L.DAY; bed += 15)
    for (let len = 180; len <= 840; len += 30)
      for (const strictFasting of [false, true]) {
        const s = { ...S, bed, wake: L.mod(bed + len), strictFasting, extras: ['creatine', 'sauna', 'redlight'] };
        const label = `${L.hhmm(s.bed)}-${L.hhmm(s.wake)}`;
        const list = L.steps(s);
        assert.equal(list.at(-1)!.id, 'bed', label);
        for (const x of list) {
          const t = new Date(2026, 5, 10, 0, s.wake + L.mod(x.at - s.wake));
          assert.equal(L.logicalToday(t, s), '2026-06-10', `${label} ${x.id}`);
          const others = { done: list.filter((y) => y !== x).map((y) => y.id) };
          assert.equal(L.agenda(x.at, others, [], s).focus?.id, x.id, `${label} ${x.id}`);
        }
        // Une heure après le coucher, la journée est encore la même (sauf nuit trop courte).
        if (len >= 180) assert.equal(L.logicalToday(new Date(2026, 5, 10, 0, s.wake + L.mod(s.bed - s.wake) + 60), s), '2026-06-10', label);
      }
});

const P: L.Profile = { goal: 'longevity', body: { sex: 'm', age: 40, height: 180, weight: 80 }, health: [], sleepQuality: 2, activity: 0 };
test('profil : besoins estimés', () => {
  // 10×80 + 6,25×180 − 5×40 + 5 = 1730 ; × 1,4 = 2422
  assert.deepEqual([L.advise(P).kcal, L.advise(P).protein], [2400, 80]);
  assert.equal(L.advise({ ...P, body: undefined }).kcal, undefined);
  assert.equal(L.advise({ ...P, health: ['kidney'], activity: 3 }).protein, 65);
});
test('profil : jamais de déficit ni de calories en situation à risque', () => {
  const heavy = { ...P, goal: 'weight' as const, body: { ...P.body!, weight: 100 } };
  assert.equal(L.advise(heavy).deficit, true);
  assert.equal(L.advise({ ...heavy, body: { ...heavy.body, weight: 70 } }).deficit, false);
  assert.equal(L.advise({ ...heavy, health: null }).deficit, false);
  for (const f of ['pregnant', 'diabetes', 'heart', 'kidney', 'eating'] as const) {
    assert.equal(L.advise({ ...heavy, health: [f] }).deficit, false, f);
    assert.equal(L.needsDoctor({ ...heavy, health: [f] }), true, f);
  }
  for (const p of [{ ...heavy, health: ['eating' as const] }, { ...heavy, health: ['pregnant' as const] }, { ...heavy, body: { ...heavy.body, age: 16 } }]) assert.equal(L.advise(p).kcal, undefined);
});
test('profil : sauvegarde relue, abîmée refusée, ancienne acceptée', () => {
  const json = (profile: unknown) => JSON.stringify({ v: 1, settings: {}, days: {}, profile });
  assert.deepEqual(L.parseData(json(P)).profile, P);
  assert.equal(L.parseData(json(null)).profile, null);
  assert.equal('profile' in L.parseData(json(undefined)), false);
  for (const bad of [{}, { ...P, goal: 'x' }, { ...P, health: ['x'] }, { ...P, activity: 9 }, { ...P, body: { ...P.body, age: 5 } }]) assert.throws(() => L.parseData(json(bad)));
});
