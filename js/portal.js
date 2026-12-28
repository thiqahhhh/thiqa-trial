/* Sign-in, consent, account, legal pages, and the owner, tenant and visitor screens */
var POL = {
  priv: [['pol_p1h', 'pol_p1'], ['pol_p2h', 'pol_p2'], ['pol_p3h', 'pol_p3'], ['pol_p4h', 'pol_p4'], ['pol_p5h', 'pol_p5'], ['pol_p6h', 'pol_p6']],
  terms: [['pol_t1h', 'pol_t1'], ['pol_t2h', 'pol_t2'], ['pol_t3h', 'pol_t3'], ['pol_t4h', 'pol_t4']]
};
function foul(s) { return /\b(idiot|stupid|bastard|fuck\w*|shit)\b|(^|[\s،.])(غبي|حمار|كلب|حقير)(?=$|[\s،.!])/i.test(s); }
function topBar() {
  return '<header class="top plain"><div class="tin"><div class="mbrand show">' + logo() + '<b>Thiqa</b></div><span class="grow"></span><div class="tact"><button class="pill" data-act="lang" lang="' + (ar() ? 'en' : 'ar') + '">' + (ar() ? 'English' : 'العربية') + '</button></div></div></header>';
}
function legalLinks(del) { return '<div class="lnks">' + btn('legal', '', t('priv'), 'link', null, { k: 'priv' }) + btn('legal', '', t('terms'), 'link', null, { k: 'terms' }) + (del ? btn('legal', '', t('del_page'), 'link', null, { k: 'del' }) : '') + '</div>'; }

/* ---------- Sign in ---------- */
function pLogin() {
  var demo = [['admin', null, 'shield', 'r_admin', 'd_admin'], ['staff', 'e1', 'badge', 'r_staff', 'd_staff1'], ['staff', 'e2', 'badge', 'r_staff', 'd_staff2'], ['staff', 'e3', 'badge', 'r_staff', 'd_staff3'],
    ['owner', 'o1', 'key', 'r_owner', 'd_owner'], ['owner', 'o4', 'key', 'r_owner', 'd_owner_p'], ['tenant', D.demoTenant, 'home', 'r_tenant', 'd_tenant'], ['visitor', null, 'tag', 'r_visitor', 'd_visitor']];
  return topBar() + '<main class="auth"><div class="hero-brand">' + logo() + '<h1>Thiqa <span>ثقة</span></h1><p>' + t('brand_full') + '</p></div>' +
    '<section class="card"><h2>' + t('signin') + '</h2><form data-form="signin" novalidate>' + fi('le', t('login_id'), '', 'text', ' autocomplete="username" autocapitalize="off" spellcheck="false" dir="ltr"') + fi('lc', t('password'), '', 'password', ' autocomplete="current-password"') +
    '<p class="err" id="pg_err" role="alert"></p><button class="btn pri wide" type="submit">' + t('signin') + '</button></form><p class="muted sm">' + t('signin_hint') + '</p></section>' +
    '<section class="card"><h2>' + t('demo') + '</h2><p class="muted">' + t('demo_p') + '</p><div class="list flat">' + demo.map(function (d) {
      var who = d[1] ? (d[0] === 'staff' ? E(d[1]) : d[0] === 'owner' ? O(d[1]) : TN(d[1])) : null;
      return row({ act: 'demo', r: d[0], id: d[1] }, '<span class="si">' + icon(d[2]) + '</span>', t(d[3]) + (who ? ' · ' + nm(who) : ''), t(d[4]), '');
    }).join('') + '</div></section>' + legalLinks(true) + '</main>';
}
/* ---------- Consent gate (first sign-in) ---------- */
function pGate() {
  var r = role(), x = r === 'tenant' ? myTenant() : r === 'owner' ? myOwner() : null, c = x ? x.cons : {};
  /* Required items first, optional ones apart. Nothing required is ticked in advance. */
  return topBar() + '<main class="auth"><section class="card gate"><h2>' + t('gate_t') + '</h2><p class="muted sm">' + t(x ? 'gate_p' : 'gate_p_staff') + '</p>' +
    '<div class="consbox"><p class="cb-h">' + t('required') + '</p>' + fck('g_req', '<span class="ctext">' + t('c_req') + '</span>') + (x ? fck('g_docs', '<span class="ctext">' + t('c_docs') + '</span>') : '') + '</div>' +
    (x ? '<div class="consbox"><p class="cb-h">' + t('optional') + '</p>' + fck('g_push', '<span class="ctext">' + t('c_push') + '</span>', c.push) + '</div>' : '') +
    '<p class="muted xs">' + t('gate_legal') + '</p>' + legalLinks() + '<p class="err" id="pg_err" role="alert"></p><div class="acts">' + btn('consent', 'ok', t('continue'), 'pri') + btn('signout', 'logout', t('signout'), 'ghost') + '</div></section></main>';
}

