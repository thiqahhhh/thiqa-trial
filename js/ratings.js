/* Internal tenant ratings. Only the administrator and employees with the ratings permission ever see them:
   no tenant or owner page renders anything from here. In the real app the server must refuse these records
   to every other account (row level security), not just hide the screens. */

/* Tenants who can be rated: they have, or had, a lease */
function rateable() { return D.tenants.filter(function (x) { return !x.deleted && tenantLeases(x.id).some(function (l) { return l.status !== 'cancelled' && l.status !== 'pending'; }); }); }
function rateUnit(x) { var l = curLease(x.id); if (l) return unitName(U(l.u)); var last = tenantLeases(x.id)[0]; return last ? unitName(U(last.u)) + ' · ' + t('t_former') : t('no_lease'); }
function editedTxt(r) { return r.eby ? ' · ' + tf('edited_by', { n: whoName(r.eby), d: fd(r.eat) }) : ''; }

/* ---------- Ratings page ---------- */
function pRatings() {
  if (!can('ratings')) return deny();
  var xs = rateable(), nr = 0, nn = 0;
  xs.forEach(function (x) { if (ratings(x.id).length) nr++; else nn++; });
  var tabs = [['rated', t('rt_rated') + ' · ' + nr], ['none', t('rt_none') + ' · ' + nn]];
  if (can('settings', 'e')) tabs.push(['crit', t('criteria')]);
  var tab = S.tab.ratings || 'rated'; if (!tabs.some(function (z) { return z[0] === tab; })) tab = 'rated';
  var h = ph(t('n_ratings'), t('ratings_sub'));
  h += '<div class="notice gold">' + icon('lock') + '<p>' + t('rating_internal') + '</p></div>' + seg('ratings', tabs, tab);
  if (tab === 'crit') return h + critCard();
  var f = F('ratings');
  h += tbar('ratings', t('search_ratings'), bSel('ratings', f.b) + (tab === 'rated' ? chips('ratings', 'g', [['', t('all')], ['g1', t('g1')], ['g2', t('g2')], ['g3', t('g3')], ['g4', t('g4')]], f.g) +
    selF('ratings', 'so', [['new', t('so_new')], ['lo', t('so_low')], ['hi', t('so_high')]], f.so, t('sort')) : ''));
  return h + results(function () {
    var tab = S.tab.ratings || 'rated', f = F('ratings');
    var rs = rateable().filter(function (x) {
      var r = ratings(x.id)[0];
      if (tab === 'rated' ? !r : r) return false;
      if (f.b && !tenantLeases(x.id).some(function (l) { return l.b === f.b; })) return false;
      if (tab === 'rated' && f.g && grade(avgScore(r)) !== f.g) return false;
      var fl = tenantFields(x).concat(r ? [whoName(r.by), r.basis, r.basisAr, r.note, r.noteAr] : []);
      return matchQ(f.q, fl);
    });
    if (tab === 'rated') rs.sort(function (a, b) { var p = ratings(a.id)[0], q = ratings(b.id)[0]; return f.so === 'lo' ? avgScore(p) - avgScore(q) : f.so === 'hi' ? avgScore(q) - avgScore(p) : (p.at < q.at ? 1 : -1); });
    else rs.sort(function (a, b) { return (ar() ? a.ar : a.en).localeCompare(ar() ? b.ar : b.en); });
    return rs.length ? count(rs.length) + '<div class="list">' + rs.map(function (x) {
      var r = ratings(x.id)[0], sc = r ? avgScore(r) : 0;
      return row({ act: 'open', p: 'rating', id: x.id }, avatar(x), nm(x), rateUnit(x) + (r ? ' · ' + tf('rated_by', { n: whoName(r.eby || r.by), d: fd(r.eat || r.at) }) : ''),
        r ? '<span class="score sm ' + grade(sc) + '"><b>' + sc.toFixed(1) + '</b></span>' : bd('rating_none_s'));
    }).join('') + '</div>' : empty(t('no_results'), 'star');
  });
}
function critCard() {
  return card(t('criteria'), '<p class="muted">' + t('criteria_p') + '</p><div class="list flat">' + D.criteria.map(function (c) { return '<div class="row static"><span class="rm"><span class="rt">' + nm(c) + '</span><span class="rs">' + (c.on ? t('on') : t('off')) + '</span></span><span class="rr">' + ib('crit-edit', 'edit', t('rename'), { id: c.k }) + '<label class="sw"><input type="checkbox" data-crit="' + c.k + '"' + (c.on ? ' checked' : '') + ' aria-label="' + nm(c) + '"><span></span></label></span></div>'; }).join('') + '</div>', btn('crit-add', 'plus', t('add'), 'ghost sm'));
}
function pRating() {
  var x = TN(S.view.id); if (!x || x.deleted || !can('ratings')) return deny();
  var h = ph(nm(x), rateUnit(x), can('tenants') ? btn('open', 'user', t('open_profile'), 'ghost', x.id, { p: 'tenant' }) : '', true, avatar(x, true));
  return h + ratingPanel(x);
}

