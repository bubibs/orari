// --- CONFIGURATION ---
const SHEET_REPORTS = "Reports";
const SHEET_CONTACTS = "Contacts";
const SHEET_SETTINGS = "Settings";
const SHEET_USERS = "Users";

// --- DO POST ---
function doPost(e) {
  console.log('[doPost] Request received');
  console.log('[doPost] Parameters:', JSON.stringify(e ? e.parameter : null));
  console.log('[doPost] Post data type:', e && e.postData ? typeof e.postData.contents : 'no postData');

  if (!e || !e.postData) {
    console.error('[doPost] Missing e or postData');
    return ContentService.createTextOutput(JSON.stringify({success:false, error:'No postData found. This function must be called via POST request.'})).setMimeType(ContentService.MimeType.JSON);
  }

  let params = {};
  try {
    if (typeof e.postData.contents === 'string') {
      params = JSON.parse(e.postData.contents);
      console.log('[doPost] Parsed JSON params, keys:', Object.keys(params));
    } else if (typeof e.postData.contents === 'object') {
      params = e.postData.contents;
      console.log('[doPost] Direct object params, keys:', Object.keys(params));
    }
  } catch (parseError) {
    console.error('[doPost] Parse error, trying form data fallback:', parseError);
    // Fallback: try to parse as form-urlencoded
    if (e.parameter) {
      params = {};
      for (let key in e.parameter) {
        params[key] = e.parameter[key];
      }
      console.log('[doPost] Form params, keys:', Object.keys(params));
    }
  }

  const action = e.parameter ? e.parameter.action : '';
  console.log('[doPost] Action:', action);

  if (action === 'saveReport') return saveReport(params);
  if (action === 'deleteReport') return deleteReport(params);
  if (action === 'saveContact') return saveContact(params);
  if (action === 'deleteContact') return deleteContact(params);
  if (action === 'updateContact') return updateContact(params);
  if (action === 'saveSettings') return saveSettings(params);
  if (action === 'saveSettingsMensili') return saveSettingsMensili(params);
  if (action === 'saveUser') return saveUser(params);
  if (action === 'deleteUser') return deleteUser(params);

  console.error('[doPost] Unknown action:', action);
  return ContentService.createTextOutput(JSON.stringify({success:false, error:'Unknown action: ' + action})).setMimeType(ContentService.MimeType.JSON);
}

// --- DO GET ---
function doGet(e) {
  if (!e || !e.parameter) {
    return ContentService.createTextOutput("Error: No parameters found. If you are running this in the editor, use 'testDoGet' function instead.").setMimeType(ContentService.MimeType.TEXT);
  }

  const action = e.parameter.action;
  if (action === 'ping') return ContentService.createTextOutput("pong");
  if (action === 'getData') return getData(e.parameter);
  if (action === 'getSettingsMensili') return getSettingsMensili(e.parameter);

  return ContentService.createTextOutput(JSON.stringify({success:false, error:'Unknown action'})).setMimeType(ContentService.MimeType.JSON);
}

// --- TEST FUNCTION ---
function testDoGet() {
  const e = {
    parameter: {
      action: 'getData'
    }
  };
  const result = doGet(e);
  Logger.log(result.getContent());
}

// --- ACTIONS ---

