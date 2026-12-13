// Gastenboek: leest assets/data/gastenboek.json en toont de ervaringen (geen afhankelijkheden).
(function (root, factory) {
  'use strict';
  var G = factory();
  if (typeof module === 'object' && module.exports) module.exports = G;
  else if (root.document) root.document.addEventListener('DOMContentLoaded', function () { G.init(root.document); });
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  var PER_KEER = 9;
  var KORT = 420; // langere teksten krijgen "Lees verder"

  // 'JJJJ', 'JJJJ-MM' of 'JJJJ-MM-DD' → { j, m, d } of null
  function leesDatum(s) {
    var r = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(String(s || ''));
    if (!r) return null;
    var j = +r[1], m = r[2] ? +r[2] : 0, d = r[3] ? +r[3] : 0;
    if (j < 2000 || j > 2100 || m > 12 || (r[2] && m < 1)) return null;
    if (r[3]) {
      var dt = new Date(Date.UTC(j, m - 1, d));
      if (d < 1 || dt.getUTCMonth() !== m - 1) return null;
    }
    return { j: j, m: m, d: d };
  }
  function sorteerSleutel(s) { var p = leesDatum(s); return p ? p.j * 10000 + p.m * 100 + p.d : 0; }
  function datumTekst(s) {
    var p = leesDatum(s);
    if (!p) return '';
    return (p.m ? MAANDEN[p.m - 1] + ' ' : '') + p.j;
  }
  function initialen(naam) {
    var w = String(naam || '').split(/\s*(?:&|\ben\b|,)\s*|\s+/).filter(function (x) { return /^\p{L}/u.test(x); });
    if (!w.length || /^anoniem$/i.test(String(naam).trim())) return '♡';
    var a = w[0][0], b = w.length > 1 ? w[w.length - 1][0] : '';
    // "Lisa & Mark" → L&M, "Lisa de Vries" → LV
    return (/&|\ben\b/.test(naam) && b ? a + '&' + b : a + b).toUpperCase();
  }

  // Controle voor tests én browser: geeft lijst met fouten (leeg = goed)
  function controleer(item, i) {
    var f = [], n = 'ervaring ' + (i + 1);
    if (!item || typeof item !== 'object') return [n + ': geen blok { }'];
    if (!item.naam || typeof item.naam !== 'string') f.push(n + ': "naam" ontbreekt');
    if (!item.tekst || typeof item.tekst !== 'string') f.push(n + ': "tekst" ontbreekt');
    if (!leesDatum(item.datum)) f.push(n + ': "datum" moet JJJJ, JJJJ-MM of JJJJ-MM-DD zijn');
    if (item.sterren != null && !(Number.isInteger(item.sterren) && item.sterren >= 1 && item.sterren <= 5)) f.push(n + ': "sterren" moet 1 t/m 5 zijn');
    if (item.uitgelicht != null && typeof item.uitgelicht !== 'boolean') f.push(n + ': "uitgelicht" moet true of false zijn');
    if (item.voorbeeld != null && typeof item.voorbeeld !== 'boolean') f.push(n + ': "voorbeeld" moet true of false zijn');
    return f;
  }

  // Ruwe json → { uitgelicht, lijst, gemiddeld, aantalSterren }
  function verwerk(data) {
    var alle = ((data && data.ervaringen) || []).filter(function (x, i) { return controleer(x, i).length === 0; });
    alle.sort(function (a, b) { return sorteerSleutel(b.datum) - sorteerSleutel(a.datum); });
    var top = null;
    for (var i = 0; i < alle.length; i++) if (alle[i].uitgelicht) { top = alle[i]; break; }
    var lijst = alle.filter(function (x) { return x !== top; });
    var st = alle.filter(function (x) { return x.sterren; });
    var gem = st.length ? Math.round(st.reduce(function (s, x) { return s + x.sterren; }, 0) / st.length * 10) / 10 : 0;
    return { uitgelicht: top, lijst: lijst, totaal: alle.length, voorbeelden: alle.filter(function (x) { return x.voorbeeld; }).length, gemiddeld: gem, aantalSterren: st.length };
  }

  // ---------- DOM ----------
  function el(doc, tag, cls, tekst) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (tekst != null) e.textContent = tekst; // nooit innerHTML: tekst blijft tekst
    return e;
  }
  function sterren(doc, n) {
    var s = el(doc, 'span', 'stars');
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', n + ' van 5 sterren');
    for (var i = 1; i <= 5; i++) s.appendChild(el(doc, 'i', i <= n ? 'on' : '', '★')).setAttribute('aria-hidden', 'true');
    return s;
  }
  function kaart(doc, x, groot) {
    var art = el(doc, groot ? 'figure' : 'article', groot ? 'gb-featured reveal' : 'gb-card reveal');
    if (x.sterren) art.appendChild(sterren(doc, x.sterren));
    var body = el(doc, groot ? 'blockquote' : 'div', 'gb-text');
    String(x.tekst).trim().split(/\n\s*\n/).forEach(function (p) { body.appendChild(el(doc, 'p', null, p.trim())); });
    art.appendChild(body);
    if (!groot && x.tekst.length > KORT) {
      body.classList.add('clamp');
      var knop = el(doc, 'button', 'gb-more', 'Lees verder');
      knop.type = 'button';
      knop.setAttribute('aria-expanded', 'false');
      knop.addEventListener('click', function () {
        var open = body.classList.toggle('clamp') === false;
        knop.textContent = open ? 'Minder' : 'Lees verder';
        knop.setAttribute('aria-expanded', String(open));
      });
      art.appendChild(knop);
    }
    var wie = el(doc, groot ? 'figcaption' : 'div', 'gb-who');
    wie.appendChild(el(doc, 'span', 'gb-avatar', initialen(x.naam))).setAttribute('aria-hidden', 'true');
    var t = el(doc, 'span');
    t.appendChild(el(doc, 'strong', null, x.naam));
    var sub = [x.baby ? 'baby ' + x.baby : '', x.plaats || '', datumTekst(x.datum)].filter(Boolean).join(' · ');
    if (sub) t.appendChild(el(doc, 'small', null, sub));
    wie.appendChild(t);
    art.appendChild(wie);
    return art;
  }
  function toon(doc, root) {
    root.classList.add('in');
    root.querySelectorAll('.reveal').forEach(function (e) { e.classList.add('in'); });
  }

  function init(doc) {
    var grid = doc.getElementById('gb-grid');
    if (!grid) return;
    var feat = doc.getElementById('gb-featured');
    var meer = doc.getElementById('gb-meer');
    var stats = doc.getElementById('gb-stats');
    var leeg = doc.getElementById('gb-leeg');
    fetch('assets/data/gastenboek.json').then(function (r) { return r.json(); }).then(function (data) {
      var v = verwerk(data);
      if (!v.totaal) { leeg.hidden = false; return; }
      var demo = doc.getElementById('gb-demo');
      if (demo && v.voorbeelden) demo.hidden = false;
      if (stats) {
        stats.textContent = '';
        if (v.aantalSterren >= 3) {
          stats.appendChild(el(doc, 'strong', null, String(v.gemiddeld).replace('.', ',')));
          stats.appendChild(sterren(doc, Math.round(v.gemiddeld)));
        }
        stats.appendChild(el(doc, 'span', null, v.totaal + (v.totaal === 1 ? ' ervaring' : ' ervaringen')));
        stats.hidden = false;
      }
      if (v.uitgelicht && feat) { feat.appendChild(kaart(doc, v.uitgelicht, true)); feat.hidden = false; toon(doc, feat); }
      var n = 0;
      var volgende = function () {
        v.lijst.slice(n, n + PER_KEER).forEach(function (x) { var k = kaart(doc, x); grid.appendChild(k); requestAnimationFrame(function () { k.classList.add('in'); }); });
        n += PER_KEER;
        meer.hidden = n >= v.lijst.length;
      };
      meer.addEventListener('click', volgende);
      volgende();
    }).catch(function () { leeg.hidden = false; });
  }

  return { leesDatum: leesDatum, datumTekst: datumTekst, initialen: initialen, controleer: controleer, verwerk: verwerk, init: init, PER_KEER: PER_KEER };
});
