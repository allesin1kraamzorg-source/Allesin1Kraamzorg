const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../assets/js/contact.js');
const ok = { naam: 'Roos', telefoon: '06 1234 5678', datum: '2027-03-14', plaats: 'Zwijndrecht', kind: 'eerste', bericht: 'Wij bevallen thuis.' };

test('datum: ISO naar Nederlands, ongeldig wordt leeg', () => {
  assert.equal(C.datum('2027-03-14'), '14 maart 2027');
  assert.equal(C.datum('14-03-2027'), '');
  assert.equal(C.datum(''), '');
});
test('controleer: verplichte velden en telefoonnummer', () => {
  assert.deepEqual(C.controleer(ok), {});
  assert.deepEqual(Object.keys(C.controleer({})).sort(), ['datum', 'naam', 'plaats']);
  assert.ok(C.controleer({ ...ok, telefoon: 'abc' }).telefoon);
  assert.deepEqual(C.controleer({ ...ok, telefoon: '+31 6 12345678' }), {});
  assert.deepEqual(C.controleer({ ...ok, telefoon: '' }), {}, 'telefoon is optioneel');
});
test('bericht bevat alle ingevulde gegevens, lege velden weggelaten', () => {
  const b = C.bericht(ok);
  for (const s of ['Naam: Roos', 'Uitgerekende datum: 14 maart 2027', 'Woonplaats: Zwijndrecht', 'Telefoon: 06 1234 5678', 'eerste kindje', 'Wij bevallen thuis.']) assert.ok(b.includes(s), s);
  const kort = C.bericht({ ...ok, telefoon: '', kind: '', bericht: '' });
  assert.ok(!kort.includes('Telefoon'));
  assert.ok(!kort.includes('kindje'));
});
test('links: WhatsApp en mail correct gecodeerd', () => {
  const wa = C.whatsapp(ok);
  assert.match(wa, /^https:\/\/wa\.me\/31613047067\?text=/);
  assert.equal(decodeURIComponent(wa.split('text=')[1]), C.bericht(ok));
  const m = C.mail({ ...ok, naam: 'A & B' });
  assert.match(m, /^mailto:allesin1\.kraamzorg@gmail\.com\?subject=/);
  assert.ok(!/[ &](?!body=)/.test(m.split('?')[1].replace('&body=', '')), 'geen ongecodeerde spaties of &');
});