/* ---------- Panel used on the tenant profile and on the rating page ---------- */
function ratingPanel(x) {
  if (window.LIVE && LIVE.evalSeen && ratings(x.id).length) LIVE.evalSeen(x.id);
  var rs = ratings(x.id), r = rs[0];
  var h = '<div class="notice gold">' + icon('lock') + '<p>' + t('rating_internal') + '</p></div>';
  var add = can('ratings', 'c') ? btn('rate', 'plus', t('rate_new'), r ? 'ghost' : 'pri', x.id) : '';
  if (!r) return h + card('', empty(t('rating_none'), 'star') + (add ? '<div class="center">' + add + '</div>' : ''));
  var sc = avgScore(r), ls = L(r.l), ed = can('ratings', 'e');
  var acts = (ed ? btn('rate-edit', 'edit', t('rate_edit'), 'pri', r.id) + btn('rate-note', 'file', t('edit_note'), 'ghost', r.id) : '') + add;
  h += '<section class="card rate"><div class="rate-h"><div class="score ' + grade(sc) + '"><b>' + sc.toFixed(1) + '</b><span>/ 5</span></div><div><p class="eyebrow">' + t('overall') + '</p><p class="big2">' + t(grade(sc)) + '</p><p class="muted">' + tf('rated_by', { n: whoName(r.by), d: fd(r.at) }) + editedTxt(r) + (ls ? ' · ' + unitName(U(ls.u)) : '') + '</p></div></div>' +
    '<div class="crit">' + D.criteria.filter(function (c) { return r.sc[c.k]; }).map(function (c) { return '<div><span>' + nm(c) + (c.on ? '' : ' <small>(' + t('off') + ')</small>') + '</span>' + bar(r.sc[c.k] / 5 * 100, r.sc[c.k] >= 4 ? 'ok' : r.sc[c.k] >= 3 ? 'gold' : 'bad') + '<b>' + r.sc[c.k] + '</b></div>'; }).join('') + '</div>' +
    kv([[t('rehire'), '<b>' + (r.rehire ? t('rh_' + r.rehire) : '—') + '</b>'], [t('basis'), tx(r, 'basis')], [t('int_note'), tx(r, 'note') || '—']]) + (acts ? '<div class="acts">' + acts + '</div>' : '') + '</section>';
  h += card(tf('rate_hist', { n: rs.length }), '<div class="list flat">' + rs.map(function (z, i) {
    var lz = L(z.l), s2 = avgScore(z);
    return row({ act: 'rate-view', id: z.id }, '<span class="score sm ' + grade(s2) + '"><b>' + s2.toFixed(1) + '</b></span>', fd(z.at) + (i === 0 ? ' · ' + t('current') : '') + (z.hist && z.hist.length ? ' · ' + tf('n_edits', { n: z.hist.length }) : ''),
      whoName(z.by) + editedTxt(z) + (lz ? ' · ' + unitName(U(lz.u)) : ''), D.criteria.filter(function (c) { return z.sc[c.k]; }).map(function (c) { return '<span class="pip" title="' + nm(c) + '">' + z.sc[c.k] + '</span>'; }).join(''));
  }).join('') + '</div><p class="muted sm">' + t('rate_hist_h') + '</p>');
  return h;
}

