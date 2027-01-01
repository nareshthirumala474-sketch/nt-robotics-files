/* All year-specific figures live in this file.
   For a new year: add one more block to YEARS (copy the last one and change it). */
// Towns of Telangana, only to find the place in an office address. The first list has the towns whose district has the same name.
var TOWNS = {
  both: 'adilabad hyderabad jagtial jagityal jagitial jangaon jangoan kamareddy karimnagar khammam mahabubabad mahabubnagar mahbubnagar mancherial medak mulugu nagarkurnool nalgonda narayanpet nirmal nizamabad peddapalli peddapally sangareddy siddipet suryapet vikarabad wanaparthy warangal hanumakonda hanamkonda'.split(' '),
  other: 'gadwal alampur ieeja aija ghattu dharur maldakal itikyal undavelli manopad kothakota pebbair pebberu atmakur amarchinta gopalpet kollapur achampet kalwakurthy amangal shadnagar jadcherla bhoothpur devarakadra makthal maktal kosgi kodangal utkoor tandur parigi chevella shamshabad ibrahimpatnam medchal secunderabad ghatkesar boduppal peerzadiguda jawaharnagar nizampet quthbullapur kukatpally uppal malkajgiri lbnagar serilingampally patancheru zaheerabad narayankhed sadasivapet andole jogipet narsapur ramayampet toopran gajwel dubbak cheriyal husnabad huzurabad jammikunta choppadandi manakondur sircilla vemulawada korutla metpally dharmapuri raikal ramagundam godavarikhani manthani sultanabad bellampalli bellampally mandamarri chennur luxettipet kyathanpally naspur asifabad kagaznagar bhainsa khanapur boath utnoor bodhan armoor bheemgal banswada yellareddy bichkunda bhongir bhuvanagiri yadagirigutta choutuppal chityal nakrekal nakrekkal miryalaguda haliya nagarjunasagar devarakonda chandur kodad huzurnagar thungathurthy tirumalagiri neredcherla dornakal maripeda thorrur narsampet parkal wardhannapet bhupalpally bhoopalpally eturnagaram kothagudem palwancha paloncha yellandu manuguru bhadrachalam aswaraopeta sathupalli sathupally madhira wyra kallur'.split(' ')
};
// Bottom line of every printed page and app screen
var FOOTER = 'Designed &amp; Developed by Naresh Thirumala | NT-ROBOTICS';
var COMMON = {
  anchor: 10, // "Basic pay as on January" is month index 10
  // Income tax: the slabs, rebate and limits are the same in both years. Each slab is [from, rate].
  newSlabs: [[0,0],[400000,.05],[800000,.10],[1200000,.15],[1600000,.20],[2000000,.25],[2400000,.30]],
  oldSlabs: {
    lt60: [[0,0],[250000,.05],[500000,.20],[1000000,.30]],
    s60:  [[0,0],[300000,.05],[500000,.20],[1000000,.30]],
    s80:  [[0,0],[500000,.20],[1000000,.30]]
  },
  stdNew: 75000, stdOld: 50000,
  rebateNew: { limit: 1200000, max: 60000 },
  rebateOld: { limit: 500000, max: 12500 },
  surNew: [[5000000,.10],[10000000,.15],[20000000,.25]],
  surOld: [[5000000,.10],[10000000,.15],[20000000,.25],[50000000,.37]],
  cess: .04,
  cap80C: 150000, cap1B: 50000, capSelfHome: 200000, capHouseLoss: 200000,
  cap80CCD2: .14, cap80CCD1: .10,


  // Telangana pay data. Only the Revised Pay Scales 2020: RPS 2015 and UGC/AICTE have other DA rates and pay scales
  payScale: 'For Telangana Revised Pay Scales 2020 (RPS 2020) only. Do not use it for RPS 2015 or UGC/AICTE pay scales. Their DA and pay scales are different, so the result would be wrong.',
  scale: [19000,19640,20280,20920,21580,22240,22900,23590,24280,24970,25690,26410,27130,27880,28630,29380,30210,31040,31870,32810,33750,34690,35720,36750,37780,38890,40000,41110,42300,43490,44680,45960,47240,48520,49920,51320,52720,54220,55720,57220,58850,60480,62110,63840,65570,67300,69150,71000,72850,74840,76830,78820,80960,83100,85240,87510,89780,92050,94470,96890,99310,101870,104430,106990,109750,112510,115270,118230,121190,124150,127310,130470,133630,137050,140470,143890,147310,151000,154690,158380,162070,165760,169450,173140,176830,180520],
  hra: [11,13,17,24],
  ir: 5,
  ptax: function (gross) { return gross > 20000 ? 200 : gross > 15000 ? 150 : 0; },
  c80: ["Children tuition fee","LIC premium paid by hand","Home loan principal","PLI (Postal Life Insurance) premium","Sukanya Samriddhi","Public Provident Fund","National Savings Certificate (NSC)","5-year tax-saver fixed deposit","ELSS mutual fund","ULIP","SBI Life / other life insurance","Stamp duty and registration of house","Pension fund 80CCC","Other 80C"],
  // [id, section, label, limit (0 = no limit), share allowed]
  via: [
    ['d1','80D','Health insurance: self, spouse, children',25000,1],
    ['d2','80D','Health insurance: self/family, senior citizen',50000,1],
    ['d3','80D','Health insurance: parents',25000,1],
    ['d4','80D','Health insurance: senior citizen parents',50000,1],
    ['dd1','80DD','Disabled dependant, 40% or more',75000,1],
    ['dd2','80DD','Disabled dependant, 80% or more',125000,1],
    ['ddb1','80DDB','Medical treatment, below 60',40000,1],
    ['ddb2','80DDB','Medical treatment, senior citizen',100000,1],
    ['e','80E','Education loan interest',0,1],
    ['eeb','80EEB','Electric vehicle loan interest (loan up to Mar 2023)',150000,1],
    ['g1','80G','Donation, 100% deduction',0,1],
    ['g2','80G','Donation, 50% deduction',0,.5],
    ['o','Other','Other deduction (check eligibility yourself)',0,1]
  ]
};
function monthsOf(y) { var a = ['Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']; return a.map(function (m) { return m + ' ' + y; }).concat(['Jan ' + (y + 1), 'Feb ' + (y + 1)]); }
var YEARS = {
  '2025-26': Object.assign({}, COMMON, {
    fy: '2025-26', ay: '2026-27', y: 2025, act: 1961, months: monthsOf(2025),
    due: '31 July 2026', cert: 'Form 16', claim: 'Form 12BB',
    // G.O.Ms.No.78 (13-06-2025) and G.O.Ms.No.2 (12-01-2026)
    da: [26.39,26.39,26.39,30.03,30.03,30.03,30.03,30.03,30.03,30.03,33.67,33.67],
    daNote: 'DA is filled in as 26.39% to May, 30.03% from June and 33.67% from January.',
    metro: 'Delhi, Mumbai, Kolkata or Chennai', phcCap: 3200
  }),
  '2026-27': Object.assign({}, COMMON, {
    fy: '2026-27', ay: '2027-28', y: 2026, act: 2025, months: monthsOf(2026),
    due: '31 July 2027', cert: 'Form 130', claim: 'Form 124', certOld: ' (Old Form 16)', claimOld: ' (Old Form 12BB)',
    // 33.67%: G.O.Ms.No.2 (12-01-2026). 40.04%: G.O.Ms.No.130 (06-10-2026), paid with the October 2026 salary.
    // 37.31% (G.O.Ms.No.128, 06-10-2026) was never paid with a monthly salary, only as arrears. Both orders were read on goir.telangana.gov.in
    da: [33.67,33.67,33.67,33.67,33.67,33.67,33.67,40.04,40.04,40.04,40.04,40.04],
    daNote: 'DA is filled in as 33.67% to September and 40.04% from October. If a new DA is ordered, edit the month.',
    metro: 'Hyderabad, Bengaluru, Pune, Ahmedabad, Delhi, Mumbai, Kolkata or Chennai', phcCap: 8000,
    phcCheck: 'Transport allowance of a disabled employee: please verify. The app exempts up to Rs. 8,000 a month. Rule 280 of the Income-tax Rules, 2026 allows more in metro cities, and dearness allowance on it.',
    // Section 157(1), rule 73 and Form No. 39; section 126(2)(a). Read in the Gazette copies of the Act and the Rules on 25 December 2026
    arrNote: 'Arrears for earlier years may qualify for relief under section 157(1). This app does not calculate it. Ask your DDO, and file Form 39 on the income tax portal before filing your return.',
    overNote: 'Your arrears have taken your income above the rebate limit. Check whether section 157 relief can reduce your tax.',
    ehsNote: 'Not deducted. Ask your DDO if a Central Government notification allows it under section 126.'
  })
};
// Section numbers of the Income-tax Act 1961 and the Income-tax Act 2025
var SECTIONS = { '80C':'123','80CCC':'123','80CCD(1)':'123','80CCD(1B)':'124(3)','80CCD(2)':'124(1)(a)','80D':'126','80DD':'127','80DDB':'128','80E':'129','80EEB':'132','80G':'133','80TTA':'153','80TTB':'153','80U':'154','87A':'156','89':'157','16(ia)':'19','16(iii)':'19','10(13A)':'11 (Schedule III)','10(14)':'11 (Schedule III)','24(b)':'22' };
if (typeof module !== 'undefined') module.exports = { YEARS: YEARS, COMMON: COMMON, SECTIONS: SECTIONS };
