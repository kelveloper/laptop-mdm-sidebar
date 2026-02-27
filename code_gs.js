// ============================================================
// EXISTING: Date formatting on edit
// ============================================================

function onEdit(e) {
  var sheet = e.source.getActiveSheet();
  var sheetName = sheet.getName();

  // Only run on the Distribution Tracker sheets
  if (sheetName !== "Distribution Tracker (AFTER)" && sheetName !== "Distribution Tracker") return;

  var range = e.range;
  var col = range.getColumn();

  // Column E (5) = Date Assigned, Column J (10) = Returned
  if (col !== 5 && col !== 10) return;

  var value = range.getValue();
  if (!value || value === "") return;

  // If it's already a Date object, format it
  if (value instanceof Date) {
    var formatted = (value.getMonth() + 1) + "/" + value.getDate() + "/" + value.getFullYear();
    range.setValue(formatted);
    return;
  }

  // If it's a string, try to parse it
  var str = value.toString().trim();

  // Already in M/D/YYYY format
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(str)) return;

  var months = {
    'january': 1, 'february': 2, 'march': 3, 'april': 4,
    'may': 5, 'june': 6, 'july': 7, 'august': 8,
    'september': 9, 'october': 10, 'november': 11, 'december': 12,
    'jan': 1, 'feb': 2, 'mar': 3, 'apr': 4,
    'sept': 9, 'oct': 10, 'nov': 11, 'dec': 12
  };

  // "Month DD, YYYY" or "Month DD,YYYY"
  var match = str.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s*(\d{4})$/);
  if (match) {
    var month = months[match[1].toLowerCase()];
    if (month) {
      range.setValue(month + "/" + parseInt(match[2]) + "/" + match[3]);
      return;
    }
  }

  // "M/D/YY" - expand 2-digit year
  match = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2})$/);
  if (match) {
    var year = parseInt(match[3]) + 2000;
    range.setValue(parseInt(match[1]) + "/" + parseInt(match[2]) + "/" + year);
    return;
  }
}

// ============================================================
// NEW: SimpleMDM Sidebar Integration
// ============================================================

var SHEET_NAME = "Distribution Tracker (AFTER)";
var API_BASE = "https://api.simplemdm.com/api/v1";

// --- Menu & Sidebar ---

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Laptop MDM")
    .addItem("Open Sidebar", "showSidebar")
    .addToUi();
}

function showSidebar() {
  var html = HtmlService.createHtmlOutputFromFile("Sidebar")
    .setTitle("Laptop MDM")
    .setWidth(300);
  SpreadsheetApp.getUi().showSidebar(html);
}

// --- API Key Management ---

function getApiKey() {
  return PropertiesService.getScriptProperties().getProperty("SIMPLEMDM_API_KEY") || "";
}

function setApiKey(key) {
  PropertiesService.getScriptProperties().setProperty("SIMPLEMDM_API_KEY", key);
  return true;
}

function clearApiKey() {
  PropertiesService.getScriptProperties().deleteProperty("SIMPLEMDM_API_KEY");
  return true;
}

// --- Helper: Build auth headers ---

function mdmHeaders_() {
  var apiKey = getApiKey();
  if (!apiKey) throw new Error("SimpleMDM API key not configured. Please set it in the sidebar.");
  return {
    "Authorization": "Basic " + Utilities.base64Encode(apiKey + ":"),
    "Accept": "application/json"
  };
}

// --- Search SimpleMDM for a device ---

function searchDevice(serial) {
  serial = serial.trim();
  if (!serial) throw new Error("Please enter a serial number.");

  var url = API_BASE + "/devices?search=" + encodeURIComponent(serial);
  var response = UrlFetchApp.fetch(url, {
    method: "get",
    headers: mdmHeaders_(),
    muteHttpExceptions: true
  });

  var code = response.getResponseCode();
  if (code === 401) throw new Error("Invalid API key. Please update it in Settings.");
  if (code !== 200) throw new Error("SimpleMDM API error (HTTP " + code + "): " + response.getContentText());

  var json = JSON.parse(response.getContentText());
  var devices = json.data || [];

  if (devices.length === 0) {
    return { found: false, serial: serial };
  }

  // Find exact serial match (SimpleMDM search is fuzzy)
  var device = null;
  for (var i = 0; i < devices.length; i++) {
    if (devices[i].attributes.serial_number &&
        devices[i].attributes.serial_number.toUpperCase() === serial.toUpperCase()) {
      device = devices[i];
      break;
    }
  }

  if (!device) {
    // Fall back to first result if no exact match
    device = devices[0];
  }

  var attrs = device.attributes;
  return {
    found: true,
    id: device.id,
    name: attrs.name || "",
    serial_number: attrs.serial_number || "",
    model: attrs.model || attrs.model_name || "",
    enrollment_status: attrs.enrollment_status || "",
    last_seen_at: attrs.last_seen_at || "",
    os_version: attrs.os_version || ""
  };
}

