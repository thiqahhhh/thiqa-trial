/* Phone app only (Capacitor). Does nothing in a browser.
   Android Back button: close the open sheet, else go back one screen, else leave the app (the system default). */
(function () {
  var C = window.Capacitor, App = C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.App;
  if (!App) return;
  document.documentElement.classList.add('native');
  App.addListener('backButton', function () {
    if (window.pickOpen && pickOpen()) { pickClose(); return; }
    var sh = document.getElementById('sheet');
    if (sh && !sh.hidden) { closeSheet(); return; }
    if (S.stack && S.stack.length) { back(); render(); return; }
    App.minimizeApp ? App.minimizeApp() : App.exitApp();
  });
})();
