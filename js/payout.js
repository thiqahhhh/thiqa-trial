/* Money paid to an owner: recording it from "Record payment", the receipt the owner gets, and the owner's confirmation. Server: 20261231002000_owner_receipts.sql */
(function () {
  if (!window.LIVE || !LIVE.fin) return;
  var LV = LIVE, F = LV.fin, rpc = F.rpc, fc = F.fc;
  Object.assign(T, {
    po_who: ['Kind of payment', 'نوع الدفعة'], po_from_t: ['Received from a tenant', 'قبض من مستأجر'], po_to_o: ['Paid to an owner', 'دفع إلى مالك'], po_title: ['Payment to an owner', 'دفعة إلى مالك'], po_add: ['Pay an owner', 'دفع لمالك'],
    po_send: ['Send the owner a receipt in the app, to confirm that the money arrived', 'أرسل للمالك إيصالا داخل التطبيق ليؤكد استلام المبلغ'], po_nologin: ['This owner has no login, so the receipt cannot reach them in the app. Print it and have it signed.', 'هذا المالك ليس لديه حساب دخول، فلن يصله الإيصال داخل التطبيق. اطبعه ليوقّع عليه.'],
    po_due: ['Due to this owner from this building now: {a}', 'المستحق لهذا المالك من هذه البناية الآن: {a}'], po_use: ['Enter this amount', 'اكتب هذا المبلغ'], po_over: ['This is more than what is due to the owner ({a}). Press save again to record it anyway.', 'المبلغ أكثر من المستحق للمالك ({a}). اضغط حفظ مرة أخرى إذا كان مقصودا.'],
    po_twin: ['The same amount was already recorded for this owner on this day. Press save again to record it anyway.', 'سُجّل المبلغ نفسه لهذا المالك في هذا اليوم. اضغط حفظ مرة أخرى إذا كانت دفعة ثانية.'], po_desc: ['Payment to the owner, {m}', 'دفعة للمالك عن {m}'], po_none: ['There is no owner with a building whose accounts you handle.', 'لا يوجد مالك له بناية ضمن الحسابات المتاحة لك.'], po_first: ['Choose the owner first', 'اختر المالك أولا'], po_need_o: ['Choose the owner', 'اختر المالك'], po_paper: ['Photo of the signed receipt (optional)', 'صورة الإيصال الموقّع (اختياري)'],
    po_saved: ['The payment was recorded', 'تم تسجيل الدفعة'], po_saved_sent: ['The payment was recorded and the receipt was sent to the owner', 'تم تسجيل الدفعة وإرسال الإيصال إلى المالك'], po_sent: ['The receipt was sent to the owner', 'تم إرسال الإيصال إلى المالك'],
    po_rcpt: ['Receipt for money received', 'إيصال استلام مبلغ'], po_i: ['I, the owner named below, received this amount from {c}.', 'أقرّ أنا المالك المذكور أدناه بأنني استلمت هذا المبلغ من {c}.'], po_co: ['Paid by', 'الدافع'], po_no: ['Receipt no.', 'رقم الإيصال'], po_words: ['In words', 'المبلغ كتابة'],
    po_s_unsent: ['Not sent', 'لم يُرسل'], po_s_waiting: ['Waiting for the owner', 'بانتظار تأكيد المالك'], po_s_received: ['Owner confirmed', 'أكّد المالك الاستلام'], po_s_void: ['Cancelled', 'ملغاة'], po_m_waiting: ['Waiting for your confirmation', 'بانتظار تأكيدك'], po_m_received: ['You confirmed it', 'أكّدت الاستلام'],
    po_tab: ['Paid to owners', 'دفعات المالكين'], po_mine: ['From the company', 'مستلم من الشركة'], po_mine_t: ['Money the company paid you', 'مبالغ دفعتها لك الشركة'], po_search: ['Search by owner, building or number', 'ابحث باسم المالك أو البناية أو الرقم'], po_empty: ['No payments to owners here', 'لا توجد دفعات للمالكين هنا'], po_empty_o: ['No receipts from the company yet', 'لا توجد إيصالات من الشركة بعد'],
    po_yes: ['Yes, I received the money', 'نعم، استلمت المبلغ'], po_ask: ['Confirm only if the money is in your hands or your account: {a}. This cannot be undone.', 'أكّد فقط إذا كان المبلغ بيدك أو وصل إلى حسابك: {a}. لا يمكن التراجع عن التأكيد.'], po_thanks: ['Thank you. The company was told that you received the money.', 'شكرا لك. وصل تأكيدك إلى الشركة.'], po_not: ['If the money did not arrive, do not confirm. Write to the company.', 'إذا لم يصلك المبلغ فلا تؤكد، وراسل الشركة.'], po_msg: ['Write to the company', 'راسل الشركة'],
    po_resend: ['Send the receipt to the owner', 'أرسل الإيصال إلى المالك'], po_print: ['Print the receipt', 'اطبع الإيصال'], po_sent_at: ['Sent on', 'أُرسل بتاريخ'], po_got_at: ['Confirmed in the app on', 'أُكّد داخل التطبيق بتاريخ'], po_voided: ['This payment was cancelled by the company. The receipt no longer counts.', 'ألغت الشركة هذه الدفعة. الإيصال لم يعد معتمدا.'],
    po_wait_n: ['{n} payments from the company wait for your confirmation', '{n} دفعات من الشركة بانتظار تأكيدك'], po_wait_1: ['The company paid you {a}. Did it arrive?', 'دفعت لك الشركة {a}. هل وصلك المبلغ؟'], po_all: ['Show all', 'عرض الكل'], po_books: ['Accounting record', 'السجل المحاسبي'], po_sig: ['Signature of the owner', 'توقيع المالك'], po_sig_co: ['For the company', 'عن الشركة'], po_open: ['Open the receipt', 'افتح الإيصال'], po_photo: ['Photo of the signed receipt', 'صورة الإيصال الموقّع'], po_any: ['All', 'الكل']
  });
  var own = function () { return role() === 'owner'; }, may = function () { return !own() && can('accounting', 'e'); }, day = function (x) { return String(x).slice(0, 10); };
  var when = function (x) { var d = new Date(x); return fd(d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())) + ' · <bdi dir="ltr">' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + '</bdi>'; };
  var two = function (x, k) { return (ar() && x[k + '_ar']) || x[k] || ''; };
  function state(x) { return x.status === 'void' ? 'void' : x.received_at ? 'received' : x.sent_at ? 'waiting' : 'unsent'; }
  function badge(x) { var s = state(x); return '<span class="bd ' + { void: 'mute', received: 'ok', waiting: 'warn', unsent: 'mute' }[s] + '">' + t((own() && T['po_m_' + s] ? 'po_m_' : 'po_s_') + s) + '</span>'; }

  /* ---------- Recording ---------- */
  function side(cur) { return '<div class="po-side"><p class="fl"><span>' + t('po_who') + '</span></p><div class="seg" role="tablist">' + [['t', 'po_from_t'], ['o', 'po_to_o']].map(function (x) { return '<button type="button" role="tab" aria-selected="' + (x[0] === cur) + '" class="' + (x[0] === cur ? 'on' : '') + '"' + attr({ act: 'po-side', v: x[0] }) + '>' + t(x[1]) + '</button>'; }).join('') + '</div></div>'; }
  var pay0 = A['add-payment'];
  A['add-payment'] = function (d) {
    if (!can('payments', 'c') && may()) return A['pay-owner']({});
    var r = pay0(d); if (SH && !(d && d.l) && may()) document.querySelector('#sheet .sh_b').insertAdjacentHTML('afterbegin', side('t'));
    return r;
  };
  A['po-side'] = function (d) { var on = document.querySelector('#sheet .po-side .on'); if (on && on.getAttribute('data-v') === d.v) return 'keep'; return d.v === 'o' ? A['pay-owner']({}) : A['add-payment']({}); };
  var asked = 0;
  A['pay-owner'] = function (d) {
    if (!may()) { toast(t('noperm'), 'bad'); return 'keep'; }
    var n = ++asked, slow = setTimeout(function () { toast(t('fn_loading'), 'info'); }, 400);
    rpc('payout_targets').then(function (l) { clearTimeout(slow); if (n === asked && S.user) form(d || {}, l); }, function (e) { clearTimeout(slow); if (n === asked) toast(LV.errMsg(e), 'bad'); });
    return 'keep';
  };
  function form(d, all) {
    if (!all.length) { toast(t('po_none'), 'info'); return; }
    var due = {}, find1 = function () { return all.find(function (o) { return o.id === v('po'); }); }, hand = false, key = null;
    // each choice also carries the owner's name in the other language and the names of the buildings, so the search finds them
    var opt = function (x, on, more, sub) { return '<option value="' + esc(x.id) + '"' + (on ? ' selected' : '') + ' data-k="' + esc([x.name, x.name_ar].concat(more || []).filter(Boolean).join(' | ')) + '"' + (sub ? ' data-s="' + esc(sub) + '"' : '') + '>' + esc(two(x, 'name')) + '</option>'; };
    var o0 = d.o && all.some(function (o) { return o.id === d.o; }) ? d.o : all.length === 1 ? all[0].id : '';
    var blds = function (o, cur) { var l = o ? o.buildings : []; if (!o) return '<option value="">' + t('po_first') + '</option>'; return (l.length === 1 ? '' : '<option value="">' + t('fn_pick') + '</option>') + l.map(function (b) { return opt(b, b.id === cur || l.length === 1); }).join(''); };
    var pick = function (id, label, opts) { return '<label class="fl"><span>' + label + '</span>' + pickW('<select id="f_' + id + '" data-dep="1">' + opts + '</select>') + '</label>'; };
    F.liveSheet({ title: t('po_title'), wide: 1, focus: '.panel', body: (can('payments', 'c') ? side('o') : '') +
      pick('po', t('fn_owner') + ' *', '<option value="">' + t('choose') + '</option>' + all.map(function (o) { return opt(o, o.id === o0, o.buildings.map(function (b) { return b.name + ' ' + (b.name_ar || ''); }), o.buildings.map(function (b) { return two(b, 'name'); }).join(ar() ? '، ' : ', ')); }).join('')) +
      pick('pob', t('fn_building') + ' *', '') + '<div class="notice po-due" id="po_due" role="status" hidden></div>' +
      g2(fm('fa', t('fn_amount') + ' *', '') + fsel('fcur', t('currency'), [['IQD', 'IQD'], ['USD', 'USD']], 'IQD', ' data-dep="1"')) +
      g2(fi('fd', t('pay_date'), TODAY, 'date', ' max="' + TODAY + '"') + fsel('fm', t('fn_method'), F.METH.map(function (x) { return [x, t('m_' + x)]; }), 'cash')) +
      g2(fi('fds', t('fn_desc') + ' *', tf('po_desc', { m: fmo(CM) })) + fi('fr', t('fn_ref'), '')) + ffile('fat', t('po_paper'), 'image/*,application/pdf') +
      '<div class="cks" id="po_sw">' + fck('pos', t('po_send'), true) + '</div><div class="notice" id="po_nl" hidden>' + icon('alert') + '<p>' + t('po_nologin') + '</p></div>',
      dep: function () {
        var o = find1(), bs = document.getElementById('f_pob'); if (bs._o !== v('po')) { bs._o = v('po'); bs.innerHTML = blds(o, d.b); bs.disabled = !o; key = null; }
        document.getElementById('po_nl').hidden = !o || o.login; document.getElementById('po_sw').hidden = !!o && !o.login;
        var b = v('pob'), w = document.getElementById('po_due'), k = o && b ? o.id + b : ''; if (SH) SH.cur = v('fcur'); if (k === key) return; key = k; w.hidden = true; w.innerHTML = ''; if (!k) return;
        var got = function (x) {
          if (key !== k || !document.getElementById('f_pob')) return; if (!hand) { document.getElementById('f_fcur').value = x.currency; if (SH) SH.cur = x.currency; }
          var m = x.months[x.months.length - 1], z = m && (m.owners || []).find(function (q) { return q.owner_id === o.id; }); if (!z) return;
          var a = +z.closing; w._a = { a: a, c: x.currency }; w.hidden = false; w.innerHTML = '<p>' + esc(tf('po_due', { a: F.plain(a, x.currency) })) + '</p>' + (a > 0 ? btn('po-use', '', t('po_use'), 'ghost sm') : '');
        };
        if (due[b]) got(due[b]); else rpc('building_statements', { p_building: b, p_from: CM + '-01', p_to: F.ymLast(CM) }).then(function (x) { due[b] = x; got(x); }, function () {});
      } }, async function (s) {
      var o = find1(), b = v('pob'), a = num('fa'), c = v('fcur'), w = document.getElementById('po_due'), q = !w.hidden && w._a;
      if (!o) return { err: t('po_need_o') }; if (!b) return { err: t('fn_need') }; if (!(a > 0)) return { err: t('fn_bad_amt') }; if (!v('fd') || v('fds').length < 2) return { err: t('fn_need') }; if (v('fd') > TODAY) return { err: t('future_date') };
      if (q && q.c === c && a > Math.max(0, q.a) && s.over !== o.id + b + a) { s.over = o.id + b + a; return { err: tf('po_over', { a: F.plain(q.a, c) }) }; }
      if (await LV.twin(s, 'finance_entries', { kind: 'owner_payout', building_id: b, owner_id: o.id, amount: a, currency: c, occurred_on: v('fd') }, ['recorded'])) return { err: t('po_twin') };
      var doc = await F.docId(s, 'fat', b);
      var r = await rpc('pay_owner', { p: { building_id: b, owner_id: o.id, amount: a, currency: c, occurred_on: v('fd'), method: v('fm') || 'cash', description: v('fds'), reference: v('fr') || null, document_id: doc, idempotency_key: s.idem, send: !!v('pos') && o.login } });
      return { ok: t(r.sent ? 'po_saved_sent' : 'po_saved'), after: function () { setTimeout(function () { A['po-open']({ id: r.id }); }, 0); } };
    });
    var cs = document.getElementById('f_fcur'); if (cs) cs.addEventListener('change', function () { hand = true; });
  }
  A['po-use'] = function () { var w = document.getElementById('po_due'), i = document.getElementById('f_fa'); if (!w || !w._a || !i) return 'keep'; document.getElementById('f_fcur').value = w._a.c; if (SH) SH.cur = w._a.c; i.value = grp(w._a.a); i.dispatchEvent(new Event('input', { bubbles: true })); return 'keep'; };

  /* ---------- The receipt ---------- */
  var last = null;
  function lines(x) {
    return [[t('fn_amount'), '<b>' + fc(x.amount, x.currency) + '</b>'], [t('po_words'), esc(F.words(x.amount, x.currency))], [t('fn_owner'), esc(two(x, 'owner'))], [t('po_co'), esc(x.company)], [t('fn_building'), esc(two(x, 'building'))], [t('pay_date'), fd(x.date)],
      x.method ? [t('fn_method'), t('m_' + x.method)] : null, x.reference ? [t('fn_ref'), '<bdi>' + esc(x.reference) + '</bdi>'] : null, [t('fn_desc'), esc(F.jdesc(x.description))], x.no ? [t('po_no'), '<bdi dir="ltr">' + esc(x.no) + '</bdi>'] : null].filter(Boolean);
  }
  A['po-open'] = function (d) {
    sheet({ title: t('po_rcpt'), wide: 1, focus: '.panel', body: '<p class="muted">' + t('fn_loading') + '</p>' }); var s = SH;
    rpc('owner_payouts', { p_entry: d.id }).then(function (l) {
      if (SH !== s) return; var x = l[0], el = document.querySelector('#sheet .sh_b'); if (!x) { el.innerHTML = '<p class="err" role="alert">' + t('no_results') + '</p>'; return; } last = x; var st = state(x), a = '';
      if (own() && st === 'waiting') a += btn('po-yes', 'ok', t('po_yes'), 'pri', x.id);
      if (may() && st === 'unsent' && x.login) a += btn('po-send', 'send', t('po_resend'), 'pri', x.id);
      a += btn('po-print', 'file', t('po_print'), own() && st === 'waiting' ? 'ghost' : st === 'unsent' && x.login ? 'ghost' : 'pri');
      if (own() && st === 'waiting') a += btn('nav', 'msg', t('po_msg'), 'ghost', null, { p: 'omsg' });
      if (!own() && x.document_id) a += btn('view-doc', 'image', t('po_photo'), 'ghost', x.document_id);
      if (!own() && x.entry && can('accounting')) a += btn('lj-entry', 'receipt', t('po_books'), 'ghost', x.entry);
      el.innerHTML = '<div class="po-head">' + badge(x) + '<b class="po-amt">' + fc(x.amount, x.currency) + '</b></div>' + (st === 'void' ? '<div class="notice warn">' + icon('alert') + '<p>' + t('po_voided') + '</p></div>' : '') +
        (may() && !x.login && st !== 'void' && st !== 'received' ? '<div class="notice">' + icon('alert') + '<p>' + t('po_nologin') + '</p></div>' : '') +
        kv(lines(x).slice(1).concat([x.sent_at ? [t('po_sent_at'), when(x.sent_at)] : null, x.received_at ? [t('po_got_at'), when(x.received_at)] : null])) + (own() && st === 'waiting' ? '<p class="muted sm">' + t('po_not') + '</p>' : '') + '<div class="acts po-acts">' + a + '</div><p class="err" id="sh_err" role="alert"></p>';
    }, function (e) { if (SH === s) document.querySelector('#sheet .sh_b').innerHTML = '<p class="err" role="alert">' + esc(LV.errMsg(e)) + '</p>'; });
    return 'keep';
  };
  A['po-send'] = function (d) { LV.run(async function () { await rpc('send_payout_receipt', { p_entry: d.id }); F.clear(); return { ok: t('po_sent'), after: function () { setTimeout(function () { A['po-open']({ id: d.id }); }, 0); } }; }, true); return 'keep'; };
  A['po-yes'] = function (d) {
    var x = last && last.id === d.id ? last : null; if (!x) return 'keep';
    F.liveSheet({ title: t('po_yes'), ok: t('po_yes'), focus: '.panel', body: '<p>' + esc(tf('po_ask', { a: F.plain(x.amount, x.currency) })) + '</p>' }, async function () { await rpc('confirm_payout', { p_entry: x.id }); return { ok: t('po_thanks'), after: function () { setTimeout(function () { A['po-open']({ id: x.id }); }, 0); } }; });
    return 'keep';
  };
  A['po-print'] = function () {
    var x = last; if (!x) return 'keep'; if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) { toast(t('fn_export_native'), 'info'); return 'keep'; }
    rpc('log_report_export', { p_kind: 'owner-receipt', p_title: t('po_rcpt') + ' ' + (x.no || ''), p_filters: { entry: x.no, format: 'print' } }).then(function (g) {
      F.printHtml('<div class="ph1">' + logo() + '<div><b>' + esc(x.company) + '</b><small>Thiqa · ' + esc(t('fn_rep_no')) + ' <bdi dir="ltr">' + esc(g.number) + '</bdi></small></div></div><h1 class="vt">' + t('po_rcpt') + '</h1>' + (x.status === 'void' ? '<p class="vx">' + t('po_voided') + '</p>' : '') +
        '<p>' + esc(tf('po_i', { c: x.company })) + '</p><table class="vk">' + lines(x).map(function (l) { return '<tr><th>' + l[0] + '</th><td>' + l[1] + '</td></tr>'; }).join('') + (x.received_at ? '<tr><th>' + t('po_got_at') + '</th><td>' + when(x.received_at) + '</td></tr>' : '') + '</table>' +
        '<table class="psign"><tr>' + ['po_sig', 'po_sig_co'].map(function (l) { return '<td><b>' + t(l) + '</b><br><br>' + (ar() ? 'الاسم' : 'Name') + ': ' + (l === 'po_sig' ? esc(two(x, 'owner')) : '____________') + '<br><br>' + t('fn_sign') + ': ____________</td>'; }).join('') + '</tr></table>');
    }, function (e) { toast(LV.errMsg(e), 'bad'); });
    return 'keep';
  };

  /* ---------- The list: a tab of the payments page (or of the accounts, for a person without the payments page), and the owner's own ---------- */
  function rowOf(x) { return row({ act: 'po-open', id: x.id }, '<span class="si ' + { void: 'bad', received: 'ok', waiting: 'gold', unsent: '' }[state(x)] + '">' + icon('send') + '</span>', (own() ? '' : esc(two(x, 'owner')) + ' · ') + fc(x.amount, x.currency), esc(two(x, 'building')) + ' · ' + fd(x.date) + (x.method ? ' · ' + t('m_' + x.method) : ''), badge(x)); }
  function list(owner) {
    var q = S.f.po || (S.f.po = { q: '', st: '', n: 0 }), m = q.n || 60, h = '';
    if (!own() && !owner) h += '<div class="tb"><label class="sch">' + icon('search') + '<input type="search" data-poq value="' + esc(q.q) + '" placeholder="' + esc(t('po_search')) + '" aria-label="' + esc(t('po_search')) + '">' + clrB() + '</label><div class="chips">' + ['', 'waiting', 'received', 'unsent', 'void'].map(function (s) { return '<button class="chip' + (q.st === s ? ' on' : '') + '" aria-pressed="' + (q.st === s) + '"' + attr({ act: 'po-st', v: s }) + '>' + t(s ? 'po_s_' + s : 'po_any') + '</button>'; }).join('') + '</div></div>';
    var ask1 = { p_owner: owner || null, p_q: !own() && !owner && q.q.trim() ? q.q.trim() : null, p_state: !own() && !owner && q.st ? q.st : null, p_limit: Math.min(500, m + 1) }, x = F.cached('po|' + JSON.stringify(ask1), function () { return rpc('owner_payouts', ask1); });
    if (!x || x.e) return h + card('', F.wait(x));
    return h + (x.d.length ? '<div class="list">' + x.d.slice(0, m).map(rowOf).join('') + '</div>' + (x.d.length > m && m < 500 ? '<div class="acts center">' + btn('po-more', 'more', t('lj_more'), 'ghost') + '</div>' : x.d.length > m ? '<p class="muted center">' + tf('first_n', { n: 500 }) + '</p>' : '') : card('', empty(t(own() ? 'po_empty_o' : 'po_empty'), 'send')));
  }
  A['po-st'] = function (d) { S.f.po.st = d.v || ''; S.f.po.n = 0; }; A['po-more'] = function () { S.f.po.n = Math.min(500, (S.f.po.n || 60) + 200); };
  document.addEventListener('input', function (e) { if (!(e.target.hasAttribute && e.target.hasAttribute('data-poq'))) return; S.f.po.q = e.target.value; S.f.po.n = 0; clearTimeout(window._poq); window._poq = setTimeout(render, 300); });
  LV.payTab = function () { return own() || can('accounting') ? { t: t(own() ? 'po_mine' : 'po_tab'), h: function () { return (may() ? '<div class="right">' + btn('pay-owner', 'send', t('po_add'), 'pri') + '</div>' : '') + list(); } } : null; };
  F.tabs.push(function (tabs) { if (!can('payments')) tabs.push(['po', t('po_tab')]); }); F.pages.po = function () { return LV.payTab().h(); };
  PAGES.payouts = function () { return own() ? ph(t('po_mine_t'), '', '', true) + list() : deny(); }; PARENT.payouts = 'dashboard';

  /* The owner's first page asks about money that waits for a word */
  var dash0 = PAGES.dashboard;
  PAGES.dashboard = window.pDashboard = function () {
    var h = dash0(); if (!own()) return h; var x = F.cached('po|dash', function () { return rpc('owner_payouts', { p_limit: 200 }); }); if (!x || x.e || !x.d.length) return h;
    var w = x.d.filter(function (z) { return state(z) === 'waiting'; }), one = w[0], b = w.length ? '<div class="notice gold po-ask">' + icon('wallet') + '<div><b>' + (w.length === 1 ? esc(tf('po_wait_1', { a: F.plain(one.amount, one.currency) })) : tf('po_wait_n', { n: w.length })) + '</b><div class="acts">' + (w.length === 1 ? btn('po-open', 'receipt', t('po_open'), 'pri sm', one.id) : btn('open', 'receipt', t('po_all'), 'pri sm', null, { p: 'payouts' })) + '</div></div></div>' : '';
    b += card(t('po_mine_t'), '<div class="list flat">' + x.d.slice(0, 3).map(rowOf).join('') + '</div>', btn('open', '', t('po_all'), 'ghost sm', null, { p: 'payouts' }));
    var i = h.indexOf('<section'); return i < 0 ? h + b : h.slice(0, i) + b + h.slice(i);
  };
  /* The owner's page, for the company */
  var owner0 = PAGES.owner;
  PAGES.owner = function () {
    var h = owner0(), id = S.view.id; if (own() || !can('accounting') || !O(id) || (S.tab.owner || 'info') !== 'info' || !can('owners')) return h;
    return h + '<section class="card po-own"><div class="ch"><h2>' + t('po_tab') + '</h2>' + (may() ? btn('pay-owner', 'send', t('po_add'), 'pri sm', null, { o: id }) : '') + '</div>' + list(id) + '</section>';
  };
  var adds0 = quickAdds;
  window.quickAdds = function () { var l = adds0(), i = l.findIndex(function (x) { return x[0] === 'add-payment'; }); if (may()) l.splice(i < 0 ? l.length : i + 1, 0, ['pay-owner', 'send', 'po_add', true]); return l; };

  var css = document.createElement('style');
  css.textContent = '.po-side{margin-bottom:12px}.po-side .fl{margin:0 0 6px}.po-side .seg{margin:0}.po-due{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}.po-due[hidden]{display:none}.po-due p{margin:0;flex:1 1 200px}.po-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}.po-amt{font-size:22px}.po-acts{margin-top:14px}.po-own .list{box-shadow:none}.po-ask .acts{margin-top:8px}#po_sw[hidden],#po_nl[hidden]{display:none}';
  document.head.appendChild(css);
})();
