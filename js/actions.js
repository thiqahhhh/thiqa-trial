/* Everything the user can do. Each action checks permission first (guard), the way the server will in the real app. */
function me() { return role() === 'admin' ? 'admin' : S.user.id; }
function lg(k, x, extra) { log(k, Object.assign(x ? { n: x.en, na: x.ar } : {}, extra || {})); }
function files(k) { return (SH ? SH.files[k] : PF[k]) || []; }
function okPhone(p) { return digits(p).length >= 9; }
function okEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
function today() { return TODAY; }
function tenantOpts(free) { return D.tenants.filter(function (x) { return !x.deleted && (!free || !curLease(x.id)); }).map(function (x) { return [x.id, nm(x) + ' · ' + esc(x.phone)]; }); }
function vacantOpts(sel) {
  var o = [];
  visBuildings().forEach(function (b) { var us = group(D.units, 'b', b.id).filter(function (u) { return u.id === sel || !group(D.leases, 'u', u.id).some(function (l) { return l.status === 'active' || l.status === 'pending'; }); }); if (us.length) { o.push(['__g', nm(b)]); us.forEach(function (u) { o.push([u.id, nm(b) + ' · ' + esc(u.label)]); }); o.push(['__ge']); } });
  return o;
}
function bOpts() { return visBuildings().map(function (b) { return [b.id, nm(b)]; }); }
function locOpts(cur) { var o = []; GV.forEach(function (g, gi) { o.push(['__g', ar() ? g[1] : g[0]]); g[2].forEach(function (d, di) { if (!d[3] || gi + '|' + di === cur) o.push([gi + '|' + di, areaNm(d)]); }); o.push(['__ge']); }); return o; }
function ownerOpts() { return [['', t('no_owner')]].concat(D.owners.filter(function (o) { return !o.deleted && o.status !== 'disabled'; }).map(function (o) { return [o.id, nm(o)]; })); }
function amenBoxes(sel) { return '<div class="cks">' + AM.map(function (a) { return fck('am_' + a, t('am_' + a), sel && sel.indexOf(a) >= 0); }).join('') + '</div>'; }
function amenVal() { return AM.filter(function (a) { return v('am_' + a); }); }
function setListing(u, st) {
  var x = D.listings.find(function (z) { return z.u === u.id; });
  if (x) { x.st = st; if (st === 'av') x.dt = TODAY; return; }
  if (st !== 'av') return;
  var b = B(u.b); D.listings.unshift({ id: D.lid++, g: b.g, d: b.d, ty: 'apt', pr: u.rent, c: u.cur, of: 0, tm: 12, bd: u.beds, ba: u.baths, ar: u.area, fl: u.floor, fu: 0, am: b.am.slice(), ds: '', ph: D.phone, dt: TODAY, st: 'av', b: b.id, u: u.id, imgs: [] }); syncListing(u);
}
function docsOf(ow, oid) { var x = ow === 'o' ? O(oid) : ow === 'b' ? B(oid) : TN(oid); return x ? x.docs : null; }
function docAccess(ow, oid, a) {
  var r = role();
  if (ow === 'o') return (r === 'owner' && S.user.id === oid) || can('documents', a);
  if (ow === 'me') return r === 'tenant' && S.user.id === oid && a === 'v';
  return can('documents', a);
}
function receiptMock(p) {
  var x = TN(p.t), l = L(p.l);
  return '<div class="rcpt"><b>SuperQi</b><span>' + t('transfer_ok') + '</span><strong dir="ltr">' + (p.cur === 'IQD' ? Math.round(p.amt).toLocaleString('en-US') + ' IQD' : '$' + p.amt) + '</strong><small dir="ltr">' + p.date + ' · #' + p.id.replace(/\D/g, '') + '</small><small>' + nm(x) + ' → Thiqa</small><small>' + unitName(U(l.u)) + '</small><em>' + t('sample_rcpt') + '</em></div>';
}
function eraseTenant(x) {
  lg('erase', x);
  x.en = 'Deleted tenant'; x.ar = 'مستأجر محذوف'; x.phone = ''; x.phone2 = ''; x.email = ''; x.note = ''; x.noteAr = ''; x.docs = []; x.on = false; x.deleted = 1; x.cons = { docs: 0, push: 0 }; x.acc = 0; x.user = ''; x.pw = '';
  D.ratings = D.ratings.filter(function (r) { return r.t !== x.id; }); D.msgs = D.msgs.filter(function (m) { return m.t !== x.id; });
  D.pays.forEach(function (p) { if (p.t === x.id) p.proof = null; });
}
function eraseOwner(o) {
  lg('erase', o);
  o.en = 'Deleted owner'; o.ar = 'مالك محذوف'; o.phone = ''; o.phone2 = ''; o.email = ''; o.note = ''; o.noteAr = ''; o.docs = []; o.status = 'disabled'; o.deleted = 1; o.cons = { docs: 0, push: 0 }; o.acc = 0; o.user = ''; o.pw = '';
  D.msgs = D.msgs.filter(function (m) { return m.o !== o.id; });
}