/* ---------- Legal pages (open to everyone, also before sign-in) ---------- */
function polBody(k) { return POL[k].map(function (x) { return '<h3>' + t(x[0]) + '</h3><p>' + t(x[1]) + '</p>'; }).join(''); }
function pLegal(out) {
  var k = S.legal || 'priv', body;
  if (k === 'del') body = '<section class="card"><h2>' + t('del_page') + ' · Thiqa</h2><p>' + t('del_pub') + '</p><p class="muted">' + t('del_what') + '</p><p class="muted">' + t('del_keep') + '</p>' + fi('dq', t('email'), '', 'email', ' dir="ltr"') + '<p class="err" id="pg_err" role="alert"></p>' + btn('del-req', 'send', t('send_req'), 'pri') + '</section>';
  else body = '<section class="card legal"><h2>' + t(k) + '</h2><p class="muted">' + t('pol_draft') + '</p>' + polBody(k) + '</section>';
  var h = '<div class="ph">' + ib('legal-x', 'back', t('back')).replace('class="ib"', 'class="ib back flipi"') + '<div class="pt"><h1>' + (k === 'del' ? t('del_page') : t(k)) + '</h1></div></div>' + body + support();
  return out ? topBar() + '<main class="auth">' + h + '</main>' : h;
}
function support() { return card(t('support'), '<p class="phone">' + tel(D.phone) + '</p><p class="muted sm">' + t('demoph') + '</p>'); }

/* ---------- Account and privacy (every role) ---------- */
function pAccount() {
  var r = role(), h = ph(t('n_account'), t('r_' + r)), who = r === 'staff' ? emp() : r === 'owner' ? myOwner() : r === 'tenant' ? myTenant() : null;
  if (r === 'visitor') return h + support() + card(t('priv'), polBody('priv')) + card(t('terms'), polBody('terms')) + '<div class="acts">' + btn('signout', 'user', t('signin'), 'pri') + '</div>';
  h += card('', srow(who ? avatar(who) : '<span class="av">' + icon('shield') + '</span>', meName(), who ? ltr(who.email) : 'admin@example.com', btn('signout', 'logout', t('signout'), 'ghost sm')));
  h += card(t('display'), '<div class="setrow"><span>' + t('theme') + '</span>' + seg('theme', [['auto', t('th_auto')], ['light', t('th_light')], ['dark', t('th_dark')]], S.theme || 'auto') + '</div>');
  if (r === 'tenant' || r === 'owner') {
    var c = who.cons;
    h += card(t('choices'), '<div class="consbox"><p class="cb-h">' + t('required') + '</p>' + fck('c_docs', '<span class="ctext">' + t('c_docs') + '</span>', c.docs, ' data-cons="docs"') + '<p class="muted xs">' + t('docs_req_h') + '</p></div><div class="consbox"><p class="cb-h">' + t('optional') + '</p>' + fck('c_push', '<span class="ctext">' + t('c_push') + '</span>', c.push, ' data-cons="push"') + '</div><p class="muted xs">' + t('choices_p') + ' ' + tf('cons_last', { d: consWhen(c) }) + '</p>');
    h += card(t('my_data'), '<p class="muted">' + (r === 'tenant' ? t('my_data_p') : t('my_data_po')) + '</p><div class="acts">' + btn('data-req', 'file', t('rq_copy'), 'ghost', null, { k: 'copy' }) + btn('data-req', 'edit', t('rq_fix'), 'ghost', null, { k: 'fix' }) + '</div>');
  }
  h += card(t('priv'), legalLinks(true)) + support();
  if (r === 'admin') h += card(t('del_acc'), '<p class="muted">' + t('del_admin') + '</p>');
  else if (r === 'staff') h += card(t('del_acc'), '<p class="muted">' + t('del_staff') + '</p>' + btn('data-req', 'trash', t('del_ask'), 'ghost', null, { k: 'del' }));
  else h += card(t('del_acc'), '<p>' + t('del_1') + '</p><p class="muted">' + t('del_what') + '</p><p class="muted">' + t('del_keep') + '</p>' + fck('delok', t('del_ok')) + '<p class="err" id="pg_err" role="alert"></p>' + btn('delete-me', 'trash', t('del_go'), 'bad'));
  return h;
}

