/* Who sees what: the administrator decides, per owner and per employee, what is shown of tenants and money, for everything, a building or a unit,
   and which buildings and units an employee works in. The server applies the rules to every read (migration 20261231000900);
   this file has the administrator's screen, and shows "not shown" where the server left something out. */
(function () {
  'use strict';
  var LV = window.LIVE, F = LV.fin, rpc = F.rpc, cached = F.cached;
  var FL = ['occ', 'name', 'contact', 'dates', 'rent', 'status', 'history', 'receipts', 'accounts'];
  var TX = {
    n_vis: ['Who sees what', 'صلاحيات الاطلاع'], mod_visibility: ['Who sees what', 'صلاحيات الاطلاع'], modh_visibility: ['What each owner and employee sees, and who works in which building. Shows others only what is shown to them. For employees it needs Employee management', 'ما يراه كل مالك وموظف، ومن يعمل في أي بناية. ولا يُظهر لغيره ما هو محجوب عنه. وللموظفين يحتاج إدارة الموظفين'], vs_sub: ['Decide what each owner and employee sees', 'حدد ما يراه كل مالك وكل موظف'],
    vs_own: ['Owners', 'المالكون'], vs_emp: ['Employees', 'الموظفون'],
    vs_occ: ['Occupied or vacant', 'مؤجرة أو شاغرة'], vs_name: ['Tenant name', 'اسم المستأجر'], vs_contact: ['Tenant phone and email', 'هاتف المستأجر وبريده'], vs_dates: ['Move-in and lease dates', 'تواريخ السكن والعقد'],
    vs_rent: ['Rental amounts', 'مبالغ الإيجار'], vs_status: ['Payment status (paid, late)', 'حالة الدفع (مدفوع، متأخر)'], vs_history: ['Payment history', 'سجل الدفعات'], vs_receipts: ['Receipts', 'الإيصالات'], vs_accounts: ['Accounts and reports', 'الحسابات والتقارير'],
    vs_rent_h: ['Without it, amounts read "Not shown"', 'بدونها تظهر كلمة «محجوب» بدل المبلغ'], vs_receipts_h: ['The picture of a receipt shows its amount', 'صورة الإيصال يظهر فيها المبلغ'],
    vs_accounts_h: ['Contains names and amounts, so it shows everything above except the phone', 'فيها الأسماء والمبالغ، فتُظهر كل ما سبق ما عدا الهاتف'],
    vs_occ_h: ['Everything about a tenant needs it', 'كل ما يخص المستأجر يحتاجها'],
    vs_yes: ['Shown', 'يظهر'], vs_no: ['Hidden', 'محجوب'], vs_same: ['No change', 'بدون تغيير'], vs_gen: ['As general', 'مثل العام'],
    vs_all: ['Sees everything', 'يرى كل شيء'], vs_all_c: ['Sees everything except the tenant\'s phone', 'يرى كل شيء ما عدا هاتف المستأجر'], vs_none: ['Tenant and money hidden', 'المستأجرون والمبالغ محجوبة'], vs_some: ['Sees {n} of {m}', 'يرى {n} من {m}'], vs_exc: ['{n} special settings', '{n} إعدادات خاصة'],
    vs_kept: ['From before, not reviewed', 'من قبل، بانتظار مراجعتك'], vs_new: ['New: nothing opened yet', 'جديد: لم تفتح له شيئًا بعد'],
    vs_rev_t: ['Review what people saw before', 'راجع ما كان يراه المستخدمون'], vs_rev_p: ['{n} people were here before this page. They still see exactly what they saw. Nothing changes until you decide.', '{n} مستخدمين موجودون قبل هذه الصفحة، وما زالوا يرون نفس ما كانوا يرونه تمامًا. لا يتغير شيء حتى تقرر أنت.'],
    vs_rev_ok: ['Keep all as they are', 'إبقاء الجميع كما هم'], vs_keep: ['Keep as it is', 'إبقاؤه كما هو'], vs_rev_done: ['Reviewed', 'تمت المراجعة'],
    vs_pick: ['Choose people, then what they see', 'اختر الأشخاص ثم ما يرونه'], vs_sel_all: ['Choose all', 'تحديد الكل'], vs_sel_none: ['Clear', 'إلغاء التحديد'], vs_n: ['{n} chosen', 'المحدد: {n}'],
    vs_edit: ['What they see', 'ما يرونه'], vs_asg: ['Buildings and units', 'البنايات والوحدات'], vs_reset: ['Reset', 'رجوع للوضع الأول'],
    vs_reset_p: ['Tenants, amounts, receipts and accounts are hidden from: {n}. Their special settings for buildings and units are removed.', 'تُحجب المعلومات عن المستأجرين والمبالغ والإيصالات والحسابات عن: {n}. وتُلغى إعداداتهم الخاصة بالبنايات والوحدات.'],
    vs_general: ['For all their buildings', 'لكل بناياته'], vs_special: ['Special settings', 'إعدادات خاصة ببناية أو وحدة'], vs_special_p: ['A unit wins over its building, and a building over the general setting.', 'إعداد الوحدة يغلب إعداد البناية، وإعداد البناية يغلب الإعداد العام.'], vs_special_0: ['None: the general setting applies everywhere.', 'لا يوجد: الإعداد العام يسري على الكل.'],
    vs_add: ['Building or unit', 'بناية أو وحدة'], vs_rm: ['Remove', 'إلغاء'], vs_where: ['Where', 'أين'], vs_w_all: ['All their buildings and units, now and later', 'كل بناياتهم ووحداتهم، الآن ولاحقًا'], vs_w_b: ['Chosen buildings', 'بنايات محددة'], vs_w_u: ['Chosen units', 'وحدات محددة'],
    vs_show_all: ['Show all', 'إظهار الكل'], vs_hide_all: ['Hide all', 'حجب الكل'], vs_need: ['Choose what to show or hide.', 'اختر ما يظهر أو يُحجب.'], vs_need_w: ['Choose at least one building or unit.', 'اختر بناية أو وحدة واحدة على الأقل.'],
    vs_over: ['Replaces special settings for the same items.', 'يحل محل الإعدادات الخاصة لنفس البنود.'], vs_saved: ['Saved. It applies from now.', 'تم الحفظ، ويسري من الآن.'],
    vs_a_all: ['All buildings, now and later', 'كل البنايات، الآن ولاحقًا'], vs_a_some: ['{b} buildings, {u} units', 'البنايات: {b}، الوحدات: {u}'], vs_a_none: ['No building yet: sees no property', 'بلا بنايات: لا يرى أي عقار'], vs_a_h: ['This only decides where they work. What they see of tenants and money is set separately.', 'هذا يحدد مكان عمله فقط. ما يراه عن المستأجرين والمبالغ يُحدد لوحده.'],
    vs_a_on: ['Assign', 'إسناد'], vs_a_off: ['Take away', 'سحب'], vs_a_what: ['What to do', 'الإجراء'], vs_whole: ['Whole building', 'البناية كاملة'], vs_no_b: ['No buildings.', 'لا توجد بنايات.'],
    vs_rights: ['Rights to work in each section stay on the employee\'s page. Both are needed.', 'صلاحية العمل بكل قسم تبقى في صفحة الموظف، والاثنتان مطلوبتان معًا.'], vs_books: ['The company\'s books also need "all buildings".', 'دفاتر الشركة تحتاج أيضًا «كل البنايات».'],
    vs_me: ['You see what the management opened for you. The rest reads "Not shown".', 'ترى ما سمحت به الإدارة، والباقي يظهر بكلمة «محجوب».'], vs_nopay: ['No payments shown to you.', 'لا توجد دفعات ظاهرة لك.'], vs_locked: ['Part of this is not shown to you, so it cannot be edited. Ask the management.', 'جزء من هذه المعلومات محجوب عنك، لذلك لا يمكن تعديلها. راجع الإدارة.'],
    vs_page: ['The management has not opened this page for you.', 'لم تفتح لك الإدارة هذه الصفحة.'],
    vs_tenant: ['Tenant (name not shown)', 'مستأجر (الاسم محجوب)'],
    log_visibility_set: ['Changed what people see', 'تغيير صلاحيات الاطلاع']
  };
  for (var k in TX) T[k] = TX[k];
  F.errs.push(['the chosen buildings do not belong', 'The chosen buildings do not belong to the chosen owners.', 'البنايات المحددة ليست للمالكين المحددين.'], ['choose at least one person', 'Choose at least one person.', 'اختر شخصًا واحدًا على الأقل.']);

  /* ================= For a person with something hidden ================= */
  var NOD = '0000-00-00';
  function vis() { return (LV.me && LV.me.vis) || {}; }
  function lim() { return !!vis().limited; }
  function off(f) { return lim() && vis()[f] === 'none'; }
  LV.maskPays = function (ps) { ps.forEach(function (p) { var x = find(D.pays, p.id); if (!x) return; if (p.currency == null) { x.amt = NaN; x.cur = 'USD'; x.rt = D.rate; } if (p.status == null) x.status = LV.me.kind === 'owner' ? 'confirmed' : ''; }); };
  LV.masked = function (raw) {
    var st = {}; raw.states.forEach(function (s) { st[s.lease_id] = s; });
    raw.units.forEach(function (u) { var x = U(u.id); if (!x) return; if (u.availability == null) x.hidOcc = 1; if (u.currency == null) { x.rent = NaN; x.approx = 0; x.cur = 'USD'; var l = D.listings.find(function (z) { return z.u === u.id; }); if (l) { l.pr = NaN; l.c = 'USD'; l.ap = 0; } } });
    raw.leases.forEach(function (r) {
      var l = L(r.id), s = st[r.id] || {}; if (!l) return; l.lim = 1; l.st = s.state || null; l.paysShown = s.history;
      if (r.currency == null) { l.rent = NaN; l.cur = 'USD'; l.due = '—'; }
      if (r.start_date == null) { l.hidDates = 1; l.start = l.moveIn = l.created = NOD; l.end = null; l.moveOut = r.status === 'completed' || r.status === 'terminated' ? NOD : null; }
    });
    LV.maskPays(raw.payments);
    raw.tenants.forEach(function (r) { var x = TN(r.id); if (x && r.phone == null) x.hidCon = 1; if (x && r.full_name == null) { x.hidName = 1; x.en = T.vs_tenant[0]; x.ar = T.vs_tenant[1]; } });
    if (vis().name !== 'all') D.tenants.forEach(function (x) { if (x._lite && x.en === 'Tenant') { x.en = T.vs_tenant[0]; x.ar = T.vs_tenant[1]; } });
    /* a lease whose tenant is not in the list at all */
    raw.leases.forEach(function (r) { if (!TN(r.tenant_id) && off('name')) D.tenants.push({ id: r.tenant_id, en: T.vs_tenant[0], ar: T.vs_tenant[1], phone: '', phone2: '', email: '', on: true, created: '', note: '', noteAr: '', cons: { docs: 0 }, docs: [], blocked: 0, _lite: 1 }); });
    var e = LV.me.kind === 'staff' && E(LV.me.employee_id); if (e) { if (off('accounts')) { delete e.perm.accounting; delete e.perm.reports; } if (!vis().books) delete e.perm.ledger; }
  };
  function wrap(name, f) { var o = window[name]; window[name] = function () { return f.apply(null, [o].concat([].slice.call(arguments))); }; }
  wrap('fmt', function (o, x) { return typeof x === 'number' && isNaN(x) && lim() ? t('hid') : o(x); });
  wrap('fd', function (o, s) { return s === NOD ? t('hid') : o(s); });
  wrap('bd', function (o, key, tone) { return lim() && /_(null|undefined)?$/.test(key) ? '<span class="bd mute">' + t('hid') + '</span>' : o(key, tone); });
  ['endTxt', 'endInfo', 'durTxt', 'period'].forEach(function (n) { wrap(n, function (o, l) { return l && l.hidDates ? t('hid') : o(l); }); });
  wrap('rentStatus', function (o, l, m) { return l.lim ? (m && m !== CM ? null : l.st) : o(l, m); });
  wrap('monthPaid', function (o, l, m) { return l.lim && (isNaN(l.rent) || !l.paysShown) ? NaN : o(l, m); });
  wrap('collect', function (o, ids) { var r = o(ids); if (!lim()) return r; var dark = (ids || scopeIds()).some(function (b) { return D.units.some(function (u) { return u.b === b && u.hidOcc; }); }); if (dark) r.e = r.c = NaN; if (isNaN(r.e) || isNaN(r.c)) r.pct = NaN; if (dark || monthLeases(ids || scopeIds()).some(function (l) { return !l.st; })) { for (var s in { paid: 1, part: 1, due: 1, late: 1 }) r.n[s] = NaN; r.due = r.late = NaN; } return r; });
  wrap('collectCard', function (o, c, title) { return lim() && (isNaN(c.pct) || isNaN(c.n.paid)) ? '' : o(c, title); });
  wrap('payList', function (o, ps, s) { return lim() && !ps.length && vis().history !== 'all' ? empty(t('vs_nopay'), 'lock') : o(ps, s); });
  wrap('dashCards', function (o) { var cs = o.apply(null, [].slice.call(arguments, 1)); if (lim() && vis().history !== 'all') cs.forEach(function (c) { if (c.id === 'review') c.v = NaN; }); return cs; });
  /* A form filled with "not shown" must not be saved over the real values: the server refuses it, and here it does not open */
  function locked(name, hid) { var o = A[name]; if (o) A[name] = function (d) { if (lim() && hid(d || {})) { toast(t('vs_locked'), 'info'); return 'keep'; } return o(d); }; }
  locked('edit-tenant', function (d) { var x = TN(d.id); return x && (x.hidCon || x.hidName); });
  locked('edit-unit', function (d) { var u = U(d.id); return u && isNaN(u.rent); });
  locked('lease-term', function (d) { var l = L(d.id); return l && l.hidDates; });
  function note(k0) { return '<div class="notice vs-note">' + icon('lock') + '<p>' + t(k0) + '</p></div>'; }
  /* Pages: the note under the heading; a page with nothing opened is replaced by it and leaves the menu */
  function shut(p) { return p === 'ofin' || p === 'fbldg' || p === 'reports' ? off('accounts') : p === 'payments' ? off('rent') && off('status') && off('history') && off('receipts') : false; }
  ['dashboard', 'payments', 'reports', 'ofin', 'fbldg', 'tenant', 'lease', 'unit', 'building', 'tenants'].forEach(function (p) {
    var o = PAGES[p]; if (!o) return;
    PAGES[p] = function () {
      if (!lim() || (role() !== 'owner' && role() !== 'staff')) return o();
      if (shut(p)) return ph(t(p === 'ofin' || p === 'fbldg' ? 'n_ofin' : p === 'reports' ? 'n_reports' : 'n_payments'), '') + card('', empty(t('vs_page'), 'lock'));
      var h = o(); if (p === 'building' && off('accounts')) h = h.replace(/<section class="card fin-link">.*?<\/section>/, '').replace(/<button class="btn ghost"[^>]*data-p="reports".*?<\/button>/, '');
      var i = h.indexOf('<div class="ph">'), j = i < 0 ? -1 : h.indexOf('</div></div>', i) + 12; if (i < 0) return h;
      /* after the heading block: count its nested divs */
      var d = 0, re = /<div\b|<\/div>/g, m; re.lastIndex = i; while ((m = re.exec(h))) { d += m[0] === '</div>' ? -1 : 1; if (!d) { j = m.index + 6; break; } }
      return h.slice(0, j) + note('vs_me') + h.slice(j);
    };
  });

  /* ================= The administrator's screen ================= */
  MODS.push(['visibility', 'e', 1]); ROLEP.vis = ['admin', 'staff']; ROLEP.visp = ['admin', 'staff']; PARENT.visp = 'vis'; DEF.vis = { q: '' };
  var navItems0 = window.navItems;
  window.navItems = function () {
    var items = navItems0(), r = role();
    if (can('visibility', 'e')) { var i = items.findIndex(function (x) { return x[0] === 'settings'; }); items.splice(i < 0 ? items.length : i, 0, ['vis', 'eye', 'n_vis', 1, 'g_co']); }
    if (lim() && (r === 'owner' || r === 'staff')) items = items.filter(function (x) { return !shut(x[0]); });
    return items;
  };
  /* How many people wait for a decision: new ones with nothing opened, and earlier ones not reviewed */
  LV.visCount = async function () { var b = {}; (await LV.q('visibility_rules')).forEach(function (r) { if (!r.building_id) b[r.owner_id || r.employee_id] = r; }); LV.visN = D.owners.concat(D.employees.filter(covers)).filter(function (p) { return !p.deleted && todo({ base: b }, p.id); }).length; };
  var badge0 = window.badgeFor;
  window.badgeFor = function (p) { return p === 'vis' && can('visibility', 'e') && LV.visN > 0 ? '<em class="nb">' + LV.visN + '</em>' : badge0(p); };
  var sel = {};
  function data() {
    return cached('vis', async function () {
      var all = await Promise.all([LV.q('visibility_rules'), LV.q('unit_staff'), LV.q('building_staff'), LV.q('building_owner_shares')]), x = { base: {}, exc: {}, us: {}, bs: {}, sh: {} };
      var add = function (o, k0, v0) { (o[k0] = o[k0] || []).push(v0); };
      all[0].forEach(function (r) { var id = r.owner_id || r.employee_id; if (!r.building_id) x.base[id] = r; else add(x.exc, id, r); });
      all[1].forEach(function (r) { add(x.us, r.employee_id, r.unit_id); }); all[2].forEach(function (r) { add(x.bs, r.employee_id, r.building_id); }); all[3].forEach(function (r) { add(x.sh, r.owner_id, r.building_id); });
      return x;
    });
  }
  /* (an employee with this option does not find themselves here, nor somebody with more rights than they have) */
  function people(k0) { return (k0 === 'emp' ? D.employees.filter(covers) : D.owners).filter(function (x) { return !x.deleted; }); }
  function isEmp(id) { return !!E(id); }
  function P1(id) { return E(id) || O(id); }
  function key(ids) { return { owners: ids.filter(function (i) { return !isEmp(i); }), employees: ids.filter(isEmp) }; }
  function has(x, id, f) { var b = x.base[id]; return !!(b && b.flags[f]); }
  function todo(x, id) { var b = x.base[id]; return !b ? 'vs_new' : b.kept && !b.reviewed_at ? 'vs_kept' : ''; }
  function sum(x, id) {
    var n = FL.filter(function (f) { return has(x, id, f); }).length, all = FL.length - (has(x, id, 'contact') ? 0 : 1), e = (x.exc[id] || []).length;
    return (n >= all ? t(n < FL.length ? 'vs_all_c' : 'vs_all') : n ? tf('vs_some', { n: n, m: FL.length }) : t('vs_none')) + (e ? ' · ' + tf('vs_exc', { n: e }) : '');
  }
  function asg(x, id) { var e = E(id), b = (x.bs[id] || []).length, u = (x.us[id] || []).length; return e.allB ? t('vs_a_all') : b || u ? tf('vs_a_some', { b: b, u: u }) : t('vs_a_none'); }
  function tab() { return S.tab.vis === 'emp' ? 'emp' : 'own'; }
  function shown() { var f = window.F('vis'); return people(tab()).filter(function (p) { return matchQ(f.q, [p.en, p.ar, p.phone, p.titleEn, p.titleAr]); }); }

  function pVis() {
    if (!can('visibility', 'e')) return deny();
    var x = data(), h = ph(t('n_vis'), t('vs_sub')); if (!x || x.e) return h + F.wait(x); x = x.d;
    var old = D.owners.concat(D.employees.filter(covers)).filter(function (p) { return !p.deleted && todo(x, p.id) === 'vs_kept'; });
    if (old.length) h += card(t('vs_rev_t'), '<p class="muted">' + tf('vs_rev_p', { n: old.length }) + '</p><div class="acts">' + btn('vis-keep', 'ok', t('vs_rev_ok'), 'pri', 'all') + '</div>');
    h += seg('vis', [['own', t('vs_own') + ' · ' + people('own').length], ['emp', t('vs_emp') + ' · ' + people('emp').length]], tab()) + tbar('vis', t(tab() === 'emp' ? 'search_emp' : 'search_owners'));
    return h + results(function () {
      var ps = shown(), n = ps.filter(function (p) { return sel[p.id]; }).length; if (!ps.length) return empty(t('no_results'), 'users');
      var b = '<div class="vs-bar"><p class="muted">' + (n ? '<b>' + tf('vs_n', { n: n }) + '</b>' : t('vs_pick')) + '</p>' + btn('vis-all', n === ps.length ? 'x' : 'check', t(n === ps.length ? 'vs_sel_none' : 'vs_sel_all'), 'ghost sm') +
        (n ? btn('vis-edit', 'eye', t('vs_edit'), 'pri sm') + (tab() === 'emp' ? btn('vis-asg', 'bldg', t('vs_asg'), 'ghost sm') : '') + btn('vis-reset', 'lock', t('vs_reset'), 'ghost sm') : '') + '</div>';
      return b + '<div class="list">' + ps.map(function (p) {
        var w = todo(x, p.id);
        return '<div class="vs-row"><label class="vs-ck"><input type="checkbox" data-vsel="' + p.id + '"' + (sel[p.id] ? ' checked' : '') + ' aria-label="' + nm(p) + '"></label>' + row({ act: 'open', p: 'visp', id: p.id }, '', nm(p), (tab() === 'emp' ? asg(x, p.id) + '<br>' : '') + sum(x, p.id), w ? '<span class="bd ' + (w === 'vs_new' ? 'info' : 'warn') + '">' + t(w) + '</span>' : '') + '</div>';
      }).join('') + '</div>';
    });
  }
  function st1(v0) { return '<span class="bd ' + (v0 ? 'ok' : 'mute') + '">' + t(v0 ? 'vs_yes' : 'vs_no') + '</span>'; }
  function place(r) { var b = B(r.building_id), u = r.unit_id && U(r.unit_id); return u ? unitName(u) : b ? nm(b) : t('building'); }
  function pVisp() {
    if (!can('visibility', 'e')) return deny(); var id = S.view.id, p = P1(id); if (!p || (isEmp(id) && !covers(p))) return deny();
    var x = data(), em = isEmp(id), h = ph(nm(p), t(em ? 'r_staff' : 'r_owner'), '', true); if (!x || x.e) return h + F.wait(x); x = x.d;
    if (todo(x, id) === 'vs_kept') h += '<div class="notice gold">' + icon('clock') + '<div><b>' + t('vs_kept') + '</b><p>' + btn('vis-keep', 'ok', t('vs_keep'), 'ghost sm', id) + '</p></div></div>';
    if (em) {
      var bs = p.allB ? [] : (x.bs[id] || []).map(B).filter(Boolean), us = (x.us[id] || []).map(U).filter(Boolean);
      h += card(t('vs_asg'), (p.allB ? '<p>' + t('vs_a_all') + '</p>' : bs.length || us.length ? '<div class="chips wrap">' + bs.map(function (b) { return '<span class="bd ok">' + nm(b) + '</span>'; }).concat(us.map(function (u) { return '<span class="bd info">' + unitName(u) + '</span>'; })).join('') + '</div>' : '<p>' + t('vs_a_none') + '</p>') + '<p class="muted sm">' + t('vs_a_h') + '</p>', btn('vis-asg', 'edit', t('edit'), 'ghost sm', id));
    }
    h += card(t('vs_general'), '<div class="vs-list">' + FL.map(function (f) { return '<div><span>' + t('vs_' + f) + '</span>' + st1(has(x, id, f)) + '</div>'; }).join('') + '</div>', btn('vis-edit', 'edit', t('edit'), 'ghost sm', id));
    var ex = (x.exc[id] || []).slice().sort(function (a, b) { return place(a) < place(b) ? -1 : 1; });
    h += card(t('vs_special'), '<p class="muted sm">' + t(ex.length ? 'vs_special_p' : 'vs_special_0') + '</p>' + ex.map(function (r) {
      return '<div class="vs-exc"><b>' + place(r) + '</b><div class="chips wrap">' + FL.filter(function (f) { return f in r.flags; }).map(function (f) { return '<span class="bd ' + (r.flags[f] ? 'ok' : 'mute') + '">' + t('vs_' + f) + ': ' + t(r.flags[f] ? 'vs_yes' : 'vs_no') + '</span>'; }).join('') + '</div><div class="acts">' + btn('vis-edit', 'edit', t('edit'), 'ghost sm', id, { r: r.id }) + btn('vis-rm', 'x', t('vs_rm'), 'ghost sm', id, { r: r.id }) + '</div></div>';
    }).join(''), btn('vis-edit', 'plus', t('vs_add'), 'ghost sm', id, { add: 1 }));
    if (em) h += '<p class="muted sm">' + t('vs_rights') + ' ' + t('vs_books') + '</p>';
    return h + '<div class="acts">' + btn('vis-reset', 'lock', t('vs_reset'), 'ghost', id) + '</div>';
  }
  PAGES.vis = pVis; PAGES.visp = pVisp;
  F.vis = { data: data, asg: asg, sum: sum, none: function (x, id) { return !(E(id).allB || (x.bs[id] || []).length || (x.us[id] || []).length); }, some: function (x, id) { return FL.some(function (f) { return has(x, id, f); }); },
    full: function (x, id) { return E(id).allB && FL.every(function (f) { return has(x, id, f); }) && !(x.exc[id] || []).length; } };

  /* ---------- What they see ---------- */
  function chosen(d) { return d.id ? [d.id] : people(tab()).filter(function (p) { return sel[p.id]; }).map(function (p) { return p.id; }); }
  function names(ids) { return ids.slice(0, 3).map(function (i) { return '<bdi>' + nm(P1(i)) + '</bdi>'; }).join('، ') + (ids.length > 3 ? ' +' + (ids.length - 3) : ''); }
  function blds(x, ids) { return ids.some(isEmp) ? D.buildings : D.buildings.filter(function (b) { return ids.some(function (i) { return b.ownerId === i || (x.sh[i] || []).indexOf(b.id) >= 0; }); }); }
  function uIn(b) { return D.units.filter(function (u) { return u.b === b.id; }); }
  function box(v0, on, label, a) { return '<label class="ck"><input type="checkbox" ' + a + '="' + v0 + '"' + (on ? ' checked' : '') + '><span>' + label + '</span></label>'; }
  function tree(bs, onU, extra) { return bs.map(function (b) { return '<details class="vs-det"><summary>' + nm(b) + ' <small class="muted">' + tf('n_units_x', { n: uIn(b).length }) + '</small></summary>' + (extra ? extra(b) : '') + '<div class="vs-us">' + uIn(b).map(function (u) { return box(u.id, onU && onU(u), esc(u.label), 'data-vu'); }).join('') + '</div></details>'; }).join(''); }
  T.n_units_x = ['{n} units', 'الوحدات: {n}'];
  function picked(a) { return [].map.call(document.querySelectorAll('#sheet input[' + a + ']:checked'), function (i) { return i.getAttribute(a); }); }
  function three(f, val, mid) {
    return '<div class="vs-f"><span class="vs-l">' + t('vs_' + f) + (T['vs_' + f + '_h'] ? '<small class="muted">' + t('vs_' + f + '_h') + '</small>' : '') + '</span><span class="vs3" role="radiogroup" aria-label="' + esc(t('vs_' + f)) + '">' +
      (mid ? [['', mid]] : []).concat([['1', 'vs_yes'], ['0', 'vs_no']]).map(function (o) { return '<label><input type="radio" name="vs_' + f + '" value="' + o[0] + '"' + (o[0] === val ? ' checked' : '') + '><span>' + t(o[1]) + '</span></label>'; }).join('') + '</span></div>';
  }
  function get(f) { var e = document.querySelector('#sheet input[name="vs_' + f + '"]:checked'); return e ? e.value : ''; }
  function put(f, v0) { var e = document.querySelector('#sheet input[name="vs_' + f + '"][value="' + v0 + '"]'); if (e) e.checked = true; }
  A['vis-edit'] = function (d) {
    var x = data(); if (!x || !x.d) return 'keep'; x = x.d; var ids = chosen(d); if (!ids.length) return 'keep';
    var one = ids.length === 1 && !d.add, r = d.r && (x.exc[d.id] || []).find(function (z) { return z.id === d.r; }), start = {}, bs = blds(x, ids);
    FL.forEach(function (f) { start[f] = r ? (f in r.flags ? (r.flags[f] ? '1' : '0') : '') : one && d.id ? (has(x, d.id, f) ? '1' : '0') : ''; });
    var gen = one && d.id && !r;
    var where = r || gen ? '' : fsel('vsw', t('vs_where'), (d.add ? [] : [['all', t('vs_w_all')]]).concat([['b', t('vs_w_b')], ['u', t('vs_w_u')]]), d.add ? 'b' : 'all') +
      '<div id="vsw_b" class="vs-pick" hidden>' + (bs.length ? bs.map(function (b) { return box(b.id, false, nm(b), 'data-vb'); }).join('') : '<p class="muted">' + t('vs_no_b') + '</p>') + '</div><div id="vsw_u" class="vs-pick" hidden>' + (bs.length ? tree(bs) : '<p class="muted">' + t('vs_no_b') + '</p>') + '</div>';
    F.liveSheet({ title: t('vs_edit') + ' · ' + names(ids), wide: 1, ok: t('save'), focus: '.panel', body: (r ? '<p><b>' + place(r) + '</b></p>' : '') + where +
      '<div class="acts vs-q">' + btn('vis-q', 'eye', t('vs_show_all'), 'ghost sm', '', { v: '1' }) + btn('vis-q', 'lock', t('vs_hide_all'), 'ghost sm', '', { v: '0' }) + '</div>' +
      FL.map(function (f) { return three(f, start[f], r ? (start[f] === '' ? 'vs_gen' : null) : gen ? null : 'vs_same'); }).join('') + (r ? '' : '<p class="muted sm">' + t('vs_over') + '</p>') }, async function () {
      var fl = {}, w = v('vsw') || 'all', p = key(ids); FL.forEach(function (f) { var z = get(f); if (z !== '' && z !== start[f]) fl[f] = z === '1'; });
      if (r) { if (r.unit_id) p.units = [r.unit_id]; else p.buildings = [r.building_id]; } else if (!gen && w === 'b') { p.buildings = picked('data-vb'); if (!p.buildings.length) return { err: t('vs_need_w') }; } else if (!gen && w === 'u') { p.units = picked('data-vu'); if (!p.units.length) return { err: t('vs_need_w') }; }
      if (!Object.keys(fl).length) { if (!gen) return { err: t('vs_need') }; p.action = 'keep'; } else p.flags = fl;
      await rpc('set_visibility', { p: p }); sel = {}; F.clear(); return { ok: t('vs_saved') };
    });
    if (d.add) showW(); return 'keep';
  };
  function showW() { var w = v('vsw'); ['b', 'u'].forEach(function (z) { var e = document.getElementById('vsw_' + z); if (e) e.hidden = w !== z; }); }
  A['vis-q'] = function (d) { FL.forEach(function (f) { put(f, d.v); }); return 'keep'; };
  /* The same rules the server applies, shown at once: nothing about a tenant without occupancy, no accounts without what they contain */
  function tie(f, v0) {
    var need = ['name', 'occ', 'dates', 'rent', 'receipts', 'status', 'history'];
    if (f === 'accounts' && v0 === '1') need.forEach(function (z) { put(z, '1'); });
    if (f === 'occ' && v0 === '0') FL.forEach(function (z) { if (z !== 'rent' && z !== 'occ') put(z, '0'); });
    if (v0 === '1' && f !== 'rent' && f !== 'occ') put('occ', '1');
    if (v0 === '0' && need.indexOf(f) >= 0) put('accounts', '0');
  }
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el.getAttribute) return; var a = el.getAttribute('data-vsel'), n0 = el.name || '';
    if (a) { if (el.checked) sel[a] = 1; else delete sel[a]; if (CUR.results) document.getElementById('results').innerHTML = CUR.results(); var b = document.querySelector('[data-vsel="' + a + '"]'); if (b) b.focus(); return; }
    if (el.id === 'f_vsw') return showW(); if (el.id === 'f_vsall') { var bx = document.getElementById('vs_tree'); if (bx) bx.hidden = el.checked; return; }
    if (n0.indexOf('vs_') === 0) tie(n0.slice(3), el.value);
  });
  A['vis-all'] = function () { var ps = shown(), all = ps.every(function (p) { return sel[p.id]; }); ps.forEach(function (p) { if (all) delete sel[p.id]; else sel[p.id] = 1; }); };
  var seg0 = A.seg; A.seg = function (d) { if (d.k === 'vis') sel = {}; return seg0(d); };
  A['vis-rm'] = function (d) { var r = ((data() || {}).d.exc[d.id] || []).find(function (z) { return z.id === d.r; }), p = key([d.id]); if (!r) return 'keep'; p.action = 'reset'; if (r.unit_id) p.units = [r.unit_id];
    else { p.buildings = [r.building_id]; p.only = 'building'; } /* the settings of its units are listed on their own and stay */
    LV.run(async function () { await rpc('set_visibility', { p: p }); F.clear(); return { ok: t('vs_saved') }; }); return 'keep'; };
  A['vis-reset'] = function (d) { var ids = chosen(d); if (!ids.length) return 'keep'; ask(t('vs_reset'), tf('vs_reset_p', { n: names(ids) }), t('vs_reset'), function () { setTimeout(function () { LV.run(async function () { await rpc('set_visibility', { p: Object.assign(key(ids), { action: 'reset' }) }); sel = {}; F.clear(); return { ok: t('vs_saved') }; }); }, 0); }, 'bad'); return 'keep'; };
  A['vis-keep'] = function (d) { var x = data(); if (!x || !x.d) return 'keep'; var ids = d.id === 'all' ? D.owners.concat(D.employees.filter(covers)).filter(function (p) { return !p.deleted && todo(x.d, p.id) === 'vs_kept'; }).map(function (p) { return p.id; }) : [d.id];
    LV.run(async function () { await rpc('set_visibility', { p: Object.assign(key(ids), { action: 'keep' }) }); F.clear(); return { ok: t('vs_rev_done') }; }); return 'keep'; };

  /* ---------- Buildings and units of employees ---------- */
  A['vis-asg'] = function (d) {
    var x = data(); if (!x || !x.d) return 'keep'; x = x.d; var ids = chosen(d); if (!ids.length) return 'keep';
    var one = ids.length === 1, e = one && E(ids[0]), hb = one ? x.bs[ids[0]] || [] : [], hu = one ? x.us[ids[0]] || [] : [];
    F.liveSheet({ title: t('vs_asg') + ' · ' + names(ids), wide: 1, ok: t('save'), focus: '.panel', body: '<p class="muted sm">' + t('vs_a_h') + '</p>' + (one ? '' : fsel('vsd', t('vs_a_what'), [['1', t('vs_a_on')], ['0', t('vs_a_off')]], '1')) +
      '<label class="ck"><input type="checkbox" id="f_vsall"' + (e && e.allB ? ' checked' : '') + '><span>' + t('vs_a_all') + '</span></label><div id="vs_tree" class="vs-pick"' + (e && e.allB ? ' hidden' : '') + '>' +
      (D.buildings.length ? tree(D.buildings, function (u) { return hu.indexOf(u.id) >= 0; }, function (b) { return box(b.id, hb.indexOf(b.id) >= 0, '<b>' + t('vs_whole') + '</b>', 'data-vb'); }) : '<p class="muted">' + t('vs_no_b') + '</p>') + '</div>' }, async function () {
      var all = v('vsall'), b = picked('data-vb'), u = picked('data-vu'), go1 = async function (o) { if (o.buildings === 'all' || (o.buildings || []).length || (o.units || []).length) await rpc('assign_staff', { p: Object.assign({ employees: ids }, o) }); };
      var minus = function (p, q) { return p.filter(function (i) { return q.indexOf(i) < 0; }); };
      if (one) {
        if (!!e.allB !== !!all) await go1({ buildings: 'all', on: !!all });
        if (!all) { await go1({ buildings: minus(b, hb), units: minus(u, hu), on: true }); await go1({ buildings: minus(hb, b), units: minus(hu, u), on: false }); }
      } else {
        if (!all && !b.length && !u.length) return { err: t('vs_need_w') };
        await go1(all ? { buildings: 'all', on: v('vsd') === '1' } : { buildings: b, units: u, on: v('vsd') === '1' });
      }
      sel = {}; F.clear(); return { ok: t('vs_saved') };
    });
    [].forEach.call(document.querySelectorAll('#sheet .vs-det'), function (z) { if (z.querySelector('input:checked')) z.open = true; });
    return 'keep';
  };

  var css = document.createElement('style');
  css.textContent = '.vs-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:12px}.vs-bar p{margin:0;flex:1 1 180px}.vs-row{display:flex;align-items:stretch;gap:4px}.vs-row .row{flex:1;min-width:0}.vs-ck{display:flex;align-items:center;justify-content:center;width:44px;min-height:44px;flex:none;cursor:pointer}.vs-ck input{width:22px;height:22px;accent-color:var(--navy)}' +
    '.vs-list>div{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:40px;border-top:1px solid var(--line)}.vs-list>div:first-child{border-top:0}.vs-exc{border:1px solid var(--line);border-radius:12px;padding:12px;margin-top:10px}.vs-exc .chips{margin:8px 0}' +
    '.vs-f{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px 14px;padding:10px 0;border-top:1px solid var(--line)}.vs-l{flex:1 1 170px;font-weight:600}.vs-l small{display:block;font-weight:400;font-size:12px}.vs3{display:inline-flex;background:var(--soft);border-radius:12px;padding:3px}.vs3 label{position:relative;cursor:pointer}.vs3 input{position:absolute;inset:0;width:100%;height:100%;opacity:0;margin:0;cursor:pointer}.vs3 span{display:flex;align-items:center;min-height:44px;padding:0 13px;border-radius:9px;font-size:14px;white-space:nowrap;color:var(--ink2)}.vs3 input:checked+span{background:var(--card);color:var(--ink);font-weight:700;box-shadow:var(--sh)}.vs3 input:focus-visible+span{outline:2px solid var(--gold)}' +
    '.vs-pick{border:1px solid var(--line);border-radius:12px;padding:4px 12px;margin:0 0 12px;max-height:300px;overflow:auto}.vs-pick[hidden]{display:none}.vs-det{border-top:1px solid var(--line)}.vs-det:first-child{border-top:0}.vs-det summary{min-height:44px;display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:600;list-style:none}.vs-det summary::-webkit-details-marker{display:none}.vs-det summary::before{content:"+";width:16px;font-weight:700}.vs-det[open] summary::before{content:"–"}.vs-us{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:0 10px;padding-inline-start:12px}.vs-q{margin:4px 0 10px}';
  document.head.appendChild(css);
})();
