/* Reistijdmodel: kortste reistijd vanaf de thuisbasis per datum, rekening houdend
   met afgesloten bruggen/tunnels en drukte op omleidingen.
   Pure functies, werkt in de browser (window.Reistijd) en in Node (tests). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Reistijd = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DAG = 86400000;

  // 'JJJJ-MM-DD' -> dagnummer (UTC, tijdzone-onafhankelijk)
  function dag(s) {
    if (s instanceof Date) return Math.floor(Date.UTC(s.getFullYear(), s.getMonth(), s.getDate()) / DAG);
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return NaN;
    return Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAG);
  }
  function datumTekst(d) {
    var dt = new Date(d * DAG);
    var mnd = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
    return dt.getUTCDate() + ' ' + mnd[dt.getUTCMonth()] + ' ' + dt.getUTCFullYear();
  }
  function isoDatum(d) { return new Date(d * DAG).toISOString().slice(0, 10); }

  function heeftData(w) { return !!(w.van && w.tot) && !isNaN(dag(w.van)) && !isNaN(dag(w.tot)); }
  // alleen langdurige afsluitingen tellen mee (standaard minimaal 7 dagen)
  function langdurig(werk, w) {
    var min = werk.minDagen == null ? 7 : werk.minDagen;
    return !heeftData(w) || dag(w.tot) - dag(w.van) + 1 >= min;
  }
  function lijst(werk) { return (werk.werkzaamheden || []).filter(function (w) { return langdurig(werk, w); }); }

  // werkzaamheden die op dagnummer d gelden
  function actief(werk, d) {
    return lijst(werk).filter(function (w) {
      return heeftData(w) && dag(w.van) <= d && d <= dag(w.tot);
    });
  }
  // werkzaamheden die (deels) binnen [d1, d2] vallen
  function overlap(werk, d1, d2) {
    return lijst(werk).filter(function (w) {
      return heeftData(w) && dag(w.van) <= d2 && d1 <= dag(w.tot);
    });
  }

  // reistijd per weg-id op dag d (Infinity = dicht)
  function kosten(net, werk, d) {
    var k = {};
    net.wegen.forEach(function (w) { k[w.id] = w.min; });
    actief(werk, d).forEach(function (w) {
      Object.keys(w.extra || {}).forEach(function (id) { if (id in k) k[id] += w.extra[id]; });
    });
    actief(werk, d).forEach(function (w) {
      (w.dicht || []).forEach(function (id) { if (id in k) k[id] = Infinity; });
    });
    return k;
  }

  // Dijkstra: minuten vanaf start naar elke plaats
  function reistijden(net, k, start) {
    start = start || net.start;
    var tijd = {}, klaar = {}, via = {};
    Object.keys(net.plaatsen).forEach(function (p) { tijd[p] = Infinity; });
    tijd[start] = 0;
    var buren = {};
    net.wegen.forEach(function (w) {
      (buren[w.a] = buren[w.a] || []).push({ p: w.b, id: w.id });
      (buren[w.b] = buren[w.b] || []).push({ p: w.a, id: w.id });
    });
    for (;;) {
      var u = null;
      Object.keys(tijd).forEach(function (p) { if (!klaar[p] && tijd[p] < Infinity && (u === null || tijd[p] < tijd[u])) u = p; });
      if (u === null) break;
      klaar[u] = true;
      (buren[u] || []).forEach(function (n) {
        var t = tijd[u] + k[n.id];
        if (t < tijd[n.p]) { tijd[n.p] = t; via[n.p] = n.id; }
      });
    }
    return { tijd: tijd, via: via };
  }

  function opDag(net, werk, d) { return reistijden(net, kosten(net, werk, d)); }

  function status(min, werk) {
    var max = werk.maxMinuten || 30, krap = werk.krapVanaf || max;
    if (!(min <= max)) return 'nee';
    return min >= krap ? 'krap' : 'ja';
  }

  // woonplaats (vrije tekst) -> plaats-id of null
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/['’`]/g, '').replace(/[-.]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function zoekPlaats(net, tekst) {
    var q = norm(tekst);
    if (q.length < 2) return null;
    var ids = Object.keys(net.plaatsen), i, p, namen;
    for (i = 0; i < ids.length; i++) {
      p = net.plaatsen[ids[i]];
      namen = [p.naam, ids[i]].concat(p.ook || []).map(norm);
      if (namen.indexOf(q) >= 0) return ids[i];
    }
    if (q.length >= 4) {
      for (i = 0; i < ids.length; i++) {
        p = net.plaatsen[ids[i]];
        namen = [p.naam].concat(p.ook || []).map(norm);
        if (namen.some(function (n) { return n.indexOf(q) === 0; })) return ids[i];
      }
    }
    return null;
  }

  /* Beoordeel een aanvraag: plaats + uitgerekende datum.
     Kijkt naar elke dag van de kraamperiode en neemt de slechtste dag. */
  function beoordeel(net, werk, plaatsId, uitgerekend) {
    var due = dag(uitgerekend);
    if (!net.plaatsen[plaatsId] || isNaN(due)) return null;
    var kp = werk.kraamperiode || { dagenVoor: 21, dagenNa: 22 };
    var d1 = due - kp.dagenVoor, d2 = due + kp.dagenNa;
    var normaal = reistijden(net, kosten(net, { werkzaamheden: [] }, d1)).tijd[plaatsId];
    var slechtste = { min: -1, dag: d1 }, d, t;
    for (d = d1; d <= d2; d++) {
      t = opDag(net, werk, d).tijd[plaatsId];
      if (t > slechtste.min) slechtste = { min: t, dag: d };
    }
    // alleen werkzaamheden die de reistijd naar deze plaats echt verlengen
    var hinder = overlap(werk, d1, d2).filter(function (w) {
      var zonder = { minDagen: werk.minDagen, werkzaamheden: werk.werkzaamheden.filter(function (x) { return x !== w; }) };
      var a = Math.max(d1, dag(w.van)), b = Math.min(d2, dag(w.tot));
      for (var dd = a; dd <= b; dd++) {
        if (opDag(net, werk, dd).tijd[plaatsId] > opDag(net, zonder, dd).tijd[plaatsId]) return true;
      }
      return false;
    });
    return {
      plaats: plaatsId,
      normaal: normaal,
      slechtste: slechtste.min,
      slechtsteDag: slechtste.dag,
      van: d1, tot: d2,
      status: status(slechtste.min, werk),
      werkzaamheden: hinder
    };
  }

  return {
    dag: dag, datumTekst: datumTekst, isoDatum: isoDatum, actief: actief, overlap: overlap,
    lijst: lijst, kosten: kosten, reistijden: reistijden, opDag: opDag, status: status,
    norm: norm, zoekPlaats: zoekPlaats, beoordeel: beoordeel
  };
});
