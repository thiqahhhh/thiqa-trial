/* Pages for the admin, employees and owners */
function monthLeases(bids) { return (bids ? [].concat.apply([], bids.map(function (b) { return activeLeases(b); })) : activeLeases()).filter(function (l) { return l.start.slice(0, 7) <= CM; }); }
function scopeIds() { return visBuildings().map(function (b) { return b.id; }); }
function collect(bids) {
  var r = { e: 0, c: 0, n: { paid: 0, part: 0, due: 0, late: 0 }, due: 0, late: 0 };
  monthLeases(bids || scopeIds()).forEach(function (l) {
    var rent = toUSD(l.rent, l.cur), p = toUSD(Math.min(monthPaid(l), l.rent), l.cur), s = rentStatus(l);
    r.e += rent; r.c += p; r.n[s]++; if (s === 'late') r.late += rent - p; else if (s !== 'paid') r.due += rent - p;
  });
  r.pct = r.e ? Math.round(r.c / r.e * 100) : 0; return r;
}
function fmtU(usd) { return fmt(S.cur === 'USD' ? usd : usd * D.rate); }
/* Occupied units; not a number when the occupancy of one of them is hidden from this person, so the screen says so instead of counting it as vacant */
function occN(us) { return us.some(function (u) { return u.hidOcc; }) ? NaN : us.filter(function (u) { return occupied(u.id); }).length; }
function nv(n) { return typeof n === 'number' && isNaN(n) ? t('hid') : n; }
function pc(n) { return n == null || isNaN(n) ? t('hid') : n + '%'; }
function vacT(u) { return u.hidOcc ? t('hid') : t('vacant'); }
function openMaint(m) { return m.status === 'new' || m.status === 'awaiting' || m.status === 'progress'; }
function statCard(c) {
  return '<button class="stat"' + attr({ act: 'nav', p: c.nav[0], flt: JSON.stringify(c.nav[1]) }) + '><span class="si ' + (c.tone || '') + '">' + icon(c.ic) + '</span><span class="sl">' + t(c.l) + '</span><b class="sv">' + nv(c.v) + '</b>' + (c.s ? '<span class="ss">' + c.s + '</span>' : '') + '</button>';
}
function mini(label, val) { return '<div class="mini"><span>' + label + '</span><b>' + nv(val) + '</b></div>'; }

/* ---------- Dashboard ---------- */
function dashCards() {
  var c = [], occ = occN(D.units), col = collect();
  var add = function (k, l, v, s, ic, tone, p, f) { c.push({ k: k, l: l, v: v, s: s, ic: ic, tone: tone, nav: [p, f || {}] }); };
  if (can('buildings')) {
    add('buildings', 'k_buildings', D.buildings.length, '', 'bldg', '', 'buildings');
    add('units', 'k_units', D.units.length, '', 'door', '', 'units', { st: '' });
    add('occ', 'k_occ', occ, pc(Math.round(occ / D.units.length * 100)), 'door', 'ok', 'units', { st: 'occ' });
    add('vac', 'k_vac', D.units.length - occ, '', 'door', 'warn', 'units', { st: 'vac' });
  }
  if (can('owners')) { var po = D.owners.filter(function (o) { return o.status === 'pending'; }).length; add('owners', 'k_owners', D.owners.length, po ? tf('k_pending', { n: po }) : '', 'key', '', 'owners', po ? { st: 'pending' } : {}); }
  if (can('tenants')) {
    var cur = 0, past = 0, ex = 0; D.tenants.forEach(function (x) { if (x.deleted) return; if (isCurrent(x)) cur++; else past++; });
    activeLeases().forEach(function (l) { if (expiring(l)) ex++; });
    add('tcur', 'k_tcur', cur, '', 'users', '', 'tenants', { tab: 'cur' });
    add('tpast', 'k_tpast', past, '', 'users', 'mute', 'tenants', { tab: 'past' });
    add('exp', 'k_exp', ex, t('k_exp_sub'), 'cal', 'warn', 'tenants', { tab: 'cur', exp: 1 });
  }
  if (can('payments')) {
    add('due', 'k_due', col.n.due + col.n.part, fmtU(col.due), 'wallet', 'info', 'payments', { tab: 'month', st: 'due' });
    add('late', 'k_late', col.n.late, fmtU(col.late), 'alert', 'bad', 'payments', { tab: 'month', st: 'late' });
    add('recv', 'k_recv', fmtU(col.c), isNaN(col.pct) ? '' : tf('k_recv_sub', { p: col.pct }), 'ok', 'ok', 'payments', { tab: 'hist', m: CM, st: 'confirmed' });
    add('review', 'k_review', D.pays.filter(function (p) { return p.status === 'pending'; }).length, '', 'receipt', 'gold', 'payments', { tab: 'review' });
  }
  if (can('maintenance')) { var aw = D.maint.filter(function (m) { return m.status === 'awaiting'; }).length; add('mopen', 'k_mopen', D.maint.filter(openMaint).length, aw ? tf('k_await', { n: aw }) : '', 'wrench', '', 'maintenance', { st: 'open' }); }
  if (can('tasks')) { var ov = D.tasks.filter(function (k) { return k.status === 'open' && k.due < TODAY; }).length; add('tasks', 'k_tasks', D.tasks.filter(function (k) { return k.status === 'open'; }).length, ov ? tf('k_overdue', { n: ov }) : '', 'check', ov ? 'bad' : '', 'tasks', { st: 'open' }); }
  return c;
}
function collectCard(c, title) {
  var tile = function (k, n, tone, st) { return '<button class="hs ' + tone + '"' + attr({ act: 'nav', p: 'payments', flt: JSON.stringify({ tab: 'month', st: st }) }) + '><b>' + n + '</b><span>' + t(k) + '</span></button>'; };
  return heroCard(title || tf('collect_t', { m: fmo(CM) }), fmtU(c.c), tf('hero_of', { e: fmtU(c.e) }), c.pct, t('rate_col'),
    '<div class="hero-l"><span>' + t('hero_left') + '</span><b>' + fmtU(Math.max(0, c.e - c.c)) + '</b></div><div class="hero-s">' + tile('ps_paid', c.n.paid, 'ok', 'paid') + tile('ps_part', c.n.part, 'info', 'due') + tile('ps_due', c.n.due, 'warn', 'due') + tile('ps_late', c.n.late, 'bad', 'late') + '</div>');
}
/* The main figure of a page: amount, what it is out of, and the share as a ring */
function heroCard(label, amount, of, pct, pl, more) {
  var p = Math.max(0, Math.min(100, pct || 0));
  return '<section class="card hero"><div class="hero-t"><div class="hero-m"><p class="eyebrow">' + label + '</p><p class="hamt">' + amount + '</p><p class="hof">' + of + '</p></div>' +
    '<div class="ring" role="img" aria-label="' + esc(pl) + ' ' + pct + '%"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34"/>' + (p ? '<circle class="on" cx="40" cy="40" r="34" pathLength="100" stroke-dasharray="' + p + ' 100"/>' : '') + '</svg><b dir="ltr">' + pct + '%</b></div></div>' + (more || '') + '</section>';
}
function pDashboard() {
  if (role() === 'owner') return pODash();
  var cs = dashCards(), hide = S.dash[ukey()] || {}, sh = cs.filter(function (c) { return !hide[c.k]; });
  var h = ph(tf('hello', { n: meName() }), fd(TODAY) + ' · ' + t('dash_sub'), cs.length ? btn('dash-custom', 'sliders', t('customize'), 'ghost') : '');
  if (can('payments') && !hide.collect) h += collectCard(collect());
  h += sh.length ? '<div class="stats">' + sh.map(statCard).join('') + '</div>' : '';
  h += attention();
  if (!cs.length) h += card('', empty(t('dash_empty'), 'lock'));
  return h;
}
function attention() {
  var rows = [];
  if (can('payments')) monthLeases().filter(function (l) { return rentStatus(l) === 'late'; }).slice(0, 4).forEach(function (l) {
    var x = TN(l.t); rows.push(row({ act: 'open', p: 'lease', id: l.id }, '<span class="si bad">' + icon('alert') + '</span>', tf('att_late', { n: nm(x) }), unitName(U(l.u)) + ' · ' + money(leftAmt(l), l.cur), bd('ps_late')));
  });
  if (can('payments')) { var pp = D.pays.filter(function (p) { return p.status === 'pending'; }).length; if (pp) rows.push(row({ act: 'nav', p: 'payments', flt: '{"tab":"review"}' }, '<span class="si gold">' + icon('receipt') + '</span>', tf('att_review', { n: pp }), t('att_review_s'), '')); }
  if (can('maintenance')) D.maint.filter(function (m) { return m.status === 'new'; }).forEach(function (m) { rows.push(row({ act: 'maint', id: m.id }, '<span class="si info">' + icon('wrench') + '</span>', nm(m), nm(B(m.b)) + ' · ' + t('m_new_s'), bd('m_new'))); });
  if (can('owners')) D.owners.filter(function (o) { return o.status === 'pending'; }).forEach(function (o) { rows.push(row({ act: 'open', p: 'owner', id: o.id }, '<span class="si gold">' + icon('key') + '</span>', tf('att_owner', { n: nm(o) }), fd(o.created), bd('o_pending'))); });
  if (can('tenants')) activeLeases().filter(function (l) { return l.end && daysBetween(TODAY, l.end) <= 30; }).forEach(function (l) { rows.push(row({ act: 'open', p: 'lease', id: l.id }, '<span class="si warn">' + icon('cal') + '</span>', tf('att_exp', { n: nm(TN(l.t)) }), unitName(U(l.u)) + ' · ' + fd(l.end), bd('ls_expiring'))); });
  if (can('tasks')) D.tasks.filter(function (k) { return k.status === 'open' && daysBetween(TODAY, k.due) <= 3 && (k.who === S.user.id || can('tasks', 'e')); }).forEach(function (k) {
    rows.push(row({ act: 'nav', p: 'tasks' }, '<span class="si ' + (k.due < TODAY ? 'bad' : 'info') + '">' + icon('check') + '</span>', nm(k), whoName(k.who) + ' · ' + fd(k.due), k.due < TODAY ? '<span class="bd bad">' + t('overdue') + '</span>' : ''));
  });
  if (!rows.length) return '';
  return card(t('attention'), '<div class="list flat">' + rows.slice(0, 10).join('') + '</div>');
}
function pODash() {
  var o = myOwner(), bs = visBuildings(), ids = bs.map(function (b) { return b.id; });
  var h = ph(tf('hello', { n: nm(o) }), fd(TODAY) + ' · ' + t('odash_sub'));
  if (o.status === 'pending') h += '<div class="notice gold">' + icon('clock') + '<div><b>' + t('pending_t') + '</b><p>' + t('pending_p') + '</p></div></div>';
  if (!bs.length) return h + card('', empty(t('owner_nob'), 'bldg') + '<div class="center">' + btn('nav', 'user', t('n_profile'), 'pri', null, { p: 'profile' }) + '</div>');
  var us = D.units.filter(function (u) { return ids.indexOf(u.b) >= 0; }), occ = occN(us), c = collect(ids);
  var aw = D.maint.filter(function (m) { return m.status === 'awaiting' && ids.indexOf(m.b) >= 0; }).length;
  h += collectCard(c);
  var cs = [{ l: 'k_buildings', v: bs.length, ic: 'bldg', nav: ['buildings', {}] }, { l: 'k_units', v: us.length, ic: 'door', nav: ['buildings', {}] },
    { l: 'k_occ', v: occ, s: pc(Math.round(occ / (us.length || 1) * 100)), ic: 'door', tone: 'ok', nav: ['buildings', {}] }, { l: 'k_vac', v: us.length - occ, ic: 'door', tone: 'warn', nav: ['buildings', {}] },
    { l: 'k_out', v: fmtU(c.e - c.c), ic: 'wallet', tone: 'info', nav: ['payments', { tab: 'month', st: 'due' }] }, { l: 'k_late', v: c.n.late, ic: 'alert', tone: 'bad', nav: ['payments', { tab: 'month', st: 'late' }] },
    { l: 'k_approve', v: aw, ic: 'wrench', tone: aw ? 'gold' : '', nav: ['maintenance', { st: 'awaiting' }] }];
  h += '<div class="stats">' + cs.map(statCard).join('') + '</div>';
  h += card(t('n_mybldg'), '<div class="bgrid">' + bs.map(buildingCard).join('') + '</div>');
  return h;
}