/* ---------- Actions ---------- */
function rateForm(x, r, lid) {
  var ls = tenantLeases(x.id).filter(function (l) { return l.status !== 'cancelled' && l.status !== 'pending'; }), crit = D.criteria.filter(function (c) { return c.on || (r && r.sc[c.k]); });
  return '<div class="notice gold">' + icon('lock') + '<p>' + t('rating_internal') + '</p></div>' + fsel('rl', t('lease'), ls.map(function (l) { return [l.id, unitName(U(l.u)) + ' · ' + fd(l.start)]; }), lid || (r && r.l && L(r.l) ? r.l : ls[0].id)) +
    crit.map(function (c) { var cur = r ? r.sc[c.k] || 0 : 0; return '<fieldset class="stars"><legend>' + nm(c) + ' *</legend>' + [1, 2, 3, 4, 5].map(function (n) { return '<label><input type="radio" name="rc_' + c.k + '" value="' + n + '"' + (cur === n ? ' checked' : '') + '><span>' + n + '</span></label>'; }).join('') + '</fieldset>'; }).join('') +
    '<p class="muted sm">' + t('scale') + '</p>' + fsel('rh', t('rehire'), [['yes', t('rh_yes')], ['maybe', t('rh_maybe')], ['no', t('rh_no')]], r ? r.rehire : 'maybe') + fta('rb', t('basis') + ' *', r ? rawTx(r, 'basis') : '', t('basis_ph')) +
    fta('rn', t('int_note'), r ? rawTx(r, 'note') : '');
}
function rawTx(o, k) { return (ar() ? o[k + 'Ar'] || o[k] : o[k] || o[k + 'Ar']) || ''; }
function readScores(x, r) {
  var crit = D.criteria.filter(function (c) { return c.on || (r && r.sc[c.k]); }), sc = {}, miss = false;
  crit.forEach(function (c) { var e = document.querySelector('input[name="rc_' + c.k + '"]:checked'); if (!e) miss = true; else sc[c.k] = +e.value; });
  return miss ? null : sc;
}
function snap(r) { return { sc: Object.assign({}, r.sc), rehire: r.rehire, basis: r.basis, basisAr: r.basisAr, note: r.note, noteAr: r.noteAr, l: r.l, by: r.eby || r.by, at: r.eat || r.at }; }
function backToRating(x) { if (S.view.p === 'tenant' && S.view.id === x.id) S.tab.tenant = 'rating'; else if (!(S.view.p === 'rating' && S.view.id === x.id)) go(can('tenants') ? 'tenant' : 'rating', x.id); if (S.view.p === 'tenant') S.tab.tenant = 'rating'; }

