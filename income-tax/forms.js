/* Printable A4 documents. Each returns a full HTML page. */
var Forms = (function () {
  var P = Engine.pos, R = YEARS['2025-26'];
  function use(p) { R = Engine.rules(p); }
  function e(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function m(v) { v = Math.round(v); return (v < 0 ? '-' : '') + Math.abs(v).toLocaleString('en-IN'); }
  // Section number for the year: "80C" up to FY 2025-26, "123 (old 80C)" from FY 2026-27
  function sec(o) { return R.act === 1961 || !SECTIONS[o] ? o : SECTIONS[o] + ' (old ' + o + ')'; }
  function yr() { return R.act === 1961 ? 'FY ' + R.fy + ' (AY ' + R.ay + ')' : 'Tax Year ' + R.fy; }
  // "Financial Year 2025-26" for the earlier year, "Tax Year 2026-27" from the Income-tax Act, 2025
  function fyName() { return (R.act === 1961 ? 'Financial Year ' : 'Tax Year ') + R.fy; }
  function addr(a, pin) { a = String(a || '').trim(); pin = String(pin || '').trim(); a = a.replace(/[, ]+$/, ''); return a + (pin && a.indexOf(pin) < 0 ? (a ? ' - ' : 'PIN ') + pin : ''); }
  /* Title of the calculation sheet: on the page and in the Forms menu. "(ESTIMATED)" goes only when all 12 months are drawn bills. */
  function annTitle(p) { use(p); return R.act === 1961 ? 'Annexure II: Income Tax Statement (Estimate)' : annLines(p).join(': '); }
  // the same title in two lines, for the page and the menu
  function annLines(p) { return ['DDO ANNEXURE-II', 'INCOME TAX CALCULATION STATEMENT' + (Engine.actual(p) ? '' : ' (ESTIMATED)')]; }
  function words(x) {
    var a = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'], b = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
    function two(k) { return k < 20 ? a[k] : b[Math.floor(k / 10)] + (k % 10 ? ' ' + a[k % 10] : ''); }
    x = Math.round(x); if (!x) return 'Zero'; var o = [];
    [[10000000,'Crore'],[100000,'Lakh'],[1000,'Thousand'],[100,'Hundred']].forEach(function (u) { var q = Math.floor(x / u[0]); if (q) { o.push((q > 99 ? words(q) : two(q)) + ' ' + u[1]); x %= u[0]; } });
    if (x) o.push(two(x)); return o.join(' ');
  }
  var css = '@font-face{font-family:Tinos;font-weight:400;src:url(font/tinos-regular.ttf)}@font-face{font-family:Tinos;font-weight:700;src:url(font/tinos-bold.ttf)}' +
    // .pg = one sheet of paper. Its size is fixed and nothing can run over to a second sheet; fit() makes the text smaller when a form is long
    'html{-webkit-text-size-adjust:none;text-size-adjust:none}.pg{position:relative;overflow:hidden;width:190mm;height:274mm;margin:0 auto;page-break-after:always;page-break-inside:avoid}.pg:last-child{page-break-after:auto}.in{width:190mm;transform-origin:0 0}.pg.land{width:277mm;height:187mm}.land .in{width:277mm}.rot .in{position:absolute;left:190mm;top:0;width:274mm;transform:rotate(90deg)}.adv td{white-space:nowrap}.adv .tot{vertical-align:middle}.f16 .bin .q{text-align:center;vertical-align:middle;font-size:1.3em}.f16 .bin .d td{text-align:center}.f16 .bin .d td.r{text-align:right}.f16 .bin .hd th{text-align:center;vertical-align:middle}.f16 h1.t130{font-size:calc(14pt/var(--s,1))}.f16 .ty{font-size:calc(11pt/var(--s,1));font-weight:700;text-align:center;margin:0 0 1mm}.draft{position:absolute;left:0;top:0;width:190mm;margin:0;font:400 7pt/1.25 Tinos,"Times New Roman",serif;text-align:center}.draft+.in{padding-top:calc(4.2mm/var(--s,1))}@media screen{.pg{margin:10mm auto}}.nw{white-space:nowrap}' +
    '*{box-sizing:border-box}body{margin:0;font:11.5pt/1.35 Tinos,"Times New Roman",serif;color:#000;background:#fff}h1{font-size:14pt;text-align:center;margin:0 0 2mm}h2{font-size:11pt;text-align:center;margin:0 0 3mm;font-weight:500}table{width:100%;border-collapse:collapse;margin-bottom:3mm}td,th{border:var(--line,1px) solid #444;padding:calc(1.1mm*var(--k,1)) 1.8mm;text-align:left;vertical-align:top}th{background:#eee}.r{text-align:right;white-space:nowrap}.b td{font-weight:700}.i td:first-child{padding-left:7mm}.j td:first-child{padding-left:13mm}.sign{display:flex;justify-content:space-between;gap:8mm;margin-top:14mm;font-weight:600;page-break-inside:avoid}tr{page-break-inside:avoid}p{margin:0 0 3mm}.sal{font-size:8pt}.sal td,.sal th{padding:1mm .9mm;text-align:right;white-space:nowrap}.sal{font-size:9pt}.sal th{white-space:normal!important;vertical-align:middle}.sal td:first-child,.sal th:first-child{text-align:left;white-space:normal}.small{font-size:9pt}.c{text-align:center}' +
    '.f16{font-size:9.4pt;line-height:1.25}.f16 h1{margin-bottom:1mm}.f16 h2{font-size:9pt;margin-bottom:1.5mm}.f16 table{margin-bottom:2mm}.f16 td,.f16 th{padding:calc(.65mm*var(--k,1)) 1.5mm}.f16 .small{font-size:8pt;margin-bottom:1.5mm}.f16 .n{width:9mm;text-align:center}.f16 .s td:nth-child(2){padding-left:6mm}.f16 .bin td{height:4.9mm}.f16 .v{width:24mm}.keep{page-break-inside:avoid}.f16 .sign{margin-top:9mm}.pa{font-size:9.2pt}.pa .sign{margin-top:8mm}.p2{line-height:1.15}.p2 h2{font-size:1.05em;line-height:1.15}.pc{font-size:calc(1em + 2pt/var(--s,1))}.id b{overflow-wrap:anywhere}.p2 td,.p2 th{padding:calc(var(--pad)*var(--k,1)) 1.5mm}.p2 p{margin-bottom:1.5mm}.p2 .sign{margin-top:7mm}.f16 .ver{border:var(--line,1px) solid #444;padding:2mm 3mm;margin-top:2.5mm;page-break-inside:avoid}.f16 .ver h2{font-size:1.1em;margin-bottom:1mm}.f16 .ver p{margin-bottom:0}.f16 .ver .sign{margin-top:12mm}.ver .sign>span{max-width:58%;overflow-wrap:anywhere}.foot{font-size:calc(7.5pt/var(--s,1));line-height:1.2;color:#444;text-align:center;margin-top:5mm}.f16 .foot{margin-top:3mm}.sal td,.sal th{padding:var(--p,1mm) .9mm}.f124{font-size:10.5pt;line-height:1.25}.f124 td,.f124 th{padding:calc(.9mm*var(--k,1)) 1.8mm}.f124 .n,.f16 .n{width:9mm;text-align:center}.f124 .k1 td:nth-child(2){padding-left:5mm}.f124 .k2 td:nth-child(2){padding-left:10mm}.f124 .k3 td:nth-child(2){padding-left:16mm}.f124 .notes{font-size:9pt;margin-top:6mm}.f124 .notes p{margin-bottom:1mm}.f124 .notes table{width:auto}';
  var FOOT = '<div class="foot">' + FOOTER + '</div>';
  // first = a line above the form, outside the part that fit() makes smaller, so that it is the same on every page
  function paper(body, land, k, first) { return '<section class="pg' + (land ? ' land' : '') + '">' + (first || '') + '<div class="in ' + (k || '') + '">' + body + '</div></section>'; }
  function file(title, sheets, land) {
    return '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + e(title) + '</title><style>@page{size:A4 ' + (land ? 'landscape' : 'portrait') + ';margin:10mm}' + css + '</style></head><body>' + sheets + '</body></html>';
  }
  function page(title, body, land) { return file(title, paper(body + FOOT, land), land); }
  /* Every form in one A4 file. The wide salary statements are turned sideways, because a print file has one paper direction. */
  function every(p, c) {
    use(p); var only = function (h) { return h.slice(h.indexOf('<body>') + 6, h.indexOf('</body>')).replace(/class="pg land"/g, 'class="pg rot"'); };
    var l = [salary(p, c)]; if (p.ifmis && p.ifmis.length) l.push(ifmis(p, c, true)); l.push(annexure(p, c), cert(p, c)); if (c.regime === 'old') l.push(claims(p, c)); if (c.regime === 'old' && c.hra.rent) l.push(rent(p, c));
    return file('All forms', l.map(only).join(''), false);
  }
  /* Date of the phone, dd/mm/yyyy. redate() writes it again just before printing, when the form was opened on an earlier day. */
  function today() { var d = new Date(); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(); }
  function redate(h) { return h.replace(/(<span class="day">)[^<]*/g, '$1' + today()); }
  /* Makes every form end above the bottom of its sheet. d = the document, already on the screen.
     A phone draws a table line thinner on its screen than in the PDF (0.76 instead of 1 at a density of 2.625). A form with 45 rows is
     then 5 mm longer on paper than on the screen, and its last line was cut. So the lines are measured at least as thick as in the PDF,
     and 8 mm stay free (5 mm on a sideways page) for a text that needs one more line on paper.
     A long form first gets closer rows, and only then smaller letters. The NT-ROBOTICS line keeps its size. */
  function fit(d) {
    var dpr = d.defaultView && d.defaultView.devicePixelRatio || 1, root = d.documentElement.style; root.setProperty('--line', (Math.ceil(dpr - .001) + .01) / dpr + 'px');
    [].forEach.call(d.querySelectorAll('.pg'), function (g) {
      var i = g.querySelector('.in'), rot = g.classList.contains('rot'), land = g.classList.contains('land'), w = rot ? 274 : land ? 277 : 190, h = (rot ? 185 : land ? 182 : 266) * 96 / 25.4, s = 1, k = 1;
      function over() { return i.offsetHeight * s > h || i.scrollWidth > i.clientWidth + 1; }
      i.style.width = w + 'mm'; i.style.transform = rot ? 'rotate(90deg)' : 'none'; i.style.removeProperty('--k'); i.style.removeProperty('--s');
      while (k > .45 && over()) { k = Math.round((k - .1) * 10) / 10; i.style.setProperty('--k', k); }
      while (s > .4 && over()) { s = Math.round((s - .01) * 100) / 100; i.style.width = w / s + 'mm'; i.style.setProperty('--s', s); }
      if (s < 1) i.style.transform = (rot ? 'rotate(90deg) ' : '') + 'scale(' + s + ')';
    });
    root.removeProperty('--line');
  }
  function tr(a, v, c) { return '<tr class="' + (c || '') + '"><td>' + a + '</td><td class="r">' + (typeof v === 'number' ? m(v) : v) + '</td></tr>'; }
  function sign(a, b) { return '<div class="sign"><span>' + a + '</span><span>' + b + '</span></div>'; }
  function who(p) {
    return '<table><tr><td>Name: <b>' + e(p.name) + '</b></td><td>Employee ID: <b>' + e(p.empId) + '</b></td></tr><tr><td>Designation: ' + e(p.desig) + '</td><td>PAN: <b>' + e(p.pan) + '</b></td></tr><tr><td>Office / School: ' + e(p.school) + '</td><td>DDO TAN: ' + e(p.tan) + '</td></tr></table>';
  }
  // Name of a printed arrears row. The user's own words are printed with the right spaces
  function rowOf(p, r) { return e(Engine.rowName(p, Object.assign({}, r, { label: Engine.tidy(r.label) }))); }
  function reg(c) { return c.regime === 'new' ? 'New tax regime' : 'Old tax regime'; }

  function topLine(p) { return [p.name, p.desig, p.school, p.empId && 'Emp ID ' + p.empId, p.pan && 'PAN ' + p.pan].filter(Boolean).map(function (x) { return '<span class="nw">' + e(x) + '</span>'; }).join(' | '); }

  /* The arrears of the file, below February: one row for each form type, with its months. Only while the amount is still that of the file */
  function byType(p, S) {
    if (R.act !== 2025) return S; var P0 = Engine.pos, K = { arrCredit: ['adj', P0(p.arrCredit)], daCash: ['da', P0(p.daCash)], arr: ['arr', P0(p.arrPay) + P0(p.arrDa) + P0(p.arrHra)], feeConc: ['fee', P0(p.feeConc)] }, CUT = { tsgli: [9], gis: [10], pt: [11], funds: [12, 15], ehs: [16], tds: [17], oded: [20] }, shown = {}, out = [], D = Engine.drawn(p), total = Object.assign({}, S.total), pays = ['basic','pp','hra','cca','ir','other','hm','phc','ts'];
    S.extras.map(function (x) { return Object.assign({}, x); }).forEach(function (x) {
      var k = K[x.src], L = k && Engine.fileBills(p, k[0], k[1]), rows = {}, keys = [], own = 0, g = 0; if (!L) return void out.push(x);
      p.ifmis.filter(function (r) { return r.k === k[0]; }).forEach(function (r, i) {
        var b = L[i], d = D.filter(function (z) { return z.key === b.key; })[0] || b, f = b.o || (d.m === null ? 0 : R.y * 12 + 2 + d.m), v = r.v, n = k[0] === 'arr' && b.t || x.label, w = rows[n];
        if (!w) { keys.push(n); w = rows[n] = { rise: [], src: '', by: {}, name: n }; Object.keys(x).forEach(function (z) { if (typeof x[z] === 'number') w[z] = 0; }); pays.forEach(function (z) { w[z] = 0; }); }
        w.basic += v[0]; w.da += v[1]; w.hra += v[2]; w.cca += v[3]; w.ir += v[4]; w.other += v[5]; w.hm += v[6]; w.phc += v[7]; w.ts += v[19] || 0; w.pp += v[22] || 0; w.gross += v[8]; g += v[8]; w.by[f] = (w.by[f] || 0) + v[8];
        if (x.src !== 'daCash') { w[p.pension === 'GPF' ? 'gpf' : 'cps'] += v[13] + v[14]; own += v[13] + v[14]; }
        Object.keys(CUT).forEach(function (z) { CUT[z].forEach(function (j) { w[z] = (w[z] || 0) + (v[j] || 0); }); }); });
      if (Math.abs(g - x.gross) > .5 || Math.abs(own - x.cps - x.gpf) > .5) return void out.push(x); // changed by hand: the row stays as it is
      pays.forEach(function (z) { total[z] = (total[z] || 0) - (x[z] || 0) + keys.reduce(function (s, n) { return s + rows[n][z]; }, 0); });
      keys.forEach(function (n) { var w = rows[n], M = Object.keys(w.by).map(Number).sort(function (a, b) { return (a || 1e9) - (b || 1e9); }), mon = function (f) { return f ? Engine.monthName(f) : 'not chosen'; };
        w.ded = w.cps + w.gpf; Object.keys(CUT).forEach(function (z) { w.ded += w[z]; shown[z] = (shown[z] || 0) + w[z]; }); w.net = w.gross - w.ded; n = e(Engine.tidy(n)); w.html = n + (M.length === 1 ? ' (salary month ' + mon(M[0]) + ')' : ' (salary months ' + M.map(function (f) { return '<span class="nw">' + mon(f) + ': ' + Math.round(w.by[f]).toLocaleString('en-IN') + '</span>'; }).join('; ') + ')'); out.push(w); }); });
    // what is already in the lines of the bills is not shown a second time
    out = out.filter(function (x) { if (x.src !== 'more') return true; var left = 0; Object.keys(CUT).forEach(function (z) { x[z] = Math.round(((x[z] || 0) - (shown[z] || 0)) * 100) / 100; left += Math.abs(x[z]); x.ded -= shown[z] || 0; x.net += shown[z] || 0; }); return left > .5; });
    return Object.assign({}, S, { extras: out, total: total });
  }
  function salary(p, c) {
    use(p); var est = R.act === 2025 ? Engine.estimated(p) : {}, star = c.salary.rows.some(function (r) { return est[r.m] && !r.deleted; });
    var cols = [['basic','Basic pay'],['pp','PP<wbr>(unabsorbed)'],['da','DA'],['hra','HRA'],['ir','IR'],['ts','TG incr.'],['hm','HM allow.'],['cca','CCA'],['phc','PHC allow.'],['other','Other allow.'],['gross','Gross'],['cps','CPS'],['gpf','ZP GPF'],['tsgli','TSGLI'],['gis','GIS'],['ehs','Health sch.'],['pt','P.Tax'],['funds','EWF/FF/HN'],['tds','Income tax'],['oded','Other ded.'],['ded','Total ded.'],['net','Net']];
    // these columns are always printed, even when every month is 0
    var S = byType(p, c.salary), must = ['basic','da','hra','ir','cca','other','gross',p.pension === 'GPF' ? 'gpf' : 'cps','tsgli','gis','ehs','pt','funds','tds','ded','net']; cols = cols.filter(function (k) { return S.total[k[0]] || must.indexOf(k[0]) >= 0; });
    // columns of the file without a name in the app: own columns with the heading of the file
    [['xc','other','gross'],['xd','oded','ded']].forEach(function (k) { var heads = []; S.rows.forEach(function (r) { Object.keys(r[k[0]] || {}).forEach(function (h) { if (heads.indexOf(h) < 0) heads.push(h); }); }); if (!heads.length) return;
      S = Object.assign({}, S, { total: Object.assign({}, S.total), rows: S.rows.map(function (r) { var q = Object.assign({}, r); heads.forEach(function (h) { var v = (r[k[0]] || {})[h] || 0; q['#' + h] = v; q[k[1]] -= v; }); return q; }) });
      heads.forEach(function (h) { var v = S.rows.reduce(function (t, r) { return t + r['#' + h]; }, 0); S.total['#' + h] = v; S.total[k[1]] -= v; var at = cols.map(function (x) { return x[0]; }).indexOf(k[2]); cols.splice(at, 0, ['#' + h, e(h)]); }); if (Math.abs(S.total.oded) < .01) cols = cols.filter(function (x) { return x[0] !== 'oded'; }); });
    var N = S.rows.length + S.extras.length + 2, room = 138 / N, fs = Math.max(5.6, Math.min(9, (room - .7) / .43)); // many arrears months: closer rows, so that the letters stay large
    function row(l, r, b) { return '<tr class="' + (b ? 'b' : '') + '"><td>' + l + '</td>' + cols.map(function (k) { return '<td>' + m(r[k[0]] || 0) + '</td>'; }).join('') + '</tr>'; }
    return page('Salary statement', '<h1>Salary Statement, ' + fyName() + '</h1><h2>' + topLine(p) + '</h2><table class="sal"' + (N > 20 ? ' style="font-size:' + fs.toFixed(1) + 'pt;line-height:1.2;--p:' + Math.max(.1, (room - fs * 1.2 * .3528 - .3) / 2).toFixed(2) + 'mm"' : '') + '><tr><th>Month</th>' + cols.map(function (k) { return '<th>' + k[1] + '</th>'; }).join('') + '</tr>' +
      S.rows.map(function (r) { return row(e(r.label) + (r.rise.length ? ' (' + r.rise.join(', ') + ')' : r.deleted ? ' (removed)' : '') + (est[r.m] && !r.deleted ? ' *' : ''), r); }).join('') + S.extras.map(function (r) { return row(r.html || rowOf(p, r), r); }).join('') + row('Total', S.total, 1) + '</table>' + (star ? '<p class="small" style="margin:0">* Estimated. This month is not in the E-BILL file.</p>' : '') + sign('Signature of employee', 'Signature of DDO'), true);
  }

  /* The uploaded payslip rows on landscape pages, without bill type or bill number. The DDO code of the file is in the heading. EWF, Flag Fund and Haritha Nidhi are one column, because a file often has them together.
     Months whose bill is not in the file yet take the regular salary of the last bill and are marked with a star. */
  function ddoLine(rows, M) {
    var L = []; rows.forEach(function (r) { var d = r.k === 'salary' && r.x && r.x.ddo, l = L[L.length - 1]; if (!d) return; if (l && l.d === d) l.b = r.m; else L.push({ d: d, a: r.m, b: r.m }); });
    if (!L.length) rows.some(function (r) { return r.x && r.x.ddo && L.push({ d: r.x.ddo }); });
    return 'DDO code: ' + (L.length ? L.map(function (l) { return '<span class="nw"><b>' + e(l.d) + '</b>' + (L.length > 1 ? ' (' + M[l.a] + (l.a === l.b ? '' : ' to ' + M[l.b]) + ')' : '') + '</span>'; }).join(', ') : '______________');
  }
  var HEADS = ['Basic pay','DA','HRA','CCA','IR','Other allow.','HM allow.','Conveyance','Gross','TSGLI','GIS','Prof. tax','EWF/FF/HN','CPS','ZP GPF','Haritha Nidhi','Health scheme','Income tax','Net','TG incr.','Other ded.','Total ded.','PP<wbr>(unabsorbed)'];
  var MON = ['Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb'];
  /* One page for each year of the file, from March to February: first the tax year, then the other years, the newest first. now = only the tax year */
  function ifmis(p, c, now) {
    use(p); var years = {}, here = p.ifmis && p.ifmis.length; if (!now) (p.hist || []).forEach(function (r) { if (here && r.f === R.fy) return; (years[r.f] = years[r.f] || []).push(r); });
    return file('IFMIS salary statement', (here ? taxYear(p, c) : '') + Object.keys(years).sort().reverse().map(function (f) {
      var y = parseInt(f, 10), M = MON.map(function (x, i) { return x + ' ' + (i > 9 ? y + 1 : y); });
      return sheet({ name: p.name, empId: p.empId, pan: p.pan, pension: years[f].some(function (r) { return r.v[14]; }) && !years[f].some(function (r) { return r.v[13]; }) ? 'GPF' : 'CPS' }, years[f].map(function (r) { var v = r.v.slice(); v[12] += v[15]; v[15] = 0; v[21] = v[8] - v[18]; return { m: r.m, k: r.k, v: v, x: r.x, ty: r.x && r.x.t || '' }; }), M, (y > 2025 ? 'Tax Year ' : 'Financial Year ') + f, ddoLine(years[f], M));
    }).join(''), true);
  }
  function taxYear(p, c) {
    var H = HEADS, del = p.del || {}, L = p.ifmis.filter(function (r) { return !(r.k === 'salary' && del[r.m]); }).map(function (r) { var v = r.v.slice(); v[19] = v[19] || 0; v[20] = v[20] || 0; v[12] += v[15]; v[15] = 0; return { m: r.m, k: r.k, v: v, x: r.x, o: r.x && r.x.o || 0, ty: r.x && r.x.t || '' }; });
    var have = {}; L.forEach(function (r) { if (r.k === 'salary') have[r.m] = 1; });
    c.salary.rows.forEach(function (r) { if (have[r.m] || !r.gross) return;
      L.push({ m: r.m, k: 'next', v: [r.basic, r.da, r.hra, r.cca, r.ir, r.other, r.hm, r.phc, r.gross, r.tsgli, r.gis, r.pt, r.funds, r.cps, r.gpf, 0, r.ehs, r.tds, r.net, r.ts, r.oded, 0, r.pp], x: { c: r.xc, d: r.xd } }); });
    function when(k, has) { var w = k === null ? 'not chosen' : R.months[k]; return String(has || '').indexOf(w) >= 0 ? '' : ' (salary month ' + w + ')'; }
    // arrears bills of the file: the salary month, when the user chose another month than the file
    var chosen = R.act === 2025 ? Engine.drawn(p) : [], seen = {}, src = { adj: 'arrCredit', da: 'daCash', arr: 'arr' };
    L.forEach(function (r) { if (!src[r.k] || R.act !== 2025) return; var k = r.k + ':' + (r.o ? 'o' + r.o : r.m) + ':' + r.v[8]; seen[k] = (seen[k] || 0) + 1;
      var d = chosen.filter(function (x) { return x.key === k + ':' + seen[k] || x.key === src[r.k]; })[0]; if (d && !r.o && (d.m === null || d.m !== r.m)) r.w = when(d.m); });
    // arrears typed in the app are not in the payslip file: own rows with a mark
    (p.arr || []).forEach(function (x) { var a = P(x.amt), own = P(x.cps), v = H.slice(1).map(function () { return 0; }); if (!a) return; v[1] = v[8] = a; v[p.pension === 'GPF' ? 14 : 13] = own; v[18] = a - own;
      L.push({ m: x.m === '' || x.m === undefined ? 11 : +x.m, k: 'typed', t: (x.d || 'Arrears') + when(x.m === '' || x.m === undefined ? null : +x.m, x.d), v: v }); });
    L.forEach(function (r) { r.v[21] = r.v[8] - r.v[18]; });
    return sheet(p, L, R.months, fyName(), ddoLine(p.ifmis, R.months));
  }
  function sheet(p, L, M, title, ddo) {
    var H = HEADS.slice(), more = []; L.forEach(function (r) { r.v = r.v.slice(); for (var i = 0; i < H.length; i++) r.v[i] = r.v[i] || 0; });
    [['c', 5], ['d', 20]].forEach(function (k) { L.forEach(function (r) { var z = r.x && r.x[k[0]] || {}; Object.keys(z).forEach(function (h) { var i = more.map(function (x) { return x[0] + x[2]; }).indexOf(h + k[1]); if (i < 0) { i = more.length; more.push([h, H.length, k[1]]); H.push(e(h)); L.forEach(function (q) { q.v[more[i][1]] = 0; }); } r.v[more[i][1]] += z[h]; r.v[k[1]] -= z[h]; }); }); });
    var star = L.some(function (r) { return r.k === 'next'; }), typed = L.some(function (r) { return r.k === 'typed'; }), rank = function (r) { return r.k === 'salary' || r.k === 'next' ? 0 : r.k === 'da' || r.k === 'adj' ? 1 : 2; }, at = function (r) { return r.o ? r.o - 1e6 : r.m === null ? 99 : r.m; }; L.sort(function (a, b) { return rank(a) - rank(b) || at(a) - at(b); });
    var sum = H.map(function (h, i) { return L.reduce(function (a, r) { return a + r.v[i]; }, 0); }), own = function (k) { return more.filter(function (x) { return x[2] === k; }).map(function (x) { return x[1]; }); }, on = [0,22,1,2,3,4,19,5,6,7].concat(own(5), [8,9,10,11,12,13,14,15,16,17,20], own(20), [21,18]).filter(function (i) { return Math.abs(sum[i]) > .005 || [0,1,2,3,4,5,8,9,10,11,12,p.pension === 'GPF' ? 14 : 13,16,17,21,18].indexOf(i) >= 0; });
    var each = 30, pages = L.length > 34 ? Math.ceil(L.length / each) : 1; if (pages > 1) each = Math.ceil(L.length / pages);
    var n = Math.min(L.length, pages > 1 ? each + 1 : L.length) + 2, room = 133 / n, fs = Math.max(5.6, Math.min(9, (room - 1) / .43)), pad = Math.max(.1, (room - fs * 1.2 * .3528 - .3) / 2);
    function row(a, v, b) { return '<tr class="' + (b || '') + '"><td>' + a + '</td>' + on.map(function (i) { return '<td>' + m(v[i]) + '</td>'; }).join('') + '</tr>'; }
    var html = ''; for (var g = 0; g < pages; g++) html += one(pages > 1 ? L.slice(g * each, (g + 1) * each) : L, g); return html;
    function one(X, g) { var end = g === pages - 1, part = pages > 1 ? H.map(function (h, i) { return X.reduce(function (a, r) { return a + r.v[i]; }, 0); }) : 0;
    return paper('<h1>Salary Statement from IFMIS Payslips, ' + title + (pages > 1 ? ', page ' + (g + 1) + ' of ' + pages : '') + '</h1><h2>' + topLine(p) + '<br>' + ddo + '</h2><table class="sal" style="font-size:' + fs.toFixed(1) + 'pt;line-height:1.2;--p:' + Math.min(1.2, pad).toFixed(2) + 'mm"><tr><th>Month</th>' + on.map(function (i) { return '<th>' + H[i] + '</th>'; }).join('') + '</tr>' +
      X.map(function (r) { return row(r.k === 'typed' ? e(r.t) + ' **' : (r.o ? Engine.monthName(r.o) : r.m === null ? 'No month:' : M[r.m]) + (r.k === 'salary' ? '' : r.k === 'next' ? ' *' : r.k === 'da' ? ' DA arrears' : r.k === 'adj' ? ' DA adjustment' : r.k === 'fee' ? ' Fee concession' : r.ty ? ' ' + e(r.ty) : ' arrears') + (r.w || ''), r.v); }).join('') + (pages > 1 ? row('Total of this page', part, 'b') : '') + (end ? row(pages > 1 ? 'Total of all pages' : 'Total', sum, 'b') : '') + '</table>' + (star && end ? '<p class="small" style="margin:0">* Estimated. The bill of this month is not in the E-BILL file.</p>' : '') + (typed && end ? '<p class="small" style="margin:0">** Typed in the app. Not in the E-BILL file.</p>' : '') + sign('Signature of employee', 'Signature of DDO') + FOOT, true); }
  }

  function calcRows(p, c, x, old, sheet) {
    use(p);
    var o = tr('Gross salary' + (p.pension !== 'CPS' ? '' : ' (salary ' + m(c.salary.total.gross) + ' + employer CPS ' + m(c.salary.total.emp) + ')'), x.gross, 'b');
    if (old) o += tr('Less: HRA exemption, section ' + sec('10(13A)'), x.hra, 'i');
    if (x.phc) o += tr('Less: Transport allowance of disabled employee, section ' + sec('10(14)'), x.phc, 'i');
    o += tr('Less: Standard deduction, section ' + sec('16(ia)'), x.std, 'i');
    if (old) o += tr('Less: Profession tax, section ' + sec('16(iii)'), x.pt, 'i');
    o += tr('Income from salary', x.salary, 'b') + tr('Income / loss from house property', x.house, 'i') + tr('Other income', x.other, 'i') + tr('Gross total income', x.gti, 'b');
    if (old) {
      x.list80.forEach(function (d) { o += sheet ? tr(e(saving(p, d[0])), d[1], 'i') : tr(e(d[0] === 'GPF' ? 'ZP GPF' : d[0]) + ': ' + m(d[1]), '', 'i'); });
      o += tr('Less: Savings, section ' + sec('80C') + ', limit 1,50,000', x.c80) + tr('Less: Additional NPS, section ' + sec('80CCD(1B)') + ', limit 50,000' + (sheet && p.pension === 'CPS' && x.ccd1b && String(p.pran || '').trim() ? ', CPS No (' + e(p.pran) + ')' : ''), x.ccd1b);
      x.listVia.forEach(function (d) { o += tr('Less: ' + e(d[0]) + ', ' + sec(d[3]) + ' (claimed ' + m(d[1]) + ')', d[2]); });
    }
    if (p.pension === 'CPS') o += tr(sheet && R.act === 2025 ? 'Less: Employer pension contribution, section 124(1)(a)' : 'Less: Employer CPS contribution, section ' + sec('80CCD(2)'), x.ccd2);
    return o + tr('Taxable income, rounded to nearest 10', x.taxable, 'b');
  }
  /* Name of a saving, with its account number: "TSGLI No (L1234567)", "ZP GPF No (12345ZP)", "CPS No (...)" */
  function saving(p, t) {
    var no = { GPF: ['ZP GPF', p.pran], TSGLI: ['TSGLI', p.tsgli], 'CPS own contribution': ['CPS', p.pran] }[t]; if (!no) return t;
    return no[0] + ' No (' + (String(no[1] || '').trim() || '____________') + ')' + (no[0] === 'CPS' ? ', own contribution' : '');
  }
  function lakh(v) { return v / 100000; }
  function slabs(x) {
    return '<table><tr><th>Slab</th><th class="r">Rate</th><th class="r">Income in slab</th><th class="r">Tax</th></tr>' + x.tax.lines.map(function (l) {
      return '<tr><td>' + (l.to === Infinity ? 'Above ' + lakh(l.from) + ' lakh' : l.from ? lakh(l.from) + ' to ' + lakh(l.to) + ' lakh' : 'Up to ' + lakh(l.to) + ' lakh') + '</td><td class="r">' + (l.rate ? Math.round(l.rate * 100) + '%' : 'Nil') + '</td><td class="r">' + m(l.amount) + '</td><td class="r">' + m(l.tax) + '</td></tr>'; }).join('') + '</table>';
  }
  /* Tax cut from salary, month by month: 3 rows, 4 months side by side, the total at the right */
  function taxBox(p, c) {
    var v = Engine.taxMonths(p, c.salary), t = v.reduce(function (a, b) { return a + b; }, 0);
    return '<table class="adv"><tr><th colspan="8">Details of Advance Tax Deductions in Rupees (Pay bill month wise)</th><th class="r">Total</th></tr>' + [0, 1, 2].map(function (i) { return '<tr>' + [0, 3, 6, 9].map(function (k) { return '<td>' + dash(R.months[k + i]) + '</td><td class="r">' + (v[k + i] ? m(v[k + i]) : '-') + '</td>'; }).join('') + (i ? '' : '<td class="r tot" rowspan="3"><b>' + (t ? m(t) : '-') + '</b></td>') + '</tr>'; }).join('') + '</table>';
  }
  function dash(x) { return String(x).replace(' ', '-'); }
  function taxRows(c, x, box) {
    var t = x.tax, o = tr('Tax on taxable income', t.slabTax);
    o += tr('Less: Rebate, section ' + sec('87A'), t.rebate); if (t.relief) o += tr('Less: Marginal relief just above 12 lakh', t.relief);
    if (t.surcharge) o += tr('Add: Surcharge', t.surcharge);
    o += tr('Add: Health and education cess 4%', t.cess) + tr('Total tax', t.total, 'b');
    if (c.relief89) o += tr('Less: Relief on arrears, section ' + sec('89'), c.relief89);
    var more = c.paid - c.salary.total.tds;
    return o + (box ? '</table>' + box + '<table>' : '') + tr('Less: Tax already deducted or paid' + (box && more > 0 ? ' (from salary ' + m(c.salary.total.tds) + ' + other ' + m(more) + ')' : ''), c.paid) + tr(x.balance >= 0 ? 'Balance tax payable' : 'Refundable', Math.abs(x.balance), 'b');
  }
  // Figures that were not found in an official order, only when this employee's result uses them
  function verify(p, c) {
    use(p); var o = [], d = R.daCheck, file = {}; (p.ifmis || []).forEach(function (x) { if (x.k === 'salary') file[x.m] = 1; });
    if (d && c.salary.rows.some(function (r) { return r.m >= d.from && r.gross && !file[r.m] && r.daPct === R.da[r.m]; })) o.push(d.text);
    if (R.phcCheck && p.dis !== 'none' && c.salary.total.phc) o.push(R.phcCheck);
    return o;
  }
  function annexure(p, c) {
    use(p);
    var x = c.chosen, old = c.regime === 'old', h = c.hra, n25 = R.act === 2025;
    var top = n25 ? '<h1 style="margin:0">' + annLines(p)[0] + '</h1><p class="c" style="font-size:12pt;margin:0 0 2mm">' + annLines(p)[1] + '</p><h2>' + yr() + ' | ' + (old ? 'Old' : 'New') + ' Tax Regime</h2>' : '<h1>' + annTitle(p) + '</h1><h2>' + yr() + ' | ' + reg(c) + '</h2>';
    var say = verify(p, c); // only the "please verify" notes
    return page('Annexure II', top + (say.length ? '<p class="small c">' + say.join('<br>') + '</p>' : '') + who(p) +
      (old && h.rent ? '<table>' + (h.arrDa ? tr('DA arrears for the rented months, counted in pay + DA', h.arrDa) : '') + tr('HRA received in rented months', h.received) + tr('Rent paid minus 10% of pay + DA', h.rentLess) + tr((p.metro ? '50%' : '40%') + ' of pay + DA', h.pctPay) + tr('HRA exemption (least of the three)', h.exempt, 'b') + '</table>' : '') +
      '<table>' + calcRows(p, c, x, old, true) + '</table>' + (R.arrNote && Engine.oldArrears(p) ? '<p class="small">' + R.arrNote + '</p>' : '') + slabs(x) + '<table>' + taxRows(c, x, n25 ? taxBox(p, c) : '') + '</table>' + sign('Signature of employee', 'Signature of DDO'));
  }

  // Page 2 must hold the whole salary annexure: pick the largest type and row height that fit its rows
  function size(html) {
    var n = html.split('<tr').length - 1, room = 209, fs, pad; // mm left for rows after the heading and verification
    for (fs = 8.4; fs > 6; fs -= .1) { pad = (room / n - fs * 1.15 * .3528 - .3) / 2; if (pad >= .22) break; }
    return 'font-size:' + fs.toFixed(1) + 'pt;--pad:' + Math.min(.8, Math.max(.05, pad)).toFixed(2) + 'mm';
  }

  // ---------- Form 16 (TRACES row order) and Form 130
  function cert(p, c) {
    use(p);
    var x = c.chosen, old = c.regime === 'old', t = x.tax, S = c.salary, n130 = R.act === 2025, y = R.y, tds = S.total.tds, taxes = Engine.taxMonths(p, S);
    var blank = '______________________', G = 'Form 24G', B, period = '01/04/' + y + ' to 31/03/' + (y + 1);
    function lines(a) { return a.filter(Boolean).map(e).join('<br>'); }
    function qs(k, f) { if (n130 && f === 'tds') return taxes.slice(k * 3, k * 3 + 3).reduce(function (a, v) { return a + v; }, 0); return S.rows.slice(k * 3, k * 3 + 3).reduce(function (a, r) { return a + r[f]; }, 0); }
    var exg = S.extras.reduce(function (a, r) { return a + r.gross; }, 0), dep = R.months.slice(1).concat('Mar ' + (y + 1));
    if (n130) return form130();
    var draft = '<p class="small c">Draft for the DDO to check. Only the certificate generated on the TRACES portal is valid.</p>';
    var head = '<h1>FORM NO. 16</h1><h2>[See rule 31(1)(a)] Certificate under section 203 of the Income-tax Act, 1961 for tax deducted at source on salary</h2>' + draft + '<h2><b>PART A</b></h2>';
    head += '<table><tr><td style="width:50%">Certificate no.:</td><td>Last updated on:</td></tr><tr><th>Name and address of the employer</th><th>Name and address of the employee</th></tr><tr><td>' + lines([p.ddoName, p.ddoDesig, p.ddoOffice]) + '</td><td>' + lines([p.name, p.desig, p.school]) + '</td></tr>' +
      '<tr><td>PAN of the deductor:<br>TAN of the deductor: <b>' + e(p.tan) + '</b></td><td>PAN of the employee: <b>' + e(p.pan) + '</b><br>Employee reference no.: <b>' + e(p.empId) + '</b></td></tr>' +
      '<tr><td>CIT (TDS), address, city and PIN code:</td><td>Assessment year: <b>' + R.ay + '</b><br>Period with the employer: ' + period + '</td></tr></table>';
    var sum = '<h2><b>Summary of amount paid or credited and tax deducted at source</b></h2>' +
      '<table><tr><th>Quarter</th><th>Receipt no. of original quarterly TDS statement</th><th class="r">Amount paid or credited</th>' + '<th class="r">Tax deducted</th><th class="r">Tax deposited</th></tr>' +
      [0, 1, 2, 3].map(function (k) { return '<tr><td>Q' + (k + 1) + '</td><td></td><td class="r">' + m(qs(k, 'gross')) + '</td>' + '<td class="r">' + m(qs(k, 'tds')) + '</td><td class="r">' + m(qs(k, 'tds')) + '</td></tr>'; }).join('') +
      (exg ? '<tr><td colspan="2">Arrears, leave salary and others (DDO to add to the correct quarter)</td><td class="r">' + m(exg) + '</td>' + '<td class="r">0</td><td class="r">0</td></tr>' : '') +
      '<tr class="b"><td colspan="2">Total</td><td class="r">' + m(S.total.gross) + '</td>' + '<td class="r">' + m(tds) + '</td><td class="r">' + m(tds) + '</td></tr></table>';
    var t1 = '<h2><b>I. Details of tax deducted and deposited in the Central Government account through book adjustment</b></h2><table class="bin"><tr><th class="n">Sl.</th><th>Salary month</th><th>Deposit month</th><th class="r">Tax deposited</th><th>Receipt no. of ' + G + '</th><th>DDO serial no. in ' + G + '</th><th>Date of transfer voucher</th><th>Status of matching</th></tr>' +
      S.rows.map(function (r, k) { return '<tr><td class="n">' + (k + 1) + '</td><td>' + r.label + '</td><td>' + dep[k] + '</td><td class="r">' + m(r.tds) + '</td><td></td><td></td><td></td><td></td></tr>'; }).join('') + '<tr class="b"><td colspan="3">Total</td><td class="r">' + m(tds) + '</td><td colspan="4"></td></tr></table>';
    var t2 = '<h2><b>II. Details of tax deducted and deposited in the Central Government account through challan</b></h2><table class="bin"><tr><th class="n">Sl.</th><th class="r">Tax deposited</th><th>BSR code of the bank branch</th><th>Date of deposit</th><th>Challan serial no.</th><th>Status of matching with ' + 'OLTAS' + '</th></tr><tr><td></td><td></td><td></td><td></td><td></td><td></td></tr></table>';
    var by = 'Signature of person responsible for deduction of tax<br>Full name: ' + e(p.ddoName) + '<br>Designation: ' + e(p.ddoDesig);
    function verify(amount) {
      return '<div class="keep"><h2><b>Verification</b></h2><p>I, <b>' + (e(p.ddoName) || blank) + '</b>, ' + 'son/daughter of ' + blank + ', working in the capacity of <b>' + (e(p.ddoDesig) || blank) + '</b>, do hereby certify that ' + (amount ? 'a sum of Rs. <b>' + m(tds) + '</b> (Rupees ' + words(tds) + ' only) has been deducted and deposited to the credit of the Central Government. I further certify that ' : '') + 'the information given above is true, complete and correct and is based on the books of account, documents, TDS statements, TDS deposited and other available records.</p>' + sign('Place: ' + e(p.ddoOffice) + '<br>Date:', by) + '</div>';
    }
    function form130() {
      var DRAFT = '<p class="draft">DRAFT - FOR DDO REFERENCE</p>', q = Engine.quarters(p, S);
      // Words of the DECLARATION in the notified Form 130 (Gazette pages 2275 and 2278). The owner's choice, different from the notified form: the
      // signing officer's PAN is left out, and Part A says PANNOTREQD when no office PAN is typed. The space above "Signature" stays empty. What is not entered stays blank.
      var box = '<div class="ver"><h2><b>DECLARATION</b></h2><p>I, <b>' + (e(p.ddoName) || blank) + '</b>, working in the capacity as <b>' + (e(p.ddoDesig) || blank) + '</b> (designation) of <b>' + (e(p.ddoOffice) || blank) + '</b> (name of the deductor) do hereby certify that a sum of Rs. <b>' + m(tds) + '</b> (Rupees ' + words(tds) + ' Only) has been deducted and deposited to the credit of the Central Government. I further certify that the information given above is true, complete and correct and is based on the books of account, documents, TDS statements, TDS deposited and other available records.</p>' +
        '<div class="sign"><span>Place: ' + e(Engine.place(p)) + '<br>Date: ' + '<span class="day">' + today() + '</span></span><span>Signature of person responsible for deduction of tax<br>Name: ' + e(p.ddoName) + '<br>Designation: ' + e(p.ddoDesig) + '</span></div></div>';
      function bin(title, cin, cols, rows) {
        return '<h2><b>' + title + '</b><br>(The deductor to provide payment wise details of tax deducted and deposited)</h2><table class="bin"><tr><th class="n" rowspan="2">Sl. No.</th><th class="r" rowspan="2">Tax deposited</th><th class="c" colspan="4">' + cin + '</th></tr><tr>' + cols.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr>' +
          rows.map(function (v, i) { return '<tr><td class="n">' + (v === '' ? '' : i + 1) + '</td><td class="r">' + (v === '' ? '' : m(v)) + '</td><td></td><td></td><td></td><td></td></tr>'; }).join('') + '<tr class="b"><td class="n">Total</td><td class="r">' + (rows[0] === '' ? '' : m(tds)) + '</td><td></td><td></td><td></td><td></td></tr></table>';
      }
      // Box I as the owner's sheet has it: quarter, salary month and the month of the deposit beside each amount
      function book() {
        var next = R.months.slice(1).concat('Mar ' + (R.y + 1));
        return '<h2><b>I. DETAILS OF TAX DEDUCTED AND DEPOSITED IN THE CENTRAL GOVERNMENT ACCOUNT THROUGH BOOK ADJUSTMENT</b><br>(The deductor to provide payment wise details of tax deducted and deposited with respect to the deductee)</h2><table class="bin"><tr class="hd"><th class="n" rowspan="2">S.No</th><th rowspan="2">Quarter(s)</th><th colspan="2">Period</th><th rowspan="2" style="width:27mm">Tax Deposited in respect of the deductee (Rs.)</th><th colspan="4">Book Identification Number (BIN)</th></tr><tr class="hd">' + ['Salary month', 'Tax deposited month', 'Receipt numbers of Form No. 137', 'DDO serial number in Form No. 137', 'Date of transfer voucher dd/mm/yyyy', 'Status of matching with Form No. 137'].map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr>' +
          taxes.map(function (v, i) { return '<tr class="d"><td class="n">' + (i + 1) + '</td>' + (i % 3 ? '' : '<td class="q" rowspan="3">' + (i / 3 + 1) + '</td>') + '<td class="nw">' + dash(R.months[i]) + '</td><td class="nw">' + dash(next[i]) + '</td><td class="r">' + m(v) + '</td><td></td><td></td><td></td><td></td></tr>'; }).join('') + '<tr class="b"><td class="c" colspan="4">Total</td><td class="r">' + m(tds) + '</td><td></td><td></td><td></td><td></td></tr></table>';
      }
      // Part A: the official items 1 to 11, in their official order (Gazette page 2274)
      function it(n, l, v) { return '<tr><td class="n">' + n + '.</td><td>' + l + '</td><td colspan="2"><b>' + v + '</b></td></tr>'; }
      // a landline number is printed without its first 0, because the country code is in front of it
      var tel = String(p.ddoPhone || '').replace(/^0/, ''), a = '<h1 class="t130">FORM NO. 130</h1><p class="ty">TAX YEAR ' + R.fy + ' | ' + (old ? 'OLD' : 'NEW') + ' TAX REGIME</p><h2>[See rule 215(1) [Table: Sl. No. 1]]</h2><h2>Certificate under section 395 for tax deducted at source on salary paid to an employee under section 392 or pension or interest income of specified senior citizen under section 393(1) [Table: Sl. No. 8(iii)]</h2><h2><b>PART A</b></h2>' +
        '<table class="id"><tr><td colspan="2" style="width:50%">Certificate No.:</td><td colspan="2">Last updated on:</td></tr><tr><th class="c" colspan="4">Details of the employer/specified bank</th></tr>' + it(1, 'Name', e(p.ddoOffice)) + it(2, 'Address', e(addr(p.ddoAddr, p.ddoPin))) + it(3, 'PAN of the employer:', p.ddoPan ? e(p.ddoPan) : p.ddoPanBad ? '' : 'PANNOTREQD') + it(4, 'Tax Deduction and Collection Account Number', e(p.tan)) + it(5, 'Email id', e(p.ddoEmail)) +
        '<tr><td class="n">6.</td><td>Contact number</td><td>Country Code:' + (tel ? ' <b>+91</b>' : '') + '</td><td>Number:' + (tel ? ' <b>' + e(tel) + '</b>' : '') + '</td></tr>' + it(7, 'Tax year', R.fy) + it(8, 'Period with the employer', period) + '<tr><th class="c" colspan="4">Details of the employee/specified senior citizen</th></tr>' + it(9, 'Name', e(p.name)) + it(10, 'Address', e(addr(p.addr, p.pin))) + it(11, 'Permanent Account Number', e(p.pan)) + '</table>' +
        '<h2><b>PART B</b><br>Summary of amount paid/credited and tax deducted at source thereon in respect of the employee</h2><table><tr><th>Quarter</th><th>Receipt numbers of original quarterly statements of TDS under section 397(3)(b)</th><th class="r">Amount paid/credited</th><th>Rate of deduction of tax</th><th class="r">Amount of tax deducted</th><th class="r">Amount of tax deposited/adjusted</th></tr>' +
        q.map(function (v, k) { return '<tr><td>Q' + (k + 1) + '</td><td></td><td class="r">' + m(v) + '</td><td></td><td class="r">' + m(qs(k, 'tds')) + '</td><td class="r">' + m(qs(k, 'tds')) + '</td></tr>'; }).join('') +
        '<tr class="b"><td colspan="2">Total</td><td class="r">' + m(q[0] + q[1] + q[2] + q[3]) + '</td><td></td><td class="r">' + m(tds) + '</td><td class="r">' + m(tds) + '</td></tr></table>' +
        (S.total.emp ? '<p class="small">The quarters do not include the government CPS contribution of Rs. ' + m(S.total.emp) + ', because it is not paid to the employee. Part C includes it in gross salary (' + m(S.total.gross) + ' + ' + m(S.total.emp) + ' = ' + m(S.total.gross + S.total.emp) + ').</p>' : '') + (Engine.drawn(p).some(function (d) { return d.auto && !d.paid; }) ? '<p class="small">The quarter of the arrears is estimated: the E-BILL file has no payment date.</p>' : '') +
        book() +
        bin('II. Details of tax deducted and deposited in the central government account through challan', 'Challan Identification Number (CIN)', ['BSR code of bank branch', 'Date of deposit (dd/mm/yyyy)', 'Challan serial no.', 'Status of matching with TIN 2.0'], ['']) + box;
      var b = partC();
      return file(R.cert, paper('<div class="f16 pa">' + a + FOOT + '</div>', false, '', DRAFT) + paper('<div class="f16 p2" style="' + size(b) + '">' + b + box + FOOT + '</div>', false, '', DRAFT));
    }
    function partC() {
    // ----- salary annexure
    function g(s) { return !old ? [] : x.listVia.filter(function (d) { return s.indexOf(d[3]) >= 0; }); }
    function add(a, i) { return a.reduce(function (z, d) { return z + d[i]; }, 0); }
    function k80(s) { return old ? add(x.list80.filter(function (d) { return d[2] === s; }), 1) : 0; }
    function f(v) { return '<td class="r v">' + (typeof v === 'number' ? m(v) : v || '') + '</td>'; }
    function H(no, l, v) { return '<tr class="b"><td class="n">' + no + '</td><td colspan="3">' + l + '</td>' + f(v) + '</tr>'; }   // main row
    function s(no, l, v) { return '<tr class="s"><td class="n">(' + no + ')</td><td colspan="3">' + l + '</td>' + f(v) + '</tr>'; }  // sub row
    function d3(no, l, a, b, z) { return '<tr class="s"><td class="n">(' + no + ')</td><td>' + l + '</td>' + f(a) + f(b) + f(z) + '</tr>'; }
    var ex10 = x.hra + x.phc, cur = x.gross - ex10, ded = x.std + x.pt, open = '<table><tr><th class="n">No.</th><th>Particulars</th><th class="v"></th><th class="v"></th><th class="r v">Rs.</th></tr>';
    var dh = '<tr><th></th><th></th><th class="r">Gross</th><th class="r">Qualifying</th><th class="r">Deductible</th></tr>';
    var a80 = k80('80C'), b80 = k80('80CCC'), c80 = k80('80CCD(1)'), cap = R.cap80C;
    var da = Math.min(cap, a80), db = Math.min(cap - da, b80), dc = Math.min(cap - da - db, c80), oneB = old ? x.ccd1bClaim : 0;
    var D = g(['80D']), E8 = g(['80E']), G8 = g(['80G']), T8 = g(n130 ? ['80TTA', '80TTB'] : ['80TTA']);
    var O = !old ? [] : x.listVia.filter(function (d) { return D.concat(E8, G8, T8).indexOf(d) < 0; });
    var agg = x.c80 + x.ccd1b + x.ccd2 + x.via, B;
    var tax = c.salary.total.emp;
    function others(no) { return d3(no, 'Other provisions of Chapter ' + (n130 ? 'VIII' : 'VI-A'), '', '', '') + O.map(function (d) { return '<tr class="s"><td class="n"></td><td>Section ' + sec(d[3]) + ': ' + e(d[0]) + '</td>' + f(d[1]) + f(d[2]) + f(d[2]) + '</tr>'; }).join(''); }
    if (!n130) {
      B = '<h2><b>PART B (Annexure-I)</b><br>In relation to employees for tax deduction under section 192. Details of salary paid, other income and tax deducted</h2>' + open + H('A', 'Whether opting out of taxation u/s 115BAC(1A)?', old ? 'YES' : 'NO') +
        H(1, 'Gross salary', '') + s('a', 'Salary as per section 17(1)' + (tax ? ', with employer CPS ' + m(tax) : ''), x.gross) + s('b', 'Value of perquisites under section 17(2)', 0) + s('c', 'Profits in lieu of salary under section 17(3)', 0) + s('d', 'Total', x.gross) + s('e', 'Salary reported from other employer(s)', 0) +
        H(2, 'Less: Allowances exempt under section 10', '') + s('a', 'Travel concession or assistance, section 10(5)', 0) + s('b', 'Death-cum-retirement gratuity, section 10(10)', 0) + s('c', 'Commuted value of pension, section 10(10A)', 0) + s('d', 'Cash equivalent of leave salary encashment, section 10(10AA)', 0) + s('e', 'House rent allowance, section 10(13A)', x.hra) + s('f', 'Other special allowances, section 10(14)', x.phc) + s('g', 'Any other exemption under section 10', 0) + s('h', 'Total of any other exemption', 0) + s('i', 'Total exemption claimed under section 10', ex10) +
        H(3, 'Total salary from current employer [1(d) - 2(i)]', cur) + H(4, 'Less: Deductions under section 16', '') + s('a', 'Standard deduction under section 16(ia)', x.std) + s('b', 'Entertainment allowance under section 16(ii)', 0) + s('c', 'Tax on employment under section 16(iii)', x.pt) + H(5, 'Total deductions under section 16', ded) + H(6, 'Income chargeable under the head "Salaries" [3 + 1(e) - 5]', x.salary) +
        H(7, 'Add: Other income reported by the employee under section 192(2B)', '') + s('a', 'Income (or admissible loss) from house property', x.house) + s('b', 'Income under the head Other Sources', x.other) + H(8, 'Total other income reported [7(a) + 7(b)]', x.house + x.other) + H(9, 'Gross total income (6 + 8)', x.gti) +
        H(10, 'Deductions under Chapter VI-A', '') + dh + d3('a', 'Life insurance premia, provident fund etc., section 80C', a80, '', da) + d3('b', 'Certain pension funds, section 80CCC', b80, '', db) + d3('c', 'Employee pension contribution, section 80CCD(1)', c80, '', dc) + d3('d', 'Total of 80C, 80CCC and 80CCD(1)', a80 + b80 + c80, '', x.c80) + d3('e', 'Notified pension scheme, section 80CCD(1B)', oneB, '', x.ccd1b) + d3('f', 'Employer pension contribution, section 80CCD(2)', S.total.emp, '', x.ccd2) + d3('g', 'Health insurance premia, section 80D', add(D, 1), '', add(D, 2)) + d3('h', 'Interest on higher education loan, section 80E', add(E8, 1), '', add(E8, 2)) + d3('i', 'Employee contribution to Agnipath Scheme, section 80CCH', 0, '', 0) + d3('j', 'Central Government contribution to Agnipath Scheme, section 80CCH', 0, '', 0) + d3('k', 'Donations, section 80G', add(G8, 1), add(G8, 2), add(G8, 2)) + d3('l', 'Interest on savings account, section 80TTA', add(T8, 1), add(T8, 2), add(T8, 2)) + others('m') + d3('n', 'Total of other provisions', add(O, 1), add(O, 2), add(O, 2)) +
        H(11, 'Aggregate of deductible amount under Chapter VI-A', agg) + H(12, 'Total taxable income (9 - 11), rounded to nearest 10', x.taxable) + H(13, 'Tax on total income', t.slabTax) + H(14, 'Rebate under section 87A' + (t.relief ? ', with marginal relief' : ''), t.rebate + t.relief) + H(15, 'Surcharge, wherever applicable', t.surcharge) + H(16, 'Health and education cess at 4%', t.cess) + H(17, 'Tax payable (13 + 15 + 16 - 14), rounded to nearest 10', t.total) + H(18, 'Less: Relief under section 89 (attach details)', c.relief89) + H(19, 'Net tax payable (17 - 18)', x.due) + '</table>';
    } else {
      var inc = x.other + Math.max(0, x.house), loss = Math.max(0, -x.house), ot = c.paid - tds;
      B = '<h1 class="t130">PART C (Annexure-I)</h1><p class="ty">TAX YEAR ' + R.fy + ' | ' + (old ? 'OLD' : 'NEW') + ' TAX REGIME</p><h2>In relation to employees for tax deduction under section 392</h2>' + open + H('A', 'Whether opting out of taxation under section 202(1)?', old ? 'YES' : 'NO') +
        H(1, 'Gross salary' + (tax ? ' (salary ' + m(S.total.gross) + ' + employer CPS ' + m(tax) + ')' : ''), '') + s('a', 'Salary as per section 16', x.gross) + s('b', 'Value of perquisites under section 17', 0) + s('c', 'Profits in lieu of salary under section 18', 0) + s('d', 'Total', x.gross) + s('e', 'Salary reported from other employer(s)', 0) +
        H(2, 'Less: Allowances exempt under section 11', '') + s('a', 'Travel concession or assistance [Schedule III, Sl. 8]', 0) + s('b', 'House rent allowance [Schedule III, Sl. 11]', x.hra) + s('c', 'Other special allowances [Schedule III, Sl. 12 and 13]', x.phc) + s('d', 'Any other exemption under section 11', 0) + s('e', 'Total of any other exemption', 0) + s('f', 'Total exemption claimed', ex10) +
        H(3, 'Total salary from current employer [1(d) - 2(f)]', cur) + H(4, 'Less: Deductions under section 19(1)', '') + s('a', 'Tax on employment', x.pt) + s('b', 'Standard deduction', x.std) + s('c', 'Gratuity', 0) + s('d', 'Commuted value of pension', 0) + s('e', 'Compensation to workmen', 0) + s('f', 'Amount on voluntary retirement or termination', 0) + s('g', 'Cash equivalent of leave salary encashment', 0) + H(5, 'Total deductions under section 19(1)', ded) + H(6, 'Income chargeable under the head "Salaries" [3 + 1(e) - 5]', x.salary) +
        H(7, 'Add: Other income reported by the employee under section 392(4)', '') + s('a', 'Income under other heads', inc) + s('b', 'Loss from house property', loss) + H(8, 'Total other income reported [7(a) - 7(b)]', inc - loss) + H(9, 'Gross total income (6 + 8)', x.gti) +
        H(10, 'Deductions under Chapter VIII', '') + dh + d3('a', 'Life insurance premia, provident fund, pension funds etc., section 123', a80 + b80 + c80, '', x.c80) + (old ? x.list80.filter(function (d) { return d[1]; }).map(function (d) { return '<tr class="s"><td class="n"></td><td style="padding-left:10mm">' + e(saving(p, d[0])) + '</td>' + f(d[1]) + f('') + f('') + '</tr>'; }).join('') : '') + d3('b', 'Notified pension scheme, section 124(3)' + (old && p.pension === 'CPS' && oneB && String(p.pran || '').trim() ? ', CPS No (' + e(p.pran) + ')' : ''), oneB, '', x.ccd1b) + d3('c', 'Employer pension contribution, section 124(1)(a)', S.total.emp, '', x.ccd2) + d3('d', 'Health insurance premia, section 126', add(D, 1), '', add(D, 2)) + d3('e', 'Interest on higher education loan, section 129', add(E8, 1), '', add(E8, 2)) + d3('f', 'Employee contribution to Agnipath Scheme, section 125(1)', 0, '', 0) + d3('g', 'Central Government contribution to Agnipath Scheme, section 125(2)', 0, '', 0) + d3('h', 'Donations, section 133', add(G8, 1), add(G8, 2), add(G8, 2)) + d3('i', 'Interest on deposits, section 153', add(T8, 1), add(T8, 2), add(T8, 2)) + others('j') + d3('k', 'Total of other provisions', add(O, 1), add(O, 2), add(O, 2)) +
        H(11, 'Aggregate of deductible amount under Chapter VIII', agg) + H(12, 'Total taxable income (9 - 11), rounded to nearest 10', x.taxable) + H(13, 'Tax on total income', t.slabTax) + H(14, 'Rebate under section 156' + (t.relief ? ', with marginal relief' : ''), t.rebate + t.relief) + H(15, 'Surcharge, if applicable', t.surcharge) + H(16, 'Health and education cess at 4%', t.cess) + H(17, 'Tax payable (13 + 15 + 16 - 14), rounded to nearest 10', t.total) + H(18, 'Less: Relief under section 157 (attach details)', c.relief89) + H(19, 'Less: Other TDS reported in Form No. 122', ot) + H(20, 'Less: TCS reported in Form No. 122', 0) + H(21, 'Net tax payable (17 - 18 - 19 - 20)', x.due - ot) + '</table>';
    }
    return B;
    }
    B = partC();
    return file(R.cert, paper('<div class="f16 pa">' + head + sum + t1 + t2 + verify(true) + FOOT + '</div>') + paper('<div class="f16 p2" style="' + size(B) + '">' + draft + B + verify(false) + FOOT + '</div>'));
  }

  // ---------- Form 12BB and Form 124
  function claims(p, c) {
    use(p);
    function r4(n, t, a, v) { return '<tr><td>' + n + '</td><td>' + t + '</td><td class="r">' + a + '</td><td>' + (v || '') + '</td></tr>'; }
    var o = c.old, home = P(p.hlSelf) + P(p.hlLet), body;
    if (R.act === 2025) return form124(p, c);
    body = '<table><tr><th>Sl</th><th>Nature of claim</th><th class="r">Amount (Rs.)</th><th>Evidence / particulars</th></tr>' +
      r4(1, 'House rent allowance<br>(i) Name of the landlord: ' + e(p.owner) + '<br>(ii) Address: ' + e(p.ownerAddr) + '<br>(iii) PAN: ' + e(p.ownerPan) + '<br>(iv) Rent paid to the landlord<br><span class="small">PAN is needed if rent for the year is above one lakh rupees</span>', m(c.hra.rent), c.hra.rent ? 'Rent receipts' : '') +
      r4(2, 'Leave travel concession or assistance', '0') + r4(3, 'Deduction of interest on borrowing<br>(i) Name of the lender:<br>(ii) Address of the lender:<br>(iii) PAN of the lender:<br>(iv) Interest payable or paid to the lender', m(home), home ? 'Lender certificate' : '') +
      r4(4, '<b>Deductions under Chapter VI-A</b>', '') + o.list80.map(function (d) { return r4('', sec(d[2]) + ': ' + e(saving(p, d[0])), m(d[1])); }).join('') + (o.ccd1b ? r4('', sec('80CCD(1B)') + ': Additional NPS', m(o.ccd1b)) : '') + o.listVia.map(function (d) { return r4('', sec(d[3]) + ': ' + e(d[0]), m(d[1])); }).join('') + '</table>';
    return page('Form 12BB', '<h1>FORM NO. 12BB</h1><h2>(See rule 26C) Statement of claims for deduction of tax under section 192</h2><p>1. Name and address of the employee: <b>' + e(p.name) + '</b>, ' + e([p.desig, p.school].filter(Boolean).join(', ')) + '<br>2. PAN of the employee: <b>' + e(p.pan) + '</b><br>3. Financial year: <b>' + R.fy + '</b></p>' + body + '<h2><b>Verification</b></h2><p>I, <b>' + e(p.name) + '</b>, son/daughter of ______________________, do hereby certify that the information given above is complete and correct.</p>' + sign('Place:<br>Date:<br>Designation: ' + e(p.desig), 'Signature of the employee<br>Full name: ' + e(p.name)));
  }
  /* Form 124 as in the Income-tax Rules, 2026 (Gazette pages 2251 and 2252), on two pages. Employee's signature only. */
  function form124(p, c) {
    var o = c.old, old = c.regime === 'old', nil = 'Nil', B = '', DOT = ' \u2026\u2026\u2026\u2026\u2026\u2026\u2026', ROOM = '<div style="height:13mm"></div>';
    function row(n, a, b, k) { return '<tr class="' + (k || '') + '"><td class="n">' + n + '</td><td>' + a + '</td><td>' + b + '</td></tr>'; }
    function claim(amt, ev) { return 'Rs. ' + m(amt) + '. Evidence: ' + ev; }
    // A. B. C. for section 123, (a) (b) (c) for the other sections. The form has three lines of each: the ones that are not used stay as dots
    function lines(list, small, dots) { var h = ''; for (var i = 0; i < Math.max(3, list.length); i++) { var l = String.fromCharCode((small ? 97 : 65) + i % 26), x = list[i]; h += row('', (small ? '(' + l + ') ' : l + '. ') + (x ? x[0] : dots), x ? x[1] : '', 'k3'); } return h; }
    var hra = old && c.hra.rent, self = old ? P(p.hlSelf) : 0, let1 = P(p.hlLet), papers = [];
    function paperOf(x) { if (papers.indexOf(x) < 0) papers.push(x); }
    var s123 = !old ? [] : o.list80.filter(function (d) { return d[1]; }).map(function (d) { var bill = /^(GPF|TSGLI|GIS|CPS)/.test(d[0]); paperOf(bill ? 'Salary bills' : 'Receipts or certificates'); return [e(saving(p, d[0])), claim(d[1], bill ? 'salary bills' : 'receipt or certificate attached')]; });
    if (old && o.ccd1b) { if (c.salary.total.cps) paperOf('Salary bills'); if (P(p.extraNps)) paperOf('NPS statement'); }
    var via = !old ? [] : o.listVia.map(function (d) { var gift = d[3] === '80G'; paperOf(gift ? 'Donation receipts' : 'Receipts or certificates'); return [(SECTIONS[d[3]] ? 'Section ' + SECTIONS[d[3]] + ', ' : '') + e(d[0]), claim(d[1], gift ? 'donation receipt attached' : 'receipt or certificate attached')]; });
    B += row('1.', '<b>House Rent Allowance:</b>', hra ? '' : nil) + row('', '(i) Name of the landlord', hra ? e(p.owner) : nil, 'k1') + row('', '(ii) Address', hra ? e(p.ownerAddr) : nil, 'k1') + row('', '(iii) Permanent Account Number (refer Note 3)', hra ? e(p.ownerPan) : nil, 'k1') + row('', '(iv) Aadhaar Number', hra ? e(p.ownerUid) : nil, 'k1') + row('', '(v) Relationship with the landlord, if any', hra ? e(String(p.ownerRel || '').trim()) || nil : nil, 'k1') +
      row('', '(vi) Rent paid to the landlord', hra ? 'Rs. ' + m(c.hra.rent) + ' for ' + c.hra.months + ' months. Evidence: house rent agreement, rent receipts' : nil, 'k1') + row('', '(repeat details of Row No. 1 if required)', hra ? ROOM : nil, 'k1');
    B += row('2.', '<b>Leave travel concessions or assistance</b>', nil);
    function loan(k, amt, name) {
      function pan(l) { return amt ? ((p[k + 'Kind'] || 'a') === l ? e(p[k + 'Pan']) : '') : nil; }
      return row('', '(i) Name of the lender', amt ? e(p[k + 'Name']) : nil, 'k1') + row('', '(ii) Address', amt ? e(p[k + 'Addr']) : nil, 'k1') + row('', '(iii) Permanent Account Number of', '', 'k1') + row('', '(a) Financial Institutions (if available) or', pan('a'), 'k2') + row('', '(b) Employer (if available) or', pan('b'), 'k2') + row('', '(c) Others', pan('c'), 'k2') +
        row('', '(iv) Interest payable/paid to the lender', amt ? name + ': Rs. ' + m(amt) + '. Evidence: lender certificate, loan agreement' : nil, 'k1');
    }
    var L = []; if (self || !let1) L.push(loan('lnS', self, 'Own-use house')); if (let1) L.push(loan('lnL', let1, 'Let-out house'));
    B += row('3.', '<b>Deduction of interest on borrowing:</b>', self + let1 ? '' : nil) + L[0] + row('', '(repeat details of Row No. 3 if required)', L[1] ? '' : self + let1 ? ROOM : nil, 'k1') + (L[1] || '');
    // The employer's CPS is a deduction of section 124(1), but not a claim with the employee's own evidence (rule 205), so only a note says so
    var gov = p.pension === 'CPS' && c.salary.total.emp ? 'Employer CPS, section 124(1): the DDO allows it directly. No claim is needed here.' : '', own = old && o.ccd1b ? 'Section 124(3), additional NPS: ' + claim(o.ccd1b, P(p.extraNps) ? 'salary bills or NPS statement' : 'salary bills') : '';
    var D = row('4.', '<b>Deduction under Chapter VIII-A and B of the Act</b>', old || gov ? '' : nil) + row('', '(i) Section 123 and 124', '', 'k1') + row('', '(a) Section 123', s123.length ? '' : nil, 'k2') + lines(s123, false, DOT) + row('', '(b) Section 124', [own || nil, gov].filter(Boolean).join('<br>'), 'k2') + row('', '(c) Section 130', nil, 'k2') + row('', '(d) Section 131', nil, 'k2') +
      row('', '(e) Other sections (e.g. 129, 133, 137, 153, etc.) under Chapter VIII-A and B of the Act', via.length ? '' : nil, 'k2') + lines(via, true, 'Section' + DOT) +
      row('5.', '<b>Other details to be attached as annexure</b> (refer Note 4)', [hra ? 'A-1: House rent agreement' : '', self + let1 ? 'A-3: Loan agreement' : '', papers.length ? 'A-4: ' + papers.join('; ') : ''].filter(Boolean).join('<br>') || nil);
    var head = '<tr><th class="c" colspan="3">Part B: Details of claims and evidence thereof</th></tr><tr><th class="n"></th><th style="width:52%">Nature of claim</th><th>Particulars</th></tr>';
    var one = '<h1>FORM NO. 124</h1><h2>[See rule 205]</h2><h2><b>Statement showing particulars of claims by an employee for deduction of tax under section 392(5)(b)</b></h2><table><tr><th class="c" colspan="4">Part A: Details of the employee</th></tr>' +
      [['Name of the employee', p.name], ['Address', addr(p.addr, p.pin)], ['Permanent Account Number', p.pan], ['Email id', p.email], ['Contact number'], ['Tax Year', R.fy]].map(function (r, i) { return '<tr><td class="n">' + (i + 1) + '.</td><td style="width:36%">' + r[0] + '</td>' + (i === 4 ? '<td>Country Code: <b>' + (p.mobile ? '+91' : '') + '</b></td><td>Number: <b>' + e(p.mobile) + '</b></td>' : '<td colspan="2"><b>' + e(r[1]) + '</b></td>') + '</tr>'; }).join('') + '</table><table>' + head + B + '</table>';
    var two = '<p class="small" style="text-align:right">Form No. 124, page 2. ' + [e(p.name), p.pan && 'PAN ' + e(p.pan), 'Tax Year ' + R.fy].filter(Boolean).join(', ') + '</p><table>' + head + D + '</table><h2><b>DECLARATION</b></h2><p>I, <b>' + (e(p.name) || '______________') + '</b>, having Permanent Account Number <b>' + (e(p.pan) || '______________') + '</b> do hereby certify that the information given above is complete and correct.</p>' + sign('Place: ' + e(Engine.place(p)) + '<br>Date: <span class="day">' + today() + '</span>', 'Signature of the employee:<br>Name: ' + e(p.name)) +
      '<div class="notes"><p><b>Notes:</b></p><p>1. In case of individual, the first, middle and last name shall be provided in full without any abbreviations.</p><p>2. The address shall contain i. Country/Region, ii. Flat/Door/Block number, iii. Road/Street/Block/Sector, iv. PIN/ZIP Code, v. Post Office, vi. Area/locality, vii. District, viii. State.</p><p>3. Permanent Account Number shall be furnished if the aggregate rent paid during the Tax Year exceeds one Lakh rupees.</p><p>4. The following details shall be provided as annexures, namely:</p>' +
      '<table><tr><th style="width:22mm">Annexure</th><th>Particulars</th></tr>' + ['House rent agreement', 'Documents in support of claim of Leave travel concessions or assistance', 'Loan agreement', 'Documents in support of claim of deduction under Chapter VIII-A and B of the Act'].map(function (x, i) { return '<tr><td>A-' + (i + 1) + '</td><td>' + x + '</td></tr>'; }).join('') + '</table></div>';
    return file('Form 124', paper(one + FOOT, false, 'f124') + paper(two + FOOT, false, 'f124'));
  }
  function rent(p, c) {
    use(p); var h = c.hra;
    return page('Rent receipt', '<h1>RECEIPT OF HOUSE RENT</h1><h2>(For the HRA claim under section ' + sec('10(13A)') + ' of the Income-tax Act)</h2><p style="text-align:right">Date: ______________</p><p style="line-height:2">This is to certify that <b>' + e(p.name) + '</b>' + (p.desig ? ', ' + e(p.desig) : '') + ', has paid Rs. <b>' + m(h.rent) + '</b> (Rupees ' + words(h.rent) + ' only) as house rent for ' + h.months + ' months, from ' + R.months[+p.rentFrom] + ' to ' + R.months[+p.rentTo] + ', at Rs. ' + m(P(p.rent)) + ' per month, for the house at:</p><p><b>' + (e(p.ownerAddr) || '____________________________________________') + '</b></p>' + sign('Signature of the employee<br>' + e(p.name), 'Signature of the house owner<br>' + e(p.owner) + '<br>PAN: ' + (e(p.ownerPan) || '______________')) + '<p class="small" style="margin-top:12mm">1. PAN of the owner is needed if the rent is above Rs. 1,00,000 a year.<br>2. Fix a revenue stamp on a cash receipt above Rs. 5,000.</p>');
  }
  return { all: every, annTitle: annTitle, annLines: annLines, yr: function (p) { use(p); return yr(); }, fit: fit, today: today, redate: redate, ifmis: ifmis, salary: salary, annexure: annexure, cert: cert, claims: claims, rent: rent, esc: e, money: m, words: words, sec: sec, use: use, taxRows: taxRows, calcRows: calcRows, verify: verify };
})();