/* ---------- Buildings and units ---------- */
function buildingCard(b) {
  var us = group(D.units, 'b', b.id), occ = occN(us), c = collect([b.id]), o = O(b.ownerId);
  var mo = group(D.maint, 'b', b.id).filter(openMaint).length;
  return '<button class="bcard"' + attr({ act: 'open', p: 'building', id: b.id }) + '><span class="bh"><b>' + nm(b) + '</b><span>' + icon('pin') + bAddr(b) + '</span>' + (bTys(b).length ? '<span class="btys">' + bTys(b).map(function (k) { return ptBadge(k, us.length, us.filter(function (u) { return uTy(u) === k; }).length); }).join(' ') + '</span>' : '') + '</span>' +
    '<span class="bm"><span><small>' + t('occupancy') + '</small><b>' + nv(occ) + ' / ' + us.length + '</b>' + bar(occ / us.length * 100 || 0, 'ok') + '</span><span><small>' + tf('collect_short', { m: fmo(CM) }) + '</small><b>' + pc(c.pct) + '</b>' + bar(c.pct || 0, 'gold') + '</span></span>' +
    '<span class="bf"><span>' + (role() === 'owner' ? '' : icon('key') + nm(o)) + '</span>' + (mo ? '<span class="bd warn">' + tf('n_open_maint', { n: mo }) + '</span>' : '') + '</span></button>';
}
function pBuildings() {
  var own = role() === 'owner'; if (!own && !can('buildings')) return deny();
  var f = F('buildings'), n = visBuildings().length, us = D.units.filter(function (u) { return scopeIds().indexOf(u.b) >= 0; }).length;
  var acts = (can('buildings') ? btn('nav', 'door', t('all_units'), 'ghost', null, { p: 'units' }) : '') + (can('buildings', 'c') ? btn('add-building', 'plus', t('add_building'), 'pri') : '');
  var govs = []; D.buildings.forEach(function (b) { if (govs.indexOf(b.g) < 0) govs.push(b.g); });
  var h = ph(own ? t('n_mybldg') : t('n_buildings'), tf('bldg_sub', { b: n, u: us }), acts);
  h += own ? '' : tbar('buildings', t('search_bldg'), pickW(selF('buildings', 'g', [['', t('all_govs')]].concat(govs.map(function (g) { return [String(g), ar() ? GV[g][1] : GV[g][0]]; })), f.g, t('governorate')), 1) + ptBar('buildings', f));
  return h + results(function () {
    var f = F('buildings'), bs = visBuildings().filter(function (b) { var o = O(b.ownerId); return (!f.g || String(b.g) === f.g) && (!f.pt || D.units.some(function (u) { return u.b === b.id && ptFit(uTy(u), f); }) || ptFit(b.ty, f)) && matchQ(f.q, [b.en, b.ar, b.addrEn, b.addrAr, o && o.en, o && o.ar].concat(ptWords(bTys(b)))); });
    return bs.length ? '<div class="bgrid">' + bs.map(buildingCard).join('') + '</div>' : empty(t('no_results'));
  });
}
function unitTile(u) {
  var l = activeLease(u.id), x = l && TN(l.t), s = l && rentStatus(l);
  return '<button class="ut ' + (l ? 'occ' : 'vac') + '"' + attr({ act: 'open', p: 'unit', id: u.id }) + '><b>' + esc(u.label) + '</b><span>' + (l ? nm(x) : vacT(u)) + '</span>' + (l ? (s ? bd('ps_' + s) : bd('ls_active')) : '<span class="bd ' + (u.hidOcc ? 'mute' : 'warn') + '">' + vacT(u) + '</span>') + '</button>';
}
function pBuilding() {
  var b = B(S.view.id), own = role() === 'owner'; if (!b || (own ? !ownsB(b.id) : !can('buildings'))) return deny();
  var us = group(D.units, 'b', b.id), occ = occN(us), c = collect([b.id]), o = O(b.ownerId);
  var acts = (can('reports') || own ? btn('nav', 'chart', t('n_reports'), 'ghost', null, { p: 'reports', flt: JSON.stringify({ b: b.id }) }) : '') +
    (can('buildings', 'e') ? btn('edit-building', 'edit', t('edit'), 'ghost', b.id) + btn('add-unit', 'plus', t('add_unit'), 'ghost', b.id) : '');
  var h = ph(nm(b), icon('pin') + bAddr(b), acts, true);
  h += '<div class="minis">' + mini(t('k_units'), us.length) + mini(t('k_occ'), occ) + mini(t('k_vac'), us.length - occ) + mini(tf('collect_short', { m: fmo(CM) }), fmtU(c.c) + ' / ' + fmtU(c.e)) + '</div>';
  if (!own) h += card('', kv(ptKv(b.ty).concat([[t('owner'), o ? (can('owners') ? link('owner', o.id, nm(o)) : nm(o)) : t('no_owner')], [t('since'), fd(b.created)], [t('condition'), b.cond + ' / 100 · ' + tx(b, 'cond')]])));
  var tabs = [['units', t('units')]];
  if (!own && can('tenants')) tabs.push(['tenants', t('n_tenants')]);
  if (own || can('payments')) tabs.push(['pays', t('n_payments')]);
  if (own || can('maintenance')) tabs.push(['maint', t('n_maint')]);
  tabs.push(['photos', t('photos_docs')]);
  var tab = S.tab.building || 'units'; if (!tabs.some(function (x) { return x[0] === tab; })) tab = 'units';
  h += seg('building', tabs, tab);
  if (tab === 'units') h += '<div class="ugrid">' + us.map(unitTile).join('') + '</div>';
  if (tab === 'tenants') {
    var sub = S.tab.btn || 'cur';
    h += seg('btn', [['cur', t('t_cur')], ['past', t('t_past')]], sub);
    if (sub === 'cur') { var al = activeLeases(b.id); h += al.length ? '<div class="list">' + many(al, function (l) { return tenantRow(TN(l.t)); }) + '</div>' : empty(t('no_results')); }
    else { var pl = group(D.leases, 'b', b.id).filter(function (l) { return (l.status === 'completed' || l.status === 'terminated'); }); h += pl.length ? '<div class="list">' + many(pl, leaseRow) + '</div>' : empty(t('no_past')); }
  }
  if (tab === 'pays') h += '<div class="list">' + monthLeases([b.id]).map(payMonthRow).join('') + '</div>' + card(t('recent_pays'), payList(group(D.pays, 'b', b.id).filter(function (p) { return p.status === 'confirmed' && (!own || p.rc.o); }).slice(-8).reverse()));
  if (tab === 'maint') h += (can('maintenance', 'c') ? '<div class="right">' + btn('add-maint', 'plus', t('add_maint'), 'pri', null, { b: b.id }) + '</div>' : '') + maintList(D.maint.filter(function (m) { return m.b === b.id; }));
  if (tab === 'photos') {
    var up = can('documents', 'c') || can('buildings', 'e');
    h += card(t('condition'), '<div class="cond"><b>' + b.cond + '</b><span>/ 100</span>' + bar(b.cond, b.cond >= 80 ? 'ok' : 'warn') + '</div><p class="muted">' + tx(b, 'cond') + '</p>', can('buildings', 'e') ? btn('edit-cond', 'edit', t('edit'), 'ghost sm', b.id) : '');
    h += card(t('mphotos'), b.photos.length ? b.photos.map(function (g) { return '<p class="muted">' + fmo(g.m) + ' · ' + g.imgs.length + '</p><div class="pgrid">' + g.imgs.map(function (x) { return '<button class="ph-i"' + attr({ act: 'img', src: g.id + '|' + x.n }) + '><img src="' + x.src + '" alt="' + esc(x.n) + '"></button>'; }).join('') + '</div>'; }).join('') : empty(t('no_photos'), 'image'), up ? btn('add-photos', 'upload', t('upload_photos'), 'ghost sm', b.id) : '');
    if (!own && can('documents')) h += card(t('bdocs'), docList(b.docs, 'b', b.id), can('documents', 'c') ? btn('add-doc', 'upload', t('upload'), 'ghost sm', b.id, { ow: 'b' }) : '');
  }
  return h;
}
function pUnits() {
  if (!can('buildings')) return deny();
  var f = F('units');
  var h = ph(t('all_units'), tf('units_sub', { n: D.units.length }), '', true) + tbar('units', t('search_units'), bSel('units', f.b) + chips('units', 'st', [['', t('all')], ['occ', t('k_occ')], ['vac', t('k_vac')]], f.st) + ptBar('units', f));
  return h + results(function () {
    var f = F('units'), us = D.units.filter(function (u) {
      var l = activeLease(u.id), x = l && TN(l.t), b = B(u.b);
      if (f.b && u.b !== f.b) return false; if (f.st === 'occ' && !l) return false; if (f.st === 'vac' && l) return false;
      if (!ptFit(uTy(u), f)) return false;
      return matchQ(f.q, [u.label, b.en, b.ar, b.en + ' ' + u.label, x && x.en, x && x.ar].concat(uTy(u) ? ptWords([uTy(u)]) : []));
    });
    return us.length ? count(us.length) + '<div class="list">' + many(us, function (u) { var l = activeLease(u.id), x = l && TN(l.t); return row({ act: 'open', p: 'unit', id: u.id }, '<span class="si">' + icon('door') + '</span>', unitName(u), (l ? nm(x) : vacT(u)) + (uTy(u) ? ' · ' + t('pt_' + uTy(u)) : ''), l ? money(l.rent, l.cur) : '<span class="bd ' + (u.hidOcc ? 'mute' : 'warn') + '">' + vacT(u) + '</span>'); }) + '</div>' : empty(t('no_results'));
  });
}
function pUnit() {
  var u = U(S.view.id), own = role() === 'owner'; if (!u || (own ? !ownsB(u.b) : !can('buildings'))) return deny();
  var b = B(u.b), l = activeLease(u.id), x = l && TN(l.t), lst = D.listings.find(function (z) { return z.u === u.id; });
  var acts = (!l && can('tenants', 'c') ? btn('new-lease', 'plus', t('new_lease'), 'pri', null, { u: u.id }) : '') + (can('buildings', 'e') ? btn('edit-unit', 'edit', t('edit'), 'ghost', u.id) : '');
  var h = ph(t('unit') + ' ' + esc(u.label), link('building', b.id, nm(b)), acts, true);
  h += card(t('unit_info'), kv(ptKv(uTy(u)).concat([[t('unit_rent'), '<b>' + money(u.rent, u.cur) + '</b> / ' + t('per_m')], u.approx ? [t('approx_rent'), '≈ ' + money(u.approx, u.cur)] : null, [t('area'), u.area ? grp(u.area) + ' m²' : '—'], [t('floor'), u.floor], isCom(uTy(u)) ? null : [t('beds'), u.beds], [t('baths'), u.baths],
    [t('unit_desc'), u.desc ? tx(u, 'desc') : '—'], [t('unit_items'), u.items ? tx(u, 'items') : '—'], [t('offer_st'), lst && lst.st === 'av' ? bd('av_now') : l ? bd('st_rd') : bd('not_listed')]])));
  if (l) {
    var s = rentStatus(l), open = can('tenants') || can('payments');
    h += card(t('cur_lease'), kv([[t('tenant'), can('tenants') ? link('tenant', x.id, nm(x)) : nm(x)], own ? null : [t('phone'), x.hidCon ? t('hid') : tel(x.phone)], [t('period'), period(l)], [t('rent'), money(l.rent, l.cur) + ' · ' + tf('due_day', { d: l.due })], [t('this_month'), s ? bd('ps_' + s) : '—']]) +
      (open ? '<div class="acts">' + btn('open', 'file', t('open_lease'), 'ghost', l.id, { p: 'lease' }) + '</div>' : ''));
  } else {
    h += card(t('cur_lease'), empty(u.hidOcc ? t('hid') : t('unit_vacant'), u.hidOcc ? 'lock' : 'door') + (lst ? '<p class="center muted">' + (lst.st === 'av' ? t('listed_yes') : t('listed_no')) + ' · TH-' + lst.id + '</p>' : ''));
  }
  if (!own && can('tenants')) { var hist = D.leases.filter(function (z) { return z.u === u.id && z.status !== 'active'; }); h += card(t('unit_hist'), hist.length ? '<div class="list flat">' + hist.map(leaseRow).join('') + '</div>' : empty(t('no_past'))); }
  if (own || can('maintenance')) h += card(t('n_maint'), maintList(group(D.maint, 'u', u.id)));
  return h;
}