/* ---------- Files: images are shrunk in the browser; nothing leaves this tab ---------- */
function readFile(f, cb) {
  if (f.size > 8 * 1024 * 1024) { toast(t('too_big'), 'bad'); return cb(null); }
  if (!/^image\//.test(f.type)) return cb({ n: f.name, type: f.type || 'file' });
  var rd = new FileReader();
  rd.onload = function () {
    var im = new Image();
    im.onload = function () { var k = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb({ n: f.name, type: f.type, src: c.toDataURL('image/jpeg', 0.82) }); };
    im.onerror = function () { cb({ n: f.name, type: f.type }); };
    im.src = rd.result;
  };
  rd.readAsDataURL(f);
}
function refreshFiles() {
  document.querySelectorAll('[data-file]').forEach(function (inp) {
    var k = inp.getAttribute('data-file'), box = document.getElementById('fl_' + k); if (!box) return;
    var fs = (inp.closest('#sheet') ? (SH && SH.files[k]) : PF[k]) || [];
    box.innerHTML = fs.map(function (f, i) { return '<span class="fchip">' + (f.src ? '<img src="' + f.src + '" alt="">' : icon('file')) + '<span>' + esc(f.n) + '</span><button data-act="rm-file"' + attr({ k: k, i: i }) + ' aria-label="' + t('remove') + '">' + icon('x') + '</button></span>'; }).join('');
  });
}

/* ---------- Sheets (forms) ---------- */
var A = {};
A.nav = function (d) { var flt = d.flt ? JSON.parse(d.flt) : null; if (flt && flt.tab) { S.tab[d.p] = flt.tab; delete flt.tab; } navTo(d.p, flt); if (d.p === 'reports' && flt) S.f.reports = flt; };
A.open = function (d) { S.tab[d.p] = undefined; if (d.p === 'building') S.tab.btn = undefined; go(d.p, d.id); };
A.back = function () { back(); };
A.seg = function (d) { if (d.k === 'theme') { S.theme = d.v; applyTheme(); } else S.tab[d.k] = d.v; };
A.flt = function (d) { F(d.k)[d.key] = d.v; };
A.fltt = function (d) { F(d.k)[d.key] = F(d.k)[d.key] ? 0 : 1; };
A.lang = function () { S.lang = ar() ? 'en' : 'ar'; };
A.cur = function (d) { S.cur = d.v; };
A.rchip = function (d) { var f = RF(); if (d.k === 'ty') f.ty = d.v; else if (d.k === 'grp') { f.grp = d.v; f.ty = ''; if (d.v === 'com') f.bd = 0; } else if (d.k === 'bd') f.bd = f.bd == d.v ? 0 : +d.v; else f[d.k] = f[d.k] ? 0 : 1; };
A['rf-reset'] = function () { S.f.rentals = Object.assign({}, RDEF); };
A['legal'] = function (d) { S.legal = d.k; if (S.user) go('legal'); else S.view = { p: 'legal' }; };
A['legal-x'] = function () { if (location.hash) history.replaceState(null, '', location.pathname + location.search); if (S.user) back(); else S.view = { p: 'login' }; };
A.signout = function () { if (SH) closeSheet(); S.user = null; S.view = { p: 'login' }; S.stack = []; S.f = {}; S.tab = {}; };
A.demo = function (d) { if (SH) closeSheet(); S.user = { role: d.r, id: d.id || null }; S.stack = []; S.f = {}; S.tab = {}; S.view = { p: home() }; if (d.r === 'visitor') S.cons['visitor:'] = 1; };
A.consent = function () {
  var x = role() === 'tenant' ? myTenant() : role() === 'owner' ? myOwner() : null;
  if (!v('g_req') || (x && !v('g_docs'))) return formErr(x ? t('need_req_docs') : t('need_req'));
  if (x) { setCons(x, 'docs', 1); x.cons.push = v('g_push') ? 1 : 0; x.cons.at = TODAY; x.cons.how = 'app'; lg('cons', x); }
  S.cons[ukey()] = 1; S.view = { p: home() };
};
function setCons(x, k, on) {
  var was = x.cons[k]; x.cons[k] = on ? 1 : 0;
  if (was && !on && k === 'docs') { x.docs = x.docs.filter(function (d) { return d.kind === 'contract'; }); return 'cons_docs_off'; }
}
A.quick = function () { sheet({ title: t('new'), body: '<div class="list flat">' + quickAdds().map(function (q) { return row({ act: q[0], via: 'q' }, '<span class="si">' + icon(q[1]) + '</span>', t(q[2]), '', ''); }).join('') + '</div>' }); return 'keep'; };
A.showmore = function (d) { S.more = { k: d.k, n: +d.n }; };
A.more = function () { sheet({ title: t('more'), body: '<div class="list flat mgrid">' + navItems().slice(4).map(function (x) { return row({ act: 'nav', p: x[0] }, '<span class="si">' + icon(x[1]) + '</span>', t(x[2]), '', badgeFor(x[0])); }).join('') + row({ act: 'nav', p: 'account' }, '<span class="si">' + icon('user') + '</span>', t('n_account'), '', '') + '</div>' }); return 'keep'; };
A['sheet-x'] = function () { closeSheet(); return 'keep'; };
A['sheet-ok'] = function () { if (areaPending()) return 'keep'; var e = SH && SH.onOk && SH.onOk(); if (typeof e === 'string') { formErr(e); return 'keep'; } closeSheet(); };
A['rm-file'] = function (d) { var st = SH ? SH.files : PF; (st[d.k] || []).splice(+d.i, 1); refreshFiles(); return 'keep'; };
A.img = function (d) { var p = d.src.split('|'), src = null; D.buildings.forEach(function (b) { b.photos.forEach(function (g) { if (g.id === p[0]) g.imgs.forEach(function (x) { if (x.n === p[1]) src = x.src; }); }); }); if (src) sheet({ title: esc(p[1]), body: '<img class="full" src="' + src + '" alt="">', wide: 1 }); return 'keep'; };
A.pdf = function () { toast(t('pdf_soon'), 'info'); return 'keep'; };
A['copy-acct'] = function () { var ok = function () { toast(t('copied')); }; try { navigator.clipboard.writeText(D.acct.replace(/\s/g, '')).then(ok, function () { toast(D.acct, 'info'); }); } catch (e) { toast(D.acct, 'info'); } return 'keep'; };

A['del-req'] = function () { var e = v('dq'); if (!okEmail(e)) return formErr(t('bad_email')); D.reqs.unshift({ id: nid('q'), kind: 'del', email: e, text: t('from_web'), at: TODAY, status: 'open' }); toast(t('req_sent')); A['legal-x'](); };

/* Dashboard customisation, saved per user */
A['dash-custom'] = function () {
  var hide = S.dash[ukey()] || {}, cs = dashCards();
  sheet({ title: t('customize'), body: '<p class="muted">' + t('custom_p') + '</p><div class="cks">' + (can('payments') ? fck('dc_collect', t('collect_card'), !hide.collect) : '') + cs.map(function (c) { return fck('dc_' + c.k, t(c.l), !hide[c.k]); }).join('') + '</div>',
    onOk: function () { var h = {}; if (can('payments') && !v('dc_collect')) h.collect = 1; cs.forEach(function (c) { if (!v('dc_' + c.k)) h[c.k] = 1; }); S.dash[ukey()] = h; toast(t('saved')); } });
  return 'keep';
};

/* ---------- Tenants and leases ---------- */
function leaseFields(o) {
  o = o || {}; var u = o.u && U(o.u);
  return fsel('lu', t('unit') + ' *', [['', t('choose')]].concat(vacantOpts(o.u)), o.u || '') + termFields(o) +
    g2(fm('lr', t('rent') + ' *', u ? u.rent : '') + curSel('lcur', u ? u.cur : 'USD')) + g2(fi('ld', t('due_day_l'), 1, 'number', ' min="1" max="28"') + fi('lt', t('terms'), t('terms_def')));
}
/* Lease length: a set number of years or months, a chosen end date, or long-term with no fixed end */
var DURS = ['6', '12', '24', '36', '60', '120', 'custom', 'open'];
function durOf(l) { if (!l.end) return 'open'; var n = DURS.filter(function (k) { return +k && addDays(addMonths(l.start, +k), -1) === l.end; })[0]; return n || 'custom'; }
function termFields(o) {
  var d = o.end === null ? 'open' : o.start && o.end ? durOf(o) : '12', st = o.start || TODAY, en = d === 'open' ? '' : o.end || addDays(addMonths(st, 12), -1);
  return fsel('ldur', t('duration') + ' *', DURS.map(function (k) { return [k, t('dur_' + k)]; }), d, ' data-lsync="1"') +
    g2(fi('ls', t('start') + ' *', st, 'date', ' data-lsync="1"' + (o.lockStart ? ' readonly' : '')) + '<div id="le2w">' + fi('le2', t('end') + (d === 'open' ? '' : ' *'), en, 'date', ' data-lsync="1"' + (d === 'open' ? ' disabled' : '')) + '</div>') +
    '<p class="muted sm" id="ldur_h">' + t(d === 'open' ? 'dur_open_h' : 'dur_h') + '</p>';
}
function leaseSync(el) {
  var dur = document.getElementById('f_ldur'), s = document.getElementById('f_ls'), e = document.getElementById('f_le2'), h = document.getElementById('ldur_h'); if (!dur || !s || !e) return;
  if (el === e) { if (dur.value !== 'custom' && dur.value !== 'open') dur.value = 'custom'; return; }
  var k = dur.value, lab = e.closest('.fl').querySelector('span');
  if (k === 'open') { e.value = ''; e.disabled = true; if (lab) lab.textContent = t('end'); }
  else { e.disabled = false; if (lab) lab.textContent = t('end') + ' *'; if (+k && s.value) e.value = addDays(addMonths(s.value, +k), -1); else if (!e.value && s.value) e.value = addDays(addMonths(s.value, 12), -1); }
  if (h) h.textContent = t(k === 'open' ? 'dur_open_h' : 'dur_h');
}
function readTerm() { var open = v('ldur') === 'open', s = v('ls'), e = open ? null : v('le2'); if (!s) return t('bad_dates'); if (!open && (!e || e <= s)) return t('bad_dates'); return { s: s, e: e, open: open }; }
function makeLease(x) {
  var uid = v('lu'), tm = readTerm(), r = num('lr');
  if (!uid) return t('need_unit'); if (typeof tm === 'string') return tm; if (r <= 0) return t('bad_amount');
  var s = tm.s, e = tm.e;
  if (group(D.leases, 'u', uid).some(function (l) { return l.status === 'active' || l.status === 'pending'; })) return t('unit_taken');
  if (curLease(x.id)) return t('has_lease');
  var u = U(uid), b = B(u.b), st = s <= TODAY ? 'active' : 'pending';
  var l = { id: nid('l'), t: x.id, u: uid, b: u.b, o: b.ownerId, start: s, end: e, open: tm.open ? 1 : 0, moveIn: st === 'active' ? s : null, moveOut: null, status: st, rent: r, cur: v('lcur'), due: Math.max(1, Math.min(28, num('ld') || 1)), terms: v('lt'), termsAr: v('lt'), endReason: '', created: TODAY };
  D.leases.push(l); if (st === 'active') setListing(u, 'rd');
  lg('lease_new', x, { u: B(u.b).en + ' ' + u.label }); return l;
}
/* Papers of a new tenant or owner: optional, taken off again with ✕ before saving. The consent, from the signed paper form, is needed only to keep ID copies.
   At the first sign-in the person is still asked for it in the app itself. */
function newDocs(k) {
  var up = can('documents', 'c') && (k === 't' || can('owners', 'e')), id = up && (k === 'o' || can('tenants', 'e'));
  return '<h3 class="sh3">' + t('nd_h') + '</h3>' + (up ? '<p class="muted sm">' + t('nd_p') + '</p>' + (k === 't' && !can('tenants', 'e') ? '' : '<div id="nd_c">' + ffile('dc', t(k === 't' ? 'nd_contract' : 'nd_contract_o'), '', 1) + '</div>') + (id ? ffile('di', t('nd_id'), '', 1) : '') : '') + consPaper(k);
}
function newDocsCheck() { if (files('di').length && !v('tcd')) { var c = document.getElementById('f_tcd'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'center' }); return t('need_docs_paper'); } }
function newDocsPut(x, lease) {
  if (v('tcd')) x.cons = { docs: 1, push: 0, at: TODAY, how: 'paper' };
  var put = function (f, k) { x.docs.push({ id: nid('d'), kind: k, name: f.n, src: f.src, date: TODAY, by: me(), ver: 1, l: k === 'contract' && lease ? lease.id : undefined }); };
  files('di').forEach(function (f) { put(f, 'id'); }); if (!document.getElementById('f_tl') || lease) files('dc').forEach(function (f) { put(f, 'contract'); });
}
function consPaper(k) {
  return '<div class="consbox"><p class="muted sm">' + t(k === 't' ? 'paper_cons' : 'paper_cons_o') + '</p>' + fck('tcd', '<span class="ctext blk" dir="rtl" lang="ar">«' + tl('c_docs', 'ar') + '»</span>' + (ar() ? '' : '<small class="muted">' + t('c_docs') + '</small>')) + '</div>';
}
A['add-tenant'] = function () {
  if (!guard('tenants', 'c')) return 'keep';
  sheet({ title: t('add_tenant'), wide: 1, body: '<h3 class="sh3">' + t('personal') + '</h3>' + nameF('tn', 'ta') + g2(fi('tp', t('phone') + ' *', '', 'tel', ' dir="ltr"') + fi('tp2', t('phone2'), '', 'tel', ' dir="ltr"')) + fi('te', t('email'), '', 'email', ' dir="ltr"') +
    fta('tno', t('int_note'), '') + accSection('t') +
    '<h3 class="sh3">' + t('lease') + '</h3>' + fck('tl', t('add_lease_now'), true) + leaseFields() + newDocs('t'), onOk: function () {
      var n = nameV('tn', 'ta'), p = v('tp'), e = v('te').toLowerCase();
      if (!n) return t('need_name'); if (!p) return t('need_fields'); if (!okPhone(p)) return t('bad_phone'); if (e && !okEmail(e)) return t('bad_email');
      var dup = D.tenants.find(function (z) { return !z.deleted && (digits(z.phone) === digits(p) || (e && z.email === e)); });
      if (dup) return tf('dup_tenant', { n: nm(dup) });
      var de = newDocsCheck(); if (de) return de;
      var ae = accCheck('t', null, e); if (ae) return ae;
      var x = { id: nid('t'), en: n.en, ar: n.ar, phone: p, phone2: v('tp2'), email: e, on: true, created: TODAY, note: v('tno'), noteAr: v('tno'), cons: { docs: 0, push: 0 }, docs: [], blocked: 0 };
      accApply('t', x);
      if (v('tl')) { D.tenants.push(x); var l = makeLease(x); if (typeof l === 'string') { D.tenants.pop(); return l; } } else D.tenants.push(x);
      newDocsPut(x, l);
      lg('tenant_add', x); toast(addedMsg(x)); S.tab.tenant = undefined; go('tenant', x.id);
    } });
  return 'keep';
};
A['edit-tenant'] = function (d) {
  if (!guard('tenants', 'e')) return 'keep'; var x = TN(d.id);
  sheet({ title: t('edit'), body: nameF('tn', 'ta', x) + g2(fi('tp', t('phone') + ' *', x.phone, 'tel', ' dir="ltr"') + fi('tp2', t('phone2'), x.phone2, 'tel', ' dir="ltr"')) + fi('te', t('email'), x.email, 'email', ' dir="ltr"'), onOk: function () {
    var n = nameV('tn', 'ta'), p = v('tp'), e = v('te').toLowerCase(); if (!n) return t('need_name'); if (!p) return t('need_fields'); if (!okPhone(p)) return t('bad_phone'); if (e && !okEmail(e)) return t('bad_email');
    if (D.tenants.some(function (z) { return z !== x && !z.deleted && digits(z.phone) === digits(p); })) return t('dup_phone');
    x.en = n.en; x.ar = n.ar; x.phone = p; x.phone2 = v('tp2'); x.email = e; lg('tenant_edit', x); toast(t('saved'));
  } });
  return 'keep';
};
A['edit-note'] = function (d) { if (!guard('tenants', 'e')) return 'keep'; var x = TN(d.id); sheet({ title: t('edit_note'), body: '<p class="muted sm">' + t('internal_hint') + '</p>' + fta('no', t('note') + ' (EN)', x.note) + fta('na', t('note') + ' (عربي)', x.noteAr), onOk: function () { x.note = v('no'); x.noteAr = v('na'); toast(t('saved')); } }); return 'keep'; };
A['new-lease'] = function (d) {
  if (!guard('tenants', 'c')) return 'keep';
  var opts = tenantOpts(true);
  sheet({ title: t('new_lease'), wide: 1, body: (d.t ? '<p><b>' + nm(TN(d.t)) + '</b></p>' : fsel('lx', t('tenant') + ' *', [['', t('choose')]].concat(opts), '')) + leaseFields({ u: d.u }) + '<p class="muted sm">' + t('lease_auto') + '</p>', onOk: function () {
    var x = TN(d.t || v('lx')); if (!x) return t('need_tenant'); var l = makeLease(x); if (typeof l === 'string') return l; toast(l.status === 'active' ? t('lease_active') : t('lease_pending')); go('lease', l.id);
  } });
  return 'keep';
};
A['lease-activate'] = function (d) {
  if (!guard('tenants', 'e')) return 'keep'; var l = L(d.id);
  if (D.leases.some(function (z) { return z !== l && z.u === l.u && z.status === 'active'; })) { toast(t('unit_taken'), 'bad'); return 'keep'; }
  l.status = 'active'; l.moveIn = TODAY < l.start ? l.start : TODAY; setListing(U(l.u), 'rd'); lg('lease_act', TN(l.t)); toast(t('lease_active'));
};
A['lease-term'] = function (d) {
  if (!guard('tenants', 'e')) return 'keep'; var l = L(d.id);
  sheet({ title: t('edit_term'), body: '<p>' + nm(TN(l.t)) + ' · ' + unitName(U(l.u)) + '</p>' + termFields({ start: l.start, end: l.end, lockStart: l.status === 'active' }) + '<p class="muted sm">' + t('term_note') + '</p>', onOk: function () {
    var tm = readTerm(); if (typeof tm === 'string') return tm; if (tm.e && tm.e < TODAY && l.status === 'active') return t('end_past');
    l.start = tm.s; l.end = tm.e; l.open = tm.open ? 1 : 0; lg('lease_term', TN(l.t), { d: endTxt(l) }); toast(t('saved'));
  } });
  return 'keep';
};
A['lease-cancel'] = function (d) { if (!guard('tenants', 'e')) return 'keep'; ask(t('cancel_lease'), t('cancel_lease_p'), t('cancel_lease'), function () { var l = L(d.id); l.status = 'cancelled'; lg('lease_cancel', TN(l.t)); toast(t('saved')); }, 'bad'); return 'keep'; };
A['lease-end'] = function (d) {
  if (!guard('tenants', 'e')) return 'keep'; var l = L(d.id), x = TN(l.t);
  sheet({ title: t('end_lease'), body: '<p>' + nm(x) + ' · ' + unitName(U(l.u)) + '</p>' + fsel('es', t('end_type'), [['completed', t('ls_completed')], ['terminated', t('ls_terminated')]], 'completed') + fi('ed', t('move_out'), TODAY, 'date') + fi('er', t('end_reason') + ' *', '') +
    '<div class="notice">' + icon('shield') + '<p>' + t('end_effects') + '</p></div>', tone: 'bad', ok: t('end_lease'), onOk: function () {
      var r = v('er'), dt = v('ed'); if (!r) return t('need_reason'); if (!dt || dt < l.start) return t('bad_dates');
      l.status = v('es'); l.moveOut = dt; l.endReason = r; l.endReasonAr = r; setListing(U(l.u), 'av'); lg('lease_end', x, { u: B(l.b).en + ' ' + U(l.u).label }); toast(t('lease_ended'));
      if (can('ratings', 'e')) setTimeout(function () { ask(t('rate_now'), t('rate_now_p'), t('rate_add'), function () { setTimeout(function () { A.rate({ id: x.id, l: l.id }); }, 0); }); }, 60);
    } });
  return 'keep';
};
A.erase = function (d) {
  if (!can('erase', 'e')) { toast(t('noperm'), 'bad'); return 'keep'; }
  var x = TN(d.id); ask(t('erase_t'), t('erase_confirm'), t('erase_btn'), function () { eraseTenant(x); toast(t('erased')); }, 'bad'); return 'keep';
};

