// Alles in 1 Kraamzorg — site scripts (no dependencies)
(function () {
  'use strict';
  document.documentElement.classList.add('js');

  // Sticky header border + mobile menu
  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('.menu-toggle');
  var menu = document.getElementById('menu');
  if (header) {
    var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 10); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    menu.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { menu.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
    });
  }

  // Reveal on scroll
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el, i) { el.style.transitionDelay = (i % 4) * 80 + 'ms'; io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // Werkgebied: zie initPlanner hieronder
  initPlanner();

  // Uitzetlijst: progress + persistence (per browser)
  var boxes = document.querySelectorAll('.list input[type=checkbox]');
  if (boxes.length) {
    var KEY = 'ai1k-uitzetlijst-v1';
    var store = {
      get: function () { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } },
      set: function (v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* private mode */ } }
    };
    var state = store.get();
    var fill = document.querySelector('.progress .fill');
    var label = document.getElementById('progress-label');
    var update = function () {
      var done = 0;
      boxes.forEach(function (b) { if (b.checked) done++; });
      var pct = Math.round(done / boxes.length * 100);
      if (fill) fill.style.width = pct + '%';
      if (label) label.textContent = done + ' van ' + boxes.length + ' in huis (' + pct + '%)';
      document.querySelectorAll('.list').forEach(function (l) {
        var bs = l.querySelectorAll('input'), d = 0;
        bs.forEach(function (b) { if (b.checked) d++; });
        var s = l.querySelector('h2 small'); if (s) s.textContent = d + '/' + bs.length;
      });
    };
    boxes.forEach(function (b) {
      b.checked = !!state[b.id];
      b.addEventListener('change', function () { state[b.id] = b.checked; store.set(state); update(); });
    });
    var reset = document.getElementById('reset');
    if (reset) reset.addEventListener('click', function () {
      if (!window.confirm('Alle vinkjes wissen?')) return;
      state = {}; store.set(state); boxes.forEach(function (b) { b.checked = false; }); update();
    });
    var pr = document.getElementById('print');
    if (pr) pr.addEventListener('click', function () { window.print(); });
    update();
  }

  // ---------- Werkgebied-planner (reistijd i.p.v. afstand) ----------
  function initPlanner() {
    var svg = document.getElementById('map');
    var form = document.getElementById('planner');
    if (!svg || !form || !window.Reistijd || !window.fetch) return;
    var R = window.Reistijd, NS = 'http://www.w3.org/2000/svg';
    var net, werk, gekozen = null;
    var vandaag = R.dag(new Date());
    var slider = document.getElementById('map-slider');
    var mapDate = document.getElementById('map-date');
    var out = document.getElementById('result');
    var due = document.getElementById('due');
    var town = document.getElementById('town-input');
    due.min = R.isoDatum(vandaag - 30);
    due.max = R.isoDatum(vandaag + 400);

    function el(tag, attrs, parent) {
      var e = document.createElementNS(NS, tag);
      Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
      if (parent) parent.appendChild(e);
      return e;
    }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function minTekst(m) { return m === Infinity ? 'niet bereikbaar' : m + ' min'; }

    Promise.all([
      fetch('assets/data/netwerk.json').then(function (r) { return r.json(); }),
      fetch('assets/data/werkzaamheden.json').then(function (r) { return r.json(); })
    ]).then(function (d) {
      net = d[0]; werk = d[1];
      var dl = document.getElementById('town-list');
      Object.keys(net.plaatsen).forEach(function (id) {
        var o = document.createElement('option'); o.value = net.plaatsen[id].naam; dl.appendChild(o);
      });
      tekenWerk();
      teken(vandaag);
    }).catch(function () {
      out.hidden = false;
      out.className = 'result maybe';
      out.textContent = 'De reistijdkaart kon niet geladen worden. Probeer het later nog eens.';
    });

    var RIVIEREN = [
      'M 292 180 C 288 215, 286 245, 250 250 S 150 222, -30 212',
      'M 292 180 C 285 140, 272 95, 258 40 S 250 10, 246 -5',
      'M 292 180 C 350 185, 460 188, 680 188',
      'M -30 75 C 40 70, 80 15, 150 12 S 230 25, 256 38',
      'M 284 250 C 292 290, 292 320, 292 338',
      'M -30 335 C 100 322, 250 345, 400 334 S 580 322, 680 318',
      'M 345 188 C 390 240, 430 290, 480 328'
    ];

    function teken(d) {
      var k = R.kosten(net, werk, d);
      var res = R.reistijden(net, k);
      var actief = R.actief(werk, d);
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var gR = el('g', { 'class': 'rivers' }, svg);
      RIVIEREN.forEach(function (p) { el('path', { d: p }, gR); });
      var gW = el('g', { 'class': 'roads' }, svg), gK = el('g', {}, svg), gP = el('g', {}, svg);
      net.wegen.forEach(function (w) {
        var a = net.plaatsen[w.a], b = net.plaatsen[w.b];
        var mx = w.via ? w.via[0] : (a.x + b.x) / 2, my = w.via ? w.via[1] : (a.y + b.y) / 2;
        var dicht = k[w.id] === Infinity, druk = !dicht && k[w.id] > w.min;
        var cls = dicht ? 'road dicht' : druk ? 'road druk' : 'road';
        var cx = w.via ? 2 * mx - (a.x + b.x) / 2 : mx, cy = w.via ? 2 * my - (a.y + b.y) / 2 : my;
        el('path', { d: 'M' + a.x + ' ' + a.y + ' Q ' + cx + ' ' + cy + ' ' + b.x + ' ' + b.y, 'class': cls }, gW);
        if (w.kunstwerk) {
          var g = el('g', { 'class': 'kw ' + (dicht ? 'dicht' : druk ? 'druk' : '') }, gK);
          var t = el('title', {}, g);
          t.textContent = w.naam + (dicht ? ' · dicht' : druk ? ' · drukte, +' + (k[w.id] - w.min) + ' min' : '');
          el('rect', { x: mx - 9, y: my - 9, width: 18, height: 18, rx: w.kunstwerk === 'tunnel' ? 9 : 4 }, g);
          if (dicht) el('path', { d: 'M' + (mx - 4.5) + ' ' + (my - 4.5) + 'l9 9m0 -9l-9 9', 'class': 'x' }, g);
        }
      });
      Object.keys(net.plaatsen).forEach(function (id) {
        var p = net.plaatsen[id], m = res.tijd[id];
        var st = id === net.start ? 'home' : R.status(m, werk);
        var g = el('g', { 'class': 'town ' + st + (id === gekozen ? ' sel' : '') }, gP);
        el('title', {}, g).textContent = p.naam + ': ' + minTekst(m);
        if (id === net.start) el('circle', { cx: p.x, cy: p.y, r: 7, 'class': 'pulse' }, g);
        if (id === gekozen) el('circle', { cx: p.x, cy: p.y, r: 14, 'class': 'ring-sel' }, g);
        el('circle', { cx: p.x, cy: p.y, r: id === net.start ? 9 : 7 }, g);
        var L = p.label === 'boven' ? [0, -14, 'middle', 0, 24] : p.label === 'onder' ? [0, 26, 'middle', 0, -12] : p.label === 'links' ? [-11, -3, 'end', -11, 12] : [11, -3, 'start', 11, 12];
        var lbl = el('text', { x: p.x + L[0], y: p.y + L[1], 'text-anchor': L[2] }, g);
        lbl.textContent = (p.naam === 'Hendrik-Ido-Ambacht' ? 'H.I. Ambacht' : p.naam === 'Hardinxveld-Giessendam' ? 'Hardinxveld' : p.naam);
        if (id !== net.start) {
          var mt = el('text', { x: p.x + L[3], y: p.y + L[4], 'class': 'min', 'text-anchor': L[2] }, g);
          mt.textContent = m === Infinity ? '—' : m + "'";
        }
      });
      mapDate.textContent = (d === vandaag ? 'Vandaag' : R.datumTekst(d)) +
        (actief.length ? ' · ' + actief.map(function (w) { return w.naam; }).join(', ') : ' · geen afsluitingen');
      slider.value = Math.max(0, Math.min(+slider.max, d - vandaag));
      // mobiel: kaart horizontaal centreren op gekozen plaats (of Dordrecht)
      var sc = svg.parentNode, focus = net.plaatsen[gekozen || net.start];
      if (sc.scrollWidth > sc.clientWidth) {
        var vb = svg.viewBox.baseVal;
        sc.scrollLeft = (focus.x - vb.x) / vb.width * sc.scrollWidth - sc.clientWidth / 2;
      }
    }

    slider.addEventListener('input', function () { if (net) teken(vandaag + (+slider.value)); });

    function tekenWerk() {
      var ul = document.getElementById('works');
      var lijst = R.lijst(werk).slice().sort(function (a, b) {
        return (a.van ? R.dag(a.van) : 1e9) - (b.van ? R.dag(b.van) : 1e9);
      });
      ul.innerHTML = '';
      lijst.forEach(function (w) {
        var heeft = w.van && w.tot, s, cls;
        if (!heeft) { s = 'Aangekondigd'; cls = 'later'; }
        else if (R.dag(w.tot) < vandaag) { if (R.dag(w.tot) < vandaag - 30) return; s = 'Afgerond'; cls = 'klaar'; }
        else if (R.dag(w.van) <= vandaag) { s = 'Nu'; cls = 'nu'; }
        else { s = 'Gepland'; cls = 'gepland'; }
        var li = document.createElement('li');
        li.innerHTML = '<span class="chip ' + cls + '">' + s + '</span><div><strong>' + esc(w.naam) + '</strong>' +
          '<span class="when">' + (heeft ? R.datumTekst(R.dag(w.van)) + ' – ' + R.datumTekst(R.dag(w.tot)) : esc(w.periode || 'Datum volgt')) + '</span>' +
          '<p>' + esc(w.omschrijving || '') + ' <a href="' + esc(w.bron) + '" target="_blank" rel="noopener">Meer info</a></p></div>';
        if (heeft) li.addEventListener('click', function (e) { if (e.target.tagName !== 'A') { teken(Math.max(vandaag, R.dag(w.van))); } });
        ul.appendChild(li);
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!net) return;
      out.hidden = false;
      var d = R.dag(due.value);
      var id = R.zoekPlaats(net, town.value);
      if (isNaN(d)) { out.className = 'result maybe'; out.textContent = 'Vul je uitgerekende datum in.'; return; }
      if (d < vandaag - 30 || d > vandaag + 400) { out.className = 'result maybe'; out.textContent = 'Controleer de datum: die lijkt niet te kloppen.'; return; }
      if (!id) {
        gekozen = null;
        out.className = 'result maybe';
        out.textContent = town.value.trim()
          ? 'Ik ken ' + town.value.trim() + ' (nog) niet in mijn overzicht. Twijfel je? Neem gerust contact op, dan kijk ik met je mee.'
          : 'Vul je woonplaats in.';
        return;
      }
      gekozen = id;
      var r = R.beoordeel(net, werk, id, due.value);
      var typed = town.value.trim();
      var naam = R.norm(typed) === R.norm(net.plaatsen[id].naam) || typed.length < 4 ? net.plaatsen[id].naam : typed.charAt(0).toUpperCase() + typed.slice(1);
      var kop = { ja: 'Ja! Ik kom graag bij je kramen.', krap: 'Dat lukt, maar het is krap.', nee: 'Helaas, dat wordt te ver.' }[r.status];
      var uitleg;
      if (r.status === 'nee' && r.normaal <= (werk.maxMinuten || 30)) {
        uitleg = 'Normaal rijd ik in ' + r.normaal + ' minuten naar ' + esc(naam) + ', maar door werkzaamheden loopt dat in jouw kraamperiode op tot ' + minTekst(r.slechtste) + '. Neem gerust contact op: soms is er toch een mogelijkheid.';
      } else if (r.status === 'nee') {
        uitleg = esc(naam) + ' ligt buiten mijn werkgebied (' + minTekst(r.slechtste) + ' rijden).';
      } else if (r.slechtste > r.normaal) {
        uitleg = 'Reistijd naar ' + esc(naam) + ': normaal ' + r.normaal + ' min, in jouw kraamperiode maximaal ' + r.slechtste + ' min door werkzaamheden.';
      } else {
        uitleg = 'Reistijd naar ' + esc(naam) + ': ongeveer ' + r.normaal + ' minuten.' + (r.status === 'krap' ? ' Laten we het even bespreken.' : '');
      }
      var hinder = r.werkzaamheden.length
        ? '<ul>' + r.werkzaamheden.map(function (w) { return '<li>' + esc(w.naam) + ': ' + R.datumTekst(R.dag(w.van)) + ' – ' + R.datumTekst(R.dag(w.tot)) + '</li>'; }).join('') + '</ul>'
        : '';
      out.className = 'result ' + r.status;
      out.innerHTML = '<strong>' + kop + '</strong><p>' + uitleg + '</p>' +
        '<p class="period">Jouw kraamperiode (globaal): ' + R.datumTekst(r.van) + ' – ' + R.datumTekst(r.tot) + '</p>' + hinder;
      teken(r.slechtste > r.normaal ? Math.max(vandaag, r.slechtsteDag) : Math.max(vandaag, R.dag(due.value)));
    });
  }
})();
