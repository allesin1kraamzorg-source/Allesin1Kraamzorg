const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../assets/js/gastenboek.js');
const data = require('../assets/data/gastenboek.json');

test('data: elke ervaring in gastenboek.json is geldig', () => {
  assert.ok(Array.isArray(data.ervaringen), '"ervaringen" moet een lijst [ ] zijn');
  const fouten = data.ervaringen.flatMap((x, i) => G.controleer(x, i));
  assert.deepEqual(fouten, []);
});
test('data: voorbeeldblok zelf is geldig (kopiëren werkt)', () => {
  for (const [i, x] of data._voorbeeld.entries()) assert.deepEqual(G.controleer(x, i), []);
});
test('leesDatum / datumTekst', () => {
  assert.equal(G.datumTekst('2024-05'), 'mei 2024');
  assert.equal(G.datumTekst('2023'), '2023');
  assert.equal(G.datumTekst('2025-12-31'), 'december 2025');
  for (const fout of ['2024-13', '2024-02-30', '24-05', '2024/05', '', null, '1999-01']) assert.equal(G.leesDatum(fout), null, String(fout));
});
test('initialen', () => {
  assert.equal(G.initialen('Lisa & Mark'), 'L&M');
  assert.equal(G.initialen('Lisa en Mark'), 'L&M');
  assert.equal(G.initialen('Lisa de Vries'), 'LV');
  assert.equal(G.initialen('Özlem'), 'Ö');
  assert.equal(G.initialen(''), '♡');
  assert.equal(G.initialen('Anoniem'), '♡');
});
test('controleer: verplichte velden, sterren en uitgelicht', () => {
  assert.equal(G.controleer({ naam: 'A', datum: '2024-01', tekst: 't' }, 0).length, 0);
  assert.equal(G.controleer({ datum: '2024-01', tekst: 't' }, 0).length, 1);
  assert.equal(G.controleer({ naam: 'A', datum: 'mei', tekst: 't' }, 0).length, 1);
  assert.equal(G.controleer({ naam: 'A', datum: '2024', tekst: 't', sterren: 6 }, 0).length, 1);
  assert.equal(G.controleer({ naam: 'A', datum: '2024', tekst: 't', sterren: 4.5 }, 0).length, 1);
  assert.equal(G.controleer({ naam: 'A', datum: '2024', tekst: 't', uitgelicht: 'ja' }, 0).length, 1);
  assert.equal(G.controleer({ naam: 'A', datum: '2024', tekst: 't', voorbeeld: 1 }, 0).length, 1);
  assert.equal(G.controleer(null, 0).length, 1);
});
test('verwerk: sorteert nieuwste eerst, kiest nieuwste uitgelichte, slaat ongeldige over', () => {
  const v = G.verwerk({ ervaringen: [
    { naam: 'Oud', datum: '2019', tekst: 't', sterren: 4 },
    { naam: 'Top oud', datum: '2020-01', tekst: 't', uitgelicht: true, sterren: 5 },
    { naam: 'Nieuw', datum: '2025-03-02', tekst: 't', sterren: 5 },
    { naam: 'Top nieuw', datum: '2024-06', tekst: 't', uitgelicht: true },
    { naam: 'Kapot', datum: 'gisteren', tekst: 't' }
  ] });
  assert.equal(v.totaal, 4);
  assert.equal(v.uitgelicht.naam, 'Top nieuw');
  assert.deepEqual(v.lijst.map(x => x.naam), ['Nieuw', 'Top oud', 'Oud']);
  assert.equal(v.aantalSterren, 3);
  assert.equal(v.gemiddeld, 4.7);
});
test('verwerk: lege of ontbrekende data', () => {
  assert.equal(G.verwerk({}).totaal, 0);
  assert.equal(G.verwerk(null).uitgelicht, null);
});
test('verwerk: telt voorbeeldberichten (melding op de pagina)', () => {
  assert.equal(G.verwerk({ ervaringen: [{ naam: 'A', datum: '2024', tekst: 't', voorbeeld: true }, { naam: 'B', datum: '2024', tekst: 't' }] }).voorbeelden, 1);
  assert.equal(G.verwerk(data).voorbeelden, data.ervaringen.filter(x => x.voorbeeld).length);
});
