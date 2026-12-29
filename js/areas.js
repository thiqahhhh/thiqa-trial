/* Areas the company adds itself. They join the fixed list of their governorate (GV) and are then a choice like any other.
   An entry is [saved name, Arabic name, id of an added area, gone]. Entries are never taken out of the list while the app is open,
   because buildings and listings point to them by position; a removed one is marked "gone" and no longer offered. */
Object.assign(T, {
  ar_t: ['Areas', 'المناطق'], ar_p: ['Areas you add here become a choice when a building or a rental listing is added.', 'المناطق التي تضيفها هنا تظهر ضمن الخيارات عند إضافة بناية أو إعلان إيجار.'],
  ar_add: ['Add a new area', 'إضافة منطقة جديدة'], ar_name: ['Area name', 'اسم المنطقة'], ar_en: ['Name in English (optional)', 'الاسم بالإنجليزية (اختياري)'],
  ar_save: ['Add the area', 'إضافة المنطقة'], ar_ok: ['{n} was added to the areas', 'أُضيفت {n} إلى المناطق'], ar_dup: ['{n} is already in the list', '{n} موجودة في القائمة'],
  ar_short: ['Write the name of the area', 'اكتب اسم المنطقة'], ar_long: ['The name is too long', 'الاسم طويل جدًا'], ar_first: ['Press "Add the area" first, or clear its name', 'اضغط «إضافة المنطقة» أولًا، أو امسح اسمها'],
  ar_none: ['No added areas yet', 'لم تُضف أي منطقة بعد'], ar_used: ['Buildings: {n}', 'عدد البنايات: {n}'], ar_del: ['Remove', 'حذف'], ar_del_p: ['{n} will no longer be a choice.', 'لن تظهر {n} ضمن الخيارات.'],
  ar_busy: ['A building is in this area. Move it to another area first.', 'توجد بناية في هذه المنطقة. انقلها إلى منطقة أخرى أولًا.'],
  ar_nounit: ['No vacant unit in this area', 'لا توجد وحدة شاغرة في هذه المنطقة']
});
function areaMay() { return can('buildings', 'c') || can('buildings', 'e'); }
function areaRaw(d) { return ar() ? d[1] : d[0]; } // for toasts and errors, which are plain text
function areaNm(d) { return esc(areaRaw(d)); }
function areaFind(g, names) { var ns = names.map(norm).filter(Boolean); return GV[g][2].findIndex(function (d) { return !d[3] && (ns.indexOf(norm(d[0])) >= 0 || ns.indexOf(norm(d[1])) >= 0); }); }
/* Puts one added area in the list and gives its position */
function areaPut(g, x) {
  var L = GV[g][2], i = L.findIndex(function (d) { return d[0] === x.name; }), e = [x.name, x.name_ar || x.name, x.id || ''];
  if (i < 0) return L.push(e) - 1; if (L[i].length > 2) L[i] = e; return i;
}
function areaSync(rows) {
  GV.forEach(function (g) { g[2].forEach(function (d) { if (d.length > 2) d[3] = 1; }); });
  (rows || []).forEach(function (x) { var g = GV.findIndex(function (k) { return k[0] === x.city; }); if (g >= 0) areaPut(g, x); });
}
function areaCount(g, d) { return D.buildings.filter(function (b) { return b.g === g && b.d === d; }).length; }
/* The choice of an area with, under it, the box that adds a new one */
function areaField(id, val) {
  return fsel(id, t('location') + ' *', locOpts(val), val) + (areaMay() ? '<div class="ar-new"><button type="button" class="btn ghost sm" data-act="area-open" data-id="' + id + '" aria-expanded="false" aria-controls="ar_box">' + icon('plus') + '<span>' + t('ar_add') + '</span></button><div id="ar_box" class="ar-box" hidden>' +
    areaBox() + '<button type="button" class="btn pri sm" data-act="area-save" data-id="' + id + '">' + t('ar_save') + '</button></div></div>' : '');
}
function areaBox(g) { return fsel('ang', t('governorate'), GV.map(function (x, i) { return [i, esc(ar() ? x[1] : x[0])]; }), g || 0) + fi('anar', t('ar_name') + ' *', '', 'text', ' maxlength="60"') + fi('anen', t('ar_en'), '', 'text', ' dir="ltr" lang="en" maxlength="60"'); }
function areaRead() {
  var x = { g: +v('ang') || 0, ar: v('anar').replace(/\s+/g, ' '), en: v('anen').replace(/\s+/g, ' ') }; if (!x.ar) x.ar = x.en; if (!x.en) x.en = x.ar;
  x.err = x.ar.length < 2 || x.en.length < 2 ? t('ar_short') : x.ar.length > 60 || x.en.length > 60 ? t('ar_long') : foul(x.ar + ' ' + x.en) ? t('bad_words') : ''; return x;
}
/* Saves an area; the live app replaces this with a call to the server */
var areaStore = function (x, done) { done(areaPut(x.g, { name: x.en, name_ar: x.ar, id: 'a' + (++D.seq) })); };
/* A name typed in the box but not added yet would be lost with the building saved in another area */
function areaPending() { var b = document.getElementById('ar_box'); if (!b || b.hidden || !(v('anar') || v('anen'))) return false; formErr(t('ar_first')); return true; }
A['area-open'] = function (d, b) {
  var x = document.getElementById('ar_box'), s = document.getElementById('f_' + d.id); x.hidden = !x.hidden; b.setAttribute('aria-expanded', String(!x.hidden));
  if (!x.hidden) { document.getElementById('f_ang').value = v(d.id).split('|')[0]; document.getElementById('f_anar').focus(); } else s.focus();
  return 'keep';
};
A['area-save'] = function (d) {
  var x = areaRead(), old, pick = function (i, k) {
    var s = document.getElementById('f_' + d.id), val = x.g + '|' + i; if (!s) return;
    var o = document.createElement('div'); o.innerHTML = fsel('tmp', '', locOpts(val), val); s.innerHTML = o.querySelector('select').innerHTML; s.value = val;
    ['anar', 'anen'].forEach(function (z) { document.getElementById('f_' + z).value = ''; }); document.getElementById('ar_box').hidden = true;
    document.querySelector('[data-act=area-open]').setAttribute('aria-expanded', 'false'); formErr(''); s.focus(); toast(tf(k, { n: areaRaw(GV[x.g][2][i]) }));
  };
  if (x.err) { formErr(x.err); return 'keep'; }
  old = areaFind(x.g, [x.ar, x.en]); if (old >= 0) pick(old, 'ar_dup'); else areaStore(x, function (i) { pick(i, 'ar_ok'); });
  return 'keep';
};
/* The administrator's list on the settings page */
function areaCard() {
  var out = []; GV.forEach(function (g, gi) { g[2].forEach(function (d, di) { if (d[2] && !d[3]) { var n = areaCount(gi, di); out.push(srow('<span class="si">' + icon('pin') + '</span>', areaNm(d), esc(ar() ? g[1] : g[0]) + (n ? ' · ' + tf('ar_used', { n: n }) : ''), n ? '' : ib('area-del', 'trash', t('ar_del') + ' ' + areaRaw(d), { g: gi, d: di }))); } }); });
  return card(t('ar_t'), '<p class="muted">' + t('ar_p') + '</p>' + (out.length ? '<div class="list flat">' + out.join('') + '</div>' : '<p class="muted">' + t('ar_none') + '</p>') + (areaMay() ? '<div class="acts">' + btn('area-add', 'plus', t('ar_add'), 'ghost sm') + '</div>' : ''));
}
A['area-add'] = function () {
  if (!areaMay()) return 'keep';
  sheet({ title: t('ar_add'), ok: t('ar_save'), body: areaBox(), onOk: function () { var x = areaRead(), i; if (x.err) return x.err; i = areaFind(x.g, [x.ar, x.en]); if (i >= 0) return tf('ar_dup', { n: areaRaw(GV[x.g][2][i]) }); areaStore(x, function (i) { toast(tf('ar_ok', { n: areaRaw(GV[x.g][2][i]) })); }); } });
  return 'keep';
};
var areaDrop = function (g, d) { GV[g][2][d][3] = 1; toast(t('saved')); };
A['area-del'] = function (d) {
  if (!can('settings', 'e')) return 'keep'; var g = +d.g, i = +d.d, x = GV[g][2][i]; if (areaCount(g, i)) { toast(t('ar_busy'), 'bad'); return 'keep'; }
  ask(t('ar_del'), tf('ar_del_p', { n: areaNm(x) }), t('ar_del'), function () { areaDrop(g, i); }, 'bad'); return 'keep';
};
