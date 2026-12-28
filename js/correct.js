/* Correct a recorded amount in one step, cancel it, and see its whole story (who, when, what changed). Nothing posted is ever edited:
   the server cancels the wrong record with the reason, records the right one and links the two, in one transaction.
   "Follow-up" lists the same facts for all accounts: who recorded, corrected, cancelled or approved what. */
(function () {
  'use strict';
  var LV = window.LIVE, F = LV.fin, rpc = F.rpc, cached = F.cached, wait = F.wait, fc = F.fc, n = F.n;
  var TX = {
    cr_fix: ['Correct', 'تصحيح'], cr_cancel: ['Cancel it', 'إلغاء الحركة'], cr_t: ['Correct a record', 'تصحيح حركة'],
    cr_h: ['Change what is wrong and save. The old record stays visible as cancelled, and the right one takes its place.', 'غيّر الخطأ واحفظ. تبقى الحركة القديمة ظاهرة كملغاة، وتحل الصحيحة محلها.'],
    cr_h_old: ['This record is from an earlier month, so the correction is dated in this month and the figures of that month do not change.', 'هذه الحركة من شهر سابق، لذلك يُسجّل التصحيح بتاريخ هذا الشهر ولا تتغير أرقام ذلك الشهر.'],
    cr_why: ['Why is it corrected?', 'سبب التصحيح'], cr_why_c: ['Why is it cancelled?', 'سبب الإلغاء'], cr_done: ['Corrected', 'تم التصحيح'], cr_cancelled: ['Cancelled', 'تم الإلغاء'],
    cr_cancel_h: ['It stays visible as cancelled and its amount no longer counts. To change only an amount or a date, use “Correct”.', 'تبقى ظاهرة كملغاة ولا يُحسب مبلغها. لتغيير المبلغ أو التاريخ فقط استخدم «تصحيح».'],
    cr_for: ['Rent of month', 'إيجار شهر'], cr_no_settled: ['Part of this amount was already paid. Cancel that payment first.', 'دُفع جزء من هذا المبلغ. ألغِ تلك الدفعة أولا.'],
    cr_story: ['History of this record', 'سجل هذه الحركة'], cr_from: ['{f}: from {a} to {b}', '{f}: من {a} إلى {b}'], cr_none: ['empty', 'فارغ'],
    fu_t: ['Follow-up', 'سجل المتابعة'], fu_h: ['Who recorded, corrected, cancelled or approved what, and when. It cannot be edited or deleted.', 'من سجّل أو صحّح أو ألغى أو وافق، ومتى. لا يمكن تعديله أو حذفه.'], fu_q: ['Who recorded or changed what?', 'من سجّل أو غيّر ماذا؟'],
    fu_all: ['All', 'الكل'], fu_money: ['Money', 'مبالغ'], fu_fix: ['Corrections', 'تصحيح وإلغاء'], fu_approval: ['Approvals', 'موافقات'], fu_setting: ['Settings', 'إعدادات'], fu_who: ['Employee', 'الموظف'], fu_any: ['Everyone', 'الجميع'],
    fw_recorded: ['recorded', 'سجّل'], fw_submitted: ['sent the payment', 'أرسل الدفعة'], fw_confirmed: ['confirmed the rent', 'أكّد الإيجار'], fw_paid: ['paid', 'دفع'], fw_asked: ['asked for approval', 'طلب الموافقة'], fw_approved: ['approved', 'وافق'], fw_refused: ['refused', 'رفض'],
    fw_corrected: ['corrected', 'صحّح'], fw_cancelled: ['cancelled', 'ألغى'], fw_attached: ['attached a document', 'أرفق مستندًا'], fw_printed: ['printed the voucher', 'طبع السند'],
    fw_period_closed: ['closed the month', 'أغلق الشهر'], fw_period_open: ['reopened the month', 'أعاد فتح الشهر'], fw_period_review: ['put the month under review', 'وضع الشهر تحت المراجعة'], fw_rate: ['set the exchange rate', 'حدّد سعر الصرف'], fw_commission: ['set the commission', 'حدّد العمولة'],
    fw_shares: ['set the owners’ shares', 'حدّد حصص المالكين'], fw_policy: ['changed the approval setting', 'غيّر إعداد الموافقة'], fw_category: ['changed a category', 'غيّر فئة'], fw_accounts: ['changed an account', 'غيّر حسابًا']
  };
  for (var k in TX) T[k] = TX[k];
  F.errs.push(['nothing was changed', 'Nothing was changed.', 'لم تغيّر شيئًا.'],
    ['the wrong record belongs to an earlier month', 'The wrong record is from an earlier month: choose a date in this month.', 'الحركة الخاطئة من شهر سابق: اختر تاريخًا في هذا الشهر.'],
    ['this record cannot be corrected here', 'This record cannot be corrected here. Cancel it and record it again.', 'لا يمكن تصحيح هذه الحركة هنا. ألغها وسجّلها من جديد.']);
  var ICO = { recorded: 'plus', submitted: 'send', confirmed: 'ok', paid: 'wallet', asked: 'clock', approved: 'ok', refused: 'x', corrected: 'edit', cancelled: 'x', attached: 'file', printed: 'file' };
  var TONE = { corrected: 'warn', cancelled: 'bad', refused: 'bad', approved: 'ok', confirmed: 'ok' };
  function when(at) { var d = new Date(at), p = function (x) { return String(x).padStart(2, '0'); }; return fd(d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())) + ' · <bdi dir="ltr">' + p(d.getHours()) + ':' + p(d.getMinutes()) + '</bdi>'; }
  function what(w) { return T['fw_' + w] ? t('fw_' + w) : esc(w); }
  var FL = { amount: 'fn_amount', date: 'fn_date', description: 'fn_desc', category: 'fn_category', account: 'lj_account', method: 'fn_method', party: 'fn_party', reference: 'fn_ref', notes: 'fn_notes', period: 'cr_for' };
  function val(f, x) {
    if (x == null || x === '') return t('cr_none');
    if (f === 'amount') return '<bdi dir="ltr">' + (n(x) || 0).toLocaleString('en-US') + '</bdi>'; if (f === 'date') return fd(String(x).slice(0, 10)); if (f === 'period') return esc(F.fmo(String(x).slice(0, 7)));
    if (f === 'method') return T['m_' + x] ? t('m_' + x) : esc(x); if (f === 'category') return F.catName(x); return '<bdi>' + esc(x) + '</bdi>';
  }
  function changes(ch, cur) { return (ch || []).map(function (c) { return '<small>' + tf('cr_from', { f: t(FL[c.f] || 'fn_notes'), a: val(c.f, c.from), b: val(c.f, c.to) }) + (c.f === 'amount' && cur ? ' ' + (cur === 'USD' ? '$' : (S.lang === 'ar' ? 'د.ع' : 'IQD')) : '') + '</small>'; }).join(''); }

  /* ---------- On the details of one movement ---------- */
  function rights(e) {
    if (e.source_type === 'expense') return can('payments', 'e') || can('accounting', 'e'); if (e.source_type === 'finance_entry') return can('accounting', 'e');
    if (e.source_type === 'payment') return can('payments', 'e') && can('payments', 'c'); return e.source_type === 'company' && (e.kind === 'company_expense' || e.kind === 'company_revenue') && can('ledger', 'c') && can('ledger', 'e');
  }
  F.fixBtns = function (e) {
    if (e.status !== 'posted' || e.reverses_id || !rights(e)) return '';
    return btn('rec-fix', 'edit', t('cr_fix'), 'gold sm', e.id) + (e.source_type === 'company' ? '' : btn('rec-cancel', 'x', t('cr_cancel'), 'ghost sm', e.id, { s: e.source_type, r: e.source_id }));
  };
  F.trail = function (e) {
    var el = document.getElementById('ctrail'); if (!el || (role() !== 'admin' && role() !== 'staff')) return;
    rpc('record_trail', { p_entry: e.id }).then(function (x) {
      el = document.getElementById('ctrail'); if (!el) return;
      el.innerHTML = '<h3 class="fin-sub">' + t('cr_story') + '</h3><ol class="trl">' + x.map(function (z) {
        var amt = z.amount != null && ['recorded', 'submitted', 'confirmed', 'paid', 'asked'].indexOf(z.what) >= 0 ? ' · ' + fc(z.amount, z.currency) : '';
        return '<li class="' + (TONE[z.what] || '') + '"><b>' + F.who(z.by) + ' ' + what(z.what) + amt + '</b><small>' + when(z.at) + (z.no && z.what !== 'printed' ? ' · <bdi dir="ltr">' + esc(z.no) + '</bdi>' : '') + '</small>' + changes(z.changes, z.currency) + (z.note && ['corrected', 'cancelled', 'refused'].indexOf(z.what) >= 0 ? '<small>' + t('fn_reason') + ': <bdi>' + esc(z.note) + '</bdi></small>' : '') + '</li>';
      }).join('') + '</ol>';
    }, function (er) { el = document.getElementById('ctrail'); if (el) el.innerHTML = '<p class="muted sm">' + esc(LV.errMsg(er)) + '</p>'; });
  };
  A['rec-cancel'] = function (d) {
    F.liveSheet({ title: t('cr_cancel'), tone: 'bad', ok: t('cr_cancel'), body: '<p>' + t('cr_cancel_h') + '</p>' + fi('vr', t('cr_why_c') + ' *', '') }, async function () {
      var r = v('vr'); if (r.length < 2) return { err: t('fn_need') };
      if (d.s === 'expense') await rpc('reverse_expense', { p_expense: d.r, p_reason: r }); else if (d.s === 'payment') await rpc('reverse_payment', { p_payment: d.r, p_reason: r }); else await rpc('void_finance_entry', { p_entry: d.r, p_reason: r });
      return { ok: t('cr_cancelled') };
    });
    return 'keep';
  };
  A['rec-fix'] = function (d) {
    toast(t('fn_loading'), 'info');
    Promise.all([rpc('correction_form', { p_entry: d.id }), LV.fcats ? 0 : F.loadCats(), F.coa || !can('ledger') ? 0 : rpc('chart_of_accounts', { p_currency: S.cur }).then(function (x) { F.coa = x; })]).then(function (z) {
      var f = z[0], x = f.record; if (!f.ok) { toast(f.why === 'settled' ? t('cr_no_settled') : f.why === 'right' ? t('noperm') : t('sv_cancelled'), 'bad'); return; }
      var ty = f.type, has = function (k0) { return Object.prototype.hasOwnProperty.call(x, k0); }, s0 = f.new_date.slice(0, 7), min = f.same_month ? '' : ' min="' + s0 + '-01"', iqd = x.currency === 'IQD';
      var b = '<p class="muted sm">' + t('cr_h') + '</p>' + (f.same_month ? '' : '<div class="notice">' + icon('clock') + '<p>' + t('cr_h_old') + '</p></div>');
      b += g2(fm('ca', t('fn_amount') + ' (' + x.currency + ')', grp(n(x.amount))) + fi('cd', t('fn_date'), f.new_date, 'date', min + ' max="' + TODAY + '"'));
      if (ty === 'payment') b += fsel('cper', t('cr_for'), F.monthOpts(F.addYm(String(x.period).slice(0, 7), -6), 13), String(x.period).slice(0, 7));
      if (has('category') && x.category && (ty === 'expense' || x.kind === 'revenue')) b += fsel('cc', t('fn_category'), LV.fcats.filter(function (c) { return c.kind === (ty === 'expense' ? 'expense' : 'revenue') && (c.active || c.code === x.category); }).map(function (c) { return [c.code, esc(ar() ? c.name_ar || c.name : c.name)]; }), x.category);
      if (ty === 'company') b += fsel('cac', t('lj_account'), (F.coa || []).filter(function (a) { return a.code === x.account || (a.postable && a.active && !a.engine_only && a.fund === 'company' && a.type === x.type && a.code !== '4100'); }).map(function (a) { return [a.code, a.code + ' · ' + esc(ar() ? a.name_ar || a.name : a.name)]; }), x.account);
      if (has('description')) b += fi('cds', t('fn_desc'), x.description);
      var meth = ty === 'payment' || (x.method && x.paid !== false); if (meth) b += fsel('cm', t('fn_method'), F.METH.map(function (m) { return [m, t('m_' + m)]; }), x.method || 'cash');
      if (has('party')) b += fi('cp', t('fn_party'), x.party || ''); if (has('reference') && ty !== 'payment') b += fi('cr', t('fn_ref'), x.reference || '');
      b += fi('cw', t('cr_why') + ' *', '');
      F.liveSheet({ title: t('cr_t') + ' · ' + f.entry_no, wide: 1, ok: t('cr_fix'), cur: x.currency, body: b }, async function (s) {
        var a = num('ca'); if (!(a > 0)) return { err: t('fn_bad_amt') }; if (!v('cd') || v('cw').length < 2) return { err: t('fn_need') };
        var p = { entry_id: d.id, idempotency_key: s.idem, reason: v('cw'), amount: a, date: v('cd') }, put = function (k0, id) { if (document.getElementById('f_' + id)) p[k0] = v(id); };
        put('category', 'cc'); put('account', 'cac'); put('description', 'cds'); put('method', 'cm'); put('party', 'cp'); put('reference', 'cr'); if (ty === 'payment') p.period = v('cper') + '-01';
        if (has('description') && p.description.length < 2) return { err: t('fn_need') };
        var e = await rpc('correct_record', { p: p }); return { ok: t('cr_done') + ' · ' + e.entry_no };
      });
    }, function (e) { toast(LV.errMsg(e), 'bad'); });
    return 'keep';
  };

  /* The same two buttons on a confirmed rent payment, wherever it is opened */
  var pay0 = A.pay;
  A.pay = function (d) {
    var r = pay0(d), p = D.pays.find(function (z) { return z.id === d.id; }), b = document.querySelector('#sheet .sh_b');
    if (SH && b && p && p.status === 'confirmed' && (role() === 'admin' || role() === 'staff') && can('payments', 'e')) b.insertAdjacentHTML('beforeend', '<div class="chips">' + (can('payments', 'c') ? btn('pay-fix', 'edit', t('cr_fix'), 'gold sm', p.id) : '') + btn('rec-cancel', 'x', t('cr_cancel'), 'ghost sm', p.id, { s: 'payment', r: p.id }) + '</div>');
    return r;
  };
  A['pay-fix'] = function (d) { rpc('payment_entry', { p_payment: d.id }).then(function (id) { A['rec-fix']({ id: id }); }, function (e) { toast(LV.errMsg(e), 'bad'); }); return 'keep'; };

  function noteTxt(z) {
    if (/^period_/.test(z.what)) return F.fmo(z.note); if (z.what === 'shares') { var w = z.note.split('\t'); return w[S.lang === 'ar' ? 1 : 0] + ' · ' + +w[2] + '%'; }
    if (z.what === 'rate') return (+z.note).toLocaleString('en-US') + ' IQD = 1 USD'; return F.jdesc(z.note);
  }
  /* ---------- Follow-up: the same facts for all accounts ---------- */
  F.tabs.push(function (tabs) { tabs.push(['act', t('fu_t')]); });
  F.pages.act = function () {
    var f = F.range(), q = S.f.act || (S.f.act = { k: 'all', b: '', u: '' }), all = can('ledger'), m = q.n || 100;
    if (!all && !q.b && F.blist().length) q.b = F.blist()[0].id; if (!all && q.k === 'setting') q.k = 'all';
    var bo = (all ? [['', t('fn_all_b')]] : []).concat(F.blist().map(function (b) { return [b.id, nm(b)]; })), us = [['', t('fu_any')]].concat(Object.keys(LV.profiles || {}).map(function (i) { return LV.profiles[i]; }).filter(function (p) { return p.kind === 'admin' || p.kind === 'staff'; }).map(function (p) { return [p.id, F.who(p.username).replace(/<[^>]*>/g, '')]; }));
    var sel = function (k0, opts, label) { return '<label class="fl inline"><span>' + label + '</span>' + pickW('<select data-act-f="' + k0 + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === q[k0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>') + '</label>'; };
    var h = F.rangeBar() + '<div class="tb fin-rq">' + (bo.length > 1 ? sel('b', bo, t('fn_building')) : '') + (us.length > 2 ? sel('u', us, t('fu_who')) : '') + '</div><div class="chips mvk">' + ['all', 'money', 'fix', 'approval'].concat(all && !q.b ? ['setting'] : []).map(function (c) { return '<button class="chip' + (q.k === c ? ' on' : '') + '" aria-pressed="' + (q.k === c) + '"' + attr({ act: 'act-k', v: c }) + '>' + t('fu_' + c) + '</button>'; }).join('') + '</div>';
    var x = cached('act|' + [f.from, f.to, q.b, q.k, q.u, m].join('|'), function () { return rpc('finance_activity', { p_from: f.from + '-01', p_to: F.ymLast(f.to), p_building: q.b || null, p_only: q.k, p_by: q.u || null, p_limit: Math.min(500, m + 1), p_offset: 0 }); });
    if (!x || x.e) return h + card(t('fu_t'), wait(x));
    var rows = x.d.slice(0, m).map(function (z) {
      var tag = z.entry_id ? 'button' : 'div';
      return '<' + tag + ' class="mline"' + (z.entry_id ? attr({ act: 'lj-entry', id: z.entry_id }) : '') + '><span class="si ' + (TONE[z.what] || '') + '">' + icon(ICO[z.what] || 'sliders') + '</span><span class="mm"><b>' + F.who(z.by) + ' ' + what(z.what) + '</b>' + (z.note ? '<span class="fun">' + esc(noteTxt(z)) + '</span>' : '') + changes(z.changes, z.currency) + (z.reason ? '<small>' + t('fn_reason') + ': <bdi>' + esc(z.reason) + '</bdi></small>' : '') + '<small>' + when(z.at) + (z.building ? ' · ' + esc(ar() ? z.building_ar || z.building : z.building) : '') + '</small></span>' + (z.amount != null ? '<b class="ma">' + fc(z.amount, z.currency) + '</b>' : '') + '</' + tag + '>';
    }).join('');
    return h + card(t('fu_t'), '<p class="muted sm">' + t('fu_h') + '</p>' + (rows || empty(t('fn_none'), 'clock')) + (x.d.length > m && m < 500 ? '<div class="acts">' + btn('act-more', 'more', t('lj_more'), 'ghost') + '</div>' : ''));
  };
  A['act-k'] = function (d) { S.f.act.k = d.v; S.f.act.n = 0; }; A['act-more'] = function () { S.f.act.n = Math.min(500, (S.f.act.n || 100) + 200); };
  document.addEventListener('change', function (e) { var k0 = e.target.getAttribute && e.target.getAttribute('data-act-f'); if (!k0) return; S.f.act[k0] = e.target.value; render(); });

  var css = document.createElement('style');
  css.textContent = '.trl{list-style:none;margin:0 0 4px;padding:0}.trl li{position:relative;padding:0 20px 14px 0;padding-inline:20px 0;border-inline-start:2px solid var(--line);margin-inline-start:6px;display:flex;flex-direction:column;gap:2px}.trl li:last-child{border-color:transparent;padding-bottom:0}.trl li::before{content:"";position:absolute;inset-inline-start:-7px;top:6px;width:12px;height:12px;border-radius:50%;background:var(--mute)}.trl li.ok::before{background:var(--ok)}.trl li.warn::before{background:var(--gold)}.trl li.bad::before{background:var(--bad)}' +
    '.trl b{font-weight:600;line-height:1.5}.trl small{color:var(--mute);line-height:1.6}.fun{overflow-wrap:anywhere;line-height:1.5;color:var(--ink2);font-size:14px}div.mline{cursor:default}#ctrail{margin-top:18px}';
  document.head.appendChild(css);
})();
