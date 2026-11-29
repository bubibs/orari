
// --- CONFIGURATION ---
const SHEET_REPORTS = "Reports";
const SHEET_CONTACTS = "Contacts";
const SHEET_SETTINGS = "Settings";
const SHEET_USERS = "Users";
const SHEET_RESET_REQUESTS = "ResetRequests";

// --- DO POST ---
function doPost(e) {
  // Check if e exists
  if (!e || !e.postData) {
     return ContentService.createTextOutput(JSON.stringify({success:false, error:'No postData found. This function must be called via POST request.'})).setMimeType(ContentService.MimeType.JSON);
  }

  const params = typeof e.postData.contents === 'string' ? JSON.parse(e.postData.contents) : {};
  const action = e.parameter.action;
  
  if (action === 'saveReport') return saveReport(params);
  if (action === 'deleteReport') return deleteReport(params);
  if (action === 'saveContact') return saveContact(params);
  if (action === 'deleteContact') return deleteContact(params);
  if (action === 'saveSettings') return saveSettings(params);
  if (action === 'saveUser') return saveUser(params);
  if (action === 'deleteUser') return deleteUser(params);
  if (action === 'saveResetRequest') return saveResetRequest(params);
  if (action === 'getResetRequests') return getResetRequests(params);
  if (action === 'updateResetRequest') return updateResetRequest(params);

  return ContentService.createTextOutput(JSON.stringify({success:false, error:'Unknown action'})).setMimeType(ContentService.MimeType.JSON);
}

// --- DO GET ---
function doGet(e) {
  if (!e || !e.parameter) {
    return ContentService.createTextOutput("Error: No parameters found. If you are running this in the editor, use 'testDoGet' function instead.").setMimeType(ContentService.MimeType.TEXT);
  }

  const action = e.parameter.action;
  if (action === 'ping') return ContentService.createTextOutput("pong");
  if (action === 'getData') return getData(e.parameter);
  if (action === 'getResetRequests') return getResetRequests(e.parameter);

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
  }

  // 3. Settings (Month Specific + Per Utente)
  const sheetSettings = getOrCreateSheet(ss, SHEET_SETTINGS);
  const settingsRange = sheetSettings.getDataRange();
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
               // Crea chiave composta month_userId per supporto multi-utente
               const settingKey = s.userId ? `${s.month}_${s.userId}` : s.month;
               settingsMap[settingKey] = s;
            }
        });
    }
  }

  // Per utenti non primari: aggiungi le impostazioni specifiche dell'utente se non presenti
  // L'admin ha le impostazioni 'default' (senza userId) che servono come fallback
  if (userId && isPrimary === false) {
      // Se l'utente ha impostazioni specifiche per il mese corrente, le usa
      // Altrimenti usa 'default' dell'admin come fallback
      Object.keys(settingsMap).forEach(key => {
          const setting = settingsMap[key];
          if (setting.userId === userId && setting.month !== 'default') {
              // Impostazione specifica utente per mese - OK
          }
      });
  }

  // AUTO-INJECT DEFAULTS IF MISSING
  if (!settingsMap['default']) {
      const defaultSettings = {
          month: 'default',
          baseSalary: 3480.76,
          hourlyRate: 17.23,
          allowanceReturn: 30.00,
          allowanceOvernight: 60.00,
          allowanceForeign: 105.00,
          taxRate: 27
      };
      
      const sheet = getOrCreateSheet(ss, SHEET_SETTINGS);
      const headers = ['month', 'baseSalary', 'hourlyRate', 'allowanceReturn', 'allowanceOvernight', 'allowanceForeign', 'taxRate'];
      ensureHeaders(sheet, headers);
      
      const row = [
          defaultSettings.month,
          defaultSettings.baseSalary,
          defaultSettings.hourlyRate,
          defaultSettings.allowanceReturn,
          defaultSettings.allowanceOvernight,
          defaultSettings.allowanceForeign,
          defaultSettings.taxRate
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
  
  const headers = ['id', 'company', 'person', 'phone', 'city', 'street', 'number', 'user'];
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

function saveSettings(params) {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getOrCreateSheet(ss, SHEET_SETTINGS);

    // Aggiungiamo userId per supportare impostazioni per utente
    const headers = ['month', 'userId', 'baseSalary', 'hourlyRate', 'allowanceReturn', 'allowanceOvernight', 'allowanceForeign', 'taxRate'];
    ensureHeaders(sheet, headers);

    const data = sheet.getDataRange().getValues();
    // Cerca per month + userId (per utenti non primari) o solo month (per admin/default)
    const userId = params.userId || '';
    let rowIndex = data.findIndex(r => r[0] == params.month && (r[1] == userId || (userId === '' && (r[1] === '' || r[1] === undefined))));

    const parseNum = (v) => {
        if (v === undefined || v === null || v === '') return 0;
        let n = parseFloat(String(v).replace(',', '.'));
        return isNaN(n) ? 0 : n;
    };

    const row = [
        params.month,
        userId,
        parseNum(params.baseSalary),
        parseNum(params.hourlyRate),
        parseNum(params.allowanceReturn),
        parseNum(params.allowanceOvernight),
        parseNum(params.allowanceForeign),
        parseNum(params.taxRate)
    ];

    if (rowIndex > -1) {
        sheet.getRange(rowIndex + 1, 1, 1, row.length).setValues([row]);
    } else {
        sheet.appendRow(row);
    }

    return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
}

function saveUser(user) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_USERS);
  
  const headers = ['id', 'name', 'username', 'email', 'passwordHash', 'isPrimary', 'cloudUrl', 'hasFaceId', 'createdAt'];
  ensureHeaders(sheet, headers);
  
  const data = sheet.getDataRange().getValues();
  let rowIndex = data.findIndex(r => String(r[0]) === String(user.id) || (user.username && String(r[2]).toLowerCase() === String(user.username).toLowerCase()));
  
  const row = [
    user.id || ('user_' + new Date().getTime()),
    user.name || '',
    (user.username || '').toLowerCase(),
    (user.email || '').toLowerCase(),
    user.passwordHash || '',
    user.isPrimary === true || user.isPrimary === 'true' || user.isPrimary === 1,
    user.cloudUrl || '',
    user.hasFaceId === true || user.hasFaceId === 'true',
    user.createdAt || new Date().toISOString()
  ];
  
  if (rowIndex > -1) {
    sheet.getRange(rowIndex + 1, 1, 1, row.length).setValues([row]);
  } else {
    sheet.appendRow(row);
  }
  
  return ContentService.createTextOutput(JSON.stringify({success:true, user: user})).setMimeType(ContentService.MimeType.JSON);
}