// --- Look up serial in the spreadsheet ---

function getSheetData(serial) {
  serial = serial.trim().toUpperCase();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error('Sheet "' + SHEET_NAME + '" not found.');

  var data = sheet.getDataRange().getValues();
  // Row 0 is the header: Label, Type, Assigned To, Serial #, Date Assigned, Ownership, Status, Lease End Date, Notes, Returned
  // Columns:              A(0)   B(1)  C(2)         D(3)      E(4)           F(5)       G(6)    H(7)             I(8)   J(9)

  for (var r = 1; r < data.length; r++) {
    var cellSerial = (data[r][3] || "").toString().trim().toUpperCase();
    if (cellSerial === serial) {
      return {
        found: true,
        row: r + 1, // 1-indexed for Sheets
        label: String(data[r][0] || ""),
        type: String(data[r][1] || ""),
        assignedTo: String(data[r][2] || ""),
        serial: String(data[r][3] || ""),
        dateAssigned: String(data[r][4] || ""),
        ownership: String(data[r][5] || ""),
        status: String(data[r][6] || ""),
        leaseEndDate: String(data[r][7] || ""),
        notes: String(data[r][8] || ""),
        returned: String(data[r][9] || "")
      };
    }
  }

  return { found: false, serial: serial };
}

// --- Wipe a device ---

function wipeDevice(deviceId, serial) {
  // Safety checks using sheet data
  var sheetData = getSheetData(serial);

  if (!sheetData.found) {
    throw new Error(
      'Safety check failed: Device not found in the spreadsheet. ' +
      'Cannot wipe a device that isn\'t tracked in the sheet.'
    );
  }

  var status = sheetData.status.toString().trim();
  var ownership = sheetData.ownership.toString().trim();

  if (status !== "Returned" && status !== "Locked") {
    throw new Error(
      'Safety check failed: Device status is "' + status + '". ' +
      'Status must be "Returned" or "Locked" before wiping. ' +
      'Please update the sheet first.'
    );
  }

  if (ownership.toLowerCase() === "donated") {
    throw new Error(
      'Safety check failed: This device is marked as "Donated". ' +
      'Donated devices should not be wiped. Contact your admin if this is incorrect.'
    );
  }

  // Call SimpleMDM wipe endpoint
  var url = API_BASE + "/devices/" + deviceId + "/wipe";
  var response = UrlFetchApp.fetch(url, {
    method: "post",
    headers: mdmHeaders_(),
    muteHttpExceptions: true
  });

  var code = response.getResponseCode();
  if (code === 401) throw new Error("Invalid API key.");
  if (code !== 202 && code !== 200 && code !== 204) {
    throw new Error("Wipe failed (HTTP " + code + "): " + response.getContentText());
  }

  // Update sheet: set Status to "Locked", add note
  if (sheetData.found) {
    updateSheetAfterAction_(sheetData.row, "Locked", "Wipe command sent via MDM sidebar on " + todayString_());
  }

  return { success: true, message: "Wipe command sent successfully for " + serial + "." };
}

// --- Lock a device ---

function lockDevice(deviceId, serial) {
  var url = API_BASE + "/devices/" + deviceId + "/lock";
  var response = UrlFetchApp.fetch(url, {
    method: "post",
    headers: mdmHeaders_(),
    muteHttpExceptions: true
  });

  var code = response.getResponseCode();
  if (code === 401) throw new Error("Invalid API key.");
  if (code !== 202 && code !== 200 && code !== 204) {
    throw new Error("Lock failed (HTTP " + code + "): " + response.getContentText());
  }

  // Update sheet: add note
  var sheetData = getSheetData(serial);
  if (sheetData.found) {
    updateSheetAfterAction_(sheetData.row, null, "Lock command sent via MDM sidebar on " + todayString_());
  }

  return { success: true, message: "Lock command sent successfully for " + serial + "." };
}

// --- Helpers ---

function updateSheetAfterAction_(row, newStatus, noteText) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) return;

  // Update Status (column G = 7) if provided
  if (newStatus) {
    sheet.getRange(row, 7).setValue(newStatus);
  }

  // Append to Notes (column I = 9)
  var existingNotes = sheet.getRange(row, 9).getValue() || "";
  var separator = existingNotes ? " | " : "";
  sheet.getRange(row, 9).setValue(existingNotes + separator + noteText);
}

function todayString_() {
  var d = new Date();
  return (d.getMonth() + 1) + "/" + d.getDate() + "/" + d.getFullYear();
}
