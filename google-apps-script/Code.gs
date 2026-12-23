/**
 * Google Apps Script Web App untuk RSVP & Doa/Ucapan
 * The Engagement of Aninnda Yunishinta & Yusuf Wijaya
 *
 * Cara pasang:
 * 1. Buat Google Spreadsheet baru di sheets.google.com
 * 2. Klik menu Extensions -> Apps Script
 * 3. Hapus kode lama, tempel seluruh isi file ini, lalu Save
 * 4. Klik Deploy -> New deployment -> pilih Type: Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Klik Deploy, izinkan akses, lalu salin Web app URL
 * 6. Tempel URL tersebut ke variabel GOOGLE_SHEET_URL di file public/app.js
 */

const SHEET_NAME = 'RSVP';
const HEADERS = ['Timestamp', 'Kode', 'Nama', 'Kehadiran', 'Jumlah Tamu', 'Doa & Ucapan'];

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  return sheet;
}

function readWishes(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];

  const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  const wishes = [];

  for (let i = values.length - 1; i >= 0; i--) {
    const [timestamp, code, name, attendance, , message] = values[i];
    const cleanName = String(name || '').trim();
    const cleanMessage = String(message || '').trim();
    if (!cleanName || !cleanMessage) continue;

    wishes.push({
      code: String(code || '').trim(),
      name: cleanName,
      attendance: String(attendance || 'Hadir').trim(),
      message: cleanMessage,
      createdAt: timestamp instanceof Date ? timestamp.toISOString() : String(timestamp || ''),
    });

    if (wishes.length >= 100) break;
  }

  return wishes;
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  const sheet = getOrCreateSheet();
  return jsonResponse({
    ok: true,
    wishes: readWishes(sheet),
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getOrCreateSheet();
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);

    const timestamp = data.timestamp || new Date().toISOString();
    const code = String(data.code || '').trim().slice(0, 32);
    const name = String(data.name || '').trim().slice(0, 120);
    const attendance = String(data.attendance || 'Hadir').trim().slice(0, 32);
    const guests = Number(data.guests) || 0;
    const message = String(data.message || '').trim().slice(0, 400);
    const mode = String(data.mode || 'new').trim();

    if (!name) {
      return jsonResponse({ ok: false, error: 'Nama wajib diisi' });
    }

    const rowValues = [timestamp, code, name, attendance, guests, message];

    if (mode === 'edit' && code) {
      const lastRow = sheet.getLastRow();
      if (lastRow > 1) {
        const codes = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
        for (let i = codes.length - 1; i >= 0; i--) {
          if (String(codes[i][0] || '').trim() === code) {
            sheet.getRange(i + 2, 1, 1, HEADERS.length).setValues([rowValues]);
            return jsonResponse({ ok: true, updated: true, wishes: readWishes(sheet) });
          }
        }
      }
    }

    sheet.appendRow(rowValues);
    return jsonResponse({ ok: true, updated: false, wishes: readWishes(sheet) });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
