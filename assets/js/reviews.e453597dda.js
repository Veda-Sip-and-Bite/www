// Reviews: the row always keeps scrolling (owner's decision, 2026-12-12; reduced-motion visitors get a still,
// swipeable row from the CSS). Clicking or pressing Enter on a card opens the full review in a dialog.
(function () {
  'use strict';
  var marquee = document.querySelector('.review-marquee');
  var dialog = document.getElementById('reviewDialog');
  if (!marquee) return;
  if (!dialog || !dialog.showModal) return;
  var body = dialog.querySelector('.review-dialog-body');
  marquee.addEventListener('click', function (e) {
    var btn = e.target.closest('.review-open');
    if (!btn) return;
    var card = btn.closest('.review');
    body.innerHTML = '';
    ['.pro-badge', '.stars', '.review-quote', 'figcaption'].forEach(function (sel) {
      var el = sel === '.review-quote' ? (card.querySelector('.review-full') || card.querySelector(sel)) : card.querySelector(sel);
      if (!el) return;
      var copy = el.cloneNode(true);
      if (sel === '.review-quote') { copy.removeAttribute('class'); copy.hidden = false; }
      copy.querySelectorAll('.review-open').forEach(function (b) { b.remove(); });
      body.appendChild(copy);
    });
    var name = body.querySelector('.review-name');
    if (name) name.id = 'reviewDialogName';
    dialog.showModal();
  });
})();