A['erase-owner'] = function (d) {
  if (!can('erase', 'e')) { toast(t('noperm'), 'bad'); return 'keep'; }
  var o = O(d.id); if (D.buildings.some(function (b) { return b.ownerId === o.id; })) { toast(t('erase_o_blds'), 'bad'); return 'keep'; }
  ask(t('erase_ot'), t('erase_confirm'), t('erase_btn'), function () { eraseOwner(o); toast(t('erased')); }, 'bad'); return 'keep';
};

/* ---------- Payments ---------- */
A['add-payment'] = function (d) {
  if (!guard('payments', 'c')) return 'keep';
  var ls = activeLeases().filter(function (l) { return scopeIds().indexOf(l.b) >= 0; }), l0 = d.l ? L(d.l) : null;
  var months = [[addMonths(CM + '-01', -1).slice(0, 7), fmo(addMonths(CM + '-01', -1).slice(0, 7))], [CM, fmo(CM)], [nextMonth(CM), fmo(nextMonth(CM))]];
  sheet({ title: t('record_payment'), wide: 1, body: (l0 ? '<p><b>' + nm(TN(l0.t)) + '</b> · ' + unitName(U(l0.u)) + '</p>' : fsel('pl', t('lease') + ' *', [['', t('choose')]].concat(ls.map(function (l) { return [l.id, nm(TN(l.t)) + ' · ' + unitName(U(l.u))]; })), '')) +
    g2(fm('pa', t('amount') + ' *', l0 ? Math.round(leftAmt(l0) || l0.rent) || '' : '') + curSel('pc', l0 ? l0.cur : 'USD')) + g2(fsel('pm', t('month'), months, CM) + fi('pd', t('pay_date'), TODAY, 'date')) +
    fsel('pmeth', t('method'), [['superqi', t('m_superqi')], ['cash', t('m_cash')], ['bank', t('m_bank')]], 'cash') + ffile('prc', t('receipt_photo'), 'image/*,application/pdf') + '<div class="cks">' + fck('pst', t('share_t'), true) + fck('pso', t('share_o'), true) + '</div>', onOk: function () {
      var l = l0 || L(v('pl')), a = num('pa'); if (!l) return t('need_lease'); if (a <= 0) return t('bad_amount'); if (v('pd') > TODAY) return t('future_date');
      var f = files('prc')[0];
      D.pays.push({ id: nid('p'), l: l.id, t: l.t, b: l.b, amt: a, cur: v('pc'), rt: D.rate, month: v('pm'), date: v('pd'), method: v('pmeth'), status: 'confirmed', proof: f ? { n: f.n, src: f.src } : null, rc: { t: v('pst') ? 1 : 0, o: v('pso') ? 1 : 0 }, by: me() });
      lg('pay_add', TN(l.t), { a: money(a, v('pc')) }); toast(t('pay_saved'));
    } });
  // the currency follows the contract of the chosen tenant; it can still be changed by hand after that
  var pl = document.getElementById('f_pl'); if (pl) pl.addEventListener('change', function () { var l = L(pl.value); if (l) document.getElementById('f_pc').value = l.cur; });
  return 'keep';
};
A.pay = function (d) {
  var p = find(D.pays, d.id), r = role(); if (!p) return 'keep';
  var okV = r === 'admin' || can('payments') || (r === 'tenant' && p.t === S.user.id && p.rc.t) || (r === 'owner' && ownsB(p.b) && p.rc.o && p.status === 'confirmed');
  if (!okV) { toast(t('noperm'), 'bad'); return 'keep'; }
  var x = TN(p.t), l = L(p.l), staff = r === 'admin' || r === 'staff';
  var proof = p.proof ? (p.proof.src ? '<img class="full" src="' + p.proof.src + '" alt="' + esc(p.proof.n) + '">' : p.proof.mock ? receiptMock(p) : '<div class="filebox">' + icon('file') + '<span>' + esc(p.proof.n) + '</span></div>') : '<p class="muted">' + t('no_proof') + '</p>';
  var acts = p.status === 'pending' && can('payments', 'e') ? '<div class="acts">' + btn('pay-confirm', 'ok', t('confirm'), 'pri', p.id) + btn('pay-reject', 'x', t('reject'), 'ghost', p.id) + '</div>' : '';
  sheet({ title: t('receipt'), body: kv([[t('amount'), '<b>' + money(p.amt, p.cur, p.rt) + '</b>'], [t('month'), fmo(p.month)], [t('pay_date'), fd(p.date)], [t('method'), t('m_' + p.method)], [t('status'), bd('pay_' + p.status)],
    r === 'tenant' ? null : [t('tenant'), nm(x)], [t('unit'), unitName(U(l.u))], staff ? [t('recorded_by'), p.by ? whoName(p.by) : t('by_tenant')] : null, p.reason ? [t('reason'), esc(p.reason)] : null]) + '<h3 class="sh3">' + t('receipt_photo') + '</h3>' + proof + acts });
  return 'keep';
};
A['pay-confirm'] = function (d) { if (!guard('payments', 'e')) return 'keep'; var p = find(D.pays, d.id); p.status = 'confirmed'; p.by = me(); lg('pay_ok', TN(p.t), { a: money(p.amt, p.cur, p.rt) }); closeSheet(); toast(t('pay_confirmed')); };
A['pay-reject'] = function (d) {
  if (!guard('payments', 'e')) return 'keep'; var p = find(D.pays, d.id);
  sheet({ title: t('reject'), body: fi('rr', t('reason') + ' *', ''), tone: 'bad', ok: t('reject'), onOk: function () { var r = v('rr'); if (!r) return t('need_reason'); p.status = 'rejected'; p.reason = r; p.by = me();
    D.nts.unshift({ id: nid('n'), to: 't:' + p.t, k: 'rem', text: 'Your receipt for ' + fmo(p.month) + ' was not accepted: ' + r, textAr: 'لم يُقبل إيصالك لشهر ' + fmo(p.month) + ': ' + r, at: TODAY });
    lg('pay_rej', TN(p.t), { a: money(p.amt, p.cur, p.rt) }); toast(t('pay_rejected')); } });
  return 'keep';
};
A.remind = function () {
  if (!guard('notifications', 'c')) return 'keep'; var n = 0;
  monthLeases().forEach(function (l) { var s = rentStatus(l); if (s && s !== 'paid') { n++; D.nts.unshift({ id: nid('n'), to: 't:' + l.t, k: 'rem', text: 'Reminder: ' + fmo(CM) + ' rent of ' + money(leftAmt(l), l.cur) + ' is still due.', textAr: 'تذكير: ما زال إيجار ' + fmo(CM) + ' مستحقًا.', at: TODAY }); } });
  lg('remind', null, { c: n }); toast(tf('reminded', { n: n }));
};