function deleteUser(params) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_USERS);
  const data = sheet.getDataRange().getValues();
  let rowIndex = data.findIndex(r => 
    String(r[0]) === String(params.id) || 
    (params.username && String(r[2]).toLowerCase() === String(params.username).toLowerCase()) ||
    (params.email && String(r[3]).toLowerCase() === String(params.email).toLowerCase())
  );
  
  if (rowIndex > -1) {
    sheet.deleteRow(rowIndex + 1);
    return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
  }
  return ContentService.createTextOutput(JSON.stringify({success:false, error: 'User not found'})).setMimeType(ContentService.MimeType.JSON);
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

// --- RESET REQUESTS ---

function saveResetRequest(params) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_RESET_REQUESTS);

  const headers = ['id', 'userId', 'userName', 'userEmail', 'username', 'code', 'expiresAt', 'status', 'createdAt', 'requestedAt', 'handledAt'];
  ensureHeaders(sheet, headers);

  const data = sheet.getDataRange().getValues();
  let rowIndex = data.findIndex(r => String(r[0]) === String(params.id));

  const row = [
    params.id,
    params.userId,
    params.userName,
    (params.userEmail || '').toLowerCase(),
    (params.username || '').toLowerCase(),
    params.code || '',
    params.expiresAt || '',
    params.status || 'pending',
    params.createdAt || new Date().toISOString(),
    params.requestedAt || new Date().toISOString(),
    params.handledAt || ''
  ];

  if (rowIndex > -1) {
    sheet.getRange(rowIndex + 1, 1, 1, row.length).setValues([row]);
  } else {
    sheet.appendRow(row);
  }

  return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
}

function getResetRequests(params) {
  params = params || {};
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_RESET_REQUESTS);
  const data = sheet.getDataRange().getValues();
  let requests = [];
  if (data && data.length > 1) {
    const headers = data.shift();
    requests = data.map(row => {
      let r = {};
      headers.forEach((h, i) => r[h] = row[i]);
      return r;
    });
  }

  // Filtra solo pending se richiesto
  if (params.status === 'pending') {
    requests = requests.filter(r => String(r.status || '').toLowerCase() === 'pending');
  }

  return ContentService.createTextOutput(JSON.stringify({success:true, requests: requests})).setMimeType(ContentService.MimeType.JSON);
}

function updateResetRequest(params) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_RESET_REQUESTS);
  const data = sheet.getDataRange().getValues();
  let rowIndex = data.findIndex(r => String(r[0]) === String(params.id));

  if (rowIndex > -1) {
    const headers = data[0] || [];
    const row = data[rowIndex];
    // Aggiorna solo i campi forniti
    if (params.status !== undefined) row[headers.indexOf('status')] = params.status;
    if (params.handledAt !== undefined) row[headers.indexOf('handledAt')] = params.handledAt;

    sheet.getRange(rowIndex + 1, 1, 1, row.length).setValues([row]);
    return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
  }
  return ContentService.createTextOutput(JSON.stringify({success:false, error: 'Request not found'})).setMimeType(ContentService.MimeType.JSON);
}