/* ---------- Tenants and leases ---------- */
function tenantFields(x) {
  var f = [x.en, x.ar, x.phone, x.phone2, x.email];
  tenantLeases(x.id).forEach(function (l) { var b = B(l.b), u = U(l.u); f.push(b.en, b.ar, u.label, b.en + ' ' + u.label, b.ar + ' ' + u.label); });
  return f;
}
function tenantRow(x) {
  var l = curLease(x.id), sub, right = '';
  if (l && l.status === 'active') { var s = rentStatus(l); sub = unitName(U(l.u)); right = (hasPending(l) ? bd('ps_review') : '') + (s ? bd('ps_' + s) : '') + (expiring(l) ? bd('ls_expiring') : ''); }
  else if (l) { sub = unitName(U(l.u)); right = bd('ls_pending'); }
  else { var last = tenantLeases(x.id)[0]; sub = last ? tf('former_at', { u: unitName(U(last.u)), d: fd(last.moveOut || last.end) }) : t('no_lease'); right = bd('t_former'); }
  return row({ act: 'open', p: 'tenant', id: x.id }, avatar(x), nm(x), sub, right);
}
function leaseRow(l) {
  var x = TN(l.t), st = expiring(l) ? 'ls_expiring' : 'ls_' + l.status;
  return row({ act: 'open', p: 'lease', id: l.id }, avatar(x), nm(x) + ' · ' + unitName(U(l.u)), fd(l.start) + ' – ' + fd(l.moveOut || l.end) + (l.endReason ? ' · ' + tx(l, 'endReason') : ''), bd(st));
}
function pTenants() {
  if (!can('tenants')) return deny();
  var tab = S.tab.tenants || 'cur', f = F('tenants'), a = 0, p = 0;
  D.tenants.forEach(function (x) { if (x.deleted) return; if (isCurrent(x)) a++; else p++; });
  var h = ph(t('n_tenants'), tf('tenants_sub', { a: a, b: p }), can('tenants', 'c') ? btn('add-tenant', 'plus', t('add_tenant'), 'pri') : '');
  h += seg('tenants', [['cur', t('t_cur') + ' · ' + a], ['past', t('t_past') + ' · ' + p], ['all', t('all')]], tab);
  var ch = bSel('tenants', f.b) + (tab !== 'past' ? chips('tenants', 'st', [['', t('any_status')], ['paid', t('ps_paid')], ['due', t('ps_due')], ['part', t('ps_part')], ['late', t('ps_late')]], f.st) + chipT('tenants', 'exp', f.exp, t('ls_expiring')) : '');
  h += tbar('tenants', t('search_tenants'), ch);
  return h + results(function () {
    var tab = S.tab.tenants || 'cur', f = F('tenants');
    var rs = D.tenants.filter(function (x) {
      if (x.deleted) return false; var c = isCurrent(x), l = curLease(x.id);
      if (tab === 'cur' && !c) return false; if (tab === 'past' && c) return false;
      if (f.b && !(c && l ? l.b === f.b : tenantLeases(x.id).some(function (z) { return z.b === f.b; }))) return false;
      if (tab !== 'past' && f.st && !(l && rentStatus(l) === f.st)) return false;
      if (tab !== 'past' && f.exp && !(l && expiring(l))) return false;
      return matchQ(f.q, tenantFields(x));
    }).sort(function (a, b) { return (ar() ? a.ar : a.en).localeCompare(ar() ? b.ar : b.en); });
    return rs.length ? count(rs.length) + '<div class="list">' + many(rs, tenantRow) + '</div>' : empty(t('no_results'), 'users');
  });
}
function pTenant() {
  var x = TN(S.view.id); if (!x || !can('tenants')) return deny();
  if (x.deleted) return ph(t('deleted_t'), '', '', true) + card('', empty(t('deleted_p'), 'shield'));
  var l = curLease(x.id), act = l && l.status === 'active';
  var acts = (can('tenants', 'e') ? btn('edit-tenant', 'edit', t('edit'), 'ghost', x.id) : '') + (can('tenants', 'c') && !act ? btn('new-lease', 'plus', t('new_lease'), 'pri', null, { t: x.id }) : '');
  var sub = (act ? unitName(U(l.u)) : l ? t('ls_pending') : t('t_former')) + (x.ar && !ar() ? ' · <span lang="ar">' + esc(x.ar) + '</span>' : '');
  var h = ph(nm(x), sub, acts, true, avatar(x, true));
  var tabs = [['over', t('overview')], ['leases', t('leases') + ' · ' + tenantLeases(x.id).length]];
  if (can('payments')) tabs.push(['pays', t('n_payments')]);
  if (can('documents')) tabs.push(['docs', t('documents')]);
  if (can('ratings')) tabs.push(['rating', t('rating')]);
  if (canAcc('t', 'v') || canToggle('t', x) || can('erase', 'e')) tabs.push(['acct', t('account')]);
  var tab = S.tab.tenant || 'over'; if (!tabs.some(function (z) { return z[0] === tab; })) tab = 'over';
  h += seg('tenant', tabs, tab);
  if (tab === 'over') {
    if (l) { var s = rentStatus(l); h += card(t('cur_lease'), kv([[t('unit'), link('unit', l.u, unitName(U(l.u)))], [t('lease_status'), bd(expiring(l) ? 'ls_expiring' : 'ls_' + l.status) + (l.end ? '' : ' ' + bd('open_ended'))], [t('start'), fd(l.start)], [t('ends'), endInfo(l)], [t('duration'), durTxt(l)], [t('rent'), money(l.rent, l.cur) + ' · ' + tf('due_day', { d: l.due })],
      s ? [t('this_month'), bd('ps_' + s) + (s !== 'paid' ? ' ' + t('left') + ' ' + money(leftAmt(l), l.cur) : '')] : null]) + '<div class="acts">' + btn('open', 'file', t('open_lease'), 'ghost', l.id, { p: 'lease' }) + (can('tenants', 'e') ? btn('lease-term', 'cal', t('edit_term'), 'ghost', l.id) : '') + (can('payments', 'c') && act ? btn('add-payment', 'wallet', t('record_payment'), 'pri', null, { l: l.id }) : '') + '</div>'); }
    h += card(t('contact'), kv([[t('phone'), x.hidCon ? t('hid') : tel(x.phone)], [t('phone2'), x.hidCon ? t('hid') : tel(x.phone2)], [t('email'), x.hidCon ? t('hid') : x.email ? ltr(x.email) : '—']]));
    h += card(t('internal'), '<div class="note-int">' + icon('lock') + '<span>' + t('internal_hint') + '</span></div>' + kv([[t('note'), tx(x, 'note') || '—'], [t('created'), fd(x.created)],
      [t('consents'), consentChips(x.cons)], [t('cons_when'), consWhen(x.cons)]]) + (can('tenants', 'e') ? '<div class="acts">' + btn('edit-note', 'edit', t('edit_note'), 'ghost sm', x.id) + '</div>' : ''));
  }
  if (tab === 'leases') h += '<div class="list">' + tenantLeases(x.id).map(leaseRow).join('') + '</div>';
  if (tab === 'pays') h += (can('payments', 'c') && act ? '<div class="right">' + btn('add-payment', 'wallet', t('record_payment'), 'pri', null, { l: l.id }) + '</div>' : '') + card('', payList(group(D.pays, 't', x.id).slice().reverse(), true) + older('t', x.id));
  if (tab === 'docs') h += (x.cons.docs ? '' : '<div class="notice">' + icon('shield') + '<p>' + t('docs_nocons') + '</p></div>') + card(t('documents'), docList(x.docs, 't', x.id), can('documents', 'c') ? btn('add-doc', 'upload', t('upload'), 'ghost sm', x.id, { ow: 't' }) : '');
  if (tab === 'rating') h += ratingPanel(x);
  if (tab === 'acct') h += accCard('t', x) +
    (can('erase', 'e') ? card(t('erase_t'), '<p class="muted">' + t('erase_p') + '</p><div class="acts">' + btn('erase', 'trash', t('erase_btn'), 'bad', x.id) + '</div>') : '');
  return h;
}
function consWhen(c) { return c.at ? t(c.how === 'app' ? 'cons_app' : 'cons_paper') + ' · ' + fd(c.at) : '—'; }
function consentChips(c, owner) { return [['docs', 'c_docs_s'], ['push', 'c_push_s']].map(function (k) { return '<span class="bd ' + (c[k[0]] ? 'ok' : 'mute') + '">' + (c[k[0]] ? '✓ ' : '× ') + t(k[1]) + '</span>'; }).join(' '); }
function pLease() {
  var l = L(S.view.id); if (!l || !(can('tenants') || can('payments'))) return deny();
  var x = TN(l.t), u = U(l.u), b = B(l.b), o = O(l.o), s = rentStatus(l);
  var acts = '';
  if (l.status === 'pending' && can('tenants', 'e')) acts += btn('lease-activate', 'ok', t('activate'), 'pri', l.id) + btn('lease-cancel', 'x', t('cancel_lease'), 'ghost', l.id);
  if (l.status === 'active' && can('payments', 'c')) acts += btn('add-payment', 'wallet', t('record_payment'), 'pri', null, { l: l.id });
  if ((l.status === 'active' || l.status === 'pending') && can('tenants', 'e')) acts += btn('lease-term', 'cal', t('edit_term'), 'ghost', l.id);
  if (l.status === 'active' && can('tenants', 'e')) acts += btn('lease-end', 'logout', t('end_lease'), 'ghost', l.id);
  var h = ph(t('lease') + ' · ' + unitName(u), (can('tenants') ? link('tenant', x.id, nm(x)) : nm(x)) + ' ' + bd(expiring(l) ? 'ls_expiring' : 'ls_' + l.status), acts, true);
  h += card(t('lease_det'), kv([[t('tenant'), can('tenants') ? link('tenant', x.id, nm(x)) : nm(x)], [t('building'), can('buildings') ? link('building', b.id, nm(b)) : nm(b)], [t('unit'), can('buildings') ? link('unit', u.id, esc(u.label)) : esc(u.label)],
    [t('owner'), o ? (can('owners') ? link('owner', o.id, nm(o)) : nm(o)) : '—'], [t('start'), fd(l.start)], [t('ends'), l.status === 'active' || l.status === 'pending' ? endInfo(l) : endTxt(l)], [t('duration'), durTxt(l)], [t('move_in'), fd(l.moveIn)], [t('move_out'), fd(l.moveOut)],
    [t('rent'), money(l.rent, l.cur) + (S.cur !== l.cur ? ' <small class="muted">(' + (l.cur === 'IQD' ? grp(Math.round(l.rent)) + ' IQD' : '$' + grp(l.rent)) + ')</small>' : '')], [t('due_day_l'), l.due], [t('terms'), tx(l, 'terms')],
    l.endReason ? [t('end_reason'), tx(l, 'endReason')] : null]));
  if (s) h += card(tf('month_status', { m: fmo(CM) }), kv([[t('status'), bd('ps_' + s) + (hasPending(l) ? ' ' + bd('ps_review') : '')], [t('paid'), money(monthPaid(l), l.cur)], [t('left'), money(leftAmt(l), l.cur)]]));
  if (can('documents')) h += card(t('contract_docs'), docList(x.docs.filter(function (d) { return d.l === l.id; }), 't', x.id), can('documents', 'c') ? btn('add-doc', 'upload', t('upload'), 'ghost sm', x.id, { ow: 't', l: l.id }) : '');
  if (can('payments')) h += card(t('n_payments'), payList(group(D.pays, 'l', l.id).slice().reverse()) + older('l', l.id));
  if (can('ratings')) { var r = ratings(x.id).filter(function (z) { return z.l === l.id; })[0]; h += card(t('rating') + ' <small class="muted">· ' + t('internal_only') + '</small>', r ? srow('<span class="score sm ' + grade(avgScore(r)) + '"><b>' + avgScore(r).toFixed(1) + '</b></span>', t(grade(avgScore(r))), tf('rated_by', { n: whoName(r.by), d: fd(r.at) }), '') : empty(t('rating_none'))); }
  return h;
}