/* ---------- Owners ---------- */
function ownerForm(o, self) {
  o = o || {}; return nameF('on', 'oa', o) + g2(fi('op', t('phone') + ' *', o.phone, 'tel', ' dir="ltr"') + fi('op2', t('phone2'), o.phone2, 'tel', ' dir="ltr"')) + fi('oe', t('email') + ' *', o.email, 'email', ' dir="ltr"') +
    (self || o.id ? '' : g2(fi('of', t('fee') + ' %', '', 'number', ' min="0" max="50" step="0.5"') + fi('og', t('mgmt_since'), TODAY, 'date')) + fta('ono', t('int_note'), ''));
}
function ownerCheck(o) {
  var p = v('op'), e = v('oe').toLowerCase(); if (!nameV('on', 'oa')) return t('need_name'); if (!p || !e) return t('need_fields'); if (!okPhone(p)) return t('bad_phone'); if (!okEmail(e)) return t('bad_email');
  if (D.owners.some(function (z) { return z !== o && !z.deleted && (z.email === e || digits(z.phone) === digits(p)); })) return t('dup_owner');
}
A['add-owner'] = function () {
  if (!guard('owners', 'c')) return 'keep';
  sheet({ title: t('add_owner'), wide: 1, body: ownerForm() + accSection('o') + newDocs('o'), onOk: function () {
    var e = ownerCheck(null) || newDocsCheck(); if (e) return e;
    var ae = accCheck('o', null, v('oe').toLowerCase()); if (ae) return ae;
    var n = nameV('on', 'oa'), o = { id: nid('o'), en: n.en, ar: n.ar, phone: v('op'), phone2: v('op2'), email: v('oe').toLowerCase(), status: 'active', created: TODAY, fee: v('of') ? num('of') : null, agree: v('og'), note: v('ono'), noteAr: v('ono'), cons: { docs: 0, push: 0 }, docs: [] };
    accApply('o', o); newDocsPut(o); D.owners.push(o); lg('owner_add', o); toast(addedMsg(o)); S.tab.owner = undefined; go('owner', o.id);
  } });
  return 'keep';
};
A['edit-owner'] = function (d) {
  var self = role() === 'owner'; if (self ? S.user.id !== d.id : !guard('owners', 'e')) { if (self) toast(t('noperm'), 'bad'); return 'keep'; }
  var o = O(d.id); sheet({ title: t('edit'), body: ownerForm(o, self), onOk: function () { var e = ownerCheck(o); if (e) return e; var n = nameV('on', 'oa'); o.en = n.en; o.ar = n.ar; o.phone = v('op'); o.phone2 = v('op2'); o.email = v('oe').toLowerCase(); lg('owner_edit', o); toast(t('saved')); } });
  return 'keep';
};
A['edit-oint'] = function (d) { if (!guard('owners', 'e')) return 'keep'; var o = O(d.id); sheet({ title: t('internal'), body: '<p class="muted sm">' + t('internal_hint_o') + '</p>' + g2(fi('of', t('fee') + ' %', o.fee, 'number', ' min="0" max="50"') + fi('og', t('mgmt_since'), o.agree, 'date')) + fta('ono', t('note') + ' (EN)', o.note) + fta('ona', t('note') + ' (عربي)', o.noteAr), onOk: function () { o.fee = v('of') === '' ? null : num('of'); o.agree = v('og'); o.note = v('ono'); o.noteAr = v('ona'); toast(t('saved')); } }); return 'keep'; };
A['owner-activate'] = function (d) { if (!guard('owners', 'e')) return 'keep'; var o = O(d.id); o.status = 'active'; lg('owner_ok', o); D.tasks.forEach(function (k) { if (k.link && k.link.id === o.id && k.status === 'open') k.status = 'done'; }); toast(t('owner_approved')); };

/* ---------- Documents ---------- */
A['add-doc'] = function (d) {
  var ow = d.ow, x = ow === 'o' ? O(d.id) : ow === 'b' ? B(d.id) : TN(d.id);
  if (!docAccess(ow, d.id, 'c')) { toast(t('noperm'), 'bad'); return 'keep'; }
  var kinds = ow === 'b' ? [['contract', t('doc_contract')], ['other', t('doc_other')]] : [['id', t('doc_id')], ['contract', t('doc_contract')], ['other', t('doc_other')]];
  sheet({ title: t('upload'), body: (d.l ? '' : fsel('dk', t('doc_kind'), kinds, d.kind || (d.l ? 'contract' : kinds[0][0]))) + fi('dn', t('doc_name'), '') + ffile('df', t('file') + ' *') + (ow !== 'b' ? '<p class="muted sm">' + t('id_needs_cons') + '</p>' : ''), onOk: function () {
    var f = files('df')[0], k = d.l ? 'contract' : v('dk'); if (!f) return t('need_file');
    if ((k === 'id' || k === 'other') && ow !== 'b' && !x.cons.docs) return t('docs_nocons_err');
    var doc = { id: nid('d'), kind: k, name: v('dn') ? v('dn') + (f.n.match(/\.\w+$/) || [''])[0] : f.n, src: f.src, date: TODAY, by: me(), ver: 1 }; if (d.l) doc.l = d.l;
    x.docs.push(doc); lg('doc_add', x, { d: doc.name }); toast(t('doc_saved'));
  } });
  return 'keep';
};
A['view-doc'] = function (d) {
  if (!docAccess(d.ow, d.oid, 'v')) { toast(t('noperm'), 'bad'); return 'keep'; }
  var ds = docsOf(d.ow === 'me' ? 't' : d.ow, d.oid), doc = ds && find(ds, d.id); if (!doc) return 'keep';
  var x = d.ow === 'o' ? O(d.oid) : d.ow === 'b' ? B(d.oid) : TN(d.oid); lg('doc_view', x, { d: doc.name });
  sheet({ title: esc(doc.name), wide: 1, body: (doc.src ? '<img class="full" src="' + doc.src + '" alt="">' : '<div class="filebox big">' + icon(doc.kind === 'id' ? 'shield' : 'file') + '<b>' + esc(doc.name) + '</b><span>' + t('sample_file') + '</span></div>') +
    kv([[t('doc_kind'), t('doc_' + doc.kind)], [t('uploaded'), fd(doc.date)], [t('by'), whoName(doc.by)], [t('version'), doc.ver]]) + '<div class="notice">' + icon('lock') + '<p>' + t('doc_private') + '</p></div>' });
  return 'keep';
};
/* Deleting a file: a contract needs a reason. Receipts and invoices are never offered here, and the server refuses them. */
var delDocDo = function (d, x) { x.docs = x.docs.filter(function (z) { return z.id !== d.id; }); lg('doc_del', x); toast(t('doc_deleted')); };
A['del-doc'] = function (d) {
  var ds = docsOf(d.ow, d.oid), doc = ds && find(ds, d.id); if (!doc || !canDelDoc(doc, d.ow)) { toast(t('noperm'), 'bad'); return 'keep'; }
  var c = doc.kind === 'contract';
  sheet({ title: t('doc_del'), tone: 'bad', ok: t('doc_del'), body: '<p><b>' + esc(doc.name) + '</b></p><p class="muted">' + t(c ? 'doc_del_c' : 'doc_del_p') + '</p>' + fi('ddr', t('reason') + (c ? ' *' : ''), '', 'text', ' maxlength="200"'), onOk: function () {
    if (c && !v('ddr')) return t('need_reason'); delDocDo(d, d.ow === 'o' ? O(d.oid) : d.ow === 'b' ? B(d.oid) : TN(d.oid)); } });
  return 'keep';
};
function canDelDoc(doc, ow) { return (role() === 'admin' || role() === 'staff') && ow !== 'me' && can('documents', 'c') && !doc.keep && (doc.kind !== 'contract' || can('tenants', 'e')); }
A['replace-doc'] = function (d) {
  if (!docAccess(d.ow, d.oid, 'c')) { toast(t('noperm'), 'bad'); return 'keep'; }
  var ds = docsOf(d.ow, d.oid), doc = find(ds, d.id);
  sheet({ title: t('replace') + ' · ' + esc(doc.name), body: ffile('df', t('file') + ' *') + '<p class="muted sm">' + t('replace_p') + '</p>', onOk: function () { var f = files('df')[0]; if (!f) return t('need_file'); doc.name = f.n; doc.src = f.src; doc.date = TODAY; doc.by = me(); doc.ver = (doc.ver || 1) + 1; toast(t('doc_saved')); } });
  return 'keep';
};