function getData(params) {
  params = params || {};
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const userId = params.userId || '';
  const userEmail = params.userEmail ? params.userEmail.toLowerCase() : '';
  const isPrimary = params.isPrimary === '1' || !userId;

  // 1. Reports
  const sheetReports = getOrCreateSheet(ss, SHEET_REPORTS);
  const dataRange = sheetReports.getDataRange();
  const values = dataRange.getValues();
  const displayValues = dataRange.getDisplayValues();

  let reports = [];
  if (values && values.length > 1) {
    const headersReports = values.shift();
    displayValues.shift();

    reports = values.map((row, rowIndex) => {
      let r = {};
      headersReports.forEach((h, i) => {
          let val = row[i];
          let displayVal = displayValues[rowIndex][i];

          let key = String(h).toLowerCase().replace(/[^a-z0-9]/g, '');
          if (!key) key = 'column' + i;

          if (key === 'date') {
               if (val instanceof Date) {
                   r[key] = Utilities.formatDate(val, ss.getSpreadsheetTimeZone(), "yyyy-MM-dd");
               } else {
                   r[key] = displayVal;
               }
               return;
          }

          const isNumeric = ['totalhours', 'overtime', 'overtime25', 'overtime50', 'straordinari', 'straord', 'ore'].some(term => key.includes(term));

          if (isNumeric) {
               if (displayVal.includes(':')) {
                   let parts = displayVal.split(':');
                   let h = parseInt(parts[0], 10) || 0;
                   let m = parseInt(parts[1], 10) || 0;
                   r[key] = parseFloat((h + (m / 60)).toFixed(2));
               } else {
                   let n = parseFloat(displayVal.replace(',', '.'));
                   r[key] = isNaN(n) ? 0 : n;
               }
               return;
          }

          r[key] = val;
      });
      return r;
    });

    // Filtro Multi-Utente:
    // Se utente primario (o nessun userId): restituisce tutti i record (inclusi i record legacy).
    // Se altro utente: restituisce solo i record associati al suo userId o userEmail.
    if (!isPrimary && userId) {
      reports = reports.filter(r => {
        const rUser = String(r.user || r.userid || '').trim();
        const rEmail = String(r.useremail || '').trim().toLowerCase();
        return rUser === String(userId) || (userEmail && rEmail === userEmail);
      });
    }
  }

  // 2. Contacts
  const sheetContacts = getOrCreateSheet(ss, SHEET_CONTACTS);
  const dataContacts = sheetContacts.getDataRange().getValues();
  let contacts = [];
  if (dataContacts && dataContacts.length > 1) {
    const headersContacts = dataContacts.shift();
    contacts = dataContacts.map(row => {
      let c = {};
      headersContacts.forEach((h, i) => c[h] = row[i]);
      return c;
    });

    // Rubrica condivisa per tutti gli utenti (compreso l'amministratore)
    // For non-primary users, still show all contacts but they can edit/delete
    // For primary user, show all contacts
    // Contacts are NOT filtered by userId - they are shared
  }

  // 3. Settings (Month Specific)
  const sheetSettings = getOrCreateSheet(ss, SHEET_SETTINGS);
  const expectedHeaders = ['month', 'year', 'baseSalary', 'hourlyRate', 'allowanceReturn', 'allowanceOvernight', 'allowanceForeign', 'taxRate', 'userId', 'userEmail'];
  ensureHeaders(sheetSettings, expectedHeaders);

  // Read full expected header width to catch empty trailing columns (userId, userEmail)
  const settingsRange = sheetSettings.getRange(1, 1, sheetSettings.getLastRow(), expectedHeaders.length);
  const valuesSettings = settingsRange.getValues();
  const displaySettings = settingsRange.getDisplayValues();

  let settingsMap = {};
  if (valuesSettings && valuesSettings.length > 1) {
    const headersSettings = valuesSettings.shift();
    displaySettings.shift();

    if (headersSettings && headersSettings.length > 0) {
        const numericFields = ['baseSalary', 'hourlyRate', 'allowanceReturn', 'allowanceOvernight', 'allowanceForeign', 'taxRate'];

        valuesSettings.forEach((row, rowIndex) => {
            let s = {};
            headersSettings.forEach((h, i) => s[h] = row[i]);

            if (s.month) {
               Object.keys(s).forEach(k => {
                   if (numericFields.includes(k)) {
                       let dVal = displaySettings[rowIndex][headersSettings.indexOf(k)];
                       let n = parseFloat(dVal.replace(/[^-0-9,.]/g, '').replace(',', '.'));
                       s[k] = isNaN(n) ? (parseFloat(s[k]) || 0) : n;
                   }
               });
               settingsMap[s.month] = s;
            }
        });
    }
  }

  // AUTO-INJECT DEFAULTS IF MISSING
  if (!settingsMap['default']) {
      const defaultSettings = {
          month: 'default',
          year: new Date().getFullYear(),
          baseSalary: 3480.76,
          hourlyRate: 17.23,
          allowanceReturn: 30.00,
          allowanceOvernight: 60.00,
          allowanceForeign: 105.00,
          taxRate: 27
      };

      const sheet = getOrCreateSheet(ss, SHEET_SETTINGS);
      const headers = ['month', 'year', 'baseSalary', 'hourlyRate', 'allowanceReturn', 'allowanceOvernight', 'allowanceForeign', 'taxRate', 'userId', 'userEmail'];
      ensureHeaders(sheet, headers);

      const row = [
          defaultSettings.month,
          defaultSettings.year,
          defaultSettings.baseSalary,
          defaultSettings.hourlyRate,
          defaultSettings.allowanceReturn,
          defaultSettings.allowanceOvernight,
          defaultSettings.allowanceForeign,
          defaultSettings.taxRate,
          '',
          ''
      ];
      sheet.appendRow(row);
      settingsMap['default'] = defaultSettings;
  }

  // 4. Users
  const sheetUsers = getOrCreateSheet(ss, SHEET_USERS);
  const dataUsers = sheetUsers.getDataRange().getValues();
  let users = [];
  if (dataUsers && dataUsers.length > 1) {
    const headersUsers = dataUsers.shift();
    users = dataUsers.map(row => {
      let u = {};
      headersUsers.forEach((h, i) => u[h] = row[i]);
      return u;
    });
  }

  // 5. Daily Quote
  const quote = getDailyQuote();

  return ContentService.createTextOutput(JSON.stringify({
    reports: reports,
    contacts: contacts,
    settings: settingsMap,
    users: users,
    quote: quote
  })).setMimeType(ContentService.MimeType.JSON);
}