/* New rating: a new entry; earlier ones stay in the history */
A.rate = function (d) {
  if (!guard('ratings', 'c')) return 'keep'; var x = TN(d.id);
  var ls = tenantLeases(x.id).filter(function (l) { return l.status !== 'cancelled' && l.status !== 'pending'; }); if (!ls.length) { toast(t('rate_nolease'), 'bad'); return 'keep'; }
  var prev = ratings(x.id)[0];
  sheet({ title: tf('rate_for', { n: nm(x) }), wide: 1, body: rateForm(x, prev ? { sc: prev.sc, rehire: prev.rehire, l: prev.l } : null, d.l), onOk: function () {
    var sc = readScores(x, null); if (!sc) return t('need_scores'); if (!v('rb')) return t('need_basis');
    D.ratings.push({ id: nid('r'), t: x.id, l: v('rl'), sc: sc, rehire: v('rh'), basis: v('rb'), basisAr: v('rb'), note: v('rn'), noteAr: v('rn'), by: me(), at: TODAY, hist: [] });
    lg('rate', x); toast(t('rate_saved')); backToRating(x);
  } });
  return 'keep';
};
/* Edit a rating in place; the version it replaces is kept with who changed it and when */
A['rate-edit'] = function (d) {
  if (!guard('ratings', 'e')) return 'keep'; var r = find(D.ratings, d.id); if (!r) return 'keep'; var x = TN(r.t);
  sheet({ title: t('rate_edit') + ' · ' + nm(x), wide: 1, body: rateForm(x, r) + '<p class="muted sm">' + t('rate_edit_h') + '</p>', onOk: function () {
    var sc = readScores(x, r); if (!sc) return t('need_scores'); if (!v('rb')) return t('need_basis');
    (r.hist = r.hist || []).unshift(snap(r));
    r.sc = sc; r.l = v('rl'); r.rehire = v('rh'); r.basis = v('rb'); r.basisAr = v('rb'); r.note = v('rn'); r.noteAr = v('rn'); r.eby = me(); r.eat = TODAY;
    lg('rate_edit', x); toast(t('rate_saved')); backToRating(x);
  } });
  return 'keep';
};
A['rate-note'] = function (d) {
  if (!guard('ratings', 'e')) return 'keep'; var r = find(D.ratings, d.id); if (!r) return 'keep'; var x = TN(r.t);
  sheet({ title: t('edit_note') + ' · ' + nm(x), body: '<p class="muted sm">' + t('internal_hint') + '</p>' + fta('rn', t('int_note'), rawTx(r, 'note')), onOk: function () {
    (r.hist = r.hist || []).unshift(snap(r)); r.note = v('rn'); r.noteAr = v('rn'); r.eby = me(); r.eat = TODAY; lg('rate_edit', x); toast(t('saved'));
  } });
  return 'keep';
};
A['rate-view'] = function (d) {
  if (!guard('ratings')) return 'keep'; var r = find(D.ratings, d.id); if (!r) return 'keep'; var x = TN(r.t), lz = L(r.l), sc = avgScore(r);
  var body = '<div class="rate-h"><div class="score ' + grade(sc) + '"><b>' + sc.toFixed(1) + '</b><span>/ 5</span></div><div><p class="big2">' + t(grade(sc)) + '</p><p class="muted">' + tf('rated_by', { n: whoName(r.by), d: fd(r.at) }) + editedTxt(r) + '</p></div></div>' +
    kv(D.criteria.filter(function (c) { return r.sc[c.k]; }).map(function (c) { return [nm(c), '<b>' + r.sc[c.k] + '</b> / 5']; }).concat([[t('lease'), lz ? unitName(U(lz.u)) + ' · ' + fd(lz.start) : '—'], [t('rehire'), (r.rehire ? t('rh_' + r.rehire) : '—')], [t('basis'), tx(r, 'basis')], [t('int_note'), tx(r, 'note') || '—']]));
  if (r.hist && r.hist.length) body += '<h3 class="sh3">' + t('edit_hist') + '</h3><div class="list flat">' + r.hist.map(function (z) { var s2 = avgScore(z); return srow('<span class="score sm ' + grade(s2) + '"><b>' + s2.toFixed(1) + '</b></span>', tf('version_by', { n: whoName(z.by), d: fd(z.at) }), esc((ar() ? z.basisAr || z.basis : z.basis) || '') + (z.note ? ' · ' + esc(ar() ? z.noteAr || z.note : z.note) : ''), ''); }).join('') + '</div>';
  if (can('ratings', 'e')) body += '<div class="acts">' + btn('rate-edit', 'edit', t('rate_edit'), 'pri', r.id) + '</div>';
  sheet({ title: nm(x) + ' · ' + fd(r.at), wide: 1, body: body });
  return 'keep';
};
DEF.ratings = { q: '', b: '', g: '', so: 'new' };
PAGES.ratings = pRatings; PAGES.rating = pRating;