/* ---------- Owners ---------- */
function ownerBuildings(o) { return D.buildings.filter(function (b) { return b.ownerId === o.id; }); }
function pOwners() {
  if (!can('owners')) return deny();
  var f = F('owners'), h = ph(t('n_owners'), tf('owners_sub', { n: D.owners.length }), can('owners', 'c') ? btn('add-owner', 'plus', t('add_owner'), 'pri') : '');
  h += tbar('owners', t('search_owners'), chips('owners', 'st', [['', t('all')], ['active', t('o_active')], ['pending', t('o_pending')], ['disabled', t('o_disabled')]], f.st));
  return h + results(function () {
    var f = F('owners'), os = D.owners.filter(function (o) { var bs = ownerBuildings(o); return !o.deleted && (!f.st || o.status === f.st) && matchQ(f.q, [o.en, o.ar, o.phone, o.phone2, o.email].concat(bs.map(function (b) { return b.en; }), bs.map(function (b) { return b.ar; }))); });
    return os.length ? count(os.length) + '<div class="list">' + os.map(function (o) { var bs = ownerBuildings(o); return row({ act: 'open', p: 'owner', id: o.id }, avatar(o), nm(o), ltr(o.phone) + ' · ' + (bs.length ? bs.map(nm).join('، ') : t('no_bldg')), bd('o_' + o.status)); }).join('') + '</div>' : empty(t('no_results'), 'key');
  });
}
function pOwner(self) {
  var o = self ? myOwner() : O(S.view.id), staff = !self;
  if (!o || (staff && !can('owners'))) return deny();
  var canEd = self || can('owners', 'e'), up = self || can('documents', 'c'), seeDocs = self || can('documents');
  var acts = canEd ? btn('edit-owner', 'edit', t('edit'), 'ghost', o.id) : '';
  var h = ph(self ? t('n_profile') : nm(o), (self ? nm(o) + ' · ' : '') + bd('o_' + o.status), acts, !self, avatar(o, true));
  if (self && o.status === 'pending') h += '<div class="notice gold">' + icon('clock') + '<div><b>' + t('pending_t') + '</b><p>' + t('pending_p') + '</p></div></div>';
  var tabs = [['info', t('info')], ['props', t('properties')]];
  if (seeDocs) tabs.push(['docs', t('documents') + ' · ' + o.docs.length]);
  if (staff) tabs.push(['int', t('internal')]);
  if (staff && (can('owners', 'e') || canAcc('o', 'v'))) tabs.push(['acct', t('account')]);
  var tab = S.tab.owner || 'info'; if (!tabs.some(function (z) { return z[0] === tab; })) tab = 'info';
  h += seg('owner', tabs, tab);
  if (tab === 'info') h += card(t('personal'), kv([[t('name_en'), esc(o.en)], [t('name_ar'), o.ar ? '<span lang="ar">' + esc(o.ar) + '</span>' : '—'], [t('phone'), tel(o.phone)], [t('phone2'), tel(o.phone2)], [t('email'), o.email ? ltr(o.email) : '—'], [t('created'), fd(o.created)], [t('status'), bd('o_' + o.status)], [t('consents'), consentChips(o.cons, 1)], [t('cons_when'), consWhen(o.cons)]]));
  if (tab === 'props') { var bs = ownerBuildings(o); h += bs.length ? '<div class="bgrid">' + bs.map(buildingCard).join('') + '</div>' : card('', empty(self ? t('owner_nob') : t('no_bldg_staff'), 'bldg')); }
  if (tab === 'docs') h += (o.cons.docs ? '' : '<div class="notice">' + icon('shield') + '<p>' + t('docs_nocons_o') + '</p></div>') + docSections(o, up);
  if (tab === 'int') h += card(t('internal'), '<div class="note-int">' + icon('lock') + '<span>' + t('internal_hint_o') + '</span></div>' + kv([[t('mgmt_since'), fd(o.agree)], [t('fee'), o.fee != null ? o.fee + '%' : '—'], [t('note'), tx(o, 'note') || '—'], [t('source'), o.self ? t('self_reg') : t('staff_reg')]]) + (can('owners', 'e') ? '<div class="acts">' + btn('edit-oint', 'edit', t('edit'), 'ghost sm', o.id) + '</div>' : ''));
  if (tab === 'acct') h += (o.status === 'pending' && can('owners', 'e') ? card(t('approve_acc'), '<p class="muted">' + t('pending_staff') + '</p><div class="acts">' + btn('owner-activate', 'ok', t('approve_acc'), 'pri', o.id) + '</div>') : '') + accCard('o', o) +
    (can('erase', 'e') && !o.deleted ? card(t('erase_ot'), '<p class="muted">' + t('erase_op') + '</p><div class="acts">' + btn('erase-owner', 'trash', t('erase_btn'), 'bad', o.id) + '</div>') : '');
  return h;
}
function docSections(o, up) {
  return [['id', 'doc_id'], ['contract', 'doc_contract'], ['other', 'doc_other']].map(function (k) {
    var ds = o.docs.filter(function (d) { return d.kind === k[0]; });
    return card(t(k[1]), docList(ds, 'o', o.id, up), up ? btn('add-doc', 'upload', t('upload'), 'ghost sm', o.id, { ow: 'o', kind: k[0] }) : '');
  }).join('');
}
function docList(ds, ow, oid, canReplace) {
  if (!ds.length) return empty(t('no_docs'), 'file');
  return '<div class="list flat">' + ds.map(function (d) {
    return '<div class="row static"><span class="si">' + icon(d.kind === 'id' ? 'shield' : /\.(jpe?g|png|webp)$/i.test(d.name) ? 'image' : 'file') + '</span><span class="rm"><span class="rt">' + esc(d.name) + '</span><span class="rs">' + t('doc_' + (d.kind === 'id' ? 'id' : d.kind === 'contract' ? 'contract' : 'other')) + ' · ' + fd(d.date) + ' · ' + whoName(d.by) + (d.ver > 1 ? ' · v' + d.ver : '') + '</span></span>' +
      '<span class="rr">' + ib('view-doc', 'eye', t('view'), { ow: ow, oid: oid, id: d.id }) + (canReplace ? ib('replace-doc', 'upload', t('replace'), { ow: ow, oid: oid, id: d.id }) : '') + (canDelDoc(d, ow) ? ib('del-doc', 'trash', t('doc_del'), { ow: ow, oid: oid, id: d.id }) : '') + '</span></div>';
  }).join('') + '</div>';
}

