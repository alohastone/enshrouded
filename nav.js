/* Mitscrollende Navigationsleiste für alle Unterseiten.
   Neue Seite? Einfach in PAGES eintragen (children = Dropdown). */
(function () {
  var PAGES = [
    { href: 'index.html', label: '🏠 Übersicht' },
    { href: 'juwelen.html', label: 'Juwelen' },
    { href: 'angeln.html', label: 'Angeln' },
    { href: 'builds.html', label: 'Builds' },
    { href: 'essen.html', label: 'Buff-Food' },
    { href: 'checklisten.html', label: 'Checklisten', children: [
      { href: 'checklisten.html', label: 'Alle Checklisten' },
      { href: 'bausteine.html', label: 'Baublöcke' },
      { href: 'terrain.html', label: 'Terrainmaterialien' }
    ] }
  ];
  var cur = location.pathname.split('/').pop() || 'index.html';
  if (cur === 'index.html') return;

  function isActive(p) {
    return p.href === cur || (p.children || []).some(function (c) { return c.href === cur; });
  }
  function esc(s) { return s.replace(/&/g, '&amp;'); }

  var items = PAGES.map(function (p) {
    var a = isActive(p) ? ' class="active" aria-current="page"' : '';
    if (!p.children) return '<li><a' + a + ' href="' + p.href + '">' + esc(p.label) + '</a></li>';
    var sub = p.children.map(function (c) {
      return '<li><a' + (c.href === cur ? ' class="active"' : '') + ' href="' + c.href + '">' + esc(c.label) + '</a></li>';
    }).join('');
    return '<li class="has-sub"><a' + a + ' href="' + p.href + '">' + esc(p.label) + '</a>' +
      '<button type="button" class="sub-toggle" aria-label="Untermenü ' + p.label + '" aria-expanded="false">▾</button>' +
      '<ul class="sub">' + sub + '</ul></li>';
  }).join('');

  var nav = document.createElement('nav');
  nav.className = 'sitenav';
  nav.setAttribute('aria-label', 'Seitennavigation');
  nav.innerHTML = '<div class="sitenav-in"><button type="button" class="menu-toggle" aria-expanded="false" aria-label="Menü">☰ Menü</button>' +
    '<ul class="sitenav-list">' + items + '</ul></div>';
  var wrap = document.querySelector('.wrap') || document.body;
  var head = wrap.querySelector('header');
  var sentinel = document.createElement('div');
  sentinel.className = 'sitenav-sentinel';
  if (head) { head.after(sentinel); sentinel.after(nav); }
  else { wrap.insertBefore(nav, wrap.firstChild); wrap.insertBefore(sentinel, nav); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      nav.classList.toggle('stuck', !en[0].isIntersecting);
    }).observe(sentinel);
  }

  // Höhe der Leiste als CSS-Variable, damit andere mitscrollende Elemente (Checklisten-Werkzeugleiste) darunter haften
  function setH() { document.documentElement.style.setProperty('--nav-h', nav.offsetHeight + 'px'); }
  setH();
  if ('ResizeObserver' in window) new ResizeObserver(setH).observe(nav);
  else window.addEventListener('resize', setH);

  var menuBtn = nav.querySelector('.menu-toggle');
  menuBtn.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  nav.querySelectorAll('.sub-toggle').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var li = b.parentNode, open = !li.classList.contains('open');
      nav.querySelectorAll('.has-sub.open').forEach(function (o) { o.classList.remove('open'); });
      li.classList.toggle('open', open);
      b.setAttribute('aria-expanded', open);
    });
  });
  document.addEventListener('click', function (e) {
    if (!nav.contains(e.target)) {
      nav.classList.remove('open');
      nav.querySelectorAll('.has-sub.open').forEach(function (o) { o.classList.remove('open'); });
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      nav.classList.remove('open');
      nav.querySelectorAll('.has-sub.open').forEach(function (o) { o.classList.remove('open'); });
    }
  });
})();