/* ---------- Buildings and units ---------- */
function bldgForm(b) {
  b = b || {}; return nameF('bn', 'ba', b, 1) + ptFields(b.id ? b.ty : 'apt', b.id ? t('pt_mixed') : '') + areaField('bl', b.id ? b.g + '|' + b.d : '0|0') + g2(fi('bae', t('address') + ' (EN)', b.addrEn) + fi('baa', t('address') + ' (عربي)', b.addrAr, 'text', ' dir="rtl" lang="ar"')) +
    fsel('bo', t('owner'), ownerOpts(), b.ownerId || '', b.id && !can('money_rules', 'e') ? ' disabled' : '') + (b.id ? '' : g2(fi('bf', t('floors') + ' *', 3, 'number', ' min="1" max="40"') + fi('bp', t('per_floor') + ' *', 2, 'number', ' min="1" max="12"')) + g2(fm('br', t('def_rent') + ' *', 500) + curSel('bc', 'USD')) + fck('blist', t('list_vacant'), true)) +
    '<h3 class="sh3">' + t('amenities') + '</h3>' + amenBoxes(b.am);
}
A['add-building'] = function () {
  if (!guard('buildings', 'c')) return 'keep';
  sheet({ title: t('add_building'), wide: 1, body: bldgForm(), onOk: function () {
    var n = nameV('bn', 'ba'), f = Math.round(num('bf')), p = Math.round(num('bp')), r = num('br'), loc = v('bl').split('|');
    if (!n) return t('need_name'); if (f < 1 || f > 40 || p < 1 || p > 12) return t('bad_units'); if (r <= 0) return t('bad_amount');
    var b = { id: nid('b'), en: n.en, ar: n.ar || n.en, g: +loc[0], d: +loc[1], addrEn: v('bae'), addrAr: v('baa'), ownerId: v('bo') || null, floors: f, per: p, cond: 80, condEn: '', condAr: '', created: TODAY, am: amenVal(), photos: [], docs: [] }, pt = ptRead(); b.ty = pt.ty;
    D.buildings.push(b);
    for (var i = 1; i <= f; i++) for (var k = 0; k < p; k++) { var u = { id: 'u_' + b.id + '_' + i + String.fromCharCode(65 + k), b: b.id, label: i + String.fromCharCode(65 + k), floor: i, beds: isCom(b.ty) ? 0 : 2, baths: 1, area: 100, rent: r, cur: v('bc') }; D.units.push(u); if (v('blist')) setListing(u, 'av'); }
    lg('bldg_add', b); toast(tf('bldg_added', { n: f * p })); go('building', b.id);
  } });
  return 'keep';
};
A['edit-building'] = function (d) {
  if (!guard('buildings', 'e')) return 'keep'; var b = B(d.id);
  sheet({ title: t('edit'), wide: 1, body: bldgForm(b), onOk: function () { var n = nameV('bn', 'ba'), loc = v('bl').split('|'); if (!n) return t('need_name'); b.en = n.en; b.ar = n.ar || n.en; b.g = +loc[0]; b.d = +loc[1]; b.addrEn = v('bae'); b.addrAr = v('baa'); b.ownerId = v('bo') || null; b.am = amenVal(); var pt = ptRead(); b.ty = pt.ty; D.units.forEach(function (u) { if (u.b === b.id) syncListing(u); }); lg('bldg_edit', b); toast(t('saved')); } });
  return 'keep';
};
A['edit-cond'] = function (d) { if (!guard('buildings', 'e')) return 'keep'; var b = B(d.id); sheet({ title: t('condition'), body: fi('cs', t('cond_score') + ' (0–100)', b.cond, 'number', ' min="0" max="100"') + fta('ce', t('cond_note') + ' (EN)', b.condEn) + fta('ca', t('cond_note') + ' (عربي)', b.condAr), onOk: function () { var c = num('cs'); if (c < 0 || c > 100) return t('bad_score'); b.cond = Math.round(c); b.condEn = v('ce'); b.condAr = v('ca'); toast(t('saved')); } }); return 'keep'; };
/* Each unit has its own price and details; nothing here touches other units in the building */
var ITEMS = ['kitchen', 'ac', 'furn', 'fridge', 'washer', 'heater', 'wardrobe', 'gen'];
function unitForm(u, nb) {
  u = u || {}; var b = u.b ? B(u.b) : null, pb = b || nb, com = isCom(u.b ? uTy(u) : (pb && pb.ty));
  return '<h3 class="sh3">' + t('unit_basic') + '</h3>' + ptFields(u.b ? uTy(u) : (pb && pb.ty) || '') + g2(fi('ul', t('unit_label') + ' *', u.label) + fi('uf', t('floor'), u.floor == null ? 1 : u.floor, 'number', ' min="0" inputmode="numeric"')) +
    g2(fi('ub', t('beds'), u.beds == null ? 2 : u.beds, 'number', ' min="0" inputmode="numeric"').replace('class="fl"', com ? 'class="fl" hidden' : 'class="fl"') + fi('uba', t('baths'), u.baths == null ? 1 : u.baths, 'number', ' min="0" inputmode="numeric"')) +
    '<h3 class="sh3">' + t('unit_price') + '</h3>' + g2(fm('ur', t('unit_rent') + ' *', u.rent || '') + curSel('uc', u.cur || (b ? '' : 'USD'))) + g2(fm('uap', t('approx_rent') + ' · ' + t('optional'), u.approx || '') + fi('uar', t('area') + ' m² · ' + t('optional'), u.area || '', 'number', ' min="0" inputmode="numeric"')) +
    '<p class="muted sm">' + t('approx_h') + '</p><h3 class="sh3">' + t('unit_more') + '</h3>' + fta('udesc', t('unit_desc') + ' · ' + t('optional'), u.desc ? (ar() ? u.descAr || u.desc : u.desc) : '', t('unit_desc_ph')) +
    fta('uitems', t('unit_items') + ' · ' + t('optional'), u.items ? (ar() ? u.itemsAr || u.items : u.items) : '', t('unit_items_ph')) +
    '<div class="chips wrap qadd" aria-label="' + t('quick_add') + '">' + ITEMS.map(function (k) { return '<button type="button" class="chip"' + attr({ act: 'add-item', v: t('it_' + k) }) + '>+ ' + t('it_' + k) + '</button>'; }).join('') + '</div>';
}
function unitCheck(b, u) { var lb = v('ul').toUpperCase(); if (!lb || num('ur') <= 0) return t('need_fields'); if (num('uap') < 0 || num('uar') < 0) return t('bad_amount'); if (D.units.some(function (z) { return z !== u && z.b === b.id && z.label.toUpperCase() === lb; })) return t('dup_unit'); }
function unitRead(u) { u.label = v('ul').toUpperCase(); u.floor = num('uf'); var pt = ptOwn(B(u.b), ptRead()); u.ty = pt.ty; u.beds = isCom(uTy(u)) ? 0 : num('ub'); u.baths = num('uba'); u.area = num('uar') || 0; u.rent = num('ur'); u.cur = v('uc'); u.approx = num('uap') || 0; u.desc = v('udesc'); u.descAr = v('udesc'); u.items = v('uitems'); u.itemsAr = v('uitems'); }
A['add-item'] = function (d) { var e = document.getElementById('f_uitems'); if (!e) return 'keep'; var cur = e.value.replace(/[\s،,]+$/, ''); if (cur.split(/[،,]\s*/).indexOf(d.v) < 0) e.value = cur ? cur + (ar() ? '، ' : ', ') + d.v : d.v; e.focus(); return 'keep'; };
A['add-unit'] = function (d) {
  if (!guard('buildings', 'e')) return 'keep'; var b = B(d.id);
  sheet({ title: t('add_unit') + ' · ' + nm(b), wide: 1, body: unitForm(null, b) + fck('ulist', t('list_vacant'), true), onOk: function () { var e = unitCheck(b, null); if (e) return e; var lb = v('ul').toUpperCase(); var u = { id: 'u_' + b.id + '_' + lb.replace(/\W/g, ''), b: b.id }; unitRead(u); if (U(u.id)) u.id += '_' + (++D.seq); D.units.push(u); if (v('ulist')) setListing(u, 'av'); lg('unit_add', b, { u: lb }); toast(t('saved')); go('unit', u.id); } });
  return 'keep';
};
A['edit-unit'] = function (d) { if (!guard('buildings', 'e')) return 'keep'; var u = U(d.id), b = B(u.b); sheet({ title: t('edit') + ' · ' + esc(u.label), wide: 1, body: unitForm(u), onOk: function () { var e = unitCheck(b, u); if (e) return e; unitRead(u); syncListing(u); lg('unit_edit', b, { u: u.label }); toast(t('saved')); } }); return 'keep'; };
A['add-photos'] = function (d) {
  if (!(can('documents', 'c') || can('buildings', 'e'))) { toast(t('noperm'), 'bad'); return 'keep'; } var b = B(d.id);
  sheet({ title: t('upload_photos') + ' · ' + nm(b), body: fsel('pmo', t('month'), [[CM, fmo(CM)], [addMonths(CM + '-01', -1).slice(0, 7), fmo(addMonths(CM + '-01', -1).slice(0, 7))]], CM) + ffile('ph', t('photos_n') + ' *', 'image/*', true) + fck('pown', t('send_owner'), true), onOk: function () {
    var fs = files('ph').filter(function (f) { return f.src; }); if (!fs.length) return t('need_photo');
    var m = v('pmo'), g = b.photos.find(function (z) { return z.m === m; }); if (!g) { g = { id: nid('g'), m: m, imgs: [] }; b.photos.unshift(g); }
    fs.forEach(function (f) { g.imgs.push({ n: f.n, src: f.src }); });
    if (v('pown') && b.ownerId) D.nts.unshift({ id: nid('n'), to: 'o:' + b.ownerId, k: 'gen', text: fs.length + ' new photos of ' + b.en + ' for ' + fmo(m) + '.', textAr: fs.length + ' صور جديدة لـ' + b.ar + ' لشهر ' + fmo(m) + '.', at: TODAY });
    lg('photos', b, { c: fs.length }); toast(t('photos_saved'));
  } });
  return 'keep';
};

