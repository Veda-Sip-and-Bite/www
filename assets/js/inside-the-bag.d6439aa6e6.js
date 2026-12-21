// Inside the bag: two short films of the real cut leaves.
// They load only when the section comes near the screen, play muted while it is on screen, and stop when it leaves.
// With reduced motion they never start by themselves.
(function () {
  'use strict';
  var section = document.getElementById('inside');
  if (!section) { return; }
  var films = Array.prototype.slice.call(section.querySelectorAll('video[data-src]'));
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var paused = calm, loaded = false, onScreen = false;

  function load() {
    if (loaded) { return; }
    loaded = true;
    films.forEach(function (v) { if (v.dataset.poster) { v.poster = v.dataset.poster; } v.src = v.getAttribute('data-src'); v.preload = 'auto'; });
  }
  function sync() {
    films.forEach(function (v) {
      if (onScreen && !paused) { var p = v.play(); if (p && p.catch) { p.catch(function () {}); } }
      else { v.pause(); }
    });
  }

  if (!('IntersectionObserver' in window)) { load(); onScreen = true; sync(); return; }
  new IntersectionObserver(function (entries) { if (entries[0].isIntersecting) { load(); } }, { rootMargin: '400px 0px' }).observe(section);
  // load first, then play: the two observers can report in either order
  new IntersectionObserver(function (entries) { onScreen = entries[0].isIntersecting; if (onScreen) { load(); } sync(); }, { threshold: 0.25 }).observe(section);
  films.forEach(function (v) { v.addEventListener('canplay', function () { if (onScreen && !paused && v.paused) { sync(); } }); });
})();
