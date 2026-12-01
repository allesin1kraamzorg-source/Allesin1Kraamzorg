const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../assets/js/reistijd.js');
const net = require('../assets/data/netwerk.json');
const werk = require('../assets/data/werkzaamheden.json');
const geen = { werkzaamheden: [], maxMinuten: 30, krapVanaf: 26 };

test('data: alle wegen verwijzen naar bestaande plaatsen', () => {
  for (const w of net.wegen) {
    assert.ok(net.plaatsen[w.a], w.id + ' a'); assert.ok(net.plaatsen[w.b], w.id + ' b');
    assert.ok(w.min > 0, w.id + ' min');
  }
});
test('data: werkzaamheden verwijzen naar bestaande wegen en geldige datums', () => {
  const ids = new Set(net.wegen.map(w => w.id));
  for (const w of werk.werkzaamheden) {
    for (const id of [...(w.dicht || []), ...Object.keys(w.extra || {})]) assert.ok(ids.has(id), w.id + ': ' + id);
    if (w.van || w.tot) {
      assert.ok(R.dag(w.van) <= R.dag(w.tot), w.id + ' van<=tot');
    } else assert.ok(w.periode, w.id + ' zonder datum heeft periode');
    assert.match(w.bron, /^https:\/\//);
  }
});
test('dag(): parse en randgevallen', () => {
  assert.equal(R.dag('1970-01-02'), 1);
  assert.ok(Number.isNaN(R.dag('2027-13')));
  assert.equal(R.isoDatum(R.dag('2027-02-28') + 1), '2027-03-01');
});
test('zonder werkzaamheden is elke plaats bereikbaar en Dordrecht = 0', () => {
  const t = R.reistijden(net, R.kosten(net, geen, 0)).tijd;
  assert.equal(t.dordrecht, 0);
  for (const p in net.plaatsen) assert.ok(Number.isFinite(t[p]), p);
  assert.equal(t.papendrecht, 8);
});
test('Papendrechtsebrug dicht: Papendrecht en Sliedrecht buiten 30 min', () => {
  const t = R.opDag(net, werk, R.dag('2026-12-15')).tijd;
  assert.ok(t.papendrecht > 30, 'papendrecht ' + t.papendrecht);
  assert.ok(t.sliedrecht > 30);
  assert.ok(t.zwijndrecht <= 30);
});
test('na heropening brug weer normaal', () => {
  const t = R.opDag(net, werk, R.dag('2027-05-10')).tijd;
  assert.equal(t.papendrecht, 8);
});
test('grensdatum: werkzaamheden gelden t/m de tot-datum', () => {
  assert.equal(R.actief(werk, R.dag('2027-04-21')).some(w => w.id === 'papendrechtsebrug-2026'), true);
  assert.equal(R.actief(werk, R.dag('2027-04-22')).some(w => w.id === 'papendrechtsebrug-2026'), false);
});
test('werkzaamheden zonder datums hebben geen effect', () => {
  const d = R.dag('2030-07-01');
  assert.deepEqual(R.opDag(net, werk, d).tijd, R.opDag(net, geen, d).tijd);
});
test('beoordeel: slechtste dag in kraamperiode telt', () => {
  // uitgerekend kort na heropening: kraamperiode begint nog tijdens afsluiting
  const r = R.beoordeel(net, werk, 'papendrecht', '2027-05-01');
  assert.equal(r.normaal, 8);
  assert.ok(r.slechtste > 30);
  assert.equal(r.status, 'nee');
  assert.ok(r.werkzaamheden.some(w => w.id === 'papendrechtsebrug-2026'));
  const ok = R.beoordeel(net, werk, 'papendrecht', '2027-09-15');
  assert.equal(ok.status, 'ja');
  assert.equal(ok.werkzaamheden.length, 0);
});
test('beoordeel: ongeldige invoer geeft null', () => {
  assert.equal(R.beoordeel(net, werk, 'nergens', '2027-01-01'), null);
  assert.equal(R.beoordeel(net, werk, 'breda', 'morgen'), null);
});
test('status grenzen', () => {
  assert.equal(R.status(25, geen), 'ja');
  assert.equal(R.status(26, geen), 'krap');
  assert.equal(R.status(30, geen), 'krap');
  assert.equal(R.status(31, geen), 'nee');
  assert.equal(R.status(Infinity, geen), 'nee');
});
test('zoekPlaats: namen, aliassen en prefix', () => {
  assert.equal(R.zoekPlaats(net, 'Papendrecht'), 'papendrecht');
  assert.equal(R.zoekPlaats(net, "s-Gravendeel"), 'sgravendeel');
  assert.equal(R.zoekPlaats(net, 'H.I. Ambacht'), 'hia');
  assert.equal(R.zoekPlaats(net, 'kinderdijk'), 'alblasserdam');
  assert.equal(R.zoekPlaats(net, 'slied'), 'sliedrecht');
  assert.equal(R.zoekPlaats(net, 'Amsterdam'), null);
  assert.equal(R.zoekPlaats(net, 'a'), null);
});

test('beoordeel: toont alleen werkzaamheden die deze plaats raken', () => {
  const r = R.beoordeel(net, werk, 'breda', '2027-03-01');
  assert.equal(r.werkzaamheden.length, 0);
  const a = R.beoordeel(net, werk, 'alblasserdam', '2027-07-01');
  assert.ok(a.werkzaamheden.some(w => w.id === 'noordtunnel-2027-zomer'));
});

test('korte afsluitingen (< minDagen) worden genegeerd', () => {
  const w = { minDagen: 7, werkzaamheden: [
    { id: 'weekend', van: '2027-10-01', tot: '2027-10-03', dicht: ['verkeersbrug', 'drechttunnel'], bron: 'https://x' },
    { id: 'lang', van: '2027-11-01', tot: '2027-11-07', dicht: ['papendrechtsebrug'], bron: 'https://x' } ] };
  assert.equal(R.lijst(w).map(x => x.id).join(), 'lang');
  assert.equal(R.opDag(net, w, R.dag('2027-10-02')).tijd.zwijndrecht, 7);
  assert.ok(R.opDag(net, w, R.dag('2027-11-03')).tijd.papendrecht > 8);
});
test('data: geen korte afsluitingen in werkzaamheden.json', () => {
  assert.equal(R.lijst(werk).length, werk.werkzaamheden.length);
});
