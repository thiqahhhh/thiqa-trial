/* Thiqa: shared helpers, constants and an empty data store. No sample data: the live app (app.html) loads only this file.
   The offline demo (index.html) loads a separate sample-data file after it to fill the store with made-up records. */
var TODAY = new Date().toISOString().slice(0, 10), CM = TODAY.slice(0, 7);
var D = { ver: 3, seq: 1000, lid: 1000, rate: 0, acct: '', qr: null, phone: '',
  log: [], rpts: [], reqs: [], msgs: [], nts: [], tasks: [], maint: [], listings: [] };

var sd = 7;
function rnd(n) { sd = (sd * 9301 + 49297) % 233280; return Math.floor(sd / 233280 * n); }
function nid(p) { return p + (++D.seq); }
function pad(n) { return String(n).padStart(2, '0'); }
function code6() { return String(100000 + rnd(900000)); }
function addDays(s, n) { var d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function lastDay(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
function addMonths(s, n) {
  var y = +s.slice(0, 4), m = +s.slice(5, 7) - 1 + n, day = +s.slice(8, 10);
  y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
  return y + '-' + pad(m + 1) + '-' + pad(Math.min(day, lastDay(y, m + 1)));
}
function nextMonth(m) { return addMonths(m + '-01', 1).slice(0, 7); }
function daysBetween(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 864e5); }
function find(a, id) { for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; }
function B(id) { return find(D.buildings, id); }
function U(id) { return find(D.units, id); }
function O(id) { return find(D.owners, id); }
function TN(id) { return find(D.tenants, id); }
function L(id) { return find(D.leases, id); }
function E(id) { return find(D.employees, id); }
function phoneGen() { return '+964 7' + ['70', '71', '80', '50'][rnd(4)] + ' ' + (100 + rnd(900)) + ' ' + (1000 + rnd(9000)); }

var GV = [["Baghdad","بغداد",[["Karrada","الكرادة"],["Mansour","المنصور"],["Jadriya","الجادرية"],["Adhamiya","الأعظمية"],["Kadhimiya","الكاظمية"],["Zayouna","زيونة"],["Yarmouk","اليرموك"],["Dora","الدورة"],["Harthiya","الحارثية"],["Ghazaliya","الغزالية"],["New Baghdad","بغداد الجديدة"]]],["Basra","البصرة",[["Corniche","الكورنيش"],["Jazaer","الجزائر"],["Hayyaniyah","الحيانية"],["Zubair","الزبير"]]],["Nineveh","نينوى",[["Left Bank, Mosul","الساحل الأيسر، الموصل"],["Right Bank, Mosul","الساحل الأيمن، الموصل"],["Zuhur, Mosul","الزهور، الموصل"]]],["Erbil","أربيل",[["Ainkawa","عينكاوة"],["Bakhtiari","بختياري"],["100 Meter Street","شارع 100 متر"],["Italian Village","القرية الإيطالية"]]],["Sulaymaniyah","السليمانية",[["Salim Street","شارع سالم"],["Bakrajo","بكرجو"],["Sarchinar","سرچنار"]]],["Duhok","دهوك",[["City Center","مركز المدينة"],["Zakho Road","طريق زاخو"],["Malta","مالطا"]]],["Kirkuk","كركوك",[["Rahimawa","رحيم آوا"],["Wasiti","واسطي"],["Arafa","عرفة"]]],["Najaf","النجف",[["Old City","المدينة القديمة"],["Ghadeer","الغدير"],["Amir","الأمير"]]],["Karbala","كربلاء",[["City Center","مركز المدينة"],["Hur","الحر"],["Husseiniya","الحسينية"]]],["Babil","بابل",[["Hilla Center","مركز الحلة"],["Musayyib","المسيب"]]],["Anbar","الأنبار",[["Ramadi","الرمادي"],["Fallujah","الفلوجة"],["Haditha","حديثة"]]],["Diyala","ديالى",[["Baqubah","بعقوبة"],["Khalis","الخالص"]]],["Salahaddin","صلاح الدين",[["Tikrit","تكريت"],["Samarra","سامراء"]]],["Wasit","واسط",[["Kut","الكوت"]]],["Dhi Qar","ذي قار",[["Nasiriyah","الناصرية"]]],["Maysan","ميسان",[["Amarah","العمارة"]]],["Muthanna","المثنى",[["Samawah","السماوة"]]],["Qadisiyyah","القادسية",[["Diwaniyah","الديوانية"]]]];
var TY = ['apt', 'house', 'villa', 'shop', 'office', 'clinic'], AM = ['elev', 'gen', 'park', 'ac', 'bal', 'sec', 'net', 'tank'];

/* Permission modules and which actions each one has: v view, e edit, c create */
var MODS = [['buildings', 'vec'], ['tenants', 'vec'], ['owners', 'vec'], ['payments', 'vec'], ['maintenance', 'vec'],
  ['ratings', 'vec'], ['documents', 'vc'], ['listings', 'vec'], ['reports', 'v'], ['inbox', 've'], ['notifications', 'c'],
  ['tasks', 'vec'], ['employees', 'vec'], ['accounts', 'vec']];
function P(s) { var o = {}; s.split(' ').forEach(function (x) { var q = x.split(':'); o[q[0]] = {}; q[1].split('').forEach(function (a) { o[q[0]][a] = 1; }); }); return o; }
var TPL = {
  tpl_reg: 'buildings:vec owners:vec listings:vec documents:vc',
  tpl_rent: 'tenants:v payments:vec notifications:c reports:v',
  tpl_maint: 'buildings:v maintenance:vec tasks:vec documents:v',
  tpl_docs: 'tenants:ve owners:v documents:vc',
  tpl_tenreg: 'buildings:v tenants:vec documents:vc ratings:v',
  tpl_rep: 'buildings:v payments:v reports:v'
};

/* Unit details and the matching listing stay in step */
function syncListing(u) {
  var x = D.listings.find(function (z) { return z.u === u.id; }); if (!x) return;
  x.pr = u.rent; x.c = u.cur; x.ar = u.area || 0; x.bd = u.beds; x.ba = u.baths; x.fl = u.floor; x.ds = u.desc || ''; x.dsAr = u.descAr || u.desc || ''; x.items = u.items || ''; x.itemsAr = u.itemsAr || u.items || ''; x.ap = u.approx || 0;
  if (window.uTy) { x.ty = uTy(u) || 'apt'; }
}