function getDailyQuote() {
    try {
        const res = UrlFetchApp.fetch("https://zenquotes.io/api/today");
        const data = JSON.parse(res.getContentText());

        if (data && data.length > 0) {
            const quote = data[0];
            const itText = LanguageApp.translate(quote.q, 'en', 'it');
            return { text: itText, author: quote.a };
        }
    } catch (e) {
        return { text: "L'unico modo per fare un ottimo lavoro è amare quello che fai.", author: "Steve Jobs" };
    }
    return { text: "Tutto sembra impossibile finché non viene fatto.", author: "Nelson Mandela" };
}

function saveReport(report) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_REPORTS);

  // Headers con supporto Multi-Tenant (user, userEmail)
  const headers = ['id', 'date', 'type', 'location', 'starttime', 'endtime', 'totalhours', 'overtime', 'overtime25', 'overtime50', 'absence', 'lunchbreak', 'notes', 'timestamp', 'user', 'userEmail'];
  ensureHeaders(sheet, headers);

  const data = sheet.getDataRange().getValues();
  let rowIndex = data.findIndex(r => r[0] == report.id);

  const row = [
    report.id,
    report.date,
    report.type,
    report.location,
    report.startTime,
    report.endTime,
    report.totalHours,
    report.overtime,
    report.overtime25 || 0,
    report.overtime50 || 0,
    report.absence,
    report.lunchBreak,
    report.notes,
    new Date(),
    report.userId || report.user || '',
    report.userEmail || ''
  ];

  if (rowIndex > -1) {
    sheet.getRange(rowIndex + 1, 1, 1, row.length).setValues([row]);
  } else {
    sheet.appendRow(row);
  }

  return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
}

function deleteReport(params) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_REPORTS);
  const data = sheet.getDataRange().getValues();
  let rowIndex = data.findIndex(r => r[0] == params.id);

  if (rowIndex > -1) {
    sheet.deleteRow(rowIndex + 1);
    return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
  }
  return ContentService.createTextOutput(JSON.stringify({success:false, error: 'Not found'})).setMimeType(ContentService.MimeType.JSON);
}

function saveContact(contact) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_CONTACTS);

  const headers = ['id', 'company', 'person', 'phone', 'city', 'street', 'number', 'userId'];
  ensureHeaders(sheet, headers);

  const data = sheet.getDataRange().getValues();
  let rowIndex = data.findIndex(r => r[0] == contact.id);

  const row = [
      contact.id,
      contact.company,
      contact.person,
      contact.phone,
      contact.city || '',
      contact.street || '',
      contact.number || '',
      contact.userId || contact.user || ''
  ];

  if (rowIndex > -1) {
    sheet.getRange(rowIndex + 1, 1, 1, row.length).setValues([row]);
  } else {
    sheet.appendRow(row);
  }

  return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
}