/* ---------- Maintenance ---------- */
A['add-maint'] = function (d) {
  if (!guard('maintenance', 'c')) return 'keep';
  var b0 = d.b || (visBuildings()[0] || {}).id;
  var uo = function (bid) { return [['', t('common_area')]].concat(D.units.filter(function (u) { return u.b === bid; }).map(function (u) { return [u.id, esc(u.label)]; })); };
  sheet({ title: t('add_maint'), wide: 1, body: fsel('mb', t('building') + ' *', bOpts(), b0, ' data-dep="mu"') + '<div id="mu_w">' + fsel('mu', t('unit'), uo(b0), '') + '</div>' + fi('mloc', t('location_c'), '') + fi('md', t('what_wrong') + ' *', '') + g2(fm('ma', t('est_cost'), '') + curSel('mc', 'USD')) + ffile('mim', t('photos_opt'), 'image/*', true) + '<p class="muted sm">' + t('maint_flow') + '</p>', onOk: function () {
    var tx2 = v('md'), a = num('ma'), b = B(v('mb')); if (!tx2 || !b) return t('need_fields');
    var m = { id: nid('w'), b: b.id, u: v('mu') || null, locEn: v('mloc'), locAr: v('mloc'), en: tx2, ar: tx2, amt: a, cur: v('mc'), status: a > 0 ? (b.ownerId ? 'awaiting' : 'progress') : 'new', imgs: files('mim').filter(function (f) { return f.src; }), at: TODAY, by: me(), src: 'staff' };
    if (m.status === 'progress') m.ok = TODAY; D.maint.unshift(m); lg('maint_add', b, { d: tx2 }); toast(m.status === 'awaiting' ? t('maint_sent_owner') : t('saved'));
  } });
  SH.dep = function () { var w = document.getElementById('mu_w'); if (w) w.innerHTML = fsel('mu', t('unit'), uo(v('mb')), ''); };
  return 'keep';
};
A.maint = function (d) {
  var m = find(D.maint, d.id), r = role(); if (!m) return 'keep';
  var okV = can('maintenance') || (r === 'owner' && ownsB(m.b)) || (r === 'tenant' && m.t === S.user.id); if (!okV) { toast(t('noperm'), 'bad'); return 'keep'; }
  var u = m.u && U(m.u), acts = '', ed = can('maintenance', 'e');
  if (m.status === 'awaiting' && ((r === 'owner' && ownsB(m.b)) || (can('maint_approve', 'e') && !B(m.b).ownerId))) acts += btn('m-approve', 'ok', t('approve'), 'pri', m.id) + btn('m-reject', 'x', t('reject'), 'ghost', m.id);
  if (ed && m.status === 'new') acts += btn('m-quote', 'wallet', t('send_quote'), 'pri', m.id) + btn('m-start', 'wrench', t('start_now'), 'ghost', m.id) + btn('m-reject', 'x', t('reject'), 'ghost', m.id);
  if (ed && m.status === 'progress') acts += btn('m-done', 'ok', t('mark_done'), 'pri', m.id);
  if (ed && m.status !== 'rejected') acts += btn('m-photos', 'upload', t('add_photos'), 'ghost', m.id);
  sheet({ title: nm(m), wide: 1, body: kv([[t('status'), bd('m_' + m.status)], [t('building'), nm(B(m.b))], [t('unit'), u ? esc(u.label) : tx(m, 'loc') || t('common_area')], [t('est_cost'), m.amt ? money(m.amt, m.cur) : '—'], [t('reported'), fd(m.at) + (m.src === 'tenant' ? ' · ' + t('from_tenant') : m.by ? ' · ' + whoName(m.by) : '')],
    m.ok ? [t('approved_on'), fd(m.ok)] : null, m.done ? [t('done_on'), fd(m.done)] : null, m.reason ? [t('reason'), esc(m.reason)] : null]) +
    (m.imgs.length ? '<div class="pgrid">' + m.imgs.map(function (x) { return '<img src="' + x.src + '" alt="' + esc(x.n) + '">'; }).join('') + '</div>' : '') + (acts ? '<div class="acts">' + acts + '</div>' : '') + (r === 'owner' && m.status === 'awaiting' ? '<p class="muted sm">' + t('approve_p') + '</p>' : '') });
  return 'keep';
};
function mOwnerOk(m) { var r = role(); return (r === 'owner' && ownsB(m.b)) || (can('maint_approve', 'e') && !B(m.b).ownerId); }
A['m-approve'] = function (d) { var m = find(D.maint, d.id); if (!mOwnerOk(m)) { toast(t('noperm'), 'bad'); return 'keep'; } m.status = 'progress'; m.ok = TODAY; lg('maint_ok', B(m.b), { d: m.en }); closeSheet(); toast(t('maint_approved')); };
A['m-reject'] = function (d) {
  var m = find(D.maint, d.id); if (!(mOwnerOk(m) || (can('maintenance', 'e') && m.status === 'new'))) { toast(t('noperm'), 'bad'); return 'keep'; }
  sheet({ title: t('reject'), body: fi('mr2', t('reason') + ' *', ''), tone: 'bad', ok: t('reject'), onOk: function () { if (!v('mr2')) return t('need_reason'); m.status = 'rejected'; m.reason = v('mr2'); lg('maint_rej', B(m.b), { d: m.en }); toast(t('saved')); } });
  return 'keep';
};
A['m-quote'] = function (d) {
  if (!guard('maintenance', 'e')) return 'keep'; var m = find(D.maint, d.id);
  sheet({ title: t('send_quote'), body: g2(fm('qa', t('est_cost') + ' *', '') + curSel('qc', 'USD')), onOk: function () { var a = num('qa'); if (a <= 0) return t('bad_amount'); m.amt = a; m.cur = v('qc'); m.status = B(m.b).ownerId ? 'awaiting' : 'progress'; if (m.status === 'progress') m.ok = TODAY; toast(m.status === 'awaiting' ? t('maint_sent_owner') : t('saved')); } });
  return 'keep';
};
A['m-start'] = function (d) { if (!guard('maintenance', 'e')) return 'keep'; var m = find(D.maint, d.id); m.status = 'progress'; m.ok = TODAY; closeSheet(); toast(t('saved')); };
A['m-done'] = function (d) { if (!guard('maintenance', 'e')) return 'keep'; var m = find(D.maint, d.id); m.status = 'done'; m.done = TODAY; lg('maint_done', B(m.b), { d: m.en }); if (m.t) D.nts.unshift({ id: nid('n'), to: 't:' + m.t, k: 'mnt', text: 'Your repair request is done: ' + m.en, textAr: 'تم إنجاز طلب الصيانة: ' + m.ar, at: TODAY }); closeSheet(); toast(t('maint_done')); };
A['m-photos'] = function (d) { if (!guard('maintenance', 'e')) return 'keep'; var m = find(D.maint, d.id); sheet({ title: t('add_photos'), body: ffile('mp', t('photos_n') + ' *', 'image/*', true), onOk: function () { var fs = files('mp').filter(function (f) { return f.src; }); if (!fs.length) return t('need_photo'); m.imgs = m.imgs.concat(fs); toast(t('photos_saved')); } }); return 'keep'; };

/* ---------- Tasks ---------- */
A['add-task'] = function () {
  if (!guard('tasks', 'c')) return 'keep';
  sheet({ title: t('add_task'), body: fi('kt', t('task') + ' *', '') + g2(fi('kd', t('due') + ' *', addDays(TODAY, 3), 'date') + fsel('kw', t('assignee'), [['admin', t('admin_name')]].concat(D.employees.filter(function (e) { return e.on; }).map(function (e) { return [e.id, nm(e)]; })), role() === 'staff' ? S.user.id : 'admin')), onOk: function () {
    if (!v('kt') || !v('kd')) return t('need_fields'); D.tasks.unshift({ id: nid('k'), en: v('kt'), ar: v('kt'), due: v('kd'), who: v('kw'), status: 'open', link: null }); lg('task', null, { d: v('kt') }); toast(t('saved'));
  } });
  return 'keep';
};
A['task-done'] = function (d) { var k = find(D.tasks, d.id); if (!(role() === 'admin' || can('tasks', 'e') || k.who === me())) { toast(t('noperm'), 'bad'); return 'keep'; } k.status = k.status === 'done' ? 'open' : 'done'; };

/* ---------- Listings ---------- */
A['add-listing'] = function () {
  if (!guard('listings', 'c')) return 'keep';
  sheet({ title: t('add_listing'), wide: 1, body: g2(fi('lte', t('l_title') + ' (EN)') + fi('lta', t('l_title') + ' (عربي)', '', 'text', ' dir="rtl" lang="ar"')) + areaField('lloc', '0|0') + g2(fsel('lty', t('type'), TY.map(function (k) { return [k, t('ty_' + k)]; }), 'apt') + fsel('ltm', t('lease_term'), [1, 6, 12, 24].map(function (n) { return [n, t('tm' + n)]; }), 12)) +
    g2(fm('lpr', t('price') + ' *', '') + curSel('lc2', 'USD')) + g2(fi('lof', t('offp'), 0, 'number', ' min="0" max="50"') + fi('lbd', t('beds'), 2, 'number', ' min="0"')) + g2(fi('lba', t('baths'), 1, 'number', ' min="0"') + fi('lar', t('area') + ' m²', '', 'number', ' min="0"')) + g2(fi('lfl', t('floor'), '', 'number', ' min="0"') + fi('lph2', t('l_phone'), D.phone, 'tel', ' dir="ltr"')) +
    fck('lfu', t('furn')) + '<h3 class="sh3">' + t('amenities') + '</h3>' + amenBoxes([]) + fta('lds', t('l_desc'), '') + ffile('limg', t('photos_opt'), 'image/*', true), onOk: function () {
      var p = num('lpr'), loc = v('lloc').split('|'), ds = v('lds') + ' ' + v('lte') + ' ' + v('lta'); if (p <= 0) return t('bad_amount'); if (foul(ds)) return t('bad_words'); if (!okPhone(v('lph2'))) return t('bad_phone');
      D.listings.unshift({ id: D.lid++, te: v('lte'), ta: v('lta'), g: +loc[0], d: +loc[1], ty: v('lty'), pr: p, c: v('lc2'), of: Math.max(0, Math.min(50, num('lof'))), tm: +v('ltm'), bd: num('lbd'), ba: num('lba'), ar: num('lar'), fl: num('lfl'), fu: v('lfu') ? 1 : 0, am: amenVal(), ds: v('lds'), ph: v('lph2'), dt: TODAY, st: 'av', b: null, u: null, imgs: files('limg').filter(function (f) { return f.src; }) });
      lg('listing', null, { d: 'TH-' + (D.lid - 1) }); toast(t('saved'));
    } });
  return 'keep';
};
A['del-listing'] = function (d) { if (!guard('listings', 'e')) return 'keep'; ask(t('del'), t('del_listing_p'), t('del'), function () { D.listings = D.listings.filter(function (x) { return x.id != d.id; }); toast(t('saved')); }, 'bad'); return 'keep'; };
A.lx = function (d) {
  var x = D.listings.find(function (z) { return z.id == d.id; }); if (!x) return 'keep'; var wa = x.ph.replace(/\D/g, '');
  sheet({ title: esc(ltitle(x)), wide: 1, body: (x.imgs.length ? '<div class="pgrid">' + x.imgs.map(function (i) { return '<img src="' + i.src + '" alt="">'; }).join('') + '</div>' : '') + '<p class="price"><b>' + fmtU(lprice(x)) + '</b> <span class="muted">/ ' + t('per_m') + '</span></p>' +
    kv([[t('location'), lloc(x)], [t('type'), t('ty_' + x.ty)], [t('lease_term'), t('tm' + x.tm)], [t('beds'), x.bd || '—'], [t('baths'), x.ba || '—'], [t('area'), x.ar ? x.ar + ' m²' : '—'], [t('floor'), x.fl || '—'], [t('furnished'), t(x.fu ? 'furn' : 'unfurn')], [t('listed'), fd(x.dt)], [t('ref'), 'TH-' + x.id]]) +
    (x.ap ? '<p class="muted">' + t('approx_rent') + ': ≈ ' + money(x.ap, x.c) + '</p>' : '') + '<h3 class="sh3">' + t('amenities') + '</h3><div class="chips wrap">' + (x.am.length ? x.am.map(function (a) { return '<span class="bd mute">' + t('am_' + a) + '</span>'; }).join('') : '—') + '</div>' + (x.items ? '<h3 class="sh3">' + t('unit_items') + '</h3><p>' + tx(x, 'items') + '</p>' : '') + '<p>' + (x.ds ? tx(x, 'ds') : esc(t('l_desc_def'))) + '</p>' + (x.b ? '<p class="muted sm">' + t('managed_by') + '</p>' : '') +
    '<div class="acts"><a class="btn pri" href="tel:' + esc(x.ph.replace(/[^\d+]/g, '')) + '">' + icon('phone') + '<span>' + t('call') + '</span></a><a class="btn ghost" href="https://wa.me/' + esc(wa) + '" target="_blank" rel="noopener">' + icon('msg') + '<span>WhatsApp</span></a>' + '</div>' });
  return 'keep';
};