/* ---------- Payments ---------- */
function payMonthRow(l) {
  var x = TN(l.t), s = rentStatus(l), own = role() === 'owner';
  return row(own ? { act: 'open', p: 'unit', id: l.u } : { act: 'open', p: 'lease', id: l.id }, avatar(x), nm(x), unitName(U(l.u)) + ' · ' + money(l.rent, l.cur) + ' · ' + tf('due_day', { d: l.due }),
    (hasPending(l) && !own ? bd('ps_review') : '') + bd('ps_' + s) + (s !== 'paid' ? '<small class="amt">' + t('left') + ' ' + money(leftAmt(l), l.cur) + '</small>' : ''));
}
function payList(ps, showUnit) {
  if (!ps.length) return empty(t('no_pays'), 'receipt');
  return '<div class="list flat">' + ps.map(function (p) {
    var x = TN(p.t), l = L(p.l);
    return row({ act: 'pay', id: p.id }, '<span class="si ' + (p.status === 'confirmed' ? 'ok' : p.status === 'pending' ? 'gold' : 'bad') + '">' + icon('receipt') + '</span>', money(p.amt, p.cur, p.rt) + ' · ' + fmo(p.month),
      (showUnit === false ? '' : nm(x) + ' · ' + unitName(U(l.u)) + ' · ') + fd(p.date) + ' · ' + t('m_' + p.method), bd('pay_' + p.status));
  }).join('') + '</div>';
}
function pPayments() {
  var own = role() === 'owner'; if (!own && !can('payments')) return deny();
  var tabs = [['month', fmo(CM)]], pend = D.pays.filter(function (p) { return p.status === 'pending'; }).length;
  if (!own) tabs.push(['review', t('to_review') + (pend ? ' · ' + pend : '')]);
  tabs.push(['hist', own ? t('receipts') : t('history')]);
  var po = window.LIVE && LIVE.payTab && LIVE.payTab(); if (po) tabs.push(['po', po.t]);
  var tab = S.tab.payments || 'month'; if (!tabs.some(function (z) { return z[0] === tab; })) tab = 'month';
  var f = F('payments'), h = ph(t('n_payments'), own ? t('pays_sub_o') : t('pays_sub'), can('payments', 'c') ? btn('add-payment', 'wallet', t('record_payment'), 'pri') : '');
  h += seg('payments', tabs, tab);
  if (tab === 'po') return h + po.h();
  if (tab === 'month') {
    var c = collect(f.b ? [f.b] : null);
    h += '<div class="minis">' + mini(t('expected'), fmtU(c.e)) + mini(t('collected'), fmtU(c.c)) + mini(t('outstanding'), fmtU(c.e - c.c)) + mini(t('rate_col'), pc(c.pct)) + '</div>';
    h += tbar('payments', t('search_tenants'), bSel('payments', f.b) + chips('payments', 'st', [['', t('all')], ['paid', t('ps_paid')], ['due', t('ps_due_part')], ['late', t('ps_late')]], f.st));
    return h + results(function () {
      var f = F('payments'), ls = monthLeases(f.b ? [f.b] : scopeIds()).filter(function (l) { var s = rentStatus(l), x = TN(l.t), u = U(l.u), b = B(l.b); if (f.st === 'due' ? !(s === 'due' || s === 'part') : f.st && s !== f.st) return false; return matchQ(f.q, [x.en, x.ar, x.phone, u.label, b.en, b.ar]); });
      var ord = { late: 0, part: 1, due: 2, paid: 3 }; ls.sort(function (a, b) { return ord[rentStatus(a)] - ord[rentStatus(b)]; });
      return ls.length ? count(ls.length) + '<div class="list">' + many(ls, payMonthRow) + '</div>' : empty(t('no_results'), 'wallet');
    });
  }
  if (tab === 'review') {
    var ps = D.pays.filter(function (p) { return p.status === 'pending'; });
    return h + (ps.length ? '<div class="list">' + ps.map(function (p) {
      var x = TN(p.t), l = L(p.l);
      return '<div class="row static rev"><button class="thumb"' + attr({ act: 'pay', id: p.id }) + ' aria-label="' + t('view') + '">' + (p.proof && p.proof.src ? '<img src="' + p.proof.src + '" alt="">' : icon('receipt')) + '</button><span class="rm"><span class="rt">' + nm(x) + ' · ' + money(p.amt, p.cur, p.rt) + '</span><span class="rs">' + unitName(U(l.u)) + ' · ' + fd(p.date) + ' · ' + fmo(p.month) + '</span></span>' +
        '<span class="rr">' + (can('payments', 'e') ? btn('pay-confirm', 'ok', t('confirm'), 'pri sm', p.id) + btn('pay-reject', 'x', t('reject'), 'ghost sm', p.id) : bd('pay_pending')) + '</span></div>';
    }).join('') + '</div>' : card('', empty(t('nothing_review'), 'ok')));
  }
  var months = []; for (var m = CM, i = 0; i < 12; i++, m = addMonths(m + '-01', -1).slice(0, 7)) months.push([m, fmo(m)]);
  h += tbar('payments', t('search_pays'), selF('payments', 'm', [['', t('all_months')]].concat(months), f.m, t('month')) + bSel('payments', f.b) +
    (own ? '' : chips('payments', 'st', [['', t('all')], ['confirmed', t('pay_confirmed')], ['rejected', t('pay_rejected')]], f.st) + selF('payments', 'meth', [['', t('all_methods')], ['superqi', t('m_superqi')], ['cash', t('m_cash')], ['bank', t('m_bank')]], f.meth, t('method'))));
  return h + results(function () {
    var f = F('payments'), ids = scopeIds();
    var ps = D.pays.filter(function (p) {
      if (p.status === 'pending') return false; if (own && (p.status !== 'confirmed' || !p.rc.o || !ownsB(p.b))) return false; if (ids.indexOf(p.b) < 0) return false;
      if (f.m && p.month !== f.m) return false; if (f.b && p.b !== f.b) return false; if (!own && f.st && p.status !== f.st) return false; if (!own && f.meth && p.method !== f.meth) return false;
      var x = TN(p.t), u = U(L(p.l).u), b = B(p.b); return matchQ(f.q, [x.en, x.ar, u.label, b.en, b.ar, x.phone]);
    }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var tot = ps.reduce(function (s, p) { return s + (p.status === 'confirmed' ? toUSD(p.amt, p.cur, p.rt) : 0); }, 0);
    return ps.length ? '<p class="count">' + tf('n_results', { n: ps.length }) + ' · ' + t('total') + ' ' + fmtU(tot) + '</p>' + card('', payList(ps.slice(0, 150))) + (ps.length > 150 ? '<p class="muted center">' + tf('first_n', { n: 150 }) + '</p>' : '') + (f.m ? '' : older('all', f.b)) : empty(t('no_results'), 'receipt') + (f.m ? '' : older('all', f.b));
  });
}

/* ---------- Maintenance ---------- */
function maintList(ms) {
  if (!ms.length) return empty(t('no_maint'), 'wrench');
  return '<div class="list">' + many(ms.slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; }), function (m) {
    var u = m.u && U(m.u);
    return row({ act: 'maint', id: m.id }, '<span class="si ' + (m.status === 'awaiting' ? 'gold' : m.status === 'done' ? 'ok' : m.status === 'new' ? 'info' : '') + '">' + icon('wrench') + '</span>', nm(m),
      nm(B(m.b)) + ' · ' + (u ? esc(u.label) : tx(m, 'loc')) + ' · ' + fd(m.at) + (m.src === 'tenant' ? ' · ' + t('from_tenant') : '') + (m.imgs.length ? ' · ' + m.imgs.length + ' ' + t('photos_n') : ''),
      bd('m_' + m.status) + (m.amt ? '<small class="amt">' + money(m.amt, m.cur) + '</small>' : ''));
  }) + '</div>';
}
function pMaint() {
  var own = role() === 'owner'; if (!own && !can('maintenance')) return deny();
  var f = F('maintenance'), h = ph(t('n_maint'), own ? t('maint_sub_o') : t('maint_sub'), can('maintenance', 'c') ? btn('add-maint', 'plus', t('add_maint'), 'pri') : '');
  h += tbar('maintenance', t('search_maint'), bSel('maintenance', f.b) + chips('maintenance', 'st', [['open', t('m_open')], ['new', t('m_new')], ['awaiting', t('m_awaiting')], ['progress', t('m_progress')], ['done', t('m_done')], ['rejected', t('m_rejected')], ['', t('all')]], f.st));
  return h + results(function () {
    var f = F('maintenance'), ids = scopeIds();
    var ms = D.maint.filter(function (m) { var b = B(m.b), u = m.u && U(m.u); if (ids.indexOf(m.b) < 0) return false; if (f.b && m.b !== f.b) return false; if (f.st === 'open' ? !openMaint(m) : f.st && m.status !== f.st) return false; return matchQ(f.q, [m.en, m.ar, b.en, b.ar, u && u.label, m.locEn, m.locAr]); });
    return ms.length ? count(ms.length) + maintList(ms) : empty(t('no_maint'), 'wrench');
  });
}

