(function () {
  var E = Engine, F = Forms, esc = F.esc, KEY = 'tgtax2026', R;
  var $ = function (s, r) { return (r || document).querySelector(s); }, all = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var A = window.Android, tab = 'details', DB = null, p, c, doc = null, wide = false;
  var lastImport = null; // the employee's entries just before the last payslip file
  // Undo for the Salary screen: the month edits and removed months before each change, newest last
  var undo = [];
  function mark() { undo.push(JSON.stringify([p.ov, p.del || {}])); if (undo.length > 30) undo.shift(); }
  function snack(t, back) { var s = $('#snack'); clearTimeout(snack.t); s.hidden = !t; if (!t) return; s.innerHTML = '<span>' + esc(t) + '</span>' + (back ? '<button type="button" data-undo="1">Undo</button>' : ''); snack.t = setTimeout(function () { s.hidden = true; }, back ? 7000 : 3000); }
  function undoLast() { var s = undo.pop(); if (!s) return; s = JSON.parse(s); p.ov = s[0]; p.del = s[1]; refresh(); snack('The last change is undone'); }
  function rs(v) { v = Math.round(v); return (v < 0 ? '-' : '') + '₹' + Math.abs(v).toLocaleString('en-IN'); }
  var COLOR = { details: '#1f56d8', salary: '#0a7a4f', savings: '#bd4408', tax: '#6d2bd1', forms: '#c0156a' };

  // ---------- storage. Each employee: c = details used in every year, y = entries of each year
  var SHARED = ['upPdf','name','empId','desig','school','tsgli','pension','pran','pan','dis','mobile','email','dob','addr','pin','ddoName','ddoDesig','tan','ddoOffice','ddoAddr','ddoPin','ddoEmail','ddoPhone','ddoPan','ddoCode','payScale','auto','hist','upPdfAt','ddoChk','doneAt'], DDO = ['ddoName','ddoDesig','tan','ddoOffice','ddoAddr','ddoPin','ddoEmail','ddoPhone','ddoPan','ddoCode']; // auto = what a payslip PDF filled. A value that differs from it was typed by the user
  // Not used any more since December 2026. load() clears these from the saved data, and nothing else
  var GONE = ['ddoPlace','ddoDate'];
  function yl(fy) { return YEARS[fy].act === 1961 ? 'FY ' + fy + ' (AY ' + YEARS[fy].ay + ')' : 'Tax Year ' + fy; }
  function ys(fy) { return (YEARS[fy].act === 1961 ? 'FY ' : 'Tax Year ') + fy; }
  function split(o, fy) { var r = { c: {}, y: {} }, y = {}; Object.keys(o).forEach(function (k) { (SHARED.indexOf(k) >= 0 ? r.c : y)[k] = o[k]; }); r.y[fy] = y; return r; }
  function load() {
    var t = null; try { t = A ? A.load(KEY) : localStorage.getItem(KEY); } catch (x) {} DB = null; try { DB = JSON.parse(t); } catch (x) {}
    if (!DB || !DB.list || !DB.list.length) DB = { v: 2, cur: 0, fy: E.LAST, list: [{ c: {}, y: {} }] };
    var cut = false; DB.list.forEach(function (n) { [n.c || {}].concat(Object.keys(n.y || {}).map(function (k) { return n.y[k] || {}; })).forEach(function (o) { GONE.forEach(function (k) { if (k in o) { delete o[k]; cut = true; } }); }); });
    if (oneScale()) cut = true;
    if (!DB.list[DB.cur]) DB.cur = 0; use(DB.cur, E.LAST); // the app always opens in the current year
    if (cut) save();
  }
  /* Every employee has one pay scale, written in one way. Where two different ones are saved, the one typed by the user stays, and the user is told once. */
  var twoScales = [];
  function oneScale() {
    var cut = false, old = !DB.ps; DB.ps = 1; twoScales = [];
    DB.list.forEach(function (n) {
      var c = n.c = n.c || {}, paid = Files.scale((c.auto || {}).payScale), L = []; n.y = n.y || {};
      [c].concat(Object.keys(n.y).map(function (k) { return n.y[k] || {}; })).forEach(function (o) { ['payScale','scale'].forEach(function (k) { if (!(k in o)) return; var v = Files.scale(o[k]); if (v && L.indexOf(v) < 0) L.push(v); if (o !== c || k === 'scale') { delete o[k]; cut = true; } }); });
      var v = L.filter(function (x) { return x !== paid; })[0] || L[0] || '', not = L.concat(paid && L.length && L.indexOf(paid) < 0 ? paid : []).filter(function (x) { return x !== v; });
      if (not.length && (old || L.length > 1)) twoScales.push([c.name || 'New employee', v, not.join(', ')]);
      if (paid && c.auto.payScale !== paid) { c.auto.payScale = paid; cut = true; } if (v !== (c.payScale || '')) { c.payScale = v; cut = true; }
    }); return cut;
  }
  function tellScales() { if (twoScales.length) sheet('<h2>Pay scale</h2><p>Two different pay scales were saved. The one that you typed is kept.</p><ul>' + twoScales.map(function (x) { return '<li>' + esc(x[0]) + ': kept <b>' + esc(x[1]) + '</b>, not used ' + esc(x[2]) + '</li>'; }).join('') + '</ul><p class="help">You can change it under Details, Job.</p><button type="button" class="btn" data-close>Close</button>'); twoScales = []; }
  var later = 0, texts = [];
  function whole() { var o = {}, k; for (k in DB) if (k !== 'list') o[k] = DB[k]; return JSON.stringify(o).slice(0, -1) + ',"list":[' + DB.list.map(function (n, i) { if (i === DB.cur || !texts[i] || texts[i][0] !== n) texts[i] = [n, JSON.stringify(n)]; return texts[i][1]; }).join(',') + ']}'; }
  function saveSoon() { if (!DB || DB.list.length < 9) return save(); clearTimeout(later); later = setTimeout(save, 400); }
  ['pagehide','blur'].forEach(function (x) { window.addEventListener(x, function () { if (later) save(); }); }); document.addEventListener('visibilitychange', function () { if (later) save(); });
  function save() { if (!DB || !p) return; var s = split(p, DB.fy), n = DB.list[DB.cur]; n.c = s.c; n.y[DB.fy] = s.y[DB.fy]; clearTimeout(later); later = 0; var t = whole(); try { if (A) A.save(KEY, t); else localStorage.setItem(KEY, t); } catch (x) { snack('Not saved. The storage of this browser is full or switched off.'); } }
  function carry(n, fy) { // a new year keeps only the age group and house owner of the other year; salary comes from the file
    var from = Object.keys(n.y).filter(function (k) { return k !== fy; }).pop(), o = {}; if (from) ['age','owner','ownerAddr','ownerPan','ownerUid','ownerRel'].forEach(function (k) { if (n.y[from][k] !== undefined) o[k] = n.y[from][k]; }); return o;
  }
  function use(i, fy) { texts = []; undo = []; lastImport = null; filled = null; pdfBad = ''; snack(''); DB.cur = i; DB.fy = fy; var n = DB.list[i]; var bl = E.blank(fy), own = n.y[fy] || {};
    p = Object.assign({}, bl, n.c, own);
    if (!own.basicJan) { var cr = carry(n, fy); Object.keys(cr).forEach(function (k) { if (own[k] === undefined || own[k] === bl[k]) p[k] = cr[k]; }); } // fill only what was left blank
    p.fy = fy; R = YEARS[fy]; F.use(p); c = E.compute(p); }

  // ---------- field helpers
  function inp(k, label, o) { o = o || {}; var num = o.num !== false;
    return '<label class="' + (o.w ? 'w' : '') + '"><span>' + label + '</span><input data-k="' + k + '" value="' + esc(p[k]) + '" autocomplete="off" ' + (o.digits ? 'inputmode="numeric" maxlength="' + o.digits + '"' : num ? 'inputmode="decimal"' : 'type="' + (o.type || 'text') + '" maxlength="' + (o.max || 120) + '"' + (o.type === 'date' ? ' min="1900-01-01" max="' + new Date().toISOString().slice(0, 10) + '"' : '')) + (o.up ? ' data-up autocapitalize="characters"' : '') + '>' + (o.hint ? '<small class="hn">' + o.hint + '</small>' : '') + '</label>'; }
  function txt(k, l, o) { return inp(k, l, Object.assign({ num: false }, o)); }
  function sel(k, label, opts, w) { return '<label class="' + (w ? 'w' : '') + '"><span>' + label + '</span><select data-k="' + k + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(p[k]) === String(o[0]) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>'; }
  function MON() { return R.months.map(function (m, i) { return [i, m]; }); } function MON0() { return [['', 'None']].concat(MON()); }
  function chk(k, l) { return '<label class="check w"><input type="checkbox" data-k="' + k + '"' + (p[k] ? ' checked' : '') + '>' + l + '</label>'; }
  function card(k, t, b) { return '<section class="card k' + k + '"><h2>' + t + '</h2>' + b + '</section>'; }
  function fold(k, t, b, open) { return '<details class="card k' + k + '"' + (open ? ' open' : '') + '><summary>' + t + '</summary>' + b + '</details>'; }
  function g(s) { return '<div class="grid">' + s + '</div>'; } function cols(s) { return '<div class="cols">' + s + '</div>'; }

  var SEP = 'Paid separately? Choose the month before the payment month.';
  function arrearsCard() {
    function block(n, t, b, id) { return '<div class="ab k' + n + '"><h3>' + t + '</h3>' + b + '<p class="help" id="' + id + '"></p></div>'; }
    return '<section class="card k3"><h2>Arrears</h2><p class="lead">Enter the total for the year, March ' + R.y + ' to February ' + (R.y + 1) + '.</p><div class="abs">' +
      block(2, 'DA adjustment', inp('arrCredit','Amount adjusted to ' + pn()), 'aAdj') +
      block(1, 'DA arrears', inp('daCash','Amount received in cash'), 'aDa') +
      block(4, 'Other arrears', '<div class="four">' + inp('arrPay','Basic pay') + inp('arrDa','DA') + inp('arrHra','HRA') + inp('arrCps', pn()) + '</div>', 'aArr') +
      block(5, 'Other deduction', '<div class="four">' + inp('odAmt','Amount') + txt('odName','What it is for') + '</div>', 'aOd') + '</div>' + (R.act === 2025 ? '<div class="ab k6" style="margin-top:14px"><h3>Arrears by salary month</h3><p class="help" style="margin:0 0 10px">' + SEP + '<br>Do not enter an amount that is already in the boxes above.<br>' + (p.pension === 'GPF' ? 'DA arrears credited to GPF: enter the same amount in both boxes.' : 'Monthly instalment paid in cash: enter only the total amount.<br>Part credited to PRAN: enter the same amount as total and as employee CPS, then the government CPS.<br>Both in one bill: total amount = cash part + employee CPS part.') + '</p><div id="larr"></div><button class="btn" type="button" data-add="arr">Add arrears</button><p class="err" id="arrErr"></p></div><div id="drawn"></div>' : '') + '<div class="big atot"><span>Total arrears</span><span id="aTot"></span></div><div id="oldYr" hidden>' + (R.act === 2025 ? sel('arrOld', 'Do these arrears include months before March ' + R.y + '?', [['','Not sure'],['N','No'],['Y','Yes']]) + '<p class="help" id="oldHelp"></p>' : '') + '</div><div id="arrNote"></div></section>';
  }
  function monthPick(attr, v) { return '<select ' + attr + '><option value="">Choose month</option>' + R.months.map(function (m, i) { return '<option value="' + i + '"' + (String(v) === String(i) ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select>'; }
  /* HRA only: the part of an arrears amount that belongs to the rented months of this tax year. The box is there only when rent is entered. */
  var ASKHRA = 'Ask your DDO how much of these arrears belongs to this year. It can change your HRA exemption.';
  function hraBox(attr, key, v) { var a = +p.rentFrom, b = +p.rentTo; if (!E.hraParts(p).some(function (x) { return x.key === key; }) && !/^typed/.test(key) || !E.pos(p.rent) || a > b) return '';
    return '<label style="margin-top:10px"><span>Part of this amount for salary months ' + R.months[a] + ' to ' + R.months[b] + (a > 0 || b < 11 ? ', the rented months' : '') + ' (optional)</span><input ' + attr + ' value="' + esc(v === undefined ? '' : v) + '" inputmode="decimal" autocomplete="off"></label><p class="help" data-hm="' + esc(key) + '" style="margin:0 0 10px"></p>'; }
  function hraSay() { var L = E.hraParts(p); all('[data-hm]').forEach(function (h) {
    var x = L.filter(function (o) { return o.key === h.getAttribute('data-hm'); })[0], R1 = R.months[+p.rentFrom] + ' to ' + R.months[+p.rentTo], mon = function (n) { return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][n % 12] + ' ' + Math.floor(n / 12); }, per = x && x.per ? mon(x.per[0]) + ' to ' + mon(x.per[1]) : '';
    h.className = x && (x.st === 'over' || x.st === 'months') ? 'err' : 'help';
    h.textContent = !x ? '' : x.st === 'own' ? 'Counted in the HRA calculation: ' + rs(x.amt) + '. Only DA counts here, with the part that went to ' + pn() + ', but not the government share.' : x.st === 'over' ? 'This cannot be more than ' + rs(x.max) + ', the DA in these arrears. Until it is corrected, 0 is counted.' : x.st === 'months' ? 'The rented months were changed. Type the amount again for ' + R1 + '. Until then, 0 is counted.' : x.st === 'file' ? 'Taken from your file, which says ' + per + ': ' + rs(x.amt) + '. Type another amount if this is wrong.' : x.st === 'none' ? 'Your file says ' + per + '. These are not rented months of this year, so 0 is counted.' : ASKHRA; }); }
  function arrList() {
    return (p.arr || []).map(function (x, i) {
      function f(k, l, num) { return '<label><span>' + l + '</span><input data-l="arr" data-i="' + i + '" data-f="' + k + '" value="' + esc(x[k]) + '" autocomplete="off" ' + (num ? 'inputmode="decimal"' : 'maxlength="60"') + '></label>'; }
      return '<div class="arr"><div class="four">' + f('d', 'Description') + f('amt', p.pension === 'GPF' ? 'Total amount (cash + ZP GPF)' : 'Total amount (cash + employee CPS)', 1) + '<label><span>Salary month (required)</span>' + monthPick('data-l="arr" data-i="' + i + '" data-f="m"', x.m) + '</label>' + f('cps', p.pension === 'GPF' ? 'GPF part' : 'Employee CPS part', 1) + (p.pension === 'GPF' ? '' : f('gov', 'Government CPS part', 1)) + '</div><p class="help" data-cash="' + i + '"></p>' + hraBox('data-l="arr" data-i="' + i + '" data-f="hd"', 'typed' + i, x.hd) + '<button type="button" class="rm" data-del="arr" data-i="' + i + '">Remove</button></div>'; }).join('');
  }
  // Where the month of an amount comes from. A month of the file that is not a payment date is only a suggestion
  function PAY(m) { return m < 11 ? R.months[m + 1] : 'Mar ' + (R.y + 1); }
  function monthSay(d) {
    var guess = d.auto && (d.dated === null || d.dated === undefined) && !d.paid;
    var pay = d.paid ? ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.paid % 12] + ' ' + Math.floor(d.paid / 12) : '';
    if (d.ask || guess) return pay ? 'Your file says it was paid in ' + pay + ', which is not in this tax year. Please check, and choose the month.' : d.m === null ? 'Choose the month.' : d.o ? 'Your file has no payment date. ' + R.months[d.m] + ' (paid in ' + PAY(d.m) + ') is taken. Change it if you know the payment date.' : 'Your file has no payment date. Its month is ' + R.months[d.m] + ' is taken. Change it if it was paid with another month.';
    return d.auto ? 'Your file says it was paid in ' + pay + '. Change the month if this is wrong.' : 'Confirmed by you.' + (d.dated !== null && d.dated !== undefined && d.dated !== d.m ? ' Your file says it was paid in ' + pay + '.' : '');
  }
  /* Salary month for the amounts in the other boxes and in the payslip file. It is filled only from the file. */
  function drawnOut() {
    var box = $('#drawn'); if (!box) return; var D = E.drawn(p), L = D.filter(function (d) { return !d.typed; }), sig = JSON.stringify(L.map(function (d) { return [d.key, d.label, d.amt, d.auto, d.da, d.ask]; }).concat(E.pos(p.rent) ? E.hraKey(p) : ''));
    $('#arrErr').textContent = D.some(function (d) { return d.typed && d.m === null; }) ? 'Choose the salary month for each amount. Form 130 needs it.' : D.some(function (d) { return d.typed && L.some(function (o) { return o.amt === d.amt; }); }) ? 'The same amount is also in the boxes above or in the E-BILL file. If it is the same money, remove one, or it is counted twice.' : '';
    // the cash part is worked out, so that a wrong total is seen at once
    all('[data-cash]').forEach(function (h) { var x = p.arr[+h.getAttribute('data-cash')], a = E.pos(x.amt), own = E.pos(x.cps); h.className = own > a ? 'err' : 'help'; h.textContent = own > a ? 'The total amount must include the employee part. Enter cash + employee part.' : a ? 'Cash part: ' + rs(a - own) + '.' : ''; });
    if (box.sig === sig) return hraSay(); box.sig = sig;
    var many = L.length > 3 && !L.some(function (d) { return d.ask; }) && !E.hraParts(p).some(function (x) { return x.st === 'ask' || x.st === 'months' || x.st === 'over'; });
    box.innerHTML = L.length ? '<div class="ab k7" style="margin-top:14px"><h3>Salary month</h3><p class="help" style="margin:0 0 10px">The salary month with which each amount was paid. Salary is paid in the next month, and Form 130 shows each amount in the quarter in which it was paid.<br>' + SEP + '</p>' + (L.filter(function (d) { return d.ask && d.m !== null; }).length > 1 ? '<button type="button" class="btn solid" data-cfall="1" style="margin-bottom:14px">Confirm all the months below</button>' : '') + (many ? '<p class="help">The app has filled all ' + L.length + ' months. You need not do anything.</p><details><summary class="btn" style="display:flex;align-items:center;margin:10px 0 14px">See or change the months</summary>' : '') + L.map(function (d) { return '<label style="margin-bottom:10px"><span>' + esc(d.label) + ', ' + rs(d.amt) + '</span>' + monthPick('data-dr="' + esc(d.key) + '"', d.m === null ? '' : d.m) + '<small class="hn' + (d.ask ? ' edited' : '') + '">' + monthSay(d) + '</small></label>' + (d.ask && d.m !== null ? '<button type="button" class="btn" data-cf="' + esc(d.key) + '" style="margin-bottom:10px">Confirm ' + R.months[d.m] + '</button>' : '') + hraBox('data-hd="' + esc(d.key) + '"', d.key, ((p.hraDa || {})[d.key] || {}).v); }).join('') + (many ? '</details>' : '') + '</div>' : '';
    hraSay();
  }
  function arrearsOut() {
    if (!$('#aTot')) return; drawnOut(); var P = E.pos, own = (p.arr || []).reduce(function (t, x) { return t + E.pos(x.amt); }, 0), a = P(p.arrCredit), d = P(p.daCash), o = P(p.arrPay) + P(p.arrDa) + P(p.arrHra), f = P(p.arrCps), x = P(p.odAmt);
    $('#aAdj').textContent = a ? rs(a) + ' added to DA and ' + rs(a) + ' deducted under ' + pn() + '.' : 'The entire amount is deducted under ' + pn() + '.';
    $('#aDa').textContent = d ? rs(d) + ' added to DA.' : '';
    $('#aArr').textContent = o ? 'Arrears ' + rs(o) + (f ? ', ' + pn() + ' deducted ' + rs(f) : '') + '.' : f ? 'Enter basic pay, DA or HRA also.' : '';
    $('#aOd').textContent = x ? rs(x) + ' cut from net salary. It does not reduce tax.' : 'Cut from net salary only. It does not reduce tax.';
    $('#aTot').textContent = rs(a + d + o + own);
    $('#oldYr').hidden = !E.hasArrears(p); if ($('#oldHelp')) $('#oldHelp').textContent = p.arrOld ? '' : E.oldArrears(p) ? 'Your E-BILL file says Yes.' : 'With Yes, a note about tax relief is shown here and in Annexure-II.';
    $('#arrNote').innerHTML = (R.arrNote && E.oldArrears(p) ? '<div class="note">' + R.arrNote + '</div>' : '') + over();
  }

  function over() { return R.overNote && E.overByArrears(p, c) ? '<div class="note"><b>' + R.overNote + '</b></div>' : ''; }

  var ADDR = 'Example: House no., street, village or town, district, state';
  // Lender of a home loan. The box is there only when interest is entered
  function lender(k, t) { return '<div class="ab k2" id="' + k + '" style="margin-top:14px" hidden><h3>' + t + '</h3><div class="grid">' + txt(k + 'Name','Name of the lender',{w:1}) + txt(k + 'Addr','Address of the lender',{w:1,max:250}) + sel(k + 'Kind','The lender is',[['a','Bank or financial institution'],['b','Employer'],['c','Other']]) + txt(k + 'Pan','PAN of the lender',{up:1}) + '</div><p class="err" id="' + k + 'Err"></p></div>'; }
  // ---------- Details: groups of rounded boxes, with the label on top and the value below
  var PHC = [['none','N/A'],['40','40% or more'],['80','80% or more']];
  // The phone's large text setting. The WebView itself stays at 100%, because the forms are laid out in it
  document.documentElement.style.setProperty('--z', Math.min(2, Math.max(1, A && A.textScale ? +A.textScale() || 1 : 1)));
  function pn() { return p.pension === 'GPF' ? 'ZP GPF' : p.pension; }
  function penNo(s) { return s === 'GPF' ? 'ZP GPF No' : 'CPS No'; }
  function svg(b, c) { return '<svg class="' + c + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + b + '</svg>'; }
  function gcard(color, icon, title, right, body) { return '<section class="gc" style="--g:' + color + '" data-grp><header class="gh">' + svg(icon, 'gi') + '<h2>' + title + '</h2>' + right + '</header>' + body + '</section>'; }
  function group(color, icon, title, boxes) { return gcard(color, icon, title, '<span class="cnt"></span>', '<div class="fg">' + boxes.join('') + '</div>'); }
  var MARK = { no: '<circle cx="12" cy="12" r="9.5" fill="none" stroke="#c26a6a" stroke-width="2" stroke-dasharray="4 3.46"/>', ok: '<circle cx="12" cy="12" r="11" fill="#12805a"/><path d="M7 12.4l3.4 3.4L17.2 9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>', bad: '<circle cx="12" cy="12" r="11" fill="#a33030"/><path d="M12 6.5v7M12 17.2v.1" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>' };
  /* One box. Every typed box is a textarea, so that a long value goes to the next line and is never cut off.
     w = full width, hint and help = shown only while the box is open or needs correction, note = always shown, msg = what is wrong */
  function box(k, label, o) {
    o = o || {}; var id = 'd-' + k, at = ' id="' + id + '" data-k="' + k + '" aria-describedby="' + id + '-st' + (o.msg ? ' ' + o.msg : '') + (o.note ? ' ' + id + '-nt' : '') + '" autocomplete="off"';
    var h = o.opts ? '<select' + at + '>' + o.opts.map(function (x) { return '<option value="' + x[0] + '"' + (String(p[k]) === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>' :
      o.date ? '<input type="date"' + at + ' value="' + esc(p[k]) + '" min="1900-01-01" max="' + new Date().toISOString().slice(0, 10) + '">' :
      '<textarea rows="1" enterkeyhint="next" spellcheck="false"' + at + ' maxlength="' + (o.digits || o.max || 120) + '"' + (o.digits ? ' inputmode="numeric"' : o.mail ? ' inputmode="email" autocapitalize="none"' : '') + (o.up ? ' data-up autocapitalize="characters"' : '') + '>' + esc(p[k]) + '</textarea>';
    return '<div class="fd' + (o.w ? ' w' : '') + '" data-box="' + k + '"><label for="' + id + '">' + label + '</label><div class="vl">' + h + '<span class="st" id="' + id + '-st"></span></div>' + svg('', 'mk') + (o.msg ? '<p class="err" id="' + o.msg + '"></p>' : '') + (o.hint ? '<small class="hn">' + o.hint + '</small>' : '') + (o.note ? '<small class="hn on" id="' + id + '-nt">' + o.note + '</small>' : '') + (o.help ? '<p class="help" id="' + o.help + '"></p>' : '') + '</div>';
  }
  var PINCODE = /^[1-9]\d{5}$/, VALID = { pan: E.PAN, tan: E.TAN, pin: PINCODE, ddoPin: PINCODE, mobile: /^[6-9]\d{9}$/, email: E.MAIL, ddoEmail: E.MAIL, ddoPhone: E.TEL, ddoPan: E.PAN };
  // 'no' = blank, 'bad' = something is wrong, 'ok' = filled, 'free' = blank and not needed, shown and counted like 'ok'. PHC is never blank: without a setting it says N/A
  function boxState(k) { var v = String(p[k] === undefined || p[k] === null ? '' : p[k]).trim(); return !v ? (k === 'ddoPan' || k === 'dob' || (c.regime === 'new' && /^(addr|pin|mobile|email)$/.test(k)) ? 'free' : 'no') : p.ddoChk && k !== 'ddoCode' && DDO.indexOf(k) >= 0 ? 'chk' : k === 'dob' ? (E.born(p) ? 'ok' : 'bad') : VALID[k] && !VALID[k].test(v) ? 'bad' : 'ok'; }
  // Colours, marks and counts. The mark is drawn again only when the state changes
  function paint() {
    var L = all('[data-box]'); if (!L.length) return; var full = 0;
    L.forEach(function (d) {
      var k = d.getAttribute('data-box'), s = boxState(k), e = $('[data-k]', d); if (s === 'ok' || s === 'free') full++;
      if (d.getAttribute('data-s') !== s) { d.setAttribute('data-s', s); ['no','bad','ok','chk'].forEach(function (x) { d.classList.toggle(x, x === (s === 'free' ? 'ok' : s)); }); $('.mk', d).innerHTML = MARK[s === 'free' ? 'ok' : s === 'chk' ? 'bad' : s]; $('.st', d).textContent = s === 'no' ? 'Tap to fill' : s === 'free' ? (k === 'dob' ? 'Only for 60+' : 'Not needed') : ''; if (s === 'bad') e.setAttribute('aria-invalid', 'true'); else e.removeAttribute('aria-invalid'); }
      d.classList.toggle('fix', all('.err').some(function (m) { return d.contains(m) && m.textContent; }));
    });
    all('[data-grp]').forEach(function (g) { var n = $('.cnt', g), b = all('[data-box]', g), y = b.filter(function (d) { return /^(ok|free)$/.test(d.getAttribute('data-s')); }).length; if (n && b.length) { n.textContent = y + ' of ' + b.length; n.classList.toggle('all', y === b.length); } });
    if ($('#ddoSay')) { var due = !!p.ddoChk && DDO.some(function (k) { return k !== 'ddoCode' && String(p[k] || '').trim(); }); $('#ddoSay').hidden = $('#ddoGo').hidden = !due; }
    $('#allCnt').textContent = full + ' of ' + L.length + ' filled'; $('#prog').setAttribute('aria-valuenow', full); $('#prog i').style.width = 100 * full / L.length + '%';
    if ($('#fromPdf')) $('#fromPdf').textContent = 'Filled from your payslip. Please check' + (full < L.length ? ', then fill the red boxes.' : ' the details.');
  }
  // Makes the boxes as high as their text
  function grow(one) { var m = $('#main'), y = m.scrollTop; (one ? [one] : all('.dz textarea')).forEach(function (t) { t.style.height = 'auto'; if (t.scrollHeight) t.style.height = t.scrollHeight + 'px'; }); m.scrollTop = y; }
  // Moves the open box into the part of the screen that the keyboard leaves free
  function seeBox() {
    var e = document.activeElement, m = $('#main'); if (!e || !m.contains(e) || !/^(TEXTAREA|INPUT|SELECT)$/.test(e.tagName)) return;
    var r = (e.closest('.fd') || e.closest('label') || e).getBoundingClientRect(), v = m.getBoundingClientRect(), up = r.top - v.top - 8, down = r.bottom - v.bottom + 8;
    if (r.height > v.height - 16) { r = e.getBoundingClientRect(); if (e.selectionStart === e.value.length) m.scrollTop += r.bottom - v.bottom + 8; else m.scrollTop += up; } // higher than the free part: the end of the text, where the user types
    else if (down > 0) m.scrollTop += down; else if (up < 0) m.scrollTop += up;
  }
  // While the keyboard is open, the tabs, the tax bar and the year make room for the box
  var tall = {};
  function keys() {
    var e = document.activeElement, w = innerWidth, h = innerHeight, typing = e && /^(TEXTAREA|INPUT)$/.test(e.tagName) && !/^(checkbox|radio|date)$/.test(e.type); tall[w] = Math.max(tall[w] || 0, h);
    document.body.classList.toggle('kb', !!typing && h < tall[w] - 120);
  }
  // ---------- screens
  var T = {
    details: function () {
      var y25 = R.act === 2025, M = YEARS[E.LAST].months, csv = !!(DB.fy === E.LAST ? p.upCsv : (DB.list[DB.cur].y[E.LAST] || {}).upCsv);
      return '<div class="dz"><section class="gc hero"><h1>Employee details</h1><p id="allCnt"></p><div class="prog" id="prog" role="progressbar" aria-label="Details filled" aria-valuemin="0" aria-valuemax="24"><i></i></div>' + (p.upPdf ? '<p class="fromPdf"><span id="fromPdf"></span> <small>' + esc(p.upPdf) + '</small></p>' : '') + '<button type="button" class="btn chkgo" id="ddoGo" data-ddogo="1" hidden>Check the DDO details</button><div id="pdfUp"><button type="button" class="btn ' + (p.upPdf ? 'done' : 'solid') + '" data-pick="1">' + (p.upPdf ? '\u2713 Uploaded' : 'Upload payslip PDF') + '</button>' + (p.upPdf ? stamp(p.upPdfAt) + '<p class="tip">Tap to upload a newer file.</p>' : '') + (pdfBad ? '<p class="err">The last PDF was not used. ' + esc(pdfBad) + '</p>' + (pdfOld ? UPDATE : '') : '') + '</div></section>' + cols(
        gcard('#0a7a4f', '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M4 9h16M4 15h16M11 9v12"/>', 'E-BILL PARTICULARS', '', '<div id="csv">' + (csv ? '' : '<p class="tip">All years and months of the file go into the IFMIS salary statement. Income tax takes ' + M[0] + ' to ' + M[11] + '.</p>') + '<button type="button" class="btn ' + (csv ? 'done' : 'solid') + '" data-pick="1">' + (csv ? '\u2713 Uploaded' : 'Upload E-BILL CSV or Excel') + '</button>' + (csv ? stamp(csvAt()) + '<p class="tip">Tap to upload a newer file.</p>' + (filled ? '<button type="button" class="seen" data-seen="1">See or change what was filled</button>' : p.src && DB.fy === E.LAST ? '<button type="button" class="seen" data-again="1">Choose the bills that count</button>' : '') : '') + '</div><p class="tip"><b>Pay scales:</b> ' + R.payScale + '</p>') +
        group('#1f56d8', '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c0-4 3.3-6.5 7.5-6.5s7.5 2.5 7.5 6.5"/>', 'Personal', [box('name','Name',{w:1}), box('dob','Date of birth',{date:1,msg:'dobErr',help:'ageHelp'}), box('dis','PHC',{opts:PHC})]) +
        group('#bd4408', '<rect x="3" y="7.500" width="18" height="12.500" rx="2.500"/><path d="M8.500 7.500V6A2 2 0 0 1 10.500 4h3a2 2 0 0 1 2 2v1.500M3 13h18"/>', 'Job', [box('empId','Emp ID',{digits:12}), box('payScale','Pay scale',{max:200}), box('desig','Designation',{w:1}), box('school','School',{w:1})]) +
        group('#6d2bd1', '<rect x="2.500" y="5" width="19" height="14" rx="2.500"/><circle cx="8.500" cy="11" r="2"/><path d="M5.500 16c.3-1.500 1.500-2.300 3-2.300s2.700.8 3 2.300M14.500 10h4M14.500 14h4"/>', 'ID numbers', [box('pan','PAN No',{up:1,max:10,msg:'panErr'}), box('ddoCode','DDO code',{digits:15}), box('pran', penNo(p.pension),{up:1,max:40}), box('tsgli','TSGLI No',{up:1,max:40})]) +
        group('#c0156a', '<path d="M12 21.500s7-6.200 7-11.500a7 7 0 0 0-14 0c0 5.300 7 11.500 7 11.500z"/><circle cx="12" cy="10" r="2.500"/>', 'Address and contact', [box('addr','Full address',{w:1,max:250,hint:ADDR,msg:'addrWarn'}), box('pin','PIN code',{digits:6,msg:'pinErr'}), box('mobile','Phone',{digits:10,msg:'mobErr'}), box('email','Email',{w:1,mail:1,msg:'mailErr'})]) +
        group('#0a6472', '<path d="M3 21h18M5 21V9.500M19 21V9.500M3.500 9.500h17L12 3.500zM9.500 21v-7.500M14.500 21v-7.500"/>', 'DDO', [box('ddoName','DDO name',{w:1}), box('ddoDesig','DDO designation',{w:1}), box('ddoOffice','Office name',{w:1}), box('ddoAddr','Full office address',{w:1,max:250,hint:ADDR,help:y25 && 'placeHelp',msg:'dAddrWarn'}), box('ddoPin','Office PIN code',{digits:6,msg:'dpinErr'}), box('tan','Office TAN',{up:1,max:10,msg:'tanErr'}), box('ddoEmail','Office email',{w:1,mail:1,msg:'dmailErr'}), box('ddoPhone','Office contact number',{w:1,digits:15,msg:'dtelErr'}), box('ddoPan','Office PAN',{w:1,up:1,max:10,msg:'dpanErr',note:'Government offices don\'t need a PAN. Leave this blank. Don\'t enter the DDO\'s own PAN.'})]).replace('<div class="fg">', '<div class="ddosay" id="ddoSay" hidden><p><b>Please check the DDO details.</b> Correct them if they are not of this employee\'s DDO.</p><button type="button" class="btn solid" data-ddook="1">OK, DDO details are correct</button></div><div class="fg">')) + '</div>';
    },
    salary: function () {
      return '<h1>Salary, March ' + R.y + ' to February ' + (R.y + 1) + '</h1><p class="lead">Type the income tax in its box. Tap Edit to correct anything else in a month, or the cross to remove it. For RPS 2020 pay scales only.</p>' + (c.salary.total.gross ? '' : '<div class="note">The salary is empty. Upload the E-BILL CSV or Excel file, or tap March and type the pay. Tick the box there to use it for all later months.<br><button type="button" class="btn" data-go="details">Go to upload</button></div>') + arrearsCard() + '<div id="months"></div>';
    },
    savings: function () {
      return '<h1>Savings and other income</h1><p class="lead">Rent, home loan, 80C and 80D claims reduce tax only in the old regime.</p>' + fundNote() + cols(
        card(3, 'Savings, section ' + F.sec('80C'), '<div id="l80"></div><button class="btn" type="button" data-add="c80">Add a saving</button><p class="help" id="h80"></p>') +
        card(5, 'Health, education, donations', '<div id="lvia"></div><button class="btn" type="button" data-add="via">Add a deduction</button><div class="grid" style="margin-top:14px">' + inp('extraNps','Extra NPS paid by you, ' + F.sec('80CCD(1B)'),{w:1}) + (R.act === 1961 ? chk('claimFunds','Claim EWF, Flag Fund and Haritha Nidhi under ' + F.sec('80G') + '. Ask your DDO if they qualify.') : [['claimEwf','EWF'],['claimFlag','Flag Fund'],['claimGreen','Haritha Nidhi']].map(function (d) { return sel(d[0], d[1] + ': Approved for section 133 deduction and receipt available?', [['','No'],['Y','Yes']], 1); }).join('')) + '</div>') +
        card(1, 'House rent paid', g(inp('rent','Rent per month',{w:1}) + sel('rentFrom','From',MON()) + sel('rentTo','To',MON()) + txt('owner','House owner name',{w:1}) + txt('ownerAddr','House address',{w:1}) + txt('ownerPan','Owner PAN',{up:1}) + (R.act === 2025 ? inp('ownerUid','Owner Aadhaar number (optional)',{digits:14}) + txt('ownerRel','Relationship with owner (optional)') : '') + chk('metro','House is in ' + R.metro)) + (R.act === 2025 ? '<p class="help">Aadhaar is never required. If you enter it, it is printed only on Form 124. If you leave the relationship empty, Form 124 says Nil.</p><p class="err" id="uidErr"></p>' : '') + '<p class="help" id="hHra"></p><p class="err" id="rErr"></p>') +
        card(2, 'Home loan and house property', g(inp('hlSelf','Interest, own-use house') + inp('hlLet','Interest, let-out house') + inp('rentIn','Yearly rent received',{w:1})) + (R.act === 2025 ? lender('lnS', 'Lender of the own-use house') + lender('lnL', 'Lender of the let-out house') + '<p class="help" id="lnHelp"></p>' : '') + '<p class="help">Enter the principal repaid as a saving.</p>') +
        card(4, 'Other income and tax paid', g(inp('intBank','FD and NSC interest') + inp('intSav','Savings account interest') + inp('otherInc','Any other income') + inp('tds','Income tax cut from salary, per month (March to January)') + inp('otherTds','Other TDS or tax paid') + inp('relief','Relief on arrears, section ' + F.sec('89'),{w:1}))));
    },
    tax: function () { return '<h1>Estimated tax for ' + yl(R.fy) + '</h1><div class="note"><b>This is an estimate</b>, worked out with the tax rules of ' + ys(R.fy) + '. This is not a government website, and this is not a tax assessment. Check it with your DDO or a tax adviser.<br><button type="button" class="btn" data-src="1">Official sources</button></div><div id="taxOut"></div><div id="say" role="status"></div>'; },
    forms: function () {
      var old = c.regime === 'old';
      function d(k, n, t, s) { return '<div class="doc"><button type="button" class="k' + n + '" data-doc="' + k + '"><b>' + t + '</b><small>' + s + '</small><i>View and print</i></button><button type="button" class="wa" data-wa="' + k + '" aria-label="Send on WhatsApp: ' + docTitle(k) + '">' + WA + '</button></div>'; }
      return '<h1>Forms for ' + yl(R.fy) + '</h1><p class="lead">Open a form, then print it or save it as a PDF.</p>' + (c.salary.total.gross ? '<section class="card plain"><div class="two"><button type="button" class="btn solid all" data-all="1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10.500l5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Download<br>all forms</span></button><button type="button" class="btn wall" data-wa="all">' + WA + '<span>WhatsApp<br>all forms</span></button></div><details class="how"><summary>How to save as PDF</summary><p class="help">All forms open as one print file. Choose <b>Save as PDF</b>, then tap the save button. The two salary statements are sideways in this file, because Android uses one page direction for a whole file. Open them one by one below for landscape pages. The IFMIS statement has only this tax year in this file. Open it below for all years.</p></details><p class="help">Forms for the <b>' + (old ? 'old' : 'new') + ' tax regime</b>. ' + (old ? '' : 'Form 124 and the house rent receipt come only with the old regime. ') + 'You can change the regime under Tax.</p></section>' : '<div class="note">The salary is empty. Upload the E-BILL CSV or Excel file under Details first.</div>') + '<div class="docs">' + d('salary',2,'Salary statement','Landscape page, month-wise pay and deductions') + d('ifmis',7,'IFMIS salary statement', (p.ifmis && p.ifmis.length) || (p.hist && p.hist.length) ? 'Landscape pages, all years and months of your uploaded file' : 'Upload the E-BILL CSV or Excel file first') + d('annexure',4,R.act === 1961 ? 'Annexure II' : F.annLines(p)[0] + '<span>' + F.annLines(p)[1] + '</span>','Estimated tax statement in the ' + c.regime + ' regime') + d('cert',5,R.cert + (R.certOld || ''),R.act === 1961 ? 'TRACES row order. A draft in the ' + c.regime + ' regime for the DDO to check' : 'A draft in the ' + c.regime + ' regime for the DDO to check. The DDO issues the valid certificate from TRACES.') + (!old ? '' : d('claims',3,R.claim + (R.claimOld || ''),'Statement of claims') + d('rent',1,'House rent receipt', p.rent ? 'For the house owner to sign' : 'Enter rent under Savings first')) + '</div><div id="miss"></div>';
    }
  };
  var NAV = [['details','Details','<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7"/>'],['salary','Salary','<rect x="3" y="6" width="18" height="13" rx="2"/><circle cx="12" cy="12.5" r="2.5"/><path d="M6.5 12.5h.01M17.5 12.5h.01"/>'],['savings','Savings','<path d="M12 21V11"/><path d="M12 13C12 8 8.5 5.5 4 5.5 4 10.5 7 13 12 13z"/><path d="M12 11c0-4.5 3-7 8-7 0 4.5-3 7-8 7z"/>'],['tax','Tax','<path d="M7 4h10M7 9h10M7 4h3.5a4.5 4.5 0 0 1 0 9H7l8 8"/>'],['forms','Forms','<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>']];
  function docTitle(k) { return { ifmis: 'IFMIS salary statement', salary: 'Salary statement', annexure: R.act === 1961 ? 'Annexure II' : F.annTitle(p), cert: R.cert, claims: R.claim, rent: 'Rent receipt' }[k]; }
  var WA = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3a13 13 0 0 0-11.200 19.600L3 29l6.600-1.700A13 13 0 1 0 16 3z" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linejoin="round"/><path d="M11.600 9.200c-.5 0-1.200.2-1.700 1-.6.900-1.100 2.400.3 4.900 1.900 3.400 4.700 5.600 8.300 6.700 2 .6 3.600-.6 4-1.800.3-.9.200-1.600 0-1.700l-3.100-1.500c-.4-.2-.8-.1-1.100.300l-1 1.200c-.3.300-.6.300-1 .1-1.600-.8-2.900-1.900-3.900-3.600-.2-.4-.2-.700.1-1l.8-1c.2-.3.300-.6.100-1l-1.200-2.200c-.2-.300-.4-.4-.6-.4z" fill="currentColor"/></svg>';
  // Name of the PDF file, with the employee name and the year
  function fileName(k) {
    if (R.act === 1961) return 'NT-ROBOTICS ' + (k === 'all' ? 'All forms' : docTitle(k)) + ' ' + R.fy + ' ' + (p.name || '');
    var n = { salary: 'Salary_Statement', ifmis: 'IFMIS_Salary_Statement', annexure: 'DDO_Annexure_II_Tax_Calculation', cert: 'Form_130_DRAFT', claims: 'Form_124', rent: 'House_Rent_Receipt', all: 'All_Forms' }[k];
    return ['NT-ROBOTICS', n, p.name || '', 'Tax_Year_' + R.fy].filter(Boolean).join('_').replace(/[\\\/:*?"<>|.\s]+/g, '_');
  }
  // Saved donations were deducted automatically before. Now each one needs a Yes.
  function fundNote() { return R.act === 2025 && p.claimFunds && !p.donSeen && c.salary.total.funds ? '<div class="note"><b>Please review your donations.</b> EWF, Flag Fund and Haritha Nidhi are now deducted only when you mark Yes under Savings. They start as No, so your old regime tax may change.<br><button type="button" class="btn" data-don="1">I have reviewed them</button></div>' : ''; }
  // What will be blank on the forms, for the note on the Forms screen
  function missing() {
    var q = Object.assign(E.printable(p), { place: E.place(p) }), L = [['name','Name'],['pan','PAN'],['empId','Employee ID'],['tan','Office TAN']];
    if (R.act === 2025) {
      if (c.regime === 'old') L.push(['addr','Employee address'],['pin','Employee PIN code'],['email','Email'],['mobile','Phone']); L.push(['ddoName','DDO name'],['ddoDesig','DDO designation'],['ddoOffice','Office name'],['ddoAddr','Office address'],['ddoPin','Office PIN code'],['ddoEmail','Office email'],['ddoPhone','Office contact number']); if (q.ddoPanBad) L.push(['ddoPan','Office PAN']);
      if (p.ddoAddr) L.push(['place','Place (no town was found in the office address)']);
      if (c.regime === 'old' && E.pos(p.hlSelf)) L.push(['lnSName','Lender name, own-use house'],['lnSAddr','Lender address, own-use house']); if (E.pos(p.hlLet)) L.push(['lnLName','Lender name, let-out house'],['lnLAddr','Lender address, let-out house']);
      if (c.regime === 'old' && c.hra.rent) { L.push(['owner','House owner name'],['ownerAddr','House address']); if (c.hra.rent > 100000) L.push(['ownerPan','House owner PAN']); }
    }
    return L.filter(function (f) { return !String(q[f[0]] || '').trim(); }).map(function (f) { return f[1] + (String(p[f[0]] || '').trim() ? ' (the ' + (f[0] === 'ddoEmail' ? 'address' : 'number') + ' in the app is not correct)' : ''); });
  }
  function list(k, types) {
    return p[k].map(function (x, i) { return '<div class="item"><select aria-label="Type" data-l="' + k + '" data-i="' + i + '" data-f="t">' + types.map(function (t) { return '<option value="' + esc(t[0]) + '"' + (t[0] === x.t ? ' selected' : '') + '>' + esc(t[1]) + '</option>'; }).join('') + '</select><input aria-label="Amount" inputmode="decimal" placeholder="Amount" data-l="' + k + '" data-i="' + i + '" data-f="amt" value="' + esc(x.amt) + '"><button type="button" data-del="' + k + '" data-i="' + i + '">Remove</button></div>'; }).join('');
  }
  function lists() { if ($('#larr')) $('#larr').innerHTML = arrList(); if (tab !== 'savings') return; $('#l80').innerHTML = list('c80', R.c80.map(function (t) { return [t, t]; })); $('#lvia').innerHTML = list('via', R.via.map(function (v) { return [v[0], (v[1] === 'Other' ? '' : F.sec(v[1]) + ': ') + v[2]]; })); }

  function months() {
    var S = c.salary, m = F.money;
    var gpf = p.pension === 'GPF', est = E.estimated(p);
    var IN = [['basic','Basic pay',1],['pp','PP(unabsorbed)'],['da','DA',1],['hra','HRA',1],['ir','IR',1],['ts','TG increment'],['hm','HM allowance'],['cca','CCA',1],['phc','PHC allowance'],['other','Other allowance',1]];
    var OUT = [['cps','CPS',!gpf],['gpf','ZP GPF',gpf],['tsgli','TSGLI',1],['gis','GIS',1],['pt','Profession tax',1],['funds','EWF / Flag / Haritha',1],['ehs','Health scheme',1],['tds','Income tax',1],['oded','Other deduction']];
    // A column of the file without a name in the app: shown with its own heading
    function split(r) { if (!r.xc && !r.xd) return r; var q = Object.assign({}, r); [['xc','other'],['xd','oded']].forEach(function (k) { Object.keys(r[k[0]] || {}).forEach(function (h) { q[k[1]] = Math.round((q[k[1]] - r[k[0]][h]) * 100) / 100; }); }); return q; }
    function own(o) { return Object.keys(o || {}).map(function (h) { return '<div><dt>' + esc(h) + '</dt><dd>' + m(o[h]) + '</dd></div>'; }).join(''); }
    function part(l, r, all) { return l.filter(function (k) { return r[k[0]] || (all && k[2]); }).map(function (k) { return '<div><dt>' + k[1] + '</dt><dd>' + m(r[k[0]] || 0) + '</dd></div>' + (k[0] === 'ehs' && r === S.total && r.ehs && R.ehsNote ? '<div class="hn"><b>Health scheme:</b> ' + R.ehsNote + '</div>' : ''); }).join(''); }
    function sheetOf(r, all) { var q = split(r); return '<dl>' + part(IN, q, all) + own(r.xc) + '<div class="sum"><dt>Gross</dt><dd>' + m(r.gross) + '</dd></div></dl><dl>' + part(OUT, q === r ? r : q, all) + own(r.xd) + '<div class="sum"><dt>Deductions</dt><dd>' + m(r.ded) + '</dd></div></dl><p class="net"><span>Net</span><b>' + m(r.net) + '</b></p>'; }
    return checks() + '<div class="mtool"><h2>Month by month</h2><button type="button" class="btn" data-undo="1"' + (undo.length ? '' : ' disabled') + '>Undo</button></div><div class="mcards">' + S.rows.map(function (r) {
      if (r.deleted) return '<section class="mc gone"><header><b>' + r.label + '</b></header><p>Removed. This month is not counted.</p><button type="button" class="btn" data-mback="' + r.m + '">Bring it back</button></section>';
      var o = JSON.stringify(p.ov[r.m] || {}) !== JSON.stringify((p.ovFile || {})[r.m] || {}); // differs from the uploaded bill
      return '<section class="mc' + (est[r.m] ? ' est' : '') + '"><header><b>' + r.label + '</b><small>' + (est[r.m] ? '<b>Estimated, not in your file.</b> ' : '') + ['DA ' + r.daPct + '%'].concat(r.rise, r.from ? ['same as ' + r.from] : [], o ? ['edited'] : []).join(', ') + '</small><button type="button" class="ed" data-m="' + r.m + '">Edit</button><button type="button" class="del" data-mdel="' + r.m + '" aria-label="Remove ' + r.label + '">&#10005;</button></header>' + '<label class="mtax"><span>Income tax cut</span><input inputmode="decimal" autocomplete="off" data-mt="' + r.m + '" value="' + (r.tds || '') + '" placeholder="0"></label>' + sheetOf(r, true) + '<button type="button" class="btn medit" data-m="' + r.m + '">Edit ' + r.label + '</button></section>'; }).join('') +
      S.extras.map(function (r) { return '<section class="mc add"><header><b>' + esc(r.label) + '</b></header>' + sheetOf(r) + '</section>'; }).join('') + '<section class="mc tot"><header><b>Total for the year</b></header>' + sheetOf(S.total, true) + '</section></div>';
  }

  function checks() { return F.verify(p, c).map(function (x) { return '<div class="note">' + x + '</div>'; }).join(''); }
  var TICK = '<svg class="tick" viewBox="0 0 36 36" aria-hidden="true" focusable="false"><circle cx="18" cy="18" r="18" fill="#fff"/><path d="M9.5 18.5l6 6L27 12.5" fill="none" stroke="#0a7a4f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  /* The tapped regime is saved as it is, also when it is the lower one, so that it stays after the app is closed.
     The cards are drawn again, so the focus is put back, and the new balance is read out by a screen reader. */
  function choose(k, touch) {
    p.regime = k; refresh(); var b = $('[data-reg=' + k + ']'), big = $('#taxOut .big');
    if (b) b.focus({ preventScroll: true, focusVisible: !touch });
    if ($('#say')) $('#say').textContent = (k === 'old' ? 'Old' : 'New') + ' regime selected. ' + (big ? [].map.call(big.children, function (x) { return x.textContent; }).join(' ') : '');
  }
  function taxOut() {
    if (!c.salary.total.gross) return '<div class="card plain"><p style="margin-top:0">Upload the E-BILL CSV or Excel file to see the tax.</p><button class="btn solid" type="button" data-go="details">Go to upload</button></div>';
    var x = c.chosen, old = c.regime === 'old', top = Math.max(c['new'].due, c.old.due, 1), bal = x.balance;
    var col = { 'new': 'var(--violet)', old: 'var(--orange)' };
    function box(k, t) { var on = c.regime === k; return '<button type="button" style="--p:' + col[k] + '" data-reg="' + k + '" aria-pressed="' + on + '"><span class="top"><small>' + t + '</small>' + (on ? TICK : '') + '</span><b>' + rs(c[k].due) + '</b>' + (on ? '<strong>Selected</strong>' : '') + '<small>on taxable ' + rs(c[k].taxable) + '</small>' + (c.best === k && c.saving ? '<span class="tag">Saves ' + rs(c.saving) + '</span>' : '') + '</button>'; }
    function bar(k, t) { return '<em>' + t + '</em><div><i style="--p:' + col[k] + ';width:' + (100 * c[k].due / top) + '%"></i></div>'; }
    return checks() + over() + fundNote() + (p.copied ? '<div class="note">These salary figures were estimated from ' + ys(p.copied) + '. Upload the E-BILL CSV or Excel file under Details.</div>' : '') + '<div class="pick" role="group" aria-label="Tax regime">' + box('new', 'New regime, estimate') + box('old', 'Old regime, estimate') + '</div>' + (c.saving ? '' : '<p class="lead">Both regimes give the same tax.</p>') +
      (old ? '<div class="note">The old regime counts only if the return is filed by the due date, ' + R.due + '. A late return is taxed in the new regime.</div>' : '') +
      cols('<section class="card plain"><div class="big ' + (bal > 0 ? 'due' : 'ref') + '"><span>' + (bal > 0 ? 'Estimated balance to pay' : bal < 0 ? 'Estimated refund' : 'Estimate: nothing to pay') + '</span><span>' + rs(Math.abs(bal)) + '</span></div><p class="help" style="margin-bottom:14px">Tax ' + rs(x.due) + ', already deducted or paid ' + rs(c.paid) + '.</p>' + (c['new'].due + c.old.due ? '<div class="bar">' + bar('new', 'New regime') + bar('old', 'Old regime') + '</div>' : '') + '</section>' +
      card(4, 'How tax is worked out', '<table class="calc">' + fix(F.taxRows(c, x)) + '</table>') + card(1, 'How taxable income is worked out', '<table class="calc">' + fix(F.calcRows(p, c, x, old)) + '</table>'));
  }
  function fix(h) { return h.replace(/class="b"/g, 'class="s"'); }

  /* The tax bar is always one line: when it is too wide, all its text is made a little smaller, never cut off */
  function oneLine() {
    var st = $('#strip'), d = st.firstElementChild; if (!d || st.hidden) return; st.style.fontSize = '';
    var cs = getComputedStyle(st), room = st.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), z = parseFloat(cs.fontSize), w = d.getBoundingClientRect().width;
    if (room <= 0 || w <= room) return; z = z * room / w;
    for (var i = 0; i < 20; i++) { st.style.fontSize = z.toFixed(2) + 'px'; if (d.getBoundingClientRect().width <= room) return; z *= 0.98; }
  }
  // The whole name is shown: smaller letters first, then two lines
  function fitName() { var b = $('#whoName'), z = 18; b.style.whiteSpace = 'nowrap'; b.style.fontSize = z + 'px'; while (z > 13 && b.scrollWidth > b.clientWidth + 1) b.style.fontSize = --z + 'px'; if (b.scrollWidth > b.clientWidth + 1) b.style.whiteSpace = 'normal'; }
  window.addEventListener('resize', function () { if (DB && !$('#app').hidden) fitName(); });
  function refresh() {
    c = E.compute(p); saveSoon();
    $('#whoName').textContent = p.name || 'New employee'; $('#whoId').textContent = p.empId ? 'Emp ID ' + p.empId : 'Upload the payslip'; fitName(); $('#face').textContent = (p.name || '?').replace(/^([A-Z]\.\s*)+/i, '').charAt(0).toUpperCase() || '?';
    var st = $('#strip'), e1; st.hidden = tab === 'tax' || !c.salary.total.gross;
    st.innerHTML = '<div><span>New tax regime <b>' + rs(c['new'].due) + '</b></span> <i></i> <span>Old tax regime <b>' + rs(c.old.due) + '</b></span></div>'; oneLine();
    if ((e1 = $('#months'))) e1.innerHTML = months();
    arrearsOut();
    if ((e1 = $('#taxOut'))) e1.innerHTML = taxOut();
    if ((e1 = $('#panErr'))) e1.textContent = boxState('pan') === 'bad' ? 'PAN should be 5 letters, 4 digits and 1 letter.' : '';
    if ((e1 = $('#mobErr'))) e1.textContent = boxState('mobile') === 'bad' ? 'Phone should be 10 digits.' : '';
    if ((e1 = $('#mailErr'))) e1.textContent = boxState('email') === 'bad' ? 'Check the email address.' : '';
    if ((e1 = $('#tanErr'))) e1.textContent = !p.tan || E.TAN.test(p.tan) ? '' : E.PAN.test(p.tan) ? 'This is a PAN, not a TAN. Enter the office TAN: 4 letters, 5 digits and 1 letter.' : 'TAN should be 4 letters, 5 digits and 1 letter.';
    if ((e1 = $('#pinErr'))) e1.textContent = boxState('pin') === 'bad' ? 'PIN code should be 6 digits.' : '';
    if ((e1 = $('#dpinErr'))) e1.textContent = boxState('ddoPin') === 'bad' ? 'Office PIN code should be 6 digits.' : '';
    if ((e1 = $('#dmailErr'))) e1.textContent = boxState('ddoEmail') === 'bad' ? 'Check the email address.' : '';
    if ((e1 = $('#dtelErr'))) e1.textContent = boxState('ddoPhone') === 'bad' ? 'Enter 10 digits: a mobile number, or a landline number with STD code.' : '';
    if ((e1 = $('#dpanErr'))) e1.textContent = boxState('ddoPan') === 'bad' ? 'PAN should be 5 letters, 4 digits and 1 letter. Or leave this blank.' : '';
    if ((e1 = $('#placeHelp'))) { var pl = E.place(p); e1.className = pl ? 'help' : 'err'; e1.textContent = pl ? 'Place in Forms 130 and 124: ' + pl : p.ddoAddr ? 'No town was found for Forms 130 and 124. Please check the office address.' : ''; }
    [['#addrWarn', p.addr], ['#dAddrWarn', p.ddoAddr]].forEach(function (x) { if ((e1 = $(x[0]))) e1.textContent = String(x[1] || '').trim() && !E.fullAddress(x[1]) ? 'This address looks incomplete. Please check the house no., street, village or town, district and state. You can still continue.' : ''; });
    [['lnS', p.hlSelf], ['lnL', p.hlLet]].forEach(function (x) { if (!(e1 = $('#' + x[0]))) return; e1.hidden = !E.pos(x[1]); var pn = p[x[0] + 'Pan']; $('#' + x[0] + 'Err').textContent = pn && !E.PAN.test(pn) ? 'PAN should be 5 letters, 4 digits and 1 letter. Until it is corrected, it is left blank on Form 124.' : ''; });
    if ((e1 = $('#lnHelp'))) e1.textContent = E.pos(p.hlSelf) || E.pos(p.hlLet) ? 'The lender details are printed on Form 124.' + (E.pos(p.hlSelf) ? ' Interest on an own-use house is claimed only in the old regime.' : '') : '';
    if ((e1 = $('#dobErr'))) e1.textContent = p.dob && !E.born(p) ? 'Enter a correct date of birth.' : '';
    if ((e1 = $('#ageHelp'))) e1.textContent = 'Age group on 31 March ' + (R.y + 1) + ': ' + { lt60: 'Below 60', s60: '60 to 79', s80: '80 or above' }[c.age] + (E.born(p) ? '.' : '. Enter the date of birth only if you are 60 or above.');
    if ((e1 = $('#h80'))) e1.textContent = 'With TSGLI, GIS and ' + pn() + ', your total is ' + rs(c.old.sum80) + '. The limit is ₹1,50,000.';
    if ((e1 = $('#hHra'))) e1.textContent = c.hra.rent ? 'HRA exemption: ' + rs(c.hra.exempt) + (c.hra.exempt ? '.' : '. The rent is not above 10% of pay + DA.') + (E.hraParts(p).some(function (x) { return x.st === 'ask' || x.st === 'months' || x.st === 'over'; }) ? ' You have DA arrears. ' + ASKHRA + ' Enter it with the arrears under Salary.' : '') : '';
    if ((e1 = $('#rErr'))) e1.textContent = +p.rentFrom > +p.rentTo ? 'The "From" month is after the "To" month.' : c.hra.rent > 100000 && !p.ownerPan ? 'Rent is above ₹1,00,000 a year, so the owner PAN is needed.' : '';
    if ((e1 = $('#uidErr'))) e1.textContent = p.ownerUid && !E.UID.test(p.ownerUid) ? 'Aadhaar number should be 12 digits. Until it is corrected, it is left blank on Form 124.' : '';
    if ((e1 = $('#miss'))) { var ms = missing();
      e1.innerHTML = ms.length ? '<div class="note">These will be blank on the forms: ' + ms.join(', ') + '.</div>' : ''; }
    paint(); // last, because it looks at the messages
  }
  function show(t) {
    if (!$('#gate').hidden) { $('#gate').hidden = true; $('#gate section').innerHTML = ''; $('#app').hidden = false; }
    tab = t; document.body.setAttribute('data-tab', t); if (A && A.bar) A.bar(COLOR[t]);
    $('#fy').innerHTML = Object.keys(YEARS).reverse().filter(function (y) { return y === E.LAST || y === DB.fy || (DB.list[DB.cur].y[y] || {}).basicJan; }).map(function (y) { return '<option value="' + y + '"' + (y === DB.fy ? ' selected' : '') + '>' + yl(y) + '</option>'; }).join('');
    $('#main').innerHTML = T[t]() + '<p class="made">' + FOOTER + '</p>'; $('#main').scrollTop = 0; lists();
    var fb = $('#fresh'); fb.classList.remove('spin'); void fb.offsetWidth; fb.classList.add('spin');
    $('#nav').innerHTML = NAV.map(function (n) { return '<button type="button" style="--n:' + COLOR[n[0]] + '" data-go="' + n[0] + '"' + (n[0] === t ? ' aria-current="page"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + n[2] + '</svg>' + n[1] + '</button>'; }).join('');
    refresh(); grow(); if (!quiet) Reveal('.card,.gc,.mc,.docs button,.note,.pick button,.ab', $('#main'));
  }
  var quiet = false; // true while the same screen is only drawn again
  function rerender() { var y = $('#main').scrollTop, op = all('#main details').map(function (d) { return d.open; }); quiet = true; show(tab); quiet = false; all('#main details').forEach(function (d, i) { if (op[i]) d.open = true; }); $('#main').scrollTop = y; }

  // ---------- registration
  function gate(h) { $('#app').hidden = true; $('#gate section').innerHTML = h + '<p class="made">' + FOOTER + '</p>'; $('#gate').hidden = false; $('#gate').scrollTop = 0; if (A && A.bar) A.bar('#6d2bd1'); }
  function gErr(t) { $('#gErr').textContent = t; }
  function registerScreen() {
    gate('<h1>Welcome to Income Tax</h1><p class="lead">Step 1 of 2. Register once. After that, the app opens directly.</p><label><span>Employee name</span><input id="rName" maxlength="80" autocomplete="off"></label><label><span>Phone number</span><input id="rMob" inputmode="numeric" maxlength="10" autocomplete="off"></label><p class="err" id="gErr" role="alert"></p><button type="button" class="btn solid" data-g="reg">Register</button><p class="help">Your details are kept on this phone. If backup is on in your phone settings, Google also backs them up to your own Google account. Nothing is sent to NT-ROBOTICS or the government. <a href="https://www.nt-robotics.in/p/private-policy.html">Privacy policy</a></p>');
    if (Link.p) { $('#rName').value = Link.p.name || ''; $('#rMob').value = Link.p.mobile || ''; }
  }
  // The home screen's details belong to one employee: the one with the same ID, or the only one in the list
  function fromHome() {
    if (!Link.p) return; var was = Link.seen('tax'), id = was.empId || Link.p.empId, at = -1;
    DB.list.forEach(function (n, i) { if (id && n.c.empId === id) at = i; }); if (at < 0 && DB.list.length === 1 && !DB.list[0].c.empId) at = 0; if (at < 0) return; if (DB.list[at].c.upPdf) return;
    var c0 = DB.list[at].c, one = function (k) { return [function () { return c0[k]; }, function (v) { c0[k] = v; c0.auto = Object.assign({}, c0.auto); c0.auto[k] = v; }]; };
    if (Link.copy('tax', { name: one('name'), desig: one('desig'), school: one('school'), mobile: one('mobile'), ddo: one('ddoCode') })) { use(DB.cur, DB.fy); save(); }
  }
  function lockScreen() { gate('<h1>Income Tax is locked</h1><p class="lead">Use your phone lock to open it.</p><button type="button" class="btn solid" data-g="phone">Open with my phone lock</button>'); }
  var first = false; // true while the first-launch upload screen is open
  function welcome() {
    var both = p.upPdf && p.upCsv;
    gate('<h1>Upload your payslip and E-BILL</h1><p class="lead">Step 2 of 2. The app fills your details and salary from these files.</p>' + uploads() + '<button type="button" class="btn' + (both ? ' solid' : '') + '" data-go="' + (both ? 'tax' : 'details') + '">' + (both ? 'See my tax' : p.upPdf || p.upCsv ? 'Continue' : 'Skip for now') + '</button>');
  }
  function start(name, mob, mail) { $('#gate').hidden = true; $('#gate section').innerHTML = ''; $('#app').hidden = false; load(); fromHome(); if (name && DB.list.length === 1 && !p.name) { p.name = name; p.mobile = mob; p.auto = Object.assign({}, p.auto, { name: name, mobile: mob }); } show('details'); tellScales(); }
  function gateAct(k) {
    var v = function (i) { return ($('#' + i) || {}).value || ''; };
    if (k === 'phone') return A.phoneUnlock();
    var n = v('rName').trim(), mo = v('rMob'), ml = '', e = !n ? 'Enter your name.' : !/^[6-9]\d{9}$/.test(mo) ? 'Enter a 10-digit phone number.' : '';
    if (e) return gErr(e); if (!A.register(n, mo, ml)) return gErr('Registration could not be saved. Try again.'); start(n, mo, ml); first = true; welcome();
  }
  // Called by Android after the phone's own lock screen, and when the app locks itself
  window.phoneUnlocked = function (ok) { if (ok) start(); };
  window.lockApp = function () { first = false; DB = p = c = doc = null; $('#main').innerHTML = ''; $('#viewer').hidden = true; $('#viewer iframe').srcdoc = ''; closeSheet(); lockScreen(); };

  // ---------- dialogs
  function sheet(h) { $('#sheet section').innerHTML = h; $('#sheet').hidden = false; $('#sheet section').scrollTop = 0; }
  function closeSheet() { $('#sheet').hidden = true; $('#sheet section').innerHTML = ''; }
  function nameOf(i) { return DB.list[i].c.name || 'New employee'; }
  function blankOne(n) { var c0 = n.c || {}; return !c0.empId && !c0.upPdf && !Object.keys(n.y || {}).some(function (k) { var y = n.y[k] || {}; return y.upCsv || y.basicJan; }); }
  // Takes empty employees out of the list and gives the new place of number i
  function tidyList(i) { var me = DB.list[i]; DB.list = DB.list.filter(function (n) { return n === me || !blankOne(n); }); DB.cur = i = DB.list.indexOf(me); return i; }
  function lastAt(n) { var y = n.y[E.LAST] || {}; return Math.max(+n.c.doneAt || 0, +n.c.upPdfAt || 0, +y.upCsvAt || 0); }
  function histRows(q) {
    q = String(q || '').trim().toLowerCase(); var L = DB.list.map(function (n, i) { return { n: n, i: i }; }).filter(function (x) { return (!blankOne(x.n) || x.n.c.name) && (!q || String(x.n.c.empId || '').indexOf(q) >= 0 || String(x.n.c.name || '').toLowerCase().indexOf(q) >= 0); }).sort(function (a, b) { return lastAt(b.n) - lastAt(a.n); });
    return L.length ? L.map(function (x) { var o = x.n.c, y = x.n.y[E.LAST] || {}, t = lastAt(x.n), d = [o.upPdf ? '\u2713 Payslip' : '', y.upCsv ? '\u2713 E-BILL' : '', o.doneAt ? '\u2713 Forms' : ''].filter(Boolean).join('  '); return '<div class="emp"><button type="button" class="hrow' + (x.i === DB.cur ? ' on' : '') + '" data-use="' + x.i + '"><b>' + esc(o.empId || 'No Emp ID yet') + '</b><span>' + esc(o.name || 'New employee') + '</span><small>' + [d, t ? stamp(t).replace(/<[^>]*>/g, '').replace('Last uploaded: ', 'Saved ') : '', x.i === DB.cur ? 'Open now' : ''].filter(Boolean).join(' | ') + '</small></button><button type="button" class="btn danger" data-rm="' + x.i + '" aria-label="Delete ' + esc(nameOf(x.i)) + '">&#10005;</button></div>'; }).join('') : '<p class="help">' + (q ? 'No employee with this Emp ID or name.' : 'No employee is saved yet.') + '</p>';
  }
  function people() {
    save(); return sheet('<h2>History</h2><label><span>Search by Emp ID or name</span><input id="hq" autocomplete="off" enterkeyhint="search"></label><div id="hl">' + histRows('') + '</div><div class="row" style="margin-top:14px"><button type="button" class="btn solid" data-next="1">Next employee</button><button type="button" class="btn" data-close>Close</button></div><p class="help">Tap an employee to open all saved details. You can correct them without uploading the files again. The history is kept only in this browser.</p>');
  }
  /* Refresh: this employee stays in the history, and an empty page opens for the next one, with this DDO */
  function nextOne() {
    closeSheet(); save(); var was = p.empId || p.name;
    if (blankOne(DB.list[DB.cur])) { ['name','desig','school','mobile','email'].forEach(function (k) { p[k] = ''; }); save(); show('details'); return snack('Ready. Upload the payslip of the next employee.'); }
    addNew(); p.ddoChk = ''; save(); show('details'); snack(was + ' is saved in History. Ready for the next employee.');
  }
  var ED = [['basic','Basic pay'],['pp','PP(unabsorbed)'],['daPct','DA %'],['hraPct','HRA %'],['irPct','IR %'],['ts','TG increment'],['hm','HM allowance'],['cca','CCA'],['phc','PHC allowance'],['other','Other allowance'],['cps','CPS'],['gpf','ZP GPF'],['tsgli','TSGLI'],['gis','GIS'],['ehs','Health scheme'],['pt','Profession tax'],['funds','EWF / Flag / Haritha'],['tds','Income tax'],['oded','Other deduction'],['emp','Government CPS']];
  function editMonth(m) {
    var r = c.salary.rows[m];
    sheet('<h2>' + r.label + '</h2><div class="grid">' + ED.filter(function (f) { return !(f[0] === 'emp' && (p.pension !== 'CPS' || ((p.ovFile || {})[m] || {}).emp === undefined)) && !(f[0] === 'cps' && p.pension !== 'CPS') && !(f[0] === 'gpf' && p.pension !== 'GPF'); }).map(function (f) { return '<label><span>' + f[1] + '</span><input inputmode="decimal" data-e="' + f[0] + '" data-was="' + r[f[0]] + '" value="' + r[f[0]] + '">' + (f[0] === 'ehs' && R.ehsNote ? '<small class="hn">' + R.ehsNote + '</small>' : '') + '</label>'; }).join('') +
      '<label class="check w"><input type="checkbox" id="onward">Use my changes for all later months too</label></div><p class="help">For half pay or loss of pay, enter the basic actually paid.</p><div class="row" style="margin-top:14px"><button type="button" class="btn" data-close>Cancel</button><button type="button" class="btn" data-reset="' + m + '">Undo edits</button><button type="button" class="btn solid" data-ok="' + m + '">Save</button></div>');
  }
  // Income tax typed in the box of a month: saved when the box is left
  var mtax = null;
  function taxOne(t) { mtax = null; var m = +t.getAttribute('data-mt'), v = t.value.trim(), r = c.salary.rows[m]; if (!r || E.pos(v) === r.tds) return; mark(); p.ov[m] = p.ov[m] || {}; p.ov[m].tds = String(E.pos(v)); refresh(); snack('Income tax of ' + R.months[m] + ' is ' + rs(E.pos(v))); }
  document.addEventListener('focusout', function (e) { if (e.target.hasAttribute && e.target.hasAttribute('data-mt') && mtax === e.target) taxOne(e.target); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.hasAttribute && e.target.hasAttribute('data-mt')) e.target.blur(); });
  function saveMonth(m) {
    var to = $('#onward').checked ? 11 : m; if (all('[data-e]').some(function (i) { return i.value.trim() !== i.getAttribute('data-was'); })) mark();
    all('[data-e]').forEach(function (i) { var k = i.getAttribute('data-e'); if (i.value.trim() === i.getAttribute('data-was')) return;
      for (var q = m; q <= to; q++) { if (k === 'tds' && q === 11 && m !== 11) continue; /* tax goes into February only from February's own page */ p.ov[q] = p.ov[q] || {}; if (i.value.trim() === '') delete p.ov[q][k]; else p.ov[q][k] = i.value.trim(); } });
    closeSheet(); refresh();
  }
  function addNew() { save(); var n = { c: {}, y: {} }; DDO.forEach(function (k) { n.c[k] = p[k]; }); n.c.auto = { ddoCode: p.ddoCode }; DB.list.push(n); use(DB.list.length - 1, DB.fy); closeSheet(); }
  /* Refresh: clears Income Tax, all years. The DDO details stay */
  function freshSheet() {
    var many = DB.list.length > 1, H = Link.p && ['name','desig','empId','school','mobile'].some(function (k) { return Link.p[k]; });
    sheet('<h2>Refresh Income Tax?</h2><p>This erases the employee details, uploaded files, salary, savings and tax of every year' + (many ? '' : ' in Income Tax') + '. <b>The DDO details stay.</b></p><p>It cannot be undone.' + (H ? ' Your name, Emp ID and school come again from Employee Details on Home.' : '') + '</p><div class="row" style="margin-top:14px"><button type="button" class="btn" data-close>Cancel</button><button type="button" class="btn danger" data-wipe="one">Erase' + (many ? ' ' + esc(nameOf(DB.cur)) : '') + '</button>' + (many ? '<button type="button" class="btn danger" data-wipe="all">Erase all ' + DB.list.length + ' employees</button>' : '') + '</div>');
  }
  function wipe(every) {
    var n = { c: { auto: {} }, y: {} }, au = p.auto || {}; DDO.forEach(function (k) { if (p[k]) n.c[k] = p[k]; if (au[k] !== undefined) n.c.auto[k] = au[k]; });
    slip = pdfd = null; if (every) { DB.list = [n]; DB.cur = 0; } else DB.list[DB.cur] = n;
    use(DB.cur, E.LAST); closeSheet(); if (DB.list.length === 1) fromHome(); save(); show('details'); $('#main').scrollTop = 0; snack('Income Tax is cleared. The DDO details are kept.');
  }
  function about() {
    sheet('<h2>About</h2>' + (A && A.authState ? '<div class="row">' + (JSON.parse(A.authState()).ask ? '<button type="button" class="btn" data-lock="1">Lock now</button>' : '') + '</div>' + (JSON.parse(A.authState()).phoneLock ? '<label class="check"><input type="checkbox" id="ask"' + (JSON.parse(A.authState()).ask ? ' checked' : '') + '>Ask for my phone lock when the app opens</label>' : '') : '') + '<p>This tool estimates income tax for Telangana teachers and employees for ' + yl(E.LAST) + '. By NT-ROBOTICS, Gadwal.</p><p><b>This is not a government website.</b> It is not connected with the Income Tax Department or the Government of Telangana. Check the result with your DDO or a tax adviser before you file.</p><p><b>Pay scales.</b> ' + YEARS[E.LAST].payScale + '</p><p><b>Your data.</b> Your entries are kept only in this browser. Your files are read here and are not uploaded. NT-ROBOTICS cannot see them. <a href="https://www.nt-robotics.in/p/private-policy.html">Privacy policy</a></p><p><b>Shared computer?</b> Delete your entries before you leave. <button type="button" class="btn danger" data-wipe="1">Delete everything saved here</button></p><p><b>Not covered:</b> capital gains, business income, late fees and interest, and the working for relief on arrears.</p><p><b>Official sources</b></p>' + sourceLinks() + '<button type="button" class="btn" data-close>Close</button>');
  }

  function sources() { sheet('<h2>Official sources</h2><p><b>This is not a government website.</b> It is not connected with the Income Tax Department or the Government of Telangana. These official pages are where the tax figures can be checked.</p>' + sourceLinks() + '<button type="button" class="btn" data-close>Close</button>'); }

  // ---------- payslip file
  var filled = null; // the last E-BILL upload, to look at it again: until another employee is opened or the app is closed
  var slip = null, pdfOld = false, UPDATE = '<button type="button" class="btn" data-upd="1">Update</button>', pdfBad = ''; // pdfOld = the phone needs an update to read PDFs. pdfBad = why the last payslip PDF could not be read, shown under its button until the next one
  function pdfSay(t, old) { if (pdfBad === t) return; pdfBad = t; pdfOld = !!old; if (tab === 'details' && !first) rerender(); }
  function oops(t, old) { var shut = '<button type="button" class="btn" data-close>Close</button>'; sheet('<h2>File not used</h2><p class="err">' + esc(t) + '</p>' + (old ? '<div class="row" style="margin-top:14px">' + UPDATE.replace('"btn"', '"btn solid"') + shut + '</div>' : shut)); }
  function gotBytes(name, b) {
    sheet('<h2>Reading the file</h2><p>' + esc(name) + '</p>');
    return Files.read(b).then(function (r) { if (!DB) return; if (r.pdf) { pdfSay(''); return pdfSheet(r.pdf); } gotTables(name, r.tables); }).catch(function (e) { if (!DB) return; var t = e && e.show ? e.message : 'This file could not be read. Choose the payslip PDF, or the E-BILL CSV or Excel file.'; if (/\.pdf$/i.test(name) || (b[0] === 0x25 && b[1] === 0x50)) pdfSay(t, e && e.update); oops(t, e && e.update); });
  }
  // Called by Android with the chosen file (base64), or with null and a message
  window.gotFile = function (name, data) { if (!DB) return; if (data === null) return oops(name); var s = atob(data), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return gotBytes(name, b); };
  function gotTables(name, tables) {
    slip = { name: name, tables: tables, map: {} }; readSlip();
  }
  function readSlip() {
    var d = slip.tables.length ? Payslip.parse(slip.tables, slip.name, slip.map) : { error: 'No table was found in this file.' }; if (d.error) return oops(d.error);
    // The tax takes the rows of the current year (March to February). The rows of all other years go into the IFMIS statement
    var fy = E.LAST;
    if (DB.fy !== fy) { save(); use(DB.cur, fy); if (!first) show(tab); }
    slip.fy = fy; slip.now = d.rows.some(function (r) { return !r.fy || r.fy === fy; }); slip.dated = d.rows.filter(function (r) { return r.month; }).sort(function (x, y) { return x.year * 12 + x.month - y.year * 12 - y.month; }); slip.count = d.rows.length; slip.all = d; slip.d = Payslip.merge(p, d, fy); var other = slipSheet(); if (!slip.look) { if (other) otherSheet(d); else slipApply(); }
  }
  function pick() { if (A && A.pickFile) return A.pickFile(); var i = document.createElement('input'); i.type = 'file'; i.accept = '.pdf,.csv,.xlsx,.xls'; i.onchange = function () { var f = i.files[0], r = new FileReader(); if (!f) return; r.onload = function () { gotBytes(f.name, new Uint8Array(r.result)); }; r.readAsArrayBuffer(f); }; i.click(); }

  /* Personal details from the payslip PDF. Bank details and the DDO's designation and office in the PDF are never taken: see files.js.
     A blank box is filled. What the user typed stays, unless the user ticks the payslip's value. */
  var PF = [['empId','Emp ID'],['name','Name'],['desig','Designation'],['school','School'],['tsgli','TSGLI No'],['pran',''],['pan','PAN No'],['ddoCode','DDO code'],['payScale','Pay scale'],['pension','Pension scheme']], pdfd = null; // pdfd.to = '' for the open employee, 'new', or the place of another employee in the list
  function pdfSheet(d) {
    pdfd = d; d.to = ''; var at = -1, au = p.auto = p.auto || {}; DB.list.forEach(function (n, i) { if (i !== DB.cur && d.empId && String(n.c.empId || '').trim() === d.empId) at = i; });
    if (!p.upPdf) { // no payslip yet: the Emp ID and the name are those of the payslip, and what came from Home goes when it is another person
      if (at >= 0 && !p.upCsv) { d.to = String(at); return pdfNow(); }
      if (d.name && p.name && !same(d.name, p.name) && !p.upCsv) ['name','desig','school','mobile','email'].forEach(function (k) { if (k === 'name' || (au[k] && au[k] === p[k])) p[k] = ''; });
      if (d.empId && p.empId && d.empId !== String(p.empId).trim() && p.upCsv && d.name && p.name && !same(d.name, p.name)) { d.to = at < 0 ? 'new' : String(at); return pdfNow(); } if (d.empId) p.empId = ''; return pdfNow();
    }
    if (!d.empId || !p.empId || d.empId === String(p.empId).trim()) return pdfNow(); d.to = at < 0 ? 'new' : String(at); return pdfNow();
    sheet('<h2>Different Emp ID</h2><p>This payslip is for Emp ID <b>' + esc(d.empId) + '</b>' + (d.name ? ', ' + esc(d.name) : '') + '.<br>The employee open in the app is <b>' + esc(p.empId) + '</b>' + (p.name ? ', ' + esc(p.name) : '') + '.</p><p>Nothing is changed yet. What do you want to do?</p>' +
      '<div class="row"><button type="button" class="btn solid" data-pid="' + (at < 0 ? 'new">Add as a new employee' : at + '">Use it for ' + esc(nameOf(at))) + '</button><button type="button" class="btn" data-pid="same">It is the same person</button><button type="button" class="btn" data-close>Cancel</button></div>');
  }
  // The details that the payslip would go into. A new employee gets this DDO only when the payslip has the same DDO code
  function pdfInto() { var d = pdfd, o = {}; if (d.to === '' || d.to === 'same') return p; if (d.to !== 'new') return DB.list[+d.to].c; if (d.ddoCode && d.ddoCode === p.ddoCode) DDO.forEach(function (k) { o[k] = p[k]; }); return o; }
  function pdfFill() {
    var d = pdfd, o = pdfInto(), auto = o.auto || {}, same = [], none = [], yr = d.to === '' || d.to === 'same' ? p : d.to === 'new' ? {} : DB.list[+d.to].y[E.LAST] || {}, bills = (yr.ifmis || []).some(function (x) { return x.k === 'salary'; }), sch = bills ? o.pension : d.pension || o.pension, rows = '', flat = function (v) { return String(v).trim().replace(/\s+/g, ' ').toUpperCase(); };
    PF.forEach(function (f) {
      var k = f[0], t = f[1] || penNo(sch), old = o[k], v = d[k];
      if (!v) { if (k !== 'pension' && !String(old || '').trim()) none.push(t); return; }
      if (old && flat(k === 'payScale' ? Files.scale(old) : old) === flat(v)) { same.push(t); return; }
      // The scheme cannot be typed. The salary bills know it better than the PDF. Another Emp ID is never ticked by the app
      var mine = k === 'pension' ? bills : old && (k === 'empId' || old !== auto[k]);
      rows += '<label class="check"><input type="checkbox" data-pf="' + k + '"' + (mine ? '' : ' checked') + '><span>' + t + '<br><b>' + esc(v) + '</b>' + (old && (k !== 'pension' || mine) ? '<br><span class="edited">' + (mine ? 'Kept: ' + esc(old) + '. Tick to use the payslip.' : 'Now in the app: ' + esc(old)) + '</span>' : '') + '</span></label>';
    });
    sheet('<h2>Payslip PDF</h2><p>' + (d.month ? 'Payslip of ' + esc(d.month) + '. ' : '') + (d.to === 'new' ? 'For a <b>new employee</b>. ' : d.to && d.to !== 'same' ? 'For <b>' + esc(nameOf(+d.to)) + '</b>. ' : '') + (rows ? 'The ticked details will be filled.' : 'The app already has these details.') + '</p>' + (rows ? '<div class="slip">' + rows + '</div>' : '') +
      (same.length ? '<p class="help">Already the same: ' + same.join(', ') + '.</p>' : '') + (none.length ? '<p class="help"><b>Not found in this payslip:</b> ' + none.join(', ') + '. Fill them yourself under Details.</p>' : '') +
      '<p class="help">Bank details and the DDO\'s office lines are not taken.</p><div class="row" style="margin-top:14px"><button type="button" class="btn" data-close>Cancel</button><button type="button" class="btn solid" data-pdfok="1">' + (rows ? 'Fill the details' : 'OK') + '</button></div>');
  }
  function pdfNow() { pdfFill(); var kept = all('[data-pf]').filter(function (i) { return !i.checked; }).length; pdfApply(); snack('Payslip details are filled.' + (kept ? ' What you typed yourself is kept.' : '')); party('PDF uploaded', 0); }
  function pdfApply() {
    var d = pdfd, use1 = all('[data-pf]').filter(function (i) { return i.checked; }).map(function (i) { return i.getAttribute('data-pf'); }), n;
    if (d.to === 'new') { n = { c: pdfInto(), y: {} }; save(); DB.list.push(n); use(DB.list.length - 1, DB.fy); } else if (d.to && d.to !== 'same') { save(); use(tidyList(+d.to), DB.fy); }
    p.ddoChk = '1'; p.auto = Object.assign({}, p.auto); use1.forEach(function (k) { p[k] = d[k]; if (k !== 'pension') p.auto[k] = d[k]; });
    p.upPdf = d.month ? 'Payslip of ' + d.month : 'Details filled'; p.upPdfAt = Date.now(); pdfd = null; closeSheet(); show('details'); if (first) welcome();
  }
  /* A green tick on the Uploaded button, and large sprinkles that burst out of it. The sprinkles are over after one second. Nothing here blocks a tap */
  function party(t, at) {
    var o = $('#party'), calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches; if (o) o.remove();
    o = document.createElement('div'); o.id = 'party'; o.setAttribute('aria-hidden', 'true'); o.innerHTML = '<canvas></canvas><div class="ok"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45"/><path d="M29 52l15 15 28-32"/></svg><b>' + esc(t) + '</b></div>';
    document.body.appendChild(o);
    var b = all('[data-pick]')[at], W = window.innerWidth, H = window.innerHeight, X = W / 2, Y = H / 2, q; if (b) { q = b.getBoundingClientRect(); if (q.top < 60 || q.bottom > H - 90) { b.scrollIntoView({ block: 'center' }); q = b.getBoundingClientRect(); } if (q.width) { X = q.left + q.width / 2; Y = q.top + q.height / 2; } }
    var k = o.lastChild, w2 = k.offsetWidth / 2, h2 = k.offsetHeight / 2; k.style.left = Math.max(w2 + 8, Math.min(W - w2 - 8, X)) - w2 + 'px'; k.style.top = Math.max(h2 + 8, Math.min(H - h2 - 8, Y)) - h2 + 'px';
    setTimeout(function () { o.remove(); }, 1500); if (calm) return;
    var c = o.firstChild, z = Math.min(window.devicePixelRatio || 1, 2), g = c.getContext('2d'), K = ['#ff3b3b', '#ffc91f', '#1fae5a', '#1f5fd6', '#ff7a00', '#8a3ffc', '#00b8d4', '#ff4fa3'], P = [], N = Math.round(Math.min(520, 260 + W * H / 2500)), t0 = 0;
    c.width = W * z; c.height = H * z;
    for (var i = 0; i < N; i++) { var an = i * 2.39996, far = (.12 + .95 * Math.sqrt(Math.random())) * Math.max(Y, H - Y, W * .75); P.push({ x: Math.cos(an) * far, y: Math.sin(an) * far, w: 5 + Math.random() * 4, h: 3.5 + Math.random() * 3, r: Math.random() * 6, s: (Math.random() - .5) * 22, k: K[i % 8], o: i % 4 }); }
    (function step(now) {
      if (!o.parentNode) return; now = now || performance.now(); if (!t0) t0 = now; var e = Math.max(0, (now - t0) / 1000); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); if (e > 1) return;
      g.globalAlpha = e < .8 ? 1 : (1 - e) / .2; var go = 1 - Math.exp(-4.2 * e), dn = H * .22 * e * e;
      P.forEach(function (p) {
        var x = X + p.x * go, y = Y + p.y * go + dn, r = p.r + p.s * e, C = Math.cos(r) * z, D = Math.sin(r) * z; g.fillStyle = p.k; g.setTransform(C, D, -D, C, x * z, y * z);
        if (p.o) g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); else { g.beginPath(); g.arc(0, 0, p.h / 1.6, 0, 7); g.fill(); } });
      requestAnimationFrame(step);
    })();
  }
  /* When the last file was taken: "Last uploaded: 29 Dec 2026, 8:14 PM" */
  function stamp(t) {
    if (!t) return ''; var d = new Date(+t), h = d.getHours(); return '<p class="when">Last uploaded: ' + d.getDate() + ' ' + ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()] + ' ' + d.getFullYear() + ', ' + (h % 12 || 12) + ':' + ('0' + d.getMinutes()).slice(-2) + (h < 12 ? ' AM' : ' PM') + '</p>';
  }
  function csvAt() { return DB.fy === E.LAST ? p.upCsvAt : (DB.list[DB.cur].y[E.LAST] || {}).upCsvAt; }
  function uploads() {
    var M = YEARS[E.LAST].months;
    // done: a line about the file, or true for no line
    function up(n, t, info, btn, done, at) { return '<div class="up' + (done ? ' done' : '') + '"><b>' + n + '. ' + t + '</b>' + (done === true ? '' : '<p>' + (done ? esc(done) : info) + '</p>') + '<button type="button" class="btn solid" data-pick="1">' + (done ? '\u2713 Uploaded' : btn) + '</button>' + (done ? stamp(at) + '<small>Tap to upload a newer file</small>' : '') + '</div>'; }
    return '<div class="ups">' + up(1, 'Payslip PDF', 'Emp ID, name, designation, TSGLI, CPS or ZP GPF and PAN numbers, DDO code and pay scale.', 'Upload payslip PDF', p.upPdf, p.upPdfAt) + up(2, 'E-BILL PARTICULARS', 'All years and months of the file go into the IFMIS salary statement. Income tax takes ' + M[0] + ' to ' + M[11] + '.', 'Upload E-BILL CSV or Excel', !!(DB.fy === E.LAST ? p.upCsv : (DB.list[DB.cur].y[E.LAST] || {}).upCsv), csvAt()) + '</div>';
  }

  function same(a, b) {
    var L = [a, b].map(function (s) { return String(s).toLowerCase().replace(/\b(sri|smt|shri|mr|mrs|ms|kum)\b\.?/g, ' ').split(/[^a-z]+/).filter(Boolean); }); if (L[0].join('') === L[1].join('')) return true;
    if (L[0].length > L[1].length) L.reverse(); var rest = L[1].slice(), full = false;
    // whole words first, so that an initial does not take the place of a word
    return L[0].slice().sort(function (x, y) { return y.length - x.length; }).every(function (x) { var i = rest.indexOf(x); if (i >= 0) { if (x.length > 2) full = true; } else rest.some(function (y, j) { if ((x.length === 1 || y.length === 1) && x[0] === y[0]) { i = j; return true; } return false; }); if (i < 0) return false; rest.splice(i, 1); return true; }) && full;
  }
  // Another employee: by the name, or by the employee ID when a name is missing
  function stranger(d) { return d.name && p.name ? !same(d.name, p.name) && !(d.empId && d.empId === p.empId) : !!(d.empId && p.empId && d.empId !== p.empId); }
  function otherSheet(d) {
    if (d.names.length > 1) return sheet('<h2>More than one employee</h2><p>This file has more than one employee name. Use a file with one employee only. Nothing is changed.</p><button type="button" class="btn" data-close>Close</button>');
    sheet('<h2>Another employee</h2><p>This file is for <b>' + esc(d.name || 'employee ID ' + d.empId) + '</b>.<br>The employee open in the app is <b>' + esc(p.name || p.empId) + '</b>.</p><div class="row" style="margin-top:14px"><button type="button" class="btn solid" data-slnew="1">Add as a new employee</button><button type="button" class="btn" data-slip="1">Same person, fill here</button><button type="button" class="btn" data-close>Cancel</button></div>');
  }
  function slipSheet() {
    var d = slip.d, fy = slip.fy, Q = YEARS[fy], b = Payslip.bills(d, fy), ms = Object.keys(b), ar = d.rows.filter(function (r) { return r.fy === fy && r.kind !== 'salary'; }).sort(function (x, y) { var at = function (r) { return r.o ? r.o - 1e6 : r.m === null ? 99 : r.m; }; return at(x) - at(y); }), cl = Payslip.apply(JSON.parse(JSON.stringify(p)), d, fy, ar.filter(function (r) { return r.on !== false; }), '').clash, g = ms.reduce(function (t, m) { return t + b[m].gross; }, 0);
    slip.ar = ar; var w = [];
    if (d.names.length > 1) w.push('This file has more than one employee name. Use a file with one employee only.');
    if (stranger(d) && d.name && p.name) w.push('The file is for ' + d.name + ', but the employee open in the app is ' + p.name + '. Check that it is the same person.');
    if (stranger(d) && !(d.name && p.name)) w.push('The file name has employee ID ' + d.empId + ', but the app has ' + p.empId + '.');
    if (d.duplicates) w.push(d.duplicates + (d.duplicates === 1 ? ' repeated row was' : ' repeated rows were') + ' left out, so nothing is counted twice.');
    if (d.lost) w.push(d.lost + (d.lost === 1 ? ' salary row has' : ' salary rows have') + ' no month that the app can read. ' + (d.lost === 1 ? 'It was' : 'They were') + ' not used.');
    slip.w = w; var other = d.names.length > 1 || stranger(d);
    sheet('<h2>E-BILL file</h2><p><b>' + esc(d.name) + '</b></p><p><b>IFMIS salary statement:</b> all ' + slip.count + ' bills of the file' + (slip.dated.length ? ', ' + slip.dated[0].when + ' to ' + slip.dated[slip.dated.length - 1].when : '') + '.</p><p><b>Income tax:</b> all bills of ' + Q.months[0] + ' to ' + Q.months[11] + ' (' + ys(fy) + ')' + (ar.some(function (r) { return r.o && r.on !== false; }) ? ', and the arrears of earlier months that were paid with them' : '') + '.</p>' + (slip.now ? '' : '<p class="err">This file has no bills of ' + Q.months[0] + ' to ' + Q.months[11] + ', so it does not change the tax. It fills only the IFMIS salary statement.</p>') +
      w.map(function (x) { return '<p class="err">' + esc(x) + '</p>'; }).join('') +
      '<p>' + (d.kept && d.kept.length ? 'Kept from your earlier file: ' + d.kept.map(function (m) { return Q.months[m]; }).join(', ') + '.<br>' : '') + (ms.length ? '<b>' + ms.length + ' salary bills</b>, ' + Q.months[+ms[0]] + ' to ' + Q.months[+ms[ms.length - 1]] + '. Gross ' + rs(g) + '.' : slip.now ? '<b>No salary bills</b> for this tax year. Only the arrears will be filled.' : '') + '</p>' +
      (ar.length ? (function () {
        function one(r, i) { return '<label class="check"><input type="checkbox" data-ar="' + i + '"' + (r.on === false ? '' : ' checked') + '><span><b>' + r.when + '</b> ' + rs(r.gross || r.basic + r.da + r.hra) + '<br>' + esc(r.type) + (r.old ? ', from your earlier file' : '') + (r.doubt ? '<br><span class="edited">Check the year. Its bill number is next to one of ' + r.doubt + '.</span>' : '') + '</span></label>'; }
        var T = ar.map(one), pick = function (f) { return ar.map(function (r, i) { return f(r) ? T[i] : ''; }).join(''); }, a = pick(function (r) { return r.o && r.on !== false; }), b = pick(function (r) { return !r.o; }), z = pick(function (r) { return r.o && r.on === false; });
        return (a ? '<p><b>Arrears of months before ' + Q.months[0] + '.</b> They count in this tax year when they were paid from April ' + Q.y + ' to March ' + (Q.y + 1) + '. Untick a bill that was paid before, or that is in your last Form 16.</p><div class="slip">' + a + '</div>' : '') +
          (b ? '<p><b>Arrears' + (a ? ' of this tax year' : '') + '.</b> Untick any that should not be counted.</p><div class="slip">' + b + '</div>' : '') +
          (z ? '<details><summary class="btn" style="display:flex;align-items:center;margin:10px 0">Arrears of earlier years, not counted</summary><p class="help">Tick a bill only when it was paid from April ' + Q.y + ' to March ' + (Q.y + 1) + '.</p><div class="slip">' + z + '</div></details>' : '');
      })() + '<p class="big"><span>Arrears counted</span><span id="arSum"></span></p>' : '') +
      (ms.length && ms.length < 12 && !Payslip.rise(b, Q) ? '<label><span>No increment is seen in these bills. Is it due in a coming month?</span><select id="slipInc"><option value="">No</option>' + Q.months.map(function (x, m) { return !b[m] && m > +ms[ms.length - 1] ? '<option value="' + m + '"' + (String(m) === String(p.incMonth) ? ' selected' : '') + '>' + x + '</option>' : ''; }).join('') + '</select></label>' : '') +
      (cl.length ? '<div class="note"><b>You changed ' + (cl.length === 1 ? 'an amount' : 'these amounts') + ' yourself, and the file has something else.</b><ul>' + cl.map(function (x) { return '<li>' + clashText(x, Q) + '</li>'; }).join('') + '</ul><label class="check"><input type="radio" name="keep" value="1" checked>Keep my changes</label><label class="check"><input type="radio" name="keep" id="useFile">Use the amounts of the file</label></div>' : '') +
      '<details><summary class="btn" style="display:flex;align-items:center;margin:10px 0">How the columns were read</summary><ul>' + d.read.map(function (x) { return '<li>' + esc(x[0]) + ': <b>' + colName(x[1]) + '</b></li>'; }).join('') + '</ul></details>' + (d.left.length ? '<p class="help">Not used, because they are not salary amounts: ' + esc(d.left.join(', ')) + '.</p>' : '') +
      '<p class="help">These amounts replace those of an earlier upload for the same months, so uploading a file again does not double anything. Your own changes, typed arrears, savings and rent stay.</p><div class="row" style="margin-top:14px"><button type="button" class="btn" data-close>Cancel</button>' + (d.names.length > 1 ? '' : '<button type="button" class="btn solid" data-slip="1">' + (slip.look ? 'Save' : 'Fill the app') + '</button>') + '</div>');
    arSum(); return other;
  }
  function ticked() { return slip.ar.filter(function (r, i) { var b = $('[data-ar="' + i + '"]'); return b ? b.checked : r.on !== false; }); }
  function arSum() { if ($('#arSum')) $('#arSum').textContent = rs(ticked().reduce(function (t, r) { return t + (r.gross || r.basic + r.da + r.hra); }, 0)); }
  function slipApply() {
    var rows = ticked(), S = slip, before = JSON.stringify(p), kept = !($('#useFile') || {}).checked, notes = Payslip.apply(p, S.d, S.fy, rows, ($('#slipInc') || {}).value || '', kept), K = Payslip.check(p, S.d, S.fy, rows);
    p.cols = Object.assign({}, p.cols, S.map); p.hist = Payslip.others(S.all, S.fy, p.hist, rows); undo = []; var bm = Object.keys(Payslip.bills(slip.d, slip.fy)); p.upCsv = bm.length ? bm.length + ' salary bills, ' + R.months[+bm[0]] + ' to ' + R.months[+bm[bm.length - 1]] : S.now ? 'Arrears only' : 'Other years only'; p.upCsvAt = S.at || Date.now(); if (!S.look) p.ddoChk = '1'; p.src = JSON.stringify(S.tables).length < 300000 ? { n: S.name, t: S.tables, m: S.map } : null; slip = null; c = E.compute(p); show('details'); if (first) welcome(); lastImport = before;
    var mny = function (v) { return rs(v); }, line = function (t, f, a) { return '<tr' + (Math.abs(f - a) > .5 ? ' class="off"' : '') + '><td>' + t + '</td><td>' + mny(f) + '</td><td>' + mny(a) + '</td></tr>'; };
    var html = '<h2>Salary filled</h2>' + S.w.map(function (x) { return '<p class="err">' + esc(x) + '</p>'; }).join('') + '<p><b>' + K.months.length + (K.months.length === 1 ? ' month' : ' months') + ' found</b>' + (K.months.length ? ': ' + K.months.join(', ') : '') + '.' + (K.missing.length && K.months.length ? '<br><b>Estimated, not in the file:</b> ' + K.missing.join(', ') + '.' : '') + '</p>' +
      '<table class="cmp"><tr><th></th><th>File</th><th>App</th></tr>' + line('Gross' + (K.arrears ? ', with arrears' : ''), K.file.gross, K.app.gross) + line('Deductions', K.file.gross - K.file.net, K.app.gross - K.app.net) + line('Net', K.file.net, K.app.net) + '</table>' +
      (K.bad.length ? '<div class="note"><b>These differ from the file:</b><ul>' + K.bad.map(function (x) { return '<li>' + x.label + ': gross ' + rs(x.app.gross) + ' in the app, ' + rs(x.file.gross) + ' in the file. Net ' + rs(x.app.net) + ' in the app, ' + rs(x.file.net) + ' in the file.</li>'; }).join('') + '</ul>' + (notes.clash.length && kept ? 'You kept your own amounts, so a difference is expected.' : 'Please check these under Salary.') + '</div>' : '<p>\u2713 Gross and net agree with the file' + (K.months.length ? ' in every month' : '') + '.</p>') +
      (S.d.diffs.length ? '<div class="note"><b>The file itself does not add up here:</b><ul>' + S.d.diffs.map(function (x) { return '<li>' + x.when + (x.type ? ', ' + esc(x.type) : '') + ': ' + (x.what === 'gross' ? 'the earnings come to ' + rs(x.cols) + ', but the gross is ' + rs(x.file) : 'gross minus deductions is ' + rs(x.cols) + ', but the net is ' + rs(x.file)) + '. Difference ' + rs(Math.abs(x.gap)) + '.' + (x.what === 'gross' ? (x.gap > 0 ? ' It is counted as Other allowance.' : ' The app uses the earnings.') : (x.gap < 0 ? ' It is counted as Other deduction.' : ' The app uses the deductions.')) + '</li>'; }).join('') + '</ul></div>' : '') +
      '<p>Gross for ' + ys(DB.fy) + ': <b>' + rs(c.salary.total.gross) + '</b><br>Estimated tax in the new regime: <b>' + rs(c['new'].due) + '</b><br>Estimated tax in the old regime: <b>' + rs(c.old.due) + '</b></p><p><b>Please check</b></p><ul>' + notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '' + (R.act === 2025 && E.drawn(p).some(function (d) { return d.ask; }) ? '<li>Confirm the month with which the arrears were paid, under Salary. Form 130 needs it for the correct quarter.</li>' : '') + (E.drawn(p).some(function (d) { return d.auto && !d.paid; }) ? '<li>The file has no payment date for the arrears. For the quarters of Form 130 the app takes the month of the file, and ' + R.months[0] + ' for older arrears. You can change this under Salary.</li>' : '') + (E.hraParts(p).some(function (x) { return x.st === 'ask'; }) ? '<li>' + ASKHRA + ' Enter it with the arrears under Salary.</li>' : '') + ((p.arr || []).length ? '<li>You also typed arrears by salary month. If the file has the same money, remove one of them.</li>' : '') + '<li>Add rent, other income and any other savings under Savings.</li></ul><div class="row"><button type="button" class="btn" data-go="salary" data-shut="1">See all months</button><button type="button" class="btn solid" data-go="tax" data-shut="1">See the tax</button><button type="button" class="btn" data-again="1">Choose the bills that count</button><button type="button" class="btn" data-unslip="1">Undo this upload</button><button type="button" class="btn" data-close>Close</button></div>';
    filled = { html: html, name: S.name, tables: S.tables, map: S.map, at: p.upCsvAt, after: JSON.stringify(p) }; closeSheet(); if (tab === 'details' && !first) rerender();
    // the page opens only when something is wrong: a gross that differs, or a row that could not be read
    if (S.d.lost || K.bad.some(function (x) { return Math.abs(x.file.gross - x.app.gross) > .5; })) sheet(html); else snack((K.months.length ? K.months.length + ' salary bills' : 'Bills') + (rows.length ? ' and ' + rows.length + ' arrears bills' : '') + ' are filled.'), S.look || party('E-BILL uploaded', 1);
  }
  function seen() { if (!filled) return; sheet(filled.html); if (!lastImport || JSON.stringify(p) !== filled.after) { // no undo after other changes: they would be lost
      var u = $('[data-unslip]'); if (u) u.remove(); } }
  function again() { var o = filled || (p.src && { name: p.src.n, tables: p.src.t, map: p.src.m, at: p.upCsvAt }); if (!o) return; slip = { name: o.name, tables: o.tables, map: Object.assign({}, o.map), look: true, at: o.at }; readSlip(); }
  function unslip() { if (!lastImport) return closeSheet(); p = JSON.parse(lastImport); lastImport = null; filled = null; closeSheet(); c = E.compute(p); if (first) { save(); return welcome(); } show(tab); snack('The upload is undone'); }
  function colName(k) { var n = k === 'asPay' ? 'Earning, as in the file' : k === 'asDed' ? 'Deduction, as in the file' : k === 'per' ? 'Months of the arrears' : k === 'paid' ? 'Payment date' : ''; Payslip.CHOICES.forEach(function (g) { g[1].forEach(function (o) { if (o[0] === k) n = o[1]; }); }); return n; }
  function clashText(x, Q) { if (x.k === 'removed') return Q.months[x.m] + ': you removed this month.'; var n = ED.filter(function (f) { return f[0] === x.k; })[0], pc = /Pct$/.test(x.k), v = function (a) { return a === '' ? 'empty' : pc ? a + '%' : rs(a); }; return (x.m === undefined ? x.k : Q.months[x.m] + ', ' + (n ? n[1].replace(' %', '') : x.k)) + ': yours ' + v(x.mine) + ', file ' + v(x.file); }

  // ---------- document viewer
  /* Form 130 waits until the user has confirmed the month of every arrears amount, or the file has its payment date: without it the quarters
     would be wrong, or an amount would be put in a quarter without a word. Nothing else stops a form. next = what to open after that. */
  var asks = null;
  function noMonth(next) {
    var L = R.act !== 2025 ? [] : E.drawn(p).filter(function (d) { return d.ask; }); if (!L.length) return false; asks = { L: L, next: next };
    var far = L.filter(function (d) { return d.o; }).length, set = L.filter(function (d) { return d.m !== null; }).length;
    var T = L.map(function (d, i) { return '<label style="margin-bottom:12px"><span><b>' + esc(d.label) + '</b>, ' + rs(d.amt) + '</span>' + monthPick('data-cm="' + i + '"', d.m === null ? '' : d.m) + '<small class="hn">' + (d.typed ? 'Choose the month.' : monthSay(d)) + '</small></label>'; }), some = function (f) { return T.filter(function (x, i) { return f(L[i]); }).join(''); };
    sheet('<h2>Months of the arrears</h2>' + (set ? '<p><b>The app has filled the month of ' + (set === L.length ? (set === 1 ? 'the arrears amount' : 'all ' + set + ' arrears amounts') : set + ' of ' + L.length + ' arrears amounts') + '.</b>' + (set === L.length ? ' You can just tap Confirm.' : '') + '</p>' : '') +
      '<p class="help">Form 130 shows arrears in the quarter in which they were paid. Your file has no payment date in this tax year' + (far ? ', so arrears of earlier months are put with the salary of ' + R.months[0] + ', paid in ' + PAY(0) : '') + '. This does not change your total tax, only the quarters in the draft of Form 130. The DDO checks it.</p>' + some(function (d) { return d.m === null; }) +
      (far > 1 ? '<label style="margin:14px 0"><span><b>Earlier arrears: paid with the salary of</b></span>' + monthPick('id="cmAll"', '0') + '</label>' : '') +
      (set ? '<details id="cmMore"><summary class="btn" style="display:flex;align-items:center;margin:10px 0 14px">See or change each month</summary>' + some(function (d) { return d.m !== null; }) + '</details>' : '') +
      '<p class="err" id="cmErr"></p><div class="row"><button type="button" class="btn" data-close>Cancel</button><button type="button" class="btn solid" data-cmok="1">Confirm</button></div>'); return true;
  }
  function monthsOk() {
    var S = all('[data-cm]'); if (S.some(function (s) { return s.value === ''; })) { $('#cmErr').textContent = 'Choose the month of each amount.'; if ($('#cmMore')) $('#cmMore').open = true; return; }
    p.drawn = Object.assign({}, p.drawn); S.forEach(function (s) { var d = asks.L[+s.getAttribute('data-cm')]; if (d.typed) p.arr[d.i].m = s.value; else p.drawn[d.key] = s.value; });
    var next = asks.next; asks = null; closeSheet(); if (tab === 'salary') lists(); refresh(); next();
  }
  /* A form as a PDF to WhatsApp. The number is the Mobile Number of the Employee Details on Home. The user can also choose the contact in WhatsApp, and taps Send there */
  var toSend = null, busyWa = 0;
  function waitWa(on) { clearInterval(busyWa); busyWa = 0; if (on) { var n = 0; snack('Making the PDF for WhatsApp...'); busyWa = setInterval(function () { if (!DB || ++n > 60) return waitWa(false); snack('Please wait. Making the PDF for WhatsApp...'); }, 2500); } }
  function sendWa(k, num) {
    if (busyWa) return;
    if (k !== 'all' && k !== 'rent' && k !== 'ifmis' && !c.salary.total.gross) { snack('Upload the E-BILL file first.'); return; }
    if (k === 'ifmis' && !(p.ifmis && p.ifmis.length) && !(p.hist && p.hist.length)) return show('details'); if (k === 'rent' && !c.hra.rent) return show('savings');
    if ((k === 'cert' || k === 'all') && noMonth(function () { sendWa(k, num); })) return;
    toSend = k;
    if (!num) return sheet('<h2>Send on WhatsApp</h2><p>' + (k === 'all' ? 'All forms' : docTitle(k)) + ', as a PDF</p><button type="button" class="btn solid wto" data-wato="pick">Choose a contact</button><button type="button" class="btn wto" data-wato="mine">Send to my number</button><button type="button" class="btn wto" data-close>Cancel</button>');
    var pick = num === 'pick'; if (num === 'mine') num = ''; if (!pick) num = String(num || (Link.p && Link.p.mobile) || '').replace(/\D/g, '').slice(-10);
    if (!pick && !/^[6-9]\d{9}$/.test(num)) return sheet('<h2>WhatsApp number</h2><p>There is no Mobile Number in Employee Details on Home. Type the number for this form.</p><label><span>WhatsApp number</span><input id="waNo" inputmode="numeric" maxlength="10" autocomplete="off" value="' + esc(p.mobile || '') + '"></label><p class="err" id="waErr"></p><div class="row"><button type="button" class="btn" data-close>Cancel</button><button type="button" class="btn solid" data-wago="1">Send</button></div>');
    keepDone(); waitWa(true); var land = k === 'salary' || k === 'ifmis', nm = fileName(k);
    ready(F[k](E.printable(p), c)).then(function (h) { if (!DB) return; h = F.redate(h); if (window.Extra) Extra.whatsapp(nm, h, land, pick ? '' : num); else { waitWa(false); snack('WhatsApp opens in the Android app. Number: ' + num); } }).catch(function () { window.sentTo('fail'); });
  }
  window.sentTo = function (r) { waitWa(false); if (DB) snack(r === 'ok' ? 'WhatsApp is open. Choose the contact and tap Send.' : r === 'none' ? 'WhatsApp is not on this phone. Choose another app.' : r === 'busy' ? 'Please wait. The last PDF is not ready yet.' : 'The PDF could not be made. Use View and print.'); };
  /* The form opens in its own tab and is printed from there: phones print the whole page when a frame is printed */
  function webPrint(d) {
    var w = window.open('', '_blank'); if (!w) { $('#viewer iframe').contentWindow.print(); return; }
    w.document.open(); w.document.write(d.html.replace(/<head[^>]*>/i, function (m) { return m + '<base href="' + location.href.split('#')[0] + '">'; })); w.document.close(); w.document.title = d.f;
    var go = function () { setTimeout(function () { w.focus(); w.print(); }, 250); }; (w.document.fonts ? w.document.fonts.ready : Promise.resolve()).then(go, go);
  }
  function keepDone() { p.doneAt = Date.now(); save(); }
  function allForms() {
    if (noMonth(allForms)) return; keepDone(); var b = $('[data-all]'); if (b) b.disabled = true;
    ready(F.all(E.printable(p), c)).then(function (h) { if (b) b.disabled = false; if (!DB) return; doc = { k: 'all', t: 'All forms', f: fileName('all'), land: 0, html: h }; if (A) A.print(doc.f, h, false); else view(); });
  }
  function openDoc(k) {
    if (k === 'ifmis' && !(p.ifmis && p.ifmis.length) && !(p.hist && p.hist.length)) { show('details'); return; }
    if (k === 'rent' && !c.hra.rent) { show('savings'); return; }
    if (k === 'cert' && noMonth(function () { openDoc(k); })) return;
    keepDone(); var q = E.printable(p); ready(F[k](q, c)).then(function (h) { if (!DB) return; doc = { k: k, t: docTitle(k), f: fileName(k), land: k === 'salary' || k === 'ifmis', html: h }; view(); });
  }
  function view() {
    wide = false;
    $('#vTitle').textContent = doc.t; $('#viewer').hidden = false;
    var f = $('#viewer iframe'); f.onload = fit; f.srcdoc = doc.html;
  }
  /* Lays the form out on a hidden sheet, makes every page fit, and gives back the finished file. */
  function ready(html) {
    return new Promise(function (ok) {
      var f = document.createElement('iframe'), over = false; f.className = 'lay'; f.title = 'Preparing'; f.setAttribute('aria-hidden', 'true');
      function end() { if (over) return; over = true; var out = html; try { F.fit(f.contentDocument); out = '<!DOCTYPE html>' + f.contentDocument.documentElement.outerHTML; } catch (x) {} f.remove(); ok(out); }
      f.onload = function () { var fs = f.contentDocument.fonts; (fs ? fs.ready : Promise.resolve()).then(end, end); setTimeout(end, 4000); };
      f.srcdoc = html; document.body.appendChild(f);
    });
  }
  function fit() {
    if (!doc) return; var f = $('#viewer iframe'), w = doc.land ? 1123 : 794, s = wide ? 1 : Math.min(1, ($('.vbody').clientWidth - 20) / w), h = 3600;
    f.style.width = w + 'px'; f.style.height = '10px'; try { h = Math.max(doc.land ? 794 : 1123, f.contentDocument.documentElement.scrollHeight); } catch (x) {}
    f.style.height = h + 'px'; f.style.transform = 'scale(' + s + ')'; var b = $('.vscale'); b.style.width = w * s + 'px'; b.style.height = h * s + 'px'; $('#vZoom').textContent = wide ? 'Fit' : 'Full size'; $('#vZoom').hidden = !wide && s === 1;
  }

  // ---------- events
  document.addEventListener('input', function (ev) {
    var t = ev.target, k = t.getAttribute('data-k'), l = t.getAttribute('data-l');
    if (t.hasAttribute('data-ar')) return arSum();
    if (t.id === 'ask') { A.setAsk(t.checked); return about(); }
    if (t.id === 'cmAll') { if (t.value !== '') all('[data-cm]').forEach(function (s) { if (asks.L[+s.getAttribute('data-cm')].o) s.value = t.value; }); return; }
    if (t.id === 'fy') { save(); use(DB.cur, t.value); return show(tab); }
    if (t.hasAttribute('data-up')) { var q = t.selectionStart; t.value = t.value.toUpperCase(); t.setSelectionRange(q, q); }
    var im = t.getAttribute('inputmode'); if (im === 'decimal' || im === 'numeric') { var v = t.value.replace(im === 'decimal' ? /[^0-9.]/g : /\D/g, ''); if (v !== t.value) t.value = v; }
    if (t.tagName === 'TEXTAREA' && /[\r\n]/.test(t.value)) t.value = t.value.replace(/[\r\n]+/g, ' ');
    if ($('#gErr')) $('#gErr').textContent = '';
    if (t.id === 'hq') { $('#hl').innerHTML = histRows(t.value); return; }
    if (t.hasAttribute('data-mt')) { mtax = t; return; }
    if (k) { p[k] = t.type === 'checkbox' ? t.checked : t.value; refresh(); if (t.tagName === 'TEXTAREA') { grow(t); seeBox(); } }
    if (t.hasAttribute('data-dr')) { p.drawn = Object.assign({}, p.drawn); p.drawn[t.getAttribute('data-dr')] = t.value; refresh(); }
    if (t.hasAttribute('data-hd')) { p.hraDa = Object.assign({}, p.hraDa); p.hraDa[t.getAttribute('data-hd')] = { v: t.value, r: E.hraKey(p) }; refresh(); }
    if (l) { var li = p[l][+t.getAttribute('data-i')]; li[t.getAttribute('data-f')] = t.value; if (t.getAttribute('data-f') === 'hd') li.hr = E.hraKey(p); refresh(); }
  });
  // A tap anywhere in a box opens it. Until the tap ends, the box that is open now stays as it is, so that nothing moves under the finger
  document.addEventListener('mousedown', function (ev) { if (ev.target.closest('.fd') && !ev.target.hasAttribute('data-k')) ev.preventDefault(); });
  document.addEventListener('click', function (ev) {
    var d = ev.target.closest('.fd'), e = d && $('[data-k]', d); if (!d || ev.target === e) return; ev.preventDefault(); e.focus();
    if (e.tagName === 'TEXTAREA') e.setSelectionRange(e.value.length, e.value.length); else try { e.showPicker(); } catch (x) {}
  });
  document.addEventListener('focusin', function () { setTimeout(function () { keys(); seeBox(); }, 0); });
  document.addEventListener('focusout', function (ev) {
    setTimeout(keys, 0); var t = ev.target; if (!p || !t.getAttribute || t.getAttribute('data-k') !== 'payScale' || t.value !== p.payScale) return;
    var v = Files.scale(t.value); if (v !== t.value) { p.payScale = t.value = v; refresh(); grow(t); }
  });
  // Enter goes to the next box
  document.addEventListener('keydown', function (ev) { if (ev.key !== 'Enter' || !ev.target.matches('.dz textarea')) return; ev.preventDefault(); var L = all('.dz [data-k]'), n = L[L.indexOf(ev.target) + 1]; if (n) n.focus(); else ev.target.blur(); });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target.id && ev.target.closest('#gate') && $('[data-g=reg]')) $('[data-g=reg]').click(); });
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button,a'); if (ev.target.className === 'shade') return closeSheet(); if (!b) return;
    var a = function (n) { return b.getAttribute('data-' + n); };
    if (b.tagName === 'A') { ev.preventDefault(); if (A) A.open(b.href); else window.open(b.href); return; }
    if (a('upd')) return void (A && A.update && A.update()); if (a('g')) return gateAct(a('g')); if (a('lock')) { A.lock(); return window.lockApp(); }
    if (b.id === 'who') return people(); if (b.id === 'info') return about(); if (b.id === 'fresh') return nextOne(); if (b.id === 'hist') return people(); if (b.id === 'vWa') return doc && sendWa(doc.k); if (a('wa')) return sendWa(a('wa')); if (a('wato')) { closeSheet(); return sendWa(toSend, a('wato')); } if (a('wago')) { var wn = $('#waNo').value.replace(/\D/g, ''); if (!/^[6-9]\d{9}$/.test(wn)) { $('#waErr').textContent = 'Enter a 10-digit number.'; return; } closeSheet(); return sendWa(toSend, wn); } if (a('next')) return nextOne(); if (a('ddook')) { p.ddoChk = ''; save(); paint(); return snack('DDO details are checked'); } if (a('ddogo')) { $('#ddoSay').scrollIntoView({ block: 'start' }); return; }
    if (b.id === 'vClose') return void ($('#viewer').hidden = true); if (b.id === 'vZoom') { wide = !wide; return fit(); }
    if (b.id === 'vPrint') { doc.html = F.redate(doc.html); if (!A) all('.day', $('#viewer iframe').contentDocument).forEach(function (x) { x.textContent = F.today(); }); if (A) A.print(doc.f, doc.html, !!doc.land); else webPrint(doc); return; }
    if (a('src')) return sources(); if (a('pick')) return pick(); if (a('slip')) return slipApply(); if (a('slnew')) { var sl = slip; addNew(); slip = sl; return readSlip(); } if (a('wipe')) return wipe(a('wipe') === 'all'); if (a('unslip')) return unslip(); if (a('seen')) return seen(); if (a('again')) return again(); if (a('pdfok')) return pdfApply(); if (a('pid')) { pdfd.to = a('pid'); return pdfNow(); } if (a('shut')) closeSheet();
    if (a('cmok')) return monthsOk(); if (a('cfall')) { p.drawn = Object.assign({}, p.drawn); E.drawn(p).forEach(function (d) { if (!d.typed && d.ask && d.m !== null) p.drawn[d.key] = String(d.m); }); refresh(); return snack('All months are confirmed'); } if (a('cf')) { var cf = a('cf'); E.drawn(p).forEach(function (d) { if (d.key === cf && d.m !== null) { p.drawn = Object.assign({}, p.drawn); p.drawn[cf] = String(d.m); } }); return refresh(); }
    if (a('go')) { first = false; return show(a('go')); }
    if (a('m') !== null) return editMonth(+a('m')); if (a('ok') !== null) return saveMonth(+a('ok'));
    if (a('reset') !== null) { mark(); var rm = a('reset'), of = (p.ovFile || {})[rm]; if (of) p.ov[rm] = Object.assign({}, of); else delete p.ov[rm]; closeSheet(); return refresh(); }
    if (a('reg')) return choose(a('reg'), ev.detail > 0);
    if (a('doc')) { closeSheet(); return openDoc(a('doc')); }
    if (a('all')) return allForms();
    if (a('don')) { p.donSeen = '1'; save(); return rerender(); }
    if (a('undo')) return undoLast();
    if (a('mdel') !== null) { mark(); p.del = p.del || {}; p.del[a('mdel')] = 1; refresh(); return snack(R.months[+a('mdel')] + ' is removed', true); }
    if (a('mback') !== null) { mark(); delete p.del[a('mback')]; refresh(); return snack(R.months[+a('mback')] + ' is back', true); }
    if (a('add')) { var L = a('add'); if (L === 'arr') p.arr = (p.arr || []).concat({ d: '', amt: '', m: '', cps: '', gov: '' }); else p[L].push({ t: L === 'c80' ? R.c80[0] : R.via[0][0], amt: '' }); lists(); return refresh(); }
    if (a('del')) { p[a('del')].splice(+a('i'), 1); lists(); return refresh(); }
    if (a('use') !== null) { save(); use(tidyList(+a('use')), E.LAST); closeSheet(); return show('details'); }
    if (a('new')) { addNew(); return show('details'); }
    if (a('rm') !== null) { var i = +a('rm'); return sheet('<h2>Delete ' + esc(nameOf(i)) + '?</h2><p>All entries for this employee, in every year, will be removed from this browser. This cannot be undone.</p><div class="row"><button type="button" class="btn" data-close>Keep</button><button type="button" class="btn danger" data-rmok="' + i + '">Delete</button></div>'); }
    if (a('rmok') !== null) { var j = +a('rmok'), cur = DB.cur; DB.list.splice(j, 1); if (!DB.list.length) DB.list.push({ c: {}, y: {} }); use(j < cur ? cur - 1 : Math.min(cur, DB.list.length - 1), DB.fy); closeSheet(); return show(tab); }
    if (b.hasAttribute('data-close')) closeSheet();
  });
  keys(); window.addEventListener('resize', function () { keys(); oneLine(); grow(); seeBox(); if (doc && !$('#viewer').hidden) fit(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { oneLine(); grow(); });
  // Android back button: returns true when the page handled it
  window.onBack = function () { if (!$('#sheet').hidden) { closeSheet(); return true; } if (!$('#viewer').hidden) { $('#viewer').hidden = true; return true; } if (!$('#gate').hidden) return false; if (tab !== 'details') { show('details'); return true; } return false; };
  // The website opens with a short introduction, and next time directly when something is saved
  window.openTax = function () { document.body.classList.remove('hello'); start(); };
  document.addEventListener('click', function (ev) { var b = ev.target.closest && ev.target.closest('[data-wipe]'); if (!b) return; ev.stopImmediatePropagation(); if (b.getAttribute('data-wipe') === '1') { b.textContent = 'Tap again to delete'; b.setAttribute('data-wipe', '2'); return; } clearTimeout(later); later = 0; DB = null; try { localStorage.removeItem(KEY); } catch (x) {} location.replace(location.href.split('#')[0]); }, true);
  $('#openTax').onclick = window.openTax;
  var had = null; try { had = localStorage.getItem(KEY); } catch (x) {} if (had || location.hash === '#open') window.openTax();
})();
