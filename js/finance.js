/* Thiqa accounting screens (live app only; loaded by app.html after live.js).
   Every figure on these screens comes from the server functions of migrations 20261226000100_accounting.sql and 20261227000100_ledger.sql:
   the browser formats and exports them, it never recalculates money. Writes go through the same functions, which check
   permissions, closed months and amounts again. */
(function () {
  'use strict';
  var LV = window.LIVE; if (!LV || !LV.sb) return;
  var sb = LV.sb;
  async function rpc(n, a) { var r = await sb.rpc(n, a || {}); if (r.error) throw r.error; return r.data; }

  /* ---------- Texts ---------- */
  var FT = {
    n_finance: ['Accounting', 'المحاسبة'], n_ofin: ['My money', 'أموالي'], mod_accounting: ['Accounting', 'المحاسبة'],
    mod_money_rules: ['Rules about money', 'قواعد المال'], modh_money_rules: ['Commission, owners\' shares, the owner of a building, categories, chart of accounts, and when an expense needs approval. Needs Accounting', 'العمولة، حصص المالكين، مالك البناية، الفئات، دليل الحسابات، ومتى يحتاج المصروف موافقة. يحتاج قسم المحاسبة'],
    mod_finance_approve: ['Approve expenses', 'الموافقة على المصاريف'], modh_finance_approve: ['Approves or refuses, and their own expenses do not wait. Needs Accounting', 'يوافق أو يرفض، ومصاريفه هو لا تنتظر موافقة. يحتاج قسم المحاسبة'],
    mod_books_reopen: ['Reopen a closed month', 'إعادة فتح شهر مغلق'], modh_books_reopen: ['And accept a difference in a cash count. Needs Accounting', 'وقبول الفرق في جرد النقد. يحتاج قسم المحاسبة'],
    modh_accounting: ['Building accounts, commission, owner statements, closing months', 'حسابات البنايات والعمولة وكشوف المالكين وإغلاق الأشهر'],
    tpl_acc: ['Accountant', 'محاسب'],
    fn_loading: ['Loading…', 'جار التحميل…'], fn_from: ['From month', 'من شهر'], fn_to: ['To month', 'إلى شهر'], fn_refresh: ['Refresh', 'تحديث'],
    fn_dash: ['Overview', 'نظرة عامة'], fn_bldgs: ['Buildings', 'البنايات'], fn_periods: ['Months', 'الأشهر'], fn_reports: ['Reports', 'التقارير'], fn_cats: ['Categories', 'الفئات'],
    fn_charged: ['Rent due', 'الإيجار المستحق'], fn_collected: ['Collected', 'المحصّل'], fn_colpct: ['Collection rate', 'نسبة التحصيل'], fn_other: ['Other revenue', 'إيرادات أخرى'],
    fn_expenses: ['Expenses', 'المصاريف'], fn_commission: ['Thiqa commission', 'عمولة ثقة'], fn_owners: ['Owners\' share', 'حصة المالكين'], fn_paid_owners: ['Paid to owners', 'المدفوع للمالكين'],
    fn_debts: ['Tenant debts', 'ديون المستأجرين'], fn_credit: ['Paid in advance', 'مدفوع مقدمًا'], fn_cash: ['Money held', 'المال المحتفظ به'], fn_due_owner: ['Due to owners', 'المستحق للمالكين'],
    fn_due_company: ['Commission not yet taken', 'عمولة لم تُسحب بعد'], fn_occ: ['Occupancy', 'نسبة الإشغال'], fn_by_month: ['By month', 'حسب الشهر'], fn_by_bldg: ['By building', 'حسب البناية'],
    fn_top: ['Most profitable buildings (commission)', 'أكثر البنايات ربحًا (العمولة)'], fn_late: ['Buildings with the most arrears', 'البنايات الأعلى بالمتأخرات'],
    fn_cur_note: ['Amounts in {c}. Buildings in the other currency are converted at each month\'s closing exchange rate.', 'المبالغ بعملة {c}. تُحوَّل البنايات بالعملة الأخرى بسعر صرف نهاية كل شهر.'],
    fn_col_note: ['Collected includes old debts and advance payments received in the period, so the rate can pass 100%.', 'المحصّل يشمل الديون القديمة والدفعات المقدمة المستلمة في الفترة، لذلك قد تتجاوز النسبة 100%.'],
    fn_statement: ['Monthly statement', 'الكشف الشهري'], fn_how: ['How each number was reached', 'كيف وصلنا لكل رقم'], fn_month: ['Month', 'الشهر'],
    fn_paid_in: ['Payments received', 'الدفعات المستلمة'], fn_reversed: ['Payments reversed', 'دفعات مُلغاة'], fn_refunds: ['Refunds to tenants', 'مبالغ مُرجَعة للمستأجرين'],
    fn_waivers: ['Debt reductions', 'تخفيضات الديون'], fn_opening_debt: ['Opening debts entered by hand', 'ديون افتتاحية مُدخلة يدويًا'], fn_eligible: ['of which count for the commission', 'منها تدخل في العمولة'],
    fn_rate: ['Commission rate', 'نسبة العمولة'], fn_basis: ['Calculated on', 'تُحتسب على'], fn_base: ['Commission base', 'أساس العمولة'], fn_no_rate: ['No commission rate is set for this month: no commission is calculated.', 'لا توجد نسبة عمولة لهذا الشهر: لا تُحتسب عمولة.'],
    b_collected: ['Collected rent', 'الإيجار المحصّل'], b_charged: ['Rent due', 'الإيجار المستحق'], b_net: ['Net revenue after eligible expenses', 'صافي الإيراد بعد المصاريف المؤهلة'],
    f_collected: ['collected {a} + other revenue counted {r} = {b}', 'المحصّل {a} + الإيرادات الأخرى المحتسبة {r} = {b}'],
    f_charged: ['rent due {a} − reductions {w} + other revenue counted {r} = {b}', 'المستحق {a} − التخفيضات {w} + الإيرادات الأخرى المحتسبة {r} = {b}'],
    f_net: ['collected {a} + other revenue counted {r} − eligible expenses {e} = {b} (never below 0)', 'المحصّل {a} + الإيرادات الأخرى المحتسبة {r} − المصاريف المؤهلة {e} = {b} (لا يقل عن صفر)'],
    f_comm: ['{p}% × {b} = {c}', '{p}% × {b} = {c}'],
    f_owners: ['collected {a} + other revenue {r} − expenses {e} − commission {c} = {o}', 'المحصّل {a} + الإيرادات الأخرى {r} − المصاريف {e} − العمولة {c} = {o}'],
    fn_owner: ['Owner', 'المالك'], fn_pct: ['Share', 'الحصة'], fn_opening: ['Opening', 'الرصيد السابق'], fn_part: ['This month\'s share', 'حصة هذا الشهر'], fn_paid_out: ['Paid out', 'المدفوع له'],
    fn_received: ['Received from him', 'المستلم منه'], fn_adjusted: ['Corrections', 'التسويات'], fn_closing: ['Balance due', 'الرصيد المستحق'],
    fn_balances: ['Balances at month end', 'الأرصدة في نهاية الشهر'], fn_cash_open: ['Money at start', 'المال في البداية'], fn_cash_close: ['Money at end', 'المال في النهاية'],
    fn_company_bal: ['Thiqa commission not yet taken', 'عمولة ثقة غير المسحوبة'], fn_unrec: ['Unexplained difference', 'فرق غير مفسَّر'], fn_unrec_h: ['Cash should equal what is due to the owners plus the commission not yet taken. A difference usually means an opening balance is missing.', 'يجب أن يساوي النقد المستحق للمالكين زائد العمولة غير المسحوبة. الفرق يعني غالبًا أن رصيدًا افتتاحيًا ناقص.'],
    fn_debtors: ['Tenants owing', 'مستأجرون عليهم دين'], fn_manual: ['Includes balances entered by hand', 'يتضمن أرصدة مُدخلة يدويًا'], fn_frozen: ['Closed statement, version {v}', 'كشف مغلق، النسخة {v}'],
    fn_live: ['Calculated from the records now', 'محسوب من السجلات الآن'], fn_before: ['Before the first record of this building', 'قبل أول سجل لهذه البناية'],
    st_open: ['Open', 'مفتوح'], st_review: ['Under review', 'قيد المراجعة'], st_closed: ['Closed', 'مغلق'],
    fn_rates: ['Commission rates', 'نسب العمولة'], fn_set_rate: ['New rate', 'نسبة جديدة'], fn_rate_from: ['Starts in month', 'تبدأ من شهر'], fn_note: ['Note', 'ملاحظة'],
    fn_rate_h: ['A new rate applies from its start month onward. Months before it keep their rate. The first rate of a building may start in any open month.', 'النسبة الجديدة تطبَّق من شهر بدايتها فصاعدًا. الأشهر السابقة تبقى على نسبتها. أول نسبة للبناية يمكن أن تبدأ في أي شهر مفتوح.'],
    fn_withdraw: ['Withdraw', 'سحب'], fn_withdraw_q: ['Withdraw this rate before it starts?', 'سحب هذه النسبة قبل أن تبدأ؟'], fn_shares: ['Owners and shares', 'المالكون والحصص'],
    fn_set_shares: ['New shares', 'حصص جديدة'], fn_shares_h: ['Ownership shares split the owners\' part. They are separate from the Thiqa commission. Total must be 100.', 'حصص الملكية تقسّم حصة المالكين. وهي منفصلة عن عمولة ثقة. المجموع يجب أن يكون 100.'],
    fn_shares_none: ['No shares set: the building\'s owner receives 100%.', 'لا توجد حصص: مالك البناية يستلم 100%.'], fn_share_n: ['Owner {n}', 'المالك {n}'],
    fn_records: ['Records', 'السجلات'], fn_add: ['Add record', 'إضافة سجل'], fn_kind: ['Type', 'النوع'], fn_category: ['Category', 'الفئة'], fn_amount: ['Amount', 'المبلغ'], fn_date: ['Date', 'التاريخ'],
    fn_desc: ['Description', 'الوصف'], fn_party: ['Paid to / received from', 'الجهة المستلمة أو الدافعة'], fn_method: ['Method', 'طريقة الدفع'], fn_ref: ['Reference', 'رقم المرجع'],
    fn_notes: ['Notes', 'ملاحظات'], fn_attach: ['Invoice or receipt (optional)', 'فاتورة أو وصل (اختياري)'], fn_tenant: ['Tenant (lease)', 'المستأجر (العقد)'], fn_dir: ['Direction', 'الاتجاه'],
    fn_plus: ['Increase', 'زيادة'], fn_minus: ['Decrease', 'نقصان'], fn_by: ['By', 'بواسطة'], fn_status: ['Status', 'الحالة'], fn_void: ['Void', 'إلغاء'], fn_voided: ['Voided', 'ملغى'],
    fn_recorded: ['Recorded', 'مسجّل'], fn_void_t: ['Void this record', 'إلغاء هذا السجل'], fn_void_p: ['The record stays visible and is reversed in the current month. Closed months do not change. To correct a record, void it and add the right one.', 'يبقى السجل ظاهرًا ويُعكس في الشهر الحالي. الأشهر المغلقة لا تتغير. لتصحيح سجل، ألغه وأضف السجل الصحيح.'],
    fn_reason: ['Reason', 'السبب'], fn_all: ['All', 'الكل'], fn_none: ['No records in this period.', 'لا توجد سجلات في هذه الفترة.'], fn_search: ['Search records', 'بحث في السجلات'],
    k_revenue: ['Other revenue', 'إيراد إضافي'], k_expense: ['Expense', 'مصروف'], k_owner_payout: ['Paid to owner', 'دفعة للمالك'], k_owner_receipt: ['Received from owner', 'مبلغ مستلم من المالك'],
    k_commission_transfer: ['Commission taken by Thiqa', 'سحب عمولة ثقة'], k_tenant_refund: ['Refund to tenant', 'إرجاع مبلغ للمستأجر'], k_tenant_adjustment: ['Debt reduction for tenant', 'تخفيض دين مستأجر'],
    k_owner_adjustment: ['Owner balance correction', 'تسوية رصيد المالك'], k_opening_cash: ['Opening money balance', 'رصيد مال افتتاحي'], k_opening_owner: ['Opening balance due to owner', 'رصيد افتتاحي مستحق للمالك'],
    k_opening_company: ['Opening commission balance', 'رصيد عمولة افتتاحي'], k_opening_debt: ['Opening tenant debt', 'دين افتتاحي على مستأجر'],
    kh_opening: ['Opening balances are for money that existed before this system. They are marked as entered by hand on every statement. Enter only real figures.', 'الأرصدة الافتتاحية للمبالغ الموجودة قبل هذا النظام، وتظهر في كل كشف على أنها مُدخلة يدويًا. أدخل أرقامًا حقيقية فقط.'],
    fn_close: ['Close', 'إغلاق'], fn_review: ['Review', 'مراجعة'], fn_reopen: ['Reopen', 'إعادة فتح'], fn_close_q: ['Close {m}? The statement of every building is saved and records dated in this month are refused until the administrator reopens it.', 'إغلاق {m}؟ يُحفظ كشف كل بناية وتُرفض السجلات المؤرخة في هذا الشهر حتى يعيد المدير فتحه.'],
    fn_reopen_h: ['Reopening keeps the saved statements as history and is recorded in the audit log.', 'إعادة الفتح تُبقي الكشوف المحفوظة كسجل تاريخي وتُسجَّل في سجل التدقيق.'],
    fn_period_h: ['Months close in order. A month can be reviewed or closed after it ends. Only the administrator reopens a closed month.', 'تُغلق الأشهر بالترتيب. يمكن مراجعة الشهر أو إغلاقه بعد انتهائه. فقط المدير يعيد فتح شهر مغلق.'],
    fn_closed_ok: ['Month closed.', 'أُغلق الشهر.'], fn_saved: ['Saved.', 'تم الحفظ.'],
    fn_rtype: ['Report', 'التقرير'], r_bm: ['Monthly building statement', 'الكشف الشهري للبناية'], r_by: ['Building statement by month', 'كشف البناية حسب الأشهر'], r_own: ['Owner statement', 'كشف حساب المالك'],
    r_ten: ['Tenant statement', 'كشف حساب المستأجر'], r_com: ['Commission report', 'تقرير العمولات'], r_arr: ['Arrears report', 'تقرير المتأخرات'], r_exp: ['Expense report', 'تقرير المصاريف'],
    r_cash: ['Buildings: money movements', 'حركة أموال البنايات'], r_co: ['Company totals by building', 'مجاميع الشركة حسب البناية'], fn_run: ['Show', 'عرض'], fn_csv: ['CSV', 'CSV'], fn_xlsx: ['Excel', 'Excel'], fn_pdf: ['PDF / print', 'PDF / طباعة'],
    fn_pick: ['Choose', 'اختر'], fn_building: ['Building', 'البناية'], fn_all_b: ['All buildings', 'كل البنايات'], fn_unit: ['Unit', 'الوحدة'], fn_days: ['Days late', 'أيام التأخير'],
    fn_months_n: ['Months', 'الأشهر'], fn_oldest: ['Oldest due', 'أقدم استحقاق'], fn_last_pay: ['Last payment', 'آخر دفعة'], fn_debt: ['Debt', 'الدين'], fn_in: ['In', 'داخل'], fn_out: ['Out', 'خارج'],
    fn_debit: ['Due', 'مستحق'], fn_credit2: ['Paid', 'مدفوع'], fn_running: ['Balance', 'الرصيد'], fn_generated: ['Generated {d} from the Thiqa server', 'أُنشئ في {d} من خادم ثقة'],
    fn_total: ['Total', 'المجموع'], fn_cat_add: ['New category', 'فئة جديدة'], fn_code: ['Code (English, e.g. generator)', 'الرمز (إنجليزي، مثل generator)'], fn_name_en: ['Name (English)', 'الاسم (إنجليزي)'],
    fn_name_ar: ['Name (Arabic)', 'الاسم (عربي)'], fn_in_comm: ['Counts in the commission base (net basis)', 'تدخل في أساس العمولة (طريقة الصافي)'], fn_active: ['Active', 'فعّالة'],
    fn_cat_rev: ['Revenue categories', 'فئات الإيرادات'], fn_cat_exp: ['Expense categories', 'فئات المصاريف'], fn_file: ['Financial file', 'الملف المالي'], fn_open_file: ['Open the financial file', 'فتح الملف المالي'],
    fn_ostmt: ['Your share per month', 'حصتك لكل شهر'], fn_odue: ['Due to you now', 'المستحق لك الآن'], fn_ototal_paid: ['Paid to you in the period', 'المدفوع لك في الفترة'],
    fn_export_native: ['Saving files is not available in this version of the app. Use the web version to export.', 'حفظ الملفات غير متاح في هذه النسخة من التطبيق. استخدم نسخة الويب للتصدير.'],
    fn_bad_month: ['Choose a valid month range.', 'اختر فترة أشهر صحيحة.'], fn_need: ['Fill in the required fields.', 'املأ الحقول المطلوبة.'], fn_bad_amt: ['Enter an amount above zero.', 'أدخل مبلغًا أكبر من صفر.'],
    fn_type_all: ['All types', 'كل الأنواع'], fn_yearly: ['This year', 'هذه السنة'], fn_thism: ['This month', 'هذا الشهر'], fn_lastm: ['Last month', 'الشهر الماضي'], fn_basis_t: ['Basis', 'الأساس'],
    fn_openings: ['Opening balances', 'الأرصدة الافتتاحية'], m_zaincash: ['ZainCash', 'زين كاش'], m_qicard: ['Qi Card', 'كي كارد'], m_other: ['Other', 'أخرى'], fn_reconcile: ['Check', 'التحقق'], fn_rec_ok: ['Balances agree', 'الأرصدة متطابقة'], fn_pending_note: ['Receipts waiting for review are not counted until they are confirmed.', 'الإيصالات المنتظرة لا تُحتسب حتى تُؤكَّد.'],
    fn_payer: ['Who bears it', 'من يتحمّله'], py_owner: ['The owners (from the building\'s money)', 'المالكون (من أموال البناية)'], py_company: ['Thiqa (company expense)', 'ثقة (مصروف على الشركة)'],
    py_tenant: ['The tenant (to be repaid)', 'المستأجر (يُسترد منه)'], fn_paid_now: ['Already paid', 'مدفوع الآن'], fn_unpaid: ['Not paid yet', 'غير مدفوع بعد'], fn_pay: ['Pay', 'دفع'],
    pw_owner: ['owners', 'على المالكين'], pw_company: ['Thiqa', 'على ثقة'], pw_tenant: ['tenant', 'على المستأجر'],
    fn_pay_t: ['Pay this expense', 'دفع هذا المصروف'], fn_paid_on: ['Paid on', 'تاريخ الدفع'], k_tenant_recovery: ['Cost repaid by tenant', 'استرداد تكلفة من المستأجر'],
    fn_new: ['New transaction', 'حركة جديدة'], fn_new_b: ['For a building (owners\' money)', 'لبناية (أموال المالكين)'], fn_new_c: ['For Thiqa itself', 'لثقة نفسها'], fn_new_rent: ['Rent from a tenant', 'إيجار من مستأجر'],
    fn_new_rent_h: ['Recorded on the Payments page', 'يُسجَّل من صفحة الدفعات'], fn_new_more: ['Other: owner, tenant or opening balance', 'أخرى: مالك أو مستأجر أو رصيد افتتاحي'], fn_new_more_h: ['Corrections, refunds, balances from before the app', 'تسويات، إرجاع مبالغ، أرصدة ما قبل التطبيق'],
    fg_dash: ['Overview', 'نظرة عامة'], fg_journal: ['Transactions', 'الحركات والقيود'], fg_end: ['Month end', 'نهاية الشهر'], fg_reports: ['Reports', 'التقارير'], fg_setup: ['Accounts and categories', 'الحسابات والفئات'],
    rg_daily: ['Daily books', 'الدفاتر اليومية'], rg_bld: ['Buildings, owners, tenants', 'البنايات والمالكون والمستأجرون'], rg_fin: ['Financial statements', 'القوائم المالية'],
    kg_daily: ['Daily', 'يومي'], kg_owner: ['Owner', 'المالك'], kg_tenant: ['Tenant', 'المستأجر'], kg_open: ['Balances from before the app', 'أرصدة ما قبل التطبيق'],
    fn_journal_no: ['Entry', 'القيد'], fn_rate_end: ['Ends after month (optional)', 'تنتهي بعد شهر (اختياري)'], fn_no_end: ['No end', 'بدون نهاية'],
    fn_adv: ['Rent paid ahead', 'الإيجار المدفوع مقدمًا'], adv_on_receipt: ['Counts when received', 'يُحتسب عند الاستلام'], adv_when_due: ['Counts in the month it covers', 'يُحتسب في الشهر الذي يغطيه'],
    fn_until: ['until', 'حتى'], fn_rep_no: ['Report no.', 'رقم التقرير'], fn_company: ['Company', 'الشركة'], fn_prepared: ['Prepared by', 'أعدّه'], fn_checked: ['Reviewed by', 'راجعه'],
    fn_approved: ['Approved by', 'اعتمده'], fn_sign: ['Signature', 'التوقيع'], fn_ojournal: ['Your account in the books', 'حسابك في دفتر القيود'],
    fn_ojournal_h: ['Every amount added to or paid from what is due to you, entry by entry.', 'كل مبلغ أُضيف إلى مستحقاتك أو دُفع منها، قيدًا بقيد.']
  };
  Object.keys(FT).forEach(function (k) { T[k] = FT[k]; });
  var METH = ['cash', 'bank', 'superqi', 'zaincash', 'qicard', 'other'];
  var KINDS = ['revenue', 'expense', 'owner_payout', 'owner_receipt', 'commission_transfer', 'tenant_refund', 'tenant_adjustment', 'tenant_recovery', 'owner_adjustment', 'opening_cash', 'opening_owner', 'opening_company', 'opening_debt'];

  /* ---------- Permissions, pages, navigation ---------- */
  if (!MODS.some(function (m) { return m[0] === 'accounting'; })) MODS.push(['accounting', 'vec'], ['money_rules', 'e', 1], ['finance_approve', 'e', 1], ['books_reopen', 'e', 1]);
  TPL.tpl_acc = 'buildings:v payments:v reports:v accounting:vec';
  ROLEP.finance = ['admin', 'staff']; ROLEP.fbldg = ['admin', 'staff', 'owner']; ROLEP.ofin = ['owner'];
  PARENT.fbldg = 'finance';
  var navItems0 = window.navItems;
  window.navItems = function () {
    var items = navItems0(), r = role();
    if (r === 'owner') { var i = items.findIndex(function (x) { return x[0] === 'payments'; }); items.splice(i < 0 ? items.length : i + 1, 0, ['ofin', 'receipt', 'n_ofin']); return items; }
    if ((r === 'admin' || r === 'staff') && can('accounting')) { var j = items.findIndex(function (x) { return x[0] === 'reports'; }); items.splice(j < 0 ? items.length : j, 0, ['finance', 'receipt', 'n_finance', 1, 'g_co']); }
    return items;
  };
  var activeNav0 = window.activeNav;
  window.activeNav = function () { if (S.view.p === 'fbldg') return role() === 'owner' ? 'ofin' : 'finance'; return activeNav0(); };

  /* ---------- Data cache: one request per screen state; cleared on navigation and after every write ---------- */
  var C = {};
  /* Until the fresh answer arrives the last answer for the same screen stays visible, with a thin moving line on top; before, names and figures
     vanished on every tap. Exports and prints wait for the fresh figures. */
  var OLD = {}, OLDU = '', pend = 0;
  function old(key) { if (OLDU !== ukey()) { OLD = {}; OLDU = ukey(); } return OLD[key] ? { d: OLD[key], old: 1 } : null; }
  function waiting(k) { pend = Math.max(0, pend + k); document.body.classList.toggle('fin-wait', pend > 0); }
  function cached(key, job) {
    var x = C[key];
    if (x === undefined) {
      var mine = C; // every save and every page change starts a new store: an answer asked for before it is dropped, so old figures never cover new ones
      C[key] = null; waiting(1);
      job().then(function (d) { mine[key] = { d: d }; if (mine === C) { old(key); if (Object.keys(OLD).length > 80) OLD = {}; OLD[key] = d; } }, function (e) { mine[key] = { e: e }; }).then(function () { waiting(-1); if (S.user && mine === C) lateRender(); });
      return old(key);
    }
    return x || old(key);
  }
  /* The file chosen in a form: uploaded once, also when saving is tried again after an error. b: the building it belongs to; without it, Thiqa's own record. */
  async function docId(s, k, b) {
    var f = s.files && (s.files[k] || [])[0]; if (!f) return null;
    if (!s.up || s.up.f !== f) s.up = { f: f, id: (await LV.upload(f, b ? 'finance_doc' : 'company_doc', b ? 'building' : 'org', b || null)).id };
    return s.up.id;
  }
  function wait(x) { return !x ? '<div class="skel" role="status"><span class="vhid">' + t('fn_loading') + '</span><i></i><i></i><i></i></div>' : '<p class="err" role="alert">' + esc(typeof x.e === 'string' ? x.e : LV.errMsg(x.e)) + '</p>'; }
  ['nav', 'open', 'back'].forEach(function (k) { var f = A[k]; if (f) A[k] = function (d) { C = {}; return f(d); }; });
  A['fin-refresh'] = function () { C = {}; };

  /* ---------- Formatting ---------- */
  function n(v) { return v == null || v === '' ? null : Number(v); }
  function fc(v, cur) {
    v = n(v); if (v == null || isNaN(v)) return '—';
    var usd = cur === 'USD', s = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: usd && v % 1 ? 2 : 0, maximumFractionDigits: usd ? 2 : 0 });
    var num0 = '<bdi dir="ltr">' + (v < 0 ? '−' : '') + (usd ? '$' : '') + s + '</bdi>';
    return usd ? num0 : num0 + (ar() ? ' د.ع' : ' IQD');
  }
  function plain(v, cur) { return fc(v, cur).replace(/<[^>]+>/g, ''); }
  // Names of the built-in money accounts. The names used before "cash" and "Mastercard / transfer" stay in the text of entries written then; they are shown with today's names.
  var ACC_NOW = { 'Company cash box': 'Company: cash', 'Company bank accounts': 'Company: Mastercard / transfer', "Owners' money: cash box": "Owners' money: cash", "Owners' money: bank": "Owners' money: Mastercard / transfer" };
  var ACC_AR = { 'Company: cash': 'الشركة: الكاش', 'Company: Mastercard / transfer': 'الشركة: الماستر كارد / تحويل', 'Company e-wallets': 'محافظ الشركة الإلكترونية', "Owners' money: cash": 'أموال الملاك: الكاش', "Owners' money: Mastercard / transfer": 'أموال الملاك: الماستر كارد / تحويل', "Owners' money: e-wallets": 'أموال الملاك: المحافظ الإلكترونية' };
  var XFER = /^((?:Reversal of JV-[\d-]+: )?)Transfer from (.+?) to ([^:]+(?:: (?:cash box|cash|bank|Mastercard \/ transfer|e-wallets))?)(?:: (.*))?$/;
  function accAr(x) { x = ACC_NOW[x] || x; if (!ar()) return x; var a = (LV.fin.coa || []).find(function (z) { return z.name === x; }); return a ? a.name_ar || a.name : ACC_AR[x] || x; }
  function methAr(x) { return T['m_' + x] ? t('m_' + x) : x; }
  function plainTxt(x) { return x.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'"); }
  function jdesc(x) {
    var m; x = String(x == null ? '' : x);
    if ((m = /^(.*) \(([a-z0-9_]+), (owner|tenant|company)\)$/.exec(x))) return jdesc(m[1]) + ' (' + plainTxt(catName(m[2])) + ' · ' + t('pw_' + m[3]) + ')';
    if (!ar()) {
      if ((m = XFER.exec(x))) return m[1] + 'Transfer from ' + accAr(m[2]) + ' to ' + accAr(m[3]) + (m[4] ? ': ' + m[4] : '');
      return x.replace(/^((?:Reversal of JV-[\d-]+: )?Rent received \()(\w+)(?=\) for \d{4}-\d\d)/, function (z, a, b) { return a + methAr(b); });
    }
    if ((m = /^Maintenance: (.*)$/.exec(x))) return 'صيانة: ' + m[1];
    if ((m = /^Owner share (\d{4}-\d\d)(?: \(([\d.]+)%\))?$/.exec(x))) return 'حصة المالك عن ' + fmo(m[1]) + (m[2] ? ' (' + n(m[2]) + '%)' : '');
    if ((m = /^Paid: (.*)$/.exec(x))) return 'دفع: ' + jdesc(m[1]);
    if ((m = /^Rent due (\d{4}-\d\d)$/.exec(x))) return 'استحقاق إيجار ' + fmo(m[1]);
    if ((m = /^Rent received \((\w+)\) for (\d{4}-\d\d)$/.exec(x))) return 'تحصيل إيجار ' + fmo(m[2]) + ' (' + methAr(m[1]) + ')';
    if ((m = /^Opening debt: (.*)$/.exec(x))) return 'دين افتتاحي: ' + m[1];
    if ((m = /^Month end (\d{4}-\d\d):/.exec(x))) return 'إقفال ' + fmo(m[1]) + ': العمولة والدفعات المقدمة وحصص المالكين';
    if ((m = /^Reversal of (JV-[\d-]+)(?:: (.*))?$/.exec(x))) return 'عكس القيد ' + m[1] + (m[2] ? ': ' + m[2].replace(/^month reopened: /, 'إعادة فتح الشهر: ').replace(/^payment reversed$/, 'إلغاء دفعة').replace(/^expense reversed$/, 'إلغاء مصروف').replace(/^voided$/, 'إلغاء السجل') : '');
    if ((m = /^Payment of (JV-[\d-]+): (.*)$/.exec(x))) return 'تسوية المستحق ' + m[1] + ': ' + jdesc(m[2]);
    if ((m = XFER.exec(x))) return 'تحويل من ' + accAr(m[2]) + ' إلى ' + accAr(m[3]) + (m[4] ? ': ' + m[4] : '');
    return x;
  }
  // the server names people and buildings once; in Arabic the Arabic name is shown when it is known here (and only when the name is not shared by two)
  function arNm(x) {
    if (!x || !ar()) return x; var l = blist().concat(D.tenants || [], D.owners || []).filter(function (z) { return z.en === x && z.ar; }).map(function (z) { return z.ar; });
    return l.length && l.every(function (z) { return z === l[0]; }) ? l[0] : x;
  }
  function pctTxt(a, b) { return b ? Math.round(a / b * 1000) / 10 + '%' : '—'; }
  function ymLast(ym) { return ym + '-' + pad(lastDay(+ym.slice(0, 4), +ym.slice(5, 7))); }
  function okYm(s) { return /^\d{4}-(0[1-9]|1[0-2])$/.test(s || ''); }
  function addYm(ym, k) { return addMonths(ym + '-01', k).slice(0, 7); }
  function stBadge(s) { return '<span class="bd ' + (s === 'closed' ? 'mute' : s === 'review' ? 'gold' : 'ok') + '">' + t('st_' + (s || 'open')) + '</span>'; }
  function bName(id) { var b = fB(id); return b ? nm(b) : '—'; }
  function catName(code) { var c = (LV.fcats || []).find(function (x) { return x.code === code; }); return c ? esc(ar() ? (c.name_ar || c.name) : c.name) : esc(code || '—'); }
  function range() {
    var f = S.f.fin || (S.f.fin = { from: LV.fin && LV.fin.simple && LV.fin.simple() ? CM : CM.slice(0, 4) + '-01', to: CM, b: '' }); // the everyday view opens on this month
    if (!okYm(f.from) || !okYm(f.to) || f.from > f.to) { f.from = CM.slice(0, 4) + '-01'; f.to = CM; }
    return f;
  }
  /* One list of months in the app's language (the phone's own month picker follows the phone's language instead) */
  function monthPick(attrs, val, label) {
    var y1 = +CM.slice(0, 4), y0 = Math.min(y1 - 9, +val.slice(0, 4)), o = '';
    for (var y = y1; y >= y0; y--) { o += '<optgroup label="' + y + '">'; for (var i = 12; i >= 1; i--) { var m = y + '-' + pad(i); if (m <= CM) o += '<option value="' + m + '"' + (m === val ? ' selected' : '') + '>' + fmo(m) + '</option>'; } o += '</optgroup>'; }
    return '<label class="fl inline"><span>' + label + '</span><select ' + attrs + '>' + o + '</select></label>';
  }
  function rangeBar(extra) {
    var f = range();
    return '<div class="tb fin-range">' + monthPick('data-fin="from"', f.from, t('fn_from')) + monthPick('data-fin="to"', f.to, t('fn_to')) +
      '<div class="chips">' + chipR('fn_thism', CM, CM) + chipR('fn_lastm', addYm(CM, -1), addYm(CM, -1)) + chipR('fn_yearly', CM.slice(0, 4) + '-01', CM) + (extra || '') +
      ib('fin-refresh', 'clock', t('fn_refresh')) + '</div></div>';
  }
  function chipR(k, a, b) { var f = range(), on = f.from === a && f.to === b; return '<button class="chip' + (on ? ' on' : '') + '" aria-pressed="' + on + '"' + attr({ act: 'fin-range', a: a, b: b }) + '>' + t(k) + '</button>'; }
  A['fin-range'] = function (d) { var f = range(); f.from = d.a; f.to = d.b; C = {}; };
  document.addEventListener('change', function (e) {
    var k = e.target.getAttribute && e.target.getAttribute('data-fin'); if (!k) return;
    var f = range(), val = e.target.value;
    if ((k === 'from' || k === 'to') && !okYm(val)) { toast(t('fn_bad_month'), 'bad'); render(); return; }
    f[k] = val; if (f.from > f.to) { if (k === 'from') f.to = f.from; else f.from = f.to; }
    C = {}; render();
  });

  /* Categories: read once per session and after changes */
  async function readCats() { var r = await sb.from('finance_categories').select('*').order('kind').order('code'); if (r.error) throw r.error; LV.fcats = r.data; return r.data; }
  function cats() { var x = cached('cats', readCats); return x && x.d ? x.d : []; }

  /* The currency each building's books are kept in. The shared building list does not carry it, so the record form used to offer dinars for every
     building, also for one kept in dollars. Read once; a building's currency does not change once it has records. */
  var BCUR = {};
  /* An employee who holds only the accounting permission is not sent the shared building list, so nothing could be recorded, filtered or opened by
     building. The server already names those buildings (and only the assigned ones) in the accounts overview; that list is used here, inside accounting only. */
  var FB = null;
  function blist() { if (D.buildings.length || !can('accounting')) return D.buildings; var x = cached('fb', function () { return rpc('company_finance', { p_from: CM + '-01', p_to: ymLast(CM), p_currency: S.cur }); }); if (x && x.d) FB = x.d.buildings.map(function (b) { BCUR[b.building_id] = b.currency; return { id: b.building_id, en: b.name, ar: b.name_ar || b.name, ownerId: null }; }); return FB || []; }
  function fB(id) { return B(id) || find(blist(), id); }
  async function loadBcur() { var from = 0, r; do { r = await sb.from('buildings').select('id,currency').order('id').range(from, from + 999); if (r.error) throw r.error; r.data.forEach(function (b) { BCUR[b.id] = b.currency; }); from += 1000; } while (r.data.length === 1000); return BCUR; }
  // runs open(currency) at once when it is known, otherwise after reading it
  function withCur(id, open) {
    if (!B(id) && !C['bs|' + id + '|' + CM + '|' + CM]) { // the owners' names come with the statement
      toast(t('fn_loading'), 'info'); rpc('building_statements', { p_building: id, p_from: CM + '-01', p_to: ymLast(CM) }).then(function (d) { C['bs|' + id + '|' + CM + '|' + CM] = { d: d }; BCUR[id] = d.currency; withCur(id, open); }, function (e) { toast(LV.errMsg(e), 'bad'); }); return 'keep';
    }
    if (BCUR[id]) return open(BCUR[id]); toast(t('fn_loading'), 'info'); loadBcur().then(function () { open(BCUR[id] || 'IQD'); }, function (e) { toast(LV.errMsg(e), 'bad'); }); return 'keep'; }

  /* ---------- Company accounts page ---------- */
  function sumMonths(bs, k, last) {
    return bs.reduce(function (s, b) { var ms = b.months; if (last) { var m = ms[ms.length - 1]; return s + (n(m && m[k]) || 0); } return s + ms.reduce(function (z, m) { return z + (n(m[k]) || 0); }, 0); }, 0);
  }
  function pFinance() {
    if (!can('accounting')) return deny();
    cats(); blist(); if (D.buildings.length && !Object.keys(BCUR).length) { BCUR._ = 1; loadBcur().catch(function () { delete BCUR._; }); }
    if (LV.fin.simple()) { var sp = LV.fin.simplePage(); if (sp) return sp; }
    if (S.tab.fin === 'mov') S.tab.fin = 'journal';
    var tab = S.tab.fin || 'dash', f = range(), h = '<div class="chips vtop">' + btn('fin-view', 'home', t('sv_simple'), 'ghost sm', '', { v: 'simple' }) + '</div>' + ph(t('n_finance'), fmo(f.from) + (f.from !== f.to ? ' – ' + fmo(f.to) : ''), can('accounting', 'c') || can('ledger', 'c') ? btn('fin-new', 'plus', t('fn_new'), 'pri') : '');
    var tabs = [['dash', t('fn_dash')], ['bldgs', t('fn_bldgs')], ['periods', t('fn_periods')], ['reports', t('fn_reports')]];
    if (can('money_rules', 'e')) tabs.push(['cats', t('fn_cats')]);
    LV.fin.tabs.forEach(function (fn) { fn(tabs); });
    if (tab !== 'bldgs' && !tabs.some(function (x) { return x[0] === tab; })) tab = 'dash';
    // the building list is the lower part of the overview; its tiles still open it alone
    var groups = [['dash', ['dash', 'bldgs']], ['journal', ['journal', 'act']], ['end', ['recon', 'periods']], ['reports', ['reports']], ['setup', ['coa', 'cats']]].map(function (g) { return [g[0], g[1].map(function (k) { return tabs.find(function (x) { return x[0] === k; }); }).filter(Boolean), g[1]]; }).filter(function (g) { return g[1].length; });
    var cg = groups.find(function (g) { return g[2].indexOf(tab) >= 0; }) || groups[0];
    h += seg('fin', groups.map(function (g) { return [g === cg && g[0] !== 'dash' ? tab : g[1][0][0], t('fg_' + g[0])]; }), cg[0] === 'dash' ? 'dash' : tab);
    if (cg[1].length > 1 && cg[0] !== 'dash') h += '<div class="chips fin-subs">' + cg[1].map(function (x) { return '<button class="chip' + (x[0] === tab ? ' on' : '') + '" aria-pressed="' + (x[0] === tab) + '"' + attr({ act: 'seg', k: 'fin', v: x[0] }) + '>' + x[1] + '</button>'; }).join('') + '</div>';
    if (LV.fin.pages[tab]) return h + LV.fin.pages[tab]();
    if (tab === 'periods') return h + periodsTab();
    if (tab === 'reports') return h + reportsTab();
    if (tab === 'cats') return h + catsTab();
    if (tab === 'dash' && LV.fin.apprCard) h += LV.fin.apprCard();
    h += rangeBar();
    var x = cached('co|' + f.from + '|' + f.to + '|' + S.cur, function () { return rpc('company_finance', { p_from: f.from + '-01', p_to: ymLast(f.to), p_currency: S.cur }); });
    if (!x || x.e) return h + card('', wait(x));
    var d = x.d, bs = d.buildings, cur = d.currency;
    if (!bs.length) return h + card('', empty(t('fn_none'), 'receipt'));
    if (tab === 'bldgs') return h + bldgList(bs, cur);
    var ch = sumMonths(bs, 'charged'), co = sumMonths(bs, 'collected'), cm = sumMonths(bs, 'commission'), ex = sumMonths(bs, 'expenses'), ot = sumMonths(bs, 'other_revenue'), ow = sumMonths(bs, 'owners_part');
    var units = bs.reduce(function (s, b) { return s + (b.units || 0); }, 0), leased = bs.reduce(function (s, b) { return s + (b.leased || 0); }, 0);
    var tile = function (k, v, ic, tone, go) { return '<button class="stat"' + attr({ act: 'fin-drill', v: go || 'bldgs' }) + '><span class="si ' + (tone || '') + '">' + icon(ic) + '</span><span class="sl">' + t(k) + '</span><b class="sv">' + v + '</b></button>'; };
    h += '<div class="stats fin-stats">' + tile('fn_charged', fc(ch, cur), 'cal') + tile('fn_collected', fc(co, cur), 'wallet', 'ok') + tile('fn_colpct', pctTxt(co, ch), 'chart', 'gold') +
      tile('fn_commission', fc(cm, cur), 'star', 'gold', 'com') + tile('fn_expenses', fc(ex, cur), 'wrench', 'warn', 'exp') + tile('fn_other', fc(ot, cur), 'plus') + tile('fn_owners', fc(ow, cur), 'key') +
      tile('fn_paid_owners', fc(sumMonths(bs, 'paid_to_owners'), cur), 'send') + tile('fn_debts', fc(sumMonths(bs, 'debts_end', 1), cur), 'alert', 'bad', 'arr') +
      tile('fn_credit', fc(sumMonths(bs, 'credit_end', 1), cur), 'receipt') + tile('fn_due_owner', fc(sumMonths(bs, 'closing_owners', 1), cur), 'key') +
      tile('fn_due_company', fc(sumMonths(bs, 'closing_company', 1), cur), 'shield') + tile('fn_cash', fc(sumMonths(bs, 'closing_cash', 1), cur), 'wallet', '', 'cash') + tile('fn_occ', pctTxt(leased, units) + ' <small>(' + leased + '/' + units + ')</small>', 'home') + '</div>';
    h += '<p class="muted sm">' + tf('fn_cur_note', { c: cur }) + ' ' + t('fn_col_note') + '</p>';
    var months = bs[0].months.map(function (m) { return m.period; });
    var ser = months.map(function (p, i) { var c = 0, e = 0, k = 0; bs.forEach(function (b) { var m = b.months[i]; c += n(m.collected) || 0; e += n(m.charged) || 0; k += n(m.commission) || 0; }); return [p, c, e, k]; });
    var mx = Math.max.apply(null, ser.map(function (s) { return Math.max(s[1], s[2]); }).concat([1]));
    h += card(t('fn_by_month'), '<div class="cols">' + ser.map(function (s) {
      return '<button class="col"' + attr({ act: 'fin-month', v: s[0] }) + ' title="' + esc(fmo(s[0])) + '"><span class="cv">' + plain(s[1], cur) + '</span><span class="cb"><i class="ce" style="height:' + Math.round(s[2] / mx * 100) + '%"></i><i class="cc" style="height:' + Math.round(s[1] / mx * 100) + '%"></i></span><span class="cl">' + esc(fmo(s[0])) + '</span><span class="cv">' + t('fn_commission') + ': ' + plain(s[3], cur) + '</span></button>';
    }).join('') + '</div><div class="legend"><span><i class="cc"></i>' + t('fn_collected') + '</span><span><i class="ce"></i>' + t('fn_charged') + '</span></div>');
    var per = bs.map(function (b) { return { b: b, cm: b.months.reduce(function (s, m) { return s + (n(m.commission) || 0); }, 0), debt: n(b.months[b.months.length - 1].debts_end) || 0 }; });
    var top = per.slice().sort(function (a, b) { return b.cm - a.cm; }).slice(0, 5), late = per.filter(function (x) { return x.debt > 0; }).sort(function (a, b) { return b.debt - a.debt; }).slice(0, 5);
    h += '<div class="g2">' + card(t('fn_top'), top.map(function (x) { return row({ act: 'open', p: 'fbldg', id: x.b.building_id }, '', esc(ar() ? x.b.name_ar || x.b.name : x.b.name), '', fc(x.cm, cur)); }).join('') || empty(t('fn_none'))) +
      card(t('fn_late'), late.map(function (x) { return row({ act: 'open', p: 'fbldg', id: x.b.building_id }, '<span class="si bad">' + icon('alert') + '</span>', esc(ar() ? x.b.name_ar || x.b.name : x.b.name), '', fc(x.debt, cur)); }).join('') || empty(t('fn_none'))) + '</div>';
    return h + bldgList(bs, cur);
  }
  function bldgList(bs, cur) {
    var rows = bs.map(function (b) {
      var s = function (k) { return b.months.reduce(function (z, m) { return z + (n(m[k]) || 0); }, 0); }, last = b.months[b.months.length - 1];
      return '<tr><td class="name">' + link('fbldg', b.building_id, esc(ar() ? b.name_ar || b.name : b.name)) + ' <small class="muted">' + b.currency + '</small></td><td>' + fc(s('charged'), cur) + '</td><td>' + fc(s('collected'), cur) + '</td><td>' + pctTxt(s('collected'), s('charged')) +
        '</td><td>' + fc(s('expenses'), cur) + '</td><td>' + fc(s('commission'), cur) + '</td><td>' + fc(s('owners_part'), cur) + '</td><td>' + fc(last.debts_end, cur) + '</td><td>' + fc(last.closing_owners, cur) + '</td></tr>';
    }).join('');
    return card(t('fn_by_bldg'), '<div class="scroll"><table class="tbl"><thead><tr><th>' + t('fn_building') + '</th><th>' + t('fn_charged') + '</th><th>' + t('fn_collected') + '</th><th>%</th><th>' + t('fn_expenses') + '</th><th>' + t('fn_commission') + '</th><th>' + t('fn_owners') + '</th><th>' + t('fn_debts') + '</th><th>' + t('fn_due_owner') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>');
  }
  A['fin-drill'] = function (d) { if (d.v === 'bldgs') S.tab.fin = 'bldgs'; else { S.tab.fin = 'reports'; S.f.frep = Object.assign(S.f.frep || {}, { ty: d.v === 'com' ? 'com' : d.v === 'exp' ? 'exp' : d.v === 'arr' ? 'arr' : 'cash' }); } };
  A['fin-month'] = function (d) { var f = range(); f.from = d.v; f.to = d.v; C = {}; };

  /* ---------- Building financial file ---------- */
  function pFbldg() {
    var bid = S.view.id, b = role() === 'owner' ? B(bid) : fB(bid), own = role() === 'owner';
    // owners (also co-owners holding a share) are checked by the server, which refuses buildings they hold no share in
    if (!b && !own && can('accounting') && !C.fb && !old('fb')) return card('', wait(null));
    if (!b || !(own || can('accounting'))) return deny();
    cats();
    var f = range(), x = cached('bs|' + bid + '|' + f.from + '|' + f.to, function () { return rpc('building_statements', { p_building: bid, p_from: f.from + '-01', p_to: ymLast(f.to) }); });
    var smp = LV.fin.simple(), acts = !own && !smp && can('accounting', 'c') ? btn('fin-add', 'plus', t('fn_add'), 'pri', bid) : '';
    var h = ph(t('fn_file') + ' · ' + nm(b), x && x.d ? esc(x.d.currency) : '', acts, true) + (smp ? LV.fin.bigThree() : '');
    h += rangeBar();
    if (!x || x.e) return h + card('', wait(x));
    var d = x.d, cur = d.currency, ms = d.months, sel = S.tab.fbm && ms.some(function (m) { return m.period === S.tab.fbm; }) ? S.tab.fbm : ms[ms.length - 1].period, m = ms.find(function (z) { return z.period === sel; });
    if (ms.length > 1) h += '<div class="chips fin-months">' + ms.map(function (z) { return '<button class="chip' + (z.period === sel ? ' on' : '') + '" aria-pressed="' + (z.period === sel) + '"' + attr({ act: 'seg', k: 'fbm', v: z.period }) + '>' + esc(fmo(z.period)) + ' ' + (z.status !== 'open' ? '·' : '') + '</button>'; }).join('') + '</div>';
    if (LV.fin.simple()) {
      var fold = function (k, ttl, body) { return '<details class="card dt"' + (S.f[k] ? ' open' : '') + ' data-dt="' + k + '"><summary>' + t(ttl) + '</summary>' + body + '</details>'; }, g = function (k) { return n(m[k]) || 0; };
      h += card(esc(fmo(m.period)) + ' ' + stBadge(m.status), line(t('sv_received'), fc(g('collected') + g('other_revenue'), cur), tf('sv_received_h', { a: plain(g('collected'), cur), b: plain(g('other_revenue'), cur) })) + line(t('fn_expenses'), fc(m.expenses, cur)) +
        line(t('sv_comm'), m.rate ? fc(m.commission, cur) : '—', m.rate ? '<span dir="ltr">' + n(m.rate.percent) + '%</span>' : t('fn_no_rate')) + line(t('sv_owner_part'), fc(m.owners_part, cur), '', true) + line(t('sv_owed'), fc(m.debts_end, cur)) + line(t('sv_cash'), fc(m.closing_cash, cur)) +
        '<h3 class="fin-sub" style="margin-top:14px">' + t('sv_owner_bal') + '</h3>' + (m.owners || []).map(function (o) { return line(esc(arNm(o.name) || '—'), fc(o.closing, cur), o.pct == null ? '' : t('fn_pct') + ' <bdi dir="ltr">' + n(o.pct) + '%</bdi>'); }).join(''));
      return h + recordsCard(bid, cur) + fold('dhow', 'sv_how', statementCard(m, cur, own)) + fold('dcmp', 'sv_cmp', monthsCard(ms, cur)) + fold('dset', 'sv_set', ratesCard(d, bid) + sharesCard(d, bid));
    }
    h += statementCard(m, cur, own);
    h += monthsCard(ms, cur);
    if (!own) h += ratesCard(d, bid) + sharesCard(d, bid);
    if (!own) h += recordsCard(bid, cur);
    return h;
  }
  function line(label, val, sub, strong) { return '<div class="fin-line' + (strong ? ' strong' : '') + '"><span>' + label + (sub ? '<small>' + sub + '</small>' : '') + '</span><b>' + val + '</b></div>'; }
  function statementCard(m, cur, own) {
    var bx = '<div class="fin-head">' + stBadge(m.status) + ' ' + (m.frozen ? '<span class="bd mute">' + tf('fn_frozen', { v: m.version }) + '</span>' : '<span class="bd info">' + t('fn_live') + '</span>') +
      (m.manual_opening ? ' <span class="bd warn">' + t('fn_manual') + '</span>' : '') + (m.before_start ? ' <span class="bd mute">' + t('fn_before') + '</span>' : '') + '</div>';
    var catList = function (o) { var ks = Object.keys(o || {}); return ks.length ? ks.map(function (k) { return catName(k) + ': ' + plain(o[k], cur); }).join(' · ') : ''; };
    var g = function (k) { return n(m[k]) || 0; };
    bx += line(t('fn_charged'), fc(m.charged, cur), n(m.opening_debt_added) ? t('fn_opening_debt') + ': ' + plain(m.opening_debt_added, cur) : '');
    bx += line(t('fn_paid_in'), fc(m.paid_in, cur));
    if (g('paid_reversed')) bx += line(t('fn_reversed'), fc(-g('paid_reversed'), cur));
    if (g('refunds')) bx += line(t('fn_refunds'), fc(-g('refunds'), cur));
    bx += line(t('fn_collected'), fc(m.collected, cur), t('fn_colpct') + ': ' + pctTxt(g('collected'), g('charged')), true);
    if (g('waivers')) bx += line(t('fn_waivers'), fc(m.waivers, cur));
    bx += line(t('fn_other'), fc(m.other_revenue, cur), catList(m.revenue_by_category));
    bx += line(t('fn_expenses'), fc(m.expenses, cur), catList(m.expenses_by_category) + (g('expenses') !== g('expenses_eligible') ? ' · ' + t('fn_eligible') + ': ' + plain(m.expenses_eligible, cur) : ''));
    if (m.rate) {
      var fb = m.rate.basis === 'collected' ? tf('f_collected', { a: plain(m.collected, cur), r: plain(m.other_revenue_in_base, cur), b: plain(m.commission_base, cur) })
        : m.rate.basis === 'charged' ? tf('f_charged', { a: plain(m.charged, cur), w: plain(m.waivers, cur), r: plain(m.other_revenue_in_base, cur), b: plain(m.commission_base, cur) })
        : tf('f_net', { a: plain(m.collected, cur), r: plain(m.other_revenue_in_base, cur), e: plain(m.expenses_eligible, cur), b: plain(m.commission_base, cur) });
      bx += line(t('fn_rate'), '<span dir="ltr">' + n(m.rate.percent) + '%</span>', t('fn_basis') + ': ' + t('b_' + m.rate.basis) + ' · ' + tf('fn_rate_from', {}) + ' ' + esc(fmo(m.rate.from)));
      bx += line(t('fn_base'), fc(m.commission_base, cur), esc(fb));
      bx += line(t('fn_commission'), fc(m.commission, cur), esc(tf('f_comm', { p: n(m.rate.percent), b: plain(m.commission_base, cur), c: plain(m.commission, cur) })), true);
    } else bx += line(t('fn_commission'), '—', t('fn_no_rate'), true);
    bx += line(t('fn_owners'), fc(m.owners_part, cur), esc(tf('f_owners', { a: plain(m.collected, cur), r: plain(m.other_revenue, cur), e: plain(m.expenses, cur), c: plain(m.commission || 0, cur), o: plain(m.owners_part, cur) })), true);
    var ot = '<div class="scroll"><table class="tbl"><thead><tr><th>' + t('fn_owner') + '</th><th>' + t('fn_pct') + '</th><th>' + t('fn_opening') + '</th><th>' + t('fn_part') + '</th><th>' + t('fn_paid_out') + '</th><th>' + t('fn_received') + '</th><th>' + t('fn_adjusted') + '</th><th>' + t('fn_closing') + '</th></tr></thead><tbody>' +
      (m.owners || []).map(function (o) { return '<tr><td class="name">' + esc(arNm(o.name) || '—') + '</td><td>' + (o.pct == null ? '—' : '<span dir="ltr">' + n(o.pct) + '%</span>') + '</td><td>' + fc(n(o.opening) + n(o.opening_entry), cur) + '</td><td>' + fc(o.part, cur) + '</td><td>' + fc(o.paid_out, cur) + '</td><td>' + fc(o.received, cur) + '</td><td>' + fc(o.adjusted, cur) + '</td><td><b>' + fc(o.closing, cur) + '</b></td></tr>'; }).join('') + '</tbody></table></div>';
    var bal = kv([[t('fn_cash_open'), fc(n(m.opening_cash) + n(m.opening_cash_entry), cur)], [t('fn_cash_close'), fc(m.closing_cash, cur)], [own ? null : t('fn_company_bal'), own ? null : fc(m.closing_company, cur)],
      [t('fn_due_owner'), fc(m.closing_owners, cur)], [t('fn_debts'), fc(m.debts_end, cur)], [t('fn_debtors'), String(m.debtors_end || 0)], [t('fn_credit'), fc(m.credit_end, cur)]].filter(function (z) { return z[0]; }));
    var unrec = n(m.unreconciled) || 0;
    bal += unrec ? '<div class="notice warn">' + icon('alert') + '<p><b>' + t('fn_unrec') + ': ' + fc(unrec, cur) + '</b><br>' + t('fn_unrec_h') + '</p></div>' : (own ? '' : '<p class="muted sm">' + icon('ok') + ' ' + t('fn_rec_ok') + '</p>');
    return card(t('fn_statement') + ' · ' + esc(fmo(m.period)), '<h3 class="fin-sub">' + t('fn_how') + '</h3>' + bx) + card(t('fn_owners'), ot) + card(t('fn_balances'), bal + '<p class="muted sm">' + t('fn_pending_note') + '</p>');
  }
  function monthsCard(ms, cur) {
    return card(t('fn_by_month'), '<div class="scroll"><table class="tbl"><thead><tr><th>' + t('fn_month') + '</th><th>' + t('fn_charged') + '</th><th>' + t('fn_collected') + '</th><th>' + t('fn_expenses') + '</th><th>' + t('fn_commission') + '</th><th>' + t('fn_owners') + '</th><th>' + t('fn_debts') + '</th><th>' + t('fn_status') + '</th></tr></thead><tbody>' +
      ms.map(function (m) { return '<tr><td class="name"><button class="lk"' + attr({ act: 'seg', k: 'fbm', v: m.period }) + '>' + esc(fmo(m.period)) + '</button></td><td>' + fc(m.charged, cur) + '</td><td>' + fc(m.collected, cur) + '</td><td>' + fc(m.expenses, cur) + '</td><td>' + fc(m.commission, cur) + '</td><td>' + fc(m.owners_part, cur) + '</td><td>' + fc(m.debts_end, cur) + '</td><td>' + stBadge(m.status) + '</td></tr>'; }).join('') + '</tbody></table></div>');
  }
  function ratesCard(d, bid) {
    var adm = can('money_rules', 'e');
    var body = d.rates.length ? d.rates.slice().reverse().map(function (r) {
      var future = r.from > CM;
      return srow('<span class="si gold">' + icon('star') + '</span>', '<span dir="ltr">' + n(r.percent) + '%</span> · ' + t('b_' + r.basis), t('fn_rate_from') + ' ' + esc(fmo(r.from)) + (r.end ? ' ' + t('fn_until') + ' ' + esc(fmo(r.end)) : '') + (r.advances === 'when_due' ? ' · ' + t('adv_when_due') : '') + (r.note ? ' · ' + esc(r.note) : ''),
        adm && future ? btn('fin-rate-x', 'x', t('fn_withdraw'), 'ghost sm', r.id) : '');
    }).join('') : empty(t('fn_no_rate'), 'star');
    return card(t('fn_rates'), body + '<p class="muted sm">' + t('fn_rate_h') + '</p>', adm ? btn('fin-rate', 'plus', t('fn_set_rate'), 'ghost sm', bid) : '');
  }
  function sharesCard(d, bid) {
    var adm = can('money_rules', 'e'), by = {};
    d.shares.forEach(function (s) { (by[s.from] = by[s.from] || []).push(s); });
    var ks = Object.keys(by).sort().reverse();
    var body = ks.length ? ks.map(function (k) { return srow('<span class="si">' + icon('key') + '</span>', by[k].map(function (s) { return esc(arNm(s.name)) + ' <span dir="ltr">' + n(s.share) + '%</span>'; }).join(' · '), t('fn_rate_from') + ' ' + esc(fmo(k))); }).join('') : '<p class="muted">' + t('fn_shares_none') + '</p>';
    return card(t('fn_shares'), body + '<p class="muted sm">' + t('fn_shares_h') + '</p>', adm ? btn('fin-shares', 'plus', t('fn_set_shares'), 'ghost sm', bid) : '');
  }
  function recordsCard(bid, cur) {
    var f = range(), x = cached('rec|' + bid + '|' + f.from + '|' + f.to, function () { return rpc('building_money_records', { p_building: bid, p_from: f.from + '-01', p_to: ymLast(f.to) }); });
    if (!x || x.e) return card(t('fn_records'), wait(x));
    var rf = S.f.frec || (S.f.frec = { q: '', ty: '' }), ed = can('accounting', 'e');
    var all = x.d.entries.map(function (e) { return { id: e.id, src: 'e', kind: e.kind, cat: e.category, day: e.day, amt: n(e.amount) * (e.direction || 1), cur: e.currency, desc: e.description, party: e.party || e.owner || e.tenant || '', method: e.method, ref: e.reference, status: e.status, by: e.by, doc: e.document_id, reason: e.void_reason, notes: e.notes, jno: e.journal }; })
      .concat(x.d.expenses.map(function (e) { return { id: e.id, src: 'x', kind: 'expense', cat: e.category, day: e.day, amt: n(e.amount), cur: e.currency, desc: e.description, party: e.party || '', method: e.method, status: e.status === 'reversed' ? 'void' : 'recorded', by: e.by, doc: e.document_id, reason: e.reason, notes: e.notes, payer: e.payer, tenant: e.tenant, paid_on: e.paid_on, jno: e.journal, ap: e.approval }; }))
      .sort(function (a, b) { return a.day < b.day ? 1 : a.day > b.day ? -1 : 0; });
    var list = all.filter(function (r) { return (!rf.ty || (rf.ty === 'void' ? r.status === 'void' : r.kind === rf.ty || (rf.ty === 'opening' && /^opening/.test(r.kind)))) && matchQ(rf.q, [r.desc, r.party, r.ref, r.notes, t('k_' + r.kind), catName(r.cat), r.by]); });
    var types = [['', t('fn_type_all')], ['revenue', t('k_revenue')], ['expense', t('k_expense')], ['owner_payout', t('k_owner_payout')], ['commission_transfer', t('k_commission_transfer')], ['tenant_refund', t('k_tenant_refund')], ['tenant_adjustment', t('k_tenant_adjustment')], ['opening', t('fn_openings')], ['void', t('fn_voided')]];
    var bar0 = '<div class="tb"><label class="sch">' + icon('search') + '<input type="search" data-frq value="' + esc(rf.q) + '" placeholder="' + esc(t('fn_search')) + '" aria-label="' + esc(t('fn_search')) + '">' + clrB() + '</label><div class="chips"><select class="chip sel" data-frty aria-label="' + esc(t('fn_kind')) + '">' + types.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === rf.ty ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div></div>';
    var rows = list.map(function (r) {
      var unpaid = r.src === 'x' && r.status === 'recorded' && !r.paid_on;
      var acts = (r.doc ? ib('view-doc', 'file', t('fn_attach'), { id: r.doc }) : '') + (unpaid && ed ? (LV.fin.appr.free(r.ap) ? btn('fin-pay', 'wallet', t('fn_pay'), 'pri sm', r.id) : r.ap === 'pending' ? '' : btn('ap-ask', 'send', t('ap_ask'), 'pri sm', r.id, { src: 'x' })) : '') + (ed && r.status === 'recorded' && r.kind !== 'opening_debt' ? btn('fin-void', 'x', t('fn_void'), 'ghost sm', r.id, { src: r.src }) : '');
      var extra = (r.payer && r.payer !== 'owner' ? '<small class="muted">' + t('fn_payer') + ': ' + t('py_' + r.payer) + (r.tenant ? ' · ' + esc(r.tenant) : '') + '</small>' : '') + (unpaid ? '<small><span class="bd warn">' + t('fn_unpaid') + '</span> ' + LV.fin.appr.badge(r.ap) + '</small>' : r.src === 'x' && r.paid_on && r.paid_on !== r.day ? '<small class="muted">' + t('fn_paid_on') + ' ' + fd(r.paid_on) + '</small>' : '') + (r.jno ? '<small class="muted" dir="ltr">' + esc(r.jno) + '</small>' : '');
      return '<tr class="' + (r.status === 'void' ? 'void' : '') + '"><td>' + fd(r.day) + '</td><td>' + t('k_' + r.kind) + (r.cat ? '<small class="muted"> · ' + catName(r.cat) + '</small>' : '') + '</td><td class="name">' + esc(r.desc) + extra + (r.notes ? '<small class="muted">' + esc(r.notes) + '</small>' : '') + (r.status === 'void' && r.reason ? '<small class="muted">' + t('fn_reason') + ': ' + esc(r.reason) + '</small>' : '') + '</td><td>' + fc(r.amt, r.cur) + '</td><td>' + esc(arNm(r.party)) + (r.method ? ' <small class="muted">' + esc(T['m_' + r.method] ? t('m_' + r.method) : r.method) + '</small>' : '') + '</td><td>' + (r.status === 'void' ? '<span class="bd mute">' + t('fn_voided') + '</span>' : '<span class="bd ok">' + t('fn_recorded') + '</span>') + '</td><td><small>' + esc(r.by || '') + '</small></td><td class="fin-acts"><div class="ax">' + acts + '</div></td></tr>';
    }).join('');
    return card(t('fn_records') + ' (' + list.length + ')', bar0 + (list.length ? '<div class="scroll"><table class="tbl fin-rec"><thead><tr><th>' + t('fn_date') + '</th><th>' + t('fn_kind') + '</th><th>' + t('fn_desc') + '</th><th>' + t('fn_amount') + '</th><th>' + t('fn_party') + '</th><th>' + t('fn_status') + '</th><th>' + t('fn_by') + '</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' : empty(t('fn_none'), 'receipt')));
  }
  document.addEventListener('input', function (e) { if (e.target.hasAttribute && e.target.hasAttribute('data-frq')) { (S.f.frec = S.f.frec || {}).q = e.target.value; clearTimeout(window._frq); window._frq = setTimeout(function () { var p = e.target.selectionStart; render(); var el = document.querySelector('[data-frq]'); if (el) { el.focus(); try { el.setSelectionRange(p, p); } catch (x) {} } }, 250); } });
  document.addEventListener('change', function (e) { if (e.target.hasAttribute && e.target.hasAttribute('data-frty')) { (S.f.frec = S.f.frec || {}).ty = e.target.value; render(); } });

  /* ---------- Amounts written in words (vouchers, and under the amount while typing) ---------- */
  var W1 = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'],
    W10 = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'], W100 = ['', 'مئة', 'مئتان', 'ثلاثمئة', 'أربعمئة', 'خمسمئة', 'ستمئة', 'سبعمئة', 'ثمانمئة', 'تسعمئة'],
    WS = [null, ['ألف', 'ألفان', 'آلاف', 'ألفًا'], ['مليون', 'مليونان', 'ملايين', 'مليونًا'], ['مليار', 'ملياران', 'مليارات', 'مليارًا'], ['تريليون', 'تريليونان', 'تريليونات', 'تريليونًا']];
  function ar999(x) { var h = Math.floor(x / 100), y = x % 100, o = []; if (h) o.push(W100[h]); if (y && y < 20) o.push(W1[y]); else if (y) { if (y % 10) o.push(W1[y % 10]); o.push(W10[Math.floor(y / 10)]); } return o.join(' و'); }
  // noun after a number: 1 one, 2 dual, 3-10 plural, 11-99 singular with tanween, hundreds and thousands plain singular
  function arCount(x, one, two, few, many, plain0) {
    if (x === 1) return one; if (x === 2) return two;
    var y = x % 100, g = [], k = 0, z = x; while (z > 0) { g[k++] = z % 1000; z = Math.floor(z / 1000); }
    var o = [];
    for (var i = g.length - 1; i >= 0; i--) {
      var q = g[i]; if (!q) continue; var last = g.slice(0, i).every(function (w) { return !w; });
      if (i === 0) { o.push(ar999(q)); continue; }
      if (q === 1) o.push(WS[i][0]); else if (q === 2) o.push(last ? WS[i][1].replace(/ان$/, 'ا') : WS[i][1]);
      else { var m = q % 100; o.push((m === 0 ? ar999(q).replace(/مئتان$/, 'مئتا') : ar999(q)) + ' ' + (m >= 3 && m <= 10 ? WS[i][2] : m >= 11 && !last ? WS[i][3] : WS[i][0])); }
    }
    var txt = o.join(' و'); if (y === 0) txt = txt.replace(/مئتان$/, 'مئتا');
    return txt + ' ' + (y >= 3 && y <= 10 ? few : y >= 11 ? many : plain0);
  }
  var E1 = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], E10 = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function enNum(x) {
    var o = [], sc = ['', ' thousand', ' million', ' billion', ' trillion'], k = 0;
    while (x > 0) { var q = x % 1000, h = Math.floor(q / 100), y = q % 100, w = []; if (h) w.push(E1[h] + ' hundred'); if (y) w.push(y < 20 ? E1[y] : E10[Math.floor(y / 10)] + (y % 10 ? '-' + E1[y % 10] : '')); if (q) o.unshift(w.join(' ') + sc[k]); x = Math.floor(x / 1000); k++; }
    return o.join(' ');
  }
  function words(v, cur, lang) {
    var c = Math.round(Math.abs(Number(v)) * 100), i = Math.floor(c / 100), d = c % 100, usd = cur === 'USD', o = [];
    if (!isFinite(c) || !c || i >= 1e15) return '';
    if ((lang || S.lang) !== 'ar') {
      if (i) o.push(enNum(i) + (usd ? ' US dollar' : ' Iraqi dinar') + (i === 1 ? '' : 's')); if (d) o.push(enNum(d) + (usd ? ' cent' : ' hundredth') + (d === 1 ? '' : 's'));
      var s0 = o.join(' and '); return s0.charAt(0).toUpperCase() + s0.slice(1) + ' only';
    }
    if (i) o.push(usd ? arCount(i, 'دولار أمريكي واحد', 'دولاران أمريكيان', 'دولارات أمريكية', 'دولارًا أمريكيًا', 'دولار أمريكي') : arCount(i, 'دينار عراقي واحد', 'ديناران عراقيان', 'دنانير عراقية', 'دينارًا عراقيًا', 'دينار عراقي'));
    if (d) o.push(usd ? arCount(d, 'سنت واحد', 'سنتان', 'سنتات', 'سنتًا', 'سنت') : arCount(d, 'جزء من مئة', 'جزءان من مئة', 'أجزاء من مئة', 'جزءًا من مئة', 'جزء من مئة'));
    return 'فقط ' + o.join(' و') + ' لا غير';
  }
  /* Arabic keyboards type ٠١٢٣: the shared amount box drops them. In the accounting forms they are read as 0123 before it formats the number. */
  var WCUR = { fa: 'fcur', cam: 'ccur', ta: '', sa: '' };   // amount box -> its currency box ('' = SH.cur)
  function showWords() {
    if (!SH || !SH.fin) return;
    Object.keys(WCUR).forEach(function (k) {
      var el = document.getElementById('f_' + k); if (!el) return;
      var lb = el.closest('.fl'), w = lb.querySelector('.fin-words'); if (!w) { w = document.createElement('small'); w.className = 'fin-words'; w.setAttribute('aria-live', 'polite'); lb.appendChild(w); }
      w.textContent = num(k) ? words(num(k), WCUR[k] ? v(WCUR[k]) : SH.cur) : '';
    });
  }
  ['input', 'change'].forEach(function (n0) { document.addEventListener(n0, showWords); });

  /* ---------- Writing: every save goes to a server function ---------- */
  // refusals of the accounting functions added on 2026-12-29 (the shared list in live.js holds the earlier ones)
  function finErr(e) { var m = e && e.message || '', x = LV.fin.errs.find(function (z) { return m.indexOf(z[0]) === 0; }); return x ? (ar() ? x[2] : x[1]).replace('{d}', e.details && isFinite(e.details) ? plain(e.details, SH && SH.cur) : '') : ''; }
  function liveSheet(o, job) {
    sheet(Object.assign({}, o, { onOk: function () { return 'x'; } }));
    SH.idem = LV.uuid(); SH.fin = 1; SH.cur = o.cur; var s = SH;
    SH.liveOk = function () { C = {}; return job(s).then(function (r) { C = {}; return r; }).catch(function (e) { var m = finErr(e); if (m) return { err: m }; throw e; }); };
    if (o.dep) { SH.dep = o.dep; o.dep(); }
    showWords();
  }
  function monthOpts(from, k) { var o = []; for (var i = 0; i < k; i++) { var m = addYm(from, i); o.push([m, fmo(m)]); } return o; }
  A['fin-rate'] = function (d) {
    if (!can('money_rules', 'e')) { toast(t('noperm'), 'bad'); return 'keep'; }
    liveSheet({ title: t('fn_set_rate') + ' · ' + bName(d.id), body: g2(fi('rp', t('fn_rate') + ' (%)', '', 'number', ' min="0" max="100" step="0.01" inputmode="decimal"') + fsel('rb', t('fn_basis'), [['collected', t('b_collected')], ['charged', t('b_charged')], ['net', t('b_net')]], 'collected')) +
      g2(fsel('rf', t('fn_rate_from'), monthOpts(addYm(CM, -12), 25), CM) + fsel('re', t('fn_rate_end'), [['', t('fn_no_end')]].concat(monthOpts(addYm(CM, -12), 49)), '')) +
      fsel('ra', t('fn_adv'), [['on_receipt', t('adv_on_receipt')], ['when_due', t('adv_when_due')]], 'on_receipt') + fi('rn', t('fn_note'), '') + '<p class="muted sm">' + t('fn_rate_h') + '</p>' }, async function () {
      var p = v('rp'); if (p === '' || isNaN(+p)) return { err: t('fn_need') };
      await rpc('set_building_commission', { p_building: d.id, p_percent: +p, p_basis: v('rb'), p_from: v('rf') + '-01', p_note: v('rn') || null, p_end: v('re') ? v('re') + '-01' : null, p_advances: v('ra') });
      return { ok: t('fn_saved') };
    });
    return 'keep';
  };
  A['fin-rate-x'] = function (d) {
    ask(t('fn_withdraw'), t('fn_withdraw_q'), t('fn_withdraw'), function () { setTimeout(function () { LV.run(async function () { await rpc('withdraw_building_commission', { p_rate: d.id }); C = {}; return { ok: t('fn_saved') }; }); }, 0); }, 'bad');
    return 'keep';
  };
  A['fin-shares'] = function (d) {
    if (!can('money_rules', 'e')) { toast(t('noperm'), 'bad'); return 'keep'; }
    var b = B(d.id), oo = [['', t('fn_pick')]].concat(D.owners.filter(function (o) { return !o.deleted; }).map(function (o) { return [o.id, nm(o)]; }));
    var rows = [0, 1, 2, 3].map(function (i) { return g2(fsel('so' + i, tf('fn_share_n', { n: i + 1 }), oo, i === 0 && b ? b.ownerId || '' : '') + fi('sp' + i, t('fn_pct') + ' (%)', i === 0 ? '100' : '', 'number', ' min="0" max="100" step="0.01"')); }).join('');
    liveSheet({ title: t('fn_set_shares') + ' · ' + bName(d.id), wide: 1, body: rows + fsel('sf', t('fn_rate_from'), monthOpts(addYm(CM, -12), 25), CM) + '<p class="muted sm">' + t('fn_shares_h') + '</p>' }, async function () {
      var list = []; for (var i = 0; i < 4; i++) { if (v('so' + i)) list.push({ owner_id: v('so' + i), share: +v('sp' + i) }); }
      if (!list.length) return { err: t('fn_need') };
      await rpc('set_owner_shares', { p_building: d.id, p_from: v('sf') + '-01', p_shares: list });
      return { ok: t('fn_saved') };
    });
    return 'keep';
  };
  function bOwners(bid) {
    var b = fB(bid), ids = {}, nms = {}, out = [];
    if (b && b.ownerId) ids[b.ownerId] = 1;
    Object.keys(C).forEach(function (k) { if (k.indexOf('bs|' + bid + '|') === 0 && C[k] && C[k].d) { C[k].d.shares.forEach(function (s) { ids[s.owner_id] = 1; nms[s.owner_id] = s.name; }); C[k].d.months.forEach(function (m) { (m.owners || []).forEach(function (o) { if (o.owner_id) { ids[o.owner_id] = 1; nms[o.owner_id] = o.name; } }); }); } });
    Object.keys(ids).forEach(function (id) { var o = O(id); out.push([id, o ? nm(o) : esc(nms[id] || id.slice(0, 8))]); });
    return out;
  }
  /* One place to start any record. Each row opens the form that already exists for it, with the type chosen. */
  A['fin-new'] = function () {
    var rowN = function (k, ic, title, sub) { return row({ act: 'fin-new-go', v: k }, '<span class="si">' + icon(ic) + '</span>', title, sub || '', ''); };
    var bs = blist(), cur = (S.view.p === 'fbldg' && S.view.id) || (bs.length === 1 ? bs[0].id : S.f.lastb || ''), h = '';
    if (can('payments', 'c')) h += '<div class="list flat">' + row({ act: 'add-payment' }, '<span class="si ok">' + icon('wallet') + '</span>', t('fn_new_rent'), t('fn_new_rent_h'), '') + '</div>';
    if (can('accounting', 'c') && bs.length) {
      h += '<h3 class="fin-sub">' + t('fn_new_b') + '</h3>' + fsel('nb', t('fn_building'), [['', t('fn_pick')]].concat(bs.map(function (b) { return [b.id, nm(b)]; })), cur) + '<div class="list flat">' + rowN('expense', 'wrench', t('k_expense')) + rowN('revenue', 'plus', t('k_revenue'));
      if (can('accounting', 'e')) h += rowN('owner_payout', 'send', t('k_owner_payout')) + rowN('commission_transfer', 'star', t('k_commission_transfer')) + rowN('btransfer', 'wallet', T.lt_title ? t('lt_title') : '') + rowN('other', 'list', t('fn_new_more'), t('fn_new_more_h'));
      h += '</div>';
    }
    if (can('ledger', 'c')) h += '<h3 class="fin-sub">' + t('fn_new_c') + '</h3><div class="list flat">' + rowN('cexp', 'wrench', t('ln_cexp')) + rowN('crev', 'plus', t('ln_crev')) + rowN('ctransfer', 'wallet', t('lt_title')) + rowN('settle', 'check', t('ls_title'), t('ls_sub')) + rowN('manual', 'list', t('lj_manual'), t('ln_manual_h')) + '</div>';
    sheet({ title: t('fn_new'), body: h });
    return 'keep';
  };
  A['fin-new-go'] = function (d) {
    var b = v('nb'), k = d.v;
    if (['expense', 'revenue', 'owner_payout', 'commission_transfer', 'btransfer', 'other'].indexOf(k) >= 0) {
      if (!b) { formErr(t('fn_pick') + ': ' + t('fn_building')); var nb = document.getElementById('f_nb'); if (nb) nb.focus(); return 'keep'; }
      S.f.lastb = b;
      if (k === 'btransfer') return A['lj-transfer']({ b: b });
      return A['fin-add']({ id: b, k: k === 'other' ? 'owner_receipt' : k });
    }
    if (k === 'cexp' || k === 'crev') return A['lj-company']({ ty: k === 'crev' ? 'revenue' : 'expense' });
    if (k === 'ctransfer') return A['lj-transfer']({});
    if (k === 'settle') return A['lj-settle']({});
    return A['lj-manual']();
  };
  A['fin-add'] = function (d) {
    if (!can('accounting', 'c')) { toast(t('noperm'), 'bad'); return 'keep'; }
    // the form lists the kinds of expense and income: read them first when the accounting pages have not been opened yet
    if (!cats().length) { toast(t('fn_loading'), 'info'); readCats().then(function (l) { C.cats = { d: l }; withCur(d.id, function (bc) { return addForm(d, bc); }); }, function (e) { toast(LV.errMsg(e), 'bad'); }); return 'keep'; }
    return withCur(d.id, function (bc) { return addForm(d, bc); });
  };
  function addForm(d, bc) {
    var bid = d.id, b = fB(bid), cs = cats(), adv = can('accounting', 'e');
    var kinds = [], k0 = d.k || 'expense';
    [['kg_daily', ['expense', 'revenue', 'owner_payout', 'commission_transfer']], ['kg_owner', ['owner_receipt', 'owner_adjustment']], ['kg_tenant', ['tenant_recovery', 'tenant_refund', 'tenant_adjustment']], ['kg_open', ['opening_cash', 'opening_owner', 'opening_company', 'opening_debt']]].forEach(function (g) {
      var ks = g[1].filter(function (k) { return k === 'revenue' || k === 'expense' || adv; }); if (!ks.length) return;
      kinds.push(['__g', t(g[0])]); ks.forEach(function (k) { kinds.push([k, t('k_' + k)]); }); kinds.push(['__ge']);
    });
    var leases = D.leases.filter(function (l) { return l.b === bid && l.status !== 'cancelled' && l.status !== 'pending'; }).map(function (l) { var u = U(l.u), x = TN(l.t); return [l.id, (x ? nm(x) : '—') + ' · ' + (u ? esc(u.label) : '')]; });
    var catOpts = function (k) { return cs.filter(function (c) { return c.kind === k && c.active; }).map(function (c) { return [c.code, ar() ? esc(c.name_ar || c.name) : esc(c.name)]; }); };
    var CASHK = 'revenue expense owner_payout owner_receipt commission_transfer tenant_refund tenant_recovery opening_cash';
    var wrap = function (cls, h) { return '<div class="fin-dep" data-k="' + cls + '">' + h + '</div>'; };
    var sm = LV.fin.simple(), one = sm && d.k && d.k !== 'other';
    var body = '<div' + (one ? ' hidden' : '') + '>' + fsel('fk', t('fn_kind'), kinds, k0, ' data-dep="1"') + '</div>' +
      '<div class="notice fin-dep" data-k="opening_cash opening_owner opening_company opening_debt">' + icon('alert') + '<p>' + t('kh_opening') + '</p></div>' +
      g2(fm('fa', t('fn_amount'), '') + fsel('fcur', t('currency'), [['IQD', 'IQD'], ['USD', 'USD']], bc, ' data-dep="1"')) + LV.fin.appr.note('fap') +
      g2(fi('fd', t('fn_date'), TODAY, 'date', ' max="' + TODAY + '"') + wrap('owner_adjustment opening_cash opening_owner opening_company', fsel('fdir', t('fn_dir'), [['1', t('fn_plus')], ['-1', t('fn_minus')]], '1'))) +
      wrap('revenue', fsel('fcr', t('fn_category'), catOpts('revenue'), '')) + wrap('expense', fsel('fce', t('fn_category'), catOpts('expense'), '')) +
      wrap('expense', g2(fsel('fpy', t('fn_payer'), [['owner', t('py_owner')], ['tenant', t('py_tenant')]].concat(can('ledger', 'c') ? [['company', t('py_company')]] : []), 'owner', ' data-dep="1"') +
        fsel('fpd', t('fn_status'), [['1', t('fn_paid_now')], ['0', t('fn_unpaid')]], '1', ' data-dep="1"'))) +
      wrap('owner_payout owner_receipt owner_adjustment opening_owner', fsel('fo', t('fn_owner'), bOwners(bid), b ? b.ownerId : '', ' data-dep="1"') + '<p class="notice" id="fo_due" role="status"></p>') +
      wrap('tenant_refund tenant_adjustment tenant_recovery opening_debt expense', fsel('fl', t('fn_tenant'), [['', t('fn_pick')]].concat(leases), '')) +
      fi('fds', t('fn_desc'), '') + wrap(CASHK, fsel('fm', t('fn_method'), METH.map(function (x) { return [x, t('m_' + x)]; }), 'cash')) + (sm ? '<details class="dt" id="fmore"><summary>' + t('sv_more') + '</summary>' : '') + wrap(CASHK, fi('fr', t('fn_ref'), '')) +
      wrap('revenue expense owner_payout owner_receipt commission_transfer tenant_refund tenant_recovery', fi('fp', t('fn_party'), '')) + fi('fn', t('fn_notes'), '') + (sm ? '</details>' : '') + wrap('revenue expense owner_payout owner_receipt commission_transfer tenant_refund tenant_recovery opening_cash opening_owner opening_company', ffile('fat', t('fn_attach'), 'image/*,application/pdf'));
    liveSheet({ title: (one ? t('k_' + k0) : t('fn_add')) + ' · ' + bName(bid), wide: 1, body: body, dep: function () {
      var k = v('fk'); document.querySelectorAll('#sheet .fin-dep').forEach(function (el) { el.hidden = el.getAttribute('data-k').split(' ').indexOf(k) < 0; });
      // for an expense the tenant is asked only when the tenant bears it
      var fl = document.getElementById('f_fl'), w = fl && fl.closest('.fin-dep'); if (w && k === 'expense') w.hidden = v('fpy') !== 'tenant';
      var fm0 = document.getElementById('f_fm').closest('.fin-dep'); LV.fin.appr.hold(k === 'expense' && LV.fin.appr.needs(num('fa'), v('fcur')), 'fpd', 'fap'); if (k === 'expense' && v('fpd') === '0') fm0.hidden = true; else if (k === 'expense') fm0.hidden = false;
      LV.fin.ownerDue(bid, bc);
    } }, async function (s) {
      var k = v('fk'), amt = num('fa'), day = v('fd'), desc = v('fds');
      if (!(amt > 0)) return { err: t('fn_bad_amt') };
      if (!day || desc.length < 2) return { err: t('fn_need') };
      var doc = null, fl = (s.files.fat || [])[0], meth = CASHK.split(' ').indexOf(k) >= 0 && !(k === 'expense' && v('fpd') === '0') ? v('fm') || 'cash' : null;
      // the expense record has no reference column of its own: the number is kept at the start of its notes
      var note = v('fn') || null; if (k === 'expense' && meth && v('fr')) note = t('fn_ref') + ' ' + v('fr') + (note ? ' · ' + note : '');
      if (fl && k !== 'opening_debt' && k !== 'tenant_adjustment' && k !== 'owner_adjustment') doc = await docId(s, 'fat', bid);
      if (k === 'expense') {
        if (!v('fce') || (v('fpy') === 'tenant' && !v('fl'))) return { err: t('fn_need') };
        if (await LV.twin(s, 'expenses', { building_id: bid, category: v('fce'), amount: amt, currency: v('fcur'), spent_on: day }, ['recorded'])) return { err: t('exp_twin') };
        await rpc('record_expense', { p_building: bid, p_category: v('fce'), p_amount: amt, p_currency: v('fcur'), p_spent_on: day, p_description: desc, p_idempotency_key: s.idem, p_unit: null, p_maintenance: null, p_party: v('fp') || null, p_method: meth, p_notes: note, p_document: doc,
          p_payer: v('fpy') || 'owner', p_lease: v('fpy') === 'tenant' ? v('fl') : null, p_paid: v('fpd') !== '0' });
      } else if (k === 'opening_debt') {
        if (!v('fl')) return { err: t('fn_need') };
        await rpc('add_opening_debt', { p_lease: v('fl'), p_amount: amt, p_month: day.slice(0, 7) + '-01', p_note: desc });
      } else {
        var p = { kind: k, building_id: bid, amount: amt, currency: v('fcur'), occurred_on: day, description: desc, party: v('fp') || null, method: meth, reference: (meth && v('fr')) || null, notes: note, document_id: doc, idempotency_key: s.idem };
        if (k === 'revenue') { if (!v('fcr')) return { err: t('fn_need') }; p.category = v('fcr'); }
        if (/owner/.test(k)) { if (!v('fo')) return { err: t('fn_need') }; p.owner_id = v('fo'); }
        if (/^tenant_/.test(k)) { if (!v('fl')) return { err: t('fn_need') }; p.lease_id = v('fl'); }
        if (['owner_adjustment', 'opening_cash', 'opening_owner', 'opening_company'].indexOf(k) >= 0) p.direction = +v('fdir');
        await rpc('record_finance_entry', { p: p });
      }
      return { ok: t(k === 'expense' && LV.fin.appr.needs(amt, v('fcur')) ? 'ap_saved_wait' : 'fn_saved') };
    });
    return 'keep';
  }
  A['fin-pay'] = function (d) {
    if (!can('accounting', 'e')) { toast(t('noperm'), 'bad'); return 'keep'; }
    liveSheet({ title: t('fn_pay_t'), body: g2(fi('pd', t('fn_paid_on'), TODAY, 'date', ' max="' + TODAY + '"') + fsel('pm', t('fn_method'), METH.map(function (x) { return [x, t('m_' + x)]; }), 'cash')) }, async function () {
      if (!v('pd')) return { err: t('fn_need') };
      await rpc('pay_expense', { p_expense: d.id, p_paid_on: v('pd'), p_method: v('pm') });
      return { ok: t('fn_saved') };
    });
    return 'keep';
  };
  A['fin-void'] = function (d) {
    if (!can('accounting', 'e')) { toast(t('noperm'), 'bad'); return 'keep'; }
    liveSheet({ title: t('fn_void_t'), body: '<p>' + t('fn_void_p') + '</p>' + fi('vr', t('fn_reason'), ''), tone: 'bad', ok: t('fn_void') }, async function () {
      var r = v('vr'); if (r.length < 2) return { err: t('fn_need') };
      if (d.src === 'x') await rpc('reverse_expense', { p_expense: d.id, p_reason: r }); else await rpc('void_finance_entry', { p_entry: d.id, p_reason: r });
      return { ok: t('fn_saved') };
    });
    return 'keep';
  };

  /* ---------- Months: review, close, reopen ---------- */
  function periodsTab() {
    var x = cached('per', function () { return rpc('finance_periods_list', { p_from: addYm(CM, -23) + '-01', p_to: CM + '-01' }); });
    if (!x || x.e) return card('', wait(x));
    var ed = can('accounting', 'e'), adm = ed && can('books_reopen', 'e');
    // months close in order: only the oldest month that is not closed can be closed; only the latest closed month can be reopened
    var notClosed = x.d.filter(function (p) { return p.status !== 'closed'; }), nextClose = notClosed.length ? notClosed[notClosed.length - 1].period : null;
    var closed = x.d.filter(function (p) { return p.status === 'closed'; }), lastClosed = closed.length ? closed[0].period : null;
    var rows = x.d.map(function (p) {
      var a = '';
      if (p.period < CM && ed && p.status === 'open') a += btn('fin-per', 'eye', t('fn_review'), 'ghost sm', p.period, { v: 'review' }) + (p.period === nextClose ? btn('fin-per', 'lock', t('fn_close'), 'pri sm', p.period, { v: 'closed' }) : '');
      if (p.status === 'review' && ed) a += (p.period === nextClose ? btn('fin-per', 'lock', t('fn_close'), 'pri sm', p.period, { v: 'closed' }) : '') + btn('fin-per', 'back', t('fn_reopen'), 'ghost sm', p.period, { v: 'open' });
      if (p.status === 'closed' && adm && p.period === lastClosed && !x.d.some(function (z) { return z.period > p.period && z.status === 'review'; })) a += btn('fin-per', 'back', t('fn_reopen'), 'ghost sm', p.period, { v: 'open' });
      return '<tr><td class="name">' + esc(fmo(p.period)) + '</td><td>' + stBadge(p.status) + '</td><td><small class="muted">' + (p.changed_at ? fd(String(p.changed_at).slice(0, 10)) : '') + (p.note ? ' · ' + esc(p.note) : '') + '</small></td><td class="fin-acts"><div class="ax">' + a + '</div></td></tr>';
    }).join('');
    return card(t('fn_periods'), '<p class="muted sm">' + t('fn_period_h') + '</p><div class="scroll"><table class="tbl"><thead><tr><th>' + t('fn_month') + '</th><th>' + t('fn_status') + '</th><th></th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>');
  }
  A['fin-per'] = function (d) {
    var m = d.id, st = d.v, job = function (reason) { return async function () { var r = await rpc('set_period_status', { p_period: m + '-01', p_status: st, p_reason: reason || null }); C = {}; return { ok: st === 'closed' ? t('fn_closed_ok') : t('fn_saved') + (r && r.statements ? ' (' + r.statements + ')' : '') }; }; };
    if (st === 'open') { liveSheet({ title: t('fn_reopen') + ' · ' + fmo(m), body: '<p>' + t('fn_reopen_h') + '</p>' + fi('pr', t('fn_reason'), '') }, async function () { var r = v('pr'); if (r.length < 2) return { err: t('fn_need') }; return job(r)(); }); return 'keep'; }
    if (st === 'closed') { ask(t('fn_close') + ' · ' + fmo(m), tf('fn_close_q', { m: fmo(m) }), t('fn_close'), function () { setTimeout(function () { LV.run(job(null)); }, 0); }); return 'keep'; }
    LV.run(job(null)); return 'keep';
  };

  /* ---------- Categories (administrator) ---------- */
  function catsTab() {
    var cs = cats(), x = C.cats || old('cats'); if (!x || x.e) return card('', wait(x));
    var part = function (k) { return cs.filter(function (c) { return c.kind === k; }).map(function (c) { return row({ act: 'fin-cat', id: c.id }, '', esc(ar() ? c.name_ar || c.name : c.name), (k === 'expense' ? (c.in_commission ? t('fn_in_comm') : '—') : (c.in_commission ? t('fn_in_comm').split('(')[0] : '—')), c.active ? '' : '<span class="bd mute">' + t('fn_voided') + '</span>'); }).join(''); };
    return card(t('fn_cat_rev'), part('revenue'), btn('fin-cat', 'plus', t('fn_cat_add'), 'ghost sm', '', { k: 'revenue' })) + card(t('fn_cat_exp'), part('expense'), btn('fin-cat', 'plus', t('fn_cat_add'), 'ghost sm', '', { k: 'expense' }));
  }
  A['fin-cat'] = function (d) {
    if (!can('money_rules', 'e')) { toast(t('noperm'), 'bad'); return 'keep'; }
    var c = d.id ? (LV.fcats || []).find(function (z) { return z.id === d.id; }) : null;
    liveSheet({ title: c ? esc(c.name) : t('fn_cat_add'), body: (c ? '' : fi('cc', t('fn_code'), '', 'text', ' dir="ltr" autocapitalize="off"')) + g2(fi('cn', t('fn_name_en'), c ? c.name : '') + fi('ca', t('fn_name_ar'), c ? c.name_ar : '')) +
      fck('ci', t('fn_in_comm'), c ? c.in_commission : true) + fck('cx', t('fn_active'), c ? c.active : true) }, async function () {
      await rpc('save_finance_category', { p_id: c ? c.id : null, p_kind: c ? c.kind : d.k, p_code: c ? c.code : v('cc'), p_name: v('cn'), p_name_ar: v('ca') || null, p_in_commission: !!v('ci'), p_active: !!v('cx') });
      return { ok: t('fn_saved') };
    });
    return 'keep';
  };

  /* ---------- Owner: my accounts ---------- */
  function pOfin() {
    var o = myOwner(); if (!o) return deny();
    var f = range(), x = cached('os|' + o.id + '|' + f.from + '|' + f.to, function () { return rpc('owner_statement', { p_owner: o.id, p_from: f.from + '-01', p_to: ymLast(f.to) }); });
    var h = ph(t('n_ofin'), fmo(f.from) + (f.from !== f.to ? ' – ' + fmo(f.to) : ''), x && x.d ? btn('fin-export', 'file', t('fn_xlsx'), 'ghost', '', { f: 'xlsx', r: 'own' }) + btn('fin-export', 'file', t('fn_pdf'), 'ghost', '', { f: 'pdf', r: 'own' }) : '');
    h += rangeBar();
    if (!x || x.e) return h + card('', wait(x));
    if (!x.d.buildings.length) return h + card('', empty(t('fn_none'), 'receipt'));
    x.d.buildings.forEach(function (b) {
      var cur = b.currency, ms = b.months, last = ms[ms.length - 1], paid = ms.reduce(function (s, m) { return s + (n(m.paid_out) || 0); }, 0);
      h += card(esc(ar() ? b.name_ar || b.name : b.name), '<div class="minis">' + mini(t('fn_odue'), fc(last.closing, cur)) + mini(t('fn_ototal_paid'), fc(paid, cur)) + mini(t('fn_pct'), last.pct == null ? '—' : n(last.pct) + '%') + '</div>' +
        '<div class="scroll"><table class="tbl"><thead><tr><th>' + t('fn_month') + '</th><th>' + t('fn_collected') + '</th><th>' + t('fn_other') + '</th><th>' + t('fn_expenses') + '</th><th>' + t('fn_commission') + '</th><th>' + t('fn_owners') + '</th><th>' + t('fn_part') + '</th><th>' + t('fn_paid_out') + '</th><th>' + t('fn_closing') + '</th></tr></thead><tbody>' +
        ms.map(function (m) { return '<tr><td class="name">' + esc(fmo(m.period)) + ' ' + (m.status !== 'open' ? stBadge(m.status) : '') + '</td><td>' + fc(m.collected, cur) + '</td><td>' + fc(m.other_revenue, cur) + '</td><td>' + fc(m.expenses, cur) + '</td><td>' + fc(m.commission, cur) + '</td><td>' + fc(m.owners_part, cur) + '</td><td>' + fc(m.part, cur) + '</td><td>' + fc(m.paid_out, cur) + '</td><td><b>' + fc(m.closing, cur) + '</b></td></tr>'; }).join('') +
        '</tbody></table></div>', link('fbldg', b.building_id, t('fn_open_file')));
    });
    // the owner's own account in the journal: the server returns only this owner's lines
    var j = cached('ol|' + o.id + '|' + f.from + '|' + f.to, function () { return rpc('owner_ledger', { p_owner: o.id, p_from: f.from + '-01', p_to: ymLast(f.to) }); });
    if (!j || j.e) return h + card(t('fn_ojournal'), wait(j));
    if (!j.d.accounts.length) h += card(t('fn_ojournal'), empty(t('fn_none'), 'receipt'));
    j.d.accounts.forEach(function (a) {
      h += card(t('fn_ojournal') + ' · ' + a.currency, '<p class="muted sm">' + t('fn_ojournal_h') + '</p><div class="scroll"><table class="tbl fin-oj"><thead><tr><th>' + t('fn_date') + '</th><th>' + t('fn_journal_no') + '</th><th>' + t('fn_building') + '</th><th>' + t('fn_desc') + '</th><th>' + t('fn_part') + '</th><th>' + t('fn_paid_out') + '</th><th>' + t('fn_running') + '</th></tr></thead><tbody>' +
        '<tr class="head"><td colspan="6">' + t('fn_opening') + '</td><td>' + fc(a.opening, a.currency) + '</td></tr>' +
        a.rows.map(function (r) { return '<tr><td class="oj-d">' + fd(r.date) + '</td><td class="oj-no" dir="ltr"><small>' + esc(r.no) + '</small></td><td class="oj-b">' + esc(ar() ? r.building_ar || r.building : r.building) + '</td><td class="name oj-t">' + esc(jdesc(r.description)) + '</td><td class="oj-a" data-l="' + esc(t('fn_part')) + '">' + (n(r.credit) ? fc(r.credit, a.currency) : '') + '</td><td class="oj-a oj-out" data-l="' + esc(t('fn_paid_out')) + '">' + (n(r.debit) ? fc(r.debit, a.currency) : '') + '</td><td class="oj-r" data-l="' + esc(t('fn_running')) + '"><b>' + fc(r.balance, a.currency) + '</b></td></tr>'; }).join('') +
        '<tr class="total"><td colspan="6">' + t('fn_closing') + '</td><td>' + fc(a.closing, a.currency) + '</td></tr></tbody></table></div>');
    });
    return h;
  }

  /* ---------- Reports: one table model shown on screen and exported as CSV, Excel or PDF ---------- */
  function reportsTab() {
    var rf = S.f.frep || (S.f.frep = { ty: 'co', b: '', o: '', l: '' }), f = range();
    var bo = [['', t('fn_all_b')]].concat(blist().map(function (b) { return [b.id, nm(b)]; }));
    var oo = [['', t('fn_pick')]].concat(D.owners.filter(function (o) { return !o.deleted; }).map(function (o) { return [o.id, nm(o)]; }));
    var lo = [['', t('fn_pick')]].concat(D.leases.filter(function (l) { return l.status !== 'cancelled'; }).map(function (l) { var x = TN(l.t), u = U(l.u); return [l.id, (x ? nm(x) : '—') + ' · ' + (u ? unitName(u) : '')]; }));
    var known = [['rg_daily', ['cb', 'jb', 'jr', 'open', 'docs', 'rec']], ['rg_bld', ['co', 'bm', 'by', 'own', 'ten', 'arr', 'aging', 'sched', 'com', 'exp', 'cash']], ['rg_fin', ['is', 'bs', 'cfs', 'tb', 'gl', 'ap']]], have = ['co', 'bm', 'by', 'own', 'ten', 'com', 'arr', 'exp', 'cash'].concat(LV.fin.repTypes).filter(function (k) { return LV.fin.repOk(k) && (!LV.fin.simple() || k === rf.ty || ['cb', 'open', 'docs', 'co', 'bm', 'by', 'own', 'ten', 'arr', 'com', 'exp', 'cash', 'sched'].indexOf(k) >= 0); }); // the server refuses the others for this person; they are not offered
    var types = '<label class="fl inline"><span>' + t('fn_rtype') + '</span><select data-frep="ty">' + known.map(function (g) { return '<optgroup label="' + esc(t(g[0])) + '">' + g[1].filter(function (k) { return have.indexOf(k) >= 0; }).map(function (k) { return '<option value="' + k + '"' + (k === rf.ty ? ' selected' : '') + '>' + t('r_' + k) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select></label>';
    var sel = function (key, opts, label) { return '<label class="fl inline"><span>' + label + '</span>' + (opts.length > 6 || 'blo'.indexOf(key) >= 0 ? pickW : String)('<select data-frep="' + key + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === rf[key] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>') + '</label>'; };
    var h = rangeBar() + '<div class="tb fin-rq">' + (LV.fin.simple() ? '' : types); // the simple view chooses the report from its list
    if (['bm', 'by', 'arr', 'cash', 'co', 'com', 'exp'].concat(LV.fin.repBld).indexOf(rf.ty) >= 0) h += sel('b', bo, t('fn_building'));
    if (LV.fin.repFilters) h += LV.fin.repFilters(rf, sel, lo);
    if (rf.ty === 'own') h += sel('o', oo, t('fn_owner'));
    if (rf.ty === 'ten') h += sel('l', lo, t('fn_tenant'));
    h += '</div>';
    var rep = buildReport(rf, f);
    if (!rep) return h + card('', '<p class="muted">' + t('fn_pick') + '</p>');
    if ('wait' in rep) return h + card('', wait(rep.wait));
    rep.key = rep.key || { co: 'company-totals', bm: 'building-month', by: 'building-months', own: 'owner-statement', ten: 'tenant-statement', com: 'commission', arr: 'arrears', exp: 'expenses', cash: 'cash-flow' }[rf.ty] || rf.ty;
    // totals added up here are exact to the cent, on the screen and in the file (0.1 + 0.2 is not 0.30000000000000004)
    rep.rows.forEach(function (r) { rep.cols.forEach(function (c, i) { if (c.m && typeof r.c[i] === 'number') r.c[i] = Math.round(r.c[i] * 100) / 100; }); });
    LV.frep = rep;
    h += card(esc(rep.title), '<p class="muted sm">' + esc(rep.sub) + '</p><div class="chips">' + btn('fin-export', 'file', t('fn_csv'), 'ghost sm', '', { f: 'csv' }) + btn('fin-export', 'file', t('fn_xlsx'), 'ghost sm', '', { f: 'xlsx' }) + btn('fin-export', 'file', t('fn_pdf'), 'ghost sm', '', { f: 'pdf' }) + (rep.acts || '') + '</div>' + (rep.note || '') + repTable(rep));
    return h;
  }
  document.addEventListener('change', function (e) { var k = e.target.getAttribute && e.target.getAttribute('data-frep'); if (!k) return; (S.f.frep = S.f.frep || {})[k] = e.target.value; render(); });
  function repTable(rep) {
    return '<div class="scroll"><table class="tbl fin-rep"><thead><tr>' + rep.cols.map(function (c) { return '<th>' + esc(c.h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rep.rows.map(function (r) { return '<tr class="' + (r.total ? 'total' : r.head ? 'head' : r.void ? 'void' : '') + '">' + r.c.map(function (v, i) { var c = rep.cols[i], tx = c.m ? (r.head && v == null ? '' : fc(v, r.cur || c.cur || rep.cur)) : esc(v == null ? '' : v); return '<td' + (i === 0 ? ' class="name"' : '') + '>' + (i === 0 && r.go && !rep.printing ? '<button class="lk"' + attr(r.go) + '>' + tx + '</button>' : tx) + '</td>'; }).join('') + '</tr>'; }).join('') + (rep.rows.length ? '' : '<tr class="none"><td class="name" colspan="' + rep.cols.length + '">' + t('fn_none') + '</td></tr>') + '</tbody></table></div>';
  }
  function col(h, m, cur) { return { h: h, m: !!m, cur: cur }; }
  function bLabel(b) { return ar() ? b.name_ar || b.name : b.name; }
  function totalRow(rows, cols, label) { var r = { total: 1, c: cols.map(function (c, i) { return i === 0 ? label : c.m ? rows.reduce(function (s, x) { return s + (n(x.c[i]) || 0); }, 0) : ''; }) }; return r; }
  function buildReport(rf, f) {
    var from = f.from + '-01', to = ymLast(f.to), per = fmo(f.from) + (f.from !== f.to ? ' – ' + fmo(f.to) : ''), cur = S.cur, x, rows;
    var co = function () { return cached('co|' + f.from + '|' + f.to + '|' + cur, function () { return rpc('company_finance', { p_from: from, p_to: to, p_currency: cur }); }); };
    var base = function (title, sub, cols, rws, c) { return { title: title, sub: sub, cols: cols, rows: rws, cur: c || cur }; };
    if (rf.ty === 'co' || rf.ty === 'com' || rf.ty === 'exp') {
      x = co(); if (!x || x.e) return { wait: x };
      var bs = x.d.buildings.filter(function (b) { return !rf.b || b.building_id === rf.b; });
      if (rf.ty === 'co') {
        var cols = [col(t('fn_building')), col(t('fn_charged'), 1), col(t('fn_collected'), 1), col(t('fn_colpct')), col(t('fn_other'), 1), col(t('fn_expenses'), 1), col(t('fn_commission'), 1), col(t('fn_owners'), 1), col(t('fn_paid_owners'), 1), col(t('fn_debts'), 1), col(t('fn_due_owner'), 1)];
        rows = bs.map(function (b) { var s = function (k) { return b.months.reduce(function (z, m) { return z + (n(m[k]) || 0); }, 0); }, l = b.months[b.months.length - 1]; return { c: [bLabel(b), s('charged'), s('collected'), pctTxt(s('collected'), s('charged')), s('other_revenue'), s('expenses'), s('commission'), s('owners_part'), s('paid_to_owners'), n(l.debts_end), n(l.closing_owners)] }; });
        rows.push(totalRow(rows, cols, t('fn_total')));
        return base(t('r_co'), per + ' · ' + tf('fn_cur_note', { c: cur }), cols, rows);
      }
      if (rf.ty === 'com') {
        var cc = [col(t('fn_building')), col(t('fn_month')), col(t('fn_rate')), col(t('fn_basis_t')), col(t('fn_base'), 1), col(t('fn_commission'), 1), col(t('fn_status'))];
        rows = []; bs.forEach(function (b) { b.months.forEach(function (m) { rows.push({ c: [bLabel(b), fmo(m.period), m.rate ? n(m.rate.percent) + '%' : '—', m.rate ? t('b_' + m.rate.basis) : t('fn_no_rate').split(':')[0], n(m.commission_base), n(m.commission), t('st_' + m.status)] }); }); });
        rows.push(totalRow(rows, cc, t('fn_total')));
        return base(t('r_com'), per + ' · ' + tf('fn_cur_note', { c: cur }), cc, rows);
      }
      var ce = [col(t('fn_building')), col(t('fn_category')), col(t('fn_amount'), 1)], agg = {};
      rows = []; bs.forEach(function (b) { var a = {}; b.months.forEach(function (m) { Object.keys(m.expenses_by_category || {}).forEach(function (k) { a[k] = (a[k] || 0) + n(m.expenses_by_category[k]); }); }); Object.keys(a).sort().forEach(function (k) { rows.push({ c: [bLabel(b), catName(k).replace(/&amp;/g, '&'), a[k]] }); agg[k] = (agg[k] || 0) + a[k]; }); });
      rows.push(totalRow(rows, ce, t('fn_total')));
      return base(t('r_exp'), per + ' · ' + tf('fn_cur_note', { c: cur }), ce, rows);
    }
    if (rf.ty === 'bm' || rf.ty === 'by') {
      if (!rf.b) return null;
      x = cached('bs|' + rf.b + '|' + f.from + '|' + f.to, function () { return rpc('building_statements', { p_building: rf.b, p_from: from, p_to: to }); });
      if (!x || x.e) return { wait: x };
      var d = x.d, bc = d.currency;
      if (rf.ty === 'by') {
        var cy = [col(t('fn_month')), col(t('fn_charged'), 1), col(t('fn_collected'), 1), col(t('fn_other'), 1), col(t('fn_expenses'), 1), col(t('fn_rate')), col(t('fn_commission'), 1), col(t('fn_owners'), 1), col(t('fn_paid_owners'), 1), col(t('fn_debts'), 1), col(t('fn_cash_close'), 1), col(t('fn_status'))];
        rows = d.months.map(function (m) { return { c: [fmo(m.period), n(m.charged), n(m.collected), n(m.other_revenue), n(m.expenses), m.rate ? n(m.rate.percent) + '% ' + t('b_' + m.rate.basis) : '—', n(m.commission), n(m.owners_part), n(m.paid_to_owners), n(m.debts_end), n(m.closing_cash), t('st_' + m.status)] }; });
        var tr = totalRow(rows, cy, t('fn_total')); [9, 10].forEach(function (i) { tr.c[i] = rows.length ? rows[rows.length - 1].c[i] : 0; }); rows.push(tr);
        return base(t('r_by') + ' · ' + bLabel(d), per + ' · ' + bc, cy, rows, bc);
      }
      var m = d.months[d.months.length - 1], cm = [col(t('fn_desc')), col(t('fn_amount'), 1), col(t('fn_notes'))];
      rows = [[t('fn_charged'), m.charged], [t('fn_paid_in'), m.paid_in], [t('fn_reversed'), -n(m.paid_reversed)], [t('fn_refunds'), -n(m.refunds)], [t('fn_collected'), m.collected, pctTxt(n(m.collected), n(m.charged))],
        [t('fn_waivers'), m.waivers], [t('fn_other'), m.other_revenue], [t('fn_expenses'), m.expenses], [t('fn_eligible'), m.expenses_eligible],
        [t('fn_base'), m.commission_base, m.rate ? n(m.rate.percent) + '% · ' + t('b_' + m.rate.basis) : t('fn_no_rate')], [t('fn_commission'), m.commission], [t('fn_owners'), m.owners_part],
        [t('fn_paid_owners'), m.paid_to_owners], [t('fn_cash_close'), m.closing_cash], [t('fn_company_bal'), m.closing_company], [t('fn_due_owner'), m.closing_owners], [t('fn_debts'), m.debts_end], [t('fn_credit'), m.credit_end], [t('fn_unrec'), m.unreconciled]]
        .map(function (z) { return { c: [z[0], n(z[1]), z[2] || ''] }; });
      (m.owners || []).forEach(function (o) { rows.push({ c: [t('fn_owner') + ': ' + (arNm(o.name) || '') + (o.pct != null ? ' (' + n(o.pct) + '%)' : ''), n(o.closing), t('fn_part') + ' ' + plain(o.part, bc) + ' · ' + t('fn_paid_out') + ' ' + plain(o.paid_out, bc)] }); });
      return base(t('r_bm') + ' · ' + bLabel(d) + ' · ' + fmo(m.period), t('st_' + m.status) + (m.frozen ? ' · ' + tf('fn_frozen', { v: m.version }) : '') + (m.manual_opening ? ' · ' + t('fn_manual') : '') + ' · ' + bc, cm, rows, bc);
    }
    if (rf.ty === 'own') {
      if (!rf.o) return null;
      x = cached('os|' + rf.o + '|' + f.from + '|' + f.to, function () { return rpc('owner_statement', { p_owner: rf.o, p_from: from, p_to: to }); });
      if (!x || x.e) return { wait: x };
      return ownerReport(x.d, per);
    }
    if (rf.ty === 'ten') {
      if (!rf.l) return null;
      x = cached('la|' + rf.l, function () { return LV.rpcAll('lease_account', { p_lease: rf.l }); });
      if (!x || x.e) return { wait: x };
      var lc = x.d.length ? x.d[0].currency : 'USD', ct = [col(t('fn_date')), col(t('fn_kind')), col(t('fn_desc')), col(t('fn_debit'), 1), col(t('fn_credit2'), 1), col(t('fn_running'), 1)];
      rows = x.d.filter(function (r) { return r.day >= from && r.day <= to; }).map(function (r) { return { c: [r.day, tenKind(r.kind), r.description || '', n(r.debit), n(r.credit), n(r.balance)] }; });
      var l = L(rf.l), tn = l ? TN(l.t) : null;
      return base(t('r_ten') + ' · ' + (tn ? (ar() ? tn.ar || tn.en : tn.en) : ''), per + ' · ' + lc, ct, rows, lc);
    }
    if (rf.ty === 'arr') {
      x = cached('arr|' + rf.b, function () { return LV.rpcAll('arrears_report', { p_building: rf.b || null }); });
      if (!x || x.e) return { wait: x };
      var ca = [col(t('fn_tenant')), col(t('fn_building')), col(t('fn_unit')), col(t('fn_debt'), 1), col(t('currency')), col(t('fn_months_n')), col(t('fn_oldest')), col(t('fn_days')), col(t('fn_last_pay'))];
      rows = x.d.map(function (a) { return { cur: a.currency, c: [ar() ? a.tenant_ar || a.tenant : a.tenant, arNm(a.building), a.unit, n(a.debt), a.currency, a.months, a.oldest_due, a.days_late, a.last_payment || '—'] }; });
      return base(t('r_arr'), fd(TODAY), ca, rows, '');
    }
    if (rf.ty === 'cash') {
      x = cached('cash|' + f.from + '|' + f.to + '|' + rf.b, function () { return rpc('cash_flow', { p_from: from, p_to: to, p_building: rf.b || null }); });
      if (!x || x.e) return { wait: x };
      var cf = [col(t('fn_building')), col(t('currency')), col(t('fn_date')), col(t('fn_kind')), col(t('fn_desc')), col(t('fn_in'), 1), col(t('fn_out'), 1)];
      rows = [];
      x.d.buildings.forEach(function (b) {
        rows.push({ cur: b.currency, c: [bLabel(b), b.currency, '', t('fn_cash_open'), '', n(b.opening_cash), null] });
        b.rows.forEach(function (r) { rows.push({ cur: b.currency, c: [bLabel(b), b.currency, r.day, tenKind(r.kind), /^[a-z_0-9]+$/.test(r.description || '') ? plainTxt(catName(r.description)) : jdesc(r.description), n(r.in) || null, n(r.out) || null] }); });
        rows.push({ cur: b.currency, total: 1, c: [bLabel(b), b.currency, '', t('fn_cash_close'), '', n(b.closing_cash), null] });
      });
      return base(t('r_cash'), per, cf, rows, '');
    }
    return LV.fin.buildExt ? LV.fin.buildExt(rf, f) : null;
  }
  function tenKind(k) { var base0 = k.replace(/_void$/, ''); var s = T['k_' + base0] ? t('k_' + base0) : base0 === 'rent' ? (ar() ? 'إيجار' : 'Rent') : base0 === 'payment' ? (ar() ? 'دفعة' : 'Payment') : base0 === 'payment_reversal' ? (ar() ? 'إلغاء دفعة' : 'Payment reversed') : base0 === 'expense_reversal' ? (ar() ? 'إلغاء مصروف' : 'Expense reversed') : base0; return /_void$/.test(k) ? s + ' (' + t('fn_voided') + ')' : s; }
  function ownerReport(d, per) {
    var co = [col(t('fn_building')), col(t('currency')), col(t('fn_month')), col(t('fn_collected'), 1), col(t('fn_expenses'), 1), col(t('fn_commission'), 1), col(t('fn_owners'), 1), col(t('fn_pct')), col(t('fn_part'), 1), col(t('fn_paid_out'), 1), col(t('fn_received'), 1), col(t('fn_closing'), 1)], rows = [];
    d.buildings.forEach(function (b) { b.months.forEach(function (m) { rows.push({ cur: b.currency, c: [bLabel(b), b.currency, fmo(m.period), n(m.collected), n(m.expenses), n(m.commission), n(m.owners_part), m.pct == null ? '—' : n(m.pct) + '%', n(m.part), n(m.paid_out), n(m.received), n(m.closing)] }); }); });
    var curs = d.buildings.map(function (b) { return b.currency; }).filter(function (c, i, a) { return a.indexOf(c) === i; });
    return { title: t('r_own') + ' · ' + (ar() ? d.name_ar || d.name : d.name), sub: per, cols: co, rows: rows, cur: curs.length === 1 ? curs[0] : '' };
  }
  A['fin-export'] = function (d) {
    if (pend) { toast(t('fn_loading'), 'info'); return 'keep'; }
    var rep = LV.frep;
    if (d.r === 'own') { var o = myOwner(), f = range(), x = o && C['os|' + o.id + '|' + f.from + '|' + f.to]; if (!x || !x.d) return 'keep'; rep = ownerReport(x.d, fmo(f.from) + ' – ' + fmo(f.to)); rep.key = 'owner-statement'; }
    if (!rep) return 'keep';
    if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) { toast(t('fn_export_native'), 'info'); return 'keep'; }
    // every export gets a report number from the server and is written to the audit log first
    rpc('log_report_export', { p_kind: rep.key || 'report', p_title: rep.title, p_filters: { sub: rep.sub, format: d.f } }).then(function (x) {
      rep.number = x.number; rep.company = x.company;
      try {
        if (d.f === 'csv') save(new Blob(['\ufeff' + toCsv(rep)], { type: 'text/csv;charset=utf-8' }), fileName(rep, 'csv'));
        else if (d.f === 'xlsx') save(toXlsx(rep), fileName(rep, 'xlsx'));
        else printRep(rep);
      } catch (e) { toast(String(e && e.message || e), 'bad'); }
    }, function (e) { toast(LV.errMsg(e), 'bad'); });
    return 'keep';
  };
  function headLines(rep) {
    return [rep.company ? t('fn_company') + ': ' + rep.company : null, rep.title, rep.sub, rep.number ? t('fn_rep_no') + ': ' + rep.number : null, tf('fn_generated', { d: TODAY })].filter(function (x) { return x; });
  }
  function signLabels() { return [t('fn_prepared'), t('fn_checked'), t('fn_approved')]; }
  LV.finExport = { toCsv: toCsv, toXlsx: toXlsx, crc32: crc32 };
  /* ASCII file names: some systems refuse or rename non-Latin download names */
  function fileName(rep, ext) { return 'thiqa-' + (rep.key || 'report') + '-' + TODAY + '.' + ext; }
  function cellText(v, c) { if (v == null) return ''; if (c.m) return typeof v === 'number' ? v : ''; return String(v); }
  function toCsv(rep) {
    var q = function (s) { s = String(s == null ? '' : s); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    var lines = headLines(rep).map(q).concat(['', rep.cols.map(function (c) { return q(c.h + (c.m && rep.cur ? ' (' + rep.cur + ')' : '')); }).join(',')]);
    rep.rows.forEach(function (r) { lines.push(r.c.map(function (v, i) { var c = rep.cols[i]; return q(c.m ? (v == null ? '' : String(v)) : cellText(v, c)); }).join(',')); });
    lines.push(''); signLabels().forEach(function (l) { lines.push(q(l + ': ') + ',' + q(t('fn_sign') + ': ')); });
    return lines.join('\r\n');
  }
  function save(blob, name) {
    if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) { toast(t('fn_export_native'), 'info'); return; }
    var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1500);
  }
  /* Minimal .xlsx writer: stored ZIP, inline strings, one right-to-left sheet in Arabic */
  var CRCT = (function () { var tb = []; for (var k = 0; k < 256; k++) { var c = k; for (var j = 0; j < 8; j++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; tb[k] = c >>> 0; } return tb; })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRCT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zipStore(files) {
    var enc = new TextEncoder(), parts = [], cd = [], off = 0;
    files.forEach(function (f) {
      var nb = enc.encode(f.name), dta = enc.encode(f.text), crc = crc32(dta), h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true); h.setUint32(18, dta.length, true); h.setUint32(22, dta.length, true); h.setUint16(26, nb.length, true);
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, dta.length, true); c.setUint32(24, dta.length, true); c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
      parts.push(new Uint8Array(h.buffer), nb, dta); cd.push(new Uint8Array(c.buffer), nb); off += 30 + nb.length + dta.length;
    });
    var cdl = cd.reduce(function (s, x) { return s + x.length; }, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cdl, true); e.setUint32(16, off, true);
    return new Blob(parts.concat(cd, [new Uint8Array(e.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function xe(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); }
  function colName(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function toXlsx(rep) {
    var rtl = ar(), r = 0, rowsXml = '';
    var addRow = function (cells, style) { r++; rowsXml += '<row r="' + r + '">' + cells.map(function (v, i) { var ref = colName(i) + r; if (v == null || v === '') return ''; if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '" s="' + (style === 1 ? 1 : (v % 1 ? 3 : 2)) + '"><v>' + v + '</v></c>'; return '<c r="' + ref + '" t="inlineStr"' + (style ? ' s="1"' : '') + '><is><t xml:space="preserve">' + xe(v) + '</t></is></c>'; }).join('') + '</row>'; };
    headLines(rep).forEach(function (l, i) { addRow([l], i < 2 ? 1 : 0); }); r++;
    addRow(rep.cols.map(function (c) { return c.h + (c.m && rep.cur ? ' (' + rep.cur + ')' : ''); }), 1);
    rep.rows.forEach(function (row0) { addRow(row0.c.map(function (v, i) { var c = rep.cols[i]; return c.m ? (v == null ? '' : Number(v)) : (v == null ? '' : String(v)); }), row0.total || row0.head ? 1 : 0); });
    r++; signLabels().forEach(function (l) { addRow([l + ': ', t('fn_sign') + ': '], 1); });
    var cols = '<cols>' + rep.cols.map(function (c, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + (i === 0 ? 30 : c.m ? 16 : 18) + '" customWidth="1"/>'; }).join('') + '</cols>';
    var NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', RNS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PNS = 'http://schemas.openxmlformats.org/package/2006/relationships', X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
    var sheetName = xe((ar() ? 'تقرير' : 'Report'));
    return zipStore([
      { name: '[Content_Types].xml', text: X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
      { name: '_rels/.rels', text: X + '<Relationships xmlns="' + PNS + '"><Relationship Id="rId1" Type="' + RNS + '/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { name: 'xl/workbook.xml', text: X + '<workbook xmlns="' + NS + '" xmlns:r="' + RNS + '"><sheets><sheet name="' + sheetName + '" sheetId="1" r:id="rId1"/></sheets></workbook>' },
      { name: 'xl/_rels/workbook.xml.rels', text: X + '<Relationships xmlns="' + PNS + '"><Relationship Id="rId1" Type="' + RNS + '/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="' + RNS + '/styles" Target="styles.xml"/></Relationships>' },
      { name: 'xl/styles.xml', text: X + '<styleSheet xmlns="' + NS + '"><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' },
      { name: 'xl/worksheets/sheet1.xml', text: X + '<worksheet xmlns="' + NS + '"><sheetViews><sheetView workbookViewId="0"' + (rtl ? ' rightToLeft="1"' : '') + '/></sheetViews>' + cols + '<sheetData>' + rowsXml + '</sheetData></worksheet>' }
    ]);
  }
  function printRep(rep) {
    rep.printing = 1;
    printHtml('<div class="ph1">' + logo() + '<div><b>' + esc(rep.company || 'Thiqa') + '</b><small>Thiqa · ' + esc(t('fn_rep_no')) + ' <bdi dir="ltr">' + esc(rep.number || '—') + '</bdi></small></div></div>' +
      '<h1>' + esc(rep.title) + '</h1><p>' + esc(rep.sub) + '</p><p class="pm">' + esc(tf('fn_generated', { d: TODAY })) + '</p>' + repTable(rep) +
      '<table class="psign"><tr>' + signLabels().map(function (l) { return '<td><b>' + esc(l) + '</b><br><br>' + (ar() ? 'الاسم' : 'Name') + ': ____________<br><br>' + esc(t('fn_sign')) + ': ____________</td>'; }).join('') + '</tr></table>');
    delete rep.printing;
  }
  function printHtml(html) {
    var el = document.getElementById('fprint'); if (!el) { el = document.createElement('div'); el.id = 'fprint'; document.body.appendChild(el); }
    el.setAttribute('dir', ar() ? 'rtl' : 'ltr'); el.setAttribute('lang', S.lang); el.innerHTML = html;
    document.body.classList.add('printing');
    var done = function () { document.body.classList.remove('printing'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) { toast(t('fn_export_native'), 'info'); done(); return; }
    setTimeout(function () { window.print(); setTimeout(done, 500); }, 50);
  }

  /* ---------- Building page: a link to its financial file ---------- */
  var pBuilding0 = PAGES.building;
  if (pBuilding0) PAGES.building = window.pBuilding = function () {
    var h = pBuilding0(), b = B(S.view.id); if (!b || !(can('accounting') || (role() === 'owner' && ownsB(b.id)))) return h;
    var lk = '<section class="card fin-link">' + row({ act: 'open', p: 'fbldg', id: b.id }, '<span class="si gold">' + icon('receipt') + '</span>', t('fn_file'), t('fn_open_file')) + '</section>', i = h.indexOf('<section');
    return i >= 0 ? h.slice(0, i) + lk + h.slice(i) : h + lk;
  };

  PAGES.finance = window.pFinance = pFinance; PAGES.fbldg = window.pFbldg = pFbldg; PAGES.ofin = window.pOfin = pOfin;
  /* Shared with js/ledger.js (the double-entry screens) */
  LV.fin = { docId: docId, rpc: rpc, cached: cached, wait: wait, fc: fc, plain: plain, n: n, range: range, rangeBar: rangeBar, ymLast: ymLast, okYm: okYm, addYm: addYm,
    liveSheet: liveSheet, repTable: repTable, col: col, totalRow: totalRow, bLabel: bLabel, catName: catName, stBadge: stBadge, line: line, monthOpts: monthOpts,
    METH: METH, withCur: withCur, blist: blist, fB: fB, words: words, latin: latin, fmo: fmo, monthPick: monthPick, sumMonths: sumMonths, reportsTab: reportsTab, periodsTab: periodsTab, clear: function () { C = {}; }, loadCats: async function () { var r = await sb.from('finance_categories').select('*').order('kind').order('code'); if (r.error) throw r.error; LV.fcats = r.data; }, tabs: [], pages: {}, errs: [], coa: null, jdesc: jdesc, arNm: arNm, printHtml: printHtml, signLabels: signLabels, plainTxt: plainTxt, repTypes: [], repBld: [], repOk: function () { return true; }, repFilters: null, buildExt: null };

  /* ---------- Styles ---------- */
  var css = document.createElement('style');
  css.textContent = '.tb.fin-range{flex-direction:row;flex-wrap:wrap;align-items:flex-end}.fin-range .fl.inline{flex:0 1 170px;margin:0}.fin-range .chips{flex:1 1 260px}.tb.fin-rq{flex-direction:row;flex-wrap:wrap;align-items:flex-end}.fin-rq .fl.inline{flex:0 1 240px;margin:0}.fin-rq .sch{flex:1 1 240px}.fin-range select{min-height:44px}.vtop{justify-content:flex-end;margin-bottom:4px}' +
    '.fin-line{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--line)}.fin-line span{display:flex;flex-direction:column;gap:2px}.fin-line small{color:var(--mute);font-size:12.5px;line-height:1.5}' +
    '.fin-line span{flex:1;min-width:0}.fin-line small{overflow-wrap:anywhere}.fin-line b{white-space:nowrap}.fin-line.strong{background:var(--soft);margin:0 -14px;padding:10px 14px}.fin-head{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}.fin-sub{font-size:14px;color:var(--mute);margin:0 0 6px}' +
    '.list+.fin-sub{margin-top:18px}.fin-subs{margin:-4px 0 14px}.fin-months{margin-bottom:12px;flex-wrap:wrap}.tbl tr.void td{color:var(--mute);text-decoration:line-through}.tbl tr.void td.fin-acts,.tbl tr.void td:nth-child(6){text-decoration:none}.tbl td small{display:block}.tbl td.fin-acts .ax{display:flex;gap:6px;justify-content:flex-end}.fin-dep[hidden]{display:none!important}' +
    '.tbl tr.total td{font-weight:700;background:var(--soft)}.col{background:none;border:0;cursor:pointer}.notice.warn{border-color:var(--warn)}.fin-stats .stat small{font-weight:400;color:var(--mute)}' +
    '#fprint{display:none}@media print{body.printing>*:not(#fprint){display:none!important}body.printing #fprint{display:block;font-family:inherit;color:#000}#fprint table{width:100%;border-collapse:collapse;font-size:11px}#fprint th,#fprint td{border:1px solid #999;padding:4px 6px;text-align:start}#fprint h1{font-size:18px}#fprint .pm{color:#555;font-size:11px}#fprint .ph1{display:flex;align-items:center;gap:10px;border-bottom:2px solid #000;padding-bottom:8px}#fprint .ph1 .logo{width:36px;height:36px;display:inline-block}#fprint .ph1 small{display:block;color:#555}#fprint tr.total td,#fprint tr.head td{font-weight:700;background:#eee}#fprint table.psign{margin-top:28px;border:0}#fprint table.psign td{border:0;width:33%;vertical-align:top;font-size:12px}}' +
    '.fin-words{color:var(--mute);font-size:12.5px;line-height:1.6;display:block;min-height:1.2em}' +
    '.tbl tr.head td{font-weight:700;background:var(--soft);color:var(--ink)}';
  document.head.appendChild(css);
})();
