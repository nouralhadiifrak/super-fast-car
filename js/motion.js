/*
 * SUPER FAST CAR — animations du site public (GSAP + ScrollTrigger + Lenis, dans js/vendor/)
 *  2. Héros : titre ligne par ligne, chiffres qui comptent, léger zoom de la photo, parallaxe au défilement.
 *  3. Défilement fluide sur ordinateur (Lenis) et barre de progression rouge en haut.
 *  4. Titres de section : les mots montent un à un. Sections et cartes : apparitions en cascade.
 *  5. « Réserver » sur une voiture : sa photo s'envole jusqu'au résumé du formulaire.
 * Rien ne bouge si le visiteur a demandé de réduire les animations, ou si les bibliothèques manquent.
 */
(function () {
  'use strict';
  var html = document.documentElement;
  var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  clearTimeout(window.__gsSafety);
  if (!gsap || !ScrollTrigger || reduce) { html.classList.remove('gs-pre'); return; }
  gsap.registerPlugin(ScrollTrigger);
  html.classList.add('gs');

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var desktop = matchMedia('(pointer: fine) and (min-width: 900px)').matches;
  var wide = matchMedia('(min-width: 641px)').matches;

  /* ---------- 3. défilement fluide (ordinateur) + barre de progression ---------- */
  var lenis = null;
  if (desktop && window.Lenis) {
    html.style.scrollBehavior = 'auto';
    lenis = new window.Lenis({ duration: 1.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || e.defaultPrevented || a.classList.contains('js-reserve')) return;
      var id = a.getAttribute('href');
      var target = id.length > 1 && document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(id === '#home' ? 0 : target, { offset: -navH() });
      history.pushState(null, '', id);
    });
  }
  function navH() { var n = $('#nav'); return n ? n.offsetHeight : 0; }
  var bar = document.createElement('div'); bar.className = 'scroll-bar'; document.body.appendChild(bar);
  gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });

  /* ---------- 2. héros ---------- */
  var hero = $('.hero'), heroCar = $('.hero-car');
  var heroParts = $$('.hero-kicker, .hero .lead, .hero-ctas, .hero-stats');
  var heroLines = $$('.hero h1 .l1, .hero h1 .l2');
  gsap.set(heroParts, { opacity: 0, y: 26 });
  gsap.set(heroLines, { opacity: 0, yPercent: 60, rotate: 2 });
  gsap.set('.hero h1', { opacity: 1, y: 0 });
  html.classList.remove('gs-pre');
  function countUp(el, delay) {
    var node = Array.prototype.find.call(el.childNodes, function (n) { return n.nodeType === 3 && /\d/.test(n.textContent); });
    if (!node) return;
    var m = /^(\D*)(\d+)(.*)$/.exec(node.textContent); if (!m) return;
    var to = +m[2], o = { v: 0 };
    node.textContent = m[1] + '0' + m[3];
    gsap.to(o, { v: to, duration: 1.4, delay: delay || 0, ease: 'power2.out', onUpdate: function () { node.textContent = m[1] + Math.round(o.v) + m[3]; } });
  }
  function playHero() {
    var tl = gsap.timeline();
    if (heroCar && wide) tl.fromTo(heroCar, { scale: 1.08 }, { scale: 1, duration: 2.4, ease: 'power2.out' }, 0);
    tl.to('.hero-kicker', { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out' }, 0.05)
      .to(heroLines, { opacity: 1, yPercent: 0, rotate: 0, duration: 1, ease: 'power4.out', stagger: 0.12 }, 0.15)
      .to('.hero .lead', { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out' }, 0.45)
      .to('.hero-ctas', { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out' }, 0.55)
      .to('.hero-stats', { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out', onStart: function () { $$('.hero-stats b').forEach(function (b, i) { countUp(b, i * 0.08); }); } }, 0.65)
      .add(function () { gsap.set(heroParts.concat(heroLines), { clearProps: 'transform' }); });
    if (desktop && hero) {
      if (heroCar) gsap.to(heroCar, { yPercent: 14, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.hero-copy', { y: -70, opacity: 0.15, ease: 'none', scrollTrigger: { trigger: hero, start: '30% top', end: 'bottom top', scrub: true } });
    }
  }

  /* ---------- 4. titres mot par mot ---------- */
  function splitWords(el) {
    if (el.getAttribute('data-split')) return [];
    var words = [], frag = document.createDocumentFragment();
    function wrap(content) {
      var w = document.createElement('span'); w.className = 'tw';
      var i = document.createElement('span'); i.className = 'tw__i';
      if (typeof content === 'string') i.textContent = content; else i.appendChild(content);
      w.appendChild(i); frag.appendChild(w); words.push(i);
    }
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) n.textContent.split(/([ \t\n\r]+)/).forEach(function (p) {
        if (!p) return;
        if (/^[ \t\n\r]+$/.test(p)) frag.appendChild(document.createTextNode(' ')); else wrap(p);
      });
      else if (n.nodeType === 1 && n.tagName !== 'BR') wrap(n);
      else frag.appendChild(n);
    });
    el.textContent = ''; el.appendChild(frag); el.setAttribute('data-split', '1');
    return words;
  }
  $$('.section-head .h-display, .visit-info .h-display').forEach(function (el) {
    var words = splitWords(el);
    if (!words.length) return;
    gsap.set(words, { yPercent: 115, rotate: 3, opacity: 0 });
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true,
      onEnter: function () { gsap.to(words, { yPercent: 0, rotate: 0, opacity: 1, duration: 0.95, ease: 'power3.out', stagger: 0.07, delay: 0.1 }); } });
  });

  /* ---------- 4. apparitions en cascade ---------- */
  function batchReveal(items, from) {
    items = items.filter(function (el) { return !el.closest('.hero') && !el._gs; });
    if (!items.length) return;
    items.forEach(function (el) { el._gs = 1; el.classList.add('gs-hold'); });
    gsap.set(items, from);
    ScrollTrigger.batch(items, { start: 'top 90%', once: true,
      onEnter: function (b) {
        gsap.to(b, { opacity: 1, y: 0, scale: 1, duration: 0.85, ease: 'power3.out', stagger: 0.09, overwrite: true,
          onComplete: function () { b.forEach(function (el) { el.classList.remove('gs-hold'); gsap.set(el, { clearProps: 'transform' }); }); } });
      } });
  }
  batchReveal($$('.reveal:not(.car):not(.cond):not(.trust-item)'), { opacity: 0, y: 30 });
  batchReveal($$('.trust-item'), { opacity: 0, y: 22 });
  batchReveal($$('.cond'), { opacity: 0, y: 40, scale: 0.96 });
  function cardReveal() { if (wide) batchReveal($$('#fleetGrid .car'), { opacity: 0, y: 50 }); }
  cardReveal();
  // les numéros des conditions (21+, 2+…) comptent quand ils arrivent
  $$('.cond-num').forEach(function (el) {
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: function () { countUp(el, 0.2); } });
  });
  // la flotte est redessinée (changement de langue) : les nouvelles cartes restent visibles
  var grid = $('#fleetGrid');
  if (grid) new MutationObserver(function () { $$('#fleetGrid .car').forEach(function (c) { c._gs = 1; }); ScrollTrigger.refresh(); }).observe(grid, { childList: true });
  // filtres : les voitures affichées arrivent en cascade
  var filters = $('#filters');
  if (filters) filters.addEventListener('click', function (e) {
    if (!e.target.closest('.chip')) return;
    setTimeout(function () {
      var shown = $$('#fleetGrid .car:not(.hide)');
      gsap.fromTo(shown, { opacity: 0, y: 24, scale: 0.98 }, { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: 'power3.out', stagger: 0.06, overwrite: true, clearProps: 'transform' });
      ScrollTrigger.refresh();
    }, 0);
  });
  // filet de sécurité : après un saut (lien, touche Fin, retour), ce qui est à l'écran apparaît
  function revealVisible() {
    var late = $$('.gs-hold').filter(function (el) { var r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 && +getComputedStyle(el).opacity < 0.5; });
    if (late.length) gsap.to(late, { opacity: 1, y: 0, scale: 1, duration: 0.5, stagger: 0.04, overwrite: true, onComplete: function () { late.forEach(function (el) { el.classList.remove('gs-hold'); gsap.set(el, { clearProps: 'transform' }); }); } });
  }
  ScrollTrigger.addEventListener('scrollEnd', revealVisible);
  document.addEventListener('focusin', function (e) {
    var it = e.target.closest && e.target.closest('.gs-hold');
    if (it) gsap.to(it, { opacity: 1, y: 0, scale: 1, duration: 0.3, overwrite: true });
  });

  /* ---------- 5. « Réserver » : la photo vole jusqu'au formulaire ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.js-reserve');
    if (!a) return;
    e.preventDefault();
    var card = a.closest('.car'), img = card && $('.car-stage img', card), sum = $('#sumImg'), form = $('#reservation');
    if (!form) return;
    var formTop = form.getBoundingClientRect().top + scrollY - navH();
    var sumEl = $('#summary'), y = formTop;
    if (sumEl) { var sb = sumEl.getBoundingClientRect().bottom + scrollY; var pad = wide ? 24 : 96; if (sb - y > innerHeight - pad) y = sb - innerHeight + pad; }
    if (lenis) lenis.scrollTo(y, { duration: 1.1 }); else window.scrollTo({ top: y, behavior: 'smooth' });
    history.replaceState(null, '', '#reservation');
    if (!img || !sum) return;
    var from = img.getBoundingClientRect();
    var fly = document.createElement('div'); fly.className = 'fly-car';
    fly.style.backgroundImage = 'url("' + (img.currentSrc || img.src) + '")';
    document.body.appendChild(fly);
    sum.style.opacity = '0';
    var o = { p: 0 };
    gsap.to(o, { p: 1, duration: 1.15, ease: 'power3.inOut',
      onUpdate: function () {
        var t = sum.getBoundingClientRect(), p = o.p;
        fly.style.left = from.left + (t.left - from.left) * p + 'px';
        fly.style.top = from.top + (t.top - from.top) * p + 'px';
        fly.style.width = from.width + (t.width - from.width) * p + 'px';
        fly.style.height = from.height + (t.height - from.height) * p + 'px';
        fly.style.borderRadius = 10 * p + 'px';
      },
      onComplete: function () {
        sum.style.opacity = '';
        gsap.fromTo('#summary', { boxShadow: '0 0 0 0 rgba(225,38,45,.7)' }, { boxShadow: '0 0 0 14px rgba(225,38,45,0)', duration: 0.9, ease: 'power2.out', clearProps: 'boxShadow' });
        gsap.to(fly, { opacity: 0, duration: 0.25, onComplete: function () { fly.remove(); } });
      } });
  });

  /* ---------- départ ---------- */
  playHero();
  addEventListener('load', function () { ScrollTrigger.refresh(); setTimeout(revealVisible, 300); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  window.SFCMotion = { lenis: lenis };
})();
