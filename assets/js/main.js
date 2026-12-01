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

  // Werkgebied: towns on the map + woonplaats-check
  // x,y in SVG units (Dordrecht = 300,260; 7px ≈ 1 km); lx,ly,a = label position/anchor
  var TOWNS = [
    ['Zwijndrecht', 279, 257, 272, 262, 'end'],
    ['Papendrecht', 321, 246, 328, 242, 'start'],
    ['Alblasserdam', 321, 225, 328, 222, 'start'],
    ['Sliedrecht', 363, 253, 370, 266, 'start'],
    ['Gorinchem', 447, 253, 454, 257, 'start'],
    ['Hendrik-Ido-Ambacht', 272, 239, 265, 236, 'end'],
    ['Ridderkerk', 258, 218, 251, 214, 'end'],
    ['Barendrecht', 237, 239, 230, 248, 'end'],
    ['Schiedam', 160, 190, 153, 194, 'end'],
    ['Hoeksche Waard', 202, 288, 195, 292, 'end'],
    ['Moerdijk', 251, 344, 244, 348, 'end'],
    ['Drimmelen', 328, 358, 335, 362, 'start'],
    ['Zevenbergen', 258, 393, 251, 397, 'end'],
    ['Etten-Leur', 286, 428, 279, 440, 'end'],
    ['Breda', 342, 435, 349, 439, 'start']
  ];
  var EXTRA = ['dordrecht', 'oud-beijerland', 'puttershoek', 'maasdam', 'mijnsheerenland', 'strijen', 'numansdorp',
    "s-gravendeel", 'heinenoord', 'westmaas', 'klaaswaal', 'zuid-beijerland', 'piershil', 'goudswaard',
    'h.i. ambacht', 'hia', 'rijsoord', 'bolnes', 'heerjansdam', 'kinderdijk', 'nieuw-lekkerland', 'hardinxveld-giessendam',
    'willemstad', 'klundert', 'fijnaart', 'lage zwaluwe', 'hooge zwaluwe', 'made', 'terheijden', 'wagenberg', 'teteringen'];
  var norm = function (s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’]/g, '').replace(/\s+/g, ' ').trim(); };

  var svgNS = 'http://www.w3.org/2000/svg';
  var group = document.getElementById('map-towns');
  var list = document.getElementById('towns');
  var nodes = {};
  if (group && list) {
    TOWNS.forEach(function (t) {
      var g = document.createElementNS(svgNS, 'g'); g.setAttribute('class', 'town');
      var c = document.createElementNS(svgNS, 'circle'); c.setAttribute('cx', t[1]); c.setAttribute('cy', t[2]); c.setAttribute('r', 5);
      var tx = document.createElementNS(svgNS, 'text'); tx.setAttribute('x', t[3]); tx.setAttribute('y', t[4]); tx.setAttribute('text-anchor', t[5]);
      tx.textContent = t[0] === 'Hendrik-Ido-Ambacht' ? 'H.I. Ambacht' : t[0];
      g.appendChild(c); g.appendChild(tx); group.appendChild(g);
      nodes[norm(t[0])] = g;
      var li = document.createElement('li'); li.textContent = t[0]; list.appendChild(li);
    });
  }

  var input = document.getElementById('town-input');
  var out = document.getElementById('town-result');
  if (input && out) {
    var known = TOWNS.map(function (t) { return norm(t[0]); }).concat(EXTRA.map(norm));
    input.addEventListener('input', function () {
      var v = norm(input.value);
      Object.keys(nodes).forEach(function (k) { nodes[k].classList.toggle('hit', v.length > 2 && k.indexOf(v) === 0); });
      out.className = 'check-result';
      if (v.length < 3) { out.textContent = ''; return; }
      var hit = known.some(function (k) { return k === v || (v.length > 3 && k.indexOf(v) === 0); });
      if (hit) { out.textContent = 'Ja! Daar kom ik graag kramen.'; out.classList.add('yes'); }
      else { out.textContent = 'Twijfel je? Woon je binnen 30 km van Dordrecht, neem dan even contact op.'; out.classList.add('maybe'); }
    });
  }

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
})();
