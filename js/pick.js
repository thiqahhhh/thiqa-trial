/* Choosing a name by typing it. The field stays the ordinary <select> it always was (its value, its events and its look);
   pickW() only puts it in a wrapper, and pressing it opens this search instead of the phone's own long list.
   Written once for every list of names: leases, tenants, owners, buildings, units, employees, areas, accounts and categories. */
Object.assign(T, {
  pk_ph: ['Search…', 'ابحث…'], pk_none: ['Nothing with this name', 'لا يوجد اسم مطابق'], pk_one: ['1 result', 'نتيجة واحدة'], pk_n: ['{n} results', '{n} نتيجة'], pk_two: ['2 results', 'نتيجتان'], pk_few: ['{n} results', '{n} نتائج'],
  pk_choose: ['Choose', 'اختر'], pk_s: ['Search', 'بحث'], pk_empty: ['Nothing to choose yet', 'لا توجد أسماء للاختيار بعد'], pk_clear: ['Clear the choice', 'إلغاء الاختيار']
});
/* The fields (their id without f_) that list names */
var PK_IDS = /^(pl|lu|lx|bo|mb|mu|kw|nto|nb|fo|fl|rl|lar|lun|bl|ang|ab|ap|si|ca|cac|cc|fce|fcr|po|pob|so\d|ja\d+)$/;
function pickW(sel, chip) { return '<span class="pk' + (chip ? ' pkc' : '') + '">' + sel + '</span>'; }
(function () {
  var P = null, STEP = 60, PH = /^\+?[\d\s()-]{7,}$/, PLACE = /^(choose|اختر)\s*(…|\.\.\.)?$/i, finger = function () { return window.matchMedia('(pointer: coarse)').matches; };   // P: the open search { sel, all, hits, shown, at, back }
  var el = function (id) { return document.getElementById(id); };
  window.pickOpen = function () { return !!P; };

  /* What each choice can be found by: its text, and for a person or a place of the company also the name in the other language and the telephone number */
  function words(sel) {
    var by = {}, add = function (list, f) { list.forEach(function (x) { by[x.id] = f(x); }); }, two = function (x) { return x ? [x.en, x.ar] : []; };
    var bl = {}, un = {}, tn = {}; D.buildings.forEach(function (b) { bl[b.id] = two(b); }); D.units.forEach(function (u) { un[u.id] = [u.label].concat(bl[u.b] || []); }); D.tenants.forEach(function (x) { tn[x.id] = two(x).concat([x.phone, x.phone2]); });
    add(D.owners, function (o) { return two(o).concat([o.phone, o.phone2]); }); add(D.employees, function (e) { return two(e).concat([e.phone]); });
    Object.assign(by, bl, un, tn); add(D.leases, function (l) { return (tn[l.t] || []).concat(un[l.u] || []); });
    var out = [], man = {}; D.owners.concat(D.tenants, D.employees).forEach(function (x) { man[x.id] = x.phone || ''; });
    Array.prototype.forEach.call(sel.options, function (o, i) {
      if (o.hidden) return; var g = o.parentNode.tagName === 'OPTGROUP' ? o.parentNode.label : '', id = o.value.replace(/^[a-z]:/, ''), k = by[o.value] || by[id] || [], f = [o.text].concat(k, o.getAttribute('data-k') || []);
      var clr = !o.value && PLACE.test(o.text.trim()); if (clr && !sel.value) return;   // "Choose…" is not a name; it is offered only to take a choice back
      var cut = k.length ? o.text.indexOf(' · ') : -1;   // a person or a place: the name on its own line, the rest under it
      out.push({ i: i, v: o.value, text: clr ? t('pk_clear') : cut > 0 ? o.text.slice(0, cut) : o.text, sub: clr ? '' : cut > 0 ? o.text.slice(cut + 3) : o.getAttribute('data-s') || man[id] || '', g: g, off: o.disabled || (o.parentNode.tagName === 'OPTGROUP' && o.parentNode.disabled), ph: f.filter(function (z) { return PH.test(latin(z)); }).map(digits), n: norm(o.text), a: f.map(norm).join(' | ') });
    });
    return out;
  }
  function search(q) {
    var w = norm(q), dq = /^[+\d\s()-]+$/.test(w) ? digits(q) : ''; if (!w) return P.all;
    var ws = w.split(' '), r = [[], [], []];
    P.all.forEach(function (x) {
      if (x.v === '') return;
      var hit = ws.every(function (z) { return x.a.indexOf(z) >= 0; }) || (dq.length >= 4 && x.ph.some(function (f) { return f.indexOf(dq) >= 0; }));
      if (hit) r[x.n.indexOf(w) === 0 ? 0 : (' ' + x.a).indexOf(' ' + ws[0]) >= 0 ? 1 : 2].push(x);   // names that begin with it come first
    });
    return r[0].concat(r[1], r[2]);
  }
  function opt(x, k) {
    var on = x.i === P.sel.selectedIndex;
    return '<div role="option" id="pko' + k + '" class="pko' + (on ? ' on' : '') + (x.off ? ' off' : '') + '" data-k="' + k + '" aria-selected="' + on + '"' + (x.off ? ' aria-disabled="true"' : '') + '><span class="pkm"><span dir="auto">' + esc(x.text) + '</span>' + (x.sub ? '<small><bdi>' + esc(x.sub) + '</bdi></small>' : '') + '</span>' + (on ? icon('ok') : '') + '</div>';
  }
  function more() {
    var l = el('pkl'), h = '', q = norm(el('pkq').value), g0 = P.shown ? P.hits[P.shown - 1].g : '';
    for (var end = Math.min(P.hits.length, P.shown + STEP); P.shown < end; P.shown++) { var x = P.hits[P.shown]; if (!q && x.g && x.g !== g0) h += '<div class="pkg" role="presentation">' + esc(x.g) + '</div>'; g0 = x.g; h += opt(x, P.shown); }
    l.insertAdjacentHTML('beforeend', h);
  }
  function show(first) {
    var q = el('pkq').value, l = el('pkl'); P.hits = search(q); P.shown = 0; l.innerHTML = ''; l.scrollTop = 0;
    if (P.hits.length) more(); else l.innerHTML = '<p class="pkx">' + t(norm(q) ? 'pk_none' : 'pk_empty') + '</p>';
    var n = P.hits.filter(function (x) { return x.v !== ''; }).length; el('pkn').textContent = n === 1 ? t('pk_one') : n === 2 ? t('pk_two') : !n ? '' : tf(n < 11 ? 'pk_few' : 'pk_n', { n: n });
    var at = norm(q) ? 0 : P.hits.findIndex(function (x) { return x.i === P.sel.selectedIndex; }); while (first && at >= P.shown) more();
    mark(!P.hits.length ? -1 : finger() && !norm(q) ? at : Math.max(0, at), first);
  }
  function mark(k, first) {
    var o = el('pkl').querySelector('.at'); if (o) o.classList.remove('at'); P.at = k; var q = el('pkq');
    if (k < 0) { q.removeAttribute('aria-activedescendant'); return; }
    while (k >= P.shown && P.shown < P.hits.length) more();
    o = el('pko' + k); o.classList.add('at'); var l = el('pkl'), y = o.offsetTop - l.offsetTop; if (y < l.scrollTop) l.scrollTop = y - 6; else if (y + o.offsetHeight > l.scrollTop + l.clientHeight) l.scrollTop = first ? y - l.clientHeight / 2 : y + o.offsetHeight - l.clientHeight + 6;   // only the list moves, never the page
    q.setAttribute('aria-activedescendant', 'pko' + k);
  }
  /* The page stays still when the phone's keyboard comes and goes: only the end of the list makes room for it */
  function fit() {
    var v = window.visualViewport, e = el('pick'); if (!P || !v || v.scale > 1.01) return;
    e.style.top = Math.max(0, Math.round(v.offsetTop)) + 'px'; el('pkl').style.setProperty('--kb', Math.max(0, Math.round(window.innerHeight - v.height)) + 'px');
  }

  function open(sel, q) {
    if (P || !sel || sel.disabled) return;
    var e = el('pick'); if (!e) { e = document.createElement('div'); e.id = 'pick'; document.body.appendChild(e); touch(e); }
    var lb = sel.closest('label'), name = sel.getAttribute('aria-label') || (lb && lb.querySelector('span') ? lb.querySelector('span').textContent.replace(/\s*\*$/, '') : '') || t('pk_choose');
    P = { sel: sel, all: words(sel), hits: [], shown: 0, at: -1, key: sel.id ? '#' + sel.id : null, box: sel.closest('.pk') };
    e.innerHTML = '<div class="scrim" data-pkx></div><div class="pkp" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="pkt"><div class="pkh"><button type="button" class="pkb flipi" data-pkx>' + icon('back') + '<span>' + t('back') + '</span></button><h2 id="pkt">' + esc(name) + '</h2><button type="button" class="ib" data-pkx aria-label="' + esc(t('close')) + '">' + icon('x') + '</button></div>' +
      '<div class="pks sch">' + icon('search') + '<input id="pkq" name="q" type="search" placeholder="' + esc(t('pk_ph')) + '" enterkeyhint="search" role="combobox" aria-expanded="true" aria-controls="pkl" aria-autocomplete="list" aria-label="' + esc(t('pk_s')) + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">' + clrB() + '</div>' +
      '<p class="pkn" id="pkn" role="status"></p><div id="pkl" role="listbox" aria-labelledby="pkt"></div></div>';
    e.hidden = false; document.body.classList.add('lock'); el('pkq').value = q || '';
    // with a finger the names come first and the keyboard only when the search box is pressed; with a keyboard typing starts at once
    (finger() && !q ? e.querySelector('.pkp') : el('pkq')).focus({ preventScroll: true }); show(true); fit();
    el('pkl').addEventListener('scroll', function () { if (P && P.shown < P.hits.length && this.scrollTop + this.clientHeight > this.scrollHeight - 400) more(); }, { passive: true });
  }
  function close(silent) {
    if (!P) return; var p = P; P = null; var e = el('pick'); e.hidden = true; e.innerHTML = ''; e.style.top = ''; if (!SH) document.body.classList.remove('lock'); if (silent) return;
    var s = p.sel.isConnected ? p.sel : p.key && document.querySelector(p.key); if (!s) return;
    // on a touch screen the wrapper takes the focus: focusing the list itself could open the phone's own list
    var w = s.closest('.pk'), f = w && finger() ? w : s; if (f === w) w.tabIndex = -1; f.focus({ preventScroll: true });
  }
  window.pickClose = close;
  function take(k) {
    var x = P && P.hits[k]; if (!x || x.off) return;
    var s = P.sel; if (!s.isConnected) s = P.key && document.querySelector(P.key); close();
    if (!s) return; if (!s.options[x.i] || s.options[x.i].value !== x.v) { s.value = x.v; if (s.value !== x.v) return; } else if (s.selectedIndex === x.i) return; else s.selectedIndex = x.i;
    s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /* Fingers. A press is read from the touch itself: on the iPhone the click that should follow is lost when the keyboard is closing or the finger moved a little.
     A drag moves only the list, never the form behind, and it puts the keyboard away. */
  function touch(e) {
    var d = null, moved = 0, still = function () { if (d && d.o) { clearTimeout(d.h); d.o.classList.remove('dn'); } d = null; };
    e.addEventListener('scroll', function () { moved = Date.now(); }, { passive: true, capture: true });
    e.addEventListener('touchstart', function (v) {
      still(); if (!P || v.touches.length > 1 || Date.now() - moved < 90) return;   // a touch that stops a moving list chooses nothing
      var b = v.target.closest('.pko,[data-pkx]'), c = v.touches[0]; d = { x: c.clientX, y: c.clientY, b: b, o: b && b.classList.contains('pko') && !b.classList.contains('off') ? b : null, s: el('pkl').scrollTop };
      if (d.o) d.h = setTimeout(function (o) { o.classList.add('dn'); }, 70, d.o);
    }, { passive: true });
    e.addEventListener('touchmove', function (v) {
      if (!P) return; var c = v.touches[0], l = el('pkl'); if (d && (Math.abs(c.clientX - d.x) > 12 || Math.abs(c.clientY - d.y) > 12)) still();
      if (v.touches.length < 2 && v.cancelable && (!l.contains(v.target) || l.scrollHeight <= l.clientHeight)) v.preventDefault();
      if (!d && l.contains(v.target) && document.activeElement === el('pkq')) el('pkq').blur();
    }, { passive: false });
    e.addEventListener('touchcancel', still, { passive: true });
    e.addEventListener('touchend', function (v) {
      var q = d; still(); if (P && v.cancelable && v.target.closest('.pko')) v.preventDefault();   // a name is chosen here or not at all
      if (!P || !q || !q.b || !q.b.isConnected || Math.abs(el('pkl').scrollTop - q.s) > 4) return;
      if (v.cancelable) v.preventDefault(); if (q.o) take(+q.o.dataset.k); else if (q.b.hasAttribute('data-pkx')) close();
    }, { passive: false });
  }

  // capture: before the page's own handlers, which must not see what happens inside the search
  document.addEventListener('click', function (e) {
    var g = e.target; if (!g.closest) return;
    if (P) {
      if (!g.closest('#pick')) return;
      if (g.closest('[data-pkx]')) { e.preventDefault(); e.stopPropagation(); close(); return; }
      var o = g.closest('.pko'); if (o) { e.preventDefault(); e.stopPropagation(); take(+o.dataset.k); }
      return;
    }
    var w = g.closest('.pk'), lb = !w && g.closest('label'); if (lb && !g.closest('input,button,textarea,a')) w = lb.querySelector(':scope > .pk');
    if (!w) return; e.preventDefault(); open(w.querySelector('select'));
  }, true);
  document.addEventListener('input', function (e) { if (P && e.target.id === 'pkq') { e.stopPropagation(); show(); } }, true);
  document.addEventListener('change', function (e) { if (e.target.id === 'pkq') e.stopPropagation(); }, true);
  document.addEventListener('keydown', function (e) {
    if (!P) {
      var s = e.target; if (s.tagName !== 'SELECT' || !s.closest('.pk') || e.ctrlKey || e.metaKey) return;
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); open(s); } else if (e.key.length === 1 && !e.altKey) { e.preventDefault(); e.stopPropagation(); open(s, e.key); }
      return;
    }
    var n = P.hits.length, k = e.key;
    if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (k === 'Enter') { if (e.isComposing || (e.target.closest && e.target.closest('[data-pkx]'))) return; e.preventDefault(); e.stopPropagation(); if (P.at >= 0) take(P.at); return; }
    if (k === 'Tab') { e.preventDefault(); e.stopPropagation(); var x = el('pick').querySelector('button[data-pkx]'), q = el('pkq'); (document.activeElement === q ? x : q).focus(); return; }
    if (!n) return; var to = k === 'ArrowDown' ? (P.at + 1) % n : k === 'ArrowUp' ? (P.at < 1 ? n : P.at) - 1 : k === 'PageDown' ? Math.min(n - 1, P.at + 8) : k === 'PageUp' ? Math.max(0, P.at - 8) : -1;
    if (to >= 0) { e.preventDefault(); e.stopPropagation(); mark(to); }
  }, true);
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', fit); window.visualViewport.addEventListener('scroll', fit); }
})();