/* ---------- Reports ---------- */
function activeIn(l, mo) { if (l.status === 'pending' || l.status === 'cancelled') return false; if (l.start.slice(0, 7) > mo) return false; var end = l.moveOut || (l.status === 'active' ? null : l.end); return !(end && end.slice(0, 7) < mo); }
function repMonths(p) { var n = p === 'm' ? 1 : p === 'h' ? 6 : 12, ms = [], m = CM; for (var i = 0; i < n; i++) { ms.unshift(m); m = addMonths(m + '-01', -1).slice(0, 7); } return ms; }
function pReports() {
  var own = role() === 'owner'; if (!own && !can('reports')) return deny();
  var P = S.tab.rep || 'm', f = F('reports'), ms = repMonths(P), bl = visBuildings().filter(function (b) { return !f.b || b.id === f.b; });
  if (f.b && !bl.length) { f.b = ''; bl = visBuildings(); }
  var rows = bl.map(function (b) {
    var e = 0, c = 0, mc = 0;
    ms.forEach(function (mo) { group(D.leases, 'b', b.id).forEach(function (l) { if (activeIn(l, mo)) e += toUSD(l.rent, l.cur); }); group(D.pays, 'b', b.id).forEach(function (p) { if (p.month === mo && p.status === 'confirmed') c += toUSD(p.amt, p.cur, p.rt); }); });
    D.maint.forEach(function (w) { if (w.b === b.id && (w.status === 'done' || w.status === 'progress') && ms.indexOf((w.ok || w.at).slice(0, 7)) >= 0) mc += toUSD(w.amt, w.cur); });
    return { b: b, e: e, c: c, mc: mc, net: c - mc };
  });
  var T0 = rows.reduce(function (s, r) { s.e += r.e; s.c += r.c; s.mc += r.mc; s.net += r.net; return s; }, { e: 0, c: 0, mc: 0, net: 0 }), pct = T0.e ? Math.round(T0.c / T0.e * 100) : 0;
  var series = P === 'm' ? rows.map(function (r) { return [nm(r.b), r.c, r.e]; }) : ms.map(function (mo) { var c = 0, e = 0; bl.forEach(function (b) { group(D.pays, 'b', b.id).forEach(function (p) { if (p.month === mo && p.status === 'confirmed') c += toUSD(p.amt, p.cur, p.rt); }); group(D.leases, 'b', b.id).forEach(function (l) { if (activeIn(l, mo)) e += toUSD(l.rent, l.cur); }); }); return [MON[S.lang][+mo.slice(5, 7) - 1], c, e]; });
  var mx = Math.max.apply(null, series.map(function (s) { return s[2]; }).concat([1]));
  var label = P === 'm' ? fmo(CM) : fmo(ms[0]) + ' – ' + fmo(ms[ms.length - 1]);
  var h = ph(t('n_reports'), label, btn('pdf', 'file', t('export_pdf'), 'ghost'));
  h += '<div class="tb">' + seg('rep', [['m', t('rep_m')], ['h', t('rep_h')], ['y', t('rep_y')]], P) + '<div class="chips">' + bSel('reports', f.b) + '</div></div>';
  h += heroCard(t('net_owner'), fmtU(T0.net), tf('rep_line', { c: fmtU(T0.c), e: fmtU(T0.e), m: fmtU(T0.mc) }), pct, t('rate_col'));
  h += '<div class="minis">' + mini(t('expected'), fmtU(T0.e)) + mini(t('collected'), fmtU(T0.c)) + mini(t('rate_col'), pc(pct)) + mini(t('maint_cost'), fmtU(T0.mc)) + '</div>';
  h += card(P === 'm' ? t('col_by_bldg') : t('col_by_month'), '<div class="cols">' + series.map(function (s) { return '<div class="col"><span class="cv">' + fmtU(s[1]) + '</span><span class="cb"><i class="ce" style="height:' + Math.round(s[2] / mx * 100) + '%"></i><i class="cc" style="height:' + Math.round(s[1] / mx * 100) + '%"></i></span><span class="cl">' + s[0] + '</span></div>'; }).join('') + '</div><p class="legend"><span><i class="cc"></i>' + t('collected') + '</span><span><i class="ce"></i>' + t('expected') + '</span></p>');
  h += card(t('by_bldg'), '<div class="scroll"><table class="tbl"><thead><tr><th>' + t('building') + '</th><th>' + t('expected') + '</th><th>' + t('collected') + '</th><th>%</th><th>' + t('maint_cost') + '</th><th>' + t('net') + '</th></tr></thead><tbody>' +
    rows.map(function (r) { return '<tr><td class="name">' + (own || can('buildings') ? link('building', r.b.id, nm(r.b)) : nm(r.b)) + '</td><td>' + fmtU(r.e) + '</td><td>' + fmtU(r.c) + '</td><td>' + (r.e ? Math.round(r.c / r.e * 100) : 0) + '%</td><td>' + fmtU(r.mc) + '</td><td><b>' + fmtU(r.net) + '</b></td></tr>'; }).join('') + '</tbody></table></div><p class="muted">' + t('sample') + '</p>');
  return h;
}

/* ---------- Listings ---------- */
function pListings() {
  if (!can('listings')) return deny();
  var tab = S.tab.listings || 'manage', h = ph(t('n_listings'), tf('list_sub', { n: D.listings.filter(function (x) { return x.st === 'av'; }).length }), can('listings', 'c') ? btn('add-listing', 'plus', t('add_listing'), 'pri') : '');
  h += seg('listings', [['manage', t('manage')], ['preview', t('public_view')]], tab);
  if (tab === 'preview') return h + rentalsBody();
  h += tbar('listings', t('search_bldg'), ptBar('listings', F('listings')));
  return h + results(function () {
  var ed = can('listings', 'e'), f = F('listings'), ls = D.listings.filter(function (x) { return ptFit(x.ty === 'villa' ? 'house' : x.ty, f) && matchQ(f.q, [ltitle(x), x.te, x.ta, 'TH-' + x.id, x.b && B(x.b) && B(x.b).en, x.b && B(x.b) && B(x.b).ar, x.u && U(x.u) && U(x.u).label]); });
  return (ls.length ? '' : empty(t('no_results'))) + '<div class="list">' + many(ls, function (x) {
    return '<div class="row static lrow"><span class="si">' + icon(x.b ? 'bldg' : 'tag') + '</span><span class="rm"><span class="rt">' + esc(ltitle(x)) + '</span><span class="rs">TH-' + x.id + ' · ' + lloc(x) + ' · ' + money(x.pr, x.c) + (x.b ? ' · ' + t('managed') : '') + '</span></span><span class="rr">' +
      (ed ? '<select data-ls="' + x.id + '" aria-label="' + t('status') + '"><option value="av"' + (x.st === 'av' ? ' selected' : '') + '>' + t('st_av') + '</option><option value="rd"' + (x.st === 'rd' ? ' selected' : '') + '>' + t('st_rd') + '</option></select>' + clrW('<input type="text" inputmode="numeric" data-num dir="ltr" min="0" max="50" data-lo="' + x.id + '" value="' + x.of + '" aria-label="' + t('offp') + '" title="' + t('offp') + '">') + ib('del-listing', 'trash', t('del'), { id: x.id }) : bd('st_' + x.st)) + '</span></div>';
  }) + '</div>';
  });
}