/* ---------- Messages, reports, notifications ---------- */
A.thread = function (d) {
  if (!guard('inbox')) return 'keep';
  var w = threadWho(d.id), ms = D.msgs.filter(function (m) { return (d.id[0] === 'o' ? m.o : m.t) === d.id.slice(2); }).sort(function (a, b) { return a.at < b.at ? -1 : 1; });
  var ed = can('inbox', 'e');
  sheet({ title: (d.id[0] === 'o' ? t('owner') + ' · ' : '') + nm(w), wide: 1, body: msgBubbles(ms) + (ed ? fta('rp', t('reply'), '', t('write')) + '<div class="acts">' + btn('reply', 'send', t('send'), 'pri', d.id) + btn('block', w.blocked ? 'ok' : 'lock', w.blocked ? t('unblock') : t('block'), 'ghost', d.id) + btn('report', 'flag', t('report'), 'ghost', ms.length ? ms[ms.length - 1].id : '', { k: 'msg' }) + '</div>' : '') });
  return 'keep';
};
A.reply = function (d) {
  if (!guard('inbox', 'e')) return 'keep'; var s = v('rp'); if (!s) { formErr(t('need_text')); return 'keep'; } if (foul(s)) { formErr(t('bad_words')); return 'keep'; }
  var m = { id: nid('m'), from: 'staff', by: me(), text: s, textAr: s, at: TODAY }; m[d.id[0] === 'o' ? 'o' : 't'] = d.id.slice(2); D.msgs.push(m); toast(t('sent')); A.thread(d); return 'keep';
};
A.block = function (d) { if (!guard('inbox', 'e')) return 'keep'; var w = threadWho(d.id); w.blocked = w.blocked ? 0 : 1; lg('block', w); closeSheet(); toast(w.blocked ? t('blocked_ok') : t('unblocked_ok')); };
A['send-msg'] = function () {
  var r = role(), x = r === 'tenant' ? myTenant() : r === 'owner' ? myOwner() : null; if (!x) return 'keep';
  if (x.blocked) { toast(t('you_blocked'), 'bad'); return 'keep'; }
  var s = v('msg'); if (!s) return formErr(t('need_text')); if (foul(s)) return formErr(t('bad_words'));
  var m = { id: nid('m'), from: r, text: s, textAr: s, at: TODAY }; m[r === 'owner' ? 'o' : 't'] = x.id; D.msgs.push(m); toast(t('sent'));
};
A.report = function (d) {
  sheet({ title: t('report'), body: '<p class="muted">' + t('why') + '</p><div class="radios">' + ['abuse', 'spam', 'wrong', 'priv'].map(function (w, i) { return '<label class="ck"><input type="radio" name="rw" value="' + w + '"' + (i ? '' : ' checked') + '><span>' + t('w_' + w) + '</span></label>'; }).join('') + '</div>' + fta('rt', t('details_opt'), ''), ok: t('send'), onOk: function () {
    var w = (document.querySelector('input[name="rw"]:checked') || {}).value; var it = d.k === 'msg' ? find(D.msgs, d.id) : d.k === 'ntf' ? find(D.nts, d.id) : D.listings.find(function (z) { return z.id == d.id; });
    D.rpts.unshift({ id: nid('x'), k: d.k, w: w, ref: d.id, text: (v('rt') || (it ? (it.text || ltitle(it)) : '')).slice(0, 200), at: TODAY, by: S.user ? (role() === 'admin' ? 'admin' : S.user.id || 'visitor') : 'visitor' });
    toast(t('report_ok'));
  } });
  return 'keep';
};
A['resolve-rpt'] = function (d) { if (!guard('inbox', 'e')) return 'keep'; D.rpts = D.rpts.filter(function (x) { return x.id !== d.id; }); toast(t('saved')); };
A['close-req'] = function (d) { if (!guard('inbox', 'e')) return 'keep'; find(D.reqs, d.id).status = 'done'; toast(t('saved')); };
A['send-ntf'] = function () {
  if (!guard('notifications', 'c')) return 'keep'; var s = v('ntext'), to = v('nto'); if (!s) return formErr(t('need_text')); if (foul(s)) return formErr(t('bad_words'));
  var n = to === 'all' ? activeLeases().length : to.indexOf('b:') === 0 ? activeLeases(to.slice(2)).length : 1;
  D.nts.unshift({ id: nid('n'), to: to, k: v('nk'), text: s, textAr: s, at: TODAY }); lg('ntf', null, { c: n }); toast(tf('ntf_sent', { n: n }));
};
A['data-req'] = function (d) {
  var r = role(), x = r === 'tenant' ? myTenant() : r === 'owner' ? myOwner() : emp();
  sheet({ title: t('rq_' + d.k), body: '<p class="muted">' + t('rqp_' + d.k) + '</p>' + fta('rqt', d.k === 'fix' ? t('what_fix') + ' *' : t('details_opt'), ''), ok: t('send_req'), onOk: function () {
    if (d.k === 'fix' && !v('rqt')) return t('need_text'); var q = { id: nid('q'), kind: d.k, text: v('rqt'), at: TODAY, status: 'open' }; q[r === 'tenant' ? 't' : r === 'owner' ? 'o' : 'e'] = x.id; if (r !== 'tenant') q.email = x.email;
    D.reqs.unshift(q); lg('req', x, { k: d.k }); toast(t('req_sent'));
  } });
  return 'keep';
};
A['delete-me'] = function () {
  if (!v('delok')) return formErr(t('need_del_ok'));
  var r = role(); ask(t('del_acc'), t('del_confirm'), t('del_go'), function () { if (r === 'tenant') eraseTenant(myTenant()); if (r === 'owner') eraseOwner(myOwner()); A.signout(); setTimeout(function () { toast(t('deleted_ok')); }, 30); }, 'bad');
  return 'keep';
};

/* ---------- Employees and permissions ---------- */
function empForm(e) { e = e || {}; return nameF('en', 'ea', e) + g2(fi('ee', t('email') + ' *', e.email, 'email', ' dir="ltr"') + fi('ep', t('phone'), e.phone, 'tel', ' dir="ltr"')) + g2(fi('et', t('job') + ' (EN)', e.titleEn) + fi('eta', t('job') + ' (عربي)', e.titleAr, 'text', ' dir="rtl" lang="ar"')); }
function grantable(m, a) { return role() === 'admin' || (can('staff_rights', 'e') && !isOpt(m) && can(m, a)); }
/* May I change this employee? Never myself, never somebody who may do more than I may. The server decides again, with what each of us sees. */
function covers(x) { return role() === 'admin' || (role() === 'staff' && x.id !== S.user.id && !(x.allB && !emp().allB) && MODS.every(function (m) { return m[1].split('').every(function (a) { return !(x.perm[m[0]] || {})[a] || can(m[0], a); }); })); }
A['add-emp'] = function () {
  if (!guard('employees', 'c')) return 'keep';
  sheet({ title: t('add_emp'), wide: 1, body: empForm() + fsel('etp', t('apply_tpl'), [['', t('no_perms')]].concat(Object.keys(TPL).map(function (k) { return [k, t(k)]; })), '') + '<p class="muted sm">' + t('emp_after') + '</p>' + accSection('e'), onOk: function () {
    var n = nameV('en', 'ea'), e = v('ee').toLowerCase(); if (!n) return t('need_name'); if (!e) return t('need_fields'); if (!okEmail(e)) return t('bad_email'); if (D.employees.some(function (z) { return z.email === e; })) return t('dup_email');
    var ae = accCheck('e', null, e); if (ae) return ae;
    var perm = v('etp') ? P(TPL[v('etp')]) : {}; for (var m in perm) for (var a in perm[m]) if (!grantable(m, a)) delete perm[m][a];
    var x = { id: nid('e'), en: n.en, ar: n.ar, email: e, phone: v('ep'), on: true, created: TODAY, titleEn: v('et'), titleAr: v('eta') || v('et'), perm: perm };
    accApply('e', x); D.employees.push(x); lg('emp_add', x); toast(addedMsg(x)); go('employee', x.id);
  } });
  return 'keep';
};
A['edit-emp'] = function (d) {
  if (!guard('employees', 'e')) return 'keep'; if (role() === 'staff' && S.user.id === d.id) { toast(t('perm_self'), 'bad'); return 'keep'; }
  var x = E(d.id); sheet({ title: t('edit'), wide: 1, body: empForm(x), onOk: function () { var n = nameV('en', 'ea'), e = v('ee').toLowerCase(); if (!n) return t('need_name'); if (!okEmail(e)) return t('need_fields'); if (D.employees.some(function (z) { return z !== x && z.email === e; })) return t('dup_email'); x.en = n.en; x.ar = n.ar; x.email = e; x.phone = v('ep'); x.titleEn = v('et'); x.titleAr = v('eta'); toast(t('saved')); } });
  return 'keep';
};
function permEdit(id) { if (role() === 'staff' && S.user.id === id) { toast(t('perm_self'), 'bad'); return null; } if (!guard('staff_rights', 'e')) return null; if (!covers(E(id))) { toast(t('perm_more'), 'bad'); return null; } return E(id); }
A['perm-all'] = function (d) { var x = permEdit(d.id); if (!x) return 'keep'; MODS.forEach(function (m) { m[1].split('').forEach(function (a) { if (grantable(m[0], a)) { x.perm[m[0]] = x.perm[m[0]] || {}; x.perm[m[0]][a] = 1; } }); }); lg('perm', x); toast(t('perm_saved')); };
A['perm-none'] = function (d) { var x = permEdit(d.id); if (!x) return 'keep'; x.perm = {}; lg('perm', x); toast(t('perm_saved')); };