function deleteContact(params) {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getOrCreateSheet(ss, SHEET_CONTACTS);
    const data = sheet.getDataRange().getValues();
    let rowIndex = data.findIndex(r => r[0] == params.id);

    if (rowIndex > -1) {
        sheet.deleteRow(rowIndex + 1);
        return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
    }
    return ContentService.createTextOutput(JSON.stringify({success:false, error: 'Not found'})).setMimeType(ContentService.MimeType.JSON);
}

function updateContact(params) {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getOrCreateSheet(ss, SHEET_CONTACTS);

    const headers = ['id', 'company', 'person', 'phone', 'city', 'street', 'number', 'userId'];
    ensureHeaders(sheet, headers);

    const data = sheet.getDataRange().getValues();
    let rowIndex = data.findIndex(r => r[0] == params.id);

    const row = [
        params.id,
        params.azienda || params.company || '',
        params.referente || params.person || '',
        params.telefono || params.phone || '',
        params.citta || params.city || '',
        params.via || params.street || '',
        params.number || '',
        params.userId || ''
    ];

    if (rowIndex > -1) {
        sheet.getRange(rowIndex + 1, 1, 1, row.length).setValues([row]);
    } else {
        sheet.appendRow(row);
    }

    return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
}

function saveSettings(params) {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getOrCreateSheet(ss, SHEET_SETTINGS);

    const expectedHeaders = ['month', 'year', 'baseSalary', 'hourlyRate', 'allowanceReturn', 'allowanceOvernight', 'allowanceForeign', 'taxRate', 'userId', 'userEmail'];
    ensureHeaders(sheet, expectedHeaders);

    // Get current headers - read full expected width to catch empty trailing columns
    const currentHeaders = sheet.getRange(1, 1, 1, expectedHeaders.length).getValues()[0];
    const colIndex = {};
    currentHeaders.forEach((h, i) => { colIndex[h] = i; });

    // Read full expected header width to catch empty trailing columns (userId, userEmail)
    const data = sheet.getRange(1, 1, sheet.getLastRow(), expectedHeaders.length).getValues();

    // DEBUG LOG
    Logger.log('saveSettings params: ' + JSON.stringify(params));
    Logger.log('Current headers: ' + JSON.stringify(currentHeaders));
    Logger.log('Data rows: ' + data.length);

    // Find by month + year + userId combination (use header names)
    let rowIndex = -1;
    if (data.length > 1) {
        const monthCol = colIndex.month !== undefined ? colIndex.month : 0;
        const yearCol = colIndex.year !== undefined ? colIndex.year : 1;
        const userIdCol = colIndex.userId !== undefined ? colIndex.userId : 8;

        rowIndex = data.findIndex((r, idx) => {
            if (idx === 0) return false; // skip header
            // Skip 'default' row - it's a template, not a user setting
            if (r[monthCol] === 'default') return false;
            const match = r[monthCol] == params.month &&
                   r[yearCol] == params.year &&
                   (r[userIdCol] || '') == (params.userId || '');
            if (match) Logger.log('Found match at row ' + (idx + 1) + ': ' + JSON.stringify(r));
            return match;
        });
        // Adjust for header row
        if (rowIndex > -1) rowIndex = rowIndex; // already 0-based from data array
    }

    const parseNum = (v) => {
        if (v === undefined || v === null || v === '') return 0;
        let n = parseFloat(String(v).replace(',', '.'));
        return isNaN(n) ? 0 : n;
    };

    // Build row object by header name
    const rowData = {
        month: params.month,
        year: params.year,
        baseSalary: parseNum(params.baseSalary),
        hourlyRate: parseNum(params.hourlyRate),
        allowanceReturn: parseNum(params.allowanceReturn),
        allowanceOvernight: parseNum(params.allowanceOvernight),
        allowanceForeign: parseNum(params.allowanceForeign),
        taxRate: parseNum(params.taxRate),
        userId: params.userId || '',
        userEmail: params.userEmail || ''
    };

    // Convert to array matching current header order
    const row = currentHeaders.map(h => rowData[h] !== undefined ? rowData[h] : '');

    Logger.log('Writing row: ' + JSON.stringify(row));
    Logger.log('Row index: ' + rowIndex + ' (0-based from data array, so sheet row = ' + (rowIndex + 2) + ')');

    if (rowIndex > -1) {
        sheet.getRange(rowIndex + 2, 1, 1, row.length).setValues([row]); // +2: 1 for header, 1 for 1-based
    } else {
        sheet.appendRow(row);
    }

    // Verify written
    const verify = sheet.getRange(sheet.getLastRow(), 1, 1, expectedHeaders.length).getValues()[0];
    Logger.log('Verified written: ' + JSON.stringify(verify));

    return ContentService.createTextOutput(JSON.stringify({success:true, debug: {rowIndex, written: row, verified: verify}})).setMimeType(ContentService.MimeType.JSON);
}