/* ---------- Inbox: messages, reports, privacy requests, notifications ---------- */
function threads() {
  var m = {}; D.msgs.forEach(function (x) { var k = x.o ? 'o:' + x.o : 't:' + x.t; (m[k] = m[k] || []).push(x); });
  return Object.keys(m).map(function (k) { var a = m[k].slice().sort(function (p, q) { return p.at < q.at ? -1 : 1; }); return { k: k, msgs: a, last: a[a.length - 1] }; }).sort(function (a, b) { return a.last.at < b.last.at ? 1 : -1; });
}
function threadWho(k) { var id = k.slice(2), x = k[0] === 'o' ? O(id) : TN(id); return x; }
function pInbox() {
  if (!can('inbox') && !can('notifications', 'c')) return deny();
  var tabs = []; if (can('inbox')) tabs.push(['msgs', t('messages')], ['rpts', t('reports_q') + (D.rpts.length ? ' · ' + D.rpts.length : '')], ['reqs', t('requests') + (D.reqs.filter(function (q) { return q.status === 'open'; }).length ? ' · ' + D.reqs.filter(function (q) { return q.status === 'open'; }).length : '')]);
  if (can('notifications', 'c')) tabs.push(['send', t('send_ntf')]);
  var tab = S.tab.inbox || tabs[0][0]; if (!tabs.some(function (z) { return z[0] === tab; })) tab = tabs[0][0];
  var h = ph(t('n_inbox'), t('inbox_sub')) + seg('inbox', tabs, tab);
  if (tab === 'msgs') { var th = threads(); h += th.length ? '<div class="list">' + th.map(function (z) { var w = threadWho(z.k), bl = w && w.blocked; return row({ act: 'thread', id: z.k }, avatar(w || { en: '?' }), (z.k[0] === 'o' ? t('owner') + ' · ' : '') + nm(w) + (bl ? ' ' + bd('blocked') : ''), (z.last.from === 'staff' ? t('you') + ': ' : '') + tx(z.last, 'text'), fd(z.last.at)); }).join('') + '</div>' : card('', empty(t('nomsg'), 'msg')); }
  if (tab === 'rpts') h += D.rpts.length ? '<div class="list">' + D.rpts.map(function (x) { return '<div class="row static"><span class="si bad">' + icon('flag') + '</span><span class="rm"><span class="rt">' + t('k_' + x.k) + (x.w ? ' · ' + t('w_' + x.w) : '') + '</span><span class="rs">' + esc(x.text) + ' · ' + fd(x.at) + '</span></span><span class="rr">' + (can('inbox', 'e') ? btn('resolve-rpt', 'ok', t('resolve'), 'ghost sm', x.id) : '') + '</span></div>'; }).join('') + '</div>' : card('', empty(t('nothing_review'), 'ok'));
  if (tab === 'reqs') h += D.reqs.length ? '<div class="list">' + D.reqs.map(function (q) { var x = q.t && TN(q.t); return '<div class="row static"><span class="si ' + (q.status === 'open' ? 'gold' : 'ok') + '">' + icon('shield') + '</span><span class="rm"><span class="rt">' + t('rq_' + q.kind) + ' · ' + (x ? nm(x) : esc(q.email || '')) + '</span><span class="rs">' + esc(q.text || '') + ' · ' + fd(q.at) + ' · ' + t('rs_' + q.status) + '</span></span><span class="rr">' + (q.status === 'open' && can('inbox', 'e') ? btn('close-req', 'ok', t('mark_done'), 'ghost sm', q.id) : '') + '</span></div>'; }).join('') + '</div>' : card('', empty(t('nothing_review'), 'ok'));
  if (tab === 'send') {
    var opts = [['all', t('all_tenants')], ['__g', t('n_buildings')]].concat(D.buildings.map(function (b) { return ['b:' + b.id, nm(b)]; }), [['__ge'], ['__g', t('t_cur')]], activeLeases().map(function (l) { return ['t:' + l.t, nm(TN(l.t)) + ' · ' + unitName(U(l.u))]; }), [['__ge']]);
    h += card(t('send_ntf'), fsel('nto', t('audience'), opts, 'all') + fsel('nk', t('kind'), [['rem', t('k_rem')], ['mnt', t('k_mnt')], ['gen', t('k_gen')]], 'gen') + fta('ntext', t('message'), '', t('write')) + '<p class="err" id="pg_err" role="alert"></p><div class="acts">' + btn('send-ntf', 'send', t('send'), 'pri') + btn('remind', 'bell', t('remind_all'), 'ghost') + '</div>');
    h += card(tf('sent_n', { n: D.nts.length }), '<div class="list flat">' + D.nts.map(function (n) { return srow('<span class="si">' + icon('bell') + '</span>', tx(n, 'text'), audience(n.to) + ' · ' + fd(n.at), '<span class="bd ' + (n.k === 'rem' ? 'warn' : n.k === 'mnt' ? 'info' : 'mute') + '">' + t('k_' + n.k) + '</span>'); }).join('') + '</div>');
  }
  return h;
}
function audience(to) { if (to === 'all') return t('all_tenants'); if (to.indexOf('b:') === 0 || to[0] === 'b' && B(to)) return nm(B(to.replace('b:', ''))); var x = TN(to.replace('t:', '')); return x ? nm(x) : '—'; }

/* ---------- Tasks ---------- */
function pTasks() {
  if (!can('tasks')) return deny();
  var f = F('tasks'), h = ph(t('n_tasks'), t('tasks_sub'), can('tasks', 'c') ? btn('add-task', 'plus', t('add_task'), 'pri') : '');
  h += tbar('tasks', t('search_tasks'), chips('tasks', 'st', [['open', t('k_open')], ['done', t('k_done')], ['', t('all')]], f.st) + chipT('tasks', 'mine', f.mine, t('mine')));
  return h + results(function () {
    var f = F('tasks'), me = role() === 'admin' ? 'admin' : S.user.id;
    var ks = D.tasks.filter(function (k) { return (!f.st || k.status === f.st) && (!f.mine || k.who === me) && matchQ(f.q, [k.en, k.ar, whoName(k.who)]); }).sort(function (a, b) { return a.due < b.due ? -1 : 1; });
    return ks.length ? '<div class="list">' + ks.map(function (k) {
      var ok = can('tasks', 'e') || k.who === me, od = k.status === 'open' && k.due < TODAY;
      return '<div class="row static task' + (k.status === 'done' ? ' done' : '') + '"><button class="tick' + (k.status === 'done' ? ' on' : '') + '"' + attr({ act: 'task-done', id: k.id }) + ' aria-pressed="' + (k.status === 'done') + '" aria-label="' + t('mark_done') + '"' + (ok ? '' : ' disabled') + '>' + icon('ok') + '</button><span class="rm"><span class="rt">' + nm(k) + '</span><span class="rs">' + whoName(k.who) + ' · ' + fd(k.due) + (k.link ? ' · ' + linkName(k.link) : '') + '</span></span><span class="rr">' + (od ? '<span class="bd bad">' + t('overdue') + '</span>' : '') + (k.link ? ib('open', 'chev', t('open'), { p: k.link.p, id: k.link.id }).replace('class="ib"', 'class="ib flipi"') : '') + '</span></div>';
    }).join('') + '</div>' : empty(t('no_tasks'), 'check');
  });
}
function linkName(k) { var x = k.p === 'tenant' ? TN(k.id) : k.p === 'owner' ? O(k.id) : k.p === 'building' ? B(k.id) : null; return x ? nm(x) : ''; }

