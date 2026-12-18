/*! theinvisibleengineer.github.io · site.js
 * Progressive enhancement: the page is complete and readable without this file.
 * - Ambient effects (twinkles, grid light) are slow and animate only opacity and transform.
 * - Event effects run once per trigger, then return to rest.
 * - No layout reads during start-up; timers stop while they have nothing to do.
 * - Everything is off with prefers-reduced-motion.
 * No cookies, no tracking, no network requests.
 */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var mq = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
  var reducedMotion = !window.matchMedia || mq('(prefers-reduced-motion: reduce)');
  var finePointer = mq('(hover: hover) and (pointer: fine)');
  var canAnimate = typeof Element.prototype.animate === 'function';
  var canObserve = 'IntersectionObserver' in window;

  /* Each feature is isolated: if one throws, it is switched off and the rest keeps working. */
  function enhance(name, fn, undo) {
    try { fn(); } catch (err) {
      if (undo) { try { undo(); } catch (e) { /* best effort */ } }
      if (window.console && console.warn) console.warn('[site] ' + name + ' disabled:', err);
    }
  }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function layer(cls) {
    var d = doc.createElement('div');
    d.className = cls;
    d.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(d);
    return d;
  }
  /* Per-element state without expando properties */
  var state = new WeakMap();
  function stateOf(el) { var s = state.get(el); if (!s) { s = {}; state.set(el, s); } return s; }
  /* Allow an effect at most once per `ms` for an element */
  function cooled(el, ms) {
    var s = stateOf(el), now = Date.now();
    if (s.coolUntil && now < s.coolUntil) return false;
    s.coolUntil = now + ms;
    return true;
  }
  /* Restart a one-shot CSS state class and remove it after `ms` */
  function replay(el, cls, ms) {
    var s = stateOf(el);
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    clearTimeout(s.replay);
    s.replay = setTimeout(function () { el.classList.remove(cls); }, ms);
  }
  /* Run `fn` at most once per animation frame */
  function perFrame(fn) {
    var queued = false;
    return function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; fn(); });
    };
  }

  /* ---------- Language choice (stored in this browser only) ---------- */
  enhance('language', function () {
    $$('.langsw a[data-lang]').forEach(function (a) {
      a.addEventListener('click', function () {
        try { localStorage.setItem('lang', a.getAttribute('data-lang')); } catch (e) { /* storage unavailable: the link still works */ }
      });
    });
  });

  /* ---------- Hero visibility: pauses hero animations off-screen (.still) ---------- */
  var hero = doc.querySelector('header.hero');
  var heroListeners = [];
  enhance('hero-visibility', function () {
    if (!hero || !canObserve) return;
    new IntersectionObserver(function (entries) {
      var visible = entries[0].isIntersecting;
      hero.classList.toggle('still', !visible);
      heroListeners.forEach(function (fn) { fn(visible); });
    }).observe(hero);
  });

  if (reducedMotion || !canAnimate || !canObserve) return;

  var main = doc.querySelector('main');
  var sections = $$('main section+section');
  var fixedLayer = layer('twinkles');   /* viewport coordinates */
  var flowLayer = layer('pollen');      /* document coordinates, clipped to the page */

  /* ---------- Section dividers: one-time reveal fallback (scroll-driven where supported, see CSS) ---------- */
  enhance('dividers', function () {
    root.classList.add('grow');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('seen'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -18% 0px' });
    sections.forEach(function (s) { io.observe(s); });
  }, function () { root.classList.remove('grow'); });

  /* ---------- Stardust: pointer trail and tap burst in empty space, margin specks while scrolling, occasional falling star ---------- */
  enhance('stardust', function () {
    var dust = layer('dust');
    var quiet = 'p,li,h1,h2,h3,a,figcaption,blockquote,nav';   /* no particles over text or links */
    var specks = [], n = 0, i;
    for (i = 0; i < 18; i++) specks.push(dust.appendChild(doc.createElement('span')));
    function speck(x, y, tx, ty, o, d) {
      var s = specks[n++ % specks.length], z = rnd(1.4, 3.2);
      s.getAnimations().forEach(function (a) { a.cancel(); });
      s.style.width = s.style.height = z + 'px';
      s.animate([{ transform: 'translate(' + x + 'px,' + y + 'px) scale(1)', opacity: o },
                 { transform: 'translate(' + tx + 'px,' + ty + 'px) scale(.35)', opacity: 0 }],
                { duration: d, easing: 'ease-out', fill: 'forwards' });
    }
    /* falling star: random shape (s1–s3), length, angle, distance and duration */
    var stars = [], sn = 0;
    for (i = 0; i < 3; i++) stars.push(dust.appendChild(doc.createElement('i')));
    function fallingStar(x, y) {
      var q = stars[sn++ % stars.length], dir = x < innerWidth / 2 ? 1 : -1;
      var ang = rnd(16, 42), rad = ang * Math.PI / 180, dist = rnd(150, 320), dur = rnd(2300, 4500), peak = rnd(.32, .6);
      var rot = dir > 0 ? ang : 180 - ang, dx = dir * Math.cos(rad) * dist, dy = Math.sin(rad) * dist;
      var at = function (f, s) { return 'translate(' + (x + dx * f) + 'px,' + (y + dy * f) + 'px) rotate(' + rot + 'deg) scaleX(' + s + ')'; };
      q.getAnimations().forEach(function (a) { a.cancel(); });
      q.className = ['s1', 's2', 's3'][Math.floor(Math.random() * 3)];
      q.style.setProperty('--l', rnd(36, 94) + 'px');
      q.animate([{ transform: at(0, .15), opacity: 0 }, { transform: at(.25, 1), opacity: peak, offset: .3 },
                 { transform: at(.7, .85), opacity: peak * .8, offset: .7 }, { transform: at(1, .3), opacity: 0 }],
                { duration: dur, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'forwards' });
    }
    var lastPointer = 'mouse', lx = -99, ly = -99;
    addEventListener('pointerdown', function (e) { lastPointer = e.pointerType || 'mouse'; }, { passive: true });
    if (finePointer) {
      addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var dx = e.clientX - lx, dy = e.clientY - ly;
        if (dx * dx + dy * dy < 1024) return;            /* one speck per 32px of movement */
        lx = e.clientX; ly = e.clientY;
        if (e.target && e.target.closest && e.target.closest(quiet)) return;
        speck(lx, ly, lx + rnd(-7, 7), ly + rnd(12, 26), .5, rnd(900, 1400));
      }, { passive: true });
    }
    var travelled = 0, lastY = null;
    addEventListener('scroll', perFrame(function () {
      if (!main) return;
      var y = scrollY, dy = lastY === null ? 0 : y - lastY;
      lastY = y; travelled += Math.abs(dy);
      var r = main.getBoundingClientRect(), W = root.clientWidth, H = innerHeight;
      var L = Math.max(r.left, 14), R = Math.max(W - r.right, 14), k = 0;
      while (travelled > 110 && k < 3) {                 /* one speck per 110px scrolled, at most 3 per frame */
        travelled -= 110; k++;
        var left = Math.random() < L / (L + R), x = left ? Math.random() * (L - 6) : W - Math.random() * (R - 6), sy = Math.random() * H;
        if (Math.random() < .07) fallingStar(x, Math.min(sy, H * .55));
        else speck(x, sy, x + rnd(-5, 5), sy - (dy > 0 ? 1 : -1) * rnd(30, 60), .55, rnd(1100, 1600));
      }
      if (travelled > 330) travelled = 0;
    }), { passive: true });
    addEventListener('click', function (e) {
      if (lastPointer === 'mouse') return;
      if (e.target && e.target.closest && e.target.closest(quiet)) return;
      for (var k = 0; k < 7; k++) {
        var a = Math.random() * Math.PI * 2, r = rnd(14, 36);
        speck(e.clientX, e.clientY, e.clientX + Math.cos(a) * r, e.clientY + Math.sin(a) * r + 10, .65, rnd(900, 1500));
      }
    }, { passive: true });
  });

  /* ---------- Lettering and block reveal ---------- */
  enhance('lettering', function () {
    var heads = $$('main h2, .motto p');
    root.classList.add('wave');
    var MIRROR = { l: 'r', r: 'l', c: 'e', e: 'c' };
    heads.forEach(function (h) {
      var slow = h.matches('.motto p'), step = rnd(20, 32);
      /* motto: each line starts from left, right, centre or both ends; the second line mirrors the first */
      var pattern = 'lrce'.charAt(Math.floor(Math.random() * 4));
      var nodes = Array.prototype.filter.call(h.childNodes, function (nd) { return nd.nodeType === 3 && nd.textContent.trim(); });
      nodes.forEach(function (nd, line) {
        var art = doc.createElement('span'), cells = [];
        art.className = 'tw-t';
        art.setAttribute('aria-hidden', 'true');
        nd.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            var sp = doc.createElement('span'); sp.className = 'tw-s'; art.appendChild(sp); cells.push(null); return;
          }
          var w = doc.createElement('span'); w.className = 'tw-w';
          for (var i = 0; i < part.length; i++) {
            var c = doc.createElement('span'); c.className = 'tw-c'; c.setAttribute('data-c', part[i]);
            w.appendChild(c); cells.push(c);
          }
          art.appendChild(w);
        });
        var len = cells.length, mid = (len - 1) / 2, p = line % 2 ? MIRROR[pattern] : pattern;
        cells.forEach(function (c, i) {
          if (!c) return;
          var d;
          if (!slow) d = i * step;
          else {
            var centred = p === 'c' || p === 'e';
            var pos = p === 'l' ? i : p === 'r' ? len - 1 - i : p === 'c' ? Math.abs(i - mid) : mid - Math.abs(i - mid);
            var max = centred ? mid : len - 1;
            d = line * 1500 + (max ? pos / max : 0) * (centred ? 1300 : 1900);
          }
          c.style.setProperty('--dl', Math.round(d) + 'ms');
        });
        /* keep the original text for assistive technology, copying and indexing */
        var text = doc.createElement('span'); text.className = 'sr-only'; text.textContent = nd.textContent;
        nd.parentNode.insertBefore(text, nd);
        nd.parentNode.replaceChild(art, nd);
      });
      if (slow) h.classList.add('slow');
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { io.unobserve(en.target); en.target.classList.add('waved'); }
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    heads.forEach(function (h) { io.observe(h); });

    /* block reveal: outermost text blocks only; blocks that enter together are staggered top to bottom */
    $$('main section p, main section li, main section blockquote, main section figure, main section .card').forEach(function (el) {
      var outer = el.parentNode && el.parentNode.closest && el.parentNode.closest('li,blockquote,.card,figure');
      if (!el.closest('.motto') && !outer) el.classList.add('rise');
    });
    var io2 = new IntersectionObserver(function (entries) {
      var arriving = entries.filter(function (en) { return en.isIntersecting; })
        .sort(function (a, b) { return a.boundingClientRect.top - b.boundingClientRect.top; })
        .map(function (en) { return en.target; });
      arriving.forEach(function (el, i) {
        var delay = Math.min(i * 110, 660);
        io2.unobserve(el);
        el.style.transitionDelay = delay + 'ms';
        el.classList.add('risen');
        setTimeout(function () { el.classList.add('rested'); el.style.transitionDelay = ''; }, 2600 + delay);
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    $$('.rise').forEach(function (el) { io2.observe(el); });
  }, function () { root.classList.remove('wave'); });

  /* ---------- Grid light: occasional faint drops in the side margins; runs only on wide, visible pages ---------- */
  enhance('grid-light', function () {
    if (!main) return;
    var rain = layer('rain'), live = 0, timer = 0, colours = ['--rose', '--sage-s', '--fly'];
    function drop() {
      if (live >= 2 || Math.random() >= .35) return;
      var W = root.clientWidth, r = main.getBoundingClientRect(), left = Math.random() < .5;
      var lo = left ? 0 : r.right + 12, hi = left ? r.left - 12 : W - 6;
      if (hi - lo < 44) return;
      var len = 5 + Math.floor(Math.random() * 5), life = 10 + Math.floor(Math.random() * 14);
      var x = Math.floor((lo + Math.random() * (hi - lo)) / 22) * 22 + 9;
      var y = Math.floor((scrollY + Math.random() * innerHeight * .6) / 22) * 22 + 9 - len * 22;
      var d = doc.createElement('i');
      d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.height = len * 22 + 'px';
      d.style.setProperty('--c', 'var(' + colours[Math.floor(Math.random() * 3)] + ')');
      rain.appendChild(d); live++;
      d.animate([{ transform: 'translateY(0)', opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .75 },
                 { transform: 'translateY(' + life * 22 + 'px)', opacity: 0 }],
                { duration: life * 420, easing: 'linear', fill: 'forwards' })
        .onfinish = function () { d.remove(); live--; };
    }
    var wide = window.matchMedia('(min-width: 1100px)');   /* a media query, so start-up reads no layout */
    function update() {
      var run = !doc.hidden && wide.matches;
      if (run && !timer) timer = setInterval(drop, 1000);
      if (!run && timer) { clearInterval(timer); timer = 0; }
    }
    doc.addEventListener('visibilitychange', update);
    if (wide.addEventListener) wide.addEventListener('change', update); else wide.addListener(update);
    update();
  });

  /* ---------- Twinkles: copies of every second twinkle star animate; the originals stay static ---------- */
  enhance('twinkles', function () {
    var sky = doc.querySelector('.sky');
    if (!sky) return;
    var pick = function (sel) { return $$(sel, sky).filter(function (s, i) { return i % 2 === 0; }); };
    var chosen = pick('.tw').concat(pick('.spk'));
    var pairs = chosen.map(function (s) {
      var e = doc.createElement('i');
      e.className = s.classList.contains('spk') ? 'tk sp' : 'tk';
      if (s.dataset.d) e.style.setProperty('--d', s.dataset.d + 's');
      if (s.dataset.dl) e.style.setProperty('--dl', s.dataset.dl + 's');
      return [s, e];
    });
    function place(rects) {
      pairs.forEach(function (p, i) {
        var r = rects[i], z = Math.max(r.width, r.height), e = p[1];
        e.style.left = (r.left + r.width / 2) + 'px';
        e.style.top = (r.top + r.height / 2) + 'px';
        e.style.width = e.style.height = Math.max(z * (e.classList.contains('sp') ? 1 : 2.2), 2) + 'px';
      });
    }
    /* initial positions come from an IntersectionObserver, so start-up forces no layout */
    var rects = new Map();
    var first = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { rects.set(en.target, en.boundingClientRect); });
      if (rects.size < pairs.length) return;
      first.disconnect();
      place(pairs.map(function (p) { return rects.get(p[0]); }));
      pairs.forEach(function (p) { fixedLayer.appendChild(p[1]); p[0].classList.add('copied'); });
      addEventListener('resize', perFrame(function () {
        place(pairs.map(function (p) { return p[0].getBoundingClientRect(); }));
      }), { passive: true });
    });
    pairs.forEach(function (p) { first.observe(p[0]); });
  });

  /* ---------- Event effects: a fully drawn divider sends particles to its title; the hero leaf lights the star tree ---------- */
  var ripple = function () {}, lightTree = null;
  enhance('event-effects', function () {
    var skyStars = $$('.sky circle');

    /* star ripple: glows on nearby sky stars, delayed and dimmed by distance */
    ripple = function (cx, cy) {
      var R = Math.min(380, innerWidth * .45), points = [], frag = doc.createDocumentFragment();
      skyStars.forEach(function (s) {
        var r = s.getBoundingClientRect();
        if (!r.width && !r.height) return;
        var x = r.left + r.width / 2, y = r.top + r.height / 2, d = Math.hypot(x - cx, y - cy);
        if (d <= R && y > -10 && y < innerHeight + 10) points.push([x, y, d]);
      });
      points.forEach(function (q) {
        var g = doc.createElement('i');
        g.className = 'rp'; g.style.left = q[0] + 'px'; g.style.top = q[1] + 'px';
        frag.appendChild(g);
        g.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: .85 * (1 - q[2] / R) + .1, transform: 'scale(1)', offset: .35 },
                   { opacity: 0, transform: 'scale(.7)' }], { duration: 1500, delay: q[2] * 2.4, easing: 'ease-out', fill: 'both' })
          .onfinish = function () { g.remove(); };
      });
      fixedLayer.appendChild(frag);
    };

    /* when the first particle arrives: title highlight, star ripple, staggered card highlight, progress marker glow */
    function arrive(sec, vx, vy) {
      var h = sec.querySelector('h2');
      if (h) h.classList.add('lit');
      ripple(vx, vy);
      $$('.card', sec).slice(0, 8).forEach(function (c, i) {
        setTimeout(function () { replay(c, 'lit', 1100); }, 350 + i * 140);
      });
      replay(root, 'chap', 1000);
    }
    /* particles from the divider's end to the start of the title */
    function particles(sec, index) {
      var h = sec.querySelector('h2');
      if (!h) return;
      var divider = getComputedStyle(sec, '::before'), vw = parseFloat(divider.width) || 120, vh = parseFloat(divider.height) || 34;
      var hr = h.getBoundingClientRect(), title = (h.querySelector('.tw-t') || h).getBoundingClientRect();
      var sx = hr.left + vw - 4, sy = hr.top - 26 - vh / 2;             /* 26px = divider margin-bottom */
      var tx = title.left + Math.min(title.width * .25, 60), ty = title.top + title.height / 2;
      var count = 3 + Math.floor(index / 3), arrived = false;
      for (var k = 0; k < count; k++) {
        var p = doc.createElement('i');
        p.style.left = (sx + scrollX) + 'px'; p.style.top = (sy + scrollY) + 'px';
        flowLayer.appendChild(p);
        var dx = tx - sx + rnd(-30, 30), dy = ty - sy + rnd(-4, 4), bend = rnd(-38, -12);
        p.animate([{ transform: 'translate(0,0) scale(.5)', opacity: 0 },
                   { transform: 'translate(' + dx * .45 + 'px,' + (dy * .45 + bend) + 'px) scale(1)', opacity: .85, offset: .45 },
                   { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.6)', opacity: 0 }],
                  { duration: rnd(1800, 2600), delay: k * 180, easing: 'cubic-bezier(.35,.1,.35,1)', fill: 'both' })
          .onfinish = (function (el) {
            return function () { el.remove(); if (!arrived) { arrived = true; arrive(sec, sx, sy); } };
          })(p);
      }
    }
    /* A divider is complete when its computed clip-path is fully open (scroll-driven or fallback transition).
       That only changes while scrolling, so it is checked on scroll, once shortly after, and on transitionend. */
    var visible = new Set(), done = new WeakSet(), settle = 0;
    function complete(sec) {
      var c = getComputedStyle(sec, '::before').clipPath || 'none';
      var m = c.match(/inset\(([^)]*)\)/);
      if (c === 'none' || !m) return true;
      var v = m[1].trim().split(/\s+/);
      return parseFloat(v.length > 1 ? v[1] : v[0]) <= 1.5;          /* right inset, in % */
    }
    function check() {
      if (doc.hidden) return;
      visible.forEach(function (sec) {
        if (complete(sec)) { done.add(sec); visible.delete(sec); particles(sec, sections.indexOf(sec)); }
      });
    }
    function checkSoon() { clearTimeout(settle); settle = setTimeout(check, 250); }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (done.has(en.target)) return;
        if (en.isIntersecting) visible.add(en.target); else visible.delete(en.target);
      });
      checkSoon();
    }, { rootMargin: '-8% 0px -8% 0px' });
    sections.forEach(function (s) {
      io.observe(s);
      s.addEventListener('transitionend', function (e) { if (e.pseudoElement === '::before') check(); });
    });
    var onScroll = perFrame(function () { check(); checkSoon(); });
    addEventListener('scroll', function () { if (visible.size) onScroll(); }, { passive: true });

    /* Hero: when the leaf pulse reaches the tip, a spark rises and the star tree lights up in seven bands.
       Synchronised to the leaf animation; every other cycle; only while the hero is visible. */
    var tree = doc.querySelector('.treenet'), tip = doc.querySelector('.leafnet .lf-glow.r6');
    if (!hero || !tree || !tip) return;
    var nodes = $$('.cn,.st', tree);
    var ys = nodes.map(function (c) { return +c.getAttribute('cy'); });
    var ymax = Math.max.apply(null, ys), ymin = Math.min.apply(null, ys);
    var lights = doc.createElement('div'), bands = [];
    lights.className = 'treenet treelights';
    lights.setAttribute('aria-hidden', 'true');
    for (var b = 0; b < 7; b++) {
      var band = doc.createElement('b');
      band.style.setProperty('--d', b * 260 + 'ms');
      bands.push(lights.appendChild(band));
    }
    nodes.forEach(function (c, j) {
      var g = doc.createElement('i');
      g.style.left = (+c.getAttribute('cx') / 2.4) + '%';        /* viewBox 240 × 280 */
      g.style.top = (+c.getAttribute('cy') / 2.8) + '%';
      if (c.classList.contains('st')) g.className = 's';
      bands[Math.min(6, Math.floor((ymax - ys[j]) / ((ymax - ymin) || 1) * 7))].appendChild(g);
    });
    tree.parentNode.insertBefore(lights, tree.nextSibling);
    lightTree = function () { replay(lights, 'go', 3400); };
    function drawn(el) { return el.getBoundingClientRect().width > 0 && getComputedStyle(el).display !== 'none'; }
    function spark() {
      var r = tip.getBoundingClientRect(), s = doc.createElement('i');
      s.className = 'rise-spark'; s.style.left = (r.left + r.width / 2) + 'px'; s.style.top = (r.top + r.height / 2) + 'px';
      fixedLayer.appendChild(s);
      s.animate([{ transform: 'translate(0,0) scale(.6)', opacity: 0 }, { transform: 'translate(-6px,-26px) scale(1)', opacity: .9, offset: .3 },
                 { transform: 'translate(-14px,-90px) scale(.4)', opacity: 0 }],
                { duration: 1600, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'both' })
        .onfinish = function () { s.remove(); };
      setTimeout(lightTree, 900);
    }
    var pulse = null, cycle = 0, timer = 0, PERIOD = 10000, PEAK = 300;   /* leaf pulse: 10s cycle, peak at 3% */
    function schedule() {
      clearTimeout(timer);
      if (pulse === null) pulse = (tip.getAnimations && tip.getAnimations()[0]) || false;
      var wait = PERIOD;
      if (pulse && typeof pulse.currentTime === 'number') {
        var phase = ((pulse.currentTime - (pulse.effect.getTiming().delay || 0)) % PERIOD + PERIOD) % PERIOD;
        wait = ((PEAK - phase) + PERIOD) % PERIOD || PERIOD;
      }
      timer = setTimeout(function () {
        if (!doc.hidden && drawn(tree) && drawn(tip) && cycle++ % 2 === 0) spark();
        schedule();
      }, Math.max(wait, 500));
    }
    heroListeners.push(function (visible) {
      if (visible) requestAnimationFrame(schedule); else { clearTimeout(timer); timer = 0; }
    });
  });

  /* ---------- Hover and focus effects: once per trigger, with a cool-down ---------- */
  enhance('interaction', function () {
    /* portrait: ring turns, disk glows, halo, star ripple, leaf brightens, tree lights. A tap does the same on touch screens. */
    var viz = doc.querySelector('.vizier'), leaf = doc.querySelector('.leafnet');
    if (viz) {
      var halo = doc.createElement('span');
      halo.className = 'vz-halo'; halo.setAttribute('aria-hidden', 'true');
      viz.appendChild(halo);
      var meet = function () {
        if (!cooled(viz, 7000)) return;
        replay(viz, 'meet', 2600);
        var r = viz.getBoundingClientRect();
        ripple(r.left + r.width / 2, r.top + r.height / 2);
        if (leaf) replay(leaf, 'answer', 2200);
        if (lightTree) setTimeout(lightTree, 500);
      };
      if (finePointer) viz.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') meet(); });
      viz.addEventListener('click', meet);
    }
    if (finePointer) {
      /* title: highlight spreads from the pointer position; its divider is tinted */
      $$('main h2').forEach(function (h) {
        var sec = h.closest('section');
        h.addEventListener('pointerenter', function (e) {
          if (e.pointerType !== 'mouse' || !cooled(h, 2500)) return;
          var letters = $$('.tw-c', h), xs = letters.map(function (c) { var q = c.getBoundingClientRect(); return q.left + q.width / 2; });
          letters.forEach(function (c, i) { c.style.setProperty('--sd', Math.round(Math.abs(xs[i] - e.clientX) * 1.6) + 'ms'); });
          replay(h, 'shine', 2400);
          if (sec) replay(sec, 'vine-lit', 2400);
        });
      });
      /* card: neighbouring cards in the same grid extend their corner marks slightly */
      var cards = $$('.card');
      cards.forEach(function (c) {
        c.addEventListener('pointerenter', function () {
          var a = c.getBoundingClientRect(), cx = a.left + a.width / 2, cy = a.top + a.height / 2, reach = Math.max(a.width, a.height) * 1.35;
          cards.forEach(function (o) {
            if (o === c || o.parentNode !== c.parentNode) return;
            var b = o.getBoundingClientRect();
            if (Math.hypot(b.left + b.width / 2 - cx, b.top + b.height / 2 - cy) < reach) o.classList.add('near');
          });
        });
        c.addEventListener('pointerleave', function () { cards.forEach(function (o) { o.classList.remove('near'); }); });
      });
      /* motto: highlight follows the same per-line order as its reveal */
      var motto = doc.querySelector('.motto p');
      if (motto) motto.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'mouse' && cooled(motto, 5000)) replay(motto, 'shine', 3400);
      });
    }
    /* profile links: three particles rise on hover or keyboard focus */
    $$('nav.links a').forEach(function (a) {
      function rise() {
        if (!cooled(a, 1800)) return;
        var r = a.getBoundingClientRect();
        for (var k = 0; k < 3; k++) {
          var p = doc.createElement('i');
          p.className = 'lk';
          p.style.left = (r.left + r.width * (.2 + .3 * k) + rnd(-6, 6) + scrollX) + 'px';
          p.style.top = (r.top + scrollY) + 'px';
          flowLayer.appendChild(p);
          p.animate([{ transform: 'translate(0,0) scale(.6)', opacity: 0 },
                     { transform: 'translate(' + rnd(-5, 5) + 'px,-14px) scale(1)', opacity: .8, offset: .35 },
                     { transform: 'translate(' + rnd(-10, 10) + 'px,-40px) scale(.5)', opacity: 0 }],
                    { duration: rnd(1300, 1800), delay: k * 120, easing: 'ease-out', fill: 'both' })
            .onfinish = (function (el) { return function () { el.remove(); }; })(p);
        }
      }
      if (finePointer) a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') rise(); });
      a.addEventListener('focus', function () { if (a.matches(':focus-visible')) rise(); });
    });
  });
})();