function saveSettingsMensili(params) {
    return saveSettings(params);
}

function getSettingsMensili(params) {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getOrCreateSheet(ss, SHEET_SETTINGS);

    const expectedHeaders = ['month', 'year', 'baseSalary', 'hourlyRate', 'allowanceReturn', 'allowanceOvernight', 'allowanceForeign', 'taxRate', 'userId', 'userEmail'];
    ensureHeaders(sheet, expectedHeaders);

    // Read full expected header width to catch empty trailing columns (userId, userEmail)
    const data = sheet.getRange(1, 1, sheet.getLastRow(), expectedHeaders.length).getValues();
    const month = params.month;
    const year = params.year;
    const userId = params.userId || '';
    const userEmail = params.userEmail ? params.userEmail.toLowerCase() : '';
    const isPrimary = params.isPrimary === '1' || !userId;

    // Create the key for this month/year
    const monthKey = `${year}-${String(month).padStart(2, '0')}`;

    let settingsMap = {};
    if (data && data.length > 1) {
        const headersSettings = data.shift();

        if (headersSettings && headersSettings.length > 0) {
            const numericFields = ['baseSalary', 'hourlyRate', 'allowanceReturn', 'allowanceOvernight', 'allowanceForeign', 'taxRate'];

            data.forEach((row, rowIndex) => {
                let s = {};
                headersSettings.forEach((h, i) => s[h] = row[i]);

                if (s.month && s.year) {
                    Object.keys(s).forEach(k => {
                        if (numericFields.includes(k)) {
                            let dVal = s[k];
                            let n = parseFloat(dVal);
                            s[k] = isNaN(n) ? 0 : n;
                        }
                    });

                    // For primary user, return all settings; for regular users, filter by userId
                    if (isPrimary || String(s.userId) === String(userId) || (userEmail && String(s.userEmail) === userEmail)) {
                        const key = `${s.year}-${String(s.month).padStart(2, '0')}`;
                        settingsMap[key] = s;
                    }
                }
            });
        }
    }

    // Return settings for the requested month/year
    const result = settingsMap[monthKey] || {};

    return ContentService.createTextOutput(JSON.stringify({
        success: true,
        data: result
    })).setMimeType(ContentService.MimeType.JSON);
}

function saveUser(user) {
  try {
    console.log('[saveUser] Input received:', JSON.stringify(user));

    if (!user || typeof user !== 'object') {
      console.error('[saveUser] Invalid user object');
      return ContentService.createTextOutput(JSON.stringify({success:false, error: 'Invalid user data'})).setMimeType(ContentService.MimeType.JSON);
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getOrCreateSheet(ss, SHEET_USERS);

    const headers = ['id', 'name', 'username', 'email', 'passwordHash', 'isPrimary', 'cloudUrl', 'hasFaceId', 'createdAt'];
    ensureHeaders(sheet, headers);

    const userId = user.id || ('user_' + new Date().getTime());
    const userName = (user.username || user.name || '').trim();
    const userEmail = (user.email || '').trim().toLowerCase();

    console.log('[saveUser] Looking for existing user - ID:', userId, 'Username:', userName, 'Email:', userEmail);

    const data = sheet.getDataRange().getValues();
    let rowIndex = -1;

    for (let i = 1; i < data.length; i++) {
      const rowId = String(data[i][0] || '');
      const rowUsername = String(data[i][2] || '').toLowerCase();
      const rowEmail = String(data[i][3] || '').toLowerCase();

      if (String(rowId) === String(userId) ||
          (userName && rowUsername === userName.toLowerCase()) ||
          (userEmail && rowEmail === userEmail)) {
        rowIndex = i;
        break;
      }
    }

    console.log('[saveUser] Row index found:', rowIndex);

    // Normalizza isPrimary
    let isPrimaryValue = false;
    if (user.isPrimary === true || user.isPrimary === 'true' || user.isPrimary === 1 || user.isPrimary === '1') {
      isPrimaryValue = true;
    }

    // Normalizza hasFaceId
    let hasFaceIdValue = false;
    if (user.hasFaceId === true || user.hasFaceId === 'true' || user.hasFaceId === 1 || user.hasFaceId === '1') {
      hasFaceIdValue = true;
    }

    const row = [
      userId,
      user.name || userName || '',
      (user.username || userName || '').toLowerCase(),
      userEmail,
      user.passwordHash || '',
      isPrimaryValue,
      user.cloudUrl || '',
      hasFaceIdValue,
      user.createdAt || new Date().toISOString()
    ];

    console.log('[saveUser] Saving row:', JSON.stringify(row));

    if (rowIndex > -1) {
      sheet.getRange(rowIndex + 1, 1, 1, row.length).setValues([row]);
      console.log('[saveUser] Updated existing user at row', rowIndex + 1);
    } else {
      sheet.appendRow(row);
      console.log('[saveUser] Appended new user at row', sheet.getLastRow());
    }

    const savedUser = {
      id: userId,
      name: row[1],
      username: row[2],
      email: row[3],
      passwordHash: row[4],
      isPrimary: isPrimaryValue,
      cloudUrl: row[6],
      hasFaceId: row[7],
      createdAt: row[8]
    };

    console.log('[saveUser] Success, returning user:', JSON.stringify(savedUser));
    return ContentService.createTextOutput(JSON.stringify({success:true, user: savedUser})).setMimeType(ContentService.MimeType.JSON);
  } catch (e) {
    console.error('[saveUser] Error:', e.toString(), e);
    return ContentService.createTextOutput(JSON.stringify({success:false, error: e.toString()})).setMimeType(ContentService.MimeType.JSON);
  }
}

function deleteUser(params) {
  try {
    console.log('[deleteUser] Input received:', JSON.stringify(params));

    if (!params || !params.id) {
      console.error('[deleteUser] Missing params or id');
      return ContentService.createTextOutput(JSON.stringify({success:false, error: 'Missing user id'})).setMimeType(ContentService.MimeType.JSON);
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getOrCreateSheet(ss, SHEET_USERS);
    const data = sheet.getDataRange().getValues();
    let rowIndex = -1;

    for (let i = 1; i < data.length; i++) {
      const rowId = String(data[i][0] || '');
      const rowUsername = String(data[i][2] || '').toLowerCase();
      const rowEmail = String(data[i][3] || '').toLowerCase();
      const targetId = String(params.id);
      const targetUsername = params.username ? String(params.username).toLowerCase() : '';
      const targetEmail = params.email ? String(params.email).toLowerCase() : '';

      if (String(rowId) === targetId ||
          (targetUsername && rowUsername === targetUsername) ||
          (targetEmail && rowEmail === targetEmail)) {
        rowIndex = i;
        break;
      }
    }

    console.log('[deleteUser] Row index found:', rowIndex);

    if (rowIndex > -1) {
      sheet.deleteRow(rowIndex + 1);
      console.log('[deleteUser] Deleted user at row', rowIndex + 1);
      return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
    }
    console.log('[deleteUser] User not found');
    return ContentService.createTextOutput(JSON.stringify({success:false, error: 'User not found'})).setMimeType(ContentService.MimeType.JSON);
  } catch (e) {
    console.error('[deleteUser] Error:', e.toString(), e);
    return ContentService.createTextOutput(JSON.stringify({success:false, error: e.toString()})).setMimeType(ContentService.MimeType.JSON);
  }
}

// --- UTILITIES ---

function getOrCreateSheet(ss, name) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  return sheet;
}

function ensureHeaders(sheet, headers) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    return;
  }

  // Se mancano nuove colonne (es. user, userEmail), le aggiunge in coda
  const currentHeaders = sheet.getRange(1, 1, 1, Math.max(1, sheet.getLastColumn())).getValues()[0];
  const missing = [];
  headers.forEach(h => {
    if (!currentHeaders.includes(h)) missing.push(h);
  });
  if (missing.length > 0) {
    sheet.getRange(1, currentHeaders.length + 1, 1, missing.length).setValues([missing]);
  }
}