/* Core state, helpers, shared components and the app shell */
var S = { lang: 'en', cur: 'USD', user: null, view: { p: 'login' }, stack: [], f: {}, tab: {}, dash: {}, cons: {} };
var SH = null, PF = {}, CUR = { results: null }, MISSING = {};
/* Pages that belong to one kind of account. Staff pages check permissions themselves. */
var ROLEP = { thome: ['tenant'], tpay: ['tenant'], thist: ['tenant'], tlease: ['tenant'], thelp: ['tenant'], omsg: ['owner'], profile: ['owner'],
  payouts: ['owner'], employees: ['admin', 'staff'], employee: ['admin', 'staff'], tenants: ['admin', 'staff'], tenant: ['admin', 'staff'], lease: ['admin', 'staff'], owners: ['admin', 'staff'], owner: ['admin', 'staff'],
  units: ['admin', 'staff'], accounts: ['admin', 'staff'], ratings: ['admin', 'staff'], rating: ['admin', 'staff'], tasks: ['admin', 'staff'], listings: ['admin', 'staff'], inbox: ['admin', 'staff'], settings: ['admin', 'staff'], search: ['admin', 'staff'],
  dashboard: ['admin', 'staff', 'owner'], buildings: ['admin', 'staff', 'owner'], building: ['admin', 'staff', 'owner'], unit: ['admin', 'staff', 'owner'], payments: ['admin', 'staff', 'owner'], maintenance: ['admin', 'staff', 'owner'], reports: ['admin', 'staff', 'owner'] };

function ar() { return S.lang === 'ar'; }
function t(k) { var v = T[k]; if (!v) { MISSING[k] = 1; return k; } return v[ar() ? 1 : 0]; }
function tl(k, lang) { var v = T[k]; return v ? v[lang === 'ar' ? 1 : 0] : k; }
function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (m, x) { return o[x] == null ? '' : o[x]; }); }
function tf(k, o) { return fill(t(k), o); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function nm(o) { return o ? esc(ar() ? (o.ar || o.en) : (o.en || o.ar)) : '—'; }
function tx(o, k) { var e = o[k + 'En'] != null && o[k + 'En'] !== '' ? o[k + 'En'] : o[k]; return esc(ar() ? (o[k + 'Ar'] || e) : (e || o[k + 'Ar'])); }

/* Money: amounts are stored in their own currency and converted only for display */
function toUSD(a, c, rt) { return c === 'IQD' ? a / (rt || D.rate) : a; }
function conv(a, c, rt) { c = c || 'USD'; if (c === S.cur) return a; return c === 'IQD' ? a / (rt || D.rate) : a * (rt || D.rate); }
function fmt(v) { var n = Math.round(v).toLocaleString('en-US'); return S.cur === 'USD' ? '$' + n : n + (ar() ? ' د.ع' : ' IQD'); }
function money(a, c, rt) { return fmt(conv(a, c, rt)); }
function inLease(a, c, l) { return c === l.cur ? a : c === 'IQD' ? a / D.rate : a * D.rate; }

var MON = { en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  ar: ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'] };
function fd(s) { if (!s) return '—'; return +s.slice(8, 10) + ' ' + MON[S.lang][+s.slice(5, 7) - 1] + ' ' + s.slice(0, 4); }
function fmo(m) { return MON[S.lang][+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4); }
function clock() { var d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }

/* Who is signed in, and what they may do. In the real app the server checks the same rules. */
function role() { return S.user && S.user.role; }
function ukey() { return S.user ? S.user.role + ':' + (S.user.id || '') : ''; }
function emp() { return role() === 'staff' ? E(S.user.id) : null; }
function myOwner() { return role() === 'owner' ? O(S.user.id) : null; }
function myTenant() { return role() === 'tenant' ? TN(S.user.id) : null; }
function can(m, a) { a = a || 'v'; var r = role(); if (r === 'admin') return true; if (r !== 'staff') return false; var e = emp(); return !!(e && e.on && e.perm[m] && e.perm[m][a]); }
function guard(m, a) { if (can(m, a)) return true; toast(t('noperm'), 'bad'); return false; }
function ownsB(bid) { var o = myOwner(), b = B(bid); return !!(o && b && b.ownerId === o.id); }
function visBuildings() { if (role() === 'owner') return D.buildings.filter(function (b) { return ownsB(b.id); }); return can('buildings') || can('tenants') || can('payments') || can('maintenance') || can('reports') || can('listings') ? D.buildings : []; }
/* The settings page has cards of several options; it opens for whoever holds one of them */
function setMay() { return can('settings', 'e') || can('money_rules', 'e') || can('audit'); }
function meName() { var r = role(); if (r === 'admin') return t('admin_name'); if (r === 'visitor') return t('r_visitor'); var o = r === 'staff' ? emp() : r === 'owner' ? myOwner() : myTenant(); return nm(o); }
function whoName(id) { if (!id) return '—'; if (id === 'admin') return t('admin_name'); var x = E(id) || O(id) || TN(id); return x ? nm(x) : '—'; }
function log(k, o) { D.log.unshift({ at: TODAY + ' ' + clock(), who: S.user ? (S.user.role === 'admin' ? 'admin' : S.user.id) : null, k: k, o: o || {} }); }

/* Leases, rent and ratings */
function tenantLeases(tid) { return group(D.leases, 't', tid).slice().sort(function (a, b) { return a.start < b.start ? 1 : -1; }); }
function activeLease(uid) { return group(D.leases, 'u', uid).find(function (l) { return l.status === 'active'; }); }
function curLease(tid) { var ls = group(D.leases, 't', tid); return ls.find(function (l) { return l.status === 'active'; }) || ls.find(function (l) { return l.status === 'pending'; }); }
function isCurrent(x) { return group(D.leases, 't', x.id).some(function (l) { return l.status === 'active' || l.status === 'pending'; }); }
function activeLeases(bid) { return (bid ? group(D.leases, 'b', bid) : D.leases).filter(function (l) { return l.status === 'active'; }); }
function monthPaid(l, m) { m = m || CM; return group(D.pays, 'l', l.id).filter(function (p) { return p.month === m && p.status === 'confirmed'; }).reduce(function (s, p) { return s + inLease(p.amt, p.cur, l); }, 0); }
function rentStatus(l, m) {
  m = m || CM; if (l.status !== 'active' || l.start.slice(0, 7) > m) return null;
  var p = monthPaid(l, m); if (p >= l.rent * 0.995) return 'paid'; if (p > 0) return 'part';
  var due = m + '-' + pad(Math.min(l.due, lastDay(+m.slice(0, 4), +m.slice(5, 7))));
  return TODAY > due ? 'late' : 'due';
}
function leftAmt(l) { return Math.max(0, l.rent - monthPaid(l)); }
function hasPending(l) { return group(D.pays, 'l', l.id).some(function (p) { return p.status === 'pending'; }); }
function expiring(l) { return l.status === 'active' && !!l.end && daysBetween(TODAY, l.end) <= 60; }
function endTxt(l) { return l.end ? fd(l.end) : t('open_ended'); }
function period(l) { return fd(l.start) + ' – ' + endTxt(l); }
function ratings(tid) { return group(D.ratings, 't', tid).slice().sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; }); }
function avgScore(r) { var ks = D.criteria.filter(function (c) { return r.sc[c.k]; }); if (!ks.length) return 0; return ks.reduce(function (s, c) { return s + r.sc[c.k]; }, 0) / ks.length; }
function grade(v) { return v >= 4.5 ? 'g1' : v >= 3.5 ? 'g2' : v >= 2.5 ? 'g3' : 'g4'; }
function unitName(u) { return nm(B(u.b)) + ' · ' + esc(u.label); }
function occupied(uid) { return !!activeLease(uid); }

/* Search */
/* Digits typed on an Arabic or Persian keyboard are ordinary digits everywhere in the app */
function latin(x) { return String(x == null ? '' : x).replace(/[\u0660-\u0669]/g, function (c) { return c.charCodeAt(0) - 0x660; }).replace(/[\u06F0-\u06F9]/g, function (c) { return c.charCodeAt(0) - 0x6F0; }).replace(/\u066B/g, '.').replace(/\u066C/g, ''); }
function norm(s) { return latin(s || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ًٌٍَُِّْ]/g, '').replace(/\s+/g, ' ').trim(); }
function digits(s) { return latin(s || '').replace(/\D/g, '').replace(/^(00964|964|0)/, ''); }
function matchQ(q, fields) {
  q = norm(q); if (!q) return true; var dq = digits(q);
  if (dq.length >= 4 && fields.some(function (f) { return digits(f).indexOf(dq) >= 0; })) return true;
  var all = fields.map(norm).join(' | ');
  return q.split(' ').every(function (w) { return all.indexOf(w) >= 0; });
}

/* Icons: simple line icons drawn with SVG */
var IC = {
  dash: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  bldg: '<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M16 9h2a2 2 0 0 1 2 2v10M2 21h20M8 7h4M8 11h4M8 15h4"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14 9l2 2"/>',
  badge: '<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M8 17a4 4 0 0 1 8 0"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 15h2M6 6V5a2 2 0 0 1 2-2h9"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  chart: '<path d="M3 3v18h18M7 15v3M11 10v8M15 12v6M19 6v12"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0"/>',
  msg: '<path d="M21 12a8 8 0 0 1-11.5 7.2L4 21l1.8-5.5A8 8 0 1 1 21 12z"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4"/>',
  home: '<path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6"/>',
  tag: '<path d="M20 12l-8 8-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  check: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12l3 3 5-6"/>',
  ok: '<path d="M5 12l5 5 9-10"/>',
  more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"/>',
  flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  pin: '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  door: '<path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17M3 21h18"/><circle cx="15" cy="12" r="1"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  alert: '<path d="M12 3l10 18H2zM12 10v4M12 17.5v.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  send: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', arr_in: '<path d="M12 4v13M6.5 11.5 12 17l5.5-5.5M5 21h14"/>', arr_out: '<path d="M12 17V4M6.5 9.5 12 4l5.5 5.5M5 21h14"/>', swap: '<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'
};
function icon(n, c) { return '<svg class="ic' + (c ? ' ' + c : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (IC[n] || '') + '</svg>'; }
function logo() { return '<span class="logo" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M7 26V11l9-6 9 6v15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M12 26v-8h8v8" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></span>'; }

/* Small components */
function initials(o) { var n = ar() ? (o.ar || o.en) : (o.en || o.ar); n = String(n || '?').replace(/^(Dr\.|د\.)\s*/, ''); var w = n.split(/\s+/); return esc((w[0] || '').charAt(0) + (w[1] ? w[1].charAt(0) : '')); }
function avatar(o, big) { return '<span class="av' + (big ? ' big' : '') + '" aria-hidden="true">' + initials(o) + '</span>'; }
function bd(k, tone) {
  var tn = tone || { ps_paid: 'ok', ps_part: 'warn', ps_due: 'info', ps_late: 'bad', ps_review: 'gold', ls_active: 'ok', ls_pending: 'info', ls_completed: 'mute', ls_terminated: 'bad', ls_cancelled: 'mute',
    ls_expiring: 'warn', pay_confirmed: 'ok', pay_pending: 'gold', pay_rejected: 'bad', m_new: 'info', m_awaiting: 'gold', m_progress: 'warn', m_done: 'ok', m_rejected: 'mute',
    o_active: 'ok', o_pending: 'gold', o_disabled: 'mute', av_now: 'ok', not_listed: 'mute', open_ended: 'info', acc_none_s: 'warn', rating_none_s: 'info', t_cur: 'ok', t_former: 'mute', k_open: 'info', k_done: 'ok', st_av: 'ok', st_rd: 'mute', acc_on: 'ok', acc_off: 'bad', blocked: 'bad' }[k] || 'mute';
  return '<span class="bd ' + tn + '">' + t(k) + '</span>';
}
function attr(o) { var s = ''; for (var k in o) if (o[k] != null && o[k] !== '') s += ' data-' + k + '="' + esc(o[k]) + '"'; return s; }
function btn(act, ic, label, tone, id, extra) { return '<button class="btn ' + (tone || 'ghost') + '"' + attr(Object.assign({ act: act, id: id }, extra || {})) + '>' + (ic ? icon(ic) : '') + '<span>' + label + '</span></button>'; }
function ib(act, ic, label, extra) { return '<button class="ib"' + attr(Object.assign({ act: act }, extra || {})) + ' aria-label="' + esc(label) + '" title="' + esc(label) + '">' + icon(ic) + '</button>'; }
function row(a, lead, title, sub, right) {
  return '<button class="row"' + attr(a) + '>' + (lead || '') + '<span class="rm"><span class="rt">' + title + '</span>' + (sub ? '<span class="rs">' + sub + '</span>' : '') + '</span>' +
    (right ? '<span class="rr">' + right + '</span>' : '') + (a.act ? icon('chev', 'flip chv') : '') + '</button>';
}
function srow(lead, title, sub, right) { return '<div class="row static">' + (lead || '') + '<span class="rm"><span class="rt">' + title + '</span>' + (sub ? '<span class="rs">' + sub + '</span>' : '') + '</span>' + (right ? '<span class="rr">' + right + '</span>' : '') + '</div>'; }
function ph(title, sub, actions, back, lead) {
  return '<div class="ph">' + (back ? ib('back', 'back', t('back'), { cls: '' }).replace('class="ib"', 'class="ib back flipi"') : '') + (lead || '') +
    '<div class="pt"><h1>' + title + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (actions ? '<div class="pa">' + actions + '</div>' : '') + '</div>';
}
function card(title, body, act) { return '<section class="card">' + (title ? '<div class="ch"><h2>' + title + '</h2>' + (act || '') + '</div>' : '') + body + '</section>'; }
function empty(msg, ic) { return '<div class="empty">' + icon(ic || 'list') + '<p>' + msg + '</p></div>'; }
function kv(items) { return '<dl class="kv">' + items.filter(Boolean).map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + (x[1] == null || x[1] === '' ? '—' : x[1]) + '</dd></div>'; }).join('') + '</dl>'; }
function seg(key, items, cur) { return '<div class="seg" role="tablist">' + items.map(function (x) { return '<button role="tab" aria-selected="' + (x[0] === cur) + '" class="' + (x[0] === cur ? 'on' : '') + '"' + attr({ act: 'seg', k: key, v: x[0] }) + '>' + x[1] + '</button>'; }).join('') + '</div>'; }
function bar(p, tone) { p = Math.max(0, Math.min(100, p)); return '<span class="bar ' + (tone || '') + '"><i style="width:' + p + '%"></i></span>'; }
function deny() { return card('', empty(t('noperm_page'), 'lock')); }
function link(p, id, label) { return '<button class="lk"' + attr({ act: 'open', p: p, id: id }) + '>' + label + '</button>'; }
function tel(n) { return n ? '<a class="lk" href="tel:' + esc(n.replace(/[^\d+]/g, '')) + '" dir="ltr">' + esc(n) + '</a>' : '—'; }
function ltr(s) { return '<span dir="ltr">' + esc(s) + '</span>'; }

