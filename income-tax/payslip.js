/* Reads the month-wise payslip file (CSV or Excel rows) of Telangana employees. No screen code here, so it can be tested alone. */
var Payslip = (function () {
  var E = typeof Engine !== 'undefined' ? Engine : require('./engine.js'), Y = typeof YEARS !== 'undefined' ? YEARS : require('./rules.js').YEARS;
  // Column headings are matched loosely, because they differ a little between downloads. The first match counts.
  var INFO = [['month',/^((pay|salary|bill) ?)?month/],['year',/^((pay|salary|bill|financial) ?)?year$/],['name',/^emp(loyee)? ?name$|^name$/],['type',/form type|bill type|^type$/],['token',/token/],['per',/\bperiod\b|^arr\w*\W*(for )?months?$/],['from',/^(arr\w*|da|period)?\W*from( (month|date))?$/],['to',/^(arr\w*|da|period)?\W*to( (month|date))?$/],['paid',/^date of (payment|credit)$|^(payment|paid|pay|credit(ed)?|disburse(d|ment)) ?(date|dt|on|month)\b\.?$/],['ddo',/^(d\.?d\.?o\.?|drawing (and|&) disbursing officer\W?s?)\W*(code|no|id|number)\b/]];
  var ARR = [['dadj',/^(d\.?a\.?|dearness.*)\W*(arrears? )?adj/],['darr',/^(d\.?a\.?|dearness.*)\W*arr/],['arrc',/^((other|pay|salary) )?arrears?( amount)?$/]];
  var COLS = [['gov',/(gov|employer|state|matching).*(cps|nps|contribution|share)|(cps|nps).*(gov|employer|state|matching)/],['pp',/^p\.?p\.?( ?[(\-].*|$| unab.*)|unabsorb|^personal pay/],['basic',/basic/],['da',/^dearness|^d\.?a\.?$/],['hra',/house rent|^h\.?r\.?a\.?$/],['cca',/city comp|^c\.?c\.?a\.?$/],['ir',/interim|^i\.?r\.?$/],['ts',/^(telangana|t\.?[gs]\.?) ?(special )?incr/],['other',/^other allow/],['hm',/^hm allow|head ?master/],['phc',/conveyance|^phc/],['gross',/^gross(?!.*ded)|^total (earn|pay|salary|emol)/],['dedtot',/^(total|gross).*ded|^deductions?( total)?$/],['oded',/^other ded|^misc.*ded|\bloan|\badv(ance)?\b|recover/],['tsgli',/ts?gli|life insurance/],['gis',/^(ts|tg)?gis|group ins/],['pt',/prof.*tax|^p\.? ?tax|^p\.?t\.?$/],['ewf',/ewf|employees?'? welfare/],['flag',/flag/],['cps',/cps|\bnps\b/],['gpf',/^((ts|tg|zp|ag|mpp)[ .\/-]*)?gpf|^gen\w* provident/],['green',/haritha/],['ehs',/health|^eh[sf]/],['tds',/income ?tax|^tds|^i\.?t\.?$/],['net',/^net/]];
  var EARN = ['basic','pp','da','hra','cca','ir','ts','other','hm','phc'], ARRC = ['darr','dadj','arrc'], DED = ['tsgli','gis','pt','ewf','flag','cps','gpf','green','ehs','tds','oded'];
  // The names of the columns. A column that is not here is taken as it is in the file: see unknown()
  var CHOICES = [['Earnings',[['basic','Basic pay'],['pp','PP(unabsorbed)'],['da','DA'],['hra','HRA'],['ir','IR'],['cca','CCA'],['ts','TG increment'],['hm','HM allowance'],['phc','PHC allowance'],['other','Other allowance']]],['Arrears',[['darr','DA arrears'],['dadj','DA adjustment'],['arrc','Other arrears']]],['Deductions',[['cps','CPS'],['gpf','ZP GPF'],['tsgli','TSGLI'],['gis','GIS'],['ehs','Health scheme'],['pt','Profession tax'],['ewf','EWF'],['flag','Flag Fund'],['green','Haritha Nidhi'],['tds','Income tax'],['oded','Other deduction']]],['Not cut from the salary',[['gov','Government CPS']]],['Totals',[['gross','Gross'],['dedtot','Total deductions'],['net','Net']]]];
  var NUMBERS = /\b(no|nos|number|a\/?c|account|pan|pran|ifsc|id)\b|^s(l|r)\.? ?no|^s\.? ?no/, WORDS = /\bddo\b|\bcode\b|\bdate\b|\bname\b|designation|treasury|\bsto\b|\bstatus\b|remark|\bschool\b|\boffice\b|pay scale/;
  var MN = ['','January','February','March','April','May','June','July','August','September','October','November','December'];
  var F = ['basic','da','hra','cca','ir','other','hm','phc','gross','tsgli','gis','pt','ewf','cps','gpf','green','ehs','tds','net','ts','oded','_','pp']; // '_' is not used: the printed statement has the total deductions there. New ones go at the end: saved lists use these positions
  var S = function (v) { return v ? String(v) : ''; }, two = function (v) { return Math.round(v * 100) / 100; };

  function rowsOf(t) { // CSV with quotes. The separator is a comma, a tab or a semicolon, whichever the headings use
    t = t.replace(/^\uFEFF/, ''); var hl = t.split(/\r?\n|\r/).slice(0, 15).filter(function (l) { return /basic/i.test(l); })[0] || t.split('\n')[0], sep = ',';
    ['\t', ';'].forEach(function (s) { if (hl.split(s).length > hl.split(sep).length) sep = s; });
    var out = [], row = [], cell = '', q = false;
    for (var i = 0; i < t.length; i++) { var ch = t[i];
      if (q) { if (ch === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"') q = true; else if (ch === sep) { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') { if (cell || row.length) { row.push(cell); out.push(row); row = []; cell = ''; } } else cell += ch; }
    if (cell || row.length) { row.push(cell); out.push(row); } return out;
  }
  // DDO code: only digits, as text. A number that Excel wrote as 2.5E+10 has lost its digits and is not used
  function ddoOf(v) { return (String(v == null ? '' : v).match(/(?:^|[^\d.])(\d{4,15})(?:\.0+)?(?![\d.])/) || [])[1] || ''; }
  function num(v) { v = String(v == null ? '' : v).replace(/rs\.?|inr|\/-|[,\s₹\u00a0]/gi, ''); var neg = /^\(.*\)$/.test(v); v = parseFloat(v.replace(/[()]/g, '')); return isFinite(v) ? (neg ? -v : v) : 0; }
  // Month and year of a row: 3 | March | Mar-2026 | 03/2026 | an Excel date, with the year in its own column or not
  function when(a, b) {
    a = String(a == null ? '' : a).trim(); b = String(b == null ? '' : b).trim();
    if (/^[2-6]\d{4}(\.\d+)?$/.test(a)) { var x = new Date(Date.UTC(1899, 11, 30) + Math.floor(+a) * 864e5); return [x.getUTCMonth() + 1, x.getUTCFullYear()]; }
    if (/^20\d\d(0[1-9]|1[0-2])$/.test(a)) return [+a.slice(4), +a.slice(0, 4)];
    var w = a.match(/[a-z]{3,}/i), y = num(b), m = w ? MN.map(function (x) { return x.slice(0, 3).toLowerCase(); }).indexOf(w[0].slice(0, 3).toLowerCase()) : 0, d = a.match(/\d+/g) || [];
    if (!w) m = d.length ? +d[d.length === 3 && d[0].length < 3 ? 1 : d[0].length === 4 && d.length > 1 ? 1 : 0] : 0;
    var fin = b.match(/^(20\d\d)\s*[-\/]\s*(\d\d|20\d\d)$/); if (fin) y = m >= 4 ? +fin[1] : +fin[1] + 1; // "2026-27" in the year column
    if (!y) y = +(d.filter(function (x) { return x.length === 4; })[0] || (d.length > (w ? 0 : 1) ? d[d.length - 1] : 0)); if (y > 0 && y < 100) y += 2000;
    return [m, y];
  }
  /* The months for which arrears were paid, as [first, last] in year * 12 + month, only when the file says it clearly: two months with years, or one in a period column. Months of payment in instalments are not used. */
  function period(text, one) {
    text = String(text || ''); if (/instal|paid|payable/i.test(text)) return null; var L = [], re = /(\d{1,2})[-\/.](\d{1,2})[-\/.](20\d\d)|(\d{1,2})[-\/.](20\d\d)|([a-z]{3,9})\W{0,3}(20\d\d)/gi, x;
    while ((x = re.exec(text))) { var m = x[2] ? +x[2] : x[4] ? +x[4] : MN.map(function (n) { return n.slice(0, 3).toLowerCase(); }).indexOf(x[6].slice(0, 3).toLowerCase()); if (m >= 1 && m <= 12) L.push((+x[3] || +x[5] || +x[7]) * 12 + m - 1); }
    if (L.length === 1 && one && !/\b(to|till|up ?to|from|since)\b/i.test(text)) L.push(L[0]); return L.length === 2 && L[0] <= L[1] ? L : null;
  }
  function fyOf(m, y) { var s = m >= 3 ? y : y - 1; return s + '-' + String(s + 1).slice(2); }
  function money(v) { return Math.abs(two(v)).toLocaleString('en-IN'); }

  /* What each column of one table is. map = the user's own answers, by heading in small letters. */
  function columns(heads, body, map) {
    var at = {}, ask = [], left = [], read = [], used = {};
    heads.forEach(function (x, i) {
      var filled = body.some(function (r) { return num(r[i]); }); if (!x && !filled) return;
      if (!x) x = 'Column ' + (i + 1) + ' (no heading)'; if (used[x.toLowerCase()]) x += ' (column ' + (i + 1) + ')'; var l = x.toLowerCase(); used[l] = 1;
      function take(k) { (at[k] = at[k] || []).push(i); read.push([x, k]); }
      function find(L) { var k = L.filter(function (c) { return c[1].test(l); })[0]; return k && (!at[k[0]] || k[0] === 'oded') ? k[0] : ''; }
      if (COLS[1][1].test(l) && !at.pp) return take('pp');
      if (map[l]) { if (map[l] === 'skip') left.push(x); else take(map[l]); return; }
      var k = find(INFO); if (k) { at[k] = [i]; if (/^(per|from|to)$/.test(k)) read.push([x, 'per']); if (k === 'paid') read.push([x, k]); return; }
      if (NUMBERS.test(l)) return void left.push(x);
      k = /arr(ear|\b)|\badj/.test(l) ? find(ARR) : find(COLS); if (k) return take(k);
      if (WORDS.test(l) || !filled) return void left.push(x);
      ask.push({ i: i, head: x, key: l, sum: two(body.reduce(function (a, r) { return a + num(r[i]); }, 0)), hint: /allow/.test(l) ? 'other' : '' });
    });
    return { at: at, ask: ask, left: left, read: read };
  }

  /* Columns with a heading that the app does not know. Nobody is asked: the gross and net of the file show what they are.
     Inside the gross: an earning. Between gross and net: a deduction. In neither: only information. Without gross and net the place in the file decides */
  function unknown(ask, at, body) {
    var v = function (r, k) { return (at[k] || []).reduce(function (a, i) { return a + num(r[i]); }, 0); }, sum = function (r, L) { return L.reduce(function (a, k) { return a + v(r, k); }, 0); };
    var g = at.gross ? at.gross[0] : -1, n = at.net ? at.net[0] : -1, firstDed = Math.min.apply(null, [1e9].concat(DED.map(function (k) { return at[k] ? at[k][0] : 1e9; })));
    var place = ask.map(function (a) { if (g >= 0) return a.i < g ? 1 : n < 0 || a.i < n ? 2 : 0; if (/ded|fund|loan|subsc|recov|premium|club|fee|insur/.test(a.key)) return 2; if (/allow|pay\b|incr|incent|bonus/.test(a.key)) return 1; return a.i < firstDed ? 1 : n < 0 || a.i < n ? 2 : 0; });
    var R = body.filter(function (r) { return v(r, 'gross') > 0; }).map(function (r) { var gr = v(r, 'gross'); return { a: gr - sum(r, EARN.concat(ARRC)), gov: v(r, 'gov'), b: n >= 0 ? gr - v(r, 'net') - sum(r, DED) : null, x: ask.map(function (a) { return num(r[a.i]); }) }; }).filter(function (r) { return r.x.some(Boolean); });
    function miss(T) { return R.reduce(function (t, r) { var pay = 0, ded = 0; T.forEach(function (k, i) { if (k === 1) pay += r.x[i]; if (k === 2) ded += r.x[i]; }); return t + Math.min(Math.abs(r.a - pay), r.gov ? Math.abs(r.a - r.gov - pay) : 1e12) + (r.b === null ? 0 : Math.abs(r.b - ded)); }, 0); }
    var best = place, low = miss(place); if (low > .5 * R.length && ask.length < 8) for (var c = 0, all = Math.pow(3, ask.length); c < all; c++) { var T = ask.map(function (a, i) { return Math.floor(c / Math.pow(3, i)) % 3; }), e = miss(T); if (e < low - .5) { low = e; best = T; } }
    return best;
  }

  function table(text, map) {
    var all = typeof text === 'string' ? rowsOf(text) : text, h = -1; // text of a CSV, or rows of an Excel sheet
    for (var i = 0; i < Math.min(all.length, 15) && h < 0; i++) { var l = all[i].map(function (x) { return String(x).trim().toLowerCase(); }); if (l.some(function (x) { return INFO[0][1].test(x); }) && l.some(function (x) { return /basic/.test(x); })) h = i; }
    if (h < 0) return null;
    var heads = [], body = all.slice(h + 1); for (var c = 0, w = body.reduce(function (a, r) { return Math.max(a, r.length); }, all[h].length); c < w; c++) heads.push(String(all[h][c] == null ? '' : all[h][c]).replace(/\s+/g, ' ').trim());
    var total = function (r) { return r.some(function (x) { return /^(grand |sub ?)?total\b/i.test(String(x).trim()); }); }; body = body.filter(function (r) { return !total(r); });
    var K = columns(heads, body, map), at = K.at, above = all.slice(0, h).map(function (r) { return r.join(' | '); }).join(' | ');
    var out = { rows: [], ask: [], left: K.left, read: K.read, diffs: [], lost: 0, dup: 0, seen: {}, id: (above.match(/emp\w* ?(?:code|id|no)?\s*:\s*(\d{7})/i) || [])[1] || '' }, aDdo = (above.match(/\bd\.?d\.?o\.? ?(?:code|no|id|number)\W*(\d{4,15})\b/i) || [])[1] || '', aName = (above.match(/name\s*:\s*([^|]+)/i) || [])[1] || '', own = unknown(K.ask, at, body);
    K.ask.forEach(function (a, i) { if (own[i]) K.read.push([a.head, own[i] === 1 ? 'asPay' : 'asDed']); else K.left.push(a.head); });
    var cell = function (r, k) { return at[k] ? String(r[at[k][0]] == null ? '' : r[at[k][0]]).trim() : ''; }, val = function (r, k) { return two((at[k] || []).reduce(function (a, i) { return a + num(r[i]); }, 0)); };
    var gpfOnly = body.some(function (r) { return val(r, 'gpf'); }) && !body.some(function (r) { return val(r, 'cps'); });
    body.forEach(function (r) {
      var my = when(cell(r, 'month'), cell(r, 'year')), o = { type: cell(r, 'type'), token: cell(r, 'token').replace(/'/g, ''), name: cell(r, 'name') || aName.trim(), month: my[0], year: my[1], hasTax: !!at.tds, ddo: ddoOf(cell(r, 'ddo')) || aDdo };
      EARN.concat(ARRC, 'gross', DED, 'gov', 'net').forEach(function (k) { o[k] = val(r, k); });
      K.ask.forEach(function (a, i) { var n = two(num(r[a.i])); if (!n || !own[i]) return; if (own[i] === 1) { o.other = two(o.other + n); (o.xc = o.xc || {})[a.head] = n; } else { o.oded = two(o.oded + n); (o.xd = o.xd || {})[a.head] = n; } });
      var sum = function (l) { return two(l.reduce(function (a, k) { return a + o[k]; }, 0)); }, earned = sum(EARN.concat(ARRC)), sal = o.type ? /salary|regular|monthly|pay ?bill/i.test(o.type) && !/arrear|adjust|leave|surrender|encash/i.test(o.type) : !!o.basic;
      if (!earned && !o.gross && !sum(DED)) return;
      if (!(o.month >= 1 && o.month <= 12) || o.year < 2000) { if (sal) { out.lost++; return; } o.month = o.year = 0; } // an arrears row without a month: the app asks for it
      if (!sal) { var fr = when(cell(r, 'from'), ''), to = when(cell(r, 'to'), ''), ok = function (z) { return z[0] >= 1 && z[0] <= 12 && z[1] >= 2000; }; o.per = ok(fr) && ok(to) ? [fr[1] * 12 + fr[0] - 1, to[1] * 12 + to[0] - 1] : period(cell(r, 'per'), true) || period(o.type); if (o.per && o.per[0] > o.per[1]) o.per = null; }
      var pd = when(cell(r, 'paid'), ''); if (pd[0] >= 1 && pd[0] <= 12 && pd[1] >= 2000) o.paid = pd[1] * 12 + pd[0] - 1; // when the bill was paid, only if the file has a payment date
      var key = [o.token, o.type, o.month, o.year, o.per, o.paid].concat(EARN.concat(ARRC, 'gross', DED, 'net').map(function (k) { return o[k]; })).join('|'); if (out.seen[key] && !/e\+\d/i.test(o.token)) { out.dup++; return; } out.seen[key] = 1;
      o.type = o.type || (sal ? 'Salary Bill' : 'Arrears'); o.fy = o.month ? fyOf(o.month, o.year) : ''; o.m = o.month ? (o.month + 9) % 12 : null; o.when = o.month ? MN[o.month] + ' ' + o.year : 'No month in the file';
      function differ(what, file, cols, as) { var g = two(file - cols); if (Math.abs(g) > .5) out.diffs.push({ fy: o.fy, when: o.when, type: sal ? '' : o.type, what: what, file: file, cols: cols, gap: g, as: as }); return g; }
      // "DA ADJUSTMENT" or "DA Arrears" with only a gross amount: the amount is DA
      if (!sal && !earned && o.gross > 0 && /^\s*(d\.? ?a\b|dearness)/i.test(o.type)) o.da = earned = o.gross;
      // Gross and net always follow the file. A difference is shown to the user, and counted as Other allowance or Other deduction
      var gap; if (!o.gross) o.gross = earned; else if (o.gov && Math.abs(o.gross - earned - o.gov) <= .5) o.gross = two(o.gross - o.gov); // the file's gross includes the government CPS
      gap = differ('gross', o.gross, earned, 'other'); if (gap > 0) o.other = two(o.other + gap);
      var noNet = cell(r, 'net') === '', arrears = sum(ARRC);
      if (!sal) { o.da = two(o.da + o.darr + o.dadj); o.other = two(o.other + o.arrc); }
      // "DA adjustment" with nothing under CPS or GPF and nothing paid: the whole amount went to CPS or GPF
      if (!sal && /adjust/i.test(o.type) && o.da === o.gross && !o.cps && !o.gpf && !o.net) { o[gpfOnly ? 'gpf' : 'cps'] = o.da; o.net = 0; noNet = false; }
      if (noNet) o.net = two(o.gross - (at.dedtot && cell(r, 'dedtot') !== '' ? o.dedtot = val(r, 'dedtot') : sum(DED)));
      gap = two(-differ('net', o.net, two(o.gross - sum(DED)), 'oded')); if (gap > 0) o.oded = two(o.oded + gap);
      var only = o.da && o.da === o.gross, c = two(o.cps + o.gpf);
      o.kind = sal ? 'salary' : /adjust/i.test(o.type) && only && c === o.da ? 'adj' : /da arrear|dearness/i.test(o.type) && only && !c ? 'da' : /fee|child|education/i.test(o.type) && !o.basic && !o.da && !c ? 'fee' : 'arr';
      out.rows.push(o);
      // Arrears in a column of the salary bill get rows of their own, so that the monthly pay stays the regular pay
      if (sal && arrears) {
        var part = function (kind, type, k, amt, cps) { var n = { type: type + ' (in the salary bill)', token: '', name: o.name, month: o.month, year: o.year, hasTax: false, fy: o.fy, m: o.m, when: o.when, kind: kind, paid: o.paid }; EARN.concat(ARRC, DED, 'gov').forEach(function (x) { n[x] = 0; }); n[k] = n.gross = amt; n.cps = cps; n.net = two(amt - cps); out.rows.push(n); o.gross = two(o.gross - amt); o.net = two(o.net - n.net); o.cps = two(o.cps - cps); };
        if (o.dadj > 0) { var inCps = o.cps >= o.dadj && Math.abs(o.cps - o.dadj - .1 * (o.basic + o.da)) <= 2; part(inCps ? 'adj' : 'da', 'DA adjustment', 'da', o.dadj, inCps ? o.dadj : 0); }
        if (o.darr > 0) part('da', 'DA arrears', 'da', o.darr, 0); if (o.arrc > 0) part('arr', 'Other arrears', 'other', o.arrc, 0);
      }
      ARRC.forEach(function (k) { o[k] = 0; });
    });
    return out;
  }

  /* tables = a list of tables: CSV text, or the rows of each sheet of an Excel file. map = answers about unknown columns. */
  function parse(tables, file, map) {
    if (typeof tables === 'string') tables = [tables];
    var T = tables.map(function (t) { return table(t, map || {}); }).filter(Boolean), rows = [], ask = [], left = [], read = [], diffs = [], dup = 0, lost = 0, seen = {}, id = '';
    if (!T.length) return { error: 'This does not look like an E-BILL file. It should be a CSV or Excel file with Month, Year and Basic Pay columns.' };
    T.forEach(function (t) {
      ask = ask.concat(t.ask.filter(function (a) { return !ask.some(function (b) { return b.key === a.key; }); })); left = left.concat(t.left); read = read.concat(t.read); lost += t.lost; dup += t.dup; id = id || t.id;
      if (Object.keys(t.seen).some(function (k) { return seen[k]; })) { // the same bills on a second sheet are not counted again
        var n = t.rows.length; t.rows = t.rows.filter(function (r) { return !rows.some(function (x) { return x.kind === r.kind && x.month === r.month && x.year === r.year && x.gross === r.gross && x.net === r.net; }); }); dup += n - t.rows.length; t.diffs = [];
      }
      Object.keys(t.seen).forEach(function (k) { seen[k] = 1; }); rows = rows.concat(t.rows); diffs = diffs.concat(t.diffs);
    });
    if (!rows.length) return { error: lost ? 'The month could not be read in any row of this file.' : 'No salary rows were found in this file.' };
    // A bill number next to those of another year usually means that the year was typed wrongly in the file
    rows.forEach(function (o) { var t = +o.token; if (!t || o.kind === 'salary' || !o.month) return;
      var near = rows.filter(function (x) { return x !== o && x.token && Math.abs(+x.token - t) <= 3; });
      if (near.length && near.every(function (x) { return x.fy !== o.fy; })) o.doubt = near[0].when; });
    var uniq = function (l) { return l.filter(function (x, i, a) { return x && a.indexOf(x) === i; }); }, names = uniq(rows.map(function (r) { return r.name; }));
    id = (String(file || '').match(/(?:^|[^0-9])(\d{7})(?:[^0-9]|$)/) || [])[1] || id;
    var years = {}; rows.forEach(function (r) { if (!r.fy) return; var g = years[r.fy] = years[r.fy] || { bills: 0, arrears: 0 }; g[r.kind === 'salary' ? 'bills' : 'arrears']++; });
    return { rows: rows, names: names, name: names[0] || '', empId: id, years: years, duplicates: dup, lost: lost, ask: ask, left: uniq(left), read: read, diffs: diffs };
  }

  /* Takes the rows of one year. Bills of an earlier upload stay for the months that this file does not have. */
  function merge(p, d, fy) {
    var rows = d.rows.filter(function (r) { return r.fy === fy || !r.fy; }).map(function (r) { if (!r.fy) r.fy = fy; return r; }), have = {}, kept = [], R = Y[fy], far = older(d, fy); if (far.some(function (r) { return r.on; })) rows = rows.map(function (r) { return Object.assign({}, r, { doubt: '' }); });
    rows = rows.concat(far); rows.forEach(function (r) { have[r.o ? 'o' + r.o : r.m] = 1; });
    (p.ifmis || []).forEach(function (x) { var was = x.x && x.x.o; if (was ? have['o' + was] : x.m === null ? rows.some(function (r) { return r.m === null && !r.o; }) : have[x.m]) return;
      var o = { old: true, fy: fy, m: x.m, o: was || 0, month: was ? was % 12 + 1 : x.m === null ? 0 : (x.m + 2) % 12 + 1, year: was ? Math.floor(was / 12) : x.m === null ? 0 : x.m > 9 ? R.y + 1 : R.y, kind: x.k, token: '', name: d.name, typed: x.x && x.x.t || '', type: { salary: 'Salary Bill', da: 'DA arrears', adj: 'DA adjustment', fee: 'Fee concession' }[x.k] || x.x && x.x.t || 'Arrears', gov: 0, flag: 0 };
      F.forEach(function (k, i) { o[k] = x.v[i] || 0; }); if (x.x) { o.per = x.x.per; o.paid = x.x.paid; o.gov = x.x.gov || 0; o.flag = x.x.flag || 0; o.ddo = x.x.ddo || ''; o.xc = x.x.c; o.xd = x.x.d; o.ewf -= o.flag; }
      o.hasTax = x.x ? !x.x.noTax : p.ifmis.some(function (z) { return z.k === 'salary' && z.v[17]; }); o.when = o.month ? MN[o.month] + ' ' + o.year : 'No month in the file'; rows.push(o); if (x.k === 'salary') kept.push(x.m); });
    var q = Object.assign({}, d, { rows: rows, kept: kept, diffs: d.diffs.filter(function (x) { return !x.fy || x.fy === fy; }) }); q.hasTax = rows.some(function (r) { return r.kind === 'salary' && r.hasTax; }); return q;
  }

  /* The rows of all other years, only for the IFMIS salary statement. They never go into the tax. had = the list that is saved now:
     its months stay when the new file does not have them. f = the year from March to February, m = the month in it (0 = March). */
  /* The form type of a bill that is not salary, DA arrears or fee concession, as the file writes it: "Automatic Advance Scheme" */
  function typeOf(r) { var t = String(r.type || '').replace(/\s+/g, ' ').trim(); return r.kind !== 'arr' || r.old || /^(other )?arrears$/i.test(t) || /salary|regular|monthly/i.test(t) && !/arrear|leave|surrender|encash|\(in the/i.test(t) ? '' : t.length > 48 ? t.slice(0, 46).trim() + '…' : t; }
  function others(d, fy, had, used) {
    var have = {}, taken = {}; (used || []).forEach(function (r) { if (r.o) taken[r.id] = 1; });
    d.rows.forEach(function (r) { if (r.fy && r.fy !== fy) have[r.fy + ':' + r.m] = 1; });
    var L = d.rows.filter(function (r, i) { return r.fy && r.fy !== fy && !taken[i + 1]; }).map(function (r) { have[r.fy + ':' + r.m] = 1; var o = { f: r.fy, m: r.m, k: r.kind, v: F.map(function (k) { return k === 'ewf' ? two(r.ewf + (r.flag || 0)) : r[k] || 0; }) }; var t = typeOf(r); if (r.ddo || t || r.xc || r.xd) o.x = {}; if (r.xc) o.x.c = r.xc; if (r.xd) o.x.d = r.xd; if (r.ddo) o.x.ddo = r.ddo; if (t) o.x.t = t; return o; });
    L = L.concat((had || []).filter(function (o) { return o.f !== fy && !have[o.f + ':' + o.m]; })); var at = function (o) { return (parseInt(o.f, 10) * 12 + o.m) * 2 + (o.k === 'salary' ? 0 : 1); };
    return L.map(function (o, i) { return [o, i]; }).sort(function (a, b) { return at(a[0]) - at(b[0]) || a[1] - b[1]; }).map(function (x) { return x[0]; });
  }

  /* The bills of other years that can count in the tax of this year: arrears are taxed in the year in which they are paid.
     When the file has bills of this year, but no regular salary of another year, it is a file of this year: its older arrears were paid now (on).
     When it has the regular salary of that year too, the arrears of that year were most likely paid then: they are offered, but not ticked. */
  function older(d, fy) {
    var now = d.rows.filter(function (r) { return r.fy === fy; }), sal = d.rows.filter(function (r) { return r.kind === 'salary'; }), top = Math.max.apply(null, [0].concat((now.some(function (r) { return r.kind === 'salary'; }) ? sal.filter(function (r) { return r.fy === fy; }) : sal).map(function (r) { return r.basic; }))), full = {};
    sal.forEach(function (r) { if (r.basic >= top / 2) full[r.fy] = 1; }); var out = [];
    d.rows.forEach(function (r, i) { if (!r.fy || r.fy >= fy || (r.kind === 'salary' && full[r.fy])) return; var o = r.year * 12 + r.month - 1;
      out.push(Object.assign({}, r, { id: i + 1, fy: fy, m: null, o: o, kind: r.kind === 'salary' ? 'arr' : r.kind, per: r.per || [o, o], on: now.length > 0 && !full[r.fy], doubt: '' })); });
    return out.sort(function (a, b) { return a.o - b.o; });
  }

  // Bill rows of one year, one entry per month
  function bills(d, fy) {
    var b = {}; d.rows.forEach(function (r) { if (r.fy !== fy || r.kind !== 'salary') return; if (!b[r.m]) { b[r.m] = Object.assign({ n: 1 }, r); return; }
      Object.keys(r).forEach(function (k) { if (typeof r[k] === 'number' && ['m','month','year'].indexOf(k) < 0) b[r.m][k] = two(b[r.m][k] + r[k]); }); b[r.m].n++; }); return b;
  }

  function rise(b, R) { // the month where the basic rises by exactly one stage
    var ms = Object.keys(b).map(Number).sort(function (a, z) { return a - z; });
    for (var i = 1; i < ms.length; i++) { var x = b[ms[i - 1]].basic, y = b[ms[i]].basic; if (x !== y && E.stageMove(R, x, 1) === y) return ms[i]; } return null;
  }

  // ---------- the user's own changes
  var UNITS = [['adj',['arrCredit'],'DA adjustment'],['da',['daCash'],'DA arrears'],['arr',['arrPay','arrDa','arrHra','arrCps'],'Other arrears'],['fee',['feeConc'],'Children fee concession']];
  // Totals for the arrears boxes from the rows of a file
  function boxes(rows) {
    var a = { arrCredit: 0, daCash: 0, arrPay: 0, arrDa: 0, arrHra: 0, arrCps: 0, feeConc: 0 };
    rows.forEach(function (r) { if (r.kind === 'da') a.daCash += r.da; else if (r.kind === 'adj') a.arrCredit += r.da; else if (r.kind === 'fee') a.feeConc += r.gross; else if (r.kind === 'arr') { a.arrPay += r.basic + (r.pp || 0) + r.ir + r.ts + r.cca + r.phc + r.other + r.hm; a.arrDa += r.da; a.arrHra += r.hra; a.arrCps += r.cps + r.gpf; } });
    Object.keys(a).forEach(function (k) { a[k] = two(a[k]); }); return a;
  }
  function rowsIn(p) { return (p.ifmis || []).map(function (x) { var o = { kind: x.k, m: x.m }; F.forEach(function (k, i) { o[k] = x.v[i] || 0; }); return o; }); }
  // Month amounts that differ from what the last file gave
  function edits(p) {
    var out = [], a = p.ov || {}, b = p.ovFile || {};
    for (var m = 0; m < 12; m++) { var x = a[m] || {}, y = b[m] || {}; Object.keys(Object.assign({}, x, y)).forEach(function (k) { if (x[k] !== y[k]) out.push({ m: m, k: k, v: x[k] }); }); } return out;
  }

  /* Fills employee p for year fy. use = arrears rows to include, due = a coming increment month.
     keep = false: where the user's own amount and the file differ, take the file. Returns notes; notes.clash lists those places. */
  function apply(p, d, fy, use, due, keep) {
    keep = keep !== false; var R = Y[fy], b = bills(d, fy), ms = Object.keys(b).map(Number).sort(function (a, z) { return a - z; }), notes = [], clash = notes.clash = [];
    var mine = edits(p), gone = Object.keys(p.del || {}).filter(function (m) { return p.del[m]; }), was = rowsIn(p), wasBox = boxes(was), lastTax = was.filter(function (r) { return r.kind === 'salary'; }).slice(-1)[0], myTax = E.pos(p.tds) && E.pos(p.tds) !== (lastTax ? lastTax.tds : 0) ? p.tds : '';
    if (!p.name) p.name = d.name; if (!p.empId) p.empId = d.empId;
    if (ms.length) {
      var last = b[ms[ms.length - 1]], pct = function (a, base) { var x = base ? a / base * 100 : 0, r = Math.round(x * 100) / 100; return E.rnd(base * r / 100) === a ? r : +x.toFixed(6); };
      p.pension = last.gpf && !last.cps ? 'GPF' : 'CPS';
      var hp = pct(last.hra, last.basic); p.hraPct = R.hra.indexOf(hp) >= 0 ? String(hp) : p.hraPct; p.irPct = String(pct(last.ir, last.basic));
      p.del = {}; p.pp = S(last.pp); p.ts = S(last.ts); p.hm = S(last.hm); p.cca = S(last.cca); p.phc = S(last.phc); p.other = S(last.other); p.tsgliAmt = S(last.tsgli); p.gis = S(last.gis); p.ehs = S(last.ehs); if (p.pension === 'GPF') p.gpf = S(last.gpf);
      if (last.hasTax) p.tds = myTax || S(last.tds); if (last.hasTax && myTax && ms.filter(function (m) { return m < 11; }).length < 11) notes.push('Income tax for the estimated months up to January stays ' + money(E.pos(myTax)) + ' a month, as you typed it.');
      var inc = rise(b, R), up = inc === null ? -1 : inc;
      // entries of older kinds may not stay hidden behind the bills. They are moved to "before", not lost
      ['slDays','slMonth','aasMonth','proMonth'].forEach(function (k) { if (p[k]) { p.before = p.before || {}; p.before[k] = p[k]; } p[k] = ''; }); p.ov = {}; p.incMonth = due || '';
      var top = last.basic, L = last.m;
      if (up >= 0) p.incMonth = String(up);
      else if (p.incMonth !== '' && +p.incMonth > L && +p.incMonth <= R.anchor) { top = E.stageMove(R, top, 1); notes.push('Your increment in ' + R.months[+p.incMonth] + ' is added to the estimated months.'); }
      if (R.scale.indexOf(top) < 0) notes.push('The basic pay ' + top + ' is not in the RPS 2020 pay scale list, so the estimated months may be wrong. The app does not support RPS 2015 or UGC/AICTE pay scales.');
      p.basicJan = String(top); if (L === 11 && +p.incMonth === 11 && p.incMonth !== '') p.basicJan = String(E.stageMove(R, top, -1));
      // EWF, Flag Fund and Haritha Nidhi: use the months in the file. Without a Flag Fund column, the December amount is the Flag Fund
      var hit = function (k, dec) { return ms.filter(function (m) { return b[m][k] && (dec === undefined || (m === 9) === dec); })[0]; }, own = ms.some(function (m) { return b[m].flag; });
      var fund = function (amt, mon, k, dec) { var f = hit(k, dec); if (f !== undefined) { p[amt] = S(b[f][k]); p[mon] = String(f); } else if (b[+p[mon]]) p[amt] = ''; };
      fund('ewf', 'ewfM', 'ewf', own ? undefined : false); if (own) fund('flag', 'flagM', 'flag'); else fund('flag', 'flagM', 'ewf', true); fund('green', 'greenM', 'green');
      // whatever still differs from the bill is stored as an entry of that month
      ms.forEach(function (m) { var o = p.ov[m] || {}; if (b[m].basic !== E.salary(p).rows[m].basic) { o.basic = String(b[m].basic); p.ov[m] = o; } });
      var rows = E.salary(p).rows;
      ms.forEach(function (m) {
        var f = b[m], r = rows[m], o = p.ov[m] || {};
        [['da','daPct'],['hra','hraPct'],['ir','irPct']].forEach(function (k) { if (f[k[0]] !== r[k[0]]) o[k[1]] = String(pct(f[k[0]], f.basic)); });
        ['pp','ts','hm','cca','phc','other','tsgli','gis','ehs','pt','oded'].concat(p.pension === 'CPS' ? 'cps' : 'gpf', f.hasTax ? 'tds' : []).forEach(function (k) { if (f[k] !== r[k]) o[k] = String(f[k]); });
        if (p.pension === 'CPS' && f.gov) o.emp = String(f.gov);
        var fu = two(f.ewf + f.flag + f.green); if (fu !== r.funds) o.funds = String(fu);
        if (Object.keys(o).length) p.ov[m] = o;
        if (f.n > 1) notes.push(R.months[m] + ' has ' + f.n + ' salary bills. They were added together.');
      });
      p.ovFile = JSON.parse(JSON.stringify(p.ov)); rows = E.salary(p).rows;
      // The user's own month changes: always kept in months without a bill. In months with a bill the user decides
      mine.forEach(function (x) { var now = rows[x.m][x.k]; if (x.v !== undefined && x.v !== '' && E.pos(x.v) === now) return; if (x.v === undefined && !(p.ov[x.m] || {})[x.k]) return;
        if (b[x.m]) { clash.push({ m: x.m, k: x.k, mine: x.v === undefined || x.v === '' ? '' : E.pos(x.v), file: now }); if (!keep) return; }
        var o = p.ov[x.m] = p.ov[x.m] || {}; if (x.v === undefined) delete o[x.k]; else o[x.k] = x.v; if (!Object.keys(o).length) delete p.ov[x.m]; });
      gone.forEach(function (m) { if (b[m]) { clash.push({ m: +m, k: 'removed' }); if (!keep) return; } p.del[m] = 1; });
      var miss = R.months.filter(function (x, m) { return !b[m]; });
      if (miss.length) notes.push('Not in the file, so estimated: ' + miss.join(', ') + '. The salary of the ' + R.months[L] + ' bill is taken for later months.');
      if (d.kept && d.kept.length) notes.push('Kept from your earlier file: ' + d.kept.map(function (m) { return R.months[m]; }).join(', ') + '.');
    }
    // Arrears boxes. What the user typed stays when the file has nothing for that box. If both have amounts, the user decides
    var now = boxes(use), twice = false;
    UNITS.forEach(function (u) {
      var typed = u[1].some(function (k) { return E.pos(p[k]) !== wasBox[k]; }), file = u[1].some(function (k) { return now[k]; }), same = u[1].every(function (k) { return E.pos(p[k]) === now[k]; }), any = u[1].some(function (k) { return E.pos(p[k]); });
      if (typed && !same) {
        if (!file && any) { if (use.some(function (r) { return u[1].some(function (k) { return E.pos(p[k]) && E.pos(p[k]) === r.gross; }); })) twice = u[2]; return; }
        if (file) { var add = function (g) { return u[1].slice(0, u[0] === 'arr' ? 3 : 1).reduce(function (t, k) { return t + g(k); }, 0); }; clash.push({ k: u[2], mine: add(function (k) { return E.pos(p[k]); }), file: add(function (k) { return now[k]; }) }); if (keep) return; }
      }
      u[1].forEach(function (k) { p[k] = S(now[k]); });
    });
    var past = use.filter(function (r) { return r.o; }); if (past.length) notes.push(past.length + ' arrears bills of earlier months (' + E.monthName(Math.min.apply(null, past.map(function (r) { return r.o; }))) + ' to ' + E.monthName(Math.max.apply(null, past.map(function (r) { return r.o; }))) + '), ' + money(past.reduce(function (t, r) { return t + r.gross; }, 0)) + ', are counted in this tax year. If a bill was paid before April ' + R.y + ' or is in your last Form 16, tap "Choose the bills that count" and untick it.');
    if (twice) notes.push('You typed an amount under ' + twice + ' that is also in the file. If it is the same money, remove one of them under Salary.');
    // The rows themselves, for the IFMIS salary statement: salary bill first, then arrears, month by month
    var at = function (r) { return r.o ? r.o / 1e6 - 1 : r.m === null ? 99 : r.m; }, taken = d.rows.filter(function (r) { return r.fy === fy && (r.kind === 'salary' || use.indexOf(r) >= 0); }).sort(function (x, z) { return at(x) - at(z) || (z.kind === 'salary') - (x.kind === 'salary'); }), saved = ms.length ? [] : (p.ifmis || []).filter(function (x) { return x.k === 'salary'; });
    p.ifmis = saved.concat(taken.map(function (r) { var x = {}; if (r.gov) x.gov = r.gov; if (r.flag) x.flag = r.flag; if (!r.hasTax) x.noTax = 1; if (r.per) x.per = r.per; if (r.paid) x.paid = r.paid; if (r.ddo) x.ddo = r.ddo; if (r.xc) x.c = r.xc; if (r.xd) x.d = r.xd; if (r.o) x.o = r.o; var ty = r.typed || typeOf(r); if (ty) x.t = ty; return { m: r.m, k: r.kind, v: F.map(function (f) { return f === 'ewf' ? two(r.ewf + r.flag) : r[f] || 0; }), x: x }; }));
    // Tax and other cuts in the arrears bills, and the government CPS of the file
    var seen = {}, gov = { arrCredit: [0, 0], arr: [0, 0] }; p.arrMore = [];
    p.ifmis.forEach(function (x) { if (x.k === 'salary') return; var v = x.v, k = x.k + ':' + (x.x && x.x.o ? 'o' + x.x.o : x.m) + ':' + v[8]; seen[k] = (seen[k] || 0) + 1; var g = x.k === 'adj' ? gov.arrCredit : gov.arr; if (x.k === 'adj' || x.k === 'arr') { g[0] += v[13]; g[1] += x.x && x.x.gov || 0; }
      var o = { key: k + ':' + seen[k], m: x.m, tsgli: v[9], gis: v[10], pt: v[11], funds: two(v[12] + v[15]), ehs: v[16], tds: v[17], oded: v[20] }; if (o.tsgli + o.gis + o.pt + o.funds + o.ehs + o.tds + o.oded) p.arrMore.push(o); });
    p.arrGov = gov; p.copied = '';
    if (ms.length && !d.hasTax) notes.push('The file has no income tax column. If tax was cut from your salary, enter it under Savings.');
    return notes;
  }

  /* Compares the app with the file after the import: every month, then the arrears */
  function check(p, d, fy, use) {
    var R = Y[fy], s = E.salary(p), b = bills(d, fy), out = { months: [], bad: [], missing: [], file: { gross: 0, net: 0 }, app: { gross: 0, net: 0 }, arrears: 0 };
    function put(label, f, a) { out.file.gross += f.gross; out.file.net += f.net; out.app.gross += a.gross; out.app.net += a.net; if (Math.abs(f.gross - a.gross) > .5 || Math.abs(f.net - a.net) > .5) out.bad.push({ label: label, file: { gross: f.gross, net: f.net }, app: { gross: a.gross, net: a.net } }); }
    R.months.forEach(function (x, m) { if (!b[m]) return void out.missing.push(x); out.months.push(x); put(x, b[m], s.rows[m]); });
    var sum = function (l) { return l.reduce(function (t, r) { return { gross: two(t.gross + r.gross), net: two(t.net + r.net) }; }, { gross: 0, net: 0 }); }, f = sum(use), inFile = { more: 1 }; UNITS.forEach(function (u) { if (use.some(function (r) { return r.kind === u[0]; })) inFile[{ adj: 'arrCredit', da: 'daCash', arr: 'arr', fee: 'feeConc' }[u[0]]] = 1; }); var a = sum(s.extras.filter(function (r) { return inFile[r.src]; }));
    out.arrears = f.gross; if (f.gross || a.gross) put('Arrears', f, a); return out;
  }
  return { parse: parse, merge: merge, others: others, bills: bills, rise: rise, apply: apply, check: check, CHOICES: CHOICES, money: money };
})();
if (typeof module !== 'undefined') module.exports = Payslip;