/* ---------- Employees ---------- */
function permCount(e) { var n = 0; MODS.forEach(function (m) { var p = e.perm[m[0]]; if (p) m[1].split('').forEach(function (a) { if (p[a]) n++; }); }); return n; }
function pEmployees() {
  if (!can('employees')) return deny();
  var h = ph(t('n_employees'), tf('emp_sub', { n: D.employees.length }), can('employees', 'c') ? btn('add-emp', 'plus', t('add_emp'), 'pri') : '');
  h += tbar('employees', t('search_emp'));
  return h + results(function () {
    var f = F('employees'), es = D.employees.filter(function (e) { return matchQ(f.q, [e.en, e.ar, e.email, e.titleEn, e.titleAr]); });
    return es.length ? '<div class="list">' + es.map(function (e) { return row({ act: 'open', p: 'employee', id: e.id }, avatar(e), nm(e), tx(e, 'title') + ' · ' + tf('n_perms', { n: permCount(e) }), bd(e.on ? 'acc_on' : 'acc_off')); }).join('') + '</div>' : empty(t('no_results'), 'badge');
  });
}
/* What only the administrator could do before, one switch each */
function optRows(e, ed) {
  return '<h3 class="sh3">' + t('opt_t') + '</h3><p class="muted sm">' + t('opt_h') + '</p><div class="opts">' + MODS.filter(function (m) { return m[2]; }).map(function (m) {
    var a = m[1], on = (e.perm[m[0]] || {})[a];
    return '<label class="optrow"><span class="rm"><b>' + t('mod_' + m[0]) + '</b><small>' + t('modh_' + m[0]) + '</small></span><span class="cbx"><input type="checkbox" data-perm="' + e.id + '|' + m[0] + '|' + a + '"' + (on ? ' checked' : '') + (ed && role() === 'admin' ? '' : ' disabled') + '><span></span></span></label>';
  }).join('') + '</div><div class="notice">' + icon('lock') + '<p>' + t('opt_keep') + '</p></div>';
}
function pEmployee() {
  var e = E(S.view.id); if (!e || !can('employees')) return deny();
  var self = role() === 'staff' && S.user.id === e.id, ed0 = can('employees', 'e') && !self, ed = can('staff_rights', 'e') && !self && covers(e);
  var h = ph(nm(e), tx(e, 'title') + ' · ' + bd(e.on ? 'acc_on' : 'acc_off'), ed0 ? btn('edit-emp', 'edit', t('edit'), 'ghost', e.id) : '', true, avatar(e, true));
  h += card(t('info'), kv([[t('email'), ltr(e.email)], [t('phone'), tel(e.phone)], [t('created'), fd(e.created)]])) + accCard('e', e);
  var tpl = '<label class="fl inline"><span>' + t('apply_tpl') + '</span><select data-tpl="' + e.id + '"' + (ed ? '' : ' disabled') + '><option value="">' + t('choose') + '</option>' + Object.keys(TPL).map(function (k) { return '<option value="' + k + '">' + t(k) + '</option>'; }).join('') + '</select></label>';
  var mx = '<div class="scroll"><table class="tbl matrix"><thead><tr><th>' + t('feature') + '</th><th>' + t('a_v') + '</th><th>' + t('a_e') + '</th><th>' + t('a_c') + '</th></tr></thead><tbody>' + MODS.filter(function (m) { return !m[2]; }).map(function (m) {
    var p = e.perm[m[0]] || {};
    return '<tr><td class="name"><b>' + t('mod_' + m[0]) + '</b><small>' + t('modh_' + m[0]) + '</small></td>' + ['v', 'e', 'c'].map(function (a) {
      if (m[1].indexOf(a) < 0) return '<td class="na" aria-label="' + t('na') + '">—</td>';
      return '<td><label class="cbx"><input type="checkbox" data-perm="' + e.id + '|' + m[0] + '|' + a + '"' + (p[a] ? ' checked' : '') + (ed && grantable(m[0], a) ? '' : ' disabled') + ' aria-label="' + esc(t('mod_' + m[0]) + ' · ' + t('a_' + a)) + '"><span></span></label></td>';
    }).join('') + '</tr>';
  }).join('') + '</tbody></table></div>';
  h += card(t('permissions'), '<p class="muted">' + t('perm_hint') + '</p>' + (self ? '<div class="notice">' + icon('lock') + '<p>' + t('perm_self') + '</p></div>' : '') + '<div class="tplrow">' + tpl + (ed ? btn('perm-all', 'ok', t('pall'), 'ghost sm', e.id) + btn('perm-none', 'x', t('pnone'), 'ghost sm', e.id) : '') + '</div>' + mx + optRows(e, ed) + '<div class="notice">' + icon('shield') + '<p>' + t('perm_server') + '</p></div>');
  return h;
}

function logCard() { return card(t('activity'), D.log.length ? '<div class="list flat">' + D.log.slice(0, 40).map(function (x) { return srow('<span class="si">' + icon('clock') + '</span>', fill(t('log_' + x.k), escAll(ar() && x.o.na ? Object.assign({}, x.o, { n: x.o.na }) : x.o)), whoName(x.who) + ' · ' + x.at, ''); }).join('') + '</div>' : empty(t('no_activity'), 'clock')); }
/* ---------- Settings: each card for whoever holds its option ---------- */
function pSettings() {
  if (!setMay()) return deny(); var may = can('settings', 'e');
  var h = ph(t('n_settings'), t('settings_sub'));
  if (may) h += card(t('rate_t'), '<div class="g2 end">' + fm('rate', t('rate_l'), D.rate) + '<button class="btn pri" data-act="save-rate">' + t('save') + '</button></div>');
  if (may) h += card(t('paysetup'), fi('acct', t('acct'), D.acct) + '<div class="qrrow"><div class="qr">' + (D.qr ? '<img src="' + D.qr + '" alt="QR">' : 'QR') + '</div>' + ffile('qr', t('qrup'), 'image/*') + '</div><div class="acts"><button class="btn pri" data-act="save-acct">' + t('save') + '</button></div>');
  if (may) h += areaCard() + critCard();
  h += card(t('legal'), '<div class="list flat">' + [['priv', 'priv'], ['terms', 'terms'], ['del', 'del_page']].map(function (k) { return row({ act: 'legal', k: k[0] }, '<span class="si">' + icon('shield') + '</span>', t(k[1]), k[0] === 'del' ? t('del_page_s') : t('in_app_page'), ''); }).join('') + '</div>' + kv([[t('support'), ltr(D.phone) + ' <small class="muted">' + t('demoph') + '</small>']]));
  if (can('audit')) h += logCard();
  return h;
}
function escAll(o) { var r = {}; for (var k in o) r[k] = esc(o[k]); return r; }

/* ---------- Search ---------- */
function pSearch() {
  if (!canSearch()) return deny();
  var f = F('search'), tys = [['all', t('all')]];
  if (can('tenants')) tys.push(['tcur', t('t_cur')], ['tpast', t('t_past')]);
  if (can('owners')) tys.push(['owners', t('n_owners')]);
  if (can('buildings')) tys.push(['bldg', t('n_buildings')], ['units', t('units')]);
  var h = ph(t('search_all'), t('search_sub'));
  h += '<div class="tb"><label class="sch big">' + icon('search') + '<input type="search" id="gsearch" data-search="search" value="' + esc(f.q) + '" placeholder="' + t('search_ph') + '" aria-label="' + t('search_all') + '" autofocus>' + clrB() + '</label><div class="chips">' + chips('search', 'ty', tys, f.ty) + '</div></div>';
  return h + results(function () {
    var f = F('search'), q = f.q.trim(); if (q.length < 2) return empty(t('search_hint'), 'search');
    var out = '', ty = f.ty, cnt = 0;
    function grp(title, items) { if (!items.length) return; cnt += items.length; out += '<h3 class="gh">' + title + ' <span>' + items.length + '</span></h3><div class="list">' + items.slice(0, 25).join('') + '</div>'; }
    if (can('tenants') && (ty === 'all' || ty === 'tcur')) grp(t('t_cur'), D.tenants.filter(function (x) { return !x.deleted && isCurrent(x) && matchQ(q, tenantFields(x)); }).map(tenantRow));
    if (can('tenants') && (ty === 'all' || ty === 'tpast')) grp(t('t_past'), D.tenants.filter(function (x) { return !x.deleted && !isCurrent(x) && matchQ(q, tenantFields(x)); }).map(tenantRow));
    if (can('owners') && (ty === 'all' || ty === 'owners')) grp(t('n_owners'), D.owners.filter(function (o) { return !o.deleted && matchQ(q, [o.en, o.ar, o.phone, o.phone2, o.email]); }).map(function (o) { return row({ act: 'open', p: 'owner', id: o.id }, avatar(o), nm(o), ltr(o.phone), bd('o_' + o.status)); }));
    if (can('buildings') && (ty === 'all' || ty === 'bldg')) grp(t('n_buildings'), D.buildings.filter(function (b) { return matchQ(q, [b.en, b.ar, b.addrEn, b.addrAr].concat(ptWords(bTys(b)))); }).map(function (b) { return row({ act: 'open', p: 'building', id: b.id }, '<span class="si">' + icon('bldg') + '</span>', nm(b), tx(b, 'addr'), ''); }));
    if (can('buildings') && (ty === 'all' || ty === 'units')) grp(t('units'), D.units.filter(function (u) { var b = B(u.b); return (matchQ(q, [b.en + ' ' + u.label, b.ar + ' ' + u.label, u.label]) && q.length <= 30 && /\d/.test(latin(q))) || (uTy(u) && matchQ(q, ptWords([uTy(u)]))); }).map(function (u) { var l = activeLease(u.id); return row({ act: 'open', p: 'unit', id: u.id }, '<span class="si">' + icon('door') + '</span>', unitName(u), l ? nm(TN(l.t)) : t('vacant'), ''); }));
    return cnt ? out : empty(t('no_results'), 'search');
  });
}

PAGES.dashboard = pDashboard; PAGES.buildings = pBuildings; PAGES.building = pBuilding; PAGES.units = pUnits; PAGES.unit = pUnit; PAGES.tenants = pTenants; PAGES.tenant = pTenant;
PAGES.lease = pLease; PAGES.owners = pOwners; PAGES.owner = function () { return pOwner(false); }; PAGES.payments = pPayments; PAGES.maintenance = pMaint; PAGES.reports = pReports;
PAGES.listings = pListings; PAGES.inbox = pInbox; PAGES.tasks = pTasks; PAGES.employees = pEmployees; PAGES.employee = pEmployee; PAGES.settings = pSettings; PAGES.search = pSearch;

/* Lease length shown the same way everywhere */
function endInfo(l) { if (!l.end) return t('open_ended') + ' <small class="muted">· ' + t('no_fixed_end') + '</small>'; var n = daysBetween(TODAY, l.end); return fd(l.end) + ' <small class="muted">· ' + (n >= 0 ? tf('days_left', { n: grp(n) }) : tf('days_over', { n: grp(-n) })) + '</small>' + (expiring(l) ? ' ' + bd('ls_expiring') : ''); }
function durTxt(l) { if (!l.end) return t('dur_open'); var m = Math.round(daysBetween(l.start, addDays(l.end, 1)) / 30.44), y = Math.floor(m / 12), r = m % 12; return [y ? tf(y === 1 ? 'n_year' : 'n_years', { n: y }) : '', r ? tf(r === 1 ? 'n_month' : 'n_months', { n: r }) : ''].filter(Boolean).join(' ') || tf('n_days', { n: daysBetween(l.start, l.end) + 1 }); }