/* ---------- Owner: messages ---------- */
function msgBubbles(ms) {
  return ms.length ? '<div class="chat">' + ms.map(function (m) { var mine = (role() === 'tenant' || role() === 'owner') ? m.from !== 'staff' : m.from === 'staff'; return '<div class="bub' + (mine ? ' me' : '') + '"><p>' + tx(m, 'text') + '</p><small>' + (m.from === 'staff' ? (role() === 'tenant' || role() === 'owner' ? t('mgmt') : whoName(m.by)) : '') + ' ' + fd(m.at) + '</small></div>'; }).join('') + '</div>' : empty(t('nomsg'), 'msg');
}
function composer(act) { return '<div class="compose">' + fta('msg', t('message'), '', t('write')) + '<p class="err" id="pg_err" role="alert"></p><div class="acts">' + btn(act, 'send', t('send'), 'pri') + '</div></div>'; }
function pOMsg() {
  var o = myOwner(), ms = D.msgs.filter(function (m) { return m.o === o.id; }).sort(function (a, b) { return a.at < b.at ? -1 : 1; });
  var h = ph(t('n_messages'), t('omsg_sub'));
  h += card(t('to_mgmt'), msgBubbles(ms) + (o.blocked ? '<div class="notice bad">' + icon('lock') + '<p>' + t('you_blocked') + '</p></div>' : composer('send-msg')));
  var ns = D.nts.filter(function (n) { return n.to === 'o:' + o.id; });
  if (ns.length) h += card(t('notices'), '<div class="list flat">' + ns.map(ntfRow).join('') + '</div>');
  return h + support();
}