/* Filters and lists */
var DEF = { tenants: { q: '', b: '', st: '', exp: 0 }, payments: { q: '', b: '', st: '', m: '', meth: '' }, maintenance: { q: '', b: '', st: 'open' }, units: { q: '', b: '', st: '' },
  owners: { q: '', st: '' }, buildings: { q: '', g: '' }, tasks: { q: '', st: 'open', mine: 0 }, search: { q: '', ty: 'all' }, employees: { q: '' }, rentals: {} };
function F(p) { if (!S.f[p]) S.f[p] = Object.assign({}, DEF[p] || { q: '' }); return S.f[p]; }
function tbar(k, phd, extra) { return '<div class="tb"><label class="sch">' + icon('search') + '<input type="search" data-search="' + k + '" value="' + esc(F(k).q) + '" placeholder="' + esc(phd) + '" aria-label="' + esc(phd) + '">' + clrB() + '</label>' + (extra ? '<div class="chips">' + extra + '</div>' : '') + '</div>'; }
function chips(k, key, opts, cur) { return opts.map(function (o) { return '<button class="chip' + (o[0] === cur ? ' on' : '') + '" aria-pressed="' + (o[0] === cur) + '"' + attr({ act: 'flt', k: k, key: key, v: o[0] }) + '>' + o[1] + '</button>'; }).join(''); }
function chipT(k, key, on, label) { return '<button class="chip' + (on ? ' on' : '') + '" aria-pressed="' + !!on + '"' + attr({ act: 'fltt', k: k, key: key }) + '>' + label + '</button>'; }
function selF(k, key, opts, cur, label) { return '<select class="chip sel" data-fsel="' + k + '|' + key + '" aria-label="' + esc(label) + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === cur ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; }
function bSel(k, cur) { return pickW(selF(k, 'b', [['', t('all_buildings')]].concat(visBuildings().map(function (b) { return [b.id, nm(b)]; })), cur, t('building')), 1); }
/* Long lists: the first part, and a button for more. The count above the list is always the full one. */
var MANY = 150;
function many(list, f) {
  var k = JSON.stringify([S.view, S.tab, S.f, S.lang]), n = S.more && S.more.k === k ? S.more.n : MANY;
  return list.slice(0, n).map(f).join('') + (list.length > n ? '<div class="acts center">' + btn('showmore', 'more', tf('show_more', { n: list.length - n }), 'ghost', null, { k: k, n: n + MANY * 2 }) + '</div>' : '');
}
/* Payments older than a year are fetched when a screen asks for them (live app); the demo already has everything */
function older(k, id) { return window.LIVE && LIVE.older ? LIVE.older(k, id || '') : ''; }
function results(fn) { CUR.results = fn; return '<div id="results">' + fn() + '</div>'; }
function count(n) { return '<p class="count">' + tf('n_results', { n: n }) + '</p>'; }

