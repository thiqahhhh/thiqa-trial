/* Login accounts. Created and managed only inside the admin system: nobody signs themselves up.
   Prototype only: passwords live in this page's sample data. The real app must hash them on the server
   (Supabase Auth or similar) and never show them to anyone after they are set. */
var ACCK = { a: 'admin', e: 'staff', o: 'owner', t: 'tenant' };
function accObj(k, id) { return k === 'a' ? D.admin : k === 'e' ? E(id) : k === 'o' ? O(id) : TN(id); }
function accOn(k, x) { return k === 'o' ? x.status !== 'disabled' : !!x.on; }
function accList(withNone) {
  var out = [{ k: 'a', x: D.admin }];
  D.employees.forEach(function (x) { out.push({ k: 'e', x: x }); });
  D.owners.forEach(function (x) { if (!x.deleted) out.push({ k: 'o', x: x }); });
  D.tenants.forEach(function (x) { if (!x.deleted) out.push({ k: 't', x: x }); });
  return out.filter(function (r) { return withNone || r.x.acc; });
}
/* Who may manage which account. Staff never manage the administrator's login, and an employee's only with the option for it and only when
   that employee has nothing they do not have: resetting such a password would let them sign in with more permissions than they were given. */
function canAcc(k, a, x) {
  if (role() === 'admin') return true;
  if (role() !== 'staff' || k === 'a') return false;
  if (k === 'e') return can('staff_rights', 'e') && (!x || covers(x));
  return can('accounts', a || 'v');
}
/* Turning sign-in on or off was already part of each profile's edit permission; it stays there too */
function canToggle(k, x) {
  if (k === 'a') return false;
  if (role() === 'staff' && k === 'e' && S.user.id === x.id) return false;
  return canAcc(k, 'e', x) || (k === 'e' && can('employees', 'e') && covers(x)) || (k === 't' && can('tenants', 'e')) || (k === 'o' && can('owners', 'e'));
}
function setAccOn(k, x, on) {
  if (k === 'o') { if (on) x.status = x.st0 && x.st0 !== 'disabled' ? x.st0 : 'active'; else { x.st0 = x.status; x.status = 'disabled'; } }
  else x.on = !!on;
}
function okUser(u) { return /^[a-z0-9][a-z0-9._-]{2,31}$/.test(u); }
function userTaken(u, self) { return accList(true).some(function (r) { return r.x !== self && r.x.acc && r.x.user === u; }); }
function emailTaken(e, self) { return !!e && accList(true).some(function (r) { return r.x !== self && r.x.acc && (r.x.email || '').toLowerCase() === e; }); }
function okPw(p) { return p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p); }
function genPw() { var a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ', d = '23456789', s = ''; for (var i = 0; i < 8; i++) s += a[Math.floor(Math.random() * a.length)]; return s.slice(0, 4) + d[Math.floor(Math.random() * 8)] + d[Math.floor(Math.random() * 8)] + s.slice(4, 7); }
function suggestUser(name, email) { var b = (email ? email.split('@')[0] : name || '').toLowerCase().replace(/[^a-z0-9._-]+/g, '.').replace(/^[._-]+|[._-]+$/g, ''); if (!b || b.length < 3) b = 'user' + (++D.seq); var n = b, i = 2; while (userTaken(n)) n = b + i++; return n; }

/* Password field with show and generate buttons */
function pwField(id, label) {
  return '<div class="fl pwf"><span id="lb_' + id + '">' + label + '</span><div class="pwrow">' + clrW('<input id="f_' + id + '" aria-labelledby="lb_' + id + '" type="password" autocomplete="new-password" autocapitalize="off" spellcheck="false" dir="ltr">') +
    ib('pw-show', 'eye', t('pw_show'), { f: id }) + '<button type="button" class="btn ghost sm" data-act="pw-gen" data-f="' + id + '">' + icon('key') + '<span>' + t('pw_gen') + '</span></button></div><small class="muted">' + t('pw_rule') + '</small></div>';
}
A['pw-show'] = function (d) { var e = document.getElementById('f_' + d.f); if (e) e.type = e.type === 'password' ? 'text' : 'password'; return 'keep'; };
A['pw-gen'] = function (d) { var e = document.getElementById('f_' + d.f); if (e) { e.value = genPw(); e.type = 'text'; } return 'keep'; };

/* The login section inside every "add person" form */
function accSection(k) {
  if (!canAcc(k, 'c')) return '<h3 class="sh3">' + t('login_acc') + '</h3><p class="muted sm">' + t('acc_noperm_add') + '</p>';
  return '<h3 class="sh3">' + t('login_acc') + '</h3>' + fck('xacc', t('acc_create_now'), true, ' data-accw="1"') + '<div id="accw">' + g2(fi('xu', t('username') + ' *', '', 'text', ' autocapitalize="off" autocomplete="off" spellcheck="false" dir="ltr" placeholder="name.surname"') + pwField('xp', t('password') + ' *')) +
    '<p class="muted sm">' + t('acc_email_h') + '</p></div><div class="notice">' + icon('lock') + '<p>' + t('pw_proto') + '</p></div>';
}
/* Checks the section; returns an error message or null. email is the email typed in the profile part. */
function accCheck(k, self, email) {
  if (!canAcc(k, 'c') || !v('xacc')) return null;
  var u = v('xu').toLowerCase(), p = v('xp');
  if (!u || !p) return t('need_acc');
  if (!okUser(u)) return t('bad_user'); if (userTaken(u, self)) return t('dup_user');
  if (!okPw(p)) return t('bad_pw'); if (email && emailTaken(email, self)) return t('dup_login_email');
  return null;
}
function accApply(k, x) {
  if (canAcc(k, 'c') && v('xacc')) { x.user = v('xu').toLowerCase(); x.pw = v('xp'); x.acc = 1; x.accAt = TODAY; x.accBy = me(); }
  else { x.user = ''; x.pw = ''; x.acc = 0; }
}
function addedMsg(x) { return x.acc ? tf('added_acc', { u: x.user }) : t('added_noacc'); }

/* Account card on a profile page */
function accCard(k, x) {
  if (!canAcc(k, 'v', x) && !canToggle(k, x)) return '';
  var on = accOn(k, x), acts = '';
  if (!x.acc) {
    acts = canAcc(k, 'c', x) ? btn('acc-create', 'plus', t('acc_create'), 'pri', x.id, { k: k }) : '';
    return card(t('login_acc'), empty(t('acc_none'), 'lock') + (acts ? '<div class="center">' + acts + '</div>' : ''));
  }
  if (canAcc(k, 'e', x)) acts += btn('acc-edit', 'edit', t('acc_edit'), 'ghost', x.id, { k: k }) + btn('acc-pw', 'key', t('pw_reset'), 'ghost', x.id, { k: k });
  if (canToggle(k, x)) acts += btn('acc-toggle', on ? 'lock' : 'ok', on ? t('disable') : t('enable'), on ? 'ghost' : 'pri', x.id, { k: k });
  return card(t('login_acc'), kv([[t('username'), canAcc(k, 'v', x) ? '<code dir="ltr">' + esc(x.user) + '</code>' : '—'], [t('email'), x.email ? ltr(x.email) : '—'], [t('password'), '<span class="muted">••••••••</span> <small class="muted">' + t('pw_hidden') + '</small>'],
    [t('status'), bd(on ? 'acc_on' : 'acc_off') + (k === 'o' && x.status === 'pending' ? ' ' + bd('o_pending') : '') + (x.blocked ? ' ' + bd('blocked') : '')]]) + (acts ? '<div class="acts">' + acts + '</div>' : '') + '<p class="muted sm">' + t('acc_keep') + '</p>');
}

A['acc-create'] = function (d) {
  if (!canAcc(d.k, 'c', accObj(d.k, d.id))) { toast(t('noperm'), 'bad'); return 'keep'; } var x = accObj(d.k, d.id);
  sheet({ title: t('acc_create') + ' · ' + nm(x), body: g2(fi('xu', t('username') + ' *', suggestUser(x.en, x.email), 'text', ' autocapitalize="off" autocomplete="off" spellcheck="false" dir="ltr"') + pwField('xp', t('password') + ' *')) + '<p class="muted sm">' + t('acc_email_h') + '</p><div class="notice">' + icon('lock') + '<p>' + t('pw_proto') + '</p></div>', ok: t('acc_create'), onOk: function () {
    var u = v('xu').toLowerCase(), p = v('xp'); if (!u || !p) return t('need_acc'); if (!okUser(u)) return t('bad_user'); if (userTaken(u, x)) return t('dup_user'); if (!okPw(p)) return t('bad_pw'); if (x.email && emailTaken(x.email.toLowerCase(), x)) return t('dup_login_email');
    x.user = u; x.pw = p; x.acc = 1; x.accAt = TODAY; x.accBy = me(); if (d.k !== 'o') x.on = true; lg('acc_new', x, { u: u }); toast(tf('acc_made', { u: u }));
  } });
  return 'keep';
};
A['acc-edit'] = function (d) {
  if (!canAcc(d.k, 'e', accObj(d.k, d.id))) { toast(t('noperm'), 'bad'); return 'keep'; } var x = accObj(d.k, d.id);
  sheet({ title: t('acc_edit') + ' · ' + nm(x), body: fi('xu', t('username') + ' *', x.user, 'text', ' autocapitalize="off" autocomplete="off" spellcheck="false" dir="ltr"') + fi('xm', t('email') + (d.k === 'e' || d.k === 'a' ? ' *' : ''), x.email, 'email', ' dir="ltr"') + '<p class="muted sm">' + t('acc_email_h2') + '</p>', onOk: function () {
    var u = v('xu').toLowerCase(), m = v('xm').toLowerCase();
    if (!okUser(u)) return t('bad_user'); if (userTaken(u, x)) return t('dup_user');
    if ((d.k === 'e' || d.k === 'a') && !m) return t('need_fields'); if (m && !okEmail(m)) return t('bad_email'); if (emailTaken(m, x)) return t('dup_login_email');
    x.user = u; x.email = m; lg('acc_edit', x); toast(t('saved'));
  } });
  return 'keep';
};
A['acc-pw'] = function (d) {
  if (!canAcc(d.k, 'e', accObj(d.k, d.id))) { toast(t('noperm'), 'bad'); return 'keep'; } var x = accObj(d.k, d.id);
  sheet({ title: t('pw_reset') + ' · ' + nm(x), body: '<p class="muted">' + t('pw_reset_p') + '</p>' + pwField('xp', t('pw_new') + ' *') + '<div class="notice">' + icon('lock') + '<p>' + t('pw_proto') + '</p></div>', ok: t('pw_reset'), onOk: function () {
    var p = v('xp'); if (!okPw(p)) return t('bad_pw'); x.pw = p; lg('acc_pw', x); toast(t('pw_done'));
  } });
  return 'keep';
};
A['acc-toggle'] = function (d) {
  var x = accObj(d.k, d.id); if (!x || !canToggle(d.k, x)) { toast(d.k === 'a' ? t('acc_admin_keep') : t('noperm'), 'bad'); return 'keep'; }
  var on = accOn(d.k, x);
  if (!on) { setAccOn(d.k, x, true); lg('acc', x); toast(t('acc_enabled')); return; }
  ask(t('disable') + ' · ' + nm(x), t('acc_disable_p'), t('disable'), function () { setAccOn(d.k, x, false); lg('acc', x); toast(t('acc_disabled_ok')); }, 'bad');
  return 'keep';
};
/* One account in a sheet, from Accounts management */
A['acc-open'] = function (d) {
  if (!canAcc(d.k, 'v', accObj(d.k, d.id))) { toast(t('noperm'), 'bad'); return 'keep'; } var x = accObj(d.k, d.id), on = accOn(d.k, x);
  var prof = d.k === 't' ? (can('tenants') ? ['tenant', x.id] : null) : d.k === 'o' ? (can('owners') ? ['owner', x.id] : null) : d.k === 'e' ? (can('employees') ? ['employee', x.id] : null) : null;
  var acts = '';
  if (prof) acts += btn('open', 'user', t('open_profile'), 'ghost', prof[1], { p: prof[0] });
  if (!x.acc && canAcc(d.k, 'c', x)) acts += btn('acc-create', 'plus', t('acc_create'), 'pri', x.id, { k: d.k });
  if (x.acc && canAcc(d.k, 'e', x)) acts += btn('acc-edit', 'edit', t('acc_edit'), 'ghost', x.id, { k: d.k }) + btn('acc-pw', 'key', t('pw_reset'), 'ghost', x.id, { k: d.k });
  if (x.acc && canToggle(d.k, x)) acts += btn('acc-toggle', on ? 'lock' : 'ok', on ? t('disable') : t('enable'), on ? 'bad' : 'pri', x.id, { k: d.k });
  sheet({ title: nm(x), wide: 1, body: kv([[t('acc_type'), bd('r_' + ACCK[d.k], 'mute')], [t('username'), x.acc ? '<code dir="ltr">' + esc(x.user) + '</code>' : '—'], [t('email'), x.email ? ltr(x.email) : '—'],
    [t('password'), x.acc ? '<span class="muted">••••••••</span> <small class="muted">' + t('pw_hidden') + '</small>' : '—'], [t('status'), x.acc ? bd(on ? 'acc_on' : 'acc_off') : bd('acc_none_s')], [t('linked'), (prof ? link(prof[0], prof[1], nm(x)) : nm(x)) + ' · ' + t('r_' + ACCK[d.k])],
    [t('acc_since'), x.accAt ? fd(x.accAt) + (x.accBy ? ' · ' + whoName(x.accBy) : '') : fd(x.created)]]) + (acts ? '<div class="acts">' + acts + '</div>' : '') + '<p class="muted sm">' + t('acc_keep') + '</p>' });
  return 'keep';
};

/* ---------- Accounts management ---------- */
function accRow(r) {
  var x = r.x, on = accOn(r.k, x);
  return row({ act: 'acc-open', k: r.k, id: x.id }, r.k === 'a' ? '<span class="av">' + icon('shield') + '</span>' : avatar(x), (x.acc ? '<span dir="ltr">' + esc(x.user) + '</span> · ' : '') + nm(x),
    t('r_' + ACCK[r.k]) + (x.email ? ' · ' + ltr(x.email) : ''), x.acc ? bd(on ? 'acc_on' : 'acc_off') : bd('acc_none_s'));
}
function pAccounts() {
  if (!can('accounts')) return deny();
  var f = F('accounts'), all = accList(false), off = all.filter(function (r) { return !accOn(r.k, r.x); }).length;
  var h = ph(t('n_accounts'), tf('acc_sub', { n: all.length, d: off }));
  h += '<div class="notice">' + icon('shield') + '<p>' + t('acc_note') + '</p></div>';
  h += tbar('accounts', t('search_acc'), chips('accounts', 'ty', [['', t('all')], ['a', t('r_admin')], ['e', t('r_staff')], ['o', t('r_owner')], ['t', t('r_tenant')]], f.ty || '') +
    chips('accounts', 'st', [['', t('any_status')], ['on', t('acc_on')], ['off', t('acc_off')], ['none', t('acc_none_s')]], f.st || ''));
  return h + results(function () {
    var f = F('accounts'), rs = accList(f.st === 'none').filter(function (r) {
      var x = r.x; if (f.ty && r.k !== f.ty) return false;
      if (f.st === 'none' && x.acc) return false; if (f.st === 'on' && !(x.acc && accOn(r.k, x))) return false; if (f.st === 'off' && !(x.acc && !accOn(r.k, x))) return false;
      return matchQ(f.q, [x.user, x.email, x.en, x.ar, x.phone, t('r_' + ACCK[r.k])]);
    });
    return rs.length ? count(rs.length) + '<div class="list">' + rs.map(accRow).join('') + '</div>' : empty(t('no_results'), 'lock');
  });
}

/* ---------- Sign in: username or email, and password ---------- */
A.signin = function () {
  var id = v('le').toLowerCase(), pw = document.getElementById('f_lc') ? document.getElementById('f_lc').value : '';
  if (!id || !pw) return formErr(t('need_login'));
  var hit = accList(false).filter(function (r) { return (r.x.user === id || (r.x.email || '').toLowerCase() === id) && r.x.pw === pw; })[0];
  if (!hit) return formErr(t('bad_login'));
  if (!accOn(hit.k, hit.x)) return formErr(t('acc_disabled'));
  A.demo({ r: ACCK[hit.k], id: hit.k === 'a' ? null : hit.x.id });
};

DEF.accounts = { q: '', ty: '', st: '' };
PAGES.accounts = pAccounts;
