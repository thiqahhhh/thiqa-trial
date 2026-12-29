/* The administrator's options, given to an employee (migration 20261231002100):
   - on the employee's page: where they work and what they see (two locks beside the rights), and one press that opens all three;
   - on the settings page: who did what, for the administrator and whoever holds "Activity log". */
(function () {
  'use strict';
  var LV = window.LIVE, F = LV.fin, rpc = F.rpc, cached = F.cached;
  var TX = {
    fa_t: ['What this employee can reach', 'ما يصل إليه هذا الموظف'], fa_b: ['Where they work', 'مكان العمل'], fa_v: ['What they see of tenants and money', 'ما يراه من المستأجرين والمبالغ'],
    fa_warn: ['The rights below are not enough alone. Until this employee has buildings and you open what they see, pages stay empty and amounts read "Not shown".', 'الصلاحيات أدناه لا تكفي وحدها. ما دام الموظف بلا بنايات أو المعلومات محجوبة عنه، تبقى الصفحات فارغة وتظهر المبالغ بكلمة «محجوب».'],
    fa_ok: ['Works in all buildings and nothing is hidden.', 'يعمل في كل البنايات ولا شيء محجوب عنه.'], fa_set: ['Set by hand', 'تحديدها يدويًا'],
    fa_go: ['Everything, like the administrator', 'كل شيء مثل المدير'],
    fa_q: ['{n} gets every section and every option, works in all buildings and sees everything: tenants, phones, amounts and the company\'s books. You can take back any part later. Your own account and other administrators stay out of their reach.', 'يحصل {n} على كل الأقسام وكل الخيارات، ويعمل في كل البنايات، ويرى كل شيء: المستأجرين وهواتفهم والمبالغ ودفاتر الشركة. يمكنك سحب أي جزء لاحقًا. ويبقى حسابك وأي مدير آخر بعيدًا عن متناوله.'],
    fa_done: ['Done. It applies when the employee opens the app again.', 'تم. يسري عندما يفتح الموظف التطبيق من جديد.'],
    al_more: ['Older', 'الأقدم'], al_i: ['Added', 'إضافة'], al_u: ['Changed', 'تعديل'], al_d: ['Removed', 'حذف'], al_x: ['{a}: {e}', '{a}: {e}'], al_k: ['{n} times', 'عدد المرات: {n}'],
    al_owner: ['Owner', 'مالك'], al_tenant: ['Tenant', 'مستأجر']
  };
  for (var k in TX) T[k] = TX[k];
  var ENT = { buildings: ['Building', 'بناية'], units: ['Unit', 'وحدة'], tenants: ['Tenant', 'مستأجر'], owners: ['Owner', 'مالك'], leases: ['Lease', 'عقد'], payments: ['Payment', 'دفعة'], payment_claims: ['Receipt sent', 'إيصال مرسل'], employees: ['Employee', 'موظف'], employee_permissions: ['Rights of an employee', 'صلاحيات موظف'],
    building_staff: ['Building of an employee', 'بناية موظف'], unit_staff: ['Unit of an employee', 'وحدة موظف'], visibility_rules: ['What people see', 'صلاحيات الاطلاع'], profiles: ['Sign-in account', 'حساب دخول'], maintenance_requests: ['Repair', 'صيانة'], maintenance_costs: ['Repair cost', 'كلفة صيانة'], documents: ['Document', 'مستند'],
    expenses: ['Expense', 'مصروف'], finance_entries: ['Accounting entry', 'قيد محاسبي'], journal_entries: ['Journal entry', 'قيد يومية'], ledger_accounts: ['Account of the chart', 'حساب في الدليل'], ledger_reconciliations: ['Cash count', 'جرد نقد'], finance_categories: ['Category', 'فئة'], finance_periods: ['Month of the accounts', 'شهر محاسبي'],
    building_commission_rates: ['Commission', 'عمولة'], building_owner_shares: ['Owners\' shares', 'حصص المالكين'], exchange_rates: ['Exchange rate', 'سعر الصرف'], organizations: ['Company settings', 'إعدادات الشركة'], areas: ['Area', 'منطقة'], tasks: ['Task', 'مهمة'], user_requests: ['Privacy request', 'طلب خصوصية'],
    evaluation_criteria: ['Rating criterion', 'بند تقييم'], tenant_evaluations: ['Internal rating', 'تقييم داخلي'], consent_records: ['Consent', 'موافقة'], messages: ['Message', 'رسالة'], notifications: ['Notice', 'تنبيه'], expense_approvals: ['Approval of an expense', 'موافقة على مصروف'], reports: ['Report', 'تقرير'], owner_payouts: ['Payment to an owner', 'دفعة لمالك'] };
  var ACT = { account_saved: ['Sign-in account saved', 'حفظ حساب دخول'], password_reset: ['New password set', 'تعيين كلمة مرور جديدة'], visibility_set: ['Changed what people see', 'تغيير صلاحيات الاطلاع'], visibility_reset: ['Changed what people see', 'تغيير صلاحيات الاطلاع'], visibility_keep: ['Reviewed what people see', 'مراجعة صلاحيات الاطلاع'], staff_assigned: ['Changed where an employee works', 'تغيير مكان عمل موظف'],
    tenant_erase: ['Erased a tenant\'s data', 'مسح بيانات مستأجر'], owner_erase: ['Erased an owner\'s data', 'مسح بيانات مالك'], period_closed: ['Closed a month', 'إغلاق شهر'], period_open: ['Reopened a month', 'إعادة فتح شهر'], period_review: ['Month under review', 'شهر قيد المراجعة'], expense_approved: ['Approved an expense', 'الموافقة على مصروف'], expense_rejected: ['Refused an expense', 'رفض مصروف'],
    expense_approval_policy: ['Changed when an expense needs approval', 'تغيير قاعدة موافقة المصاريف'], request_resolve: ['Closed a privacy request', 'إغلاق طلب خصوصية'], announcement: ['Sent a notice', 'إرسال تنبيه'], report_export: ['Exported a report', 'تصدير تقرير'], evaluation_view: ['Opened an internal rating', 'فتح تقييم داخلي'], listing_on: ['Put a listing up', 'نشر إعلان'], listing_off: ['Took a listing down', 'إيقاف إعلان'], lease_terms: ['Changed lease terms', 'تعديل شروط عقد'] };
  function lbl(x) { return x ? x[ar() ? 1 : 0] : ''; }
  function say(z) {
    var a = { insert: 'al_i', update: 'al_u', 'delete': 'al_d' }[z.action], e = lbl(ENT[z.entity]) || esc(z.entity.replace(/_/g, ' '));
    if (z.entity === 'employee_permissions') return e + (z.module && T['mod_' + z.module] ? ': ' + t('mod_' + z.module) : '');
    return a ? tf('al_x', { a: t(a), e: e }) : lbl(ACT[z.action]) || (/^request_/.test(z.action) ? lbl(['Privacy request sent', 'إرسال طلب خصوصية']) : tf('al_x', { a: t('al_u'), e: e }));
  }
  function when(s) { var d = new Date(s), p = function (n) { return String(n).padStart(2, '0'); }; return fd(d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())) + ' · <span dir="ltr">' + p(d.getHours()) + ':' + p(d.getMinutes()) + '</span>'; }
  function name(z) { var n = ar() ? z.label_ar || z.label : z.label; if (!n) return ''; if (/^\d+(\.\d+)?$/.test(n)) return z.entity === 'units' ? esc(n) : '<span dir="ltr">' + (+n).toLocaleString('en-US') + '</span>'; return '<bdi>' + esc(/^\d{4}-\d{2}$/.test(n) ? F.fmo(n) : n) + '</bdi>'; }

  /* ---------- Settings page: the activity card, from the server ---------- */
  var more = 60;
  function actCard() {
    var x = cached('alog|' + more, function () { return rpc('activity_log', { p_before: null, p_limit: more }); });
    if (!x || x.e) return card(t('activity'), F.wait(x));
    var out = [];
    x.d.forEach(function (z) { /* the same act several times in a row (twelve rights in one press) is one line */
      var q = out[out.length - 1], s0 = z.entity + '|' + z.action + '|' + z.label + '|' + z.who + '|' + (z.entity === 'employee_permissions' ? '' : z.module);
      if (q && q.s === s0 && Math.abs(new Date(q.z.at) - new Date(z.at)) < 60000) q.n++; else out.push({ s: s0, z: z, n: 1 });
    });
    return card(t('activity'), out.length ? '<div class="list flat" id="alog">' + out.map(function (o) {
      var z = o.z, by = z.who_kind === 'admin' ? t('admin_name') : '<bdi>' + esc(ar() && z.who_ar || z.who) + '</bdi>' + (z.who_kind === 'staff' ? '' : ' (' + t(z.who_kind === 'owner' ? 'al_owner' : 'al_tenant') + ')');
      return srow('<span class="si">' + icon('clock') + '</span>', (o.n > 1 && z.entity === 'employee_permissions' ? lbl(ENT[z.entity]) : say(z)) + (name(z) ? ' · ' + name(z) : ''), by + ' · ' + when(z.at) + (o.n > 1 ? ' · ' + tf('al_k', { n: o.n }) : ''), '');
    }).join('') + '</div>' + (x.d.length >= more && more < 200 ? '<div class="acts">' + btn('alog-more', 'more', t('al_more'), 'ghost sm') + '</div>' : '') : empty(t('no_activity'), 'clock'));
  }
  A['alog-more'] = function () { more = 200; };
  /* the page asks for the card here; the sample version keeps its own list */
  var logCard0 = window.logCard; window.logCard = function () { return LV.me ? actCard() : logCard0(); };

  /* ---------- Employee page: the two other locks, and one press for everything ---------- */
  var pEmployee0 = PAGES.employee;
  PAGES.employee = window.pEmployee = function () {
    var h = pEmployee0(), e = E(S.view.id); if (!e || role() !== 'admin') return h;
    var x = F.vis.data(), b; if (!x || x.e) b = F.wait(x); else {
      x = x.d; var none = F.vis.none(x, e.id), dark = !F.vis.some(x, e.id), all = F.vis.full(x, e.id);
      b = kv([[t('fa_b'), F.vis.asg(x, e.id)], [t('fa_v'), F.vis.sum(x, e.id)]]) + (none || dark ? '<div class="notice warn">' + icon('lock') + '<p>' + t('fa_warn') + '</p></div>' : all ? '<p class="muted sm">' + icon('ok') + ' ' + t('fa_ok') + '</p>' : '');
    }
    var c = card(t('fa_t'), b + '<div class="acts">' + btn('full-access', 'ok', t('fa_go'), 'pri', e.id) + btn('open', 'eye', t('fa_set'), 'ghost', e.id, { p: 'visp' }) + '</div>');
    var i = h.lastIndexOf('<section', h.indexOf('data-tpl=')); return i < 0 ? h + c : h.slice(0, i) + c + h.slice(i);
  };
  A['full-access'] = function (d) {
    var e = E(d.id); if (!e || role() !== 'admin') { toast(t('noperm'), 'bad'); return 'keep'; }
    ask(t('fa_go'), tf('fa_q', { n: '<bdi>' + nm(e) + '</bdi>' }), t('fa_go'), function () { setTimeout(function () { LV.run(async function () { await rpc('give_full_access', { p_employee: e.id }); F.clear(); return { ok: t('fa_done') }; }); }, 0); });
    return 'keep';
  };
})();
