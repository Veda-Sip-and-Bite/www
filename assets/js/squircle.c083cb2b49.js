// Squircle corners for browsers without CSS corner-shape (Safari, Firefox, older Chrome).
// Clips every rounded element to a superellipse (exponent 4, the same shape as corner-shape: squircle)
// and redraws its border along that shape, so corners look the same in every browser.
(function () {
  'use strict';
  if (window.CSS && CSS.supports('corner-shape', 'squircle')) return;
  var N = 4, STEPS = 10;
  function points(w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    var pts = [], quads = [[w - r, h - r], [r, h - r], [r, r], [w - r, r]];
    for (var q = 0; q < 4; q++) {
      for (var i = 0; i <= STEPS; i++) {
        var t = (q + i / STEPS) * Math.PI / 2, c = Math.cos(t), s = Math.sin(t);
        pts.push([quads[q][0] + r * Math.sign(c) * Math.pow(Math.abs(c), 2 / N), quads[q][1] + r * Math.sign(s) * Math.pow(Math.abs(s), 2 / N)]);
      }
    }
    return pts;
  }
  // Measure first, draw second: reading sizes between writes would force a fresh layout for every element.
  function measure(el) {
    var cs = getComputedStyle(el);
    return { el: el, r: parseFloat(cs.borderTopLeftRadius) || 0, w: el.offsetWidth, h: el.offsetHeight, bw: parseFloat(cs.borderTopWidth) || 0, color: el.dataset.sqBorder || cs.borderTopColor, pos: cs.position };
  }
  function draw(m) {
    var el = m.el, r = m.r, w = m.w, h = m.h;
    if (!r || !w || !h) return;
    el.style.borderRadius = '0'; // the clip makes the corners; the round ones would show as a second curve inside the squircle
    if (el.dataset.sqSize === w + 'x' + h) return; // already drawn at this size
    el.dataset.sqSize = w + 'x' + h;
    var pts = points(w, h, r);
    el.classList.add('sq-clipped'); // focus ring is drawn inside the shape (see veda.css), since clip-path cuts off outlines
    el.style.clipPath = 'polygon(' + pts.map(function (p) { return p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px'; }).join(',') + ')';
    // Border: hide the square-cornered one and draw it along the squircle instead.
    var bw = m.bw, color = m.color;
    var svg = el.querySelector(':scope > svg.sq-border');
    if (bw && !/rgba\([^)]*,\s*0\)|transparent/.test(color)) {
      el.dataset.sqBorder = color;
      el.classList.add('sq-hide-border');
      if (!el.dataset.sqWatch) { el.dataset.sqWatch = '1'; ['pointerenter', 'pointerleave', 'focusin', 'focusout'].forEach(function (ev) { el.addEventListener(ev, function () { setTimeout(function () { restroke(el); }, 30); }); }); }
      if (m.pos === 'static') el.style.position = 'relative';
      if (!svg) { svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'sq-border'); svg.setAttribute('aria-hidden', 'true');
        svg.style.cssText = 'position:absolute;pointer-events:none;overflow:visible;left:' + -bw + 'px;top:' + -bw + 'px;'; el.appendChild(svg); }
      svg.setAttribute('width', w); svg.setAttribute('height', h);
      svg.innerHTML = '<path fill="none" stroke="' + color + '" stroke-width="' + (bw * 2) + '" d="M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + 'Z"/>';
    }
  }
  // The real border is hidden (sq-hide-border); read its current colour (hover, focus) by lifting that class for a moment.
  function liveBorder(el) { el.classList.remove('sq-hide-border'); var c = getComputedStyle(el).borderTopColor; el.classList.add('sq-hide-border'); return c; }
  function restroke(el) { var p = el.querySelector(':scope > svg.sq-border path'); if (p) p.setAttribute('stroke', liveBorder(el)); }
  var css = document.createElement('style'); css.textContent = '.sq-hide-border{border-color:transparent!important;transition:none!important}'; document.head.appendChild(css);
  var SEL = '.btn, .choice span, .cart-btn, .chip, .steps, .pro-badge, .tile, .tile-art, .result, .result-photo, .compare-frame, .brew-card, .review, .review-empty, .post-card, .contact-card, .clip-btn, .clip-dialog, .review-dialog, .pv-art, .story-photo, .page-photo, .nettle-plate, .sting-card, .faq-list details';
  function batch(els) {
    els.forEach(function (el) { el.style.borderRadius = ''; }); // measure the stylesheet's radius, not the 0 set by draw
    els.map(measure).forEach(draw);
  }
  // Resizes redraw in one batch (the observer's first report for each element is skipped: it was just drawn).
  var ro = 'ResizeObserver' in window ? new ResizeObserver(function (entries) { batch(entries.map(function (e) { return e.target; }).filter(function (el) { return el.dataset.sqSize; })); }) : null;
  function start(el) { if (el.dataset.sqOn) return; el.dataset.sqOn = '1'; return el; }
  function run() {
    var all = Array.prototype.slice.call(document.querySelectorAll(SEL));
    if (!('IntersectionObserver' in window)) { batch(all); if (ro) all.forEach(function (el) { ro.observe(el); }); return; }
    // Only shape what is on or near the screen, a batch at a time, so the first paint isn't held up.
    var io = new IntersectionObserver(function (entries) {
      var els = entries.filter(function (e) { return e.isIntersecting; }).map(function (e) { io.unobserve(e.target); return start(e.target); }).filter(Boolean);
      if (!els.length) return;
      batch(els);
      if (ro) els.forEach(function (el) { ro.observe(el); });
    }, { rootMargin: '300px 0px' });
    all.forEach(function (el) { io.observe(el); });
  }
  var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 200); };
  function later() { idle(run, { timeout: 1500 }); }
  if (document.readyState === 'complete') later(); else window.addEventListener('load', later, { once: true });
})();
