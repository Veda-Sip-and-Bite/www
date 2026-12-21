// Team sign-in (Better Auth email and password), the set-password page (invite or forgotten password),
// and role-based previews of unreleased features. On a locked site (staging) a successful sign-in goes
// through /api/gate, which hands the browser its staging pass and sends it on to the page it asked for.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var post = function (path, body) {
    return fetch(path, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
  };
  var params = new URLSearchParams(location.search);
  // Only same-site paths (the API checks this too).
  var next = /^\/(?![/\\])/.test(params.get('next') || '') ? params.get('next') : '/';
  var section = document.querySelector('.account');
  var locked = !!(section && section.getAttribute('data-locked'));
  var enter = function () { location.href = '/api/gate?next=' + encodeURIComponent(next); };

  // ---- /account/set-password/ ----
  if ($('setForm')) {
    if (location.search) history.replaceState(null, '', location.pathname); // keep the token out of history and referrers
    var token = params.get('token');
    var setMsg = $('setMsg');
    if (!token || params.get('error')) {
      setMsg.textContent = 'This link has expired or was already used. Ask for a new one on the sign-in page.';
      $('setForm').hidden = true;
      return;
    }
    $('setForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var a = $('newPassword').value, b = $('newPassword2').value;
      if (a.length < 12) { setMsg.textContent = 'Use at least 12 characters.'; return; }
      if (a !== b) { setMsg.textContent = 'The two passwords are different.'; return; }
      setMsg.textContent = 'Saving…';
      post('/api/auth/reset-password', { newPassword: a, token: token }).then(function (r) {
        if (r.ok) {
          setMsg.textContent = 'Password saved. Taking you to sign in…';
          setTimeout(function () { location.href = '/account/?password=set'; }, 1200);
        } else {
          setMsg.textContent = r.status === 429 ? 'Too many attempts. Please wait a few minutes.' : 'This link has expired or was already used. Ask for a new one on the sign-in page.';
        }
      }).catch(function () { setMsg.textContent = 'Something went wrong. Please try again.'; });
    });
    return;
  }

  // ---- /account/ ----
  if (params.get('next')) $('lockedMsg').hidden = false;
  if (params.get('password') === 'set') $('signInMsg').textContent = 'Your password is saved. Sign in with it now.';
  if (params.get('signed-out')) $('signInMsg').textContent = 'You are signed out.';

  function showSignedIn(me) {
    $('signIn').hidden = true;
    $('signedIn').hidden = false;
    $('who').textContent = 'Signed in as ' + me.user.name + ' (' + me.user.email + '), role: ' + me.user.role + '.';
    $('enterRow').hidden = !locked;
    $('enter').href = '/api/gate?next=' + encodeURIComponent(next);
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
    msg.textContent = 'Signing in…';
    post('/api/auth/sign-in/email', { email: $('email').value.trim(), password: $('password').value }).then(function (r) {
      if (r.ok) {
        // A locked site: collect the staging pass and go on to the page. Elsewhere: show the team panel.
        if (locked) return enter();
        msg.textContent = '';
        return fetch('/api/me', { credentials: 'same-origin' }).then(function (m) { if (m.ok) return m.json().then(showSignedIn); });
      }
      msg.textContent = r.status === 429
        ? 'Too many attempts. Please wait a few minutes.'
        : 'That email and password don\u2019t match a team account. First time here? Use the link below to set your password.';
    }).catch(function () { msg.textContent = 'Something went wrong. Please try again.'; });
  });

  $('resetForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = $('resetMsg');
    msg.textContent = 'Sending…';
    post('/api/auth/request-password-reset', { email: $('resetEmail').value.trim(), redirectTo: '/account/set-password/' }).then(function (r) {
      msg.textContent = r.status === 429
        ? 'Too many attempts. Please wait a few minutes.'
        : 'If that email has a team account, a link to set your password is on its way. It expires in 3 days.';
    }).catch(function () { msg.textContent = 'Something went wrong. Please try again.'; });
  });

  $('signOut').addEventListener('click', function () {
    // Sign out of Better Auth, then drop the staging pass (a locked site only; elsewhere it's a harmless 404).
    post('/api/auth/sign-out').then(function () {
      return fetch('/api/gate/out', { credentials: 'same-origin', redirect: 'manual' }).catch(function () {});
    }).then(function () { location.href = '/account/?signed-out=1'; });
  });
})();
