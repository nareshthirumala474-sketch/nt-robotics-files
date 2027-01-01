/* Turns a chosen file into data: PDF payslip -> personal details, CSV or Excel -> table rows. Works offline. */
var Files = (function () {
  function script(src, ready) { return new Promise(function (ok, no) { if (ready()) return ok(); var s = document.createElement('script'); s.src = src; s.onload = function () { ready() ? ok() : no(new Error('lib')); }; s.onerror = no; document.head.appendChild(s); }); }
  function fail(t) { var e = new Error(t); e.show = true; return e; }
  // On an old phone engine (Android System WebView was not updated) pdf.js cannot start: then the PDF is not to blame
  function tooOld() { var m = /Chrom(?:e|ium)\/(\d+)/.exec(navigator.userAgent); return !!m && +m[1] < 94 && !(window.pdfjsLib && window.pdfjsWorker); }
  function needUpdate() { var e = fail('This phone needs an update to read PDFs. Tap Update, then try again.'); e.update = true; return e; }

  // ---------- PDF payslip. Each value is found by its place to the right of its label.
  // Only these details are taken. Bank name, account number, IFSC and the designation and office lines of the DDO are never read out of the page.
  var LABELS = [['empId',/^emp(loyee)? ?(code|id)/i],['name',/^emp(loyee)? ?name/i],['pran',/^(gpf|cps|pran)[^:]*no/i],['desig',/^designation|^desg/i],['tsgli',/^ts?gli ?no/i],['pan',/^pan/i],['ddoCode',/^d\.?d\.?o\.? ?(code|no)/i],['payScale',/^(pay ?)?scale/i],['school',/^(school( name)?|name of (the )?school) ?:/i]];
  function idNo(v) { var m = v.match(/(?:[A-Z]+[\/\s.-]*)*\d[\dA-Z\/.-]*/i); return m && /[1-9]/.test(m[0]) ? m[0] : ''; }
  /* One way of writing for every pay scale, from a payslip, typed or saved: "32810.00 - 96890.00" becomes "32810-96890".
     Text that is not only a scale stays as the user typed it. */
  function scale(v) {
    v = String(v === undefined || v === null ? '' : v).trim(); var one = '(?:rs\\.?|\u20b9)?\\s*\\d[\\d,]*(?:\\.\\d{0,2})?(?:/-)?', sep = '\\s*(?:-|\u2013|\u2014|to)\\s*';
    if (!new RegExp('^' + one + '(?:' + sep + one + ')*$', 'i').test(v)) return v;
    return v.replace(/\/-/g, '').split(new RegExp(sep, 'i')).map(function (n) { return n.replace(/rs\.?|[\u20b9,\s]/gi, '').replace(/\.\d*$/, ''); }).join('-');
  }
  // The part of the text that can be the value. Anything else on the line is dropped, and '' leaves the box for the user
  var CLEAN = {
    empId: function (v) { return (v.match(/\d{6,10}/) || [''])[0]; }, pran: idNo, tsgli: idNo,
    pan: function (v) { v = v.toUpperCase().replace(/\s/g, ''); return /^[A-Z]{5}\d{4}[A-Z]$/.test(v) ? v : ''; },
    ddoCode: function (v) { return (v.match(/\d{6,15}/) || [''])[0]; },
    payScale: function (v) { return scale((v.match(/\d(?:\d{3,5}|[\d,]{4,7})(?:\.\d{1,2})?(?:\s*(?:-|\u2013|\u2014|to)\s*\d[\d,]{1,7}(?:\.\d{1,2})?)+/i) || [''])[0]); }
  };
  function words(v) { return /[a-z]{2}/i.test(v) ? v : ''; }
  // "Label : value" in one piece, and a colon that stands apart from its label
  function pieces(items) {
    var out = []; items.forEach(function (i) { var m = /^([a-z][a-z .\/&()-]{1,40}?)\s*:\s*(\S.*)$/i.exec(i.s); if (m) out.push({ s: m[1] + ' :', x: i.x, y: i.y }, { s: m[2], x: i.x + .5, y: i.y }); else out.push({ s: i.s, x: i.x, y: i.y }); });
    out.filter(function (i) { return i.s.charAt(0) === ':'; }).forEach(function (i) { var l = out.filter(function (k) { return k !== i && k.x < i.x && Math.abs(k.y - i.y) < 4 && k.s; }).sort(function (a, b) { return b.x - a.x; })[0]; if (l && !/:$/.test(l.s)) l.s += ' :'; i.s = i.s.slice(1).trim(); });
    return out.filter(function (i) { return i.s; });
  }
  // CPS or GPF, from the deductions. The one with an amount counts first; the label "GPF No" says nothing, because CPS payslips have it too
  function scheme(items) {
    function seen(re) { return items.reduce(function (best, i) {
      if (!re.test(i.s) || /\bno\b/i.test(i.s)) return best; var r = items.filter(function (k) { return k.x > i.x && Math.abs(k.y - i.y) < 4; }).sort(function (a, b) { return a.x - b.x; })[0], n = r && /^[\d,.]+$/.test(r.s) ? +r.s.replace(/,/g, '') : NaN;
      return Math.max(best, n ? 3 : n === 0 ? 1 : 2); }, 0); }
    var c = seen(/\bCPS\b/i), g = seen(/GPF/i); return !c && !g ? '' : c >= g ? 'CPS' : 'GPF';
  }
  function personal(items) {
    items = pieces(items); var out = {}, labels = items.filter(function (i) { return /:\s*$/.test(i.s); }), emp = labels.filter(function (i) { return LABELS[0][1].test(i.s) || LABELS[1][1].test(i.s); })[0];
    LABELS.forEach(function (L) {
      // The same label can also be in the DDO part: the one nearest to the employee's lines is taken
      var a = labels.filter(function (i) { return L[1].test(i.s); }).sort(function (p, q) { return emp ? Math.abs(p.y - emp.y) - Math.abs(q.y - emp.y) : 0; })[0]; if (!a) return;
      var stop = labels.filter(function (i) { return i !== a && Math.abs(i.y - a.y) < 4 && i.x > a.x; }).reduce(function (m, i) { return Math.min(m, i.x); }, Infinity);
      // A second line of the value counts only when it is not on the line of another label, such as the bank's
      var other = function (i) { return Math.abs(i.y - a.y) >= 4 && labels.some(function (l) { return l !== a && l.x < i.x && Math.abs(l.y - i.y) < 4; }); };
      var near = items.filter(function (i) { return labels.indexOf(i) < 0 && i.x > a.x && i.x < stop && Math.abs(i.y - a.y) < 8.5 && !other(i); }), line = near.filter(function (i) { return Math.abs(i.y - a.y) < 4; });
      var v = (CLEAN[L[0]] && line.length ? line : near).sort(function (p, q) { return q.y - p.y || p.x - q.x; }).map(function (i) { return i.s; }).join(' ').replace(/\s+/g, ' ').trim();
      v = (CLEAN[L[0]] || words)(v); if (v) out[L[0]] = v;
    });
    var m = items.map(function (i) { return i.s; }).join(' ').match(/month of\s*(\d{1,2}-\d{4})/i), s = scheme(items);
    if (s) out.pension = s; out.month = m ? m[1] : ''; return out;
  }
  function pdf(bytes) {
    return script('lib/pdf.worker.min.js', function () { return !!window.pdfjsWorker; }).then(function () { return script('lib/pdf.min.js', function () { return !!window.pdfjsLib; }); }).then(function () {
      // Evaluation of code from fonts is switched off: only the text is read
      return pdfjsLib.getDocument({ data: bytes, isEvalSupported: false, disableFontFace: true, verbosity: 0 }).promise;
    }).then(function (d) { return d.getPage(1); }).then(function (p) { return p.getTextContent(); }).then(function (c) {
      var it = c.items.filter(function (i) { return i.str && i.str.trim(); }).map(function (i) { return { s: i.str.trim(), x: i.transform[4], y: i.transform[5] }; });
      if (!it.length) throw fail('This PDF is a scan or photo, so its text cannot be read. Use the payslip PDF downloaded from the website.');
      var o = personal(it); if (!o.empId && !o.pan && !o.name) throw fail('No employee details were found in this PDF. Choose the payslip PDF.'); return o;
    }, function (e) { throw tooOld() ? needUpdate() : fail(e && e.name === 'PasswordException' ? 'This PDF has a password. Save a copy without the password and choose that.' : 'This PDF could not be read. Download the payslip again and retry.'); });
  }

  // ---------- Excel
  function xml(b) { return new DOMParser().parseFromString(new TextDecoder().decode(b), 'text/xml'); }
  function tag(n, t) { return [].slice.call(n.getElementsByTagNameNS('*', t)); }
  function xlsx(bytes) {
    return script('lib/fflate.js', function () { return !!window.fflate; }).then(function () {
      var z; try { z = fflate.unzipSync(bytes, { filter: function (f) { return /^xl\/(sharedStrings\.xml|worksheets\/[^/]+\.xml)$/.test(f.name) && f.originalSize < 3e7; } }); } catch (e) { throw fail('This Excel file could not be read.'); }
      var text = function (n) { return tag(n, 't').filter(function (t) { return t.parentNode.localName !== 'rPh'; }).map(function (t) { return t.textContent; }).join(''); };
      var ss = z['xl/sharedStrings.xml'] ? tag(xml(z['xl/sharedStrings.xml']), 'si').map(text) : [];
      return Object.keys(z).filter(function (k) { return /worksheets/.test(k); }).sort().map(function (k) {
        return tag(xml(z[k]), 'row').map(function (r) { var row = []; tag(r, 'c').forEach(function (c, n) {
          var ref = (c.getAttribute('r') || '').replace(/\d/g, ''), col = ref ? ref.split('').reduce(function (a, ch) { return a * 26 + ch.charCodeAt(0) - 64; }, 0) - 1 : n, t = c.getAttribute('t'), v = tag(c, 'v')[0]; if (col > 200) return;
          row[col] = t === 's' ? ss[+v.textContent] || '' : t === 'inlineStr' ? text(c) : v ? v.textContent : ''; });
          for (var i = 0; i < row.length; i++) if (row[i] === undefined) row[i] = ''; return row; });
      });
    });
  }
  function html(t) { var d = new DOMParser().parseFromString(t, 'text/html'); return [].slice.call(d.querySelectorAll('table')).map(function (b) { return [].slice.call(b.rows).map(function (r) { return [].slice.call(r.cells).map(function (c) { return c.textContent.trim(); }); }); }); }

  /* Resolves to { pdf: details } or { tables: [rows or text] } */
  function read(b) {
    var h = function () { return [].slice.call(arguments).every(function (x, i) { return b[i] === x; }); };
    if (!b.length) return Promise.reject(fail('This file is empty.'));
    if (h(0x25, 0x50, 0x44, 0x46)) return pdf(b).then(function (o) { return { pdf: o }; });
    if (h(0x50, 0x4B)) return xlsx(b).then(function (s) { return { tables: s }; });
    if (h(0xD0, 0xCF, 0x11, 0xE0)) return Promise.reject(fail('This is an old Excel (.xls) file. Open it, save it as .xlsx or .csv, and choose that.'));
    var t = new TextDecoder(h(0xFF, 0xFE) ? 'utf-16le' : 'utf-8').decode(b);
    if (/^\s*</.test(t) && /<table/i.test(t)) return Promise.resolve({ tables: html(t) }); // some websites give a web page named .xls
    return Promise.resolve({ tables: [t] });
  }
  return { read: read, scale: scale };
})();
