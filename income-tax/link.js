/* Copies the employee details typed on the home screen into Leave Letter and Income Tax.
   A blank box is filled. A box that was changed inside that tool is never overwritten. */
var Link = (function () {
  'use strict';
  var S = window.Shell || null;
  function json(s) { try { return JSON.parse(s) || null; } catch (e) { return null; } }
  var p = S ? json(S.profile()) : null;
  return {
    p: p,
    seen: function (app) { return S ? json(S.seen(app)) || {} : {}; },
    /* map: home field -> [read, write]. Returns true when something was filled. */
    copy: function (app, map) {
      if (!p) return false;
      var was = this.seen(app), any = false;
      Object.keys(map).forEach(function (k) {
        var v = p[k], now = String(map[k][0]() || '').trim();
        if (v && now !== v && (!now || (was[k] && now === was[k] && was[k] !== v))) { map[k][1](v); any = true; }
      });
      S.setSeen(app, JSON.stringify(p));
      return any;
    }
  };
})();
