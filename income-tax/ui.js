/* Scroll animation: blocks slide in the first time they come on the screen.
   Each waiting block is a drawing of its own (will-change in ui.css), made before it is needed, so nothing has to be drawn in the
   middle of a scroll. The extra drawings are given back only when the page has come to rest. */
var Reveal = (function () {
  'use strict';
  var off = !window.IntersectionObserver || !document.documentElement.animate || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var moved = -1e9, began = 0, shown = [], timer = 0, now = function () { return performance.now(); };
  addEventListener('scroll', function () { moved = now(); }, { passive: true, capture: true }); // capture: also lists that scroll inside the page
  function rest() {
    if (now() - moved < 250 || now() - began < 500) { timer = setTimeout(rest, 250); return; }
    timer = 0; shown.forEach(function (el) { el.classList.remove('ry'); }); shown = [];
  }
  var io = off ? null : new IntersectionObserver(function (list) {
    var n = 0, moving = now() - moved < 150;
    list.forEach(function (x) {
      if (!x.isIntersecting) return;
      var el = x.target; io.unobserve(el); el.classList.add('ry'); el.classList.remove('rv'); shown.push(el);
      if (moving && x.boundingClientRect.top < innerHeight * .6) return; // a fast scroll: show it at once, nobody waits for it
      began = now();
      el.animate([{ opacity: 0, transform: 'translate3d(0,16px,0)' }, { opacity: 1, transform: 'none' }], { duration: 340, delay: Math.min(n++, 3) * 25, easing: 'cubic-bezier(.25,.75,.25,1)', fill: 'backwards' });
    });
    if (!timer && shown.length) timer = setTimeout(rest, 500);
  }, { rootMargin: '0px 0px 60px 0px', scrollMargin: '0px 0px 60px 0px' });
  /* sel: which blocks; root: where to look */
  function reveal(sel, root) {
    if (off) return;
    var all = (root || document).querySelectorAll(sel); if (all.length > 80) return; // very long lists only scroll
    [].forEach.call(all, function (el) { if (el.classList.contains('rv') || el.parentNode.closest('.rv')) return; el.classList.add('rv'); io.observe(el); });
  }
  reveal.moving = function () { return now() - moved < 150; };
  return reveal;
})();