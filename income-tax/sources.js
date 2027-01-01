/* The official pages behind the tax figures. Shown in Income Tax and in About on the home screen. [title, address] */
var SOURCES = [
  ['Income Tax Department: official website', 'https://www.incometax.gov.in'],
  ['Income Tax Department: tax rates and rebate for AY 2026-27', 'https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-1'],
  ['Income-tax Act, 2025: tax rates and rebate from FY 2026-27 (sections 19, 156 and 202)', 'https://egazette.gov.in/WriteReadData/2025/265620.pdf'],
  ['Finance Act, 2026: old regime rates, surcharge and cess', 'https://egazette.gov.in/WriteReadData/2026/271439.pdf'],
  ['Income-tax Rules, 2026: house rent, Form 124 and Form 130', 'https://www.incometax.gov.in/iec/foportal/sites/default/files/2026-03/En-Notified-IT-Rules-2026-20-03-2026.pdf'],
  ['TRACES: Form 16', 'https://traces61contents.tdscpc.gov.in/forms/Form-16.pdf'],
  ['Telangana G.O.Ms.No.78, 13-06-2025: DA 30.03%', 'https://www.dsa.telangana.gov.in/GOs-Bank/DA13062025.pdf'],
  ['Telangana G.O.Ms.No.2, 12-01-2026: DA 33.67%', 'https://cag.gov.in/uploads/media/Telangana-GO-dated-12-01-2026-06978896ec19bf6-75144498.pdf'],
  ['Telangana G.O.Ms.No.130, 06-10-2026: DA 40.04%, paid from the October 2026 salary (search for Finance, MS, 130, year 2026)', 'https://goir.telangana.gov.in/'],
  ['Telangana Government Order register, to look for newer DA orders', 'https://goir.telangana.gov.in/']
];
function sourceLinks() {
  return '<p>' + SOURCES.map(function (s) { return '<a href="' + s[1] + '">' + s[0] + '</a>'; }).join('<br><br>') + '</p>';
}
