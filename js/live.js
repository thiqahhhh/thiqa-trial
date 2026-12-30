/* Thiqa live mode: the same screens, backed by the Supabase server instead of sample data.
   Loaded only by app.html, after the page scripts and before boot.js. index.html stays the offline demo.
   Rules kept here:
   - the browser holds only the public anon key; every check that matters is enforced again by the database (RLS and functions);
   - no password is stored or shown; sign-in goes through Supabase Auth;
   - an action that is not connected to the server yet says so; it never pretends to save. */
(function () {
  'use strict';
  var CFG = window.THIQA_LIVE;
  if (!CFG || !CFG.url || !CFG.anonKey || !window.supabase) {
    document.getElementById('app').innerHTML = '<p style="padding:24px;text-align:center">Thiqa: server settings are missing (js/live-config.js).</p>';
    throw new Error('Thiqa live config missing');
  }
  var sb = window.supabase.createClient(CFG.url, CFG.anonKey, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'thiqa-auth' } });
  var BUCKET = 'thiqa-private', TEXT_VERSION = 'v1';
  var LV = window.LIVE = { sb: sb, me: null, busy: false, profiles: {}, docs: {} };

  /* ---------- Texts used only by live mode ---------- */
  var TX = {
    en: { rp_t: 'Server totals (verified)', rp_col: 'Collected', rp_out: 'Still owed', rp_over: 'Overdue', rp_pend: 'Receipts waiting for review', rp_exp: 'Expenses', rp_net: 'Net income', rp_cred: 'Paid in advance (credit)', rp_rev: 'Reversed payments', rp_note: 'Calculated by the server from the payment ledger, including partial payments, advance payments and reversals. The figures below are a quick estimate on this device.',
      actual_cost: 'Actual cost', actual_cost_h: 'The final amount paid for this repair. It goes to the building expenses and the owner report.', not_live: 'This action is not connected to the server yet. Nothing was saved.', srv: 'The server refused this request', net: 'Cannot reach the server. Check the connection and try again.',
      dup: 'This already exists.', taken: 'This unit already has a lease for these dates.', loading: 'Loading…', pw_t: 'Choose a new password', pw_p: 'For your security, set your own password before you continue. At least 8 characters, with letters and digits.',
      pw_new: 'New password', pw_again: 'Repeat the password', pw_mismatch: 'The two passwords do not match.', pw_rule: 'At least 8 characters, with letters and digits.', pw_ok: 'Password changed.',
      auto_act: 'A lease becomes active by itself on its start date.', acc_part: 'Saved, but the login account was not created: ', open_file: 'Open file', no_profile: 'This login has no profile in the company. Contact the administrator.',
      file_bad: 'The file was refused: its content does not match an allowed type (JPG, PNG, WEBP or PDF).', stale: 'Someone changed this record meanwhile. It was reloaded; check and try again.',
      trial_note: 'Trial version with made-up data. Do not enter real people or documents.',
      session_end: 'Your session ended. Please sign in again.',
      login_hint: 'Accounts are created by the company management. Forgot your password? Contact the management.', visit_t: 'Browse homes for rent',
      sup_none: 'The management has not added a support contact yet.', sup_admin: 'Add the support phone and email in Settings. Users see them on the help and account pages.',
      sup_t: 'Support contact', sup_ph: 'Support phone', sup_em: 'Support email',
      del_done: 'Your sign-in was switched off and you were signed out. The management will erase your personal data as the privacy policy says.',
      del_web: 'To delete your account: sign in, open Account and privacy, then Delete account. Your sign-in stops at once and your personal data is then erased. If you cannot sign in, contact support below; we verify that the account is yours, then delete it.',
      report_login: 'Sign in to report.', sample_live: 'Figures come from the payments recorded on the server.', no_vacant: 'There is no vacant unit that is not listed already.',
      pick_unit: 'Vacant unit', list_p: 'The listing shows the unit details and rent from the unit record. Edit the unit to change them.' },
    ar: { rp_t: 'المجاميع من الخادم (موثّقة)', rp_col: 'المحصّل', rp_out: 'المتبقي', rp_over: 'المتأخر', rp_pend: 'إيصالات بانتظار المراجعة', rp_exp: 'المصاريف', rp_net: 'صافي الدخل', rp_cred: 'مدفوع مقدمًا (رصيد)', rp_rev: 'دفعات معكوسة', rp_note: 'يحسبها الخادم من سجل الدفعات، مع الدفعات الجزئية والمقدمة والمعكوسة. الأرقام أدناه تقدير سريع على هذا الجهاز.', actual_cost: 'التكلفة الفعلية', actual_cost_h: 'المبلغ النهائي المدفوع لهذه الصيانة. يُسجَّل ضمن مصاريف البناية وتقرير المالك.', not_live: 'هذه العملية غير مربوطة بالخادم بعد. لم يُحفظ شيء.', srv: 'رفض الخادم هذا الطلب', net: 'تعذّر الاتصال بالخادم. تحقق من الاتصال وحاول مجددًا.',
      dup: 'موجود مسبقًا.', taken: 'هذه الوحدة عليها عقد في نفس التواريخ.', loading: 'جار التحميل…', pw_t: 'اختر كلمة مرور جديدة', pw_p: 'لأمانك، اختر كلمة مرور خاصة بك قبل المتابعة. 8 أحرف على الأقل، فيها حروف وأرقام.',
      pw_new: 'كلمة المرور الجديدة', pw_again: 'أعد كتابة كلمة المرور', pw_mismatch: 'كلمتا المرور غير متطابقتين.', pw_rule: '8 أحرف على الأقل، فيها حروف وأرقام.', pw_ok: 'تم تغيير كلمة المرور.',
      auto_act: 'يتفعّل العقد تلقائيًا في تاريخ بدايته.', acc_part: 'تم الحفظ، لكن لم يُنشأ حساب الدخول: ', open_file: 'فتح الملف', no_profile: 'هذا الحساب غير مرتبط بالشركة. تواصل مع المدير.',
      file_bad: 'رُفض الملف: محتواه لا يطابق نوعًا مسموحًا (JPG أو PNG أو WEBP أو PDF).', stale: 'عدّل شخص آخر هذا السجل للتو. أُعيد تحميله؛ راجعه وحاول مجددًا.',
      trial_note: 'نسخة تجربة ببيانات غير حقيقية. لا تُدخل أشخاصًا أو وثائق حقيقية.',
      session_end: 'انتهت الجلسة. سجّل الدخول مجددًا.',
      login_hint: 'الحسابات تنشئها إدارة الشركة. نسيت كلمة المرور؟ تواصل مع الإدارة.', visit_t: 'تصفّح العقارات للإيجار',
      sup_none: 'لم تُضف الإدارة وسيلة تواصل للدعم بعد.', sup_admin: 'أضف هاتف الدعم وبريده من الإعدادات. يظهران للمستخدمين في صفحات المساعدة والحساب.',
      sup_t: 'التواصل مع الدعم', sup_ph: 'هاتف الدعم', sup_em: 'بريد الدعم',
      del_done: 'أُوقف دخولك وخرجت من الحساب. ستحذف الإدارة بياناتك الشخصية كما توضح سياسة الخصوصية.',
      del_web: 'لحذف حسابك: سجّل الدخول، افتح «الحساب والخصوصية»، ثم «حذف الحساب». يتوقف دخولك فورًا ثم تُحذف بياناتك الشخصية. إذا لم تستطع الدخول، تواصل مع الدعم أدناه؛ نتحقق أن الحساب لك ثم نحذفه.',
      report_login: 'سجّل الدخول لتتمكن من الإبلاغ.', sample_live: 'الأرقام من الدفعات المسجلة على الخادم.', no_vacant: 'لا توجد وحدة شاغرة غير معروضة.',
      pick_unit: 'الوحدة الشاغرة', list_p: 'يعرض الإعلان تفاصيل الوحدة وإيجارها من سجل الوحدة. عدّل الوحدة لتغييرها.' }
  };
  function lt(k) { return (ar() ? TX.ar : TX.en)[k] || k; }
  T.sample = [TX.en.sample_live, TX.ar.sample_live]; T.signin_hint = [TX.en.login_hint, TX.ar.login_hint];
  T.pw_proto = ['The password is stored encrypted. Once saved, nobody can read it, not even the administrator; it can only be replaced.', 'تُحفظ كلمة المرور مشفّرة. بعد حفظها لا يستطيع أحد قراءتها، ولا حتى المدير، ويمكن استبدالها فقط.'];
  T.demoph = ['Shown to users on the help and account pages. Change it below.', 'يظهر للمستخدمين في صفحات المساعدة والحساب. غيّره من الأسفل.'];

  var st = document.createElement('style');
  st.textContent = 'body.busy{cursor:progress}body.busy #sheet .sh_f .btn,body.busy form button[type=submit]{opacity:.6;pointer-events:none}';
  document.head.appendChild(st);

  /* ---------- Errors: say what happened, never hide it ---------- */
  /* Server refusals in plain Arabic (the English text is the server's own wording). Longest match first. */
  var SRV_AR = [["amounts in iraqi dinars are whole numbers", "المبالغ بالدينار العراقي أرقام صحيحة بدون كسور."],
    ["an account with a balance cannot be switched off; move its balance with a journal entry first", "لا يمكن إيقاف حساب عليه رصيد. انقل رصيده بقيد يومية أولا."],
    ["the only administrator cannot delete this account; add another administrator first", "لا يمكن حذف حساب المدير الوحيد. أضف مديرًا آخر أولا."], ["a building with this name and address, or a duplicate unit number, already exists", "توجد بناية بالاسم والعنوان نفسيهما أو رقم وحدة مكرر."], ["payment amounts and details cannot be edited; reverse and record a correction", "لا يمكن تعديل الدفعة. اعكسها وسجّل دفعة صحيحة."], ["receipts and invoices are kept as financial records", "الإيصالات والفواتير تُحفظ كسجلات مالية."], ["permission denied: confirming needs payment approval permission", "تأكيد الدفعة يحتاج صلاحية اعتماد المدفوعات."], ["a rent change applies from the current month or later", "تغيير الإيجار يسري من الشهر الحالي أو بعده."], ["move or archive the owner's buildings before erasing", "انقل بنايات المالك أو أرشفها قبل المسح."], ["permission denied: only the building owner approves", "الموافقة لمالك البناية فقط."], ["tenant has not consented to an internal evaluation", "المستأجر لم يوافق على التقييم الداخلي."], ["move-out date must be on or after the start date", "تاريخ الإخلاء يجب أن يكون في تاريخ البداية أو بعده."], ["someone else changed this evaluation; reload it", "غيّر شخص آخر هذا التقييم. أعد التحميل وحاول مجددًا."], ["unit and tenant must belong to the same company", "الوحدة والمستأجر يجب أن يتبعا الشركة نفسها."], ["only an active fixed-term lease can be renewed", "يمكن تجديد العقد الفعّال محدد المدة فقط."], ["end date is in the past; end the lease instead", "تاريخ النهاية في الماضي. استخدم إنهاء العقد بدلا من ذلك."], ["this unit already has a lease for these dates", "هذه الوحدة عليها عقد في هذه التواريخ."], ["this owner has no working login", "هذا المالك ليس لديه حساب دخول، فلن يصله الإيصال داخل التطبيق. اطبعه ليوقّع عليه."], ["this payment was cancelled", "ألغت الشركة هذه الدفعة. الإيصال لم يعد معتمدا."], ["idempotency key reused with different details", "المحاولة الأولى انحفظت بتفاصيل مختلفة. أغلق هذه النافذة وراجع السجل قبل أن تسجل مرة ثانية."], ["new dates overlap another lease on this unit", "التواريخ الجديدة تتداخل مع عقد آخر على هذه الوحدة."], ["payments are never deleted; reverse instead", "لا تُحذف الدفعات. استخدم العكس بدلا من ذلك."], ["only the administrator changes this policy", "المدير فقط يغيّر هذه السياسة."], ["identity files belong to a tenant or owner", "وثائق الهوية تخص مستأجرًا أو مالكًا."], ["the building has active or pending leases", "في البناية عقود فعّالة أو معلّقة."], ["only pending or active leases can change", "يمكن تعديل العقود الفعّالة أو المعلّقة فقط."], ["you cannot grant a right you do not hold", "لا يمكنك منح صلاحية لا تملكها."], ["only a confirmed payment can be reversed", "يمكن عكس الدفعة المؤكَّدة فقط."], ["linked record belongs to another company", "السجل المرتبط يتبع شركة أخرى."], ["write the notice (up to 500 characters)", "اكتب التنبيه (حتى 500 حرف)."], ["write a message (up to 2000 characters)", "اكتب الرسالة (حتى 2000 حرف)."], ["the unit has an active or pending lease", "على الوحدة عقد فعّال أو معلّق."], ["end the tenant's lease before archiving", "يجب إنهاء عقد المستأجر قبل الأرشفة."], ["only work in progress can be completed", "يمكن إنجاز الأعمال الجارية فقط."], ["only a pending lease can be cancelled", "يمكن إلغاء العقد المعلّق فقط."], ["no consent to keep identity documents", "لا توجد موافقة على حفظ وثائق الهوية."], ["messaging is blocked for this account", "المراسلة موقوفة لهذا الحساب."], ["end the tenant's lease before erasing", "يجب إنهاء عقد المستأجر قبل المسح."], ["terms are limited to 4000 characters", "شروط العقد حتى 4000 حرف."], ["payment date cannot be in the future", "تاريخ الدفع لا يمكن أن يكون في المستقبل."], ["nobody changes their own permissions", "لا يمكن لأحد تغيير صلاحياته بنفسه."], ["request is not waiting for approval", "الطلب ليس بانتظار الموافقة."], ["choose this month or an earlier one", "اختر هذا الشهر أو شهرًا سابقًا."], ["too many requests; try again later", "طلبات كثيرة. حاول لاحقًا."], ["too many messages; try again later", "رسائل كثيرة. حاول لاحقًا."], ["this file is already attached here", "هذا الملف مرفق هنا مسبقًا."], ["end date must be after start date", "يجب أن يكون تاريخ النهاية بعد تاريخ البداية."], ["request cannot be cancelled now", "لا يمكن إلغاء الطلب الآن."], ["start date too far in the past", "تاريخ البداية قديم جدًا."], ["offer must be between 0 and 50", "العرض بين 0 و50٪."], ["this lease is already renewed", "هذا العقد مُجدَّد مسبقًا."], ["payment date before the lease", "تاريخ الدفع قبل بداية العقد."], ["every criterion needs a score", "أعط درجة لكل معيار."], ["document to replace not found", "المستند المراد استبداله غير موجود."], ["unit is not in this building", "الوحدة ليست في هذه البناية."], ["say what should be corrected", "اكتب ما يجب تصحيحه."], ["only an active lease can end", "يمكن إنهاء العقد الفعّال فقط."], ["invalid photo count or month", "عدد الصور أو الشهر غير صحيح."], ["fee must be between 0 and 50", "النسبة بين 0 و50٪."], ["date cannot be in the future", "التاريخ لا يمكن أن يكون في المستقبل."], ["a receipt belongs to a lease", "الإيصال يجب أن يرتبط بعقد."], ["termination reason required", "اكتب سبب الإنهاء."], ["move-out date too far ahead", "تاريخ الإخلاء بعيد جدًا."], ["estimate cannot be negative", "التقدير لا يمكن أن يكون سالبًا."], ["file must be 10 MB or less", "حجم الملف يجب ألا يتجاوز 10 ميغابايت."], ["request cannot start from", "لا يمكن بدء العمل على الطلب في حالته الحالية."], ["nobody assigns themselves", "لا يمكن لأحد تعيين نفسه."], ["amount cannot be negative", "المبلغ لا يمكن أن يكون سالبًا."], ["period outside the lease", "الفترة خارج مدة العقد."], ["amount must be positive", "يجب أن يكون المبلغ أكبر من صفر."], ["cost cannot be negative", "التكلفة لا يمكن أن تكون سالبة."], ["only the administrator", "هذا الإجراء للمدير فقط."], ["text version required", "نص الموافقة مطلوب."], ["rent must be positive", "يجب أن يكون الإيجار أكبر من صفر."], ["lease has not started", "العقد لم يبدأ بعد."], ["invalid document kind", "نوع المستند غير صحيح."], ["file type not allowed", "نوع الملف غير مسموح (JPG أو PNG أو WEBP أو PDF)."], ["use archive_building", "استخدم أرشفة البناية بدل الحذف."], ["no exchange rate set", "لم يُحدَّد سعر الصرف بعد."], ["score must be 1 to 5", "الدرجة من 1 إلى 5."], ["period too far ahead", "الفترة بعيدة جدًا في المستقبل."], ["invalid signing date", "تاريخ التوقيع غير صحيح."], ["start date required", "تاريخ البداية مطلوب."], ["lease is not active", "العقد غير فعّال."], ["QR must be an image", "رمز QR يجب أن يكون صورة."], ["employee not found", "الموظف غير موجود."], ["building not found", "البناية غير موجودة."], ["payment is already", "حالة الدفعة لا تسمح بهذا الإجراء."], ["invalid lease term", "مدة العقد غير صحيحة."], ["use archive_tenant", "استخدم أرشفة المستأجر بدل الحذف."], ["request is already", "الطلب مُعالَج مسبقًا."], ["document not found", "المستند غير موجود."], ["request not found", "الطلب غير موجود."], ["payment not found", "الدفعة غير موجودة."], ["request is closed", "الطلب مغلق."], ["receipt not found", "الإيصال غير موجود."], ["expense not found", "المصروف غير موجود."], ["already_has_login", "لهذا الشخص حساب دخول مسبقًا."], ["invalid currency", "العملة غير صحيحة."], ["upload not found", "الملف المرفوع غير موجود."], ["tenant not found", "المستأجر غير موجود."], ["receipt required", "الإيصال مطلوب."], ["invalid end kind", "نوع الإنهاء غير صحيح."], ["invalid checksum", "الملف تالف. أعد اختياره."], ["amount too large", "المبلغ كبير جدًا."], ["already reversed", "معكوسة مسبقًا."], ["write the notice", "اكتب التنبيه."], ["reason required", "اكتب السبب."], ["lease not found", "العقد غير موجود."], ["owner not found", "المالك غير موجود."], ["username_taken", "اسم المستخدم مستخدم من قبل."], ["unit not found", "الوحدة غير موجودة."], ["invalid period", "الفترة غير صحيحة."], ["not signed in", "انتهت الجلسة. سجّل الدخول مرة أخرى."], ["email_taken", "البريد الإلكتروني مستخدم من قبل."], ["not found", "غير موجود."], ["unknown", "قيمة غير معروفة."], ["choose", "اختر قيمة صحيحة."]];
  /* Accounting refusals (migration 20261226000100) */
  // double-entry ledger (migration 20261227000100); put before the shorter generic prefixes so they win
  SRV_AR = [
    ["a built-in account cannot be switched off", "لا يمكن إيقاف حساب أساسي في الدليل."],
    ["a cash count cannot be edited; count again", "لا يُعدَّل جرد المال؛ سجّل جردًا جديدًا."],
    ["a cash count in this month shows a difference; fix it or have the administrator accept it", "في هذا الشهر جرد فيه فرق؛ صحّحه أو ليعتمده المدير."],
    ["a journal entry needs at least two lines", "القيد يحتاج سطرين على الأقل."],
    ["a lease is only set when the tenant pays", "يُحدَّد العقد فقط عندما يتحمل المستأجر المصروف."],
    ["a refund cannot be more than the tenant", "المبلغ المُرجَع لا يمكن أن يتجاوز ما دفعه المستأجر."],
    ["a reversal cannot be reversed; post a new entry", "لا يُعكس قيد عكسي؛ سجّل قيدًا جديدًا."],
    ["account not found", "الحساب غير موجود."],
    ["cash counts are never deleted", "لا يُحذف جرد المال."],
    ["debits and credits must be equal", "يجب أن يتساوى المدين والدائن."],
    ["each line has either a debit or a credit", "كل سطر إما مدين أو دائن."],
    ["enter the counted amount", "أدخل المبلغ المعدود."],
    ["entry period must be the month of its date", "فترة القيد يجب أن تكون شهر تاريخه."],
    ["financial records are never deleted; reverse instead", "لا تُحذف السجلات المالية؛ استخدم العكس."],
    ["financial records cannot be edited; reverse and record a correction", "لا تُعدَّل السجلات المالية؛ اعكسها وسجّل تصحيحًا."],
    ["grace days must be between 0 and 60", "أيام السماح بين 0 و60."],
    ["idempotency key required", "أعد المحاولة."],
    ["incomplete journal entry", "القيد غير مكتمل."],
    ["invalid report", "تقرير غير صالح."],
    ["journal entries are never deleted; reverse instead", "لا تُحذف القيود؛ استخدم القيد العكسي."],
    ["journal entries cannot be edited; post a reversal and a correction", "لا تُعدَّل القيود؛ سجّل قيدًا عكسيًا ثم قيد تصحيح."],
    ["journal entry not found", "القيد غير موجود."],
    ["journal entry total does not match its lines", "مجموع القيد لا يطابق أسطره."],
    ["more than the costs this tenant has to repay", "المبلغ أكبر من التكاليف المطلوبة من هذا المستأجر."],
    ["nothing to accept", "لا يوجد فرق لاعتماده."],
    ["only the company accounts can record an expense the company pays", "فقط صلاحية حسابات الشركة تسجّل مصروفًا تتحمله الشركة."],
    ["payment date already recorded", "تاريخ الدفع مسجّل مسبقًا."],
    ["this expense is already paid", "هذا المصروف مدفوع مسبقًا."],
    ["rent obligations are never edited; record a debt reduction or an adjustment", "لا تُعدَّل استحقاقات الإيجار؛ سجّل تخفيض دين أو تسوية."],
    ["sub-accounts can be added under the company", "تُضاف الحسابات الفرعية تحت حسابات الشركة فقط."],
    ["the billing cycle can only be chosen before the first rent falls due", "دورة الفوترة تُختار قبل أول استحقاق فقط."],
    ["the books do not match the statements", "القيود لا تطابق الكشوف؛ لا يمكن الإغلاق قبل معالجة الفرق."],
    ["the end month must be on or after the start month", "شهر النهاية يجب أن يكون في شهر البداية أو بعده."],
    ["the payment date must be between the expense date and today", "تاريخ الدفع بين تاريخ المصروف واليوم."],
    ["too many sub-accounts", "عدد الحسابات الفرعية كبير جدًا."],
    ["unbalanced journal entry", "القيد غير متوازن."],
    ["void or reverse the original record instead", "ألغ أو اعكس السجل الأصلي بدلا من ذلك."],
    ["write the account name", "اكتب اسم الحساب."],
    ["choose a cash or bank account", "اختر الكاش أو الماستر كارد / تحويل."],
    ["choose revenue or expense", "اختر إيراد أو مصروف."],
    ["choose who pays this expense", "اختر من يتحمل هذا المصروف."],
    ["choose how advance payments are treated", "اختر طريقة معاملة الدفعات المقدمة."],
    ["choose monthly, every 2, 3 or 6 months, or yearly", "اختر شهري أو كل شهرين أو 3 أو 6 أشهر أو سنوي."],
    ["choose the main account", "اختر الحساب الرئيسي."],
    ["choose a date up to today", "اختر تاريخًا حتى اليوم."],
    ["choose at most 10 years", "اختر 10 سنوات كحد أقصى."],
    ["only the administrator can accept a difference", "فقط المدير يعتمد الفرق."],
    ["only the administrator changes the chart of accounts", "فقط المدير يغيّر دليل الحسابات."]
  ].concat(SRV_AR);
  var SRV_RE = [[/^account \S+ cannot be posted to/i, 'لا يُرحَّل على حساب رئيسي؛ اختر حسابًا فرعيًا.'], [/^account \S+ is moved only by the app/i, 'هذا الحساب يتحرك من التطبيق فقط (أموال المالكين أو العمولة).'], [/^choose an? \S+ account/i, 'اختر حسابًا من النوع الصحيح.']];
  SRV_AR = SRV_AR.concat([["only the administrator changes this policy", "فقط المدير يغيّر هذه السياسة."], ["only the administrator can reopen a closed month", "فقط المدير يعيد فتح شهر مغلق."],
    ["only the administrator grants this", "المدير وحده يمنح هذه الصلاحية."], ["nobody changes their own", "لا يمكن لأحد تغيير صلاحياته أو بناياته بنفسه."],
    ["you cannot change this for somebody who has more than you, or give more than you have", "لا يمكنك تعديل من عنده أكثر منك، ولا منح ما ليس عندك."], ["you cannot grant a right you do not hold", "لا يمكنك منح صلاحية ليست عندك."],
    ["only the administrator", "هذا الإجراء للمدير فقط."], ["this amount is too small", "المبلغ صغير جدًا: قيمته صفر بعملة البناية."],
    ["the rent is too large", "الإيجار كبير جدًا. تأكد من عدد الأصفار."],
    ["the exchange rate must be between 100 and 100000", "سعر الصرف يجب أن يكون بين 100 و100000 دينار للدولار."],
    ["write the percentage with at most two decimals", "اكتب النسبة برقمين فقط بعد الفاصلة."],
    ["the percentage must be between 0 and 100", "النسبة يجب أن تكون بين 0 و100."],
    ["choose how the commission is calculated", "اختر طريقة احتساب العمولة."], ["choose the month the rate starts", "اختر شهر بدء النسبة."], ["start month too far ahead", "شهر البدء بعيد جدًا."],
    ["a new rate starts this month or later; past months keep their rate", "النسبة الجديدة تبدأ من هذا الشهر أو بعده؛ الأشهر السابقة تبقى على نسبتها."],
    ["a rate already starts in this month", "توجد نسبة تبدأ في هذا الشهر."], ["commission rates are never edited; add a new rate from a later month", "لا تُعدّل نسب العمولة؛ أضف نسبة جديدة من شهر لاحق."],
    ["a rate that has started cannot be removed; add a new rate from a later month", "لا يمكن حذف نسبة بدأ تطبيقها؛ أضف نسبة جديدة من شهر لاحق."],
    ["list each owner and share", "اذكر كل مالك وحصته."], ["new shares start this month or later; past months keep their shares", "الحصص الجديدة تبدأ من هذا الشهر أو بعده؛ الأشهر السابقة تبقى على حصصها."],
    ["shares already start in this month", "توجد حصص تبدأ في هذا الشهر."], ["each share must be more than 0 and at most 100", "كل حصة يجب أن تكون أكبر من 0 وحتى 100."],
    ["the shares must add up to 100", "مجموع الحصص يجب أن يكون 100."], ["each owner once", "كل مالك مرة واحدة فقط."], ["name required", "الاسم مطلوب."],
    ["invalid category code", "رمز الفئة غير صالح: حروف إنجليزية صغيرة وأرقام وشرطة سفلية."], ["invalid category", "فئة غير صالحة."], ["this code is already used", "هذا الرمز مستخدم."],
    ["invalid record type", "نوع السجل غير صالح."], ["date too far in the past", "التاريخ قديم جدًا."], ["write a short description", "اكتب وصفًا قصيرًا."], ["invalid direction", "اتجاه غير صالح."],
    ["choose a revenue category", "اختر فئة إيراد."], ["choose an expense category", "اختر فئة مصروف."], ["this owner has no share in the building", "هذا المالك ليست له حصة في البناية."],
    ["a refund cannot be more than the tenant's credit", "لا يمكن أن يتجاوز المبلغ المُرجَع رصيد المستأجر الدائن."], ["a debt reduction cannot be more than what the tenant owes", "لا يمكن أن يتجاوز التخفيض دين المستأجر."],
    ["already voided", "أُلغي مسبقًا."], ["choose this month or an earlier one", "اختر هذا الشهر أو شهرًا سابقًا."], ["invalid payment method", "طريقة دفع غير صالحة."],
    ["a building is in this area", "أكو بناية بهذه المنطقة، ما تنحذف."],
    ["area not found", "المنطقة غير موجودة."],
    ["the area needs a governorate and a name", "المنطقة تحتاج محافظة واسمًا من حرفين إلى 60 حرفًا."],
    ["too many areas", "عدد المناطق المضافة وصل الحد الأعلى."],
    ["a decided request cannot be changed", "لا يُعدَّل طلب تم البتّ فيه."],
    ["this request was already decided", "تم البتّ في هذا الطلب مسبقًا."],
    ["this expense needs the manager", "هذا المصروف يحتاج موافقة المدير قبل دفعه."],
    ["this expense was cancelled", "هذا المصروف ملغى."],
    ["nothing was changed", "لم يتغير أي شيء في السجل."],
    ["the wrong record belongs to an earlier month", "السجل الخطأ يعود لشهر سابق: اجعل تاريخ التصحيح في الشهر الحالي."],
    ["this record cannot be corrected here", "لا يمكن تصحيح هذا السجل هنا؛ ألغه وسجّله من جديد."],
    ["the corrected record was not posted", "لم يُسجَّل السجل المصحح. لم يتغير شيء."],
    ["reverse the payments of this item first", "ألغِ دفعات هذا البند أولًا."],
    ["the amount is more than what is still open", "المبلغ أكبر من المتبقي."],
    ["this account holds less than the amount to transfer", "رصيد هذا الحساب أقل من المبلغ المراد تحويله."],
    ["this entry already has a document", "لهذا القيد مستند مرفق مسبقًا."],
    ["this file supports a posted record", "هذا الملف مستند لسجل محاسبي ويبقى معه."],
    ["use the building's currency", "استخدم عملة البناية."],
    ["the chosen buildings do not belong to the chosen owners", "البنايات المختارة لا تعود للملاك المختارين."],
    ["invalid filter", "اختيار التصفية غير صحيح."],
    ["invalid selection", "الاختيار غير صحيح."],
    ["invalid target", "الاختيار غير صحيح."],
    ["not_found", "غير موجود."],
    ["invalid payment status change", "لا يمكن تغيير حالة هذه الدفعة بهذا الشكل."],
    ["append-only table", "لا يمكن تعديل هذا السجل أو حذفه."],
    ["approval requests are never deleted", "لا تُحذف طلبات الموافقة."],
    ["this opening debt is already recorded", "هذا الدين الافتتاحي مسجّل. اكتب وصفًا مختلفًا إذا كان دينًا ثانيًا."],
    ["this month is closed; the administrator must reopen it first", "هذا الشهر مغلق؛ يجب أن يعيد المدير فتحه أولا."],
    ["this month is under review; reopen it to add or change records", "هذا الشهر قيد المراجعة؛ أعد فتحه لإضافة السجلات أو تغييرها."],
    ["only a month that has ended can be reviewed or closed", "لا يُراجع أو يُغلق إلا شهر انتهى."], ["close the earlier months first", "أغلق الأشهر السابقة أولا."],
    ["confirm or reject the receipts waiting for review in this month first", "أكّد أو ارفض الإيصالات المنتظرة في هذا الشهر أولا."], ["reopen the later months first", "أعد فتح الأشهر اللاحقة أولا."],
    ["reopen the month first", "أعد فتح الشهر أولا."], ["financial records are never deleted; void instead", "السجلات المالية لا تُحذف؛ ألغ السجل بدلا من ذلك."],
    ["financial records cannot be edited; void and record a correction", "لا تُعدّل السجلات المالية؛ ألغ السجل وسجّل تصحيحًا."], ["closed statements cannot be changed", "لا يمكن تغيير كشوف الأشهر المغلقة."],
    ["closed statements are never deleted", "لا تُحذف كشوف الأشهر المغلقة."], ["choose at most 10 years", "اختر 10 سنوات كحد أقصى."], ["invalid status", "حالة غير صالحة."]])
    .sort(function (a, b) { return b[0].length - a[0].length; });
  function errMsg(e) {
    if (!e) return lt('srv');
    var c = e.code || '', m = e.message || String(e);
    if (e.name === 'TypeError' || /Failed to fetch|NetworkError|fetch failed/i.test(m)) return lt('net');
    if (c === '42501' || /permission denied|row-level security/i.test(m)) return t('noperm');
    if (c === '23P01') return lt('taken');
    if (c === '23505') return lt('dup');
    if (c === '40001') return lt('stale');
    if (c === 'file_rejected') return lt('file_bad');
    if (c === '54000') return ar() ? 'طلبات كثيرة. حاول لاحقًا.' : 'Too many requests. Try again later.';
    var lm = m.toLowerCase(), hit = SRV_AR.find(function (z) { return lm.indexOf(z[0].toLowerCase()) === 0; });
    if (!hit) hit = SRV_RE.filter(function (z) { return z[0].test(m); }).map(function (z) { return [m, z[1]]; })[0];
    if (hit) return ar() ? hit[1] : m.charAt(0).toUpperCase() + m.slice(1) + (/[.!?]$/.test(m) ? '' : '.');
    return lt('srv') + ': ' + m;
  }
  function fail(e) { if (e && e.code === '40001') reload().catch(function () {}); return errMsg(e); }

  async function rpc(name, args) { var r = await sb.rpc(name, args || {}); if (r.error) throw r.error; return r.data; }
  /* Reads a whole table in pages. The API returns at most a fixed number of rows per request (1,000 on Supabase),
     so a single request would silently drop rows beyond it. The first page also asks for the exact count. */
  var ORDER = { employee_permissions: ['employee_id', 'module'], building_staff: ['building_id', 'employee_id'], unit_staff: ['unit_id', 'employee_id'], evaluation_criteria: ['key'], owner_internal: ['owner_id'] };
  async function q(tbl, sel, flt) {
    var out = [], total = null, f = flt || function (b) { return b; };
    for (;;) {
      var b = f(sb.from(tbl).select(sel || '*', total === null ? { count: 'exact' } : undefined));
      (ORDER[tbl] || ['id']).forEach(function (c) { b = b.order(c); });
      var r = await b.range(out.length, out.length + 999);
      if (r.error) { if (r.error.code === '42501') return []; throw r.error; }
      if (total === null) total = r.count;
      out = out.concat(r.data || []);
      if (!r.data || !r.data.length || total === null || out.length >= total) return out;
      /* A long table: the rest is read in four parts side by side, each going on after the last record it has. A record added or
         removed meanwhile can then neither be missed nor come twice, as it could with numbered pages. */
      if (!ORDER[tbl] && total > 3000 && /^[0-9a-f-]{36}$/.test(out[0].id)) return [].concat.apply([], await Promise.all(['0', '4', '8', 'c'].map(function (a, i, all) { return part(tbl, sel, f, a, all[i + 1]); })));
    }
  }
  async function part(tbl, sel, f, from, to) {
    var z = '0000000-0000-0000-0000-000000000000', out = [], last = null;
    for (;;) {
      var b = f(sb.from(tbl).select(sel || '*')); b = last ? b.gt('id', last) : b.gte('id', from + z); if (to) b = b.lt('id', to + z);
      var r = await b.order('id').limit(1000); if (r.error) throw r.error;
      if (!r.data || !r.data.length) return out; out = out.concat(r.data); last = r.data[r.data.length - 1].id;
    }
  }
  /* What a person with limited sight may see, read page after page: each page goes on after the last record of the one before */
  async function seenAll(tbl, args, sel) {
    for (var out = [], last = null; ;) {
      var b = sb.rpc('seen_' + tbl, Object.assign({}, args, { p_after: last, p_limit: 1000 })); if (sel) b = b.select(sel);
      var r = await b; if (r.error) throw r.error;
      if (!r.data || !r.data.length) return out; out = out.concat(r.data); last = r.data[r.data.length - 1].id;
    }
  }
  /* Same for functions that return rows */
  async function rpcAll(name, args) {
    var out = [], total = null;
    for (;;) {
      var r = await sb.rpc(name, args || {}, total === null ? { count: 'exact' } : undefined).range(out.length, out.length + 999);
      if (r.error) throw r.error;
      if (total === null) total = r.count;
      out = out.concat(r.data || []);
      if (!r.data || !r.data.length || total === null || out.length >= total) return out;
    }
  }
  async function ins(tbl, row) { var r = await sb.from(tbl).insert(row).select().single(); if (r.error) throw r.error; return r.data; }
  async function upd(tbl, id, row) { var r = await sb.from(tbl).update(row).eq('id', id).select(); if (r.error) throw r.error; if (!r.data || !r.data.length) throw { code: '42501', message: 'permission denied' }; return r.data[0]; }
  async function fn(name, body) {
    var s = (await sb.auth.getSession()).data.session;
    var r = await fetch(CFG.url + '/functions/v1/' + name, { method: 'POST', headers: { apikey: CFG.anonKey, authorization: 'Bearer ' + (s ? s.access_token : CFG.anonKey), 'content-type': 'application/json' }, body: JSON.stringify(body) });
    var j = null; try { j = await r.json(); } catch (x) { j = {}; }
    if (!r.ok) throw { code: j.error || String(r.status), message: j.message || j.error || ('HTTP ' + r.status) };
    return j;
  }
  function uuid() { return crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = crypto.getRandomValues(new Uint8Array(1))[0] % 16; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); }
  async function sha256Hex(buf) { var h = await crypto.subtle.digest('SHA-256', buf); return Array.prototype.map.call(new Uint8Array(h), function (b) { return b.toString(16).padStart(2, '0'); }).join(''); }
  async function loginEmail(id) {
    id = id.trim().toLowerCase();
    if (id.indexOf('@') >= 0) return rpc('login_alias', { p_login: id });
    return (await sha256Hex(new TextEncoder().encode('thiqa-login:' + id))).slice(0, 40) + '@login.thiqa.invalid';
  }
  function phoneE164(p) { p = String(p || '').trim(); if (!p) return null; var d = p.replace(/\D/g, ''); if (p.charAt(0) !== '+' && d.charAt(0) === '0') d = '964' + d.slice(1); return '+' + d; }
  function okPw2(p) { return p.length >= 8 && /[A-Za-z]/.test(p) && /[0-9]/.test(p); }
  function busy(on) { LV.busy = on; document.body.classList.toggle('busy', on); }

  /* ---------- Files: keep the real file so its exact bytes are uploaded ---------- */
  var readFile0 = window.readFile;
  window.readFile = function (f, cb) { readFile0(f, function (r) { if (r) r.file = f; cb(r); }); };
  async function fileBytes(f) {
    if (f.file) return { buf: await f.file.arrayBuffer(), mime: f.file.type || f.type, name: f.file.name || f.n };
    if (f.src) { var b = await (await fetch(f.src)).arrayBuffer(); return { buf: b, mime: 'image/jpeg', name: f.n }; }
    throw { message: 'file is empty' };
  }
  async function upload(f, kind, entity, entityId, replaces) {
    var x = await fileBytes(f);
    var doc = await rpc('begin_upload', { p_kind: kind, p_entity: entity, p_entity_id: entityId, p_file_name: x.name, p_mime: x.mime, p_size: x.buf.byteLength, p_sha256: await sha256Hex(x.buf), p_replaces: replaces || null });
    var u = await sb.storage.from(BUCKET).upload(doc.path, new Blob([x.buf], { type: x.mime }), { contentType: x.mime, upsert: false });
    if (u.error) throw u.error;
    await fn('finalize-upload', { document_id: doc.id });
    return doc;
  }
  LV.q = q; LV.upload = upload; LV.uuid = uuid; LV.rpc = rpc; LV.rpcAll = rpcAll;

  /* ---------- Load: server rows into the shapes the screens already use ---------- */
  var SAMPLE = ['owners', 'buildings', 'units', 'tenants', 'leases', 'pays', 'ratings', 'employees', 'maint', 'tasks', 'msgs', 'nts', 'log', 'rpts', 'reqs', 'listings', 'criteria'];
  function blank() {
    SAMPLE.forEach(function (k) { D[k] = []; });
    D.admin = { id: 'admin', en: 'Administrator', ar: 'المدير', user: '', email: '', on: true, acc: 1 };
    LV.rep = {}; D.qr = null; D.acct = ''; D.demoTenant = null; D.lid = 1; S.cons = {}; LV.me = null; LV.profiles = {}; LV.docs = {};
  }
  blank();

  function day(ts) { return ts ? String(ts).slice(0, 10) : ''; }
  function gvIdx(city, dist) {
    var g = GV.findIndex(function (x) { return x[0] === city || x[1] === city; }); if (g < 0) g = 0;
    var d = GV[g][2].findIndex(function (x) { return x[0] === dist || x[1] === dist; });
    if (d < 0 && dist) d = GV[g][2].push([dist, dist, '', 1]) - 1; // an area that was removed is shown by its name, not as another one
    return [g, d < 0 ? 0 : d];
  }
  var COND = { excellent: 95, good: 80, fair: 60, needs_work: 40 };
  function condKey(n) { n = +n; return n >= 90 ? 'excellent' : n >= 70 ? 'good' : n >= 50 ? 'fair' : 'needs_work'; }
  var MST = { new: 'new', awaiting_owner: 'awaiting', approved: 'progress', in_progress: 'progress', done: 'done', rejected: 'rejected', cancelled: 'rejected' };
  function permObj(s) { var o = {}; (s || '').split('').forEach(function (a) { o[a] = 1; }); return o; }

  /* One load at a time. Two together (the sign-in pressed twice on a slow line) each added their rows, and every name and amount was there twice. */
  var loading = null, nextLoad = null;
  function load() {
    var go = function () { return loading = loadNow().finally(function () { loading = null; }); };
    if (!loading) return go();
    return nextLoad = nextLoad || loading.catch(function () {}).then(function () { nextLoad = null; return go(); });
  }
  LV.load = load;
  async function loadNow() {
    var me = await rpc('whoami'); if (!me) throw { code: 'no_profile', message: lt('no_profile') };
    LV.me = me; TODAY = me.today; CM = TODAY.slice(0, 7);
    var can = function (m) { return me.kind === 'admin' || (me.permissions && me.permissions[m] && me.permissions[m].indexOf('v') >= 0); };
    /* With something hidden by the administrator the server gives these rows with the hidden parts emptied; a direct read would leave the whole row out */
    var lim = !!(me.vis && me.vis.limited), seen = function (tbl, sel, flt) { return lim ? tbl === 'buildings' ? rpcAll('seen_buildings') : seenAll(tbl, tbl === 'payments' && !ten ? { p_from: LV.from } : {}) : q(tbl, sel, flt); };
    /* The last year of payments and whatever still waits for review; older ones are fetched by the screens that show them (LV.older).
       A tenant has few and gets all of them, asked for by name so the server does not look through the company's. */
    var ten = me.kind === 'tenant' ? me.tenant_id : null, mine = function (b) { return ten ? b.eq('tenant_id', ten) : b; }; LV.lim = lim; LV.from = addMonths(CM + '-01', -12); LV.got = {};
    var R = await Promise.all([q('organizations'), q('exchange_rates', 'iqd_per_usd,effective_at'), q('owners'), seen('buildings'), seen('units'), seen('tenants'), seen('leases', null, mine), seen('payments', PAYC, ten ? mine : function (b) { return b.or('period.gte.' + LV.from + ',paid_on.gte.' + LV.from + ',status.eq.pending'); }),
      q('maintenance_requests', null, mine), seenAll('documents', { p_receipts: !!ten }, 'id,kind,tenant_id,owner_id,building_id,unit_id,lease_id,payment_id,maintenance_id,path,file_name,mime_type,status,version,uploaded_by,created_at,album_month'),  // a receipt is looked up when it is opened
      news(), q('employees'), q('employee_permissions'), q('profiles'), q('consent_records'), q('evaluation_criteria'), q('tasks'), q('internal_notes'), q('user_requests'), q('messages'), q('owner_internal'), q('areas')]);
    var org = R[0][0] || {}, rates = R[1], owners = R[2], blds = R[3], units = R[4], tens = R[5], leases = R[6], pays = R[7], maint = R[8], docs = R[9], nts = R[10],
      emps = R[11], perms = R[12], profs = R[13], cons = R[14], crit = R[15], tasks = R[16], notes = R[17], reqs = R[18], msgs = R[19], oint = R[20] || [];
    blank(); LV.me = me; areaSync((R[21] || []).sort(function (a, b) { return a.created_at < b.created_at ? -1 : 1; }));
    LV.apprN = me.kind === 'admin' || /e/.test((me.permissions || {}).finance_approve || '') ? ((await rpc('list_expense_approvals', { p_status: 'pending' })) || []).length : 0;
    D.orgName = org.name || ''; D.acct = org.payment_account || ''; D.org = org; D.phone = org.support_phone || ''; D.supportEmail = org.support_email || '';
    rates.sort(function (a, b) { return a.effective_at < b.effective_at ? 1 : -1; }); if (rates[0]) D.rate = +rates[0].iqd_per_usd;

    /* who did it: profile id -> 'admin' or an employee/owner/tenant id, as the screens expect */
    profs.forEach(function (p) { LV.profiles[p.id] = p; });
    var who = function (pid) { var p = LV.profiles[pid]; if (!p) return null; return p.kind === 'admin' ? 'admin' : p.employee_id || p.owner_id || p.tenant_id || null; };
    var profOf = function (k, id) { return group(profs, k, id)[0]; };
    var latest = {}; cons.slice().sort(function (a, b) { return a.recorded_at < b.recorded_at ? -1 : 1; }).forEach(function (c) {
      var k = (c.tenant_id ? 't:' + c.tenant_id : c.owner_id ? 'o:' + c.owner_id : 'p:' + c.profile_id) + ':' + c.purpose; latest[k] = c; });
    var consOf = function (pre, id) {
      var g = function (pp) { var c = latest[pre + id + ':' + pp]; return c && c.granted ? 1 : 0; }, any = latest[pre + id + ':identity_documents'];
      var o = { docs: g('identity_documents'), push: 0, at: any ? day(any.recorded_at) : '', how: any ? (any.method === 'in_app' ? 'app' : 'paper') : '' };
      return o;
    };
    var acc = function (x, k, id) { var p = profOf(k, id); x.user = p ? p.username : ''; x.acc = p ? 1 : 0; x.pid = p ? p.id : null; x.accOn = p ? p.active : false; if (p && !x.email) x.email = p.contact_email || ''; return p; };

    crit.sort(function (a, b) { return a.position - b.position; }).forEach(function (c) { D.criteria.push({ k: c.key, en: c.name_en, ar: c.name_ar, on: c.active }); });
    var adminP = profs.find(function (p) { return p.kind === 'admin'; }); if (adminP) { D.admin.user = adminP.username; D.admin.email = adminP.contact_email || ''; D.admin.pid = adminP.id; }

    emps.forEach(function (e) {
      var x = { id: e.id, en: e.full_name, ar: e.full_name_ar || e.full_name, email: e.email || '', phone: e.phone || '', on: e.active, created: day(e.created_at), titleEn: e.title || '', titleAr: e.title_ar || e.title || '', perm: {}, allB: e.all_buildings };
      group(perms, 'employee_id', e.id).forEach(function (p) { var o = {}; if (p.can_view) o.v = 1; if (p.can_edit) o.e = 1; if (p.can_create) o.c = 1; if (o.v || o.e || o.c) x.perm[p.module] = o; });
      var p = acc(x, 'employee_id', e.id); if (p && !p.active) x.on = false;
      D.employees.push(x);
    });
    if (me.kind === 'staff') {
      var mine = D.employees.find(function (e) { return e.id === me.employee_id; });
      if (!mine) { mine = { id: me.employee_id, en: '', ar: '', email: '', phone: '', on: true, created: '', titleEn: '', titleAr: '', perm: {} }; D.employees.push(mine); }
      mine.perm = {}; Object.keys(me.permissions || {}).forEach(function (m) { mine.perm[m] = permObj(me.permissions[m]); }); mine.on = true;
    }
    owners.forEach(function (o) {
      var x = { id: o.id, en: o.full_name, ar: o.full_name_ar || '', phone: o.phone, phone2: o.phone2 || '', email: o.email || '', status: o.archived_at ? 'disabled' : o.status, created: day(o.created_at),
        fee: null, agree: '', note: '', noteAr: '', cons: consOf('o:', o.id), docs: [] };
      var oi = oint.find(function (z) { return z.owner_id === o.id; }); if (oi) { x.fee = oi.fee_percent != null ? +oi.fee_percent : null; x.agree = oi.agreement_date || ''; x.note = oi.note || ''; x.noteAr = oi.note_ar || ''; }
      x.blocked = o.messaging_blocked ? 1 : 0; if (o.archived_at && o.full_name === 'Deleted owner') x.deleted = 1; var p = acc(x, 'owner_id', o.id); if (p && !p.active) x.status = 'disabled';
      D.owners.push(x);
    });
    blds.filter(function (b) { return !b.archived_at; }).forEach(function (b) {
      var gd = gvIdx(b.city, b.district), us = group(units, 'building_id', b.id), per = {};
      us.forEach(function (u) { per[u.floor] = (per[u.floor] || 0) + 1; });
      D.buildings.push({ id: b.id, en: b.name, ar: b.name_ar || b.name, g: gd[0], d: gd[1], addrEn: b.address || '', addrAr: b.address_ar || b.address || '', ownerId: b.owner_id, floors: b.floors || 1,
        per: Math.max(1, Math.max.apply(null, Object.keys(per).map(function (k) { return per[k]; }).concat([1]))), cond: COND[b.condition] || 80, condEn: b.condition_note || '', condAr: b.condition_note || '',
        created: day(b.created_at), am: b.amenities || [], ty: b.property_type || '', photos: [], docs: [] });
    });
    units.filter(function (u) { return !u.archived_at && B(u.building_id); }).forEach(function (u) {
      var x = { id: u.id, b: u.building_id, label: u.label, floor: u.floor, beds: u.bedrooms || 0, baths: u.bathrooms || 0, area: +u.area_m2 || 0, rent: +u.rent || 0, cur: u.currency,
        approx: +u.approx_rent || 0, desc: u.description || '', descAr: u.description_ar || u.description || '', items: u.items || '', itemsAr: u.items_ar || u.items || '', listed: !!u.listed, avail: u.availability, ty: u.property_type };
      D.units.push(x);
      if (u.listed && u.availability !== 'unavailable') {
        var b = B(u.building_id);
        D.listings.push({ id: D.lid++, g: b.g, d: b.d, ty: uTy(x) || 'apt', pr: x.rent, c: x.cur, of: u.offer_pct || 0, tm: 12, bd: x.beds, ba: x.baths, ar: x.area, fl: x.floor, fu: 0, am: b.am.slice(), ds: x.desc, dsAr: x.descAr,
          items: x.items, itemsAr: x.itemsAr, ap: x.approx, ph: D.phone, dt: day(u.updated_at), st: u.availability === 'available' ? 'av' : 'rd', b: b.id, u: u.id, imgs: [] });
      }
    });
    tens.forEach(function (t0) {
      var n = group(notes, 'tenant_id', t0.id).slice().sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; })[0];
      var x = { id: t0.id, en: t0.full_name, ar: t0.full_name_ar || '', phone: t0.phone, phone2: t0.phone2 || '', email: t0.email || '', on: !t0.archived_at, created: day(t0.created_at),
        note: n ? n.note : '', noteAr: n ? n.note : '', cons: consOf('t:', t0.id), docs: [], blocked: t0.messaging_blocked ? 1 : 0 };
      var p = acc(x, 'tenant_id', t0.id); if (p && !p.active) x.on = false;
      D.tenants.push(x);
    });
    leases.forEach(function (l) {
      var b = B(l.building_id);
      D.leases.push({ id: l.id, t: l.tenant_id, u: l.unit_id, b: l.building_id, o: b ? b.ownerId : null, start: l.start_date, end: l.end_date, open: l.end_date ? 0 : 1, term: l.term_months,
        moveIn: l.move_in, moveOut: l.move_out, status: l.status, rent: +l.rent_amount, cur: l.currency, due: l.due_day, terms: l.terms || '', termsAr: l.terms || '', endReason: l.end_reason || '', endReasonAr: l.end_reason || '', created: day(l.created_at) });
    });
    LV.payRow = function (p) {
      return { id: p.id, l: p.lease_id, t: p.tenant_id, b: p.building_id, amt: +p.amount, cur: p.currency, rt: +p.fx_rate, month: String(p.period).slice(0, 7), date: p.paid_on, method: p.method,
        status: p.status, proof: p.receipt_document_id ? { n: 'receipt', doc: p.receipt_document_id } : null, rc: { t: p.share_with_tenant ? 1 : 0, o: p.share_with_owner ? 1 : 0 },
        by: who(p.reviewed_by || p.submitted_by), reason: p.reject_reason || p.reversal_reason || '' };
    };
    pays.forEach(function (p) { D.pays.push(LV.payRow(p)); });
    maint.forEach(function (m) {
      D.maint.push({ id: m.id, b: m.building_id, u: m.unit_id, locEn: m.location || '', locAr: m.location || '', en: m.title, ar: m.title, amt: +m.estimate || 0, cur: m.currency, status: MST[m.status] || 'new',
        _st: m.status, imgs: [], at: day(m.created_at), by: who(m.requested_by), t: m.tenant_id, src: m.source, ok: m.status === 'approved' || m.status === 'in_progress' || m.status === 'done' ? day(m.started_at || m.updated_at) : null,
        done: day(m.done_at) || null });
    });
    docs.filter(function (d) { return d.status === 'ready'; }).forEach(function (d) {
      LV.docs[d.id] = d;
      var doc = { id: d.id, kind: d.kind === 'identity' ? 'id' : d.kind === 'contract' ? 'contract' : 'other', name: d.file_name, date: day(d.created_at), by: who(d.uploaded_by), ver: d.version, path: d.path, mime: d.mime_type };
      if (d.lease_id) doc.l = d.lease_id; if (d.kind === 'finance_doc' || d.kind === 'invoice') doc.keep = 1;   // kept with the entry it proves
      var x = d.tenant_id ? TN(d.tenant_id) : d.owner_id ? O(d.owner_id) : d.building_id && !d.unit_id && !d.payment_id && !d.maintenance_id ? B(d.building_id) : null;
      if (!x && d.lease_id) { var l = L(d.lease_id); x = l && TN(l.t); }
      if (x && d.kind !== 'receipt' && d.kind !== 'building_photo' && d.kind !== 'maintenance_photo' && d.kind !== 'payment_qr') x.docs.push(doc);
    });
    /* Photos: monthly building albums and repair photos, shown through short-lived signed links (private bucket) */
    var phs = docs.filter(function (d) { return d.status === 'ready' && (d.kind === 'building_photo' || d.kind === 'maintenance_photo'); });
    if (phs.length) {
      var sg = await sb.storage.from(BUCKET).createSignedUrls(phs.map(function (d) { return d.path; }), 3600), url = {};
      ((sg && sg.data) || []).forEach(function (z) { if (z.signedUrl) url[z.path] = z.signedUrl; });
      phs.forEach(function (d) {
        var src = url[d.path]; if (!src) return;
        if (d.kind === 'building_photo') {
          var bb = B(d.building_id); if (!bb) return; var mo = d.album_month || day(d.created_at).slice(0, 7), g = bb.photos.find(function (z) { return z.m === mo; });
          if (!g) { g = { id: 'g' + mo, m: mo, imgs: [] }; bb.photos.push(g); } g.imgs.push({ n: d.file_name, src: src, id: d.id });
        } else { var mm = D.maint.find(function (z) { return z.id === d.maintenance_id; }); if (mm) mm.imgs.push({ n: d.file_name, src: src, id: d.id }); }
      });
      D.buildings.forEach(function (bb) { bb.photos.sort(function (a, c) { return a.m < c.m ? 1 : -1; }); });
    }
    var meTo = me.kind === 'tenant' ? 't:' + me.tenant_id : me.kind === 'owner' ? 'o:' + me.owner_id : 'all';
    nts.forEach(function (n) { var tx = ntText(n); D.nts.push({ id: n.id, to: meTo, k: n.kind === 'announcement' && n.params && n.params.k ? n.params.k : /rent|payment/.test(n.kind) ? 'rem' : /maint/.test(n.kind) ? 'mnt' : 'gen', text: tx[0], textAr: tx[1], at: day(n.created_at), read: !!n.read_at }); });
    /* Owners see the name of the tenant in their units (as owner_units allows), never the tenant's contact details or record */
    if (me.kind === 'owner') {
      var ou = await rpcAll('owner_units'), byUnit = {}; (ou || []).forEach(function (z) { if (z.tenant_name) byUnit[z.unit_id] = [z.tenant_name, z.tenant_name_ar || z.tenant_name]; });
      D.leases.forEach(function (l) { if (!TN(l.t)) { var nmx = byUnit[l.u] || ['Tenant', 'مستأجر']; D.tenants.push({ id: l.t, en: nmx[0], ar: nmx[1], phone: '', phone2: '', email: '', on: true, created: '', note: '', noteAr: '', cons: { docs: 0, rate: 0 }, docs: [], blocked: 0, _lite: 1 }); } });
    }
    var RQK = { delete_account: 'del', data_copy: 'copy', correction: 'fix' };
    reqs.forEach(function (q0) {
      if (q0.kind === 'report') { if (q0.status === 'open') D.rpts.push({ id: q0.id, k: String(q0.ref || 'msg:').split(':')[0], w: q0.reason, ref: q0.ref, text: q0.details || '', at: day(q0.created_at), by: who(q0.requested_by) }); return; }
      var pr = LV.profiles[q0.requested_by] || {};
      D.reqs.push({ id: q0.id, kind: RQK[q0.kind], text: q0.details || '', at: day(q0.created_at), status: q0.status === 'open' ? 'open' : 'done', t: q0.tenant_id, o: q0.owner_id, e: q0.employee_id, email: pr.contact_email || pr.username || '' });
    });
    msgs.forEach(function (m) {
      var x = { id: m.id, from: m.from_party ? (m.tenant_id ? 'tenant' : 'owner') : 'staff', by: who(m.sender), text: m.body, textAr: m.body, at: day(m.created_at), _ts: m.created_at };
      if (m.tenant_id) x.t = m.tenant_id; else x.o = m.owner_id; D.msgs.push(x);
    });
    D.msgs.sort(function (a, b) { return a._ts < b._ts ? -1 : 1; });
    tasks.forEach(function (k) { D.tasks.push({ id: k.id, en: k.title, ar: k.title, due: k.due_on, who: who(k.assigned_to) || 'admin', status: k.done_at ? 'done' : 'open', link: k.building_id ? { p: 'building', id: k.building_id } : null }); });

    /* Internal evaluations: only for people the server lets see them; each read is logged by the server */
    if (can('ratings')) {
      /* All of them in one request (one entry in the log: the list was read). Opening one tenant's evaluations is logged on its own, see LV.evalSeen */
      for (var pg, last = null; ;) {
        pg = (await rpc('evaluations_page', { p_after: last, p_limit: 500 })) || []; if (!pg.length) break; last = pg[pg.length - 1].id;
        pg.forEach(function (e) {
          D.ratings.push({ id: e.id, t: e.tenant_id, l: e.lease_id, sc: e.scores || {}, rehire: e.recommend, basis: e.basis || '', basisAr: e.basis || '', note: e.internal_note || '', noteAr: e.internal_note || '',
            by: who(e.created_by), at: day(e.created_at), eby: e.updated_by ? who(e.updated_by) : undefined, eat: e.updated_by ? day(e.updated_at) : undefined, ver: e.version,
            hist: (e.history || []).filter(function (h) { return h.version < e.version; }).map(function (h) { return { sc: h.scores || {}, rehire: h.recommend, basis: h.basis || '', basisAr: h.basis || '', note: h.internal_note || '', noteAr: h.internal_note || '', l: h.lease_id, by: who(h.updated_by || h.created_by), at: day(h.updated_at || h.created_at) }; }) });
        });
      }
    }
    if (me.kind === 'admin' || /e/.test((me.permissions || {}).visibility || '')) await LV.visCount();
    if (me.kind === 'admin' && LV.swept !== TODAY) { LV.swept = TODAY; sweep(); }   // files deleted elsewhere, or whose time came since
    if (lim) LV.masked({ buildings: blds, units: units, tenants: tens, leases: leases, payments: pays, states: await rpcAll('seen_rent_states') });
    S.user = { role: me.kind, id: me.kind === 'staff' ? me.employee_id : me.kind === 'owner' ? me.owner_id : me.kind === 'tenant' ? me.tenant_id : null };
    if (me.consents && me.consents.gate_open) S.cons[ukey()] = 1; else delete S.cons[ukey()];
  }
  function ntText(n) {
    var p = n.params || {}, k = n.kind;
    var M = { rent_due: ['Rent is due on ' + (p.due || p.period || ''), 'الإيجار مستحق بتاريخ ' + (p.due || p.period || '')], rent_overdue: ['Rent is overdue (' + (p.period || '') + ')', 'الإيجار متأخر (' + (p.period || '') + ')'],
      lease_expiry: ['Lease ends on ' + (p.end_date || '') + (p.days != null ? ' (' + p.days + ' days)' : ''), 'ينتهي العقد بتاريخ ' + (p.end_date || '') + (p.days != null ? ' (' + p.days + ' يوم)' : '')],
      payment_submitted: ['A payment receipt is waiting for review', 'إيصال دفع بانتظار المراجعة'], payment_confirmed: ['Your payment was confirmed', 'تم تأكيد دفعتك'],
      payment_rejected: ['Your receipt was not accepted' + (p.reason ? ': ' + p.reason : ''), 'لم يُقبل إيصالك' + (p.reason ? ': ' + p.reason : '')], payment_reversed: ['A payment was reversed', 'تم عكس دفعة'],
      maint_awaiting_owner: ['A repair needs your approval', 'طلب صيانة بانتظار موافقتك'], maint_new: ['New maintenance request', 'طلب صيانة جديد'], maint_done: ['A repair is done', 'تم إنجاز طلب صيانة'] };
    var amt = p.amount != null ? ' (' + money(+p.amount, p.currency || 'USD') + ')' : '', ttl = p.title ? ': ' + p.title : '', per = p.period ? ' · ' + String(p.period).slice(0, 7) : '';
    var M2 = { rent_overdue_staff: ['Rent is overdue' + per, 'إيجار متأخر' + per], lease_expiring: ['A lease ends on ' + (p.end || p.end_date || '') + (p.days != null ? ' (' + p.days + ' days)' : ''), 'عقد ينتهي بتاريخ ' + (p.end || p.end_date || '') + (p.days != null ? ' (' + p.days + ' يوم)' : '')],
      payment_proof_new: ['A payment receipt is waiting for review' + amt, 'إيصال دفع بانتظار المراجعة' + amt], owner_payment_received: ['Rent received for your property' + amt + per, 'تم استلام إيجار لعقارك' + amt + per],
      maintenance_request: ['New maintenance request' + ttl, 'طلب صيانة جديد' + ttl], maintenance_needs_approval: ['A repair needs your approval' + ttl, 'طلب صيانة بانتظار موافقتك' + ttl],
      maintenance_approved: ['A repair was approved' + ttl, 'تمت الموافقة على الصيانة' + ttl], maintenance_rejected: ['A repair was not approved' + ttl, 'لم تتم الموافقة على الصيانة' + ttl],
      maintenance_done: ['A repair is done' + ttl, 'تم إنجاز الصيانة' + ttl], building_document_new: ['A new building document was added', 'أُضيف مستند جديد للبناية'], building_photos_new: [(p.count || '') + ' new photos of your building' + (p.month ? ' (' + p.month + ')' : ''), (p.count || '') + ' صور جديدة لبنايتك' + (p.month ? ' (' + p.month + ')' : '')],
      announcement: [p.text || '', p.text || ''], message_new: ['New message from a tenant or owner', 'رسالة جديدة من مستأجر أو مالك'], message_reply: ['The management replied to your message', 'ردّت الإدارة على رسالتك'],
      request_new: ['New request: ' + ({ delete_account: 'account deletion', data_copy: 'copy of data', correction: 'data correction', report: 'content report' }[p.kind] || ''), 'طلب جديد: ' + ({ delete_account: 'حذف حساب', data_copy: 'نسخة من البيانات', correction: 'تصحيح بيانات', report: 'بلاغ عن محتوى' }[p.kind] || '')] };
    var why = p.reason ? ': ' + p.reason : '', M3 = { expense_approval_new: ['An expense waits for your approval' + amt + ttl, 'مصروف بانتظار موافقتك' + amt + ttl], expense_approved: ['Your expense was approved, you can pay it now' + amt + ttl, 'وافق المدير على المصروف ويمكنك دفعه الآن' + amt + ttl], expense_refused: ['Your expense was refused' + amt + ttl + why, 'رفض المدير المصروف' + amt + ttl + why] };
    /* money that changed hands is named in its own currency, whatever currency the screen shows */
    var pa = p.amount == null ? ['', ''] : p.currency === 'IQD' ? [' ' + grp(+p.amount) + ' IQD', ' ' + grp(+p.amount) + ' د.ع'] : [' $' + grp(+p.amount), ' ' + grp(+p.amount) + '$'], pb = p.building ? [' · ' + p.building, ' · ' + (p.building_ar || p.building)] : ['', ''], M4 = { owner_payout_sent: ['The company paid you' + pa[0] + pb[0] + '. Open the receipt and confirm that the money arrived', 'دفعت لك الشركة' + pa[1] + pb[1] + '. افتح الإيصال وأكّد استلام المبلغ'],
      owner_payout_received: [(p.owner || 'The owner') + ' confirmed receiving the money' + pa[0] + pb[0], 'أكّد المالك ' + (p.owner_ar || p.owner || '') + ' استلام المبلغ' + pa[1] + pb[1]], owner_payout_void: ['A payment to you was cancelled' + pa[0] + pb[0], 'أُلغيت دفعة مسجلة لك' + pa[1] + pb[1]] };
    if (M4[k]) return M4[k];
    if (M3[k]) return M3[k];
    if (M2[k]) return M2[k];
    return M[k] || [k.replace(/_/g, ' '), k.replace(/_/g, ' ')];
  }
  LV.load = load;
  var PAYC = 'id,lease_id,tenant_id,unit_id,building_id,amount,currency,fx_rate,period,paid_on,method,status,receipt_document_id,share_with_tenant,share_with_owner,reviewed_by,submitted_by,reject_reason,reversal_reason';
  /* The newest notices; older ones stay on the server */
  async function news() { var r = await sb.from('notifications').select('*').order('id', { ascending: false }).limit(300); if (r.error) throw r.error; return r.data || []; }
  /* Payments older than a year: of one tenant or lease at once when its page is opened, of everything (or one building) behind a button */
  LV.older = function (k, id) {
    if (!LV.me || LV.me.kind === 'tenant' || !LV.from) return '';
    var key = k + ':' + id, g = LV.got[key], m = fmo(LV.from.slice(0, 7)), go = function (x) { return '<div class="acts center">' + btn('older', 'history', x, 'ghost', null, { k: k, i: id }) + '</div>'; };
    if (g === 'ok' || LV.got['all:'] === 'ok') return '';
    if (g === 'bad') return '<p class="muted center">' + t('older_bad') + '</p>' + go(t('older_again'));
    if (!g && k === 'all') return go(tf('older_btn', { m: m }));
    if (!g) setTimeout(function () { getOlder(k, id); }, 0);
    return '<p class="muted center" role="status">' + t('older_wait') + '</p>';
  };
  function getOlder(k, id) {
    var key = k + ':' + id, got = LV.got, from = LV.from; if (got[key] === 'wait') return; got[key] = 'wait';
    var f = function (b) { b = b.lt('period', from).lt('paid_on', from); return k === 't' ? b.eq('tenant_id', id) : k === 'l' ? b.eq('lease_id', id) : id ? b.eq('building_id', id) : b; };
    (LV.lim ? seenAll('payments', { p_before: from, p_tenant: k === 't' ? id : null, p_lease: k === 'l' ? id : null, p_building: k === 'all' && id ? id : null }) : q('payments', PAYC, f)).then(function (rows) {
      if (LV.got !== got) return; // the data was read again meanwhile
      rows = rows.filter(function (p) { return !find(D.pays, p.id); }); var add = rows.map(LV.payRow).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      D.pays = add.concat(D.pays); if (LV.lim && LV.maskPays) LV.maskPays(rows); got[key] = 'ok'; if (!SH) lateRender();
    }).catch(function () { if (LV.got === got) { got[key] = 'bad'; if (!SH) lateRender(); } });
  }
  A.older = function (d) { delete LV.got[d.k + ':' + (d.i || '')]; getOlder(d.k, d.i || ''); };
  /* Reading one tenant's evaluations is written to the log, once per visit to the app */
  var evs = {}; LV.evalSeen = function (tid) { if (evs[tid]) return; evs[tid] = 1; rpc('get_tenant_evaluations', { p_tenant: tid }).catch(function () { delete evs[tid]; }); };

  async function reload() { var v0 = S.view, st0 = S.stack; await load(); S.view = v0; S.stack = st0; render(); }

  /* ---------- Running a server action ---------- */
  async function run(job, inSheet) {
    if (LV.busy) return; busy(true);
    try {
      var r = (await job()) || {};
      if (r.err) { if (inSheet && SH) formErr(r.err); else toast(r.err, 'bad'); return; }
      if (inSheet && SH) closeSheet();
      if (r.signedOut) { render(); if (r.ok) toast(r.ok, r.tone); return; }
      await reload();
      if (r.after) { r.after(); render(); }
      if (r.ok) toast(r.ok, r.tone);
    } catch (e) {
      var m = fail(e); if (inSheet && SH) formErr(m); else toast(m, 'bad');
    } finally { busy(false); }
  }
  LV.run = run;
  /* Reuse the screen's own form; only the save step goes to the server */
  function viaSheet(name, job) {
    var orig = A[name];
    A[name] = function (d) { SH = null; var r = orig(d); if (SH) { SH.onOk = null; SH.idem = uuid(); var s = SH; SH.liveOk = function () { return job(d, s); }; } return r; };
  }
  /* The same money for the same thing on the same day is usually one record typed twice. It is said once; pressing again records it. */
  LV.twin = async function (s, table, same, status) {
    var k = JSON.stringify(same); if (s.twin === k) return false;
    var r = await sb.from(table).select('id').match(same).in('status', status).neq('idempotency_key', s.idem).limit(1).retry(false);
    if (r.error) throw r.error; if (!r.data.length) return false; s.twin = k; return true;
  };
  var sheetOk0 = A['sheet-ok'];
  A['sheet-ok'] = function () { if (areaPending()) return 'keep'; if (SH && SH.liveOk) { run(SH.liveOk, true); return 'keep'; } return sheetOk0(); };
  function notLive() { toast(lt('not_live'), 'info'); return 'keep'; }

  /* ---------- Sign in, password, sign out ---------- */
  A.signin = function () {
    if (LV.busy) { S._err = true; return; }   // the first press is still being answered
    var id = v('le'), el = document.getElementById('f_lc'), pw = el ? el.value : '';
    if (!id || !pw) return formErr(t('need_login'));
    S._err = true;
    var sbtn = document.querySelector('#app [data-act=signin]'); if (sbtn) { sbtn.classList.add('busy'); sbtn.setAttribute('aria-busy', 'true'); }
    (async function () {
      busy(true);
      try {
        var email = await loginEmail(id);
        var r = await sb.auth.signInWithPassword({ email: email, password: pw });
        if (r.error) { var e = document.getElementById('pg_err'); if (e) e.textContent = /banned/i.test(r.error.message) ? t('acc_disabled') : /fetch/i.test(r.error.message) ? lt('net') : t('bad_login'); return; }
        await afterLogin();
      } catch (x) { var e2 = document.getElementById('pg_err'); if (e2) e2.textContent = errMsg(x); }
      finally { busy(false); var b2 = document.querySelector('#app [data-act=signin]'); if (b2) { b2.classList.remove('busy'); b2.removeAttribute('aria-busy'); } }
    })();
  };
  async function afterLogin() {
    await load();
    S.stack = []; S.f = {}; S.tab = {}; S.view = { p: home() }; render();
    if (LV.me.must_change_password) forcePw();
  }
  function forcePw() {
    sheet({ title: lt('pw_t'), body: '<p class="muted">' + lt('pw_p') + '</p>' + fi('np1', lt('pw_new') + ' *', '', 'password', ' autocomplete="new-password"') + fi('np2', lt('pw_again') + ' *', '', 'password', ' autocomplete="new-password"'), ok: t('save'), onOk: function () { return 'x'; } });
    SH.onOk = null; SH.liveOk = async function () {
      var a = document.getElementById('f_np1').value, b = document.getElementById('f_np2').value;
      if (!okPw2(a)) return { err: lt('pw_rule') }; if (a !== b) return { err: lt('pw_mismatch') };
      var r = await sb.auth.updateUser({ password: a }); if (r.error) throw r.error;
      await rpc('password_changed'); return { ok: lt('pw_ok') };
    };
    var x = document.querySelector('#sheet [data-act="sheet-x"]'); if (x) document.querySelectorAll('#sheet [data-act="sheet-x"]').forEach(function (n) { n.setAttribute('data-act', 'signout'); });
  }
  var signout0 = A.signout;
  // Sign-out clears this device at once (a slow or missing network must not leave the session stored),
  // then revokes the session on the server (scope global, as before: every device of this user signs out).
  function dropLocal() { var tok = null; try { var j = JSON.parse(localStorage.getItem('thiqa-auth') || 'null'); tok = j && j.access_token; } catch (e) {} localStorage.removeItem('thiqa-auth'); return tok; }
  A.signout = function () {
    var tok = dropLocal();
    sb.auth.signOut({ scope: 'local' }).catch(function () {});
    if (tok) fetch(CFG.url + '/auth/v1/logout?scope=global', { method: 'POST', headers: { apikey: CFG.anonKey, authorization: 'Bearer ' + tok } }).catch(function () {});
    blank(); signout0();
  };
  A.demo = function () { return notLive(); };
  sb.auth.onAuthStateChange(function (ev) { if (ev === 'SIGNED_OUT' && S.user) { blank(); S.user = null; S.view = { p: 'login' }; S.stack = []; render(); toast(lt('session_end'), 'info'); } });

  /* Language, currency and light/dark are remembered on this device. First opening: Arabic and dinars on a phone set to Arabic. */
  (function () {
    var K = 'thiqa-look', o = null; try { o = JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) { /* private window */ }
    if (!o && /^ar/i.test(navigator.language || '')) o = { lang: 'ar', cur: 'IQD' };
    if (o) { if (o.lang === 'ar' || o.lang === 'en') S.lang = o.lang; if (o.cur === 'IQD' || o.cur === 'USD') S.cur = o.cur; if (/^(light|dark|auto)$/.test(o.theme || '')) S.theme = o.theme; }
    ['lang', 'cur', 'seg'].forEach(function (k) { var f0 = A[k]; A[k] = function (d) { var r = f0(d); if (k !== 'seg' || d.k === 'theme') { try { localStorage.setItem(K, JSON.stringify({ lang: S.lang, cur: S.cur, theme: S.theme || 'auto' })); } catch (e) { /* private window */ } } return r; }; });
  })();

  /* Login page without the sample accounts; visitors can browse rentals without an account */
  window.pLogin = function () {
    if (LV.offline) return offlinePage();
    return topBar() + '<main class="auth"><div class="hero-brand">' + logo() + '<h1>Thiqa <span>ثقة</span></h1><p>' + t('brand_full') + '</p></div>' +
      (document.querySelector('meta[name="thiqa-trial"]') ? '<p class="note trial">' + icon('info') + '<span>' + lt('trial_note') + '</span></p>' : '') +
      '<section class="card"><h2>' + t('signin') + '</h2><form data-form="signin" novalidate>' + fi('le', t('login_id'), '', 'text', ' autocomplete="username" autocapitalize="off" spellcheck="false" dir="ltr"') + fi('lc', t('password'), '', 'password', ' autocomplete="current-password"') +
      '<p class="err" id="pg_err" role="alert"></p><button class="btn pri wide" type="submit">' + t('signin') + '</button></form><p class="muted sm">' + t('signin_hint') + '</p></section>' +
      '<section class="card"><div class="list flat">' + row({ act: 'visit' }, '<span class="si">' + icon('tag') + '</span>', lt('visit_t'), t('d_visitor'), '') + '</div></section>' + legalLinks(true) + '</main>';
  };
  async function loadContact() { try { var c = await rpc('public_contact'); c = c && c[0]; if (c) { D.phone = c.support_phone || ''; D.supportEmail = c.support_email || ''; if (!D.rate && +c.iqd_per_usd) D.rate = +c.iqd_per_usd; if (!D.orgName) D.orgName = c.name || ''; } } catch (e) { /* the page still works without it */ } }
  loadContact();
  A.visit = function () {
    busy(true);
    (async function () {
      try {
        var rows = await rpc('rental_offers'), ars = await rpc('offer_areas'); blank(); areaSync(ars); await loadContact();
        (rows || []).forEach(function (r0) {
          var b = B(r0.building_id);
          if (!b) { var gd = gvIdx(r0.city, r0.district); b = { id: r0.building_id, en: r0.building_name, ar: r0.building_name_ar || r0.building_name, g: gd[0], d: gd[1], addrEn: '', addrAr: '', ownerId: null, floors: 1, per: 1, cond: 80, condEn: '', condAr: '', created: '', am: r0.amenities || [], photos: [], docs: [] }; D.buildings.push(b); }
          var x = { id: r0.unit_id, b: b.id, label: r0.label, floor: r0.floor, beds: r0.bedrooms || 0, baths: r0.bathrooms || 0, area: +r0.area_m2 || 0, rent: +r0.rent || 0, cur: r0.currency, approx: +r0.approx_rent || 0,
            desc: r0.description || '', descAr: r0.description_ar || r0.description || '', items: r0.items || '', itemsAr: r0.items_ar || r0.items || '', ty: r0.property_type };
          D.units.push(x);
          D.listings.push({ id: D.lid++, g: b.g, d: b.d, ty: uTy(x) || 'apt', pr: x.rent, c: x.cur, of: 0, tm: 12, bd: x.beds, ba: x.baths, ar: x.area, fl: x.floor, fu: 0, am: b.am.slice(), ds: x.desc, dsAr: x.descAr,
            items: x.items, itemsAr: x.itemsAr, ap: x.approx, ph: D.phone, of: r0.offer_pct || 0, dt: day(r0.available_since), st: 'av', b: b.id, u: x.id, imgs: [] });
        });
        S.user = { role: 'visitor', id: null }; S.stack = []; S.f = {}; S.tab = {}; S.view = { p: 'rentals' }; render();
      } catch (e) { toast(errMsg(e), 'bad'); } finally { busy(false); }
    })();
    return 'keep';
  };

  /* Support contact comes from the company settings; no sample number */
  window.support = function () {
    var p = D.phone, m = D.supportEmail;
    if (!p && !m) return card(t('support'), '<p class="muted">' + lt(can('settings', 'e') ? 'sup_admin' : 'sup_none') + '</p>');
    return card(t('support'), (p ? '<p class="phone">' + tel(p) + '</p>' : '') + (m ? '<p><a class="lk" dir="ltr" href="mailto:' + esc(m) + '">' + esc(m) + '</a></p>' : ''));
  };
  /* Public account-deletion page: explains the in-app path and the support route (Google Play asks for a web page) */
  var pLegal0 = window.pLegal;
  window.pLegal = function (out) {
    if ((S.legal || 'priv') !== 'del') return pLegal0(out);
    return '<div class="ph">' + ib('legal-x', 'back', t('back')).replace('class="ib"', 'class="ib back flipi"') + '<div class="pt"><h1>' + t('del_page') + '</h1></div></div>' +
      '<section class="card"><h2>' + t('del_page') + ' · Thiqa</h2><p>' + lt('del_web') + '</p><p class="muted">' + t('del_what') + '</p><p class="muted">' + t('del_keep') + '</p></section>' + support();
  };

  /* ---------- First-sign-in consent ---------- */
  A.consent = function () {
    var r = role(), x = r === 'tenant' ? myTenant() : r === 'owner' ? myOwner() : null;
    if (!v('g_req') || (x && !v('g_docs'))) return formErr(x ? t('need_req_docs') : t('need_req'));
    var push = v('g_push');
    S._err = true;
    run(async function () {
      await rpc('record_consent', { p_purpose: 'terms_privacy', p_granted: true, p_text_version: TEXT_VERSION, p_tenant: null, p_owner: null });
      if (x) await rpc('record_consent', { p_purpose: 'identity_documents', p_granted: true, p_text_version: TEXT_VERSION, p_tenant: null, p_owner: null });
      if (x) await rpc('record_consent', { p_purpose: 'push', p_granted: !!push, p_text_version: TEXT_VERSION, p_tenant: null, p_owner: null });
      return { after: function () { S.view = { p: home() }; } };
    });
  };

  /* ---------- Owners ---------- */
  async function makeAccount(kind, linkId, email) {
    if (!v('xacc') || !document.getElementById('f_xu')) return null;
    try { await fn('accounts', { action: 'create', kind: kind, link_id: linkId, username: v('xu').toLowerCase(), password: document.getElementById('f_xp') ? document.getElementById('f_xp').value : '', contact_email: email || null }); return null; }
    catch (e) { return lt('acc_part') + errMsg(e); }
  }
  /* The papers chosen in the form of a new tenant or owner. The person is already saved: a file that fails is named, and can be sent again from their page. */
  async function sendDocs(tenant, owner, lease) {
    var bad = [], why = '', i, id = files('di'), co = files('dc');
    if (v('tcd')) { try { await rpc('record_consent', { p_purpose: 'identity_documents', p_granted: true, p_text_version: TEXT_VERSION, p_tenant: tenant, p_owner: owner }); } catch (e) { why = errMsg(e); } }
    if (tenant && !v('tl')) co = [];   // the field is closed: a contract belongs to a lease
    var send = async function (f, kind, ent, to) { try { if (!to) throw new Error(''); await upload(f, kind, ent, to); } catch (e) { bad.push(f.n); if (!why && e.message) why = errMsg(e); } };
    for (i = 0; i < id.length; i++) await send(id[i], 'identity', tenant ? 'tenant' : 'owner', tenant || owner);
    for (i = 0; i < co.length; i++) await send(co[i], tenant ? 'contract' : 'owner_doc', tenant ? 'lease' : 'owner', tenant ? lease : owner);
    return bad.length ? tf('nd_part', { n: bad.join('، ') }) + (why ? ' ' + why : '') : why;
  }
  /* Deleted files are taken out of the storage by the server; the app only says that there may be some. Never waits, never disturbs. */
  function sweep() { fn('purge-files', {}).catch(function () { }); }
  delDocDo = function (d) {
    var r = v('ddr') || 'deleted in the app';
    setTimeout(function () { run(async function () { await rpc('delete_document', { p_doc: d.id, p_reason: r }); sweep(); return { ok: t('doc_deleted') }; }); }, 0);
  };
  viaSheet('add-owner', async function () {
    var e = ownerCheck(null) || newDocsCheck(); if (e) return { err: e };
    var ae = accCheck('o', null, v('oe').toLowerCase()); if (ae) return { err: ae }; var n = nameV('on', 'oa');
    var o = await ins('owners', { full_name: n.en, full_name_ar: n.ar || null, phone: phoneE164(v('op')), phone2: phoneE164(v('op2')), email: v('oe').toLowerCase() || null });
    var am = await sendDocs(null, o.id, null), aw = await makeAccount('owner', o.id, o.email); if (aw) am = (am ? am + ' · ' : '') + aw;
    return { ok: am || t('saved'), tone: am ? 'bad' : 'ok', after: function () { S.tab.owner = undefined; go('owner', o.id); } };
  });
  viaSheet('edit-owner', async function (d) {
    var o = O(d.id), e = ownerCheck(o); if (e) return { err: e }; var n = nameV('on', 'oa');
    await upd('owners', d.id, { full_name: n.en, full_name_ar: n.ar || null, phone: phoneE164(v('op')), phone2: phoneE164(v('op2')), email: v('oe').toLowerCase() || null });
    return { ok: t('saved') };
  });

  /* ---------- Buildings and units ---------- */
  areaStore = function (x, done) {
    if (LV.busy) return; busy(true);
    rpc('add_area', { p_city: GV[x.g][0], p_name_ar: x.ar, p_name: x.en }).then(function (r) { busy(false); done(areaPut(x.g, r)); }).catch(function (e) { busy(false); formErr(errMsg(e)); });
  };
  viaSheet('area-add', async function () {
    var x = areaRead(), i; if (x.err) return { err: x.err }; i = areaFind(x.g, [x.ar, x.en]); if (i >= 0) return { err: tf('ar_dup', { n: areaRaw(GV[x.g][2][i]) }) };
    var r = await rpc('add_area', { p_city: GV[x.g][0], p_name_ar: x.ar, p_name: x.en }); return { ok: tf('ar_ok', { n: ar() ? r.name_ar : r.name }) };
  });
  areaDrop = function (g, d) { setTimeout(function () { run(async function () { try { await rpc('remove_area', { p_id: GV[g][2][d][2] }); } catch (e) { if (e.code === '23503') return { err: t('ar_busy') }; throw e; } return { ok: t('saved') }; }); }, 0); };
  function bldgRow() {
    var loc = v('bl').split('|'), G = GV[+loc[0]] || GV[0], dist = G[2][+loc[1]] || G[2][0];
    var n = nameV('bn', 'ba') || { en: '', ar: '' }; return { name: n.en, name_ar: n.ar || n.en, city: G[0], district: dist[0], address: v('bae') || v('baa') || '', address_ar: v('baa') || null, owner_id: v('bo') || null, amenities: amenVal(), property_type: ptRead().ty || null };
  }
  viaSheet('add-building', async function () {
    var n = nameV('bn', 'ba'), f = Math.round(num('bf')), p = Math.round(num('bp')), r = num('br');
    if (!n) return { err: t('need_name') }; if (f < 1 || f > 40 || p < 1 || p > 12) return { err: t('bad_units') }; if (r <= 0) return { err: t('bad_amount') };
    var b = bldgRow(), addrAr = b.address_ar; delete b.address_ar; b.floors = f; b.default_rent = r; b.currency = v('bc');
    var us = []; for (var i = 1; i <= f; i++) for (var k = 0; k < p; k++) us.push({ label: i + String.fromCharCode(65 + k), floor: i, bedrooms: isCom(b.property_type) ? 0 : 2, bathrooms: 1, area_m2: 100 });
    var id = await rpc('create_building_with_units', { p_building: b, p_units: us });
    if (addrAr) await upd('buildings', id, { address_ar: addrAr });
    { var rr = await sb.from('units').update({ listed: !!v('blist') }).eq('building_id', id); if (rr.error) throw rr.error; } // the server lists new units by default, so an unticked box has to be written too
    return { ok: tf('bldg_added', { n: f * p }), after: function () { go('building', id); } };
  });
  viaSheet('edit-building', async function (d) {
    if (!nameV('bn', 'ba')) return { err: t('need_name') };
    var row = bldgRow(); if (!can('money_rules', 'e')) delete row.owner_id;
    await upd('buildings', d.id, row); return { ok: t('saved') };
  });
  viaSheet('edit-cond', async function (d) {
    await upd('buildings', d.id, { condition: condKey(num('cs')), condition_note: v('ce') || v('ca') || null }); return { ok: t('saved') };
  });
  function unitRow(b) {
    var r = ptRead(), pt = ptOwn(b, r); return { property_type: pt.ty, label: v('ul').toUpperCase(), floor: num('uf'), bedrooms: isCom(r.ty) ? 0 : num('ub'), bathrooms: num('uba'), area_m2: num('uar') || null, rent: num('ur'), currency: v('uc'), approx_rent: num('uap') || null,
      description: v('udesc') || null, items: v('uitems') || null };
  }
  viaSheet('add-unit', async function (d) {
    var b = B(d.id), e = unitCheck(b, null); if (e) return { err: e };
    var row = unitRow(b); row.building_id = b.id; row.listed = !!v('ulist');
    var u = await ins('units', row); return { ok: t('saved'), after: function () { go('unit', u.id); } };
  });
  viaSheet('edit-unit', async function (d) {
    var u = U(d.id), e = unitCheck(B(u.b), u); if (e) return { err: e };
    await upd('units', d.id, unitRow(B(u.b))); return { ok: t('saved') };
  });

  /* ---------- Tenants and leases ---------- */
  function leaseArgs(tenantId) {
    var dur = v('ldur') || 'custom', s = v('ls');
    if (!v('lu')) return t('need_unit'); if (!s) return t('bad_dates'); if (num('lr') <= 0) return t('bad_amount');
    if (dur === 'custom' && (!v('le2') || v('le2') <= s)) return t('bad_dates');
    return { p_tenant: tenantId, p_unit: v('lu'), p_start: s, p_term: dur, p_end: dur === 'custom' ? v('le2') : null, p_rent: num('lr'), p_currency: v('lcur'), p_due_day: Math.max(1, Math.min(28, num('ld') || 1)) };
  }
  viaSheet('add-tenant', async function () {
    var n = nameV('tn', 'ta'), p = v('tp'), e = v('te').toLowerCase();
    if (!n) return { err: t('need_name') }; if (!p) return { err: t('need_fields') }; if (!okPhone(p)) return { err: t('bad_phone') }; if (e && !okEmail(e)) return { err: t('bad_email') };
    var de = newDocsCheck(); if (de) return { err: de };
    var ae = accCheck('t', null, e); if (ae) return { err: ae };
    var la = v('tl') ? leaseArgs(null) : null; if (typeof la === 'string') return { err: la };
    var x = await ins('tenants', { full_name: n.en, full_name_ar: n.ar || null, phone: phoneE164(p), phone2: phoneE164(v('tp2')), email: e || null });
    if (v('tno')) await ins('internal_notes', { tenant_id: x.id, note: v('tno') });
    var warn = '', nl = null;
    if (la) { la.p_tenant = x.id; try { nl = await rpc('create_lease', la); if (v('lt')) await rpc('set_lease_terms', { p_lease: nl.id, p_terms: v('lt') }); } catch (le) { warn = errMsg(le); } }
    var dw = await sendDocs(x.id, null, nl && nl.id); if (dw) warn = (warn ? warn + ' · ' : '') + dw;
    var am = await makeAccount('tenant', x.id, x.email); if (am) warn = (warn ? warn + ' · ' : '') + am;
    return { ok: warn || t('saved'), tone: warn ? 'bad' : 'ok', after: function () { S.tab.tenant = undefined; go('tenant', x.id); } };
  });
  viaSheet('edit-tenant', async function (d) {
    var n = nameV('tn', 'ta'), p = v('tp'), e = v('te').toLowerCase(); if (!n) return { err: t('need_name') }; if (!p) return { err: t('need_fields') }; if (!okPhone(p)) return { err: t('bad_phone') }; if (e && !okEmail(e)) return { err: t('bad_email') };
    await upd('tenants', d.id, { full_name: n.en, full_name_ar: n.ar || null, phone: phoneE164(p), phone2: phoneE164(v('tp2')), email: e || null }); return { ok: t('saved') };
  });
  viaSheet('new-lease', async function (d) {
    var tid = d.t || v('lx'); if (!tid) return { err: t('need_tenant') };
    var la = leaseArgs(tid); if (typeof la === 'string') return { err: la };
    var l = await rpc('create_lease', la);
    if (v('lt')) await rpc('set_lease_terms', { p_lease: l.id, p_terms: v('lt') });
    return { ok: l.status === 'active' ? t('lease_active') : t('lease_pending'), after: function () { go('lease', l.id); } };
  });
  viaSheet('lease-term', async function (d) {
    var l = L(d.id), dur = v('ldur') || 'custom', s = v('ls');
    if (dur === 'custom' && (!v('le2') || v('le2') <= s)) return { err: t('bad_dates') };
    await rpc('change_lease_term', { p_lease: d.id, p_term: dur, p_end: dur === 'custom' ? v('le2') : null, p_start: l.status === 'active' ? null : s, p_reason: null });
    return { ok: t('saved') };
  });
  viaSheet('lease-end', async function (d) {
    var r = v('er'), dt = v('ed'); if (!r) return { err: t('need_reason') }; if (!dt) return { err: t('bad_dates') };
    await rpc('end_lease', { p_lease: d.id, p_kind: v('es'), p_move_out: dt, p_reason: r }); return { ok: t('lease_ended') };
  });
  A['lease-cancel'] = function (d) {
    if (!guard('tenants', 'e')) return 'keep';
    ask(t('cancel_lease'), t('cancel_lease_p'), t('cancel_lease'), function () { setTimeout(function () { run(async function () { await rpc('end_lease', { p_lease: d.id, p_kind: 'cancelled', p_move_out: null, p_reason: 'cancelled before start' }); return { ok: t('saved') }; }); }, 0); }, 'bad');
    return 'keep';
  };
  A['lease-activate'] = function () { toast(lt('auto_act'), 'info'); return 'keep'; };

  /* ---------- Payments ---------- */
  viaSheet('add-payment', async function (d, s) {
    var l = d.l ? L(d.l) : L(v('pl')), a = num('pa'); if (!l) return { err: t('need_lease') }; if (a <= 0) return { err: t('bad_amount') }; if (v('pd') > TODAY) return { err: t('future_date') };
    if (await LV.twin(s, 'payments', { lease_id: l.id, amount: a, currency: v('pc'), paid_on: v('pd') }, ['pending', 'confirmed'])) return { err: t('pay_twin') };
    var f = files('prc')[0], doc = f ? await upload(f, 'receipt', 'lease', l.id) : null;
    await rpc('record_payment', { p_lease: l.id, p_amount: a, p_currency: v('pc'), p_period: v('pm') + '-01', p_paid_on: v('pd'), p_method: v('pmeth'), p_idempotency_key: s.idem,
      p_receipt_document: doc ? doc.id : null, p_confirm: can('payments', 'e'), p_fx_rate: null, p_share_tenant: !!v('pst'), p_share_owner: !!v('pso') });
    return { ok: t('pay_saved') };
  });
  A['pay-confirm'] = function (d) { if (!guard('payments', 'e')) return 'keep'; run(async function () { await rpc('confirm_payment', { p_payment: d.id }); return { ok: t('pay_confirmed') }; }, true); return 'keep'; };
  viaSheet('pay-reject', async function (d) { var r = v('rr'); if (!r) return { err: t('need_reason') }; await rpc('reject_payment', { p_payment: d.id, p_reason: r }); return { ok: t('pay_rejected') }; });
  var tpayKey = null;
  A['t-pay'] = function () {
    var x = myTenant(), l = x && curLease(x.id); if (!l || l.status !== 'active') return 'keep';
    var a = num('pa'), f = (PF.proof || [])[0]; if (a <= 0) return formErr(t('bad_amount')); if (!f) return formErr(t('need_proof'));
    tpayKey = tpayKey || uuid(); var key = tpayKey, cur = v('pc'), m = v('pm');
    run(async function () {
      var doc = await upload(f, 'receipt', 'lease', l.id);
      await rpc('record_payment', { p_lease: l.id, p_amount: a, p_currency: cur, p_period: m + '-01', p_paid_on: TODAY, p_method: 'superqi', p_idempotency_key: key, p_receipt_document: doc.id,
        p_confirm: false, p_fx_rate: null, p_share_tenant: true, p_share_owner: true });
      tpayKey = null; PF.proof = [];
      return { ok: t('receipt_sent'), after: function () { navTo('thome'); } };
    });
    return 'keep';
  };

  /* ---------- Maintenance ---------- */
  viaSheet('add-maint', async function () {
    var tx = v('md'), b = v('mb'), a = num('ma'); if (!tx || !b) return { err: t('need_fields') };
    var m = await rpc('create_maintenance', { p_building: b, p_unit: v('mu') || null, p_scope: v('mu') ? 'unit' : 'common', p_title: tx, p_details: tx, p_estimate: a > 0 ? a : null, p_currency: v('mc'), p_location: v('mloc') || null });
    var fs = files('mim'); for (var i = 0; i < fs.length; i++) await upload(fs[i], 'maintenance_photo', 'maintenance', m.id);
    return { ok: m.status === 'awaiting_owner' ? t('maint_sent_owner') : t('saved') };
  });
  A['t-maint'] = function () {
    var x = myTenant(), l = x && curLease(x.id); if (!l) return 'keep'; var s = v('mr'), e = document.getElementById('mr_err');
    if (!s) { e.textContent = t('need_text'); return 'keep'; } if (foul(s)) { e.textContent = t('bad_words'); return 'keep'; }
    var fs = PF.mimg || [];
    run(async function () {
      var m = await rpc('create_maintenance', { p_building: l.b, p_unit: l.u, p_scope: 'unit', p_title: s.slice(0, 120), p_details: s, p_estimate: null, p_currency: 'USD', p_location: null });
      for (var i = 0; i < fs.length; i++) await upload(fs[i], 'maintenance_photo', 'maintenance', m.id);
      PF.mimg = []; return { ok: t('req_sent'), after: function () { navTo('thome'); } };
    });
    return 'keep';
  };
  viaSheet('m-quote', async function (d) { var a = num('qa'); if (a <= 0) return { err: t('bad_amount') }; var m = await rpc('quote_maintenance', { p_req: d.id, p_amount: a, p_currency: v('qc'), p_note: null }); return { ok: m && m.status === 'awaiting_owner' ? t('maint_sent_owner') : t('saved') }; });
  A['m-approve'] = function (d) { run(async function () { await rpc('decide_maintenance', { p_req: d.id, p_approve: true, p_reason: null }); return { ok: t('maint_approved') }; }, true); return 'keep'; };
  viaSheet('m-reject', async function (d) {
    var r = v('mr2'); if (!r) return { err: t('need_reason') }; var m = find(D.maint, d.id);
    if (m && m._st === 'awaiting_owner') await rpc('decide_maintenance', { p_req: d.id, p_approve: false, p_reason: r }); else await rpc('cancel_maintenance', { p_req: d.id, p_reason: r });
    return { ok: t('saved') };
  });
  A['m-start'] = function (d) { if (!guard('maintenance', 'e')) return 'keep'; run(async function () { await rpc('start_maintenance', { p_req: d.id }); return { ok: t('saved') }; }, true); return 'keep'; };
  A['m-done'] = function (d) {
    if (!guard('maintenance', 'e')) return 'keep'; var m = find(D.maint, d.id), key = uuid();
    run(async function () {
      if (m._st === 'approved' || m._st === 'new') await rpc('start_maintenance', { p_req: d.id });
      /* The screen has no "actual cost" field yet: the approved estimate is recorded as the cost (see ISSUES-REMAINING). */
      await rpc('complete_maintenance', { p_req: d.id, p_actual_cost: m.amt > 0 ? m.amt : null, p_currency: m.cur, p_idempotency_key: key, p_note: null });
      return { ok: t('maint_done') };
    }, true);
    return 'keep';
  };

  /* ---------- Internal evaluations ---------- */
  viaSheet('rate', async function (d) {
    var x = TN(d.id), sc = readScores(x, null); if (!sc) return { err: t('need_scores') }; if (!v('rb')) return { err: t('need_basis') };
    await rpc('create_evaluation', { p_tenant: x.id, p_scores: sc, p_basis: v('rb'), p_recommend: v('rh'), p_note: v('rn') || null, p_lease: v('rl') || null });
    return { ok: t('rate_saved'), after: function () { backToRating(TN(x.id)); } };
  });
  viaSheet('rate-edit', async function (d) {
    var r = find(D.ratings, d.id), x = TN(r.t), sc = readScores(x, r); if (!sc) return { err: t('need_scores') }; if (!v('rb')) return { err: t('need_basis') };
    await rpc('update_evaluation', { p_id: r.id, p_expected_version: r.ver, p_scores: sc, p_basis: v('rb'), p_recommend: v('rh'), p_note: v('rn') || null });
    return { ok: t('rate_saved'), after: function () { backToRating(TN(x.id)); } };
  });

  /* ---------- Documents: private storage, short-lived links ---------- */
  viaSheet('add-doc', async function (d) {
    var ow = d.ow, f = files('df')[0], k = d.l ? 'contract' : v('dk'); if (!f) return { err: t('need_file') };
    var x = ow === 'o' ? O(d.id) : ow === 'b' ? B(d.id) : TN(d.id);
    if ((k === 'id' || k === 'other') && ow !== 'b' && !x.cons.docs) return { err: t('docs_nocons_err') };
    var kind, entity = ow === 'o' ? 'owner' : ow === 'b' ? 'building' : 'tenant', id = d.id;
    if (ow === 'b') kind = 'building_doc';
    else if (k === 'id') kind = 'identity';
    else if (k === 'contract') { kind = ow === 'o' ? 'owner_doc' : 'contract'; if (d.l) { entity = 'lease'; id = d.l; } }
    else kind = ow === 'o' ? 'owner_doc' : 'tenant_doc';
    if (v('dn')) { var ext = (f.n.match(/\.\w+$/) || [''])[0]; f = Object.assign({}, f, { n: v('dn') + ext }); if (f.file) f.file = new File([f.file], v('dn') + ext, { type: f.file.type }); }
    await upload(f, kind, entity, id); return { ok: t('doc_saved') };
  });
  A['view-doc'] = function (d) {
    (async function () {
      var doc = LV.docs[d.id]; if (!doc) { doc = (await sb.from('documents').select('id,path,file_name,mime_type,version,created_at').eq('id', d.id).maybeSingle()).data; if (!doc) { toast(t('noperm'), 'bad'); return; } }
      var r = await sb.storage.from(BUCKET).createSignedUrl(doc.path, 120);
      if (r.error) { toast(errMsg(r.error), 'bad'); return; }
      var img = /^image\//.test(doc.mime_type);
      sheet({ title: esc(doc.file_name), wide: 1, body: (img ? '<img class="full" src="' + esc(r.data.signedUrl) + '" alt="">' : '<div class="filebox big">' + icon('file') + '<b>' + esc(doc.file_name) + '</b><a class="btn ghost" target="_blank" rel="noopener" href="' + esc(r.data.signedUrl) + '">' + lt('open_file') + '</a></div>') +
        kv([[t('uploaded'), fd(day(doc.created_at))], [t('version'), doc.version]]) + '<div class="notice">' + icon('lock') + '<p>' + t('doc_private') + '</p></div>' });
    })().catch(function (e) { toast(errMsg(e), 'bad'); });
    return 'keep';
  };

  /* ---------- Settings ---------- */
  A['save-rate'] = function () { var r = num('rate'); if (r < 100 || r > 100000) { toast(t('bad_rate'), 'bad'); return 'keep'; } run(async function () { await rpc('set_exchange_rate', { p_rate: r, p_note: null }); return { ok: t('saved') }; }); return 'keep'; };
  A['save-acct'] = function () { var a = v('acct'); if (!a) { toast(t('need_fields'), 'bad'); return 'keep'; } run(async function () { await rpc('update_org_settings', { p: { payment_account: a } }); return { ok: t('saved') }; }); return 'keep'; };

  /* ---------- Login accounts (server function; the service key never reaches the browser) ---------- */
  var KIND = { a: 'admin', e: 'staff', o: 'owner', t: 'tenant' };
  viaSheet('acc-create', async function (d) {
    var x = accObj(d.k, d.id), u = v('xu').toLowerCase(), p = document.getElementById('f_xp').value;
    if (!u || !p) return { err: t('need_acc') }; if (!okUser(u)) return { err: t('bad_user') }; if (!okPw2(p)) return { err: lt('pw_rule') };
    await fn('accounts', { action: 'create', kind: KIND[d.k], link_id: x.id, username: u, password: p, contact_email: x.email || null });
    return { ok: tf('acc_made', { u: u }) };
  });
  viaSheet('acc-edit', async function (d) {
    var x = accObj(d.k, d.id), u = v('xu').toLowerCase(), m = v('xm').toLowerCase();
    if (!okUser(u)) return { err: t('bad_user') }; if (m && !okEmail(m)) return { err: t('bad_email') };
    await fn('accounts', { action: 'update', profile_id: x.pid, username: u, contact_email: m || null }); return { ok: t('saved') };
  });
  viaSheet('acc-pw', async function (d) {
    var x = accObj(d.k, d.id), p = document.getElementById('f_xp').value; if (!okPw2(p)) return { err: lt('pw_rule') };
    await fn('accounts', { action: 'set_password', profile_id: x.pid, password: p, must_change: true }); return { ok: t('pw_done') };
  });
  A['acc-toggle'] = function (d) {
    var x = accObj(d.k, d.id); if (!x || !x.pid) { toast(t('noperm'), 'bad'); return 'keep'; }
    var on = x.accOn, go2 = function () { run(async function () { await fn('accounts', { action: on ? 'disable' : 'enable', profile_id: x.pid }); return { ok: on ? t('acc_disabled_ok') : t('acc_enabled') }; }); };
    if (!on) { go2(); return 'keep'; }
    ask(t('disable') + ' · ' + nm(x), t('acc_disable_p'), t('disable'), function () { setTimeout(go2, 0); }, 'bad'); return 'keep';
  };
  /* Suggested passwords come from the browser's secure random source (the demo used Math.random) */
  window.genPw = function () {
    var a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ', d = '23456789', r = crypto.getRandomValues(new Uint32Array(12)), s = '';
    for (var i = 0; i < 12; i++) s += (i === 4 || i === 9 ? d[r[i] % d.length] : a[r[i] % a.length]); return s;
  };
  window.accOn = function (k, x) { return k === 'a' ? true : x.acc ? !!x.accOn : (k === 'o' ? x.status !== 'disabled' : !!x.on); };

  /* ---------- Switches handled before the page's own handler ---------- */
  document.addEventListener('change', function (e) {
    var el = e.target, a;
    if ((a = el.getAttribute('data-perm'))) {
      e.stopImmediatePropagation();
      var p = a.split('|'), x = E(p[0]); if (!x) return;
      var cur = Object.assign({}, x.perm[p[1]] || {}); if (el.checked) { cur[p[2]] = 1; if (p[2] !== 'v') cur.v = 1; } else { delete cur[p[2]]; if (p[2] === 'v') cur = {}; }
      run(async function () { await rpc('set_employee_permission', { p_employee: x.id, p_module: p[1], p_view: !!cur.v, p_edit: !!cur.e, p_create: !!cur.c }); return { ok: t('perm_saved') }; });
      return;
    }
    if ((a = el.getAttribute('data-crit'))) {
      e.stopImmediatePropagation(); var c = D.criteria.find(function (z) { return z.k === a; }), on = el.checked;
      run(async function () { await rpc('upsert_criterion', { p_key: c.k, p_name_en: c.en, p_name_ar: c.ar, p_position: D.criteria.indexOf(c) + 1, p_active: on }); return { ok: t('saved') }; });
      return;
    }
    if ((a = el.getAttribute('data-cons'))) {
      e.stopImmediatePropagation();
      var purpose = a === 'docs' ? 'identity_documents' : a === 'push' ? 'push' : null, want = el.checked;
      if (!purpose) return;
      var doIt = function () { run(async function () { await rpc('record_consent', { p_purpose: purpose, p_granted: want, p_text_version: TEXT_VERSION, p_tenant: null, p_owner: null }); if (a === 'docs' && !want) sweep(); return { ok: want ? t('saved') : t(a === 'docs' ? 'cons_docs_off' : 'saved'), tone: want ? 'ok' : 'info' }; }); };
      if (purpose === 'identity_documents' && !want) { el.checked = true; ask(t('docs_off_t'), t('docs_off_p'), t('withdraw'), function () { setTimeout(doIt, 0); }, 'bad'); return; }
      doIt(); return;
    }
    if (el.getAttribute('data-tpl') || el.getAttribute('data-ls') || el.getAttribute('data-lo')) { e.stopImmediatePropagation(); LV.changeLive(el); }
  }, true);

  /* ---------- Requests: account deletion, copy of data, correction, reports ---------- */
  async function endLocal() { S.user = null; dropLocal(); await sb.auth.signOut({ scope: 'local' }).catch(function () {}); blank(); S.view = { p: 'login' }; S.stack = []; }
  function req(kind, details, ref, reason) { return rpc('submit_request', { p_kind: kind, p_details: details || null, p_ref: ref || null, p_reason: reason || null }); }
  A['delete-me'] = function () {
    if (!v('delok')) return formErr(t('need_del_ok'));
    ask(t('del_acc'), t('del_confirm'), t('del_go'), function () { setTimeout(function () { run(async function () { await req('delete_account'); await endLocal(); return { signedOut: true, ok: lt('del_done'), tone: 'info' }; }); }, 0); }, 'bad');
    return 'keep';
  };
  viaSheet('data-req', async function (d) {
    if (d.k === 'fix' && !v('rqt')) return { err: t('need_text') };
    var kind = d.k === 'copy' ? 'data_copy' : d.k === 'fix' ? 'correction' : 'delete_account';
    await req(kind, v('rqt'));
    if (kind === 'delete_account') { await endLocal(); return { signedOut: true, ok: lt('del_done'), tone: 'info' }; }
    return { ok: t('req_sent') };
  });
  var report0 = A.report;
  A.report = function (d) {
    if (!S.user || role() === 'visitor') { toast(lt('report_login'), 'info'); return 'keep'; }
    SH = null; report0(d); if (!SH) return 'keep';
    SH.onOk = null; SH.liveOk = async function () {
      var w = (document.querySelector('input[name="rw"]:checked') || {}).value, it = d.k === 'msg' ? find(D.msgs, d.id) : d.k === 'ntf' ? find(D.nts, d.id) : D.listings.find(function (z) { return z.id == d.id; });
      var ref = d.k + ':' + (d.k === 'lst' && it ? it.u : d.id);
      await req('report', (v('rt') || (it ? (it.text || ltitle(it)) : '')).slice(0, 2000), ref, w);
      return { ok: t('report_ok') };
    };
    return 'keep';
  };
  function resolveReq(d) { if (!can('erase', 'e') && !guard('inbox', 'e')) return 'keep'; run(async function () { await rpc('resolve_request', { p_id: d.id, p_status: 'done', p_resolution: null }); return { ok: t('saved') }; }); return 'keep'; }
  A['close-req'] = resolveReq; A['resolve-rpt'] = resolveReq;
  A.erase = function (d) {
    if (!can('erase', 'e')) { toast(t('noperm'), 'bad'); return 'keep'; }
    ask(t('erase_t'), t('erase_confirm'), t('erase_btn'), function () { setTimeout(function () { run(async function () { await rpc('erase_tenant', { p_tenant: d.id }); sweep(); return { ok: t('erased'), after: function () { S.stack = []; navTo('tenants'); } }; }); }, 0); }, 'bad');
    return 'keep';
  };

  /* ---------- Messages with the management ---------- */
  A['send-msg'] = function () {
    var r = role(), x = r === 'tenant' ? myTenant() : r === 'owner' ? myOwner() : null; if (!x) return 'keep';
    if (x.blocked) { toast(t('you_blocked'), 'bad'); return 'keep'; }
    var s2 = v('msg'); if (!s2) return formErr(t('need_text')); if (foul(s2)) return formErr(t('bad_words'));
    run(async function () { await rpc('send_message', { p_body: s2, p_tenant: null, p_owner: null }); return { ok: t('sent') }; });
    return 'keep';
  };
  A.reply = function (d) {
    if (!guard('inbox', 'e')) return 'keep'; var s2 = v('rp'); if (!s2) { formErr(t('need_text')); return 'keep'; } if (foul(s2)) { formErr(t('bad_words')); return 'keep'; }
    var id = d.id.slice(2), isO = d.id[0] === 'o';
    run(async function () { await rpc('send_message', { p_body: s2, p_tenant: isO ? null : id, p_owner: isO ? id : null }); return { ok: t('sent'), after: function () { if (SH) closeSheet(); A.thread(d); } }; });
    return 'keep';
  };
  A.block = function (d) {
    if (!guard('inbox', 'e')) return 'keep'; var w = threadWho(d.id), id = d.id.slice(2), isO = d.id[0] === 'o', want = !w.blocked;
    run(async function () { await rpc('set_messaging_block', { p_tenant: isO ? null : id, p_owner: isO ? id : null, p_blocked: want }); return { ok: want ? t('blocked_ok') : t('unblocked_ok') }; }, true);
    return 'keep';
  };

  /* ---------- Notices to tenants ---------- */
  A['send-ntf'] = function () {
    if (!guard('notifications', 'c')) return 'keep'; var s2 = v('ntext'), to = v('nto'), k = v('nk'); if (!s2) return formErr(t('need_text')); if (foul(s2)) return formErr(t('bad_words'));
    run(async function () { var n = await rpc('send_announcement', { p_target: to, p_kind: k, p_text: s2 }); return { ok: tf('ntf_sent', { n: n }) }; });
    return 'keep';
  };
  A.remind = function () {
    if (!guard('notifications', 'c')) return 'keep';
    var due = monthLeases().filter(function (l) { var s2 = rentStatus(l); return s2 && s2 !== 'paid'; });
    run(async function () {
      var n = 0; for (var i = 0; i < due.length; i++) { var l = due[i]; n += await rpc('send_announcement', { p_target: 't:' + l.t, p_kind: 'rem', p_text: 'تذكير: ما زال إيجار ' + fmo(CM) + ' مستحقًا. · Reminder: ' + fmo(CM) + ' rent is still due.' }); }
      return { ok: tf('reminded', { n: n }) };
    });
    return 'keep';
  };

  /* ---------- Tasks ---------- */
  viaSheet('add-task', async function () {
    if (!v('kt') || !v('kd')) return { err: t('need_fields') };
    await ins('tasks', { title: v('kt'), due_on: v('kd'), assigned_to: v('kw') && v('kw') !== 'admin' ? v('kw') : null }); return { ok: t('saved') };
  });
  A['task-done'] = function (d) {
    var k = find(D.tasks, d.id); if (!k) return 'keep'; if (!can('tasks', 'e')) { toast(t('noperm'), 'bad'); return 'keep'; }
    run(async function () { await upd('tasks', d.id, { done_at: k.status === 'done' ? null : new Date().toISOString() }); return {}; });
    return 'keep';
  };

  /* ---------- Rental listings: a listing is a vacant unit switched on for rent ---------- */
  function vacantUnits() { return D.units.filter(function (u) { return !u.listed && !D.leases.some(function (l) { return l.u === u.id && (l.status === 'active' || l.status === 'pending'); }) && scopeIds().indexOf(u.b) >= 0; }); }
  A['add-listing'] = function () {
    if (!guard('listings', 'c')) return 'keep'; var us = vacantUnits();
    if (!us.length) { toast(lt('no_vacant'), 'info'); return 'keep'; }
    var uopt = function (a) { var o = us.filter(function (u) { var b = B(u.b); return !a || b.g + '|' + b.d === a; }).map(function (u) { return [u.id, unitName(u) + ' · ' + money(u.rent, u.cur)]; }); return o.length ? o : [['', t('ar_nounit')]]; };
    sheet({ title: t('add_listing'), body: '<p class="muted sm">' + lt('list_p') + '</p>' + fsel('lar', t('location'), [['', t('all_dist')]].concat(locOpts()), '') + fsel('lun', lt('pick_unit') + ' *', uopt(''), us[0].id), onOk: function () { return 'x'; } });
    SH.onOk = null; document.getElementById('f_lar').onchange = function () { var o = document.createElement('div'), s = document.getElementById('f_lun'); o.innerHTML = fsel('tmp', '', uopt(v('lar')), ''); s.innerHTML = o.querySelector('select').innerHTML; formErr(''); S._err = false; }; // the area narrows the units
    SH.liveOk = async function () { if (!v('lun')) return { err: t('ar_nounit') }; await rpc('set_unit_listed', { p_unit: v('lun'), p_listed: true }); return { ok: t('saved') }; };
    return 'keep';
  };
  A['del-listing'] = function (d) {
    if (!guard('listings', 'e')) return 'keep'; var x = D.listings.find(function (z) { return z.id == d.id; }); if (!x || !x.u) return 'keep';
    ask(t('del'), t('del_listing_p'), t('del'), function () { setTimeout(function () { run(async function () { await rpc('set_unit_listed', { p_unit: x.u, p_listed: false }); return { ok: t('saved') }; }); }, 0); }, 'bad');
    return 'keep';
  };

  /* ---------- Employees and permissions ---------- */
  async function grantAll(empId, perm) {
    /* an employee who gives rights writes only the sections they may give; the options stay with the administrator */
    await Promise.all(MODS.filter(function (z) { return role() === 'admin' || !isOpt(z[0]); }).map(function (z) { var o = perm[z[0]] || {};
      return rpc('set_employee_permission', { p_employee: empId, p_module: z[0], p_view: !!(o.v || o.e || o.c), p_edit: !!o.e, p_create: !!o.c }); }));
  }
  viaSheet('add-emp', async function () {
    var n = nameV('en', 'ea'), e = v('ee').toLowerCase(); if (!n) return { err: t('need_name') }; if (!e) return { err: t('need_fields') }; if (!okEmail(e)) return { err: t('bad_email') };
    if (D.employees.some(function (z) { return z.email === e; })) return { err: t('dup_email') }; if (v('ep') && !okPhone(v('ep'))) return { err: t('bad_phone') };
    var ae = accCheck('e', null, e); if (ae) return { err: ae };
    var x = await rpc('save_employee', { p_id: null, p_full_name: n.en, p_full_name_ar: n.ar || null, p_title: v('et') || v('eta') || null, p_title_ar: v('eta'), p_phone: phoneE164(v('ep')), p_email: e, p_all_buildings: false, p_active: true });
    if (v('etp') && can('staff_rights', 'e')) { var perm = P(TPL[v('etp')]); for (var m in perm) for (var a in perm[m]) if (!grantable(m, a)) delete perm[m][a]; await grantAll(x.id, perm); }
    var am = await makeAccount('staff', x.id, e);
    return { ok: am || t('saved'), tone: am ? 'bad' : 'ok', after: function () { go('employee', x.id); } };
  });
  viaSheet('edit-emp', async function (d) {
    var x = E(d.id), n = nameV('en', 'ea'), e = v('ee').toLowerCase(); if (!n) return { err: t('need_name') }; if (!okEmail(e)) return { err: t('need_fields') };
    if (D.employees.some(function (z) { return z !== x && z.email === e; })) return { err: t('dup_email') }; if (v('ep') && !okPhone(v('ep'))) return { err: t('bad_phone') };
    await rpc('save_employee', { p_id: x.id, p_full_name: n.en, p_full_name_ar: n.ar || null, p_title: v('et') || v('eta') || null, p_title_ar: v('eta'), p_phone: phoneE164(v('ep')), p_email: e, p_all_buildings: !!x.allB, p_active: x.on !== false });
    return { ok: t('saved') };
  });
  A['perm-all'] = function (d) {
    var x = permEdit(d.id); if (!x) return 'keep'; var perm = {};
    MODS.forEach(function (m) { m[1].split('').forEach(function (a) { if (grantable(m[0], a)) { perm[m[0]] = perm[m[0]] || {}; perm[m[0]][a] = 1; } }); });
    run(async function () { await grantAll(x.id, perm); return { ok: t('perm_saved') }; }); return 'keep';
  };
  A['perm-none'] = function (d) { var x = permEdit(d.id); if (!x) return 'keep'; run(async function () { await grantAll(x.id, {}); return { ok: t('perm_saved') }; }); return 'keep'; };

  /* ---------- Evaluation criteria, notes ---------- */
  viaSheet('crit-add', async function () { if (!v('ce') || !v('ca')) return { err: t('need_fields') }; await rpc('upsert_criterion', { p_key: 'c' + Date.now().toString(36), p_name_en: v('ce'), p_name_ar: v('ca'), p_position: D.criteria.length + 1, p_active: true }); return { ok: t('saved') }; });
  viaSheet('crit-edit', async function (d) {
    var c = D.criteria.find(function (z) { return z.k === d.id; }); if (!v('ce') || !v('ca')) return { err: t('need_fields') };
    await rpc('upsert_criterion', { p_key: c.k, p_name_en: v('ce'), p_name_ar: v('ca'), p_position: D.criteria.indexOf(c) + 1, p_active: c.on }); return { ok: t('saved') };
  });
  viaSheet('edit-note', async function (d) { var n = v('no') || v('na'); if (!n) return { err: t('need_text') }; await ins('internal_notes', { tenant_id: d.id, note: n }); return { ok: t('saved') }; });
  viaSheet('rate-note', async function (d) { var r = find(D.ratings, d.id); await rpc('update_evaluation_note', { p_id: r.id, p_expected_version: r.ver, p_note: v('rn') || null }); return { ok: t('saved'), after: function () { backToRating(TN(r.t)); } }; });

  /* ---------- Support contact in Settings (administrator) ---------- */
  var pSet0 = PAGES.settings;
  PAGES.settings = function () {
    var h = pSet0(); if (!can('settings', 'e')) return h;
    return h + card(lt('sup_t'), '<p class="muted sm">' + lt('sup_admin') + '</p>' + g2(fi('sph', lt('sup_ph'), D.phone, 'tel', ' dir="ltr"') + fi('sem', lt('sup_em'), D.supportEmail, 'email', ' dir="ltr"')) + '<div class="acts">' + btn('save-sup', 'ok', t('save'), 'pri') + '</div>');
  };
  A['save-sup'] = function () {
    var ph2 = v('sph'), em = v('sem').toLowerCase(); if (ph2 && !okPhone(ph2)) { toast(t('bad_phone'), 'bad'); return 'keep'; } if (em && !okEmail(em)) { toast(t('bad_email'), 'bad'); return 'keep'; }
    run(async function () { await rpc('update_org_settings', { p: { support_phone: phoneE164(ph2) || '', support_email: em } }); return { ok: t('saved') }; });
    return 'keep';
  };

  /* ---------- Not connected yet: say so instead of saving in this tab ---------- */
  A['erase-owner'] = function (d) {
    if (!can('erase', 'e')) { toast(t('noperm'), 'bad'); return 'keep'; }
    if (D.buildings.some(function (b) { return b.ownerId === d.id; })) { toast(t('erase_o_blds'), 'bad'); return 'keep'; }
    ask(t('erase_ot'), t('erase_confirm'), t('erase_btn'), function () { setTimeout(function () { run(async function () { await rpc('erase_owner', { p_owner: d.id }); sweep(); return { ok: t('erased'), after: function () { S.stack = []; navTo('owners'); } }; }); }, 0); }, 'bad');
    return 'keep';
  };
  /* ---------- Reports: totals computed by the tested server function (report_finance), shown above the screen's own estimate ---------- */
  LV.rep = {};
  var pReports0 = window.pReports;
  window.pReports = PAGES.reports = function () {
    var h = pReports0(); if (!S.user || (role() !== 'owner' && !can('reports'))) return h;
    var ms = repMonths(S.tab.rep || 'm'), f = F('reports'), y = +ms[ms.length - 1].slice(0, 4), mo = +ms[ms.length - 1].slice(5, 7);
    var from = ms[0] + '-01', to = ms[ms.length - 1] + '-' + String(lastDay(y, mo)).padStart(2, '0'), key = from + '|' + to + '|' + (f.b || '');
    var r = LV.rep[key];
    if (r === undefined) {
      LV.rep[key] = null;
      rpc('report_finance', { p_from: from, p_to: to, p_building: f.b || null, p_currency: 'USD' })
        .then(function (x) { LV.rep[key] = x; }, function (e) { LV.rep[key] = { err: errMsg(e) }; })
        .then(function () { if (S.view.p === 'reports') lateRender(); });
    }
    var body = !r ? '<p class="muted">' + lt('loading') + '</p>' : r.err ? '<p class="err">' + esc(r.err) + '</p>' :
      kv([[lt('rp_col'), fmtU(+r.collected)], [lt('rp_out'), fmtU(+r.outstanding)], [lt('rp_over'), fmtU(+r.overdue)], [lt('rp_pend'), fmtU(+r.pending_review)],
          [lt('rp_exp'), fmtU(+r.expenses)], [lt('rp_net'), fmtU(+r.net_income)], [lt('rp_cred'), fmtU(+r.overpayment_credit)], +r.reversed ? [lt('rp_rev'), fmtU(+r.reversed)] : null]) +
      '<p class="muted sm">' + lt('rp_note') + '</p>';
    var card0 = '<section class="card" id="srv_rep"><div class="ch"><h2>' + lt('rp_t') + '</h2></div>' + body + '</section>', i = h.indexOf('<div class="minis">');
    return i >= 0 ? h.slice(0, i) + card0 + h.slice(i) : h + card0;
  };
  /* ---------- Photos, document versions, owner internal record, paper consent, listings, lease terms, repair cost ---------- */
  viaSheet('add-photos', async function (d) {
    var b = B(d.id), fs = files('ph').filter(function (f) { return f.src || f.file; }); if (!fs.length) return { err: t('need_photo') };
    var mo = v('pmo') || CM, n = 0;
    for (var i = 0; i < fs.length; i++) { var doc = await upload(fs[i], 'building_photo', 'building', b.id); await rpc('set_photo_month', { p_doc: doc.id, p_month: mo }); n++; }
    if (v('pown') && b.ownerId) await rpc('notify_owner_photos', { p_building: b.id, p_count: n, p_month: mo });
    return { ok: t('photos_saved') };
  });
  viaSheet('m-photos', async function (d) {
    var fs = files('mp').filter(function (f) { return f.src || f.file; }); if (!fs.length) return { err: t('need_photo') };
    for (var i = 0; i < fs.length; i++) await upload(fs[i], 'maintenance_photo', 'maintenance', d.id);
    return { ok: t('photos_saved') };
  });
  viaSheet('replace-doc', async function (d) {
    var old = LV.docs[d.id], f = files('df')[0]; if (!old) return { err: t('noperm') }; if (!f) return { err: t('need_file') };
    var entity = old.lease_id && old.kind !== 'identity' ? 'lease' : old.tenant_id ? 'tenant' : old.owner_id ? 'owner' : old.building_id ? 'building' : old.maintenance_id ? 'maintenance' : 'org';
    var id = entity === 'lease' ? old.lease_id : entity === 'tenant' ? old.tenant_id : entity === 'owner' ? old.owner_id : entity === 'building' ? old.building_id : entity === 'maintenance' ? old.maintenance_id : null;
    await upload(f, old.kind, entity, id, old.id); return { ok: t('doc_saved') };
  });
  viaSheet('edit-oint', async function (d) {
    var fee = v('of') === '' ? null : num('of'); if (fee != null && (fee < 0 || fee > 50)) return { err: t('bad_amount') };
    await rpc('save_owner_internal', { p_owner: d.id, p_fee: fee, p_agreement: v('og') || null, p_note: v('ono') || null, p_note_ar: v('ona') || null });
    return { ok: t('saved') };
  });
  /* Repair done: ask for the actual cost (the estimate is only the default) */
  A['m-done'] = function (d) {
    if (!guard('maintenance', 'e')) return 'keep'; var m = find(D.maint, d.id), key = uuid();
    sheet({ title: t('done'), body: g2(fm('mac', lt('actual_cost') + ' *', m.amt > 0 ? m.amt : '') + curSel('mcc', m.cur || 'USD')) + '<p class="muted sm">' + lt('actual_cost_h') + '</p>', onOk: function () {} });
    if (SH) { SH.onOk = null; SH.liveOk = async function () {
      var a = num('mac'); if (!(a >= 0) || v('mac') === '') return { err: t('bad_amount') };
      if (m._st === 'approved' || m._st === 'new') await rpc('start_maintenance', { p_req: d.id });
      await rpc('complete_maintenance', { p_req: d.id, p_actual_cost: a, p_currency: v('mcc'), p_idempotency_key: key, p_note: null });
      return { ok: t('maint_done') };
    }; }
    return 'keep';
  };
  /* Permission template, listing status and offer: change events on selects and inputs */
  LV.changeLive = async function (el) {
    var a;
    if ((a = el.getAttribute('data-tpl'))) {
      var x = permEdit(a); if (!x || !el.value) return; var perm = P(TPL[el.value]);
      for (var m in perm) for (var ac in perm[m]) if (!grantable(m, ac)) delete perm[m][ac];
      run(async function () { await grantAll(x.id, perm); return { ok: t('perm_saved') }; }); return;
    }
    var li = (a = el.getAttribute('data-ls') || el.getAttribute('data-lo')) ? D.listings.find(function (z) { return String(z.id) === String(a); }) : null;
    if (!li) return; if (!guard('listings', 'e')) { render(); return; }
    var args = el.getAttribute('data-ls') ? { p_unit: li.u, p_available: el.value === 'av', p_offer_pct: null } : { p_unit: li.u, p_available: null, p_offer_pct: Math.max(0, Math.min(50, Math.round(+el.value || 0))) };
    run(async function () { await rpc('set_unit_offer', args); return { ok: t('saved') }; });
  };
  /* owner-activate: live owners are created active by the management (self sign-up is off), so the button never shows.
     del-req: the public deletion page explains the in-app path and the support contact instead of a web form. */
  ['del-req', 'owner-activate'].forEach(function (k) { if (A[k]) A[k] = notLive; });
  LV.notLive = notLive; LV.errMsg = errMsg;

  /* ---------- Start: restore a saved session ---------- */
  /* No connection at start: keep the saved session and offer a retry, instead of signing the user out */
  function offlineScreen() { LV.offline = true; render(); }
  function offlinePage() {
    return '<div class="shell solo"><div class="main"><main class="page" id="page"><div class="card" style="max-width:420px;margin:15vh auto;text-align:center">' +
      '<h2>' + (ar() ? 'لا يوجد اتصال' : 'No connection') + '</h2><p class="muted">' + (ar() ? 'تعذّر الوصول إلى الخادم. بياناتك محفوظة؛ تحقق من الإنترنت ثم أعد المحاولة.' : 'The server cannot be reached. You are still signed in; check the internet and try again.') + '</p>' +
      '<div class="acts" style="justify-content:center"><button class="btn pri" data-act="retry-start">' + (ar() ? 'إعادة المحاولة' : 'Try again') + '</button></div></div></main></div></div>';
  }
  A['retry-start'] = function () { LV.offline = false; S.user = null; S.view = { p: 'login' }; start(); return 'keep'; };
  function start() {   // the page asked for by the address (#privacy) stays
    sb.auth.getSession().then(function (r) {
      if (!r.data.session) { render(); return; }
      busy(true); afterLogin().catch(function (e) {
        if (errMsg(e) === lt('net')) { offlineScreen(); return; }
        toast(errMsg(e), 'bad'); dropLocal(); sb.auth.signOut({ scope: 'local' }).catch(function () {}); blank(); S.user = null; S.view = { p: 'login' }; render();
      }).finally(function () { busy(false); });
    });
  }
  /* Only when every file of the app is here: an answer that came back before the last of them was shown as "no connection" */
  S.user = null; S.view = { p: 'login' };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
