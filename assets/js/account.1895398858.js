// Team sign-in (Better Auth magic link) and role-based previews of unreleased features.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var post = function (path, body) {
    return fetch(path, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
  };

  function showSignedIn(me) {
    $('signIn').hidden = true;
    $('signedIn').hidden = false;
    $('who').textContent = 'Signed in as ' + me.user.name + ' (' + me.user.email + '), role: ' + me.user.role + '.';
    var list = $('featureList');
    list.textContent = '';
    me.features.forEach(function (f) {
      var li = document.createElement('li');
      li.textContent = f.title + ' (' + f.status + ') ';
      if (f.status !== 'released') {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn btn-line';
        b.textContent = 'Preview';
        b.addEventListener('click', function () { preview(f.id); });
        li.appendChild(b);
      }
      list.appendChild(li);
    });
  }

  function preview(id) {
    fetch('/api/preview/' + encodeURIComponent(id), { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('Not available for your role.');
      return r.text();
    }).then(function (html) {
      // The HTML comes from this site's own build, served only to signed-in roles.
      var box = $('preview');
      box.innerHTML = html;
      box.querySelectorAll('script[src]').forEach(function (s) {
        var n = document.createElement('script'); n.src = s.src; document.body.appendChild(n);
      });
      box.scrollIntoView({ behavior: 'smooth' });
    }).catch(function (e) { $('preview').textContent = e.message; });
  }

  fetch('/api/me', { credentials: 'same-origin' }).then(function (r) {
    if (r.ok) return r.json().then(showSignedIn);
  }).catch(function () {});

  $('signInForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = $('signInMsg');
    msg.textContent = 'Sending…';
    post('/api/auth/sign-in/magic-link', { email: $('email').value.trim(), callbackURL: '/account/' }).then(function (r) {
      msg.textContent = r.status === 429
        ? 'Too many attempts. Please wait a few minutes.'
        : 'If that email has a team account, a sign-in link is on its way. It works once and expires in 10 minutes.';
    }).catch(function () { msg.textContent = 'Something went wrong. Please try again.'; });
  });

  $('signOut').addEventListener('click', function () {
    post('/api/auth/sign-out').then(function () { location.reload(); });
  });
})();