/* Form fields used in sheets and pages. Every field id starts with f_ */
/* A text field with a button that empties it. The button shows only while the field holds text (css: the field needs a placeholder, a space when it has none),
   so it is also right when the app itself fills or empties the field. A['clr'] does the rest. */
function clrB() { return '<button type="button" class="clr" data-act="clr" tabindex="-1" aria-label="' + esc(t('clear_f')) + '">' + icon('x') + '</button>'; }
function clrW(field) { return '<span class="cw">' + (/^<[^>]* placeholder=/.test(field) ? field : field.replace(/^<(input|textarea)/, '<$1 placeholder=" "')) + clrB() + '</span>'; }
function fi(id, label, val, type, more) {
  // a browser's own number box drops Arabic digits, so number fields are text boxes that accept digits only and open the number keypad
  if (type === 'number') { type = 'text'; more = (/inputmode/.test(more || '') ? '' : ' inputmode="decimal"') + ' data-num autocomplete="off" dir="ltr"' + (more || ''); }
  var plain = /^(date|month|time|file)$/.test(type || ''), f = '<input id="f_' + id + '"' + (plain ? '' : ' aria-labelledby="lb_' + id + '"') + ' type="' + (type || 'text') + '" value="' + esc(val == null ? '' : val) + '"' + (more || '') + '>';
  return '<label class="fl"><span id="lb_' + id + '">' + label + '</span>' + (plain ? f : clrW(f)) + '</label>'; }
