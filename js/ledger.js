/* Thiqa double-entry ledger screens (live app only; loaded after finance.js).
   Journal, chart of accounts, cash counts and the financial statements. Every figure comes from the server functions of
   migration 20261227000100_ledger.sql. The browser never computes a balance and never writes a journal line: manual and
   company entries go through post_manual_journal / record_company_transaction, which check balance, accounts and permissions. */
(function () {
  'use strict';
  var LV = window.LIVE; if (!LV || !LV.sb || !LV.fin) return;
  var F = LV.fin, rpc = F.rpc, cached = F.cached, wait = F.wait, fc = F.fc, n = F.n, col = F.col;

  var LT = {
    mod_ledger: ['Company books (double entry)', 'دفاتر الشركة (القيد المزدوج)'], modh_ledger: ['Journal, chart of accounts, trial balance, balance sheet, cash counts', 'القيود ودليل الحسابات وميزان المراجعة والميزانية والجرد'],
    tpl_chief: ['Chief accountant', 'رئيس الحسابات'],
    lt_title: ['Move between cash and Mastercard / transfer', 'نقل بين الكاش والماستر كارد / تحويل'], lt_from: ['From', 'من'], lt_to: ['To', 'إلى'], lt_h: ['The money stays with the same party; only its place changes. It is not income and not an expense.', 'المال يبقى لنفس الجهة ويتغير مكانه فقط. ليس إيرادًا ولا مصروفًا.'],
    lt_same: ['Choose two different accounts.', 'اختر حسابين مختلفين.'], lt_low: ['This account holds {n} only.', 'هذا الحساب يحتوي على {n} فقط.'],
    ls_title: ['Pay or collect an open item', 'تسديد أو تحصيل مستحق'], ls_sub: ['Recorded earlier as not paid yet; can be paid in parts', 'سُجِّل سابقًا كغير مدفوع، ويمكن تسديده على دفعات'], ls_item: ['Item', 'المستحق'], ls_none: ['Nothing is open.', 'لا توجد مستحقات مفتوحة.'],
    ls_owe: ['Thiqa owes', 'على ثقة'], ls_owed: ['Owed to Thiqa', 'لثقة'], ls_open: ['still open {n}', 'المتبقي {n}'], ls_over: ['More than what is still open.', 'أكثر من المبلغ المتبقي.'], ls_whole: ['A building cost is paid in full.', 'مصروف البناية يُسدَّد كاملا.'],
    ln_cexp: ['Thiqa expense', 'مصروف على ثقة'], ln_crev: ['Thiqa revenue', 'إيراد لثقة'], ln_manual_h: ['For the accountant: debit and credit lines, opening balances', 'للمحاسب: أسطر مدين ودائن، والأرصدة الافتتاحية'], ln_box: ['Where is the money?', 'أين المال؟'], ln_line: ['Add a line', 'إضافة سطر'],
    lv_print: ['Print voucher', 'طباعة السند'], lv_receipt: ['Receipt voucher', 'سند قبض'], lv_payment: ['Payment voucher', 'سند صرف'], lv_transfer: ['Transfer voucher', 'سند تحويل'], lv_journal: ['Journal voucher', 'سند قيد'],
    lv_from: ['Received from', 'استلمنا من'], lv_to: ['Paid to', 'صُرف إلى'], lv_party: ['Party', 'الجهة'], lv_no: ['Voucher / entry no.', 'رقم السند والقيد'], lv_words: ['Amount in words', 'المبلغ كتابة'], lv_for: ['For', 'وذلك عن'], lv_entry: ['Entry in the books', 'القيد المحاسبي'],
    lv_receiver: ['Received by', 'المستلم'], lv_accountant: ['Accountant', 'المحاسب'], lv_manager: ['Manager', 'المدير'], lv_payer: ['Paid by', 'الدافع'], lv_settles: ['Payment of entry', 'تسديد القيد'], lv_void: ['CANCELLED: reversed by {n}', 'ملغى: عُكس بالقيد {n}'],
    jk_transfer: ['Transfer', 'تحويل'], jk_company_settlement: ['Open item paid', 'تسديد مستحق'], coa_search: ['Search by code or name', 'بحث بالرمز أو الاسم'],
    r_cb: ['Cash and Mastercard / transfer book', 'دفتر الكاش والماستر كارد / تحويل'], r_jb: ['General journal (debit and credit)', 'دفتر اليومية العامة'], r_open: ['Thiqa: amounts owed and to collect', 'مستحقات ثقة: ما عليها وما لها'], r_docs: ['Supporting documents', 'المستندات المؤيدة'], r_rec: ['Cash and Mastercard / transfer count', 'مطابقة الكاش والماستر كارد / تحويل'],
    rp_total0: ['Original', 'الأصل'], rp_age: ['Days', 'الأيام'], rp_side: ['Side', 'الجهة'], rp_hand: ['Typed by hand on this account', 'مُدخل يدويًا على هذا الحساب'], rp_in_book: ['Balance of the account', 'رصيد الحساب'], rp_doc: ['Document', 'المستند'], rp_doc_yes: ['Attached', 'مرفق'], rp_doc_no: ['Missing', 'غير مرفق'], rp_doc_n: ['{a} of {b} money movements have a document', '{a} من أصل {b} حركة مالية معها مستند'],
    rp_docs_all: ['All money movements', 'كل الحركات المالية'], rp_docs_miss: ['Without a document only', 'بدون مستند فقط'], rp_show: ['Show', 'عرض'], rp_ref: ['Reference', 'رقم المرجع'],
    lj_journal: ['Journal', 'القيود'], lj_more: ['Show more', 'عرض المزيد'], lj_latest: ['latest {n}', 'آخر {n}'],
    rp_act: ['By activity', 'حسب النشاط'], rp_operating: ['Operating activities', 'الأنشطة التشغيلية'], rp_investing: ['Investing activities', 'الأنشطة الاستثمارية'], rp_financing: ['Financing activities', 'الأنشطة التمويلية'],
    rp_tcredit: ['Tenant credit', 'رصيد دائن للمستأجر'], rp_netbal: ['Net', 'الصافي'], lj_coa: ['Chart of accounts', 'دليل الحسابات'], lj_recon: ['Cash count', 'الجرد والمطابقة'],
lj_attach: ['Add the document', 'إضافة المستند'], lj_attach_h: ['Invoice or receipt, as a photo or a PDF. Once added it is kept with the record and cannot be replaced.', 'فاتورة أو وصل، صورة أو PDF. بعد الإضافة يُحفظ مع السجل ولا يمكن استبداله.'], lj_attach_n: ['Choose a file first.', 'اختر ملفًا أولا.'],
    lj_no: ['Entry no.', 'رقم القيد'], lj_kind: ['Type', 'النوع'], lj_total: ['Amount', 'المبلغ'], lj_posted: ['Posted', 'مرحّل'], lj_reversed: ['Reversed', 'معكوس'],
    lj_rev_of: ['Reverses {n}', 'يعكس {n}'], lj_rev_by: ['Reversed by {n}', 'عُكس بالقيد {n}'], lj_all_kinds: ['All types', 'كل الأنواع'], lj_search: ['Search number, description, building', 'بحث بالرقم أو الوصف أو البناية'],
    lj_manual: ['Manual entry', 'قيد يدوي'], lj_company: ['Company revenue / expense', 'إيراد / مصروف الشركة'], lj_lines: ['Lines', 'الأسطر'], lj_account: ['Account', 'الحساب'],
    lj_debit: ['Debit', 'مدين'], lj_credit: ['Credit', 'دائن'], lj_fund: ['Money of', 'أموال'], fund_company: ['Thiqa', 'ثقة'], fund_trust: ['Owners (held in trust)', 'المالكين (أمانة)'],
    lj_memo: ['Line note', 'ملاحظة السطر'], lj_source: ['Created by', 'المصدر'], lj_open_src: ['Open the building file', 'فتح الملف المالي للبناية'],
    lj_reverse: ['Reverse entry', 'عكس القيد'], lj_reverse_h: ['A mirror entry is posted today. The original stays in the books, marked reversed.', 'يُرحَّل قيد معاكس بتاريخ اليوم. يبقى القيد الأصلي في الدفاتر ومعلَّمًا كمعكوس.'],
    lj_manual_h: ['Manual entries move Thiqa\'s own accounts only. Owners\' money, rent and commission are posted by the operations themselves.', 'القيود اليدوية تحرّك حسابات ثقة فقط. أموال المالكين والإيجار والعمولة تُرحَّل من العمليات نفسها.'],
    lj_diff: ['Debits {d} · Credits {c}', 'المدين {d} · الدائن {c}'], lj_unbal: ['Debits and credits must be equal.', 'يجب أن يتساوى المدين والدائن.'],
    lj_type: ['Revenue or expense', 'إيراد أو مصروف'], lj_rev: ['Revenue', 'إيراد'], lj_exp: ['Expense', 'مصروف'], lj_paid: ['Paid / received now', 'مدفوع / مستلم الآن'], lj_accrued: ['Not yet (owed)', 'لم يُدفع بعد (مستحق)'],
    lj_bal: ['Balance', 'الرصيد'], lj_type_h: ['Type', 'النوع'], lj_sub_add: ['Add sub-account', 'إضافة حساب فرعي'], lj_parent: ['Main account', 'الحساب الرئيسي'], lj_edit: ['Edit account', 'تعديل الحساب'],
    lj_engine: ['Moved by the app only', 'يتحرك من التطبيق فقط'], lj_header: ['Group', 'مجموعة'], lj_coa_h: ['Balances in {c} up to today. Tap an account to see its ledger.', 'الأرصدة بعملة {c} حتى اليوم. اضغط على الحساب لعرض دفتر الأستاذ.'],
    at_asset: ['Asset', 'أصل'], at_liability: ['Liability', 'التزام'], at_equity: ['Equity', 'حقوق ملكية'], at_revenue: ['Revenue', 'إيراد'], at_expense: ['Expense', 'مصروف'],
    lr_month: ['Month', 'الشهر'], lr_book: ['In the books', 'حسب الدفاتر'], lr_counted: ['Counted', 'المعدود فعليًا'], lr_diff: ['Difference', 'الفرق'], lr_count: ['Count', 'جرد'],
    lr_accept: ['Accept difference', 'اعتماد الفرق'], lr_accept_h: ['The difference stays visible in the count; the books are not changed. Write why it is accepted.', 'يبقى الفرق ظاهرًا في الجرد ولا تتغير الدفاتر. اكتب سبب الاعتماد.'],
    lr_st_matched: ['Matches', 'مطابق'], lr_st_difference: ['Difference', 'يوجد فرق'], lr_st_approved: ['Accepted', 'معتمد'], lr_none: ['Not counted', 'لم يُجرد'],
    lr_h: ['At the end of the month count the cash, look up the balance of the Mastercard / transfer account, and write both here. A difference stops the month from closing until it is fixed or the administrator accepts it with a reason.', 'في نهاية الشهر عد الكاش الموجود، وراجع رصيد الماستر كارد / تحويل، واكتب المبلغين هنا. أي فرق يمنع إغلاق الشهر حتى يُصحَّح أو يعتمده المدير مع ذكر السبب.'],
    lr_check: ['Books and statements', 'الدفاتر والكشوف'], lr_check_ok: ['The journal agrees with every building statement for this month.', 'القيود مطابقة لكشف كل بناية في هذا الشهر.'],
    lr_check_bad: ['Differences found between the journal and the statements:', 'توجد فروق بين القيود والكشوف:'], lr_pending: ['{n} receipts wait for review in this month.', '{n} إيصالات بانتظار المراجعة في هذا الشهر.'],
    lr_ledger: ['journal', 'القيود'], lr_stmt: ['statement', 'الكشف'],
    r_tb: ['Trial balance', 'ميزان المراجعة'], r_is: ['Income statement', 'قائمة الدخل'], r_bs: ['Balance sheet', 'الميزانية العمومية'], r_cfs: ['Cash flow statement', 'قائمة التدفقات النقدية'],
    r_aging: ['Receivables aging', 'أعمار ذمم المستأجرين'], r_ap: ['Payables', 'الذمم الدائنة'], r_gl: ['General ledger', 'دفتر الأستاذ العام'], r_jr: ['Transaction history', 'سجل الحركات'], r_sched: ['Lease payment schedule', 'جدول دفعات العقد'],
    rp_opening: ['Opening balance', 'الرصيد الافتتاحي'], rp_closing: ['Closing balance', 'الرصيد الختامي'], rp_cdebit: ['Closing debit', 'رصيد مدين'], rp_ccredit: ['Closing credit', 'رصيد دائن'],
    rp_balanced: ['Balanced: debits equal credits.', 'متوازن: المدين يساوي الدائن.'], rp_unbalanced: ['Not balanced. Report this to the administrator.', 'غير متوازن. أبلغ المدير.'],
    rp_rev: ['Revenue', 'الإيرادات'], rp_exp: ['Expenses', 'المصروفات'], rp_net: ['Net profit', 'صافي الربح'], rp_tot_rev: ['Total revenue', 'مجموع الإيرادات'], rp_tot_exp: ['Total expenses', 'مجموع المصروفات'],
    rp_owners_inc: ['Building money for its owners (not Thiqa revenue)', 'أموال البناية لمالكيها (ليست إيرادًا لثقة)'],
    rp_co: ['Thiqa (company)', 'ثقة (الشركة)'], rp_trust: ['Owners\' money held by Thiqa', 'أموال المالكين لدى ثقة'], rp_assets: ['Assets', 'الأصول'], rp_liab: ['Liabilities', 'الالتزامات'], rp_eq: ['Equity', 'حقوق الملكية'],
    rp_profit_prior: ['Profit of earlier years', 'أرباح السنوات السابقة'], rp_profit_year: ['Profit this year', 'ربح هذه السنة'], rp_le: ['Liabilities and equity', 'الالتزامات وحقوق الملكية'],
    rp_bs_ok: ['Both balance: assets = liabilities + equity for Thiqa, and owners\' money held = what is owed for it. Commission held in owners\' money matches Thiqa\'s receivable.', 'كلاهما متوازن: أصول ثقة = التزاماتها + حقوق الملكية، وأموال المالكين المحتفظ بها = ما هو مستحق عليها. العمولة المحتجزة في أموال المالكين تطابق ذمة ثقة.'],
    rp_bs_bad: ['The balance sheet does not balance. Report this to the administrator.', 'الميزانية غير متوازنة. أبلغ المدير.'], rp_at: ['At {d}', 'في {d}'],
    rp_in: ['In', 'داخل'], rp_out: ['Out', 'خارج'], rp_net_change: ['Net change', 'صافي التغير'], rp_not_late: ['Not late', 'غير متأخر'], rp_over90: ['Over 90 days', 'أكثر من 90 يومًا'],
    rp_grace: ['Grace days', 'أيام السماح'], rp_recov: ['Costs to repay', 'تكاليف مستردة'], rp_unpaid: ['Unpaid building expenses', 'مصاريف بنايات غير مدفوعة'],
    rp_pick_acc: ['Account', 'الحساب'], rp_period: ['Period', 'الفترة'], rp_months: ['Months', 'الأشهر'], rp_due: ['Due date', 'تاريخ الاستحقاق'], rp_late_after: ['Late after', 'متأخر بعد'],
    rp_paid: ['Paid', 'المدفوع'], rp_open: ['Remaining', 'المتبقي'], rp_billing: ['Billing', 'دورة الفوترة'], rp_cycle: ['Every {n} months', 'كل {n} أشهر'], rp_monthly: ['Monthly', 'شهري'], rp_yearly: ['Yearly', 'سنوي'],
    sc_paid: ['Paid', 'مدفوع'], sc_partial: ['Partly paid', 'مدفوع جزئيًا'], sc_due: ['Due', 'مستحق'], sc_late: ['Late', 'متأخر'], sc_upcoming: ['Upcoming', 'قادم'], sc_not_billed: ['Not billed', 'غير مفوتر'],
    rp_set_billing: ['Billing and grace', 'الفوترة وأيام السماح'], rp_billing_h: ['The billing cycle can be chosen only before the first rent falls due. Grace days can change any time.', 'دورة الفوترة تُختار قبل أول استحقاق فقط. أيام السماح يمكن تغييرها في أي وقت.'],
    jk_rent_due: ['Rent due', 'استحقاق إيجار'], jk_payment: ['Rent received', 'تحصيل إيجار'], jk_month_close: ['Month end: commission and owners\' shares', 'إقفال الشهر: العمولة وحصص المالكين'],
    jk_manual: ['Manual entry', 'قيد يدوي'], jk_company_revenue: ['Thiqa revenue', 'إيراد ثقة'], jk_company_expense: ['Thiqa expense', 'مصروف ثقة'], jk_reversal: ['reversal', 'عكس'],
    ck_cash: ['money', 'المال'], ck_unpaid_expenses: ['unpaid expenses', 'المصاريف غير المدفوعة'], ck_recoverable: ['costs to recover', 'التكاليف المستردة'], ck_receivable_vs_uncollected: ['tenant receivables', 'ذمم المستأجرين'],
    ck_owners_and_commission: ['owners and commission', 'المالكون والعمولة'], ck_opening_difference: ['opening balances', 'الأرصدة الافتتاحية'], ck_owner: ['owner balance', 'رصيد المالك'],
    ck_tenant_balances: ['tenant balances', 'أرصدة المستأجرين'], ck_not_posted: ['records not posted', 'سجلات غير مرحّلة']
  };
  Object.keys(LT).forEach(function (k) { T[k] = LT[k]; });
  if (!MODS.some(function (m) { return m[0] === 'ledger'; })) MODS.push(['ledger', 'vec']);
  TPL.tpl_chief = 'buildings:v payments:vec tenants:v reports:v accounting:vec ledger:vec';

  var KJ = ['rent_due', 'payment', 'expense', 'revenue', 'owner_payout', 'owner_receipt', 'commission_transfer', 'tenant_refund', 'tenant_adjustment', 'tenant_recovery', 'owner_adjustment',
    'opening_cash', 'opening_owner', 'opening_company', 'opening_debt', 'month_close', 'manual', 'company_revenue', 'company_expense', 'transfer', 'company_settlement'];
  F.errs.push(['this entry already has a document', 'This record already has its document.', 'هذا السجل له مستند محفوظ.'], ['this file supports a posted record', 'This file is kept with its record and cannot be deleted.', 'هذا الملف محفوظ مع سجله ولا يمكن حذفه.']);
  F.errs.push(['this account holds less', T.lt_low[0].replace('{n}', '{d}'), T.lt_low[1].replace('{n}', '{d}')], ['choose two different accounts', T.lt_same[0], T.lt_same[1]], ['the amount is more than what is still open', T.ls_over[0] + ' {d}', T.ls_over[1] + ' {d}'],
    ['choose an unpaid company item', 'Choose an open item.', 'اختر مستحقًا مفتوحًا.'], ['choose a date from the item', 'Choose a date from the item\'s date up to today.', 'اختر تاريخًا من تاريخ المستحق حتى اليوم.'], ['choose a cash or bank account', 'Choose cash or Mastercard / transfer.', 'اختر الكاش أو الماستر كارد / تحويل.'],
    ['use the building\'s currency', 'Use the building\'s currency.', 'استخدم عملة البناية.'], ['reverse the payments of this item first', 'Reverse the payments of this item first.', 'اعكس دفعات هذا المستحق أولا.']);
  var jdesc = F.jdesc, arNm = F.arNm;
  function jk(k, ev) { var s = T['jk_' + k] ? t('jk_' + k) : T['k_' + k] ? t('k_' + k) : k; return ev === 'reversal' ? s + ' (' + t('jk_reversal') + ')' : s; }
  function aname(a) { return esc(ar() ? a.name_ar || a.name : a.name); }
  function cur() { return S.cur === 'USD' ? 'USD' : 'IQD'; }
  function ledgerAll() { return can('ledger'); }
  // the chart is kept between cache clears (every save clears the cache), so the entry forms open at once
  var lastCoa = null;
  function coa() { var x = cached('coa|' + cur(), function () { return rpc('chart_of_accounts', { p_currency: cur() }).then(function (d) { lastCoa = F.coa = d; return d; }); }); return x && x.d ? x : lastCoa ? { d: lastCoa } : x; }

  /* ---------- Tabs on the accounts page ---------- */
  F.tabs.push(function (tabs) {
    tabs.push(['journal', t('lj_journal')]);
    if (ledgerAll()) tabs.push(['coa', t('lj_coa')]);
    if (ledgerAll() || can('accounting', 'e')) tabs.push(['recon', t('lj_recon')]);
  });

  /* ---------- Journal ---------- */
  F.pages.journal = function () {
    var f = F.range(), jf = S.f.jrn || (S.f.jrn = { b: '', k: '', q: '' });
    // staff limited to some buildings see one building's journal at a time
    if (!ledgerAll() && !jf.b && F.blist().length) jf.b = F.blist()[0].id;
    var bo = (ledgerAll() ? [['', t('fn_all_b')]] : []).concat(F.blist().map(function (b) { return [b.id, nm(b)]; }));
    var ko = [['', t('lj_all_kinds')]].concat(KJ.map(function (k) { return [k, jk(k)]; }));
    var sel = function (key, opts, label) { return '<label class="fl inline"><span>' + label + '</span>' + (key === 'b' ? pickW : String)('<select data-jrn="' + key + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === jf[key] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>') + '</label>'; };
    var acts = '';
    var h = F.rangeBar() + '<div class="tb fin-rq">' + sel('b', bo, t('fn_building')) + sel('k', ko, t('lj_kind')) +
      '<label class="sch">' + icon('search') + '<input type="search" data-jrnq value="' + esc(jf.q) + '" placeholder="' + esc(t('lj_search')) + '" aria-label="' + esc(t('lj_search')) + '">' + clrB() + '</label></div>';
    var jn = jf.n || 300, key = 'jl|' + f.from + '|' + f.to + '|' + jf.b + '|' + jf.k + '|' + jf.q + '|' + jn;
    var x = cached(key, function () { return jpages({ p_from: f.from + '-01', p_to: F.ymLast(f.to), p_building: jf.b || null, p_kind: jf.k || null, p_q: jf.q || null }, jn); });
    if (!x || x.e) return h + card(t('lj_journal'), wait(x), acts);
    var more = x.d.length > jn, shown = x.d.slice(0, jn);
    var rows = shown.map(function (e) {
      return '<tr class="' + (e.status === 'reversed' ? 'void' : '') + '"><td>' + fd(e.date) + '</td><td dir="ltr"><button class="lk"' + attr({ act: 'lj-entry', id: e.id }) + '>' + esc(e.no) + '</button></td><td>' + esc(jk(e.kind, e.event)) + '</td><td class="name">' + esc(jdesc(e.description)) +
        (e.reverses ? '<small class="muted">' + esc(tf('lj_rev_of', { n: e.reverses })) + '</small>' : '') + (e.reversed_by ? '<small class="muted">' + esc(tf('lj_rev_by', { n: e.reversed_by })) + '</small>' : '') + '</td><td>' + esc(arNm(e.building) || t('fund_company')) + '</td><td>' + fc(e.total, e.currency) + '</td><td>' +
        (e.status === 'reversed' ? '<span class="bd mute">' + t('lj_reversed') + '</span>' : '<span class="bd ok">' + t('lj_posted') + '</span>') + '</td></tr>';
    }).join('');
    if (more) acts += btn('lj-more', 'more', t('lj_more'), 'ghost sm');
    return h + card(t('lj_journal') + ' (' + (more ? tf('lj_latest', { n: jn }) : shown.length) + ')', shown.length ? '<div class="scroll"><table class="tbl fin-jr"><thead><tr><th>' + t('fn_date') + '</th><th>' + t('lj_no') + '</th><th>' + t('lj_kind') + '</th><th>' + t('fn_desc') + '</th><th>' + t('fn_building') + '</th><th>' + t('lj_total') + '</th><th>' + t('fn_status') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : empty(t('fn_none'), 'list'), acts);
  };
  document.addEventListener('change', function (e) { var k = e.target.getAttribute && e.target.getAttribute('data-jrn'); if (!k) return; (S.f.jrn = S.f.jrn || {})[k] = e.target.value; render(); });
  document.addEventListener('input', function (e) {
    if (!(e.target.hasAttribute && e.target.hasAttribute('data-jrnq'))) return;
    (S.f.jrn = S.f.jrn || {}).q = e.target.value; clearTimeout(window._jrq);
    window._jrq = setTimeout(function () { var p = e.target.selectionStart; render(); var el = document.querySelector('[data-jrnq]'); if (el) { el.focus(); try { el.setSelectionRange(p, p); } catch (z) {} } }, 300);
  });

  /* One entry with its lines (drill-down target from the journal, the general ledger and the reports) */
  /* Journal entries in pages of 500 (the server's page size), up to `upto` + 1 rows so the screen knows if there are more. upto = Infinity reads them all. */
  function jpages(args, upto) {
    return (async function () {
      var out = [];
      for (;;) {
        var size = Math.min(500, upto + 1 - out.length), pg = await rpc('journal_list', Object.assign({}, args, { p_limit: size, p_offset: out.length }));
        out = out.concat(pg || []);
        if (!pg || pg.length < size || out.length > upto) return out;
      }
    })();
  }
  F.jpages = jpages;
  A['lj-more'] = function () { var jf = S.f.jrn || (S.f.jrn = {}); jf.n = (jf.n || 300) + 300; render(); };
  var lastEntry = null;
  A['lj-entry'] = function (d) {
    sheet({ title: t(F.simple() ? 'sv_entry' : 'lj_journal'), wide: 1, body: '<p class="muted">' + t('fn_loading') + '</p>' });
    rpc('journal_voucher', { p_id: d.id }).then(function (e) {
      if (!SH) return;
      lastEntry = e; var td = 0, tc = 0, vc = e.voucher;
      var lines = e.lines.map(function (l) { td += n(l.debit); tc += n(l.credit); return '<tr><td dir="ltr">' + esc(l.code) + '</td><td class="name">' + esc(ar() ? l.account_ar || l.account : l.account) + (l.owner || l.tenant || l.memo ? '<small class="muted">' + esc([arNm(l.owner), arNm(l.tenant), l.memo].filter(Boolean).join(' · ')) + '</small>' : '') + '</td><td>' + t('fund_' + l.fund) + '</td><td>' + (n(l.debit) ? fc(l.debit, e.currency) : '') + '</td><td>' + (n(l.credit) ? fc(l.credit, e.currency) : '') + '</td></tr>'; }).join('');
      var canRev = e.status === 'posted' && !e.reverses_id && (can('ledger', 'e') ? ['manual', 'company', 'transfer'].indexOf(e.source_type) >= 0 : e.source_type === 'transfer' && !!e.building_id && can('accounting', 'e'));
      var body = kv([[t('lj_no'), '<bdi dir="ltr">' + esc(e.entry_no) + '</bdi>'], [t('fn_date'), fd(e.entry_date)], [t('lj_kind'), esc(jk(e.kind, e.event))], [t('fn_status'), e.status === 'reversed' ? t('lj_reversed') : t('lj_posted')],
          [t('fn_building'), esc(arNm(e.building) || t('fund_company'))], [t('fn_tenant'), e.tenant ? esc(arNm(e.tenant)) + (e.unit ? ' · ' + esc(e.unit) : '') : null], [t('fn_by'), esc(e.by || '—')], vc.party ? [t('lv_party'), esc(arNm(vc.party))] : null, vc.reference ? [t('fn_ref'), '<bdi>' + esc(vc.reference) + '</bdi>'] : null, vc.settles_no ? [t('lv_settles'), '<bdi dir="ltr">' + esc(vc.settles_no) + '</bdi>'] : null,
          e.reverses_no ? [t('lj_reversed'), esc(tf('lj_rev_of', { n: e.reverses_no }))] : null, e.reversed_by_no ? [t('lj_reversed'), esc(tf('lj_rev_by', { n: e.reversed_by_no }))] : null,
          e.reversal_reason ? [t('fn_reason'), esc(e.reversal_reason)] : null, e.source_currency && e.source_currency !== e.currency ? [t('currency'), esc(e.source_currency) + ' ' + esc(e.source_amount) + ' @ ' + esc(e.fx_rate)] : null]) +
        '<p>' + esc(jdesc(e.description)) + '</p>' + (F.simple() ? '<details class="dt"><summary>' + t('sv_lines') + '</summary>' : '') + '<div class="scroll"><table class="tbl"><thead><tr><th>#</th><th>' + t('lj_account') + '</th><th>' + t('lj_fund') + '</th><th>' + t('lj_debit') + '</th><th>' + t('lj_credit') + '</th></tr></thead><tbody>' + lines +
        '<tr class="total"><td></td><td>' + t('fn_total') + '</td><td></td><td>' + fc(td, e.currency) + '</td><td>' + fc(tc, e.currency) + '</td></tr></tbody></table></div>' + (F.simple() ? '</details>' : '') +
        '<div class="chips">' + F.fixBtns(e) + btn('lj-print', 'file', t('lv_print') + ': ' + t('lv_' + vc.type), 'pri sm') + (e.document_id ? btn('view-doc', 'file', t('fn_attach'), 'ghost sm', e.document_id) : canAtt(e) ? btn('lj-attach', 'upload', t('lj_attach'), 'ghost sm', e.id, { b: ownDoc(e) ? '' : e.building_id }) : '') + (e.building_id && can('accounting') ? btn('lj-src', 'receipt', t('lj_open_src'), 'ghost sm', e.building_id) : '') + (canRev ? btn('lj-reverse', 'back', t('lj_reverse'), 'ghost sm', e.id) : '') + '</div><div id="ctrail"></div>';
      document.querySelector('#sheet .sh_b').innerHTML = body; F.trail(e);
    }, function (er) { if (SH) document.querySelector('#sheet .sh_b').innerHTML = '<p class="err" role="alert">' + esc(LV.errMsg(er)) + '</p>'; });
    return 'keep';
  };
  /* A supporting document found later. Company records keep it with the company; building records with the building. */
  function ownDoc(e) { return !e.building_id || e.source_type === 'company' || e.source_type === 'manual'; }
  function canAtt(e) { return ownDoc(e) ? can('ledger', 'c') : can('accounting', 'c'); }
  A['lj-attach'] = function (d) {
    F.liveSheet({ title: t('lj_attach'), body: '<p class="muted sm">' + t('lj_attach_h') + '</p>' + ffile('tat', t('fn_attach')) }, async function (s) {
      var doc = await F.docId(s, 'tat', d.b || null); if (!doc) return { err: t('lj_attach_n') };
      await rpc('attach_journal_document', { p_entry: d.id, p_document: doc }); return { ok: t('fn_saved') };
    });
    return 'keep';
  };
  /* Voucher on paper: the entry number is the voucher number, so the paper and the books always point at each other. Every print is numbered and logged by the server. */
  A['lj-print'] = function () {
    var e = lastEntry; if (!e) return 'keep'; var x = e.voucher, ty = x.type, c = e.currency, cash = { 1101: 1, 1102: 1, 1103: 1, 1151: 1, 1152: 1, 1153: 1 };
    if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) { toast(t('fn_export_native'), 'info'); return 'keep'; }
    rpc('log_report_export', { p_kind: 'voucher-' + ty, p_title: t('lv_' + ty) + ' ' + e.entry_no, p_filters: { entry: e.entry_no, format: 'print' } }).then(function (lg0) {
      var an = function (l) { return esc(ar() ? l.account_ar || l.account : l.account); }, ln = function (k, val) { return val ? '<tr><th>' + t(k) + '</th><td>' + val + '</td></tr>' : ''; };
      var side = function (k) { return e.lines.filter(function (l) { return cash[l.code.split('-')[0]] && n(l[k]); }).map(an).join('، '); };
      var sg = { receipt: ['lv_payer', 'lv_accountant', 'lv_manager'], payment: ['lv_receiver', 'lv_accountant', 'lv_manager'] }[ty];
      F.printHtml('<div class="ph1">' + logo() + '<div><b>' + esc(x.company || lg0.company || '') + '</b><small>Thiqa · ' + esc(t('fn_rep_no')) + ' <bdi dir="ltr">' + esc(lg0.number) + '</bdi></small></div></div>' +
        '<h1 class="vt">' + t('lv_' + ty) + '</h1><p class="vh"><span>' + t('lv_no') + ': <b dir="ltr">' + esc(e.entry_no) + '</b></span><span>' + t('fn_date') + ': <b>' + fd(e.entry_date) + '</b></span></p>' +
        (e.status === 'reversed' ? '<p class="vx">' + esc(tf('lv_void', { n: e.reversed_by_no })) + '</p>' : '') +
        '<table class="vk">' + ln(ty === 'receipt' ? 'lv_from' : ty === 'payment' ? 'lv_to' : 'lv_party', ty === 'transfer' && !x.party ? '' : esc(arNm(x.party) || (ty === 'journal' ? '' : '____________________'))) +
        (ty === 'transfer' ? ln('lt_from', side('credit')) + ln('lt_to', side('debit')) : '') +
        ln('fn_amount', '<b>' + fc(x.amount, c) + '</b>') + ln('lv_words', esc(F.words(x.amount, c))) + ln('lv_for', esc(jdesc(e.description))) + ln('fn_building', e.building ? esc(arNm(e.building)) + (e.unit ? ' · ' + esc(e.unit) : '') : '') +
        ln('fn_method', x.method && T['m_' + x.method] ? t('m_' + x.method) : '') + ln('fn_ref', x.reference ? esc(x.reference) : '') + ln('lv_settles', x.settles_no ? '<bdi dir="ltr">' + esc(x.settles_no) + '</bdi>' : '') + '</table>' +
        '<h2>' + t('lv_entry') + '</h2><table><thead><tr><th>' + t('lj_account') + '</th><th>' + t('lj_fund') + '</th><th>' + t('lj_debit') + '</th><th>' + t('lj_credit') + '</th></tr></thead><tbody>' +
        e.lines.map(function (l) { return '<tr><td>' + esc(l.code) + ' · ' + an(l) + '</td><td>' + t('fund_' + l.fund) + '</td><td>' + (n(l.debit) ? fc(l.debit, c) : '') + '</td><td>' + (n(l.credit) ? fc(l.credit, c) : '') + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<table class="psign"><tr>' + (sg ? sg.map(t) : F.signLabels()).map(function (l) { return '<td><b>' + esc(l) + '</b><br><br>' + (ar() ? 'الاسم' : 'Name') + ': ____________<br><br>' + t('fn_sign') + ': ____________</td>'; }).join('') + '</tr></table>');
    }, function (er) { toast(LV.errMsg(er), 'bad'); });
    return 'keep';
  };
  A['lj-src'] = function (d) { closeSheet(); return A.open({ p: 'fbldg', id: d.id }); };
  A['lj-reverse'] = function (d) {
    F.liveSheet({ title: t('lj_reverse'), tone: 'bad', ok: t('lj_reverse'), body: '<p>' + t('lj_reverse_h') + '</p>' + fi('jr', t('fn_reason'), '') }, async function () {
      var r = v('jr'); if (r.length < 2) return { err: t('fn_need') };
      await rpc('reverse_journal', { p_entry: d.id, p_reason: r });
      return { ok: t('fn_saved') };
    });
    return 'keep';
  };

  /* Manual entry: company accounts only, at least two lines, debits = credits (checked here for the user and again by the server) */
  // opened from a screen that has not loaded the chart yet: load it, then open the form
  function loadCoa(act, a0) { toast(t('fn_loading'), 'info'); rpc('chart_of_accounts', { p_currency: cur() }).then(function (d) { lastCoa = F.coa = d; if (A[act](a0) !== 'keep') render(); }, function (e) { toast(LV.errMsg(e), 'bad'); }); }
  function postable(type) {
    var x = coa(); if (!x || !x.d) return null;
    return x.d.filter(function (a) { return a.postable && a.active && !a.engine_only && a.fund === 'company' && (!type || a.type === type); }).map(function (a) { return [a.code, a.code + ' · ' + aname(a)]; });
  }
  function jline(i, ao) { return '<div class="g3 lj-line">' + fsel('ja' + i, t('lj_account'), ao, '') + fm('jd' + i, t('lj_debit'), '', ' data-ljsum') + fm('jc' + i, t('lj_credit'), '', ' data-ljsum') + '</div>'; }
  A['lj-manual'] = function () {
    if (!can('ledger', 'c')) { toast(t('noperm'), 'bad'); return 'keep'; }
    var accs = postable(); if (!accs) { loadCoa('lj-manual'); return 'keep'; }
    var ao = [['', t('fn_pick')]].concat(accs), lines = '';
    for (var i = 0; i < 4; i++) lines += jline(i, ao);
    A['lj-line'] = function () { var w = document.getElementById('lj_lines'), k0 = w ? w.children.length : 99; if (k0 < 30) w.insertAdjacentHTML('beforeend', jline(k0, ao)); return 'keep'; };
    F.liveSheet({ title: t('lj_manual'), wide: 1, body: '<p class="muted sm">' + t('lj_manual_h') + '</p>' + g2(fi('jdt', t('fn_date'), TODAY, 'date', ' max="' + TODAY + '"') + fsel('jcur', t('currency'), [['IQD', 'IQD'], ['USD', 'USD']], cur())) +
      fi('jds', t('fn_desc'), '') + '<h3 class="fin-sub">' + t('lj_lines') + '</h3><div id="lj_lines">' + lines + '</div>' + btn('lj-line', 'plus', t('ln_line'), 'ghost sm') + '<p class="muted" id="lj_sum"></p>' + ffile('tat', t('fn_attach')) }, async function (s) {
      var ls = [], dr = 0, cr = 0;
      for (var k = 0; k < 30; k++) { var a = v('ja' + k), d0 = num('jd' + k), c0 = num('jc' + k); if (!a && !d0 && !c0) continue; if (!a || (d0 > 0) === (c0 > 0)) return { err: t('fn_need') }; ls.push({ code: a, debit: d0 || null, credit: c0 || null }); dr += d0; cr += c0; }
      if (ls.length < 2 || v('jds').length < 2) return { err: t('fn_need') };
      if (Math.round(dr * 100) !== Math.round(cr * 100)) return { err: t('lj_unbal') };
      var e = await rpc('post_manual_journal', { p: { date: v('jdt'), currency: v('jcur'), description: v('jds'), lines: ls, document_id: await F.docId(s, 'tat'), idempotency_key: s.idem } });
      return { ok: t('fn_saved') + ' · ' + e.entry_no };
    });
    return 'keep';
  };
  document.addEventListener('input', function (e) {
    if (!(e.target.hasAttribute && e.target.hasAttribute('data-ljsum'))) return;
    var d = 0, c = 0; for (var k = 0; k < 30; k++) { d += num('jd' + k); c += num('jc' + k); }
    var el = document.getElementById('lj_sum'); if (el) { el.textContent = tf('lj_diff', { d: d.toLocaleString('en-US'), c: c.toLocaleString('en-US') }); el.className = Math.round(d * 100) === Math.round(c * 100) ? 'muted' : 'err'; }
  });
  /* Cash boxes and banks behind one payment method. A list is shown only when the administrator opened more than one (for example one account per bank). */
  function boxes(m) { var base = m === 'bank' ? '1102' : m === 'cash' || m === 'other' ? '1101' : '1103'; return (lastCoa || []).filter(function (a) { return a.postable && a.active && a.fund === 'company' && a.code.split('-')[0] === base; }).map(function (a) { return [a.code, aname(a)]; }); }
  function boxPick(show) { var w = document.getElementById('bx_w'); if (!w) return; var o = show ? boxes(v('cm')) : [], c0 = v('cb'); w.innerHTML = o.length > 1 ? fsel('cb', t('ln_box'), o, o.some(function (x) { return x[0] === c0; }) ? c0 : o[0][0]) : ''; }
  function methSel() { return fsel('cm', t('fn_method'), F.METH.map(function (x) { return [x, t('m_' + x)]; }), 'cash', ' data-dep="1"'); }
  A['lj-company'] = function (d) {
    if (!can('ledger', 'c')) { toast(t('noperm'), 'bad'); return 'keep'; }
    var rv = postable('revenue'), ex = postable('expense'), ty0 = d && d.ty || 'expense', shown = ''; if (!rv) { loadCoa('lj-company', d); return 'keep'; }
    var accOpts = function (ty) { return (ty === 'revenue' ? rv : ex).filter(function (o) { return o[0] !== '4100'; }); };
    F.liveSheet({ title: t('lj_company'), wide: 1, body: g2(fsel('ct', t('lj_type'), [['expense', t('lj_exp')], ['revenue', t('lj_rev')]], ty0, ' data-dep="1"') + '<div id="ct_w"></div>') +
      g2(fm('cam', t('fn_amount'), '') + fsel('ccur', t('currency'), [['IQD', 'IQD'], ['USD', 'USD']], cur(), ' data-dep="1"')) + F.appr.note('cap') + fi('cds', t('fn_desc'), '') + g2(fi('cdt', t('fn_date'), TODAY, 'date', ' max="' + TODAY + '"') + fi('cp', t('fn_party'), '')) +
      g2(fsel('cpd', t('fn_status'), [['1', t('lj_paid')], ['0', t('lj_accrued')]], '1', ' data-dep="1"') + '<div id="cm_w">' + methSel() + '</div>') + '<div id="bx_w"></div>' + fi('cr', t('fn_ref'), '') + ffile('tat', t('fn_attach')),
      dep: function () {
        if (shown !== v('ct')) { shown = v('ct'); document.getElementById('ct_w').innerHTML = fsel('ca', t('lj_account'), accOpts(shown), ''); }
        F.appr.hold(shown === 'expense' && F.appr.needs(num('cam'), v('ccur')), 'cpd', 'cap');
        var paid = v('cpd') !== '0'; document.getElementById('cm_w').hidden = !paid; boxPick(paid);
      } }, async function (s) {
      if (!(num('cam') > 0)) return { err: t('fn_bad_amt') };
      if (!v('ca') || v('cds').length < 2) return { err: t('fn_need') };
      var paid = v('cpd') !== '0', e = await rpc('record_company_transaction', { p: { type: v('ct'), account: v('ca'), amount: num('cam'), currency: v('ccur'), date: v('cdt'), paid: paid, method: v('cm'), cash_account: (paid && v('cb')) || null, reference: v('cr') || null, party: v('cp') || null, description: v('cds'), document_id: await F.docId(s, 'tat'), idempotency_key: s.idem } });
      return { ok: (v('ct') === 'expense' && F.appr.needs(num('cam'), v('ccur')) ? t('ap_saved_wait') : t('fn_saved')) + ' · ' + e.entry_no };
    });
    return 'keep';
  };

  /* Money moved between a cash box, a bank and an e-wallet. d.b: the building whose owners' money moves; without it, Thiqa's own money. */
  A['lj-transfer'] = function (d) {
    var b = d && d.b || null;
    if (b ? !can('accounting', 'e') : !can('ledger', 'c')) { toast(t('noperm'), 'bad'); return 'keep'; }
    return b ? F.withCur(b, function (c) { return transferForm(b, c); }) : transferForm(null, cur());
  };
  function transferForm(b, c) {
    var bo = b && F.fB(b);
    toast(t('fn_loading'), 'info');
    rpc('cash_accounts', { p_currency: c, p_building: b }).then(function (ac) {
      var o = ac.map(function (a) { return [a.code, F.boxName(a) + ' (' + F.plain(a.balance, c) + ')']; }), rich = ac.slice().sort(function (x, y) { return n(y.balance) - n(x.balance); })[0], to = ac.find(function (x) { return x.code !== rich.code && x.code.split('-')[0].slice(-1) === '2'; }) || ac.find(function (x) { return x.code !== rich.code; });
      F.liveSheet({ title: t('lt_title') + (bo ? ' · ' + nm(bo) : ' · ' + t('fund_company')), cur: c, body: '<p class="muted sm">' + t('lt_h') + '</p>' + g2(fsel('tf', t('lt_from'), o, rich.code) + fsel('tt', t('lt_to'), o, to.code)) + g2(fm('ta', t('fn_amount') + ' (' + c + ')', '') + fi('td', t('fn_date'), TODAY, 'date', ' max="' + TODAY + '"')) +
        g2(fi('tr', t('fn_ref'), '') + fi('tn', t('fn_note'), '')) + ffile('tat', t('fn_attach')), focus: '#f_ta' }, async function (s) {
        if (!(num('ta') > 0)) return { err: t('fn_bad_amt') };
        if (v('tf') === v('tt')) return { err: t('lt_same') };
        var doc = await F.docId(s, 'tat', b);
        var e = await rpc('transfer_money', { p: { building_id: b, from: v('tf'), to: v('tt'), amount: num('ta'), currency: c, date: v('td'), reference: v('tr') || null, note: v('tn') || null, document_id: doc, idempotency_key: s.idem } });
        return { ok: t('fn_saved') + ' · ' + e.entry_no };
      });
      // two different places: choosing the same one on both sides turns the other side round
      var prev = { tf: v('tf'), tt: v('tt') };
      ['tf', 'tt'].forEach(function (k) { document.getElementById('f_' + k).addEventListener('change', function () { var z = k === 'tf' ? 'tt' : 'tf', e = document.getElementById('f_' + z); if (v(k) === v(z)) e.value = prev[k]; prev[k] = v(k); prev[z] = v(z); }); });
    }, function (e) { toast(LV.errMsg(e), 'bad'); });
    return 'keep';
  }

  /* An amount recorded earlier as not paid yet: pay it or collect it, whole or in parts. */
  A['lj-settle'] = function (d) {
    if (!can('ledger', 'c')) { toast(t('noperm'), 'bad'); return 'keep'; }
    if (!lastCoa) { loadCoa('lj-settle', d); return 'keep'; }
    var c = cur(); toast(t('fn_loading'), 'info');
    rpc('company_open_items', { p_currency: c }).then(function (x) {
      if (!x.items.length) { toast(t('ls_none') + ' (' + c + ')', 'info'); return; }
      var o = []; ['we_owe', 'owed_to_us'].forEach(function (sd) { var l = x.items.filter(function (i) { return i.side === sd; }); if (!l.length) return; o.push(['__g', t(sd === 'we_owe' ? 'ls_owe' : 'ls_owed')]); l.forEach(function (i) { o.push([i.id, esc(jdesc(i.description).slice(0, 70)) + ' · ' + tf('ls_open', { n: F.plain(i.open, c) }) + (F.appr.free(i.approval) ? '' : ' · ' + t('ap_st_' + i.approval))]); }); o.push(['__ge']); });
      var pick = d && d.id && x.items.some(function (i) { return i.id === d.id; }) ? d.id : x.items[0].id, was = '', it = function () { return x.items.find(function (i) { return i.id === v('si'); }); };
      F.liveSheet({ title: t('ls_title'), cur: c, wide: 1, body: fsel('si', t('ls_item'), o, pick, ' data-dep="1"') + g2(fm('sa', t('fn_amount') + ' (' + c + ')', '') + fi('sd', t('fn_date'), TODAY, 'date', ' max="' + TODAY + '"')) + '<p class="muted sm" id="ls_n"></p>' + g2(methSel() + '<div id="bx_w"></div>') + fi('sr', t('fn_ref'), '') + '<div id="st_w">' + ffile('tat', t('fn_attach')) + '</div>',
        dep: function () { var i = it(), ex = i.source === 'expense', el = document.getElementById('f_sa'); if (was !== i.id) { was = i.id; el.value = grp(i.open); el.readOnly = ex; document.getElementById('ls_n').textContent = tf('ls_open', { n: F.plain(i.open, c) }) + (ex ? '. ' + t('ls_whole') : '') + (F.appr.free(i.approval) ? '' : '. ' + t('ap_must')); document.querySelector('#sheet [data-act=sheet-ok]').textContent = F.appr.free(i.approval) ? t('save') : t('ap_ask'); } document.getElementById('f_sr').closest('.fl').hidden = ex; document.getElementById('st_w').hidden = ex; boxPick(!ex); } }, async function (s) {
        var i = it(), a = num('sa'); if (!(a > 0)) return { err: t('fn_bad_amt') }; if (a > n(i.open)) return { err: t('ls_over') };
        if (!F.appr.free(i.approval)) { if (i.approval === 'pending') return { err: t('ap_st_pending') }; await rpc('request_expense_approval', { p_entry: i.source === 'expense' ? null : i.id, p_expense: i.source === 'expense' ? i.expense_id : null }); return { ok: t('ap_sent') }; }
        if (i.source === 'expense') { await rpc('pay_expense', { p_expense: i.expense_id, p_paid_on: v('sd'), p_method: v('cm') }); return { ok: t('fn_saved') }; }
        var e = await rpc('settle_company_item', { p: { entry_id: i.id, amount: a, date: v('sd'), method: v('cm'), cash_account: v('cb') || null, reference: v('sr') || null, document_id: await F.docId(s, 'tat'), idempotency_key: s.idem } });
        return { ok: t('fn_saved') + ' · ' + e.entry_no };
      });
    }, function (e) { toast(LV.errMsg(e), 'bad'); });
    return 'keep';
  };

  /* ---------- Chart of accounts ---------- */
  F.pages.coa = function () {
    if (!ledgerAll()) return deny();
    var x = coa(), adm = can('money_rules', 'e');
    var acts = adm ? btn('lj-acc', 'plus', t('lj_sub_add'), 'ghost sm') : '';
    if (!x || x.e) return card(t('lj_coa'), wait(x), acts);
    var depth = function (a) { var dd = 0, p = a.parent; while (p && dd < 5) { dd++; var q = x.d.find(function (z) { return z.code === p; }); p = q && q.parent; } return dd; };
    var q = (S.f.coaq || '').trim().toLowerCase(), list = q ? x.d.filter(function (a) { return (a.code + ' ' + a.name + ' ' + (a.name_ar || '')).toLowerCase().indexOf(q) >= 0; }) : x.d;
    var rows = list.map(function (a) {
      var nmh = aname(a) + (a.engine_only ? ' <span class="bd mute">' + t('lj_engine') + '</span>' : '') + (!a.active ? ' <span class="bd mute">' + t('fn_voided') + '</span>' : '');
      var go = '<button class="lk"' + attr({ act: 'lj-gl', id: a.code }) + '>' + nmh + '</button>';
      return '<tr class="' + (a.postable ? '' : 'head') + '"><td dir="ltr">' + esc(a.code) + '</td><td class="name" style="padding-inline-start:' + (8 + depth(a) * 16) + 'px">' + go + '</td><td>' + t('at_' + a.type) + '</td><td>' + (a.fund ? t('fund_' + a.fund) : '') + '</td><td>' + (a.postable ? fc(a.balance, cur()) : '') + '</td><td class="fin-acts"><div class="ax">' + (adm && !a.system ? ib('lj-acc', 'edit', t('lj_edit'), { id: a.id }) : '') + '</div></td></tr>';
    }).join('');
    return card(t('lj_coa'), '<p class="muted sm">' + tf('lj_coa_h', { c: cur() }) + '</p><div class="tb"><label class="sch">' + icon('search') + '<input type="search" data-coaq value="' + esc(S.f.coaq || '') + '" placeholder="' + esc(t('coa_search')) + '" aria-label="' + esc(t('coa_search')) + '">' + clrB() + '</label></div><div class="scroll"><table class="tbl"><thead><tr><th>' + t('fn_code').split(' ')[0] + '</th><th>' + t('lj_account') + '</th><th>' + t('lj_type_h') + '</th><th>' + t('lj_fund') + '</th><th>' + t('lj_bal') + '</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>', acts);
  };
  document.addEventListener('input', function (e) {
    if (!(e.target.hasAttribute && e.target.hasAttribute('data-coaq'))) return;
    var p = e.target.selectionStart; S.f.coaq = e.target.value; render(); var el = document.querySelector('[data-coaq]'); if (el) { el.focus(); try { el.setSelectionRange(p, p); } catch (z) {} }
  });
  A['lj-gl'] = function (d) { S.tab.fin = 'reports'; S.f.frep = Object.assign(S.f.frep || {}, { ty: 'gl', acc: d.id }); };
  A['lj-acc'] = function (d) {
    if (!can('money_rules', 'e')) { toast(t('noperm'), 'bad'); return 'keep'; }
    var x = coa(); if (!x || !x.d) return 'keep';
    var a = d.id ? x.d.find(function (z) { return z.id === d.id; }) : null;
    var parents = x.d.filter(function (z) { return z.fund === 'company' && !z.engine_only && z.code.indexOf('-') < 0 && z.code !== '3300'; }).map(function (z) { return [z.code, z.code + ' · ' + aname(z)]; });
    var bo = [['', '—']].concat(F.blist().map(function (b) { return [b.id, nm(b)]; }));
    F.liveSheet({ title: a ? t('lj_edit') + ' · ' + esc(a.code) : t('lj_sub_add'), body: (a ? '' : fsel('ap', t('lj_parent'), parents, '5500') + fsel('ab', t('fn_building') + ' (' + t('fn_note') + ')', bo, '')) +
      g2(fi('an', t('fn_name_en'), a ? a.name : '') + fi('aa', t('fn_name_ar'), a ? a.name_ar : '')) + (a ? fck('ax', t('fn_active'), a.active) : '') }, async function () {
      var p = a ? { id: a.id, name: v('an'), name_ar: v('aa'), active: !!v('ax') } : { parent: v('ap'), name: v('an'), name_ar: v('aa'), building_id: v('ab') || null };
      var r = await rpc('save_ledger_account', { p: p });
      return { ok: t('fn_saved') + ' · ' + r.code };
    });
    return 'keep';
  };

  /* ---------- Cash count and books-vs-statements check ---------- */
  F.pages.recon = function () {
    var rm = S.f.recm && F.okYm(S.f.recm) ? S.f.recm : (S.f.recm = F.addYm(CM, -1));
    var h = '<div class="tb fin-range">' + F.monthPick('data-recm', rm, t('lr_month')) + '<div class="chips">' + ib('fin-refresh', 'clock', t('fn_refresh')) + '</div></div>';
    var x = cached('rec|' + rm, function () { return rpc('reconciliation_overview', { p_period: rm + '-01' }); });
    if (!x || x.e) return h + card(t('lj_recon'), wait(x));
    var d = x.d, adm = can('books_reopen', 'e') && can('ledger');
    var chk = d.check.ok ? '<p class="muted">' + icon('ok') + ' ' + t(F.simple() ? 'bx_ok' : 'lr_check_ok') + '</p>'
      : '<div class="notice warn">' + icon('alert') + '<div><p><b>' + t('lr_check_bad') + '</b></p><ul>' + d.check.issues.map(function (i) {
        return '<li>' + esc(i.building || '') + ' · ' + esc(T['ck_' + i.check] ? t('ck_' + i.check) : i.check) + (i.count != null ? ': ' + i.count : ': ' + t('lr_ledger') + ' ' + F.plain(i.ledger, '') + ' / ' + t('lr_stmt') + ' ' + F.plain(i.statement, '')) + (i.owner ? ' · ' + esc(i.owner) : '') + '</li>';
      }).join('') + '</ul></div></div>';
    if (n(d.pending_receipts)) chk += '<p class="muted sm">' + icon('alert') + ' ' + tf('lr_pending', { n: d.pending_receipts }) + '</p>';
    var rows = d.accounts.map(function (a) {
      var c = a.count, can0 = d.status !== 'closed' && (a.fund === 'company' ? can('ledger', 'e') : can('accounting', 'e'));
      var st = c ? '<span class="bd ' + (c.status === 'matched' ? 'ok' : c.status === 'approved' ? 'gold' : 'bad') + '">' + t('lr_st_' + c.status) + '</span>' + (c.approve_reason ? '<small class="muted">' + esc(c.approve_reason) + '</small>' : '') : '<span class="bd mute">' + t('lr_none') + '</span>';
      var acts = (can0 ? btn('lr-count', 'list', t(F.simple() ? 'sv_count' : 'lr_count'), 'ghost sm', a.code, { b: a.building_id || '', c: a.currency, k: rm }) : '') + (adm && c && c.status === 'difference' && d.status !== 'closed' ? btn('lr-accept', 'ok', t('lr_accept'), 'pri sm', c.id) : '');
      if (F.simple()) return '<div class="stp"><span class="si">' + icon('wallet') + '</span><span class="mm"><b>' + F.boxName(a) + ' · ' + esc(arNm(a.building) || t('fund_company')) + '</b><small>' + t('bx_app') + ' ' + fc(a.book, a.currency) + (c ? ' · ' + t('bx_got') + ' ' + fc(c.counted, a.currency) + (n(c.difference) ? ' · ' + t('bx_diff') + ' ' + fc(c.difference, a.currency) : '') : '') + '</small>' + (c ? '<small>' + st + '</small>' : '') + '</span><span class="ax">' + acts + '</span></div>';
      return '<tr><td class="name">' + esc(a.code) + ' · ' + esc(ar() ? a.name_ar || a.name : a.name) + '<small class="muted">' + t('fund_' + a.fund) + '</small></td><td>' + esc(arNm(a.building) || t('fund_company')) + '</td><td>' + fc(a.book, a.currency) + '</td><td>' + (c ? fc(c.counted, a.currency) : '—') + '</td><td>' + (c ? fc(c.difference, a.currency) : '—') + '</td><td>' + st + '</td><td class="fin-acts"><div class="ax">' + acts + '</div></td></tr>';
    }).join('');
    if (F.simple()) return h + card(t('ce_2') + ' · ' + esc(fmo(rm)) + ' ' + F.stBadge(d.status), '<p class="muted sm">' + t('lr_h') + '</p>' + (d.accounts.length ? rows : empty(t('fn_none'), 'wallet'))) + card('', chk);
    return h + card(t('lr_check') + ' · ' + esc(fmo(rm)) + ' ' + F.stBadge(d.status), chk) +
      card(t('lj_recon'), '<p class="muted sm">' + t('lr_h') + '</p>' + (d.accounts.length ? '<div class="scroll"><table class="tbl"><thead><tr><th>' + t('lj_account') + '</th><th>' + t('fn_building') + '</th><th>' + t('lr_book') + '</th><th>' + t('lr_counted') + '</th><th>' + t('lr_diff') + '</th><th>' + t('fn_status') + '</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' : empty(t('fn_none'), 'wallet')));
  };
  document.addEventListener('change', function (e) { if (e.target.hasAttribute && e.target.hasAttribute('data-recm')) { if (F.okYm(e.target.value)) { S.f.recm = e.target.value; F.clear(); } render(); } });
  A['lr-count'] = function (d) {
    F.liveSheet({ title: (F.simple() ? t('ce_2') : t('lr_count') + ' · ' + esc(d.id)) + ' · ' + esc(fmo(d.k)), body: g2(fm('lc', (F.simple() ? F.boxAsk(d.id) : t('lr_counted')) + ' (' + esc(d.c) + ')', '') + fi('ln', t('fn_note'), '')) }, async function () {
      if (v('lc') === '' || num('lc') < 0) return { err: t('fn_need') };
      var r = await rpc('save_cash_count', { p: { period: d.k + '-01', account: d.id, building_id: d.b || null, currency: d.c, counted: num('lc'), note: v('ln') || null } });
      return { ok: t('lr_st_' + r.status) };
    });
    return 'keep';
  };
  A['lr-accept'] = function (d) {
    if (!can('books_reopen', 'e')) { toast(t('noperm'), 'bad'); return 'keep'; }
    F.liveSheet({ title: t('lr_accept'), body: '<p>' + t('lr_accept_h') + '</p>' + fi('la', t('fn_reason'), '') }, async function () {
      if (v('la').length < 5) return { err: t('fn_need') };
      await rpc('approve_cash_difference', { p_id: d.id, p_reason: v('la') });
      return { ok: t('fn_saved') };
    });
    return 'keep';
  };

  /* ---------- Financial statements in the reports tab (same table model, same CSV / Excel / PDF export) ---------- */
  F.repTypes.push('tb', 'is', 'bs', 'cfs', 'aging', 'ap', 'gl', 'jr', 'sched', 'cb', 'jb', 'open', 'docs', 'rec');
  F.repOk = function (k) { return k === 'open' || k === 'bs' ? ledgerAll() : k === 'rec' ? ledgerAll() || can('accounting', 'e') : true; };
  F.repBld.push('tb', 'is', 'cfs', 'aging', 'ap', 'gl', 'jr', 'cb', 'jb', 'docs');
  var CASH = ['1101', '1102', '1103', '1151', '1152', '1153'];
  F.repFilters = function (rf, sel, lo) {
    var h = '';
    if (rf.ty === 'gl') { var x = coa(); var ao = x && x.d ? x.d.map(function (a) { return [a.code, a.code + ' · ' + aname(a)]; }) : []; if (!rf.acc) rf.acc = '1151'; h += sel('acc', ao, t('rp_pick_acc')); }
    if (rf.ty === 'cb') { var y = coa(); var co0 = y && y.d ? y.d.filter(function (a) { return a.postable && CASH.indexOf(a.code.split('-')[0]) >= 0; }).map(function (a) { return [a.code, aname(a)]; }) : []; if (!rf.cacc) rf.cacc = ledgerAll() ? '1101' : '1151'; h += sel('cacc', co0, t('ln_box')); }
    if (rf.ty === 'docs') h += sel('dm', [['', t('rp_docs_all')], ['1', t('rp_docs_miss')]], t('rp_show'));
    if (rf.ty === 'sched') h += sel('l', lo, t('fn_tenant'));
    return h;
  };
  function okNote(ok, good, bad) { return '<div class="notice ' + (ok ? '' : 'warn') + '">' + icon(ok ? 'ok' : 'alert') + '<p>' + (ok ? good : bad) + '</p></div>'; }
  function sumFlag(ok) { return ok ? t('rp_balanced') : t('rp_unbalanced'); }
  F.buildExt = function (rf, f) {
    var from = f.from + '-01', to = F.ymLast(f.to), per = fmo(f.from) + (f.from !== f.to ? ' – ' + fmo(f.to) : ''), c = cur(), b = rf.b || null, x, rows, cols;
    var bo0 = b && F.fB(b), bnm = bo0 ? ' · ' + (ar() ? bo0.ar || bo0.en : bo0.en || bo0.ar) : '';
    var base = function (key, title, sub, cs, rs, cc, extra) { return Object.assign({ key: key, title: title, sub: sub, cols: cs, rows: rs, cur: cc === undefined ? c : cc }, extra || {}); };
    if (rf.ty === 'tb') {
      x = cached('tb|' + from + '|' + to + '|' + c + '|' + b, function () { return rpc('trial_balance', { p_from: from, p_to: to, p_currency: c, p_building: b }); }); if (!x || x.e) return { wait: x };
      cols = [col(t('lj_account')), col(t('lj_fund')), col(t('rp_opening'), 1), col(t('lj_debit'), 1), col(t('lj_credit'), 1), col(t('rp_cdebit'), 1), col(t('rp_ccredit'), 1)];
      rows = x.d.rows.map(function (r) { return { go: { act: 'lj-gl', id: r.code }, c: [r.code + ' · ' + (ar() ? r.name_ar || r.name : r.name), t('fund_' + r.fund), n(r.opening), n(r.debit), n(r.credit), n(r.closing_debit), n(r.closing_credit)] }; });
      var tt = x.d.totals; rows.push({ total: 1, c: [t('fn_total'), '', n(tt.opening), n(tt.debit), n(tt.credit), n(tt.closing_debit), n(tt.closing_credit)] });
      return base('trial-balance', t('r_tb') + bnm, per + ' · ' + c + ' · ' + sumFlag(x.d.balanced), cols, rows, c, { note: okNote(x.d.balanced, t('rp_balanced'), t('rp_unbalanced')) });
    }
    if (rf.ty === 'is') {
      x = cached('is|' + from + '|' + to + '|' + c + '|' + b, function () { return rpc('income_statement', { p_from: from, p_to: to, p_currency: c, p_building: b }); }); if (!x || x.e) return { wait: x };
      cols = [col(t('lj_account')), col(t('fn_amount'), 1)]; rows = [];
      var sec = function (ty, head, tot, val) { rows.push({ head: 1, c: [head, null] }); x.d.rows.filter(function (r) { return r.type === ty; }).forEach(function (r) { rows.push({ go: { act: 'lj-gl', id: r.code }, c: ['  ' + r.code + ' · ' + (ar() ? r.name_ar || r.name : r.name), n(r.amount)] }); }); rows.push({ total: 1, c: [tot, n(val)] }); };
      sec('revenue', t('rp_rev'), t('rp_tot_rev'), x.d.revenue); sec('expense', t('rp_exp'), t('rp_tot_exp'), x.d.expenses);
      rows.push({ total: 1, c: [t('rp_net'), n(x.d.net_profit)] });
      if (b && x.d.owners_income.length) { rows.push({ head: 1, c: [t('rp_owners_inc'), null] }); x.d.owners_income.forEach(function (o) { var k = o.kind.replace(/_reversal$/, ''); rows.push({ c: ['  ' + (k === 'distributed_or_commission' ? t('jk_month_close') : jk(k)) + (/_reversal$/.test(o.kind) ? ' (' + t('jk_reversal') + ')' : ''), n(o.amount)] }); }); }
      return base('income-statement', t('r_is') + bnm, per + ' · ' + c, cols, rows);
    }
    if (rf.ty === 'bs') {
      var at = to > TODAY ? TODAY : to;
      x = cached('bs2|' + at + '|' + c, function () { return rpc('balance_sheet', { p_at: at, p_currency: c }); }); if (!x || x.e) return { wait: x };
      var co = x.d.company, tr = x.d.owners_money, ok = co.balanced && tr.balanced && x.d.commission_held_matches;
      cols = [col(t('lj_account')), col(t('fn_amount'), 1)]; rows = [];
      var part = function (list, ty) { list.filter(function (r) { return r.type === ty; }).forEach(function (r) { rows.push({ go: { act: 'lj-gl', id: r.code }, c: ['  ' + r.code + ' · ' + (ar() ? r.name_ar || r.name : r.name), n(r.amount)] }); }); };
      rows.push({ head: 1, c: [t('rp_co'), null] }); rows.push({ head: 1, c: [t('rp_assets'), null] }); part(co.rows, 'asset'); rows.push({ total: 1, c: [t('rp_assets'), n(co.assets)] });
      rows.push({ head: 1, c: [t('rp_liab'), null] }); part(co.rows, 'liability'); rows.push({ total: 1, c: [t('rp_liab'), n(co.liabilities)] });
      rows.push({ head: 1, c: [t('rp_eq'), null] }); part(co.rows, 'equity'); rows.push({ c: ['  ' + t('rp_profit_prior'), n(co.profit_prior_years)] }); rows.push({ c: ['  ' + t('rp_profit_year'), n(co.profit_this_year)] });
      rows.push({ total: 1, c: [t('rp_le'), n(co.liabilities_and_equity)] });
      rows.push({ head: 1, c: [t('rp_trust'), null] }); rows.push({ head: 1, c: [t('rp_assets'), null] }); part(tr.rows, 'asset'); rows.push({ total: 1, c: [t('rp_assets'), n(tr.assets)] });
      rows.push({ head: 1, c: [t('rp_liab'), null] }); part(tr.rows, 'liability'); rows.push({ total: 1, c: [t('rp_liab'), n(tr.liabilities)] });
      return base('balance-sheet', t('r_bs'), tf('rp_at', { d: fd(at) }) + ' · ' + c + ' · ' + sumFlag(ok), cols, rows, c, { note: okNote(ok, t('rp_bs_ok'), t('rp_bs_bad')) });
    }
    if (rf.ty === 'cfs') {
      x = cached('cfs|' + from + '|' + to + '|' + c + '|' + b, function () { return rpc('cash_flow_statement', { p_from: from, p_to: to, p_currency: c, p_building: b }); }); if (!x || x.e) return { wait: x };
      cols = [col(t('fn_desc')), col(t('rp_in'), 1), col(t('rp_out'), 1), col(t('lj_bal'), 1)]; rows = [];
      [['trust', t('rp_trust')], ['company', t('rp_co')]].forEach(function (fd0) {
        var q = x.d[fd0[0]]; rows.push({ head: 1, c: [fd0[1], null, null, null] }); rows.push({ c: [t('rp_opening'), null, null, n(q.opening)] });
        q.groups.forEach(function (g) { rows.push({ c: ['  ' + jk(g.kind, g.reversal ? 'reversal' : ''), n(g.in) || null, n(g.out) || null, null] }); });
        if (q.activities) { rows.push({ head: 1, c: [t('rp_act'), null, null, null] }); ['operating', 'investing', 'financing'].forEach(function (k) { var a = q.activities[k]; rows.push({ c: ['  ' + t('rp_' + k), n(a.in) || null, n(a.out) || null, n(a.net)] }); }); }
        rows.push({ c: [t('rp_net_change'), n(q.in), n(q.out), n(q.change)] }); rows.push({ total: 1, c: [t('rp_closing'), null, null, n(q.closing)] });
      });
      var okc = x.d.trust.balanced && x.d.company.balanced;
      return base('cash-flow-statement', t('r_cfs') + bnm, per + ' · ' + c, cols, rows, c, { note: okNote(okc, t('rp_balanced'), t('rp_unbalanced')) });
    }
    if (rf.ty === 'aging') {
      x = cached('ag|' + b, function () { return rpc('receivables_aging', { p_building: b }); }); if (!x || x.e) return { wait: x };
      cols = [col(t('fn_tenant')), col(t('fn_building')), col(t('fn_unit')), col(t('currency')), col(t('rp_grace')), col(t('rp_not_late'), 1), col('1–30', 1), col('31–60', 1), col('61–90', 1), col(t('rp_over90'), 1), col(t('fn_total'), 1), col(t('rp_tcredit'), 1), col(t('rp_netbal'), 1), col(t('rp_recov'), 1)];
      rows = x.d.rows.map(function (r) { return { cur: r.currency, c: [ar() ? r.tenant_ar || r.tenant : r.tenant, arNm(r.building), r.unit, r.currency, r.grace_days, n(r.not_late), n(r.d1_30), n(r.d31_60), n(r.d61_90), n(r.over_90), n(r.total), n(r.credit) || null, n(r.net), n(r.recoverable)] }; });
      Object.keys(x.d.totals).forEach(function (k) { var z = x.d.totals[k]; rows.push({ total: 1, cur: k, c: [t('fn_total') + ' ' + k, '', '', k, '', n(z.not_late), n(z.d1_30), n(z.d31_60), n(z.d61_90), n(z.over_90), n(z.total), n(z.credit) || null, n(z.net), null] }); });
      return base('receivables-aging', t('r_aging') + bnm, fd(x.d.at), cols, rows, '');
    }
    if (rf.ty === 'ap') {
      x = cached('ap|' + c + '|' + b, function () { return rpc('payables_report', { p_currency: c, p_building: b }); }); if (!x || x.e) return { wait: x };
      cols = [col(t('lj_account')), col(t('fn_building')), col(t('fn_owner')), col(t('fn_amount'), 1)];
      rows = x.d.rows.map(function (r) { return { c: [r.code + ' · ' + (ar() ? r.name_ar || r.name : r.name), arNm(r.building) || t('fund_company'), arNm(r.owner) || '', n(r.amount)] }; });
      rows.push({ total: 1, c: [t('fn_total'), '', '', n(x.d.total)] });
      if (x.d.unpaid_expenses.length) { rows.push({ head: 1, c: [t('rp_unpaid'), '', '', null] }); x.d.unpaid_expenses.forEach(function (u) { rows.push({ cur: u.currency, c: ['  ' + fd(u.day) + ' · ' + F.catName(u.category).replace(/&amp;/g, '&') + ' · ' + (u.party || jdesc(u.description)), arNm(u.building), t('py_' + u.payer), n(u.amount)] }); }); }
      return base('payables', t('r_ap') + bnm, fd(TODAY) + ' · ' + c, cols, rows);
    }
    if (rf.ty === 'jb' || rf.ty === 'docs') {
      x = cached('jb|' + from + '|' + to + '|' + b, function () { return (async function () { var o = [], pg; do { pg = await rpc('journal_book', { p_from: from, p_to: to, p_building: b, p_limit: 500, p_offset: o.length }); o = o.concat(pg.rows); } while (pg.more); return o; })(); }); if (!x || x.e) return { wait: x };
      if (rf.ty === 'docs') {
        var mv = x.d.filter(function (e) { return e.cash && e.status === 'posted' && e.event !== 'reversal'; }), hv = mv.filter(function (e) { return e.document_id; }).length;
        cols = [col(t('fn_date')), col(t('lj_no')), col(t('lj_kind')), col(t('fn_desc')), col(t('fn_building')), col(t('lj_total'), 1), col(t('rp_ref')), col(t('rp_doc'))];
        rows = mv.filter(function (e) { return !rf.dm || !e.document_id; }).map(function (e) { return { cur: e.currency, go: { act: 'lj-entry', id: e.id }, c: [e.date, e.no, jk(e.kind, e.event), jdesc(e.description), arNm(e.building) || t('fund_company'), n(e.total), e.reference || '', e.document_id ? t('rp_doc_yes') : t('rp_doc_no')] }; });
        return base('supporting-documents', t('r_docs') + bnm, per + ' · ' + tf('rp_doc_n', { a: hv, b: mv.length }), cols, rows, '');
      }
      cols = [col(t('fn_date')), col(t('lj_no')), col(t('fn_desc')), col(t('lj_account')), col(t('rp_ref')), col(t('currency')), col(t('lj_debit'), 1), col(t('lj_credit'), 1)]; rows = []; var sm = {};
      x.d.forEach(function (e) {
        var z = sm[e.currency] || (sm[e.currency] = [0, 0]);
        e.lines.forEach(function (l, i) {
          z[0] += Math.round(n(l.debit) * 100); z[1] += Math.round(n(l.credit) * 100);
          rows.push({ cur: e.currency, go: i ? null : { act: 'lj-entry', id: e.id }, c: [i ? '' : e.date, i ? '' : e.no, i ? '' : jdesc(e.description) + (e.building ? ' · ' + arNm(e.building) : ''), l.code + ' · ' + (ar() ? l.name_ar || l.name : l.name), i ? '' : e.reference || '', e.currency, n(l.debit) || null, n(l.credit) || null] });
        });
      });
      Object.keys(sm).sort().forEach(function (k) { rows.push({ total: 1, cur: k, c: [t('fn_total') + ' ' + k, '', '', '', '', k, sm[k][0] / 100, sm[k][1] / 100] }); });
      var okj = Object.keys(sm).every(function (k) { return sm[k][0] === sm[k][1]; });
      return base('general-journal', t('r_jb') + bnm, per + ' · ' + sumFlag(okj), cols, rows, '', { note: okNote(okj, t('rp_balanced'), t('rp_unbalanced')) });
    }
    if (rf.ty === 'open') {
      if (!ledgerAll()) return { wait: { e: t('noperm') } };
      x = cached('open|' + c, function () { return rpc('company_open_items', { p_currency: c }); }); if (!x || x.e) return { wait: x };
      cols = [col(t('fn_date')), col(t('lj_no')), col(t('fn_party')), col(t('fn_desc')), col(t('rp_age')), col(t('rp_total0'), 1), col(t('rp_paid'), 1), col(t('rp_open'), 1)]; rows = [];
      [['we_owe', 'ls_owe'], ['owed_to_us', 'ls_owed']].forEach(function (sd) {
        var tt0 = x.d[sd[0]]; rows.push({ head: 1, c: [t(sd[1]), '', '', '', '', null, null, null] });
        x.d.items.filter(function (i) { return i.side === sd[0]; }).forEach(function (i) { rows.push({ go: { act: 'lj-entry', id: i.id }, c: [i.date, i.no, i.party || '', jdesc(i.description) + (i.approval ? ' · ' + t('ap_st_' + i.approval) : ''), i.days, n(i.total), n(i.paid), n(i.open)] }); });
        if (n(tt0.other)) rows.push({ c: [t('rp_hand'), '', '', '', '', null, null, n(tt0.other)] });
        rows.push({ total: 1, c: [t('rp_in_book'), '', '', '', '', null, null, n(tt0.account)] });
      });
      return base('open-items', t('r_open'), fd(x.d.at) + ' · ' + c, cols, rows, c, { acts: can('ledger', 'c') && x.d.items.length ? btn('lj-settle', 'check', t('ls_title'), 'pri sm') : '' });
    }
    if (rf.ty === 'rec') {
      x = cached('rec|' + f.to, function () { return rpc('reconciliation_overview', { p_period: f.to + '-01' }); }); if (!x || x.e) return { wait: x };
      cols = [col(t('lj_account')), col(t('fn_building')), col(t('currency')), col(t('lr_book'), 1), col(t('lr_counted'), 1), col(t('lr_diff'), 1), col(t('fn_status')), col(t('fn_notes'))];
      rows = x.d.accounts.map(function (a) { var k = a.count; return { cur: a.currency, c: [a.code + ' · ' + (ar() ? a.name_ar || a.name : a.name), arNm(a.building) || t('fund_company'), a.currency, n(a.book), k ? n(k.counted) : null, k ? n(k.difference) : null, k ? t('lr_st_' + k.status) : t('lr_none'), k ? k.approve_reason || k.note || '' : ''] }; });
      return base('reconciliation', t('r_rec'), fmo(f.to) + ' · ' + t('st_' + x.d.status), cols, rows, '');
    }
    if (rf.ty === 'gl' || rf.ty === 'cb') {
      if (rf.ty === 'cb') rf = Object.assign({}, rf, { acc: rf.cacc || '1101' });
      if (!rf.acc) return null;
      x = cached('gl|' + rf.acc + '|' + from + '|' + to + '|' + c + '|' + b, function () {
        // every line of the period, in pages of 5,000 (the server's page size)
        return (async function () { var g = null, pg; do { pg = await rpc('general_ledger', { p_code: rf.acc, p_from: from, p_to: to, p_currency: c, p_building: b, p_limit: 5000, p_offset: g ? g.rows.length : 0 }); if (g) g.rows = g.rows.concat(pg.rows); else g = pg; } while (pg.more); return g; })();
      }); if (!x || x.e) return { wait: x };
      cols = [col(t('fn_date')), col(t('lj_no')), col(t('fn_desc')), col(t('fn_building')), col(t(rf.ty === 'cb' ? 'rp_in' : 'lj_debit'), 1), col(t(rf.ty === 'cb' ? 'rp_out' : 'lj_credit'), 1), col(t('lj_bal'), 1)];
      rows = [{ head: 1, c: [t('rp_opening'), '', '', '', null, null, n(x.d.opening)] }].concat(x.d.rows.map(function (r) {
        return { void: r.status === 'reversed', go: { act: 'lj-entry', id: r.entry_id }, c: [r.date, r.no, (r.code !== rf.acc ? r.code + ' · ' : '') + jdesc(r.description) + (r.owner ? ' · ' + arNm(r.owner) : '') + (r.tenant ? ' · ' + arNm(r.tenant) : ''), arNm(r.building) || '', n(r.debit) || null, n(r.credit) || null, n(r.balance)] };
      }));
      rows.push({ total: 1, c: [t('rp_closing'), '', '', '', null, null, n(x.d.closing)] });
      var ac = x.d.account;
      return base((rf.ty === 'cb' ? 'cash-book-' : 'general-ledger-') + rf.acc, t(rf.ty === 'cb' ? 'r_cb' : 'r_gl') + ' · ' + (rf.ty === 'cb' && F.simple() ? '' : ac.code + ' · ') + (ar() ? ac.name_ar || ac.name : ac.name) + bnm, per + ' · ' + c, cols, rows);
    }
    if (rf.ty === 'jr') {
      x = cached('jr|' + from + '|' + to + '|' + b, function () { return jpages({ p_from: from, p_to: to, p_building: b }, Infinity); }); if (!x || x.e) return { wait: x };
      cols = [col(t('fn_date')), col(t('lj_no')), col(t('lj_kind')), col(t('fn_desc')), col(t('fn_building')), col(t('currency')), col(t('lj_total'), 1), col(t('fn_status'))];
      rows = x.d.slice().reverse().map(function (e) { return { cur: e.currency, void: e.status === 'reversed', go: { act: 'lj-entry', id: e.id }, c: [e.date, e.no, jk(e.kind, e.event), jdesc(e.description), arNm(e.building) || t('fund_company'), e.currency, n(e.total), e.status === 'reversed' ? t('lj_reversed') : t('lj_posted')] }; });
      return base('journal', t('r_jr') + bnm, per, cols, rows, '');
    }
    if (rf.ty === 'sched') {
      if (!rf.l) return null;
      x = cached('sc|' + rf.l, function () { return rpc('lease_schedule', { p_lease: rf.l }); }); if (!x || x.e) return { wait: x };
      var sd = x.d, cyc = sd.billing_months === 1 ? t('rp_monthly') : sd.billing_months === 12 ? t('rp_yearly') : tf('rp_cycle', { n: sd.billing_months });
      cols = [col(t('rp_period')), col(t('rp_months')), col(t('rp_due')), col(t('rp_late_after')), col(t('fn_amount'), 1), col(t('rp_paid'), 1), col(t('rp_open'), 1), col(t('fn_status'))];
      rows = sd.rows.map(function (r) { return { c: [fmo(r.period), r.months, r.due_date, r.late_after, n(r.amount), n(r.paid), n(r.open), t('sc_' + r.status)] }; });
      rows.push({ total: 1, c: [t('fn_total'), '', '', '', n(sd.total), n(sd.paid), n(sd.total) - n(sd.paid), ''] });
      var l = L(rf.l), tn = l ? TN(l.t) : null;
      var acts = can('payments', 'e') && can('tenants', 'e') ? btn('lj-billing', 'cal', t('rp_set_billing'), 'ghost sm', rf.l, { m: sd.billing_months, g: sd.grace_days }) : '';
      return base('lease-schedule', t('r_sched') + ' · ' + (tn ? (ar() ? tn.ar || tn.en : tn.en) : ''), t('rp_billing') + ': ' + cyc + ' · ' + t('rp_grace') + ': ' + sd.grace_days + ' · ' + sd.currency, cols, rows, sd.currency, { acts: acts });
    }
    return null;
  };
  A['lj-billing'] = function (d) {
    F.liveSheet({ title: t('rp_set_billing'), body: '<p class="muted sm">' + t('rp_billing_h') + '</p>' + g2(fsel('bm', t('rp_billing'), [[1, t('rp_monthly')], [2, tf('rp_cycle', { n: 2 })], [3, tf('rp_cycle', { n: 3 })], [6, tf('rp_cycle', { n: 6 })], [12, t('rp_yearly')]], d.m) +
      fi('bg', t('rp_grace'), d.g, 'number', ' min="0" max="60"')) + fi('br', t('fn_reason'), '') }, async function () {
      await rpc('set_lease_billing', { p_lease: d.id, p_months: +v('bm'), p_grace: +v('bg'), p_reason: v('br') || null });
      return { ok: t('fn_saved') };
    });
    return 'keep';
  };

  var css = document.createElement('style');
  css.textContent = '.lj-line{align-items:end}.lj-line .fl{margin-bottom:6px}.lj-line.g3{display:grid;grid-template-columns:2fr 1fr 1fr;gap:8px}@media(max-width:560px){.lj-line.g3{grid-template-columns:1fr 1fr}.lj-line.g3>:first-child{grid-column:1/-1}}' +
    '#fprint .vt{text-align:center;margin:10px 0}#fprint .vh{display:flex;justify-content:space-between}#fprint .vx{border:2px solid #000;padding:6px;text-align:center;font-weight:700}#fprint .vk{margin:10px 0}#fprint .vk th{width:26%;font-weight:600}#fprint .vk td,#fprint .vk th{font-size:13px;padding:8px}#fprint h2{font-size:13px;margin:14px 0 6px}[id=cm_w][hidden],.fl[hidden]{display:none!important}' +
    '.fin-jr td small{display:block}.tbl td .lk{text-align:start}';
  document.head.appendChild(css);
})();
