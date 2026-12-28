/* Property types. A building has the usual type; a unit may differ (a shop under apartments): empty on a unit = same as its building.
   Places are never described or filtered by who may live in them. */
var PTY = ['apt', 'house', 'shop', 'office', 'clinic'], COM = ['shop', 'office', 'clinic'];
(function () {
  var X = {
    pt_label: ['Property type', 'نوع العقار'], pt_res: ['Residential', 'سكني'], pt_com: ['Commercial', 'تجاري'], pt_none: ['Not recorded', 'غير محدد'],
    pt_apt: ['Residential apartment', 'شقة سكنية'], pt_house: ['Residential house', 'بيت سكني'], pt_shop: ['Commercial shop', 'محل تجاري'], pt_office: ['Company office', 'مكتب شركة'], pt_clinic: ['Medical clinic', 'عيادة طبية'],
    pts_apt: ['Apartments', 'شقق سكنية'], pts_house: ['Houses', 'بيوت سكنية'], pts_shop: ['Shops', 'محلات تجارية'], pts_office: ['Company offices', 'مكاتب شركات'], pts_clinic: ['Medical clinics', 'عيادات طبية'], pts_villa: ['Villas', 'فلل'],
    pt_all: ['All', 'الكل'], pt_for: ['Looking for', 'أبحث عن'], pt_all_res: ['All residential', 'كل السكني'], pt_all_com: ['All commercial', 'كل التجاري'],
    pt_mixed: ['Units here can have another type: open the unit to change it.', 'يمكن أن يختلف نوع الوحدة: افتح الوحدة لتغييره.']
  };
  for (var k in X) T[k] = X[k];
})();
function isCom(ty) { return COM.indexOf(ty) >= 0; }
function uTy(u) { var b = B(u.b); return u.ty || (b && b.ty) || ''; }
/* The address, or the district when no address was written */
function bAddr(b) { return (ar() ? b.addrAr : b.addrEn) ? tx(b, 'addr') : GV[b.g] && GV[b.g][2][b.d] ? lloc(b) : '—'; }
/* Every type found in a building: its own and those of its units */
function bTys(b) { var o = []; D.units.forEach(function (u) { if (u.b === b.id) { var x = uTy(u); if (x && o.indexOf(x) < 0) o.push(x); } }); if (!o.length && b.ty) o.push(b.ty); return PTY.filter(function (k) { return o.indexOf(k) >= 0; }); }
/* all, n: units in the building and units of this type. When only some are of this type, their number is shown */
function ptBadge(ty, all, n) { return ty ? '<span class="bd ' + (isCom(ty) ? 'gold' : 'info') + '">' + t('pt_' + ty) + (n && n < all ? ' · ' + n : '') + '</span>' : ''; }
function ptKv(ty) { return [[t('pt_label'), ty ? t(isCom(ty) ? 'pt_com' : 'pt_res') + ' · ' + t('pt_' + ty) : t('pt_none')]]; }

/* The form field */
function ptFields(ty, hint) {
  return fsel('pty', t('pt_label'), (ty ? [] : [['', t('pt_none')]]).concat([['__g', t('pt_res')], ['apt', t('pt_apt')], ['house', t('pt_house')], ['__ge'], ['__g', t('pt_com')], ['shop', t('pt_shop')], ['office', t('pt_office')], ['clinic', t('pt_clinic')], ['__ge']]), ty || '', ' data-pty') + (hint ? '<p class="muted sm">' + hint + '</p>' : '');
}
function ptRead() { return { ty: v('pty') || '' }; }
/* What a unit keeps of its own: nothing when it equals its building, so it follows the building later */
function ptOwn(b, r) { return { ty: r.ty && r.ty !== ((b && b.ty) || '') ? r.ty : null }; }
document.addEventListener('change', function (e) {
  if (!(e.target.hasAttribute && e.target.hasAttribute('data-pty'))) return;
  var ty = e.target.value, one = function (id, a) { var x = document.getElementById('f_' + id); if (x && !x.getAttribute('data-hand')) x.value = a; };
  var bd = document.getElementById('f_ub'); if (bd) bd.closest('.fl').hidden = isCom(ty);
  one('bf', ty === 'house' ? 1 : 3); one('bp', ty === 'house' ? 1 : 2); // a new house starts as one unit; numbers typed by hand stay
});
document.addEventListener('input', function (e) { if (e.target.id === 'f_bf' || e.target.id === 'f_bp') e.target.setAttribute('data-hand', 1); });

/* The filter: all, residential, commercial, or one type. A place whose type was never recorded counts as an apartment, as in the rental offers. */
function ptIs(ty, k) { if (!k) return true; ty = ty || 'apt'; return k === 'com' ? isCom(ty) : k === 'res' ? !isCom(ty) : ty === k; }
function ptFit(ty, f) { return ptIs(ty, f.grp) && ptIs(ty, f.pt); }
function ptBar(k, f) {
  var o = function (x) { return [x, t('pts_' + x)]; };
  return selF(k, 'pt', [['', t('pt_label') + ': ' + t('pt_all')], ['com', t('pt_com')]].concat(COM.map(o).map(function (x) { return [x[0], '– ' + x[1]]; }), [['res', t('pt_res')], ['apt', '– ' + t('pts_apt')], ['house', '– ' + t('pts_house')]]), f.pt || '', t('pt_label'));
}
/* Rental offers: all, residential, commercial, and under each the types that go with it */
function ptChips(f) {
  var com = f.grp === 'com', sub = (com ? COM : ['apt', 'house', 'villa']).filter(function (k) { return k !== 'villa' || D.listings.some(function (x) { return x.ty === 'villa'; }); });
  return '<div class="whos" role="group" aria-label="' + esc(t('pt_for')) + '">' + [['', 'pt_all', 'dash'], ['res', 'pt_res', 'home'], ['com', 'pt_com', 'bldg']].map(function (x) { return '<button class="who' + ((f.grp || '') === x[0] ? ' on' : '') + '" aria-pressed="' + ((f.grp || '') === x[0]) + '"' + attr({ act: 'rchip', k: 'grp', v: x[0] }) + '>' + icon(x[2]) + '<span>' + t(x[1]) + '</span></button>'; }).join('') + '</div>' +
    (f.grp ? '<div class="chips wrap">' + rchip('ty', '', !f.ty, t(com ? 'pt_all_com' : 'pt_all_res')) + sub.map(function (k) { return rchip('ty', k, f.ty === k, t('pts_' + k)); }).join('') + '</div>' : '');
}
/* Words of a type, for the search box */
function ptWords(tys) { return tys.reduce(function (o, k) { return o.concat(T['pt_' + k], T['pts_' + k], T[isCom(k) ? 'pt_com' : 'pt_res']); }, []); }
