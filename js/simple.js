/* The everyday view of accounting, for employees who are not accountants: money received, money paid, what is still owed, in plain words.
   It shows the same server figures as the accountant's view and records through the same forms and functions; nothing is calculated differently and
   nothing is removed. One tap opens the accountant's view (journal, chart of accounts, statements), and the choice is remembered on this device. */
(function () {
  'use strict';
  var LV = window.LIVE, F = LV.fin, rpc = F.rpc, cached = F.cached, wait = F.wait, fc = F.fc, n = F.n;
  var TX = {
    sv_sum: ['Summary', 'الملخص'], sv_mov: ['Movements', 'الحركات'], sv_rep: ['Reports', 'التقارير'], sv_end: ['Close the month', 'إغلاق الشهر'],
    sv_in: ['Money in', 'قبض مبلغ'], sv_out: ['Money out', 'دفع مبلغ'], sv_move: ['Move money', 'نقل مبلغ'],
    sv_in_h: ['Someone paid us', 'شخص دفع لنا'], sv_out_h: ['We paid someone', 'دفعنا لشخص'], sv_move_h: ['From cash to card or back', 'بين الكاش والماستر كارد / تحويل'],
    sv_full: ['Accountant\'s view', 'عرض المحاسب'], sv_full_h: ['Journal entries, chart of accounts, trial balance and financial statements.', 'القيود ودليل الحسابات وميزان المراجعة والقوائم المالية.'], sv_simple: ['Simple view', 'العرض المبسّط'],
    sv_forb: ['Money of a building', 'أموال بناية'], sv_words: ['What do these words mean?', 'ما معنى هذه الكلمات؟'], sv_period: ['Period', 'الفترة'], sv_lbl_month: ['Month', 'الشهر'],
    sv_received: ['Received', 'المقبوضات'], sv_received_h: ['Rent {a} · other {b}', 'إيجارات {a} · أخرى {b}'], sv_spent: ['Building expenses', 'مصاريف البنايات'], sv_spent_h: ['Repairs, services and similar', 'صيانة وخدمات وما شابه'],
    sv_owed: ['Still owed by tenants', 'باق على المستأجرين'], sv_owed_h: ['Rent that has not been paid', 'إيجارات لم تُدفع بعد'], sv_owners: ['To pay to owners', 'يجب دفعه للمالكين'], sv_owners_h: ['Their share that we still hold', 'حصتهم الموجودة عندنا'],
    sv_comm: ['Thiqa\'s commission', 'عمولة ثقة'], sv_comm_h: ['Earned in this period', 'المكتسبة في هذه الفترة'], sv_cash: ['Building money we hold', 'أموال البنايات عندنا'], sv_cash_h: ['All of it together', 'كلها معًا'], 
    sv_g1: ['Movement of the period', 'حركة الفترة'], sv_g2: ['Still to be settled', 'المتبقي'], sv_g3: ['Where is the money?', 'أين المال؟'],
    bx_1: ['Cash', 'الكاش'], bx_2: ['Mastercard / transfer', 'الماستر كارد / تحويل'], bx_3: ['E-wallets', 'المحافظ الإلكترونية'], bx_ok: ['All figures agree for this month.', 'كل الأرقام متطابقة في هذا الشهر.'], bx_app: ['In the app', 'في التطبيق'], bx_got: ['Counted', 'المعدود'], bx_diff: ['Difference', 'الفرق'],
    bx_l1: ['Cash you counted', 'الكاش الذي عددته'], bx_l2: ['Balance of the Mastercard / transfer account', 'رصيد حساب الماستر كارد / تحويل'], bx_l3: ['Balance of the e-wallets', 'رصيد المحافظ الإلكترونية'],
    sv_tcash: ['Thiqa\'s own money', 'أموال ثقة نفسها'], sv_tcash_h: ['All of it together, today', 'كلها معًا اليوم'],
    sv_bld: ['Buildings', 'البنايات'], sv_of: ['Received {a} of {b}', 'قبضنا {a} من {b}'], sv_norent: ['No rent due in this period', 'لا إيجار مستحق في هذه الفترة'], sv_late: ['Owed {a}', 'باق {a}'], sv_alldone: ['All received', 'استُلم كله'],
    sv_all: ['All', 'الكل'], sv_fin: ['Received', 'مقبوضات'], sv_fout: ['Paid', 'مدفوعات'], sv_fmove: ['Moved', 'منقولة'], sv_find: ['Search by description, building or number', 'بحث بالوصف أو البناية أو الرقم'],
    sv_mov_h: ['Money that was really received, paid or moved. Amounts that are only due are in the accountant\'s view.', 'المبالغ التي قُبضت أو دُفعت أو نُقلت فعلا. المبالغ المستحقة فقط تجدها في عرض المحاسب.'], sv_cancelled: ['Cancelled', 'ملغاة'], sv_cancels: ['Cancels {n}', 'إلغاء للحركة {n}'],
    sv_entry: ['Movement details', 'تفاصيل الحركة'], sv_lines: ['Accounting entry (for the accountant)', 'القيد المحاسبي (للمحاسب)'],
    sv_more: ['More details (optional)', 'تفاصيل إضافية (اختياري)'], sv_how: ['How was this calculated?', 'كيف حُسب هذا؟'], sv_cmp: ['Compare the months', 'مقارنة الأشهر'], sv_set: ['Commission and owners\' shares', 'العمولة وحصص المالكين'],
    sv_due_o: ['Due to this owner now: {a}', 'المستحق لهذا المالك الآن: {a}'], sv_owner_part: ['Owners\' share', 'حصة المالكين'], sv_owner_bal: ['To pay now', 'يجب دفعه الآن'],
    sv_other: ['Something else', 'شيء آخر'], sv_other_h: ['Corrections and balances from before the app', 'تصحيحات وأرصدة ما قبل التطبيق'], sv_for_b: ['Which building?', 'أي بناية؟'], sv_for_t: ['Thiqa\'s own money', 'أموال ثقة نفسها'],
    sq_rent: ['Rent from a tenant', 'إيجار من مستأجر'], sq_rev: ['Other income of a building', 'إيراد آخر لبناية'], sq_rev_h: ['Parking, generator, services', 'موقف سيارات، مولدة، خدمات'], sq_orec: ['Money from an owner', 'مبلغ من مالك'], sq_trec: ['A tenant repaid a cost', 'مستأجر أعاد تكلفة عليه'],
    sq_crev: ['Income of Thiqa', 'إيراد لثقة'], sq_coll: ['Collect an amount owed to Thiqa', 'تحصيل مبلغ مستحق لثقة'], sq_exp: ['Building expense', 'مصروف على بناية'], sq_exp_h: ['Paid now or still to be paid', 'مدفوع الآن أو لم يُدفع بعد'], sq_pay: ['Pay an owner', 'دفع حصة مالك'], sq_ref: ['Return money to a tenant', 'إرجاع مبلغ لمستأجر'],
    sq_cexp: ['Thiqa expense', 'مصروف على ثقة'], sq_cexp_h: ['Salaries, office rent, internet', 'رواتب، إيجار المكتب، إنترنت'], sq_set: ['Pay an earlier unpaid expense', 'دفع مصروف سابق غير مدفوع'], sq_ctr: ['Thiqa: between cash and Mastercard / transfer', 'ثقة: بين الكاش والماستر كارد / تحويل'], sq_btr: ['A building: between cash and Mastercard / transfer', 'بناية: بين الكاش والماستر كارد / تحويل'], sq_com: ['Take Thiqa\'s commission', 'سحب عمولة ثقة'], sq_com_h: ['From the building\'s money to Thiqa', 'من أموال البناية إلى ثقة'],
    ra_t: ['What do you want to know?', 'ماذا تريد أن تعرف؟'], ra_arr: ['Who is late with rent?', 'من تأخر عن دفع الإيجار؟'], ra_own: ['What is due to an owner?', 'ما المستحق لمالك معيّن؟'], ra_ten: ['What did a tenant pay and owe?', 'ماذا دفع مستأجر وما الباقي عليه؟'], ra_bm: ['How did one building do in one month?', 'كيف كانت بناية واحدة في شهر واحد؟'],
    ra_co: ['How do the buildings compare?', 'كيف تُقارن البنايات ببعضها؟'], ra_exp: ['Where was money spent?', 'أين صُرفت الأموال؟'], ra_com: ['How much commission did Thiqa earn?', 'كم عمولة ثقة؟'], ra_cb: ['What came in and went out, day by day?', 'ماذا دخل وماذا خرج يومًا بيوم؟'], ra_by: ['How did one building do, month by month?', 'كيف كانت بناية واحدة شهرًا بشهر؟'], ra_cash: ['How much money of each building do we hold, and why?', 'كم من أموال كل بناية عندنا ولماذا؟'], ra_sched: ['When is each rent payment of a tenant due?', 'متى تستحق كل دفعة على المستأجر؟'], ra_docs: ['Which movements have no invoice or receipt?', 'أي حركة بلا فاتورة أو وصل؟'], ra_more: ['More reports', 'تقارير أخرى'], ra_open: ['What does Thiqa owe, and what is owed to it?', 'ما على ثقة وما لها؟'], ra_back: ['All reports', 'كل التقارير'],
    ce_next: ['Next month to close: {m}', 'الشهر التالي للإغلاق: {m}'], ce_none: ['Every finished month is closed. Nothing to do now.', 'كل الأشهر المنتهية مغلقة. لا يوجد ما تفعله الآن.'], ce_why: ['Closing saves the final statement of every building. After that nobody can change that month by mistake.', 'الإغلاق يحفظ الكشف النهائي لكل بناية، وبعده لا يمكن تغيير ذلك الشهر بالخطأ.'],
    ce_1: ['Confirm or reject waiting receipts', 'تأكيد أو رفض الإيصالات المنتظرة'], ce_1n: ['{n} waiting', '{n} بانتظارك'], ce_ok: ['Done', 'جاهز'], ce_2: ['Count the money and compare', 'عد المال وقارنه'], ce_2n: ['{a} of {b} counted', 'عُد {a} من {b}'], ce_2d: ['A difference was found: {n}', 'يوجد فرق: {n}'], ce_2h: ['Recommended, not required', 'مستحسن وليس إلزاميًا'],
    sv_count: ['Count', 'عد'],
    ce_3: ['Close the month', 'إغلاق الشهر'], ce_go: ['Open', 'فتح'], ce_all: ['All months', 'كل الأشهر'],
    wd_t: ['Words in plain language', 'الكلمات بلغة بسيطة']
  };
  for (var k in TX) T[k] = TX[k];
  var WORDS = [
    [['Cash', 'الكاش'], ['Paper money in our hands.', 'المال الورقي الموجود عندنا.']],
    [['Mastercard / transfer', 'الماستر كارد / تحويل'], ['Money that reached our account by card or by transfer.', 'المال الذي وصل إلى حسابنا بالبطاقة أو بالتحويل.']],
    [['Received', 'المقبوضات'], ['Money that reached us: rent and other income.', 'الأموال التي وصلتنا: الإيجار وأي إيراد آخر.']],
    [['Expenses', 'المصاريف'], ['What was spent on a building or on Thiqa itself.', 'ما صُرف على بناية أو على ثقة نفسها.']],
    [['Due', 'المستحق'], ['An amount that should be paid, whether it was paid or not.', 'مبلغ يجب دفعه، سواء دُفع أم لم يُدفع.']],
    [['Commission', 'العمولة'], ['Thiqa\'s part for managing the building. The rate is set for each building.', 'حصة ثقة مقابل إدارة البناية، ولكل بناية نسبتها.']],
    [['Owners\' share', 'حصة المالكين'], ['What is left for the owners after expenses and commission.', 'ما يبقى للمالكين بعد المصاريف والعمولة.']],
    [['Owners\' money', 'أموال المالكين'], ['We only keep it for them. It is not Thiqa\'s income.', 'نحتفظ بها لهم فقط، وليست إيرادًا لثقة.']],
    [['Not paid yet', 'غير مدفوع بعد'], ['The expense is known but the money is still with us.', 'المصروف معروف لكن المبلغ ما زال عندنا.']],
    [['Cancel a movement', 'إلغاء حركة'], ['It stays visible and an opposite one is added, so nothing disappears.', 'تبقى ظاهرة وتُضاف حركة معاكسة، فلا يختفي شيء.']],
    [['Closing a month', 'إغلاق الشهر'], ['The month\'s figures become final.', 'تصبح أرقام الشهر نهائية.']]
  ];
  function uid() { return LV.me ? LV.me.id || LV.me.username || '' : ''; }
  function mem(k0, val) { try { if (val === undefined) return localStorage.getItem(k0); localStorage.setItem(k0, val); } catch (e) { S[k0] = val === undefined ? S[k0] : val; return S[k0]; } }
  /* The administrator and employees start with the simple view; a chief accountant (permission on the company books) starts with the full one, unless they hold the administrator's options as well. */
  F.simple = function () {
    if (role() !== 'admin' && role() !== 'staff') return false;
    var x = mem('thq_acc_view:' + uid()) || mem('thq_acc_view'); return x ? x !== 'full' : !(role() === 'staff' && can('ledger', 'c') && !can('money_rules', 'e'));
  };
  A['fin-view'] = function (d) { mem('thq_acc_view:' + uid(), d.v); S.tab.fin = 'dash'; S.f.fin = null; F.clear(); if (S.view.p !== 'finance') { closeSheet(); navTo('finance'); return 'keep'; } window.scrollTo(0, 0); };
  A['fin-words'] = function () { sheet({ title: t('wd_t'), body: '<dl class="wds">' + WORDS.map(function (w) { var i = ar() ? 1 : 0; return '<dt>' + w[0][i] + '</dt><dd>' + w[1][i] + '</dd>'; }).join('') + '</dl>' }); return 'keep'; };

  /* A money account in plain words: cash, Mastercard / transfer, or e-wallets. An account the company added keeps its own name. */
  function boxNo(code) { return +String(code).split('-')[0].slice(-1); }
  F.boxName = function (a) { return /-/.test(a.code) ? esc(ar() ? a.name_ar || a.name : a.name) : t('bx_' + boxNo(a.code)); };
  F.boxAsk = function (code) { return t('bx_l' + boxNo(code)); };

  F.viewFoot = function () {
    return F.simple() ? '<section class="card vfoot"><div><b>' + t('sv_full') + '</b><p class="muted sm">' + t('sv_full_h') + '</p></div><div class="chips">' + btn('fin-view', 'list', t('sv_full'), 'ghost sm', '', { v: 'full' }) + btn('fin-words', 'info', t('sv_words'), 'ghost sm') + '</div></section>' : '';
  };

  F.bigThree = function () {
    var x = [['in', 'arr_in', 'ok'], ['out', 'arr_out', 'warn'], ['move', 'swap', '']].map(function (b) { return groups(b[0]).length ? '<button class="bmove"' + attr({ act: 'fin-new', g: b[0] }) + '><span class="si ' + b[2] + '">' + icon(b[1]) + '</span><b>' + t('sv_' + b[0]) + '</b><small>' + t('sv_' + b[0] + '_h') + '</small></button>' : ''; }).join('');
    return x ? '<div class="big3">' + x + '</div>' : '';
  };

  /* ---------- The page ---------- */
  F.simplePage = function () {
    var tab = S.tab.fin || 'dash', end = can('accounting', 'e') || can('ledger'), f = F.range(), add = can('accounting', 'c') || can('ledger', 'c') || can('payments', 'c');
    if (['dash', 'mov', 'reports', 'periods', 'recon', 'act'].indexOf(tab) < 0 || (!end && (tab === 'periods' || tab === 'recon'))) return null; // screens of the accountant's view keep their own layout
    var h = ph(t('n_finance'), F.fmo(f.from) + (f.from !== f.to ? ' – ' + F.fmo(f.to) : ''), '');
    h += seg('fin', [['dash', t('sv_sum')], ['mov', t('sv_mov')], ['reports', t('sv_rep')]].concat(end ? [['periods', t('sv_end')]] : []), tab === 'recon' ? 'periods' : tab === 'act' ? 'mov' : tab);
    if (tab === 'mov') return h + moves() + F.viewFoot();
    if (tab === 'act') return h + '<p class="bk2">' + btn('seg', 'back', t('sv_mov'), 'ghost sm', '', { k: 'fin', v: 'mov' }) + '</p>' + F.pages.act() + F.viewFoot();
    if (tab === 'reports') return h + reports() + F.viewFoot();
    if (tab === 'periods') return h + closing() + F.viewFoot();
    if (tab === 'recon') return h + '<p class="bk2">' + btn('seg', 'back', t('sv_end'), 'ghost sm', '', { k: 'fin', v: 'periods' }) + '</p>' + F.pages.recon() + F.viewFoot();
    if (add) h += F.bigThree();
    if (F.apprCard) h += F.apprCard();
    h += F.rangeBar();
    var x = cached('co|' + f.from + '|' + f.to + '|' + S.cur, function () { return rpc('company_finance', { p_from: f.from + '-01', p_to: F.ymLast(f.to), p_currency: S.cur }); });
    if (!x || x.e) return h + card('', wait(x)) + F.viewFoot();
    var d = x.d, bs = d.buildings, cur = d.currency, sum = function (k, last) { return F.sumMonths(bs, k, last); };
    if (!bs.length) return h + card('', empty(t('fn_none'), 'receipt')) + F.viewFoot();
    var tile = function (k, val, sub, ic, tone, go) { return '<button class="stat"' + attr(go) + '><span class="si ' + tone + '">' + icon(ic) + '</span><span class="sl">' + t(k) + '</span><b class="sv">' + val + '</b><small class="ss">' + sub + '</small></button>'; };
    var co = sum('collected'), ot = sum('other_revenue'), rep = function (ty) { return { act: 'fin-rep', v: ty }; };
    var grp = function (k, tiles) { tiles = tiles.filter(Boolean); return tiles.length ? '<h2 class="fgh">' + t(k) + '</h2><div class="stats fin-stats sv">' + tiles.join('') + '</div>' : ''; };
    var places = function (p) { return [['bx_1', p.cash], ['bx_2', p.bank], ['bx_3', p.wallet]].map(function (z, i) { return i === 2 && !n(z[1]) ? '' : '<span class="pl"><span>' + t(z[0]) + '</span><b>' + fc(z[1], cur) + '</b></span>'; }).join(''); };
    h += grp('sv_g1', [tile('sv_received', fc(co + ot, cur), esc(tf('sv_received_h', { a: F.plain(co, cur), b: F.plain(ot, cur) })), 'arr_in', 'ok', { act: 'fin-mv', v: 'in' }), tile('sv_spent', fc(sum('expenses'), cur), t('sv_spent_h'), 'wrench', 'warn', rep('exp')), tile('sv_comm', fc(sum('commission'), cur), t('sv_comm_h'), 'star', 'gold', rep('com'))]);
    h += grp('sv_g2', [tile('sv_owed', fc(sum('debts_end', 1), cur), t('sv_owed_h'), 'alert', 'bad', rep('arr')), tile('sv_owners', fc(sum('closing_owners', 1), cur), t('sv_owners_h'), 'key', '', rep('own'))]);
    // the total comes from the monthly statements, the parts from the journal; the parts are shown only when they add up to that total
    var held = sum('closing_cash', 1), pl = cached('mny|' + f.to + '|' + cur, function () { return rpc('buildings_money', { p_to: F.ymLast(f.to), p_currency: cur }); }), q = pl && pl.d, fits = q && Math.abs(n(q.cash) + n(q.bank) + n(q.wallet) - held) < 0.005;
    var a = can('ledger') && cached('own|' + cur, function () { return rpc('cash_accounts', { p_currency: cur, p_building: null }); }), own = null;
    if (a && a.d) { own = { cash: 0, bank: 0, wallet: 0 }; a.d.forEach(function (z) { own[{ 1: 'cash', 2: 'bank', 3: 'wallet' }[boxNo(z.code)]] += n(z.balance) || 0; }); }
    h += grp('sv_g3', [tile('sv_cash', fc(held, cur), fits ? places(q) : t('sv_cash_h'), 'wallet', '', rep('cash')), own && tile('sv_tcash', fc(own.cash + own.bank + own.wallet, cur), places(own), 'shield', '', rep('cb'))]);
    h += '<p class="muted sm">' + tf('fn_cur_note', { c: cur }) + '</p>';
    h += card(t('sv_bld'), bs.map(function (b) {
      var s = function (k) { return b.months.reduce(function (z, m) { return z + (n(m[k]) || 0); }, 0); }, ch = s('charged'), got = s('collected'), debt = n(b.months[b.months.length - 1].debts_end) || 0, pc = ch ? Math.min(100, Math.round(got / ch * 100)) : 0;
      return '<button class="bline"' + attr({ act: 'open', p: 'fbldg', id: b.building_id }) + '><span class="bl1"><b>' + esc(ar() ? b.name_ar || b.name : b.name) + '</b><span class="bd ' + (debt > 0 ? 'bad' : ch ? 'ok' : 'mute') + '">' + (debt > 0 ? tf('sv_late', { a: F.plain(debt, cur) }) : ch ? t('sv_alldone') : '—') + '</span></span>' +
        '<span class="bar" aria-hidden="true"><i style="width:' + pc + '%"></i></span><small class="muted">' + (ch ? tf('sv_of', { a: F.plain(got, cur), b: F.plain(ch, cur) }) : t('sv_norent')) + '</small></button>';
    }).join(''));
    return h + F.viewFoot();
  };
  A['fin-mv'] = function (d) { S.tab.fin = 'mov'; (S.f.mov = S.f.mov || { b: '', q: '' }).k = d.v; };
  A['fin-rep'] = function (d) { S.tab.fin = 'reports'; S.f.frep = Object.assign(S.f.frep || { b: '', o: '', l: '' }, { ty: d.v }); S.tab.frq = d.v; };

  /* ---------- Money movements in one plain list ---------- */
  function moves() {
    var f = F.range(), m = S.f.mov || (S.f.mov = { k: 'all', b: '', q: '' }), all = can('ledger'); m.k = m.k || 'all';
    if (!all && !m.b && F.blist().length) m.b = F.blist()[0].id;
    var bo = (all ? [['', t('fn_all_b')]] : []).concat(F.blist().map(function (b) { return [b.id, nm(b)]; })), jn = m.n || 100;
    var h = '<p class="bk2">' + btn('seg', 'clock', t('fu_q'), 'ghost sm', '', { k: 'fin', v: 'act' }) + '</p>' + F.rangeBar() + '<div class="tb fin-rq"><label class="sch">' + icon('search') + '<input type="search" data-movq value="' + esc(m.q) + '" placeholder="' + esc(t('sv_find')) + '" aria-label="' + esc(t('sv_find')) + '">' + clrB() + '</label>' +
      (bo.length > 1 ? '<label class="fl inline"><span>' + t('fn_building') + '</span><span class="pk"><select data-mov="b">' + bo.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === m.b ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></span></label>' : '') + '</div>' +
      '<div class="chips mvk">' + [['all', 'sv_all'], ['in', 'sv_fin'], ['out', 'sv_fout'], ['move', 'sv_fmove']].map(function (c) { return '<button class="chip' + (m.k === c[0] ? ' on' : '') + '" aria-pressed="' + (m.k === c[0]) + '"' + attr({ act: 'mov-k', v: c[0] }) + '>' + t(c[1]) + '</button>'; }).join('') + '</div>';
    var x = cached('mv|' + [f.from, f.to, m.b, m.k, m.q, jn].join('|'), function () { return F.jpages({ p_from: f.from + '-01', p_to: F.ymLast(f.to), p_building: m.b || null, p_q: m.q || null, p_money: m.k }, jn); });
    if (!x || x.e) return h + card('', wait(x));
    var rows = x.d.slice(0, jn).map(function (e) {
      var net = (n(e.cash_in) || 0) - (n(e.cash_out) || 0), dir = net > 0 ? 'in' : net < 0 ? 'out' : 'move', off = e.status === 'reversed';
      return '<button class="mline' + (off ? ' off' : '') + '"' + attr({ act: 'lj-entry', id: e.id }) + '><span class="si ' + (dir === 'in' ? 'ok' : dir === 'out' ? 'warn' : '') + '">' + icon(dir === 'in' ? 'arr_in' : dir === 'out' ? 'arr_out' : 'swap') + '</span><span class="mm"><b>' + esc(F.jdesc(e.description)) + '</b><small>' + fd(e.date) + ' · ' + esc(F.arNm(e.building) || t('fund_company')) +
        (off ? ' · <span class="bd mute">' + t('sv_cancelled') + '</span>' : '') + (e.reverses ? ' · ' + esc(tf('sv_cancels', { n: e.reverses })) : '') + '</small></span><b class="ma ' + dir + '">' + (dir === 'in' ? '+ ' : dir === 'out' ? '− ' : '') + fc(dir === 'move' ? e.cash_in : Math.abs(net), e.currency) + '</b></button>';
    }).join('');
    return h + card('', (rows || empty(t('fn_none'), 'receipt')) + (x.d.length > jn ? '<div class="acts">' + btn('mov-more', 'more', t('lj_more'), 'ghost') + '</div>' : '') + '<p class="muted sm">' + t('sv_mov_h') + '</p>');
  }
  A['mov-k'] = function (d) { S.f.mov.k = d.v; S.f.mov.n = 0; }; A['mov-more'] = function () { S.f.mov.n = (S.f.mov.n || 100) + 200; };
  document.addEventListener('change', function (e) { if (!(e.target.hasAttribute && e.target.hasAttribute('data-mov'))) return; S.f.mov.b = e.target.value; render(); });
  document.addEventListener('input', function (e) { if (!(e.target.hasAttribute && e.target.hasAttribute('data-movq'))) return; S.f.mov.q = e.target.value; clearTimeout(window._mvq); window._mvq = setTimeout(render, 300); });

  /* ---------- Reports as questions ---------- */
  function reports() {
    if (S.tab.frq) return '<p class="bk2">' + btn('seg', 'back', t('ra_back'), 'ghost sm', '', { k: 'frq', v: '' }) + '</p>' + F.reportsTab();
    // the name of the report first, and under it the question it answers
    var line = function (r) { return (['cb', 'open', 'sched', 'docs'].indexOf(r[0]) < 0 || F.repTypes.indexOf(r[0]) >= 0) && F.repOk(r[0]) ? row({ act: 'fin-rep', v: r[0] }, '<span class="si ' + r[2] + '">' + icon(r[1]) + '</span>', t('r_' + r[0]), t('ra_' + r[0]), '') : ''; };
    var main = [['arr', 'alert', 'bad'], ['own', 'key', ''], ['ten', 'user', ''], ['bm', 'bldg', ''], ['co', 'chart', ''], ['exp', 'wrench', 'warn'], ['com', 'star', 'gold'], ['cb', 'wallet', 'ok'], ['open', 'list', '']].map(line).join(''), more = [['by', 'cal', ''], ['cash', 'wallet', ''], ['sched', 'clock', ''], ['docs', 'file', '']].map(line).join('');
    return card(t('ra_t'), '<div class="list flat">' + main + '</div>') + (more ? '<details class="card dt"' + (S.f.ramo ? ' open' : '') + ' data-dt="ramo"><summary>' + t('ra_more') + '</summary><div class="list flat">' + more + '</div></details>' : '');
  }

  /* ---------- Closing the month, step by step ---------- */
  function closing() {
    var p = cached('per', function () { return rpc('finance_periods_list', { p_from: F.addYm(CM, -23) + '-01', p_to: CM + '-01' }); });
    if (!p || p.e) return card('', wait(p));
    var left = p.d.filter(function (z) { return z.status !== 'closed' && z.period < CM; }), m = left.length ? left[left.length - 1].period : null, h = '';
    if (!m) h = card(t('sv_end'), '<p>' + icon('ok') + ' ' + t('ce_none') + '</p>');
    else {
      var x = cached('rec|' + m, function () { return rpc('reconciliation_overview', { p_period: m + '-01' }); });
      if (!x || x.e) h = card(tf('ce_next', { m: F.fmo(m) }), wait(x));
      else {
        var pend = n(x.d.pending_receipts) || 0, ac = x.d.accounts, cn = ac.filter(function (a) { return a.count; }).length, df = ac.filter(function (a) { return a.count && a.count.status === 'difference'; }).length;
        var step = function (i, ok, k, sub, act) { return '<div class="stp' + (ok ? ' ok' : '') + '"><span class="no">' + (ok ? icon('ok') : i) + '</span><span class="mm"><b>' + t(k) + '</b><small>' + sub + '</small></span>' + act + '</div>'; };
        h = card(tf('ce_next', { m: esc(F.fmo(m)) }), '<p class="muted sm">' + t('ce_why') + '</p>' +
          step(1, !pend, 'ce_1', pend ? tf('ce_1n', { n: pend }) : t('ce_ok'), pend && can('payments') ? btn('nav', 'wallet', t('ce_go'), 'ghost sm', '', { p: 'payments' }) : '') +
          step(2, ac.length === cn && !df, 'ce_2', df ? tf('ce_2d', { n: df }) : ac.length ? tf('ce_2n', { a: cn, b: ac.length }) + (cn < ac.length ? ' · ' + t('ce_2h') : '') : t('ce_ok'), ac.length ? btn('ce-count', 'list', t('sv_count'), 'ghost sm', m) : '') +
          step(3, false, 'ce_3', esc(F.fmo(m)), can('accounting', 'e') ? '<button class="btn pri sm"' + (pend || df ? ' disabled' : '') + attr({ act: 'fin-per', id: m, v: 'closed' }) + '>' + icon('lock') + '<span>' + t('fn_close') + '</span></button>' : '') +
          (x.d.check.ok ? '' : '<div class="notice warn">' + icon('alert') + '<p>' + t('lr_check_bad') + ' ' + btn('ce-count', 'eye', t('ce_go'), 'ghost sm', m) + '</p></div>'));
      }
    }
    return h + '<details class="card dt"' + (S.f.cedt ? ' open' : '') + ' data-dt="cedt"><summary>' + t('ce_all') + '</summary>' + F.periodsTab() + '</details>';
  }
  A['ce-count'] = function (d) { S.f.recm = d.id; S.tab.fin = 'recon'; };
  document.addEventListener('toggle', function (e) { var k = e.target.getAttribute && e.target.getAttribute('data-dt'); if (k) S.f[k] = e.target.open; }, true);

  /* ---------- New movement: choose what happened, in plain words ---------- */
  function groups(g) {
    var c = can('accounting', 'c') && F.blist().length, e = c && can('accounting', 'e'), l = can('ledger', 'c'), o = [];
    var add = function (ok, sec, v0, ic, k, sub) { if (ok) o.push([sec, v0, ic, k, sub]); };
    if (g === 'in') { add(can('payments', 'c'), '', 'rent', 'wallet', 'sq_rent'); add(c, 'b', 'revenue', 'plus', 'sq_rev', 'sq_rev_h'); add(e, 'b', 'owner_receipt', 'key', 'sq_orec'); add(e, 'b', 'tenant_recovery', 'user', 'sq_trec'); add(l, 't', 'crev', 'plus', 'sq_crev'); add(l, 't', 'settle', 'check', 'sq_coll'); }
    if (g === 'out') { add(c, 'b', 'expense', 'wrench', 'sq_exp', 'sq_exp_h'); add(e, 'b', 'owner_payout', 'key', 'sq_pay'); add(e, 'b', 'tenant_refund', 'user', 'sq_ref'); add(l, 't', 'cexp', 'shield', 'sq_cexp', 'sq_cexp_h'); add(l, 't', 'settle', 'check', 'sq_set'); }
    if (g === 'move') { add(e, 'b', 'btransfer', 'swap', 'sq_btr'); add(e, 'b', 'commission_transfer', 'star', 'sq_com', 'sq_com_h'); add(l, 't', 'ctransfer', 'swap', 'sq_ctr'); }
    return o;
  }
  var new0 = A['fin-new'], go0 = A['fin-new-go'];
  A['fin-new'] = function (d) {
    if (!d || !d.g) return new0(d);
    var it = groups(d.g), bs = F.blist(), pick = (S.view.p === 'fbldg' && S.view.id) || (bs.length === 1 ? bs[0].id : S.f.lastb || '');
    var list = function (sec) { var r = it.filter(function (x) { return x[0] === sec; }); return r.length ? '<div class="list flat">' + r.map(function (x) { return row(x[1] === 'rent' ? { act: 'add-payment' } : { act: 'fin-new-go', v: x[1] }, '<span class="si">' + icon(x[2]) + '</span>', t(x[3]), x[4] ? t(x[4]) : '', ''); }).join('') + '</div>' : ''; };
    var b = list('b'), tq = list('t');
    sheet({ title: t('sv_' + d.g), body: list('') + (b ? '<h3 class="fin-sub">' + t('sv_forb') + '</h3>' + fsel('nb', t('sv_for_b'), [['', t('fn_pick')]].concat(bs.map(function (z) { return [z.id, nm(z)]; })), pick) + b : '') + (tq ? '<h3 class="fin-sub">' + t('sv_for_t') + '</h3>' + tq : '') + '<div class="list flat">' + row({ act: 'fin-new' }, '<span class="si">' + icon('more') + '</span>', t('sv_other'), t('sv_other_h'), '') + '</div>' });
    return 'keep';
  };
  A['fin-new-go'] = function (d) {
    if (d.v !== 'owner_receipt' && d.v !== 'tenant_recovery' && d.v !== 'tenant_refund') return go0(d);
    var b = v('nb'); if (!b) return go0({ v: 'expense' }); // says that a building is needed
    S.f.lastb = b; return A['fin-add']({ id: b, k: d.v });
  };
  /* Under "pay an owner": what is due to that owner today */
  F.ownerDue = function (bid, cur) {
    var w = document.getElementById('fo_due'); if (!w) return; var o = v('fo'); if (v('fk') !== 'owner_payout' || !o) { w.textContent = ''; return; }
    var x = w._x; if (x) { var z = (x.owners || []).find(function (q) { return q.owner_id === o || q.id === o; }); w.textContent = z ? tf('sv_due_o', { a: F.plain(z.closing, cur) }) : ''; return; }
    if (w._w) return; w._w = 1; rpc('building_statements', { p_building: bid, p_from: CM + '-01', p_to: F.ymLast(CM) }).then(function (d) { w._x = d.months[d.months.length - 1]; F.ownerDue(bid, d.currency); }, function () {});
  };

  var css = document.createElement('style');
  css.textContent = '.big3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:14px}.bmove{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:104px;padding:12px 8px;border:1px solid var(--line);border-radius:14px;background:var(--card);color:inherit;font:inherit;cursor:pointer;text-align:center}.bmove b{font-size:15px}.bmove small{color:var(--mute);font-size:12.5px;line-height:1.4}' +
    '.fin-stats.sv{height:auto}.fin-stats.sv .stat:last-child:nth-child(odd){grid-column:1/-1;min-height:0}.fin-stats .ss{display:block;font-size:12.5px;line-height:1.45;color:var(--mute);font-weight:400;grid-column:1/-1}.fgh{font-size:15px;margin:16px 0 8px}.pl{display:block;margin-top:4px}.stat .pl b{display:block;color:var(--ink);font-size:14px;font-weight:600}.vfoot{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}.vfoot p{margin:2px 0 0}.vfoot .chips{margin:0}' +
    '.bline,.mline{display:flex;width:100%;border:0;background:none;color:inherit;font:inherit;text-align:start;cursor:pointer;border-bottom:1px solid var(--line);padding:12px 0;min-height:56px}.bline{flex-direction:column;gap:6px}.bline:last-child{border-bottom:0}.bl1{display:flex;justify-content:space-between;gap:10px;align-items:center}.bl1 b{min-width:0;overflow-wrap:anywhere}.bline .bar i{background:var(--ok)}' +
    '.mline{align-items:center;gap:4px 10px;flex-wrap:wrap}.mm{flex:1 1 150px;min-width:0;display:flex;flex-direction:column;gap:2px}.mm b{font-weight:600;overflow-wrap:anywhere;line-height:1.45}.mm small{color:var(--mute);line-height:1.5}.ma{white-space:nowrap;margin-inline-start:auto}.ma.in{color:var(--ok)}.mline.off b{text-decoration:line-through;color:var(--mute)}.mvk{margin-bottom:12px}.bk2{margin:0 0 10px}' +
    '.stp{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--line)}.stp .no{flex:none;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;background:var(--soft);font-weight:700}.stp.ok .no{background:var(--ok-b);color:#fff}.dt>summary{cursor:pointer;font-weight:700;min-height:44px;display:flex;align-items:center;gap:8px;list-style:none}.dt>summary::-webkit-details-marker{display:none}.dt>summary::after{content:"";width:8px;height:8px;border-right:2px solid;border-bottom:2px solid;transform:rotate(45deg);margin-inline-start:auto;margin-inline-end:4px}.dt[open]>summary::after{transform:rotate(-135deg)}.dt .card{box-shadow:none;border:0;padding:0;margin:8px 0}' +
    '.wds dt{font-weight:700;margin-top:12px}.wds dd{margin:2px 0 0;color:var(--mute);line-height:1.6}#fo_due:empty{display:none}';
  document.head.appendChild(css);
})();
