// "Keep me posted" sign-up. Sends only what the visitor typed, with explicit consent.
(function () {
  'use strict';
  var form = document.getElementById('leadForm');
  if (!form || form.dataset.bound) return;
  form.dataset.bound = '1';
  var msg = document.getElementById('leadMsg');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = new FormData(form);
    if (!form.consent.checked) { msg.textContent = 'Please tick the box to agree to be contacted.'; form.consent.focus(); return; }
    msg.textContent = 'Sending…';
    fetch('/api/leads', {
      method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ contact: data.get('contact'), consent: true, company: data.get('company') || '', source: location.pathname }),
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (b) {
        if (r.ok) { form.reset(); msg.textContent = "Thank you. We'll be in touch."; }
        else msg.textContent = b.error || 'Something went wrong. Please try again.';
      });
    }).catch(function () { msg.textContent = 'Something went wrong. Please try again.'; });
  });
})();
