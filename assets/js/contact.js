// Inschrijfformulier: maakt een bericht en opent WhatsApp of e-mail. Er wordt niets verstuurd of opgeslagen door de site zelf.
(function (root, factory) {
  'use strict';
  var C = factory();
  if (typeof module === 'object' && module.exports) module.exports = C;
  else if (root.document) root.document.addEventListener('DOMContentLoaded', function () { C.init(root.document); });
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TEL = '31613047067';
  var MAIL = 'allesin1.kraamzorg@gmail.com';
  var MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

  function datum(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? (+m[3]) + ' ' + MAANDEN[+m[2] - 1] + ' ' + m[1] : '';
  }
  function schoon(s) { return String(s == null ? '' : s).replace(/\s+$/g, '').replace(/^\s+/g, ''); }

  // velden: { naam, telefoon, datum (JJJJ-MM-DD), plaats, kind ('eerste'|'meer'|''), bericht }
  function controleer(v) {
    var f = {};
    if (!schoon(v.naam)) f.naam = 'Vul je naam in.';
    if (!datum(v.datum)) f.datum = 'Vul je uitgerekende datum in.';
    if (!schoon(v.plaats)) f.plaats = 'Vul je woonplaats in.';
    var t = schoon(v.telefoon).replace(/[\s\-()]/g, '');
    if (t && !/^(\+|00)?\d{9,13}$/.test(t)) f.telefoon = 'Dit telefoonnummer klopt niet.';
    return f;
  }
  function bericht(v) {
    var r = ['Hallo Sabrina,', '', 'Ik wil me graag aanmelden voor kraamzorg.', ''];
    r.push('Naam: ' + schoon(v.naam));
    r.push('Uitgerekende datum: ' + datum(v.datum));
    r.push('Woonplaats: ' + schoon(v.plaats));
    if (schoon(v.telefoon)) r.push('Telefoon: ' + schoon(v.telefoon));
    if (v.kind === 'eerste') r.push('Dit wordt ons eerste kindje.');
    if (v.kind === 'meer') r.push('We hebben al een of meer kinderen.');
    if (schoon(v.bericht)) r.push('', schoon(v.bericht));
    r.push('', 'Groetjes,', schoon(v.naam));
    return r.join('\n');
  }
  function whatsapp(v) { return 'https://wa.me/' + TEL + '?text=' + encodeURIComponent(bericht(v)); }
  function mail(v) {
    return 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Aanmelding kraamzorg, uitgerekend ' + datum(v.datum)) +
      '&body=' + encodeURIComponent(bericht(v));
  }

  function init(doc) {
    var form = doc.getElementById('aanmelden');
    if (!form) return;
    var lees = function () {
      var g = function (n) { var e = form.elements[n]; return e ? e.value : ''; };
      return { naam: g('naam'), telefoon: g('telefoon'), datum: g('datum'), plaats: g('plaats'), kind: g('kind'), bericht: g('bericht') };
    };
    var toonFouten = function (f) {
      form.querySelectorAll('.err').forEach(function (e) { e.textContent = ''; });
      form.querySelectorAll('[aria-invalid]').forEach(function (e) { e.removeAttribute('aria-invalid'); });
      var eerste = null;
      Object.keys(f).forEach(function (k) {
        var veld = form.elements[k], err = doc.getElementById('err-' + k);
        if (err) err.textContent = f[k];
        if (veld) { veld.setAttribute('aria-invalid', 'true'); if (!eerste) eerste = veld; }
      });
      if (eerste) eerste.focus();
      return !eerste;
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = lees();
      if (!toonFouten(controleer(v))) return;
      var via = e.submitter && e.submitter.value === 'mail' ? mail(v) : whatsapp(v);
      if (via.indexOf('mailto:') === 0) window.location.href = via;
      else window.open(via, '_blank', 'noopener');
    });
    // Neem datum + woonplaats over uit de werkgebied-check
    var planner = doc.getElementById('planner');
    if (planner) planner.addEventListener('submit', function () {
      var due = doc.getElementById('due'), town = doc.getElementById('town-input');
      if (due && due.value && !form.elements.datum.value) form.elements.datum.value = due.value;
      if (town && town.value && !form.elements.plaats.value) form.elements.plaats.value = town.value;
    });
  }

  return { datum: datum, controleer: controleer, bericht: bericht, whatsapp: whatsapp, mail: mail, init: init, TEL: TEL, MAIL: MAIL };
});
