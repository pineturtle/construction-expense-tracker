/****************************************************************
 *  CONSTRUCTION EXPENSE TRACKER — BACKEND (Google Apps Script)
 *  Lakshmi Talkies Road, Shenoy Nagar, Chennai
 *
 *  Lives inside the Google Sheet (Extensions > Apps Script).
 *  Reads/writes the sheet by COLUMN NAME (so adding columns later
 *  never breaks anything) and serves the app (Index.html).
 *
 *  IF UPGRADING an existing sheet: just re-paste this file and
 *  Index.html, run setupSheet() once more (it adds any new
 *  columns), then Deploy > Manage deployments > New version.
 ****************************************************************/

var LOAN_AMOUNT = 9000000;        // ₹90 Lakhs. Change anytime.
var RECEIPT_FOLDER = 'Construction Receipts';

var EXP_HEADERS = ['ID','Date','Floor','Category','Material','Type','Quantity','Unit','Rate','PaidBy','Amount','Vendor','Bill','Notes','ReceiptURL','LoggedBy','Timestamp'];
var TR_HEADERS  = ['ID','Date','Amount','Method','Note','LoggedBy','Timestamp'];
var LOAN_HEADERS = ['ID','Date','Gross','Fee','Net','Note','Timestamp'];
var OTHER_HEADERS = ['ID','Date','Category','Payee','Amount','PaidBy','PaidFrom','Bill','Notes','ReceiptURL','LoggedBy','Timestamp'];
var LISTS_HEADERS = ['ID','Kind','Value','Extra','Hidden','Timestamp'];

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Construction Tracker')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/** Run ONCE (and again after upgrades). Creates tabs / adds missing columns. */
function setupSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheet_(ss, 'Expenses', EXP_HEADERS);
  ensureSheet_(ss, 'Transfers', TR_HEADERS);
  ensureSheet_(ss, 'Loan', LOAN_HEADERS);
  ensureSheet_(ss, 'Other', OTHER_HEADERS);
  ensureSheet_(ss, 'Lists', LISTS_HEADERS);
  var def = ss.getSheetByName('Sheet1');
  if (def && ss.getSheets().length > 1 && def.getLastRow() === 0) ss.deleteSheet(def);
  return 'Sheet ready';
}

function ensureSheet_(ss, name, headers) {
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    sh.setFrozenRows(1);
    return;
  }
  var existing = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(String);
  var toAdd = headers.filter(function(h){ return existing.indexOf(h) === -1; });
  if (toAdd.length) {
    sh.getRange(1, existing.length + 1, 1, toAdd.length).setValues([toAdd]);
  }
  sh.setFrozenRows(1);
}

function getAllData() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return {
    loan: LOAN_AMOUNT,
    expenses: readSheet_(ss.getSheetByName('Expenses')),
    transfers: readSheet_(ss.getSheetByName('Transfers')),
    disbursements: readSheet_(ss.getSheetByName('Loan')),
    other: readSheet_(ss.getSheetByName('Other')),
    lists: readSheet_(ss.getSheetByName('Lists'))
  };
}

function readSheet_(sheet) {
  if (!sheet || sheet.getLastRow() < 2) return [];
  var values = sheet.getDataRange().getValues();
  var headers = values[0].map(String);
  var tz = Session.getScriptTimeZone();
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var obj = {}, blank = true;
    for (var c = 0; c < headers.length; c++) {
      var key = headers[c], val = values[i][c];
      // google.script.run cannot reliably return raw Date objects, which
      // makes the whole load fail once any row exists. Convert every date
      // (the Date column AND the hidden Timestamp) to a plain string.
      if (val instanceof Date) {
        val = (key === 'Date') ? Utilities.formatDate(val, tz, 'yyyy-MM-dd')
                               : Utilities.formatDate(val, tz, 'yyyy-MM-dd HH:mm');
      }
      obj[key] = val;
      if (val !== '' && val !== null) blank = false;
    }
    if (blank || obj.ID === '' || obj.ID == null) continue;
    rows.push(obj);
  }
  return rows;
}

/* ---------- writes (by header name) ---------- */

function rowFor_(sheet, payload) {
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
  var map = {
    ID:'id', Date:'date', Floor:'floor', Category:'category', Material:'material',
    Type:'type', Quantity:'quantity', Unit:'unit', Rate:'rate', PaidBy:'paidBy',
    Amount:'amount', Vendor:'vendor', Bill:'bill', Notes:'notes', ReceiptURL:'receiptUrl',
    Method:'method', Note:'note', LoggedBy:'loggedBy', Gross:'gross', Fee:'fee', Net:'net',
    Payee:'payee', PaidFrom:'paidFrom', Kind:'kind', Value:'value', Extra:'extra', Hidden:'hidden'
  };
  var nums = {Amount:1, Quantity:1, Rate:1, Gross:1, Fee:1, Net:1};
  return headers.map(function(h){
    if (h === 'Timestamp') return payload.__ts || new Date();
    var k = map[h];
    if (k && payload[k] !== undefined && payload[k] !== null && payload[k] !== '')
      return nums[h] ? (Number(payload[k]) || 0) : payload[k];
    if (k && nums[h]) return 0;
    return '';
  });
}

function addExpense(p) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Expenses');
    p.id = 'E' + new Date().getTime();
    sheet.appendRow(rowFor_(sheet, p));
    return { ok: true, id: p.id };
  } finally { lock.releaseLock(); }
}

