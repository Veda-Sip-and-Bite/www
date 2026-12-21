// Watch: reels play silently while on screen (motion allowed, not on data-saver) and open with sound when tapped.
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var conn = navigator.connection || {};
  var slow = conn.saveData || /(^|-)2g|3g/.test(conn.effectiveType || '');
  var dialog = document.getElementById('clipDialog');
  var big = dialog && dialog.querySelector('video');
  var buttons = document.querySelectorAll('.clip-btn[data-src]');

  // Silent previews (small 360px files): only the reels nearest the middle of the screen play (at most 2),
  // so the carousel stays smooth. The popup plays the full reel with sound.
  var MAX_PLAYING = 2, visible = new Set();
  var refresh = function () {
    if (dialog && dialog.open) { buttons.forEach(function (b) { var v = b.querySelector('video'); if (!v.paused) v.pause(); }); return; }
    var mid = window.innerWidth / 2;
    var ranked = Array.from(visible).sort(function (a, b) {
      var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      return Math.abs(ra.left + ra.width / 2 - mid) - Math.abs(rb.left + rb.width / 2 - mid);
    });
    buttons.forEach(function (b) {
      var v = b.querySelector('video'), on = ranked.indexOf(b) > -1 && ranked.indexOf(b) < MAX_PLAYING;
      if (on) {
        if (!v.getAttribute('src')) { v.src = b.dataset.src; v.addEventListener('playing', function () { b.classList.add('is-playing'); }, { once: true }); }
        if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      } else if (!v.paused) v.pause();
    });
  };
  if (!reduce && !slow && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target); });
      refresh();
    }, { threshold: 0.6 });
    buttons.forEach(function (b) { io.observe(b); });
    setInterval(function () { if (visible.size) refresh(); }, 1500); // the row moves, so re-pick the middle ones
  }

  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      if (!dialog || !dialog.showModal) { window.location.href = b.dataset.src; return; }
      big.src = b.dataset.full || b.dataset.src; big.loop = true; big.controls = false; dialog.showModal();
      var p = big.play(); if (p && p.catch) p.catch(function () {});
    });
  });
  if (dialog) dialog.addEventListener('close', function () { big.pause(); big.removeAttribute('src'); big.load(); refresh(); });

  // In the popup, the video controls show only while the pointer is over the video (or it has keyboard focus);
  // on touch screens a tap shows them for a few seconds.
  if (big) {
    var hideTimer;
    var show = function () { clearTimeout(hideTimer); big.controls = true; };
    var hide = function () { if (document.activeElement !== big) big.controls = false; };
    big.addEventListener('mouseenter', show);
    big.addEventListener('mouseleave', hide);
    big.addEventListener('focus', show);
    big.addEventListener('blur', function () { big.controls = false; });
    big.addEventListener('touchstart', function () { show(); hideTimer = setTimeout(hide, 3000); }, { passive: true });
    if (dialog) dialog.addEventListener('close', function () { big.controls = false; });
  }
})();
// Touch: hold the drifting row still from the first touch until shortly after the finger lifts.
(function () {
  var row = document.querySelector('.watch-marquee'); if (!row) return; var t;
  row.addEventListener('touchstart', function () { clearTimeout(t); row.classList.add('is-held'); }, { passive: true });
  row.addEventListener('touchend', function () { t = setTimeout(function () { row.classList.remove('is-held'); }, 1500); }, { passive: true });
})();