/* ---------- Tenant ---------- */
function myNotices(x) {
  var l = curLease(x.id), bid = l && l.b;
  return D.nts.filter(function (n) { return n.to === 'all' || n.to === bid || n.to === 'b:' + bid || n.to === 't:' + x.id; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
}
function ntfRow(n) { return '<div class="row static"><span class="si ' + (n.k === 'rem' ? 'warn' : n.k === 'mnt' ? 'info' : '') + '">' + icon('bell') + '</span><span class="rm"><span class="rt">' + tx(n, 'text') + '</span><span class="rs">' + t('k_' + n.k) + ' · ' + fd(n.at) + '</span></span><span class="rr">' + ib('report', 'flag', t('report'), { k: 'ntf', id: n.id }) + '</span></div>'; }
function pTHome() {
  var x = myTenant(), l = curLease(x.id), h = ph(tf('hello', { n: nm(x) }), l ? unitName(U(l.u)) : t('no_lease'));
  if (!l || l.status !== 'active') return h + card('', empty(t('t_nolease'), 'home')) + support();
  var s = rentStatus(l), pend = hasPending(l), left = leftAmt(l);
  var tone = s === 'paid' ? 'ok' : s === 'late' ? 'bad' : 'gold';
  h += '<section class="card hero rent ' + tone + '"><p class="eyebrow">' + tf('rent_for', { m: fmo(CM) }) + '</p><p class="hamt">' + (s === 'paid' ? t('paid_thanks') : money(left, l.cur)) + '</p><p>' + (s === 'paid' ? tf('paid_on', { m: fmo(CM) }) : (s === 'late' ? t('t_late') : tf('t_due', { d: fd(CM + '-' + pad(Math.min(l.due, 28))) }))) + '</p>' +
    (pend ? '<div class="notice gold">' + icon('clock') + '<p>' + t('t_pending') + '</p></div>' : '') + (s !== 'paid' ? '<div class="acts">' + btn('nav', 'wallet', t('pay_now'), 'gold', null, { p: 'tpay' }) + '</div>' : '') + '</section>';
  h += '<div class="minis">' + mini(t('rent'), money(l.rent, l.cur)) + mini(t('due_day_l'), l.due) + mini(t('end'), endTxt(l)) + '</div>';
  var ns = myNotices(x);
  h += card(t('notices'), ns.length ? '<div class="list flat">' + ns.slice(0, 6).map(ntfRow).join('') + '</div>' : empty(t('no_notices'), 'bell'));
  var mm = D.maint.filter(function (m) { return m.t === x.id; });
  if (mm.length) h += card(t('my_requests'), maintList(mm));
  return h;
}
function pTPay() {
  var x = myTenant(), l = curLease(x.id), h = ph(t('n_pay'), t('pay_sub'));
  if (!l || l.status !== 'active') return h + card('', empty(t('t_nolease'), 'wallet'));
  var left = leftAmt(l), months = [[CM, fmo(CM)], [nextMonth(CM), fmo(nextMonth(CM))]];
  h += card(t('pay_how'), '<ol class="steps"><li>' + t('pay_s1') + '</li><li>' + t('pay_s2') + '</li><li>' + t('pay_s3') + '</li></ol><div class="qrrow"><div class="qr">' + (D.qr ? '<img src="' + D.qr + '" alt="QR">' : icon('wallet')) + '</div><div>' + (D.acct ? '<p class="muted sm">' + t('acct') + '</p><p class="acct" dir="ltr">' + esc(D.acct) + '</p>' + btn('copy-acct', 'file', t('copy'), 'ghost sm') : '<p class="muted">' + t('acct_none') + '</p>') + '</div></div><p class="muted sm">' + t('pay_outside') + '</p>');
  h += card(t('send_receipt'), g2(fm('pa', t('amount'), left ? Math.round(left) : Math.round(l.rent)) + curSel('pc', l.cur)) + fsel('pm', t('month'), months, left ? CM : nextMonth(CM)) + ffile('proof', t('receipt_photo') + ' *', 'image/*,application/pdf') + '<p class="err" id="pg_err" role="alert"></p><button class="btn pri wide" data-act="t-pay">' + t('send_receipt') + '</button><p class="muted sm">' + t('receipt_note') + '</p>');
  return h;
}
function pTHist() {
  var x = myTenant(), ps = D.pays.filter(function (p) { return p.t === x.id && p.rc.t; }).slice().reverse();
  return ph(t('n_history'), t('hist_sub')) + card('', payList(ps, false));
}
function pTLease() {
  var x = myTenant(), ls = tenantLeases(x.id), l = curLease(x.id), h = ph(t('n_lease'), l ? unitName(U(l.u)) : '');
  if (l) h += card(t('cur_lease'), kv([[t('unit'), unitName(U(l.u))], [t('address'), tx(B(l.b), 'addr')], [t('period'), period(l)], [t('rent'), money(l.rent, l.cur)], [t('due_day_l'), l.due], [t('terms'), tx(l, 'terms')], [t('status'), bd('ls_' + l.status)]]));
  h += card(t('documents'), docList(x.docs, 'me', x.id) + '<p class="muted sm">' + t('my_docs_note') + '</p>');
  var past = ls.filter(function (z) { return z !== l; });
  if (past.length) h += card(t('past_leases'), '<div class="list flat">' + past.map(function (z) { return srow('<span class="si">' + icon('door') + '</span>', unitName(U(z.u)), fd(z.start) + ' – ' + fd(z.moveOut || z.end), bd('ls_' + z.status)); }).join('') + '</div>');
  return h;
}
function pTHelp() {
  var x = myTenant(), l = curLease(x.id), ms = D.msgs.filter(function (m) { return m.t === x.id; }).sort(function (a, b) { return a.at < b.at ? -1 : 1; });
  var h = ph(t('n_help'), t('help_sub'));
  if (l && l.status === 'active') h += card(t('req_repair'), fta('mr', t('what_wrong') + ' *', '', t('what_wrong_ph')) + ffile('mimg', t('photos_opt'), 'image/*', true) + '<p class="err" id="mr_err" role="alert"></p>' + btn('t-maint', 'wrench', t('send_req'), 'pri'));
  h += card(t('to_mgmt'), msgBubbles(ms) + (x.blocked ? '<div class="notice bad">' + icon('lock') + '<p>' + t('you_blocked') + '</p></div>' : composer('send-msg')));
  return h + support();
}

/* ---------- Visitor: public rentals ---------- */
function ltitle(x) { var c = ar() ? x.ta : x.te; if (c) return c; var d = GV[x.g][2][x.d]; return t('ty_' + x.ty) + (x.bd ? ' · ' + x.bd + ' ' + t('beds_s') : '') + ' · ' + (ar() ? d[1] : d[0]); }
function lloc(x) { var d = GV[x.g][2][x.d]; return esc(ar() ? d[1] + '، ' + GV[x.g][1] : d[0] + ', ' + GV[x.g][0]); }
function lprice(x) { return toUSD(x.pr, x.c) * (1 - x.of / 100); }
var RDEF = { g: -1, d: -1, ty: '', grp: '', bd: 0, tm: '', pmin: '', pmax: '', fu: 0, nw: 0, of: 0, so: 'new' };
function RF() { if (!S.f.rentals || S.f.rentals.so == null) S.f.rentals = Object.assign({}, RDEF); return S.f.rentals; }
function lfilt() {
  var f = RF(), cv = S.cur === 'IQD' ? D.rate : 1, a = f.pmin ? +f.pmin / cv : 0, z = f.pmax ? +f.pmax / cv : 1e12, nw = addDays(TODAY, -14);
  return D.listings.filter(function (x) { var p = lprice(x); return x.st === 'av' && (f.g < 0 || x.g == f.g) && (f.d < 0 || x.d == f.d) && ptFit(x.ty === 'villa' && f.ty !== 'villa' ? 'house' : x.ty, { pt: f.ty, grp: f.grp }) && (!f.bd || (f.bd == 4 ? x.bd >= 4 : x.bd == f.bd)) && (!f.tm || x.tm <= +f.tm) && p >= a && p <= z && (!f.fu || x.fu) && (!f.nw || x.dt >= nw) && (!f.of || x.of > 0); })
    .sort(function (p, q) { return f.so === 'lo' ? lprice(p) - lprice(q) : f.so === 'hi' ? lprice(q) - lprice(p) : (q.dt > p.dt ? 1 : q.dt < p.dt ? -1 : 0); });
}
var TYI = { apt: 'bldg', house: 'home', villa: 'home', shop: 'tag', office: 'badge', clinic: 'plus' };
function lcard(x) {
  var nw = x.dt >= addDays(TODAY, -14), im = x.imgs && x.imgs[0], wa = x.ph.replace(/\D/g, '');
  return '<article class="lcard"><button class="lph"' + attr({ act: 'lx', id: x.id }) + ' aria-label="' + t('details') + '">' + (im ? '<img src="' + im.src + '" alt="">' : icon(TYI[x.ty] || 'bldg')) + '<span class="tags">' + (nw ? '<b class="bd info">' + t('new_l') + '</b>' : '') + (x.of ? '<b class="bd gold">−' + x.of + '%</b>' : '') + '</span></button>' +
    '<div class="lb"><h3>' + esc(ltitle(x)) + '</h3><p class="muted">' + icon('pin') + lloc(x) + '</p><p class="price"><b>' + fmtU(lprice(x)) + '</b>' + (x.of ? ' <s>' + fmtU(toUSD(x.pr, x.c)) + '</s>' : '') + ' <span class="muted">/ ' + t('per_m') + '</span></p>' +
    '<p class="sm">' + ptBadge(x.ty === 'villa' ? 'house' : x.ty) + '</p><p class="muted sm">' + [x.bd ? x.bd + ' ' + t('beds_s') : '', x.ba && x.bd ? x.ba + ' ' + t('baths_s') : '', x.ar ? x.ar + ' m²' : '', x.fl ? t('floor') + ' ' + x.fl : '', t(x.fu ? 'furn' : 'unfurn')].filter(Boolean).join(' · ') + '</p>' +
    '<div class="acts"><a class="btn pri sm" href="tel:' + esc(x.ph.replace(/[^\d+]/g, '')) + '">' + icon('phone') + '<span>' + t('call') + '</span></a><a class="btn ghost sm" href="https://wa.me/' + esc(wa) + '" target="_blank" rel="noopener">' + icon('msg') + '<span>WhatsApp</span></a>' + btn('lx', 'eye', t('details'), 'ghost sm', x.id) + '</div></div></article>';
}
function rentalsBody() {
  var f = RF(), dl = f.g >= 0 ? GV[f.g][2] : [];
  var h = '<section class="card filters">' + ptChips(f) + '<div class="g3 f1">' + '<label class="fl"><span>' + t('governorate') + '</span><span class="pk"><select data-rf="g"><option value="-1">' + t('all_govs') + '</option>' + GV.map(function (g, i) { return '<option value="' + i + '"' + (i == f.g ? ' selected' : '') + '>' + (ar() ? g[1] : g[0]) + '</option>'; }).join('') + '</select></span></label>' +
    '<label class="fl"><span>' + t('district') + '</span><span class="pk"><select data-rf="d"' + (f.g < 0 ? ' disabled' : '') + '><option value="-1">' + t('all_dist') + '</option>' + dl.map(function (d, i) { return d[3] && !D.listings.some(function (x) { return x.g === f.g && x.d === i; }) ? '' : '<option value="' + i + '"' + (i == f.d ? ' selected' : '') + '>' + areaNm(d) + '</option>'; }).join('') + '</select></span></label>' +
    '<label class="fl"><span>' + t('sort') + '</span><select data-rf="so">' + [['new', 'so_new'], ['lo', 'so_lo'], ['hi', 'so_hi']].map(function (k) { return '<option value="' + k[0] + '"' + (f.so === k[0] ? ' selected' : '') + '>' + t(k[1]) + '</option>'; }).join('') + '</select></label></div>' +
    '<div class="g3 f2"><label class="fl"><span>' + t('p_from') + ' (' + S.cur + ')</span>' + clrW('<input type="text" data-money dir="ltr" data-rf="pmin" value="' + esc(grp(f.pmin)) + '" inputmode="numeric" autocomplete="off">') + '</label><label class="fl"><span>' + t('p_to') + ' (' + S.cur + ')</span>' + clrW('<input type="text" data-money dir="ltr" data-rf="pmax" value="' + esc(grp(f.pmax)) + '" inputmode="numeric" autocomplete="off">') + '</label>' +
    '<label class="fl"><span>' + t('lease_term') + '</span><select data-rf="tm"><option value="">' + t('tm_all') + '</option>' + [1, 6, 12, 24].map(function (n) { return '<option value="' + n + '"' + (f.tm == n ? ' selected' : '') + '>' + t('tmu' + n) + '</option>'; }).join('') + '</select></label></div>' +
    '<div class="chips wrap">' + (f.grp === 'com' ? [] : [1, 2, 3, 4]).map(function (n) { return rchip('bd', n, f.bd == n, n + (n === 4 ? '+' : '') + ' ' + t('beds_s')); }).join('') + rchip('fu', 1, f.fu, t('furn')) + rchip('nw', 1, f.nw, t('new_l')) + rchip('of', 1, f.of, t('offers')) + '</div>' +
    '<div class="frow"><b id="rcount"></b>' + btn('rf-reset', '', t('reset'), 'ghost sm') + '</div></section>';
  return h + results(function () { var rs = lfilt(); setTimeout(function () { var c = document.getElementById('rcount'); if (c) c.textContent = tf('n_results', { n: rs.length }); }, 0); return rs.length ? '<div class="lgrid">' + rs.map(lcard).join('') + '</div>' : card('', empty(t('no_results'), 'tag')); });
}
function rchip(k, v, on, label) { return '<button class="chip' + (on ? ' on' : '') + '" aria-pressed="' + !!on + '"' + attr({ act: 'rchip', k: k, v: String(v) }) + '>' + label + '</button>'; }
/* Rental offers: every account sees this page. It shows only offer details: never tenants, documents, ratings or internal notes. */
function offersByBuilding() {
  var staff = role() === 'admin' || role() === 'staff', see = staff && (can('buildings') || can('listings'));
  var bs = D.buildings.map(function (b) { return { b: b, xs: D.listings.filter(function (x) { return x.b === b.id && x.st === 'av' && ptFit(x.ty, F('offers')); }).sort(function (p, q) { return lprice(p) - lprice(q); }) }; }).filter(function (z) { return z.xs.length; });
  var nu = bs.reduce(function (n, z) { return n + z.xs.length; }, 0);
  var bar = '<div class="tb"><div class="chips">' + ptBar('offers', F('offers')) + '</div></div>';
  if (!bs.length) return bar + card('', empty(t(F('offers').pt || F('offers').fr ? 'no_results' : 'no_offers'), 'home'));
  return bar + '<p class="count">' + tf('offers_sum', { u: nu, b: bs.length }) + '</p><div class="ogrid">' + bs.map(function (z) {
    var b = z.b, soon = see ? activeLeases(b.id).filter(function (l) { return l.end && daysBetween(TODAY, l.end) <= 60 && daysBetween(TODAY, l.end) >= 0; }) : [];
    return '<section class="card ocard"><div class="ch"><div><h2>' + nm(b) + (role() === 'owner' && ownsB(b.id) ? ' ' + bd('your_bldg', 'gold') : '') + '</h2><p class="muted sm">' + icon('pin') + ' ' + bAddr(b) + '</p></div>' + (see && can('buildings') ? btn('open', 'chev', t('open'), 'ghost sm', b.id, { p: 'building' }) : '') + '</div>' +
      '<p class="muted sm">' + tf('n_avail', { n: z.xs.length }) + (b.am.length ? ' · ' + b.am.map(function (a) { return t('am_' + a); }).join('، ') : '') + '</p><div class="olist">' + z.xs.map(function (x) {
        var u = U(x.u) || {};
        return '<div class="ounit"><div class="ou-h"><b>' + t('unit') + ' ' + esc(u.label || '') + '</b>' + bd('av_now') + '<span class="grow"></span><b class="price">' + fmtU(lprice(x)) + '<small class="muted"> / ' + t('per_m') + '</small></b></div>' +
          '<p class="sm">' + ptBadge(x.ty) + '</p><p class="muted sm">' + [t('floor') + ' ' + (x.fl || 0), x.bd ? x.bd + ' ' + t('beds_s') : '', x.ba ? x.ba + ' ' + t('baths_s') : '', x.ar ? grp(x.ar) + ' m²' : '', x.ap ? t('approx_rent') + ' ≈ ' + money(x.ap, x.c) : ''].filter(Boolean).join(' · ') + '</p>' +
          (x.ds ? '<p class="sm">' + tx(x, 'ds') + '</p>' : '') + (x.items ? '<p class="sm"><b>' + t('included') + ':</b> ' + tx(x, 'items') + '</p>' : '') +
          '<div class="acts">' + btn('lx', 'eye', t('details'), 'ghost sm', x.id) + '<a class="btn ghost sm" href="tel:' + esc(x.ph.replace(/[^\d+]/g, '')) + '">' + icon('phone') + '<span>' + t('call') + '</span></a>' + (see ? '<span class="muted xs">TH-' + x.id + ' · ' + tf('listed_since', { d: fd(x.dt) }) + '</span>' : '') + '</div></div>';
      }).join('') + '</div>' + (soon.length ? '<p class="muted xs">' + icon('clock') + ' ' + t('soon_staff') + ': ' + soon.map(function (l) { return esc(U(l.u).label) + ' (' + fd(l.end) + ')'; }).join('، ') + '</p>' : '') + '</section>';
  }).join('') + '</div>';
}
function pRentals() {
  var tab = S.tab.rentals || (role() === 'visitor' ? 'all' : 'bldg');
  return ph(t('n_rentals'), t('rentals_sub2')) + seg('rentals', [['bldg', t('by_building')], ['all', t('all_offers')]], tab) + (tab === 'bldg' ? results(offersByBuilding) : rentalsBody());
}

PAGES.account = pAccount; PAGES.legal = function () { return pLegal(false); }; PAGES.omsg = pOMsg; PAGES.profile = function () { return role() === 'owner' ? pOwner(true) : deny(); };
PAGES.thome = pTHome; PAGES.tpay = pTPay; PAGES.thist = pTHist; PAGES.tlease = pTLease; PAGES.thelp = pTHelp; PAGES.rentals = pRentals;
