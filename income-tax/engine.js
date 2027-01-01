/* Salary and tax calculation. No screen code here, so it can be tested alone. */
var Engine = (function () {
  var Y = typeof YEARS !== 'undefined' ? YEARS : require('./rules.js').YEARS, LAST = '2026-27';
  function rules(p) { return Y[p && p.fy] || Y['2025-26']; }
  function n(v) { v = parseFloat(v); return isFinite(v) ? v : 0; }
  function pos(v) { return Math.max(0, n(v)); }
  function rnd(v) { return Math.round(v + 1e-7); }
  function r10(v) { return Math.round((v + 1e-7) / 10) * 10; }

  function blank(fy) {
    fy = fy || LAST;
    return { fy:fy,mobile:'',email:'',ownerRel:'',copied:'',upPdf:'',upCsv:'',ifmis:[],ovFile:{},name:'',empId:'',desig:'',school:'',tsgli:'',pension:'CPS',pran:'',pan:'',age:'lt60',dob:'',addr:'',pin:'',dis:'none',payScale:'',ddoCode:'',auto:{},
      ddoName:'',ddoDesig:'',tan:'',ddoOffice:'',ddoAddr:'',ddoPin:'',ddoEmail:'',ddoPhone:'',ddoPan:'',
      basicJan:'',incMonth:'',aasMonth:'',proMonth:'',proSteps:'2',hraPct:'11',irPct:String(Y[fy].ir),
      pp:'',ts:'',hm:'',cca:'',phc:'',other:'',gpf:'',tsgliAmt:'',gis:'',ehs:'',empPct:'10',tds:'',
      ewf:'20',flag:'100',green:'300',ewfM:'0',flagM:'9',greenM:'1',claimFunds:Y[fy].act === 1961,claimEwf:'',claimFlag:'',claimGreen:'',
      slDays:'',slMonth:'',ov:{},del:{},
      daCash:'',odAmt:'',odName:'',
      arrPay:'',arrDa:'',arrHra:'',arrCps:'',arrCredit:'',feeConc:'',arrMore:[],arrGov:null,arr:[],arrOld:'',drawn:{},hraDa:{},
      rent:'',rentFrom:'0',rentTo:'11',owner:'',ownerAddr:'',ownerPan:'',ownerUid:'',metro:false,
      intBank:'',intSav:'',otherInc:'',rentIn:'',hlSelf:'',hlLet:'',lnSName:'',lnSAddr:'',lnSKind:'a',lnSPan:'',lnLName:'',lnLAddr:'',lnLKind:'a',lnLPan:'',
      c80:[],via:[],extraNps:'',relief:'',otherTds:'',regime:'' };
  }

  /* Date of birth as [year, month, day], or null when it is empty or not a real date */
  function born(p) {
    var a = /^(\d{4})-(\d\d)-(\d\d)$/.exec(p.dob || ''); if (!a) return null;
    var d = new Date(+a[1], +a[2] - 1, +a[3]); return d.getMonth() === +a[2] - 1 && +a[1] >= 1900 && d <= new Date() ? [+a[1], +a[2], +a[3]] : null;
  }
  /* Age group on 31 March of the year. A birthday on 1 April counts as reached on 31 March. Without a date of birth the age is taken as below 60. */
  function ageOf(p) {
    var b = born(p); if (!b) return 'lt60';
    var a = rules(p).y + 1 - b[0] - (b[1] > 4 || (b[1] === 4 && b[2] > 1) ? 1 : 0); return a >= 80 ? 's80' : a >= 60 ? 's60' : 'lt60';
  }
  /* True only when all 12 months are bills from the payslip file, not removed and not edited by hand */
  function actual(p) {
    var have = {}; (p.ifmis || []).forEach(function (x) { if (x.k === 'salary') have[x.m] = 1; });
    for (var m = 0; m < 12; m++) if (!have[m] || (p.del && p.del[m]) || JSON.stringify((p.ov || {})[m] || {}) !== JSON.stringify((p.ovFile || {})[m] || {})) return false;
    return true;
  }
  /* The bills of one kind in the payslip file, or null when the total was changed by hand. The key names one bill. */
  function fileBills(p, kind, amt) {
    var seen = {}, rows = (p.ifmis || []).filter(function (r) { return r.k === kind; }); if (!amt || !rows.length || Math.abs(rows.reduce(function (a, r) { return a + r.v[8]; }, 0) - amt) >= .5) return null;
    return rows.map(function (r) { var o = r.x && r.x.o, k = kind + ':' + (o ? 'o' + o : r.m) + ':' + r.v[8]; seen[k] = (seen[k] || 0) + 1; return { key: k + ':' + seen[k], t: r.x && r.x.t || '', o: o || 0, f: o || (r.m === null ? 0 : rules(p).y * 12 + 2 + r.m), m: r.m, amt: r.v[8], da: kind === 'arr' ? r.v[1] : kind === 'fee' ? 0 : r.v[8], per: r.x && r.x.per, paid: r.x && r.x.paid }; });
  }
  /* Every amount that is not regular salary, with its salary month (0 = March, paid in April), or null when it was not chosen yet.
     Until December 2026 the app showed the pay month instead (0 = April). The saved numbers are the same, so nothing had to be converted and every amount stays in its quarter. */
  function drawn(p) {
    var R = rules(p), D = p.drawn || {}, out = [];
    /* m = month of the file, which is the salary month. paid = the payment date of the file (year * 12 + month): April is paid with the salary of March, month 0.
       ask = the user has to confirm the month: the file has no payment date in this tax year. Until then m is only what the file suggests, and Form 130 waits. */
    function put(key, label, amt, src, m, da, per, paid, f, o) {
      var own = D[key] !== undefined && D[key] !== '', on = paid ? paid - R.y * 12 - 3 : -1, dated = on >= 0 && on < 12; if (dated) m = on; var auto = !own && m !== undefined && m !== null;
      out.push({ key: key, src: src || key, label: label, amt: amt, m: own ? +D[key] : auto ? m : null, auto: auto, ask: !own && !dated && (!auto || !!paid), dated: dated ? on : null, paid: paid, da: da || 0, per: per, f: f, o: o });
    }
    function old(key, kind, label, amt, da) { // da = the DA in it
      if (!amt) return; var L = fileBills(p, kind, amt); if (!L) return put(key, label, amt, key, undefined, da);
      L.forEach(function (b) { put(b.key, (b.t || label) + ' (E-BILL file: ' + (b.o ? monthName(b.o) : b.m === null ? 'no month' : R.months[b.m]) + ')', b.amt, key, b.o ? 0 : b.m, b.da, b.per, b.paid, b.f, b.o); });
    }
    old('arrCredit', 'adj', 'DA adjustment to ' + p.pension, pos(p.arrCredit), pos(p.arrCredit));
    old('daCash', 'da', 'DA arrears', pos(p.daCash), pos(p.daCash));
    old('arr', 'arr', 'Other arrears', pos(p.arrPay) + pos(p.arrDa) + pos(p.arrHra), pos(p.arrDa));
    old('feeConc', 'fee', 'Children fee concession', pos(p.feeConc));
    salary(p).extras.forEach(function (r) { if (r.sl && r.gross) put('sl', r.label, r.gross); });
    (p.arr || []).forEach(function (x, i) { if (pos(x.amt)) out.push({ typed: true, i: i, da: pos(x.amt), src: 'typed' + i, label: x.d || 'Arrears', amt: pos(x.amt), m: x.m === '' || x.m === undefined ? null : +x.m, ask: x.m === '' || x.m === undefined }); });
    return out;
  }
  /* HRA, rule 279 of the Income-tax Rules, 2026: the salary "due to the assessee for the relevant period", the rented months of the tax year, with DA.
     So the DA arrears of those months count there, and arrears of earlier years do not. One entry for each arrears amount with DA in it. The part comes from the user,
     or from the months written in the file when all of them are rented months. The app never guesses it: "ask" counts as 0. */
  function hraKey(p) { return +p.rentFrom + '-' + +p.rentTo; }
  function hraParts(p) {
    var R = rules(p), a = R.y * 12 + 2 + +p.rentFrom, b = R.y * 12 + 2 + +p.rentTo; if (R.act !== 2025 || !pos(p.rent) || a > b) return [];
    return drawn(p).filter(function (d) { return d.da > 0; }).map(function (d) {
      var x = d.typed ? p.arr[d.i] : 0, s = d.typed ? { v: x.hd, r: x.hr } : (p.hraDa || {})[d.key] || {}, v = s.v === undefined || s.v === null ? '' : String(s.v).trim(), o = { key: d.typed ? 'typed' + d.i : d.key, max: d.da, amt: 0, per: d.per, st: 'ask' };
      if (v !== '') { if (s.r !== hraKey(p)) o.st = 'months'; else if (pos(v) > d.da + .001) o.st = 'over'; else { o.st = 'own'; o.amt = pos(v); } }
      else if (d.per) { if (d.per[0] >= a && d.per[1] <= b) { o.st = 'file'; o.amt = d.da; } else if (d.per[1] < a || d.per[0] > b) o.st = 'none'; }
      return o; });
  }
  function monthName(n) { return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][n % 12] + ' ' + Math.floor(n / 12); }
  /* Name of an arrears row with its salary month or months, for the printed statements */
  function rowName(p, r) {
    if (r.src === 'arr') { var kinds = (fileBills(p, 'arr', pos(p.arrPay) + pos(p.arrDa) + pos(p.arrHra)) || []).map(function (b) { return b.t || r.label; }).filter(function (x, i, a) { return a.indexOf(x) === i; }); if (kinds.length && kinds.length < 4) r = Object.assign({}, r, { label: kinds.join(', ') }); }
    if (!r.src || r.src === 'feeConc' || r.src === 'more' || rules(p).act !== 2025) return r.label;
    var M = rules(p).months, L = drawn(p).filter(function (d) { return d.src === r.src; }), by = {}, order = [];
    if (L.some(function (d) { return d.o; })) { // bills of earlier months: the months of the file, before this tax year and in it
      return r.label + ' (' + [L.filter(function (d) { return d.o; }), L.filter(function (d) { return !d.o; })].filter(function (l) { return l.length; }).map(function (l) { var fs = l.map(function (d) { return d.f; }).filter(Boolean), a = Math.min.apply(null, fs), b = Math.max.apply(null, fs); return (fs.length ? 'months ' + monthName(a) + (a === b ? '' : ' to ' + monthName(b)) : 'no month') + ': ' + Math.round(l.reduce(function (t, d) { return t + d.amt; }, 0)).toLocaleString('en-IN'); }).join('; ') + ')';
    }
    L.forEach(function (d) { var k = d.m === null ? 99 : d.m; if (by[k] === undefined) { by[k] = 0; order.push(k); } by[k] += d.amt; });
    order.sort(function (a, b) { return a - b; }); if (!order.length) return r.label;
    function mon(k) { return k === 99 ? 'not chosen' : M[k]; }
    if (order.length === 1) return r.label.indexOf(mon(order[0])) >= 0 ? r.label : r.label + ' (salary month ' + mon(order[0]) + ')';
    return r.label + ' (salary months ' + order.map(function (k) { return mon(k) + ': ' + Math.round(by[k]).toLocaleString('en-IN'); }).join('; ') + ')';
  }
  function hasArrears(p) { return pos(p.arrCredit) + pos(p.daCash) + pos(p.arrPay) + pos(p.arrDa) + pos(p.arrHra) > 0 || (p.arr || []).some(function (x) { return pos(x.amt) > 0; }); }
  /* True when the arrears include months before this tax year's salary: the user says so, or the file states those months. Never guessed. */
  function oldArrears(p) { var first = rules(p).y * 12 + 2; return hasArrears(p) && (p.arrOld ? p.arrOld === 'Y' : drawn(p).some(function (d) { return d.per && d.per[0] < first; })); }
  /* True when the new regime taxable income is above the rebate limit only because of the arrears */
  function overByArrears(p, c) {
    var R = rules(p), top = R.rebateNew.limit; if (R.act !== 2025 || !hasArrears(p) || (c || compute(p))['new'].taxable <= top) return false;
    return compute(Object.assign({}, p, { arrCredit: '', daCash: '', arrPay: '', arrDa: '', arrHra: '', arrCps: '', arr: [] }))['new'].taxable <= top;
  }
  /* Amount paid in each quarter. Salary of March is paid in April, so months 0 to 2 are the first quarter. Government CPS is not paid to the employee and is not here. */
  function quarters(p, S) {
    var q = [0, 0, 0, 0]; S.rows.forEach(function (r, i) { q[Math.floor(i / 3)] += r.gross; });
    drawn(p).forEach(function (d) { if (d.m !== null) q[Math.floor(d.m / 3)] += d.amt; }); return q;
  }
  /* Income tax cut in each of the 12 pay months (0 = salary of March, paid in April), with the tax cut from arrears bills in their salary month */
  function taxMonths(p, S) {
    var t = S.rows.map(function (r) { return r.tds; }), at = {}; drawn(p).forEach(function (d) { at[d.key] = d.m; }); moreCuts(p).forEach(function (x) { var k = at[x.key]; t[k === undefined || k === null ? 0 : k] += x.tds || 0; }); return t;
  }
  /* Tax and other cuts in the arrears bills of the file. They count only while that bill's amount is still in the arrears boxes. */
  function moreCuts(p) {
    if (!(p.arrMore || []).length) return []; var ok = {};
    [['adj', pos(p.arrCredit)], ['da', pos(p.daCash)], ['arr', pos(p.arrPay) + pos(p.arrDa) + pos(p.arrHra)], ['fee', pos(p.feeConc)]].forEach(function (k) { (fileBills(p, k[0], k[1]) || []).forEach(function (b) { ok[b.key] = 1; }); });
    return p.arrMore.filter(function (x) { return ok[x.key]; });
  }
  /* Months that are not in the uploaded payslip file, when there is one */
  function estimated(p) {
    var have = {}, any = false, out = {}; (p.ifmis || []).forEach(function (x) { if (x.k === 'salary') have[x.m] = any = true; });
    if (any) for (var m = 0; m < 12; m++) if (!have[m]) out[m] = 1; return out;
  }
  var STATE = /\b(telangana|andhra\s*pradesh|karnataka|maharashtra|tamil\s*nadu|kerala|goa|gujarat|rajasthan|punjab|haryana|himachal\s*pradesh|uttar\s*pradesh|uttarakhand|madhya\s*pradesh|chhattisgarh|odisha|orissa|bihar|jharkhand|west\s*bengal|assam|sikkim|tripura|manipur|mizoram|meghalaya|nagaland|arunachal\s*pradesh|delhi|puducherry|pondicherry|chandigarh|ladakh|jammu|TS|TG|AP)\b|\b(T\.\s?S|A\.\s?P)\b/i;
  // Words that are part of a street, a building or an office, and never the name of a town
  var NOT_TOWN = ('road roads rd street st lane marg colony nagar bazar bazaar market near opp opposite beside behind backside adjacent next to main cross x xroads xroad highway bypass chowk chowrasta circle centre center junction stand bus busstand rtc depot station railway police hospital temple mandir masjid church talkies theatre park stadium ground building buildings bldg block complex floor first second third room flat plot door dno hno no h house villa sector ward phase line area gate tower towers clock bank post po office offices of the at via and in sri smt dr head headmaster headmistress master school schools high primary upper secondary residential zilla parishad praja zphs zpss zpphs mpps mpups pups ups ps ghs gghs gups kgbv gurukulam model govt government college junior degree university institute iti diet collectorate collector court treasury sub dto sto deo meo mro tahsildar tehsildar mpdo rdo panchayat grampanchayat gram municipal corporation division divisional regional state old new hall bhavan bhavanam bhawan sadan nilayam nivas mansion plaza heights residency apartment apartments compound campus premises east west north south unknown nil na').split(' ');
  var LABEL = { village: 'v', vill: 'v', vil: 'v', town: 't', municipality: 't', mandal: 'm', mandalam: 'm', mdl: 'm', taluk: 'm', taluka: 'm', tq: 'm', district: 'm', dist: 'm', distt: 'm', dt: 'm' };
  /* Town or village in an office address, or '' when it is not clear. It never gives a street, a mandal, a district, a State or a PIN code. office = office name, to choose between two places. */
  function town(address, office) {
    function key(w) { return w.toLowerCase().replace(/[.:'\u2019()-]/g, ''); }
    var s = ' ' + String(address || '') + ' ', cands = [], out = { v: '', t: '' };
    s = s.replace(/\bpin\s*(code)?\b\s*(no\b)?[\s:.\-]*/ig, ' , ').replace(/[\s\-\u2013]*\b[1-9]\d{2}\s?\d{3}\b/g, ' , ').replace(/\b(telangana(\s+state)?|andhra\s+pradesh|india)\b/ig, ' , ').replace(/\b(T\.\s?S|A\.\s?P|TS|TG|AP)\b\.?/g, ' , ');
    // districts whose name is not a town
    s = s.replace(/\b((district|dist|dt)\b[\s.:\-]*)?(jogul?amba[\s-]*gadwal|bhadradri[\s-]*kothagudem|jaya?shankar[\s-]*bh(u|oo)palpally|(kumuram|komaram|kumram|komuram)[\s-]*bhee?m([\s-]*asifabad)?|medchal[\s-]*malkajgiri|rajanna[\s-]*sircilla|yadadri([\s-]*(bhuvanagiri|bhongir))?|ranga\s?reddy)\b(\s*\(?\s*(district|dist|dt|d)\b[.)]*)?/ig, ' , ');
    s = s.replace(/\(\s*(v|vill|village)\s*\.?\s*\)/ig, ' village ').replace(/\(\s*(m|mdl|mandal)\s*\.?\s*\)/ig, ' mandal ').replace(/\(\s*(d|dt|dist|district)\s*\.?\s*\)/ig, ' district ').replace(/\(\s*(t|town)\s*\.?\s*\)/ig, ' town ').replace(/[()]/g, ' ').replace(/:/g, ': ').replace(/\b(dist|dt|vill|mdl)\.(?=\S)/ig, '$1. ');
    var parts = s.split(/[,;|\r\n]+|\s+[-\u2013]+\s*|[-\u2013]+\s+/).map(function (x) { return x.trim().split(/\s+/).filter(Boolean); }).filter(function (x) { return x.length; });
    function lab(w) { return LABEL[key(w)]; }
    function stop(w) { return /[\d\/&.]/.test(w.replace(/\.$/, '')) || NOT_TOWN.indexOf(key(w)) >= 0 || !!lab(w) || key(w).length < 2; }
    function known(w) { var k = key(w.replace(/\s/g, '')); return TOWNS.both.indexOf(k) >= 0 ? 2 : TOWNS.other.indexOf(k) >= 0 ? 1 : 0; }
    parts.forEach(function (T) {
      var need = /^(near|opp|opposite|beside|behind|co|so|wo)$/.test(key(T[0]).replace(/[\/:]/g, '')), i, a, b;
      // "Sangala Village", "Village: Sangala", "Gadwal Town"
      for (i = 0; i < T.length; i++) { var l = lab(T[i]); if (l !== 'v' && l !== 't') continue;
        for (a = i; a > 0 && i - a < 3 && !stop(T[a - 1]); a--); if (a === i && (i === 0 || /:$/.test(T[i]))) { for (a = i + 1, b = a; b < T.length && b - a < 2 && !stop(T[b]); b++); if (b === T.length || lab(T[b])) out[l] = out[l] || T.slice(a, b).join(' '); } else if (a < i) out[l] = out[l] || T.slice(a, i).join(' '); }
      // a mandal or a district goes away with its name
      for (i = 0; i < T.length; i++) if (lab(T[i]) === 'm') { if ((i === 0 || /:$/.test(T[i])) && T.length > i + 1) T.splice(i, 2); else { T.splice(Math.max(0, i - 1), i ? 2 : 1); if (parts.length > 1) need = true; } i = -1; }
      if (T.length > 1 && /^(post|po)$/.test(key(T[T.length - 1])) && !stop(T[T.length - 2])) T.pop(); // "Sangala (Post)"
      // a town that the app knows, but not in "Warangal Road"
      for (i = T.length - 1; i >= 0; i--) for (a = 2; a > 0; a--) { var w = T.slice(i, i + a).join(' '); if (i + a <= T.length && known(w) && !(T[i + a] && stop(T[i + a]) && !lab(T[i + a]))) { cands.push({ n: w, k: known(w) }); return; } }
      for (i = T.length; i > 0 && !stop(T[i - 1]); i--); a = T.slice(i);
      if (!need && a.length && a.length < 3 && a.join('').length > 2) cands.push({ n: a.join(' '), k: 0 });
    });
    function pick() {
      if (out.v || out.t) return out.v || out.t; var of = ' ' + String(office || '').toLowerCase().replace(/[^\w\s]|_/g, ' ').replace(/\s+/g, ' ') + ' ', K = cands.filter(function (c) { return c.k; });
      var same = cands.filter(function (c) { return of.indexOf(' ' + c.n.toLowerCase().replace(/[^\w\s]/g, ' ') + ' ') >= 0; }); if (same.length) return same[same.length - 1].n;
      if (K.length > 1 && K[K.length - 1].k === 2) return K[K.length - 2].n; // "Miryalaguda, Nalgonda": the last one is the district
      return K.length ? K[K.length - 1].n : cands.length === 1 ? cands[0].n : ''; // two unknown names: the user decides
    }
    var n = pick().replace(/^[\s.:]+|[\s.:]+$/g, ''); return n === n.toUpperCase() || n === n.toLowerCase() ? n.toLowerCase().replace(/(^|[\s-])\S/g, function (x) { return x.toUpperCase(); }) : n;
  }
  /* Place in Form 130 and Form 124: the town of the office address */
  function place(p) { return town(p.ddoAddr, p.ddoOffice); }
  /* Typed text for the printed pages: no space before a comma, one after it, and Telangana with a capital T. The saved text stays as typed. */
  function tidy(s) { return String(s).replace(/\s+/g, ' ').replace(/( ?,)+ ?/g, ', ').replace(/\btelangana\b/g, 'Telangana').replace(/^[, ]+|[, ]+$/g, ''); }
  /* True when an address has the State, a district and enough parts before them. Only for a message: nothing is stopped. */
  function fullAddress(a) {
    a = String(a || '').trim(); var parts = a.split(/[,;\r\n]+/).filter(function (x) { return /\w/.test(x); }).length, low = a.toLowerCase().split(/[^a-z]+/);
    var dist = /\b(district|dist|distt|dt)\b|\(\s*d\s*\)|jogul?amba|bhadradri|jaya?shankar|bhee?m\s*asifabad|malkajgiri|sircilla|yadadri|ranga\s?reddy/i.test(a) || low.some(function (w) { return TOWNS.both.indexOf(w) >= 0; });
    return STATE.test(a) && (dist && (parts > 2 || a.split(/\s+/).length > 6) || parts > 4);
  }
  var PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/, TAN = /^[A-Z]{4}[0-9]{5}[A-Z]$/, UID = /^[2-9]\d{11}$/, MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/, TEL = /^0?[1-9]\d{9}$/; // TEL = office number: 10 digits, with or without 0 in front. Mobile, or landline with STD code
  /* Copy of the entries for printing. Sample values, wrong PAN or TAN numbers and a wrong office email or phone are left blank.
     ddoPanBad: an office PAN is typed but wrong. Then Form 130 is blank there, and does not say PANNOTREQD. */
  function printable(p) {
    var q = Object.assign({}, p), up = function (v) { return String(v || '').trim().toUpperCase(); };
    q.ddoPanBad = !!up(q.ddoPan) && !PAN.test(up(q.ddoPan)); ['pan','ownerPan','lnSPan','lnLPan','ddoPan'].forEach(function (k) { q[k] = PAN.test(up(q[k])) ? up(q[k]) : ''; }); [['ddoEmail', MAIL], ['ddoPhone', TEL]].forEach(function (x) { var v = String(q[x[0]] || '').trim(); q[x[0]] = x[1].test(v) ? v : ''; }); q.tan = TAN.test(up(q.tan)) ? up(q.tan) : ''; q.ownerUid = UID.test(up(q.ownerUid)) ? up(q.ownerUid) : '';
    Object.keys(q).forEach(function (k) { if (typeof q[k] === 'string' && ['empId','mobile','tsgli','pran'].indexOf(k) >= 0 && /^(1234567|9876543210)$/.test(q[k].trim())) q[k] = ''; });
    ['name','desig','school','addr','ddoName','ddoDesig','ddoOffice','ddoAddr','owner','ownerAddr','ownerRel','lnSName','lnSAddr','lnLName','lnLAddr','odName'].forEach(function (k) { if (q[k]) q[k] = tidy(q[k]); });
    q.arr = (q.arr || []).map(function (x) { return Object.assign({}, x, { d: tidy(x.d || '') }); }); return q;
  }

  function stageMove(R, basic, steps) {
    var i = R.scale.indexOf(basic);
    if (i < 0 || !steps) return basic;
    return R.scale[Math.max(0, Math.min(R.scale.length - 1, i + steps))];
  }

  function salary(p) {
    var R = rules(p);
    var ev = R.months.map(function () { return 0; });
    if (p.incMonth !== '') ev[+p.incMonth] += 1;
    if (p.aasMonth !== '') ev[+p.aasMonth] += 1;
    if (p.proMonth !== '') ev[+p.proMonth] += n(p.proSteps);
    var cum = [], c = 0; ev.forEach(function (e) { c += e; cum.push(c); });
    var inFile = {}, any = false, last = null; // months whose salary bill is in the uploaded file
    (p.ifmis || []).forEach(function (x) { if (x.k === 'salary') inFile[x.m] = any = true; });
    var rows = R.months.map(function (label, m) {
      var o = (p.ov && p.ov[m]) || {};
      if (p.del && p.del[m]) { var z = { m: m, label: label, rise: [], deleted: true, daPct: 0, hraPct: 0, irPct: 0, oded: 0 }; ['basic','pp','da','hra','ir','ts','hm','cca','phc','other','gross','cps','emp','gpf','tsgli','gis','ehs','pt','funds','tds'].forEach(function (k) { z[k] = 0; }); return fin(z); }
      // January and February: when the bill is not there, the salary of the month before is taken as it is
      var src = m >= 10 && last && !inFile[m] && (any || !pos(p.basicJan)) ? last : null;
      function f(key, dflt) { return o[key] !== undefined && o[key] !== '' ? pos(o[key]) : src && src[key] !== undefined && key !== 'funds' && !(key === 'cps' && (ev[m] || o.basic || o.daPct)) && key !== 'pt' ? src[key] : dflt; }
      var r = { m: m, label: label, rise: [] }; if (src) r.from = src.label;
      if (p.incMonth !== '' && +p.incMonth === m) r.rise.push('AGI');
      if (p.aasMonth !== '' && +p.aasMonth === m) r.rise.push('AAS');
      if (p.proMonth !== '' && +p.proMonth === m) r.rise.push('Promotion');
      r.basic = src && !o.basic ? stageMove(R, src.basic, ev[m]) : f('basic', stageMove(R, pos(p.basicJan), cum[m] - cum[R.anchor]));
      r.daPct = f('daPct', R.da[m]); r.hraPct = f('hraPct', pos(p.hraPct)); r.irPct = f('irPct', pos(p.irPct));
      r.da = rnd(r.basic * r.daPct / 100); r.hra = rnd(r.basic * r.hraPct / 100); r.ir = rnd(r.basic * r.irPct / 100);
      ['pp','ts','hm','cca','phc','other'].forEach(function (k) { r[k] = f(k, pos(p[k])); });
      r.gross = r.basic + r.pp + r.da + r.hra + r.ir + r.ts + r.hm + r.cca + r.phc + r.other;
      r.cps = p.pension === 'CPS' ? f('cps', rnd((r.basic + r.da) * .10)) : 0;
      r.emp = p.pension !== 'CPS' ? 0 : o.emp !== undefined && o.emp !== '' ? pos(o.emp) : rnd((r.basic + r.da) * pos(p.empPct) / 100); // government CPS of the file, when it has one
      r.gpf = p.pension === 'GPF' ? f('gpf', pos(p.gpf)) : 0;
      r.tsgli = f('tsgli', pos(p.tsgliAmt)); r.gis = f('gis', pos(p.gis)); r.ehs = f('ehs', pos(p.ehs));
      r.pt = f('pt', R.ptax(r.gross));
      r.funds = f('funds', r.gross ? (+p.ewfM === m ? pos(p.ewf) : 0) + (+p.flagM === m ? pos(p.flag) : 0) + (+p.greenM === m ? pos(p.green) : 0) : 0);
      r.tds = m === 11 ? pos(o.tds) : f('tds', pos(p.tds)); /* February: never estimated, only what is typed in February or is in its bill */ r.oded = f('oded', 0);
      fin(r); named(r, m); if (r.gross) last = r; return r;
    });
    /* Columns of the file that the app has no name for: they are inside Other allowance or Other deduction, and are shown with the heading of the file.
       An estimated month shows the earnings of the last bill. After a change by hand, only the sum is shown */
    function named(r, m) {
      var L = (p.ifmis || []).filter(function (x) { return x.k === 'salary'; }), one = L.filter(function (x) { return x.m === m; }), est = !one.length; if (est) one = L.slice(-1);
      [['c', 'other'], ['d', 'oded']].forEach(function (k) { var o = {}, sum = 0; if (est && k[0] === 'd') return; one.forEach(function (x) { var z = x.x && x.x[k[0]] || {}; Object.keys(z).forEach(function (h) { o[h] = (o[h] || 0) + z[h]; sum += z[h]; }); }); if (sum && sum <= r[k[1]] + .01) r['x' + k[0]] = o; });
    }
    function fin(r) { r.ded = r.cps + r.gpf + r.tsgli + r.gis + (r.ehs || 0) + r.pt + r.funds + r.tds + (r.oded || 0); r.net = r.gross - r.ded; return r; }
    var keys = ['basic','pp','da','hra','ir','ts','hm','cca','phc','other','gross','cps','emp','gpf','tsgli','gis','ehs','pt','funds','tds','oded','ded','net'];
    function extra(label, v, src) {
      var r = { label: label, extra: true, rise: [] }; if (src) r.src = src; keys.forEach(function (k) { r[k] = v[k] || 0; });
      r.gross = r.basic + r.da + r.hra + r.other; return fin(r);
    }
    var ex = [];
    if (n(p.slDays) && p.slMonth !== '') {
      var s = rows[+p.slMonth], b = rnd(s.basic * n(p.slDays) / 30);
      ex.push(extra('Surrender leave, ' + p.slDays + ' days (' + s.label + ')', { basic: b, da: rnd(b * s.daPct / 100), hra: rnd(b * s.hraPct / 100) })); ex[ex.length - 1].sl = true;
    }
    // DA adjustment: the whole amount is added to DA and deducted under CPS (or GPF)
    var ac = pos(p.arrCredit), cps = p.pension === 'CPS';
    // the government CPS of the file counts while the employee's CPS is still the amount in the file
    function gov(key, own) { var g = (p.arrGov || {})[key]; return g && g[1] && Math.abs(g[0] - own) < .5 ? g[1] : rnd(own * pos(p.empPct) / 10); }
    if (ac) ex.push(extra('DA adjustment to ' + (p.pension === 'GPF' ? 'ZP GPF' : p.pension), cps ? { da: ac, cps: ac, emp: gov('arrCredit', ac) } : { da: ac, gpf: ac }, 'arrCredit'));
    if (pos(p.daCash)) ex.push(extra('DA arrears', { da: pos(p.daCash) }, 'daCash'));
    var ab = pos(p.arrPay), ad = pos(p.arrDa), ah = pos(p.arrHra), af = pos(p.arrCps);
    if (ab + ad + ah) ex.push(extra('Other arrears', cps ? { basic: ab, da: ad, hra: ah, cps: af, emp: gov('arr', af) } : { basic: ab, da: ad, hra: ah, gpf: af }, 'arr'));
    // Arrears typed one by one: the amount is DA, with the employee's CPS and the government's CPS as entered
    (p.arr || []).forEach(function (x, i) { var a = pos(x.amt), own = pos(x.cps); if (a) ex.push(extra(x.d || 'Arrears', cps ? { da: a, cps: own, emp: pos(x.gov) } : { da: a, gpf: own }, 'typed' + i)); });
    // Other deduction lowers only the net salary, not the taxable income
    if (pos(p.odAmt)) ex.push(extra('Other deduction' + (p.odName ? ': ' + p.odName : ''), { oded: pos(p.odAmt) }));
    if (pos(p.feeConc)) ex.push(extra('Children fee concession', { other: pos(p.feeConc) }, 'feeConc'));
    var cuts = moreCuts(p); if (cuts.length) { var all = {}; cuts.forEach(function (x) { ['tsgli','gis','pt','funds','ehs','tds','oded'].forEach(function (k) { all[k] = (all[k] || 0) + (x[k] || 0); }); }); ex.push(extra('Tax and other deductions in the arrears bills', all, 'more')); }
    var t = {}; keys.forEach(function (k) { t[k] = rows.concat(ex).reduce(function (a, r) { return a + (r[k] || 0); }, 0); });
    return { rows: rows, extras: ex, total: t };
  }

  function slabTax(slabs, inc) {
    var lines = [], tax = 0;
    slabs.forEach(function (s, i) {
      var hi = i + 1 < slabs.length ? slabs[i + 1][0] : Infinity, amt = Math.max(0, Math.min(inc, hi) - s[0]);
      lines.push({ from: s[0], to: hi, rate: s[1], amount: amt, tax: amt * s[1] }); tax += amt * s[1];
    });
    return { tax: tax, lines: lines };
  }

  function taxOn(inc, regime, age, fy) {
    var R = rules({ fy: fy }), isNew = regime === 'new', slabs = isNew ? R.newSlabs : R.oldSlabs[age], s = slabTax(slabs, inc);
    var rb = isNew ? R.rebateNew : R.rebateOld, rebate = 0, relief = 0;
    if (inc <= rb.limit) rebate = Math.min(s.tax, rb.max);
    else if (isNew) relief = Math.max(0, s.tax - (inc - rb.limit));   // marginal relief just above 12 lakh
    var after = s.tax - rebate - relief, sur = 0, sch = isNew ? R.surNew : R.surOld;
    for (var i = sch.length - 1; i >= 0; i--) if (inc > sch[i][0]) {
      sur = after * sch[i][1];
      var at = slabTax(slabs, sch[i][0]).tax * (1 + (i ? sch[i - 1][1] : 0));
      sur = Math.max(0, Math.min(after + sur, at + inc - sch[i][0]) - after);   // marginal relief on surcharge
      break;
    }
    var cess = (after + sur) * R.cess;
    return { lines: s.lines, slabTax: s.tax, rebate: rebate, relief: relief, afterRebate: after, surcharge: sur, cess: cess, total: r10(after + sur + cess) };
  }

  function compute(p) {
    var R = rules(p), sal = salary(p), T = sal.total, age = ageOf(p), out = { salary: sal, age: age };
    var gross = T.gross + T.emp, payDa = T.basic + T.da;
    // HRA exemption: least of three, for the months in which rent was paid
    var h = { received: 0, payDa: 0, rent: 0, exempt: 0, months: 0 };
    if (pos(p.rent)) sal.rows.forEach(function (r) {
      if (!r.deleted && r.m >= +p.rentFrom && r.m <= +p.rentTo) { h.received += r.hra; h.payDa += r.basic + r.da; h.rent += pos(p.rent); h.months++; }
    });
    h.arrDa = h.months ? hraParts(p).reduce(function (a, x) { return a + x.amt; }, 0) : 0; h.payDa += h.arrDa; // only here, never in the income
    h.rentLess = Math.max(0, h.rent - rnd(h.payDa * .1)); h.pctPay = rnd(h.payDa * (p.metro ? .5 : .4));
    h.exempt = Math.min(h.received, h.rentLess, h.pctPay);
    out.hra = h;
    var phcEx = p.dis === 'none' ? 0 : sal.rows.reduce(function (a, r) { return a + Math.min(R.phcCap, r.phc); }, 0);
    var other = pos(p.intBank) + pos(p.intSav) + pos(p.otherInc);
    var let70 = pos(p.rentIn) * .7;
    var ccd2 = Math.min(T.emp, rnd(payDa * R.cap80CCD2));

    // ---- New regime
    var N = { gross: gross, hra: 0, phc: phcEx, pt: 0 };
    N.std = Math.min(R.stdNew, Math.max(0, gross - phcEx));
    N.salary = gross - phcEx - N.std;
    N.house = Math.max(0, let70 - pos(p.hlLet));      // loss cannot be set off
    N.other = other; N.gti = N.salary + N.house + other;
    N.c80 = 0; N.ccd1b = 0; N.via = 0; N.ccd2 = ccd2;
    N.taxable = r10(Math.max(0, N.gti - ccd2)); N.tax = taxOn(N.taxable, 'new', age, p.fy);

    // ---- Old regime
    var O = { gross: gross, hra: h.exempt, phc: phcEx, pt: T.pt };
    O.std = Math.min(R.stdOld, Math.max(0, gross - h.exempt - phcEx));
    O.salary = Math.max(0, gross - h.exempt - phcEx - O.std - T.pt);
    O.house = Math.max(-R.capHouseLoss, let70 - pos(p.hlLet) - Math.min(R.capSelfHome, pos(p.hlSelf)));
    O.other = other; O.gti = Math.max(0, O.salary + O.house + other);
    var c80 = []; if (T.gpf) c80.push(['GPF', T.gpf, '80C']);
    if (T.tsgli) c80.push(['TSGLI', T.tsgli, '80C']); if (T.gis) c80.push(['GIS', T.gis, '80C']);
    (p.c80 || []).forEach(function (x) { if (pos(x.amt)) c80.push([x.t, pos(x.amt), /80CCC/.test(x.t) ? '80CCC' : '80C']); });
    var sum80 = c80.reduce(function (a, x) { return a + x[1]; }, 0);
    var own = Math.min(T.cps, rnd(payDa * R.cap80CCD1));
    // Each bill rounds the CPS to a rupee, so the year's total can be a few rupees above 10%. That is not a separate claim.
    var bills = sal.rows.concat(sal.extras).filter(function (r) { return r.cps; }).length; var odd = T.cps - own, lost = 0;
    if (R.act === 2025 && odd < bills) { lost = Math.max(0, odd - Math.max(0, R.cap1B - pos(p.extraNps))); own = T.cps - lost; } // when extra NPS already fills its limit, these rupees are left out, as before
    var in80 = Math.min(own, Math.max(0, R.cap80C - sum80));
    if (own) c80.push(['CPS own contribution', in80, '80CCD(1)']);
    O.list80 = c80; O.sum80 = sum80 + in80; O.c80 = Math.min(R.cap80C, O.sum80);
    O.ccd1bClaim = T.cps - lost - in80 + pos(p.extraNps); O.ccd1b = Math.min(R.cap1B, O.ccd1bClaim);
    var via = [];
    if (R.act === 1961) { if (p.claimFunds && T.funds) via.push(['EWF, Flag Fund, Haritha Nidhi', T.funds, T.funds, '80G']); }
    else { // each fund only when it is marked "approved for section 133, receipt available"
      var left133 = T.funds;
      [['claimEwf','ewf','ewfM','EWF'],['claimFlag','flag','flagM','Flag Fund'],['claimGreen','green','greenM','Haritha Nidhi']].forEach(function (d) {
        var r = sal.rows[+p[d[2]]], a = p[d[0]] === 'Y' && r ? Math.min(pos(p[d[1]]), r.funds, left133) : 0; if (a) { left133 -= a; via.push([d[3], a, a, '80G']); }
      });
    }
    if (p.dis !== 'none') via.push(['Self disability', p.dis === '80' ? 125000 : 75000, p.dis === '80' ? 125000 : 75000, '80U']);
    var used = {};
    (p.via || []).forEach(function (x) {
      var d = R.via.filter(function (v) { return v[0] === x.t; })[0], a = pos(x.amt); if (!d || !a) return;
      var left = d[3] ? Math.max(0, d[3] - (used[x.t] || 0)) : Infinity, ok = Math.min(a * d[4], left);
      used[x.t] = (used[x.t] || 0) + ok; via.push([d[2], a, ok, d[1]]);
    });
    if (age === 'lt60') { if (pos(p.intSav)) via.push(['Savings account interest', pos(p.intSav), Math.min(10000, pos(p.intSav)), '80TTA']); }
    else if (pos(p.intSav) + pos(p.intBank)) { var q = pos(p.intSav) + pos(p.intBank); via.push(['Senior citizen deposit interest', q, Math.min(50000, q), '80TTB']); }
    O.listVia = via; O.via = via.reduce(function (a, x) { return a + x[2]; }, 0); O.ccd2 = ccd2;
    O.taxable = r10(Math.max(0, O.gti - O.c80 - O.ccd1b - O.via - ccd2)); O.tax = taxOn(O.taxable, 'old', age, p.fy);

    out.paid = T.tds + pos(p.otherTds); out.relief89 = pos(p.relief);
    [N, O].forEach(function (x) { x.due = Math.max(0, x.tax.total - out.relief89); x.balance = x.due - out.paid; });
    out['new'] = N; out.old = O;
    out.best = O.due < N.due ? 'old' : 'new'; out.saving = Math.abs(O.due - N.due);
    out.regime = p.regime || 'new'; out.chosen = out[out.regime];
    return out;
  }
  return { rules: rules, stageMove: stageMove, LAST: LAST, blank: blank, salary: salary, compute: compute, taxOn: taxOn, ageOf: ageOf, born: born, actual: actual, drawn: drawn, fileBills: fileBills, monthName: monthName, quarters: quarters, printable: printable, rowName: rowName, hasArrears: hasArrears, overByArrears: overByArrears, taxMonths: taxMonths, town: town, tidy: tidy, oldArrears: oldArrears, fullAddress: fullAddress, place: place, hraParts: hraParts, hraKey: hraKey, estimated: estimated, PAN: PAN, MAIL: MAIL, TEL: TEL, TAN: TAN, UID: UID, n: n, pos: pos, rnd: rnd };
})();
if (typeof module !== 'undefined') module.exports = Engine;