/* ---------- Settings ---------- */
A['save-rate'] = function () { if (!can('settings', 'e')) { toast(t('noperm'), 'bad'); return 'keep'; } var r = num('rate'); if (r < 100 || r > 100000) { toast(t('bad_rate'), 'bad'); return 'keep'; } D.rate = r; lg('rate_set', null, { r: r }); toast(t('saved')); };
A['save-acct'] = function () { if (!can('settings', 'e')) { toast(t('noperm'), 'bad'); return 'keep'; } var a = v('acct'); if (!a) { toast(t('need_fields'), 'bad'); return 'keep'; } D.acct = a; var q = (PF.qr || [])[0]; if (q && q.src) D.qr = q.src; toast(t('saved')); };
A['crit-edit'] = function (d) { if (!can('settings', 'e')) return 'keep'; var c = D.criteria.find(function (z) { return z.k === d.id; }); sheet({ title: t('rename'), body: fi('ce', 'English *', c.en) + fi('ca', 'العربية *', c.ar, 'text', ' dir="rtl" lang="ar"'), onOk: function () { if (!v('ce') || !v('ca')) return t('need_fields'); c.en = v('ce'); c.ar = v('ca'); toast(t('saved')); } }); return 'keep'; };
A['crit-add'] = function () { if (!can('settings', 'e')) return 'keep'; sheet({ title: t('add_crit'), body: fi('ce', 'English *', '') + fi('ca', 'العربية *', '', 'text', ' dir="rtl" lang="ar"'), onOk: function () { if (!v('ce') || !v('ca')) return t('need_fields'); D.criteria.push({ k: 'c' + (++D.seq), en: v('ce'), ar: v('ca'), on: true }); toast(t('saved')); } }); return 'keep'; };

/* ---------- Tenant actions ---------- */
A['t-pay'] = function () {
  var x = myTenant(), l = x && curLease(x.id); if (!l || l.status !== 'active') return 'keep';
  var a = num('pa'), f = (PF.proof || [])[0]; if (a <= 0) return formErr(t('bad_amount')); if (!f) return formErr(t('need_proof'));
  D.pays.push({ id: nid('p'), l: l.id, t: x.id, b: l.b, amt: a, cur: v('pc'), rt: D.rate, month: v('pm'), date: TODAY, method: 'superqi', status: 'pending', proof: { n: f.n, src: f.src }, rc: { t: 1, o: 1 }, by: null });
  lg('pay_sent', x); toast(t('receipt_sent')); navTo('thome');
};
A['t-maint'] = function () {
  var x = myTenant(), l = x && curLease(x.id); if (!l) return 'keep'; var s = v('mr'), e = document.getElementById('mr_err');
  if (!s) { e.textContent = t('need_text'); return 'keep'; } if (foul(s)) { e.textContent = t('bad_words'); return 'keep'; }
  D.maint.unshift({ id: nid('w'), b: l.b, u: l.u, locEn: '', locAr: '', en: s, ar: s, amt: 0, cur: 'USD', status: 'new', imgs: (PF.mimg || []).filter(function (f) { return f.src; }), at: TODAY, by: null, t: x.id, src: 'tenant' });
  lg('maint_req', x); toast(t('req_sent')); navTo('thome');
};

/* Empty one text field. The field hears it like typing (input), and as a finished edit (change) when the person leaves it without typing again. */
A['clr'] = function (d, b) {
  var e = b && b.parentNode.querySelector('input,textarea'); if (!e || e.disabled || e.readOnly) return 'keep';
  e.focus(); e.value = ''; e.clrd = true; e.dispatchEvent(new Event('input', { bubbles: true })); return 'keep';
};
document.addEventListener('mousedown', function (e) { if (e.target.closest && e.target.closest('.clr')) e.preventDefault(); }); // the field keeps the keyboard open
document.addEventListener('change', function (e) { e.target.clrd = false; }, true);
document.addEventListener('focusout', function (e) { if (e.target.clrd) { e.target.clrd = false; e.target.dispatchEvent(new Event('change', { bubbles: true })); } });

/* ---------- Wiring ---------- */
function applyTheme() { var r = document.documentElement; if (!S.theme || S.theme === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', S.theme); }
function softResults() { if (CUR.results) { var el = document.getElementById('results'); if (el) patch(el, CUR.results()); } }
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-act]'); if (!b || b.disabled || b.tagName === 'A') return;
  var d = Object.assign({}, b.dataset), fn = A[d.act]; if (!fn) return;
  e.preventDefault(); S._err = false;
  if (d.via === 'q' || ((d.act === 'nav' || d.act === 'open') && SH)) closeSheet();
  var res = fn(d, b);
  if (res === 'keep' || S._err) { S._err = false; return; }
  render();
});
document.addEventListener('submit', function (e) { var f = e.target.getAttribute('data-form'); if (!f || !A[f]) return; e.preventDefault(); S._err = false; A[f](); if (!S._err) render(); S._err = false; });
var stT;
document.addEventListener('input', function (e) {
  var el = e.target, k = el.getAttribute('data-search');
  if (el.hasAttribute && el.hasAttribute('data-money')) moneyInput(el);
  else if (el.hasAttribute && (el.hasAttribute('data-num') || el.type === 'tel')) {
    var nv = latin(el.value); if (el.type !== 'tel') nv = nv.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1');
    if (nv !== el.value) { var ps = el.selectionStart; el.value = nv; try { el.setSelectionRange(ps, ps); } catch (x) {} }
  }
  if (k) { F(k).q = el.value; clearTimeout(stT); stT = setTimeout(softResults, 120); return; }
  var rf = el.getAttribute('data-rf'); if (rf && el.tagName === 'INPUT') { RF()[rf] = el.value.replace(/,/g, ''); clearTimeout(stT); stT = setTimeout(softResults, 150); }
});
document.addEventListener('change', function (e) {
  var el = e.target, a;
  if ((a = el.getAttribute('data-fsel'))) { var p = a.split('|'); F(p[0])[p[1]] = el.value; if (p[0] === 'reports') { render(); return; } softResults(); return; }
  if ((a = el.getAttribute('data-rf')) && el.tagName === 'SELECT') { var f = RF(); f[a] = a === 'g' || a === 'd' ? +el.value : el.value; if (a === 'g') f.d = -1; render(); return; }
  if ((a = el.getAttribute('data-file'))) {
    var st = el.closest('#sheet') ? SH.files : PF, multi = el.multiple, list = Array.prototype.slice.call(el.files || []).slice(0, 8), out = [], left = list.length, key = a;
    if (!left) return;
    list.forEach(function (f, i) { readFile(f, function (r) { out[i] = r; if (--left === 0) { out = out.filter(Boolean);   // in the order they were chosen
      st[key] = multi ? (st[key] || []).concat(out).slice(0, 8) : out.slice(0, 1); refreshFiles(); } }); });
    el.value = ''; return;
  }
  if ((a = el.getAttribute('data-perm'))) {
    var q = a.split('|'), x = permEdit(q[0]); if (!x || !grantable(q[1], q[2])) { if (x) toast(t('perm_cant'), 'bad'); el.checked = !el.checked; return; }
    x.perm[q[1]] = x.perm[q[1]] || {}; if (el.checked) x.perm[q[1]][q[2]] = 1; else delete x.perm[q[1]][q[2]];
    if (el.checked && q[2] !== 'v') x.perm[q[1]].v = 1; if (!el.checked && q[2] === 'v') x.perm[q[1]] = {};
    lg('perm', x); toast(t('perm_saved')); render(); return;
  }
  if ((a = el.getAttribute('data-tpl'))) { var y = permEdit(a); if (!y || !el.value) return; var pm = P(TPL[el.value]); for (var m in pm) for (var ac in pm[m]) if (!grantable(m, ac)) delete pm[m][ac]; y.perm = pm; lg('perm', y); toast(t('perm_saved')); render(); return; }
  if ((a = el.getAttribute('data-crit'))) { if (!can('settings', 'e')) return; D.criteria.find(function (c) { return c.k === a; }).on = el.checked; toast(t('saved')); render(); return; }
  if ((a = el.getAttribute('data-ls'))) { if (!guard('listings', 'e')) { render(); return; } D.listings.find(function (z) { return z.id == a; }).st = el.value; toast(t('saved')); return; }
  if ((a = el.getAttribute('data-lo'))) { if (!guard('listings', 'e')) { render(); return; } D.listings.find(function (z) { return z.id == a; }).of = Math.max(0, Math.min(50, +el.value || 0)); toast(t('saved')); return; }
  if (el.id === 'f_tl') { var nc = document.getElementById('nd_c'); if (nc) nc.hidden = !el.checked; return; }   // a contract file belongs to a lease
  if (el.getAttribute('data-accw')) { var w = document.getElementById('accw'); if (w) w.hidden = !el.checked; return; }
  if ((a = el.getAttribute('data-cons')) && a === 'docs' && !el.checked) {
    el.checked = true; var zz = role() === 'tenant' ? myTenant() : myOwner();
    ask(t('docs_off_t'), t('docs_off_p'), t('withdraw'), function () { setCons(zz, 'docs', 0); zz.cons.at = TODAY; zz.cons.how = 'app'; lg('cons', zz); S.cons[ukey()] = 0; toast(t('cons_docs_off'), 'info'); }, 'bad'); return;
  }
  if ((a = el.getAttribute('data-cons'))) {
    var z = role() === 'tenant' ? myTenant() : myOwner(), msg = setCons(z, a, el.checked); z.cons.at = TODAY; z.cons.how = 'app'; lg('cons', z); toast(msg ? t(msg) : t('saved'), msg ? 'info' : 'ok'); render(); return;
  }
  if (el.getAttribute('data-lsync')) { leaseSync(el); return; }
  if (el.getAttribute('data-dep') && SH && SH.dep) SH.dep();
});
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && SH) { closeSheet(); } });
function fromHash() { var h = location.hash.replace('#', ''), k = { privacy: 'priv', terms: 'terms', 'delete-account': 'del' }[h]; if (k) { S.legal = k; if (S.user) go('legal'); else S.view = { p: 'legal' }; render(); } }
window.addEventListener('hashchange', fromHash);
