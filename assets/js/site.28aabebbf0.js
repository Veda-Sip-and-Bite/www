// Small progressive enhancements. Every page works without JavaScript.
(function () {
  'use strict';
  // Width of the desktop scrollbar, so full-width carousels match the visible page (CSS 100vw includes it).
  // A ResizeObserver reports the page width after the browser's own layout, so measuring costs nothing
  // (reading clientWidth while the page is still loading forced a full extra layout). The value is set only
  // on the two full-width rows that use it, and only when it changes: on the page root it restyled everything.
  var root = document.documentElement;
  var rows = document.querySelectorAll('.watch-marquee, .review-marquee');
  var sbw = 0;
  var setSbw = function (width) {
    var next = Math.max(0, Math.round(window.innerWidth - width));
    if (next === sbw) return;
    sbw = next;
    rows.forEach(function (el) { el.style.setProperty('--sbw', next + 'px'); });
  };
  if (!rows.length) { /* no full-width rows on this page */ } else if ('ResizeObserver' in window) {
    new ResizeObserver(function (entries) { setSbw(entries[0].contentRect.width); }).observe(root);
  } else {
    window.addEventListener('load', function () { setSbw(root.clientWidth); });
    window.addEventListener('resize', function () { setSbw(root.clientWidth); });
  }
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var conn = navigator.connection || {};
  var slow = conn.saveData || /(^|-)2g|3g/.test(conn.effectiveType || '');

  // Hero video: only after the page has loaded, and only when it won't cost the visitor
  // (motion allowed, no data-saver, a fast connection). Otherwise the still image stays.
  var video = document.getElementById('heroVideo');
  if (video && video.dataset.src && !reduce && !slow) {
    var start = function () {
      video.addEventListener('playing', function () { video.classList.add('is-playing'); }, { once: true });
      // phones get a 540p copy (about 200 KB instead of 2 MB)
      video.src = (window.innerWidth < 768 && video.dataset.srcSmall) || video.dataset.src;
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
    };
    // Wait a few seconds after load so the video never competes with the hero picture for bandwidth.
    var later = function () { setTimeout(function () { ('requestIdleCallback' in window) ? requestIdleCallback(start, { timeout: 2000 }) : start(); }, 3000); };
    if (document.readyState === 'complete') later(); else window.addEventListener('load', later, { once: true });
  }

  // Section nav: mark the section in view, so the nav doubles as "where am I".
  var links = document.querySelectorAll('.steps a[data-step]');
  if (links.length && 'IntersectionObserver' in window) {
    var byId = {};
    links.forEach(function (a) { byId[a.dataset.step] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.removeAttribute('aria-current'); });
        var a = byId[e.target.id];
        if (a) a.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(byId).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  // Carousels: stop animating only while completely off screen (saves battery and keeps scrolling smooth).
  if ('IntersectionObserver' in window) {
    var mq = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle('is-offscreen', !e.isIntersecting); });
    });
    document.querySelectorAll('.review-marquee, .watch-marquee').forEach(function (m) { mq.observe(m); });
  }

  // Phone order bar: appears once the hero (or the product's main section) has scrolled out of view.
  var dock = document.querySelector('.dock');
  var anchor = document.querySelector('.hero, .pv, .page-head');
  if (dock && 'IntersectionObserver' in window) {
    if (!anchor) dock.classList.add('is-shown');
    else new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { dock.classList.toggle('is-shown', !e.isIntersecting); });
    }).observe(anchor);
  } else if (dock) dock.classList.add('is-shown');
})();

// Blend finder: loose leaf only comes as plain nettle (mild and earthy), and the tart and spiced
// blends only come as infusion bags, so each answer switches off the choices that don't exist.
(function () {
  var quiz = document.querySelector('#find .quiz');
  if (!quiz) return;
  var loose = quiz.querySelector('[value=loose]'), bags = quiz.querySelector('[value=bags]'), mild = quiz.querySelector('[value=mild]');
  function sync() {
    if (loose.checked) mild.checked = true;
    quiz.querySelectorAll('[name=taste]').forEach(function (i) { if (i !== mild) i.disabled = loose.checked; });
    loose.disabled = !mild.checked;
    if (loose.disabled && loose.checked) bags.checked = true;
  }
  quiz.addEventListener('change', sync);
  sync();
})();

// Top offer bar: hide it once its end date has passed, even before the next rebuild.
(function () {
  var bar = document.querySelector('.announce[data-until]');
  if (bar && Date.now() > Date.parse(bar.getAttribute('data-until'))) bar.hidden = true;
})();

// Repeat visits: fingerprinted files load from the browser's cache (sw.js). Only on https, never on localhost tests.
(function () {
  if (!('serviceWorker' in navigator) || location.protocol !== 'https:') return;
  // Not on team sites (staging, dev: noindex): their pages must not stay cached on a device after sign-out.
  if (document.querySelector('meta[name="robots"][content*="noindex"]')) return;
  window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
})();