function fsel(id, label, opts, val, more) { var s = '<select id="f_' + id + '"' + (more || '') + '>' + opts.map(function (o) { return o[0] === '__g' ? '<optgroup label="' + esc(o[1]) + '">' : o[0] === '__ge' ? '</optgroup>' : '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; return '<label class="fl"><span>' + label + '</span>' + (PK_IDS.test(id) ? pickW(s) : s) + '</label>'; }
function fta(id, label, val, ph) { return '<label class="fl"><span id="lb_' + id + '">' + label + '</span>' + clrW('<textarea id="f_' + id + '" aria-labelledby="lb_' + id + '" rows="3"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>' + esc(val || '') + '</textarea>') + '</label>'; }
function fck(id, label, on, more) { return '<label class="ck"><input type="checkbox" id="f_' + id + '"' + (on ? ' checked' : '') + (more || '') + '><span>' + label + '</span></label>'; }
function ffile(key, label, accept, multi) { return '<div class="fl"><span>' + label + '</span><label class="drop">' + icon('upload') + '<span>' + t('choose_files') + '</span><input type="file" data-file="' + key + '" accept="' + (accept || 'image/*,application/pdf') + '"' + (multi ? ' multiple' : '') + '></label><div class="files" id="fl_' + key + '"></div></div>'; }
function v(id) { var e = document.getElementById('f_' + id); if (!e) return ''; return e.type === 'checkbox' ? e.checked : String(e.value).trim(); }
function num(id) { var x = parseFloat(latin(v(id)).replace(/,/g, '')); return isFinite(x) ? x : 0; }
/* Money inputs: shown with thousands separators while typing; num() reads the plain number */
function grp(s) { s = latin(s).replace(/[^\d.]/g, ''); var i = s.indexOf('.'), a = i < 0 ? s : s.slice(0, i), b = i < 0 ? '' : '.' + s.slice(i + 1).replace(/\./g, '').slice(0, 2); a = a.replace(/^0+(?=\d)/, ''); return a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + b; }
function fm(id, label, val, more) { return '<label class="fl"><span id="lb_' + id + '">' + label + '</span>' + clrW('<input id="f_' + id + '" aria-labelledby="lb_' + id + '" type="text" inputmode="decimal" autocomplete="off" data-money dir="ltr" value="' + esc(val == null || val === '' ? '' : grp(val)) + '"' + (more || '') + '>') + '</label>'; }
function moneyInput(el) { var old = latin(el.value), pos = el.selectionStart == null ? old.length : el.selectionStart, keep = old.slice(0, pos).replace(/[^\d.]/g, '').length, nv = grp(old); if (nv === el.value) return; el.value = nv; var i = 0, n = 0; while (i < nv.length && n < keep) { if (/[\d.]/.test(nv[i])) n++; i++; } try { el.setSelectionRange(i, i); } catch (e) { } }
/* A name in both languages. Each field says its language, one of them is enough, and a name typed in the wrong field goes to its own. */
var AR_L = /[\u0621-\u064A\u066E-\u06D3]/, LA_L = /[A-Za-z]/;
function arOnly(s) { return AR_L.test(s || '') && !LA_L.test(s); }
function laOnly(s) { return LA_L.test(s || '') && !AR_L.test(s); }
function nameF(e, a, x, bld) {
  x = x || {}; var en = x.en || '', aa = x.ar || ''; if (arOnly(en) && laOnly(aa)) { var z = en; en = aa; aa = z; }
  if (arOnly(en)) { aa = aa || en; en = ''; } if (aa === en) aa = '';
  var E = fi(e, t(bld ? 'bname_en' : 'name_en'), en, 'text', ' dir="ltr" lang="en" autocomplete="off"'), R = fi(a, t(bld ? 'bname_ar' : 'name_ar'), aa, 'text', ' dir="rtl" lang="ar" autocomplete="off"');
  return g2(ar() ? R + E : E + R) + '<p class="muted sm nameh">' + t('name_h') + '</p>';
}
function nameV(e, a) {
  var en = v(e).replace(/\s+/g, ' '), aa = v(a).replace(/\s+/g, ' '); if ((arOnly(en) && laOnly(aa)) || (arOnly(en) && !aa) || (laOnly(aa) && !en)) { var z = en; en = aa; aa = z; }
  return en || aa ? { en: en || aa, ar: aa } : null;
}
function g2(a) { return '<div class="g2">' + a + '</div>'; }
function curSel(id, val) { return fsel(id, t('currency'), [['USD', 'USD'], ['IQD', 'IQD']], val || 'USD'); }

/* Sheet: one dialog at a time. onOk returns an error message to keep it open. */
function sheet(o) {
  SH = { onOk: o.onOk, files: {} };
  var el = document.getElementById('sheet');
  el.innerHTML = '<div class="scrim" data-act="sheet-x"></div><div class="panel' + (o.wide ? ' wide' : '') + '" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="sh_t">' +
    '<div class="sh_h"><h2 id="sh_t">' + o.title + '</h2>' + ib('sheet-x', 'x', t('close')) + '</div><div class="sh_b">' + o.body + '<p class="err" id="sh_err" role="alert"></p></div>' +
    (o.onOk ? '<div class="sh_f"><button class="btn ghost" data-act="sheet-x">' + t('cancel') + '</button><button class="btn ' + (o.tone || 'pri') + '" data-act="sheet-ok">' + (o.ok || t('save')) + '</button></div>' : '') + '</div>';
  stackTables(el); el.hidden = false; document.body.classList.add('lock'); clearTimeout(toastT); document.getElementById('toast').className = '';
  setTimeout(function () { if (!SH || el.hidden || (window.pickOpen && pickOpen()) || (el.contains(document.activeElement) && /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName))) return; /* already in a field: the cursor stays there */ var f = el.querySelector(o.focus || '.sh_b input:not([type=checkbox]):not([type=file]):not([type=radio]),.sh_b select,.sh_b textarea'); var pn = el.querySelector('.panel'); if (f) f.focus(); else if (pn) pn.focus(); }, 40);
}
function closeSheet() { var el = document.getElementById('sheet'); el.hidden = true; el.innerHTML = ''; SH = null; document.body.classList.remove('lock'); }
function formErr(m) { S._err = true; var e = document.getElementById(SH ? 'sh_err' : 'pg_err'); if (e) { e.textContent = m; e.scrollIntoView({ block: 'nearest' }); } }
function ask(title, msg, ok, fn, tone) { sheet({ title: title, body: '<p>' + msg + '</p>', ok: ok, tone: tone || 'pri', onOk: fn, focus: '.sh_f .btn:last-child' }); }
var toastT;
function toast(m, tone) { var el = document.getElementById('toast'); el.textContent = m; el.className = 'show ' + (tone || 'ok'); clearTimeout(toastT); toastT = setTimeout(function () { el.className = ''; }, 2800); }

/* Navigation */
function go(p, id, keep) { if (!keep) S.stack.push(S.view); S.view = { p: p, id: id }; }
function back() { S.view = S.stack.pop() || { p: home() }; }
function home() { var r = role(); return r === 'tenant' ? 'thome' : r === 'visitor' ? 'rentals' : 'dashboard'; }
function navTo(p, flt) { S.stack = []; S.view = { p: p }; if (flt) { S.f[p] = Object.assign({}, DEF[p] || {}, flt); if (flt.tab) S.tab[p] = flt.tab; } }
var PARENT = { rating: 'ratings', building: 'buildings', unit: 'buildings', units: 'buildings', tenant: 'tenants', lease: 'tenants', owner: 'owners', employee: 'employees' };
function navItems() {
  var r = role();
  if (r === 'tenant') return [['thome', 'home', 'n_home'], ['tpay', 'wallet', 'n_pay'], ['thist', 'receipt', 'n_history'], ['tlease', 'door', 'n_lease'], ['thelp', 'msg', 'n_help'], ['rentals', 'tag', 'n_rentals']];
  if (r === 'owner') return [['dashboard', 'dash', 'n_dash'], ['buildings', 'bldg', 'n_mybldg'], ['maintenance', 'wrench', 'n_maint'], ['payments', 'wallet', 'n_payments'], ['reports', 'chart', 'n_reports'], ['omsg', 'msg', 'n_messages'], ['rentals', 'tag', 'n_rentals'], ['profile', 'user', 'n_profile']];
  if (r === 'visitor') return [['rentals', 'tag', 'n_rentals']];
  return [['dashboard', 'dash', 'n_dash', 1, 'g_over'], ['buildings', 'bldg', 'n_buildings', can('buildings'), 'g_prop'], ['tenants', 'users', 'n_tenants', can('tenants'), 'g_prop'],
    ['owners', 'key', 'n_owners', can('owners'), 'g_prop'], ['ratings', 'star', 'n_ratings', can('ratings'), 'g_prop'], ['payments', 'wallet', 'n_payments', can('payments'), 'g_ops'], ['maintenance', 'wrench', 'n_maint', can('maintenance'), 'g_ops'],
    ['tasks', 'check', 'n_tasks', can('tasks'), 'g_ops'], ['listings', 'tag', 'n_listings', can('listings'), 'g_ops'], ['rentals', 'home', 'n_rentals', 1, 'g_ops'], ['reports', 'chart', 'n_reports', can('reports'), 'g_co'],
    ['inbox', 'msg', 'n_inbox', can('inbox') || can('notifications', 'c'), 'g_co'], ['employees', 'badge', 'n_employees', can('employees'), 'g_co'], ['accounts', 'lock', 'n_accounts', can('accounts'), 'g_co'], ['settings', 'sliders', 'n_settings', setMay(), 'g_co']]
    .filter(function (x) { return x[3]; });
}
function activeNav() { var p = S.view.p; if (role() === 'owner' && (p === 'building' || p === 'unit')) return 'buildings'; return PARENT[p] || p; }
function canSearch() { return role() === 'admin' || (role() === 'staff' && (can('tenants') || can('owners') || can('buildings'))); }
function quickAdds() {
  if (role() !== 'admin' && role() !== 'staff') return [];
  return [['add-tenant', 'users', 'add_tenant', can('tenants', 'c')], ['add-owner', 'key', 'add_owner', can('owners', 'c')], ['add-building', 'bldg', 'add_building', can('buildings', 'c')],
    ['add-payment', 'wallet', 'record_payment', can('payments', 'c')], ['add-maint', 'wrench', 'add_maint', can('maintenance', 'c')], ['add-task', 'check', 'add_task', can('tasks', 'c')],
    ['add-listing', 'tag', 'add_listing', can('listings', 'c')]].filter(function (x) { return x[3]; });
}

function shell(pg) {
  var items = navItems(), act = activeNav(), r = role(), gl = '';
  var side = '<aside class="side"><div class="brand">' + logo() + '<div><b>Thiqa</b><small>' + t('brand_sub') + '</small></div></div><nav class="snav" aria-label="' + t('nav') + '">' +
    items.map(function (x) { var h = (x[4] && x[4] !== gl ? '<p class="sg">' + t(x[4]) + '</p>' : ''); gl = x[4] || gl; return h + '<button class="' + (x[0] === act ? 'on' : '') + '"' + attr({ act: 'nav', p: x[0] }) + (x[0] === act ? ' aria-current="page"' : '') + '>' + icon(x[1]) + '<span>' + t(x[2]) + '</span>' + badgeFor(x[0]) + '</button>'; }).join('') +
    '</nav><button class="suser"' + attr({ act: 'nav', p: 'account' }) + '>' + (S.user.id && r !== 'admin' ? avatar(r === 'staff' ? emp() : r === 'owner' ? myOwner() : myTenant() || { en: '?' }) : '<span class="av">' + icon('user') + '</span>') + '<span><b>' + meName() + '</b><small>' + t('r_' + r) + '</small></span></button></aside>';
  var adds = quickAdds();
  var top = '<header class="top"><div class="tin"><div class="mbrand">' + logo() + '<b>Thiqa</b></div>' +
    (canSearch() ? '<button class="sbox"' + attr({ act: 'nav', p: 'search' }) + ' aria-label="' + t('search_all') + '">' + icon('search') + '<span>' + t('search_all') + '</span></button>' : '<span class="grow"></span>') +
    '<div class="tact">' + (adds.length ? '<button class="btn pri sm dnew"' + attr({ act: 'quick' }) + '>' + icon('plus') + '<span>' + t('new') + '</span></button>' : '') +
    '<button class="pill" data-act="lang" lang="' + (ar() ? 'en' : 'ar') + '" aria-label="' + (ar() ? 'English' : 'العربية') + '"><span class="lg-l">' + (ar() ? 'English' : 'العربية') + '</span><span class="lg-s">' + (ar() ? 'EN' : 'ع') + '</span></button>' +
    '<span class="cur" role="group" aria-label="' + t('currency') + '"><button class="' + (S.cur === 'USD' ? 'on' : '') + '" data-act="cur" data-v="USD" aria-pressed="' + (S.cur === 'USD') + '">USD</button><button class="' + (S.cur === 'IQD' ? 'on' : '') + '" data-act="cur" data-v="IQD" aria-pressed="' + (S.cur === 'IQD') + '">IQD</button></span>' +
    (r === 'visitor' ? '<button class="btn gold sm" data-act="signout">' + t('signin') + '</button>' : ib('nav', 'user', t('n_account'), { p: 'account' }).replace('class="ib"', 'class="ib acc"')) + '</div></div></header>';
  var bottom = '';
  if (items.length > 1) {
    var vis = items.length > 5 ? items.slice(0, 4) : items, more = items.length > 5;
    var moreOn = more && !vis.some(function (x) { return x[0] === act; });
    bottom = '<nav class="bottom" aria-label="' + t('nav') + '">' + vis.map(function (x) { return '<button class="' + (x[0] === act ? 'on' : '') + '"' + attr({ act: 'nav', p: x[0] }) + (x[0] === act ? ' aria-current="page"' : '') + '>' + icon(x[1]) + '<span>' + t(x[2]) + '</span>' + badgeFor(x[0]) + '</button>'; }).join('') +
      (more ? '<button class="' + (moreOn ? 'on' : '') + '" data-act="more">' + icon('more') + '<span>' + t('more') + '</span>' + (items.slice(4).some(function (x) { return badgeFor(x[0]); }) ? '<em class="nb dot" aria-hidden="true"></em>' : '') + '</button>' : '') + '</nav>';
  }
  var fab = adds.length ? '<button class="fab" data-act="quick" aria-label="' + t('new') + '">' + icon('plus') + '</button>' : '';
  return '<div class="shell' + (items.length > 1 ? ' nav' : ' solo') + '">' + (items.length > 1 ? side : '') + '<div class="main">' + top + '<main class="page" id="page">' + pg + '</main></div>' + bottom + fab + '</div>';
}
function badgeFor(p) {
  var n = 0, r = role();
  if (p === 'payments' && can('payments', 'e')) n = D.pays.filter(function (x) { return x.status === 'pending'; }).length;
  if (p === 'maintenance' && r === 'owner') n = D.maint.filter(function (m) { return m.status === 'awaiting' && ownsB(m.b); }).length;
  if (p === 'inbox' && can('inbox')) n = D.rpts.length + D.reqs.filter(function (q) { return q.status === 'open'; }).length;
  if (p === 'tasks' && can('tasks')) n = D.tasks.filter(function (k) { return k.status === 'open' && k.due < TODAY; }).length;
  return n ? '<em class="nb">' + n + '</em>' : '';
}

var PAGES = {};
/* The consent screen: once per sign-in, and again whenever a tenant or owner has not accepted the required document consent */
function needGate() { var r = role(); if (r === 'visitor') return false; if (!S.cons[ukey()]) return true; var x = r === 'tenant' ? myTenant() : r === 'owner' ? myOwner() : null; return !!(x && !x.cons.docs); }
/* Redraw only what changed. Replacing the whole page on every tap made names blink, sent sideways lists back to their start,
   closed open menus and lost the keyboard. The new page is compared with the one on screen, and only the differences are applied. */
function patch(box, html) { var tp = document.createElement('template'); tp.innerHTML = html; stackTables(tp.content); patchKids(box, tp.content); }
/* Wide tables: on a phone each line becomes a block with the name on top and every figure under its own label (css: .stk) */
function stackTables(root) {
  root.querySelectorAll('table.tbl').forEach(function (tb) {
    var h = tb.querySelectorAll('thead th'); if (h.length < 5 || tb.classList.contains('fin-oj') || tb.classList.contains('matrix')) return;
    tb.classList.add('stk');
    tb.querySelectorAll('tbody tr').forEach(function (r) { for (var i = 0; i < r.cells.length; i++) if (h[i] && h[i].textContent && r.cells.length === h.length) r.cells[i].setAttribute('data-l', h[i].textContent); });
  });
}
function patchKids(a, b) {
  var x = a.firstChild, y = b.firstChild;
  while (y) {
    var ny = y.nextSibling, nx = x && x.nextSibling;
    if (!x) a.appendChild(y);
    else if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName || (x.nodeType === 1 && (x.id !== y.id || (x.nodeName === 'INPUT' && x.type !== y.type)))) a.replaceChild(y, x);
    else if (x.nodeType !== 1) { if (x.data !== y.data) x.data = y.data; }
    else patchEl(x, y);
    x = nx; y = ny;
  }
  while (x) { var z = x.nextSibling; a.removeChild(x); x = z; }
}
/* An answer that arrives late redraws the page by itself. It must not undo what the person has typed or ticked meanwhile: a field they changed keeps
   its content as long as the page has no new value for it. Every other redraw puts the page's own values in, as before (a sent message empties its box). */
var LATE = false;
function lateRender() { LATE = true; try { render(); } finally { LATE = false; } }
function typedOver(x, y, k) {
  if (!LATE) return false;
  if (k === 'INPUT') return x.type === 'checkbox' || x.type === 'radio' ? x.checked !== x.defaultChecked && x.defaultChecked === y.hasAttribute('checked') : x.type !== 'file' && x.value !== x.defaultValue && x.defaultValue === y.defaultValue;
  if (k === 'TEXTAREA') return x.value !== x.defaultValue && x.defaultValue === y.defaultValue;
  if (k !== 'SELECT') return false;
  var own = function (z) { var o = z.querySelector('option[selected]') || z.querySelector('option'); return o ? o.value : ''; }; return x.value !== own(x) && own(x) === own(y) && !!Array.prototype.find.call(y.options, function (o) { return o.value === x.value; });
}
function patchEl(x, y) {
  var i, at = y.attributes, k = x.nodeName, typed = typedOver(x, y, k), has = typed && k !== 'INPUT' ? x.value : null;
  for (i = 0; i < at.length; i++) if (x.getAttribute(at[i].name) !== at[i].value) x.setAttribute(at[i].name, at[i].value);
  for (i = x.attributes.length - 1; i >= 0; i--) { var n = x.attributes[i].name; if (!y.hasAttribute(n) && !(k === 'DETAILS' && n === 'open')) x.removeAttribute(n); }
  if (typed && k === 'INPUT') return;
  if (typed) { patchKids(x, y); if (x.value !== has) x.value = has; return; }
  if (k === 'INPUT') { if (x.type === 'checkbox' || x.type === 'radio') x.checked = y.hasAttribute('checked'); else if (x.type !== 'file' && x.value !== y.value) x.value = y.value; return; }
  if (k === 'TEXTAREA') { patchKids(x, y); if (x.value !== y.defaultValue) x.value = y.defaultValue; return; }
  var sel = k === 'SELECT' ? y.value : null;
  if (k === 'svg' || k === 'SVG') { if (x.innerHTML !== y.innerHTML) x.innerHTML = y.innerHTML; return; }
  patchKids(x, y);
  if (sel !== null && x.value !== sel) x.value = sel;
}
function render() {
  document.documentElement.lang = S.lang; document.documentElement.dir = ar() ? 'rtl' : 'ltr';
  var app = document.getElementById('app'), key = role() + JSON.stringify(S.view) + S.lang, y = window.scrollY;
  CUR.results = null;
  var html;
  if (!S.user) html = S.view.p === 'legal' ? pLegal(true) : pLogin();
  else if (needGate()) html = pGate();
  else { var fn = PAGES[S.view.p], need = ROLEP[S.view.p]; html = shell(fn && (!need || need.indexOf(role()) >= 0) ? fn() : deny()); }
  if (S._k === key && app.firstChild) patch(app, html); else { app.innerHTML = html; stackTables(app); }
  /* month charts open at the latest month */
  app.querySelectorAll('.cols').forEach(function (c) { if (!c._end) { c._end = 1; c.scrollLeft = ar() ? -9999 : 9999; } });
  if (S._k !== key) PF = {}; refreshFiles();
  if (S._k !== key) { window.scrollTo(0, 0); S._k = key; } else window.scrollTo(0, y);
}
