/* Starts the app. Loaded last, after every page and action is defined. */
/* Keep the session (sample data and screen) when a new version of the page loads */
function boot(d) { if (d && d.D && d.S && d.D.ver === D.ver) { Object.assign(D, d.D); Object.assign(S, d.S, { _k: null }); } applyTheme(); render(); fromHash(); }
(function () {
  var h = window.claude && window.claude.hot;
  if (h && h.snapshot) h.snapshot(function () { return { S: S, D: D }; });
  if (h && h.ready) h.ready(boot); else boot(h && h.data);
})();
