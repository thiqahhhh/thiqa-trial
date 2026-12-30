/* Optional approval by the administrator ("manager") before an expense is paid. The server enforces it in every function that pays;
   this file only shows the switch, the waiting list and the state of each expense. Off until the administrator switches it on in Settings. */
(function () {
  'use strict';
  var LV = window.LIVE, F = LV.fin, rpc = F.rpc, cached = F.cached, fc = F.fc, n = F.n;
  var TX = {
    ap_t: ['Manager approval for expenses', 'موافقة المدير على المصاريف'],
    ap_h: ['When this is on, an expense recorded by an employee waits for your approval and cannot be paid before it. Your own expenses need no approval. You can switch it on or off at any time.',
      'عند التشغيل، المصروف الذي يسجله الموظف ينتظر موافقتك ولا يُدفع قبلها. مصاريفك أنت لا تحتاج موافقة. يمكنك التشغيل والإيقاف في أي وقت.'],
    ap_on: ['Approval is required', 'الموافقة مطلوبة'], ap_off: ['Off: employees pay without approval', 'متوقفة: الموظف يدفع بدون موافقة'],
    ap_from: ['Needed from this amount', 'مطلوبة ابتداء من مبلغ'], ap_from_h: ['0 = every expense. The full amount of the expense counts, also when it is paid in parts.', '0 = كل المصاريف. يُحسب المبلغ الكامل للمصروف حتى لو دُفع على أجزاء.'],
    ap_saved_on: ['Approval switched on', 'تم تشغيل الموافقة'], ap_saved_off: ['Approval switched off', 'تم إيقاف الموافقة'],
    ap_wait_me: ['Waiting for your approval', 'بانتظار موافقتك'], ap_wait: ['Waiting for the manager\'s approval', 'بانتظار موافقة المدير'],
    ap_yes: ['Approve', 'موافقة'], ap_no: ['Refuse', 'رفض'], ap_by: ['Asked by {n}', 'طلبها {n}'], ap_yes_q: ['Approve this expense? The employee can pay it after that.', 'هل توافق على هذا المصروف؟ بعدها يستطيع الموظف دفعه.'],
    ap_no_h: ['The employee sees the reason.', 'السبب يظهر للموظف.'], ap_done_y: ['Approved', 'تمت الموافقة'], ap_done_n: ['Refused', 'تم الرفض'],
    ap_st_needed: ['Needs approval', 'يحتاج موافقة'], ap_st_pending: ['Waiting for approval', 'بانتظار الموافقة'], ap_st_approved: ['Approved', 'موافق عليه'], ap_st_rejected: ['Refused by the manager', 'رفضه المدير'],
    ap_ask: ['Ask for approval', 'طلب الموافقة'], ap_sent: ['Sent to the manager for approval', 'أُرسل إلى المدير للموافقة'],
    ap_note: ['This amount needs the manager\'s approval. It is saved as not paid yet and the request is sent now. You can pay it after approval.', 'هذا المبلغ يحتاج موافقة المدير. يُحفظ كغير مدفوع ويُرسل الطلب الآن، وتدفعه بعد الموافقة.'],
    ap_saved_wait: ['Saved and sent to the manager for approval', 'حُفظ وأُرسل إلى المدير للموافقة'], ap_must: ['This expense needs the manager\'s approval before it is paid.', 'هذا المصروف يحتاج موافقة المدير قبل دفعه.'],
    ap_hist: ['Earlier decisions', 'القرارات السابقة'], ap_dec: ['{s} · {n} · {d}', '{s} · {n} · {d}']
  };
  for (var k in TX) T[k] = TX[k];
  F.errs.push(['this expense needs the manager', TX.ap_must[0], TX.ap_must[1]], ['this request was already decided', 'This request was already decided.', 'تم البت في هذا الطلب مسبقًا.'], ['this expense was cancelled', 'This expense was cancelled.', 'أُلغي هذا المصروف.']);

  function pol() { return LV.me && LV.me.expense_approval || { on: false, iqd: 0, usd: 0 }; }
  function needs(amt, c) { var p = pol(); return !can('finance_approve', 'e') && p.on && amt > 0 && amt >= n(c === 'IQD' ? p.iqd : p.usd); }
  function badge(st) { return st ? '<span class="bd ' + (st === 'approved' ? 'ok' : st === 'rejected' ? 'bad' : 'warn') + '">' + t('ap_st_' + st) + '</span>' : ''; }
  /* May this person pay an expense in this state? The server decides again. */
  function free(st) { return can('finance_approve', 'e') || !st || st === 'approved'; }
  /* In a form: the note under the amount, and the payment status held at "not paid yet" */
  function hold(yes, sel, box) {
    var w = document.getElementById(box), s = document.getElementById('f_' + sel); if (!w || !s) return;
    if (w.hidden === yes) w.hidden = !yes; if (yes && !s.disabled) { s.value = '0'; s.disabled = true; } else if (!yes && s.disabled) { s.disabled = false; s.value = '1'; }
  }
  var note = function (id) { return '<p class="notice warn" id="' + id + '" role="status" hidden>' + icon('shield') + '<span>' + t('ap_note') + '</span></p>'; };
  document.addEventListener('input', function (e) { if (SH && SH.fin && SH.dep && e.target.hasAttribute && e.target.hasAttribute('data-money')) SH.dep(); });

  function list(st) { return cached('appr|' + (st || 'all'), function () { return rpc('list_expense_approvals', { p_status: st || null }); }); }
  /* The employee's name when this screen knows it, else the login name; kept apart so an English name does not turn the date after it around */
  function who(u) { var e = u && D.employees.find(function (x) { return x.user === u; }); return '<bdi>' + (e ? nm(e) : u && u === D.admin.user ? t('admin_name') : esc(u || '—')) + '</bdi>'; }
  F.who = who;
  function item(a) {
    var adm = can('finance_approve', 'e'), ttl = esc(F.jdesc(a.description || '').split(' · ')[0]), sub = [a.building ? esc(ar() ? a.building_ar || a.building : a.building) : t('fund_company'), a.party ? esc(F.arNm(a.party)) : '', tf('ap_by', { n: who(a.by) }), fd(String(a.at).slice(0, 10))].filter(Boolean).join(' · ');
    var acts = a.status === 'pending' && adm ? btn('ap-yes', 'ok', t('ap_yes'), 'pri sm', a.id) + btn('ap-no', 'x', t('ap_no'), 'ghost sm', a.id) : '';
    if (a.document_id) acts += btn('view-doc', 'file', t('fn_attach'), 'ghost sm', a.document_id); if (a.entry_id) acts += btn('lj-entry', 'eye', t('details'), 'ghost sm', a.entry_id);
    return '<div class="apr"><div class="apr-h"><b>' + ttl + '</b><b class="amt0">' + fc(a.amount, a.currency) + '</b></div><p class="muted sm">' + sub + '</p>' + (a.status !== 'pending' ? '<p class="sm">' + badge(a.status) + ' ' + (a.decided_by ? who(a.decided_by) : '') + (a.reason ? ' · ' + esc(a.reason) : '') + '</p>' : '') + '<div class="chips">' + acts + '</div></div>';
  }
  /* Top of the accounting page; also shown while a decision is still possible after the switch was turned off */
  F.apprCard = function () {
    if (!pol().on && !(LV.apprN > 0)) return '';
    var x = list('pending'); if (!x || x.e || !x.d.length) return '';
    return card(t(can('finance_approve', 'e') ? 'ap_wait_me' : 'ap_wait') + ' (' + x.d.length + ')', x.d.map(item).join(''));
  };
  A['ap-yes'] = function (d) { ask(t('ap_yes'), t('ap_yes_q'), t('ap_yes'), function () { setTimeout(function () { LV.run(async function () { await rpc('decide_expense_approval', { p_id: d.id, p_approve: true, p_reason: null }); F.clear(); return { ok: t('ap_done_y') }; }); }, 0); }); return 'keep'; };
  A['ap-no'] = function (d) {
    F.liveSheet({ title: t('ap_no'), tone: 'bad', ok: t('ap_no'), body: '<p class="muted sm">' + t('ap_no_h') + '</p>' + fi('apr', t('fn_reason'), '') }, async function () {
      if (v('apr').length < 2) return { err: t('fn_need') }; await rpc('decide_expense_approval', { p_id: d.id, p_approve: false, p_reason: v('apr') }); return { ok: t('ap_done_n') };
    }); return 'keep';
  };
  A['ap-ask'] = function (d) { LV.run(async function () { await rpc('request_expense_approval', { p_entry: d.src === 'e' ? d.id : null, p_expense: d.src === 'e' ? null : d.id }); F.clear(); return { ok: t('ap_sent') }; }); return 'keep'; };

  /* ---------- Settings (administrator) ---------- */
  var pSet0 = PAGES.settings;
  PAGES.settings = function () {
    var h = pSet0(); if (!can('money_rules', 'e')) return h; var p = pol(), sw = LATE && document.getElementById('f_ap_on'), on = sw ? sw.checked : p.on;  // on: also while a late answer redraws the page under someone who has just switched it
    var c = card(t('ap_t'), '<p class="muted sm">' + t('ap_h') + '</p><label class="swrow"><span class="sw"><input type="checkbox" id="f_ap_on"' + (p.on ? ' checked' : '') + ' data-apsw><span></span></span><b id="ap_lbl">' + t(on ? 'ap_on' : 'ap_off') + '</b></label>' +
      '<div id="ap_from"' + (on ? '' : ' hidden') + '><h3 class="fin-sub">' + t('ap_from') + '</h3>' + g2(fm('ap_iqd', 'IQD', n(p.iqd) || '0') + fm('ap_usd', 'USD', n(p.usd) || '0')) + '<p class="muted sm">' + t('ap_from_h') + '</p></div><div class="acts">' + btn('ap-save', 'ok', t('save'), 'pri') + '</div>');
    var i = h.indexOf('<section', h.indexOf('<section') + 1); return i > 0 ? h.slice(0, i) + c + h.slice(i) : h + c;
  };
  document.addEventListener('change', function (e) { if (!(e.target.hasAttribute && e.target.hasAttribute('data-apsw'))) return; document.getElementById('ap_from').hidden = !e.target.checked; document.getElementById('ap_lbl').textContent = t(e.target.checked ? 'ap_on' : 'ap_off'); });
  A['ap-save'] = function () {
    var on = v('ap_on'), a = num('ap_iqd'), b = num('ap_usd');
    LV.run(async function () { await rpc('set_expense_approval', { p_on: on, p_from_iqd: a, p_from_usd: b }); F.clear(); return { ok: t(on ? 'ap_saved_on' : 'ap_saved_off') }; }); return 'keep';
  };
  var badge0 = window.badgeFor;
  window.badgeFor = function (p) { return p === 'finance' && can('finance_approve', 'e') && LV.apprN > 0 ? '<em class="nb">' + LV.apprN + '</em>' : badge0(p); };

  F.appr = { needs: needs, badge: badge, free: free, hold: hold, note: note, list: list, item: item };
  var css = document.createElement('style');
  css.textContent = '.apr{border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:10px}.apr p{margin:4px 0 8px}.apr-h{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px}.amt0{white-space:nowrap}.swrow{display:flex;align-items:center;gap:12px;min-height:44px;cursor:pointer}.notice[hidden]{display:none}';
  document.head.appendChild(css);
})();