function addTransfer(p) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Transfers');
    p.id = 'T' + new Date().getTime();
    sheet.appendRow(rowFor_(sheet, p));
    return { ok: true, id: p.id };
  } finally { lock.releaseLock(); }
}

function addDisbursement(p) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Loan');
    p.id = 'L' + new Date().getTime();
    p.net = (Number(p.gross) || 0) - (Number(p.fee) || 0);
    sheet.appendRow(rowFor_(sheet, p));
    return { ok: true, id: p.id };
  } finally { lock.releaseLock(); }
}

function addOther(p) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Other');
    p.id = 'O' + new Date().getTime();
    sheet.appendRow(rowFor_(sheet, p));
    return { ok: true, id: p.id };
  } finally { lock.releaseLock(); }
}

function addListItem(p) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Lists');
    p.id = 'X' + new Date().getTime();
    p.hidden = p.hidden === true || p.hidden === 'true';
    sheet.appendRow(rowFor_(sheet, p));
    return { ok: true, id: p.id };
  } finally { lock.releaseLock(); }
}

var KIND_MAP_ = { otherCat:{sheet:'Other',col:'Category'}, floor:{sheet:'Expenses',col:'Floor'}, method:{sheet:'Transfers',col:'Method'}, material:{sheet:'Expenses',col:'Material'} };

function renameListValue(p) {   // p: { kind, oldValue, newValue, extra }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var map = KIND_MAP_[p.kind];
    // 1) migrate existing entries that use the old value
    if (map) {
      var sh = ss.getSheetByName(map.sheet);
      if (sh && sh.getLastRow() > 1) {
        var vals = sh.getDataRange().getValues();
        var ci = vals[0].indexOf(map.col);
        if (ci > -1) for (var i = 1; i < vals.length; i++) {
          if (String(vals[i][ci]) === String(p.oldValue)) sh.getRange(i + 1, ci + 1).setValue(p.newValue);
        }
      }
    }
    // 2) update the list definition
    var lists = ss.getSheetByName('Lists');
    var lv = lists.getDataRange().getValues();
    var kc = lv[0].indexOf('Kind'), vc = lv[0].indexOf('Value'), ec = lv[0].indexOf('Extra'), hc = lv[0].indexOf('Hidden');
    var found = -1;
    for (var r = 1; r < lv.length; r++) {
      var hid = lv[r][hc] === true || lv[r][hc] === 'TRUE' || lv[r][hc] === 'true';
      if (String(lv[r][kc]) === p.kind && String(lv[r][vc]) === String(p.oldValue) && !hid) { found = r; break; }
    }
    if (found > -1) {                 // it's a custom item — just rename it
      lists.getRange(found + 1, vc + 1).setValue(p.newValue);
      if (ec > -1 && p.extra !== undefined && p.extra !== '') lists.getRange(found + 1, ec + 1).setValue(p.extra);
    } else {                          // built-in — hide the original, add a custom replacement
      lists.appendRow(rowFor_(lists, { id:'X'+new Date().getTime(), kind:p.kind, value:p.oldValue, hidden:true }));
      lists.appendRow(rowFor_(lists, { id:'X'+(new Date().getTime()+1), kind:p.kind, value:p.newValue, extra:(p.extra||''), hidden:false }));
    }
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function updateRow_(tabName, id, payload) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(tabName);
    var values = sheet.getDataRange().getValues();
    for (var i = 1; i < values.length; i++) {
      if (String(values[i][0]) === String(id)) {
        payload.id = id;
        payload.__ts = values[i][values[0].indexOf('Timestamp')] || new Date(); // keep original
        sheet.getRange(i + 1, 1, 1, values[0].length).setValues([rowFor_(sheet, payload)]);
        return { ok: true };
      }
    }
    return { ok: false, error: 'not found' };
  } finally { lock.releaseLock(); }
}
function updateExpense(p) { return updateRow_('Expenses', p.id, p); }
function updateTransfer(p) { return updateRow_('Transfers', p.id, p); }
function updateDisbursement(p) { p.net = (Number(p.gross) || 0) - (Number(p.fee) || 0); return updateRow_('Loan', p.id, p); }
function updateOther(p) { return updateRow_('Other', p.id, p); }

function deleteRow(tabName, id) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(tabName);
    var values = sheet.getDataRange().getValues();
    for (var i = values.length - 1; i >= 1; i--) {
      if (String(values[i][0]) === String(id)) { sheet.deleteRow(i + 1); return { ok: true }; }
    }
    return { ok: false, error: 'not found' };
  } finally { lock.releaseLock(); }
}

/* ---------- receipt photos (saved to a Drive folder) ---------- */

function uploadReceipt(p) {   // p: { data: base64(no prefix), mime, name }
  var folder = getReceiptFolder_();
  var blob = Utilities.newBlob(Utilities.base64Decode(p.data), p.mime || 'image/jpeg', p.name || ('receipt-' + Date.now() + '.jpg'));
  var file = folder.createFile(blob);
  try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
  return { ok: true, url: 'https://drive.google.com/file/d/' + file.getId() + '/view', id: file.getId() };
}

function getReceiptFolder_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('RECEIPT_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var it = DriveApp.getFoldersByName(RECEIPT_FOLDER);
  var folder = it.hasNext() ? it.next() : DriveApp.createFolder(RECEIPT_FOLDER);
  props.setProperty('RECEIPT_FOLDER_ID', folder.getId());
  return folder;
}
