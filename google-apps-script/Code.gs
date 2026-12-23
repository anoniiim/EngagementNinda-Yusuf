/**
 * Google Apps Script Web App untuk RSVP, Doa/Ucapan & Kunci PIN Unik per Tamu
 * The Engagement of Aninnda Yunishinta & Yusuf Wijaya
 *
 * Cara pasang / update:
 * 1. Buka Google Spreadsheet Anda -> Extensions -> Apps Script
 * 2. Hapus kode lama, tempel seluruh isi file ini, lalu klik Save
 * 3. Klik Deploy -> Manage deployments -> ikon pensil (Edit)
 *    - Version: New version
 *    - Execute as: Me
 *    - Who has access: Anyone
 *    - Klik Deploy (URL /exec tetap sama)
 * 4. Setelah pertama kali dijalankan, tab "Tamu" akan otomatis dibuat dengan kolom:
 *    PIN | Nama Tamu | Maks Tamu | Status
 *    Isi daftar tamu Anda di tab "Tamu" (kolom Status bisa dikosongkan atau diisi "Aktif";
 *    isi "Nonaktif" jika ingin mencabut akses PIN tertentu).
 */

const SHEET_NAME = 'RSVP';
const HEADERS = ['Timestamp', 'Kode', 'Nama', 'Kehadiran', 'Jumlah Tamu', 'Doa & Ucapan', 'PIN'];

const GUEST_SHEET_NAME = 'Tamu';
const GUEST_HEADERS = ['PIN', 'Nama Tamu', 'Maks Tamu', 'Status'];

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  } else {
    const colGHeader = String(sheet.getRange(1, 7).getValue() || '').trim();
    if (!colGHeader) {
      sheet.getRange(1, 7).setValue('PIN').setFontWeight('bold');
    }
  }
  return sheet;
}

function getOrCreateGuestSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(GUEST_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(GUEST_SHEET_NAME);
    sheet.appendRow(GUEST_HEADERS);
    sheet.getRange(1, 1, 1, GUEST_HEADERS.length).setFontWeight('bold');
    // Format kolom PIN sebagai teks biasa agar angka 0 di depan tidak hilang
    sheet.getRange('A:A').setNumberFormat('@');
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(GUEST_HEADERS);
    sheet.getRange(1, 1, 1, GUEST_HEADERS.length).setFontWeight('bold');
    sheet.getRange('A:A').setNumberFormat('@');
  }
  return sheet;
}

function normalizePin(value) {
  return String(value || '').trim().toUpperCase();
}

function isInactiveStatus(status) {
  const s = String(status || '').trim().toUpperCase();
  return [
    'NONAKTIF',
    'NON-AKTIF',
    'TIDAK AKTIF',
    'INACTIVE',
    'BLOCKED',
    'OFF',
    'HAPUS',
    'BATAL',
    'NO',
  ].indexOf(s) !== -1;
}

function verifyGuestPin(rawPin) {
  const guestSheet = getOrCreateGuestSheet();
  const lastRow = guestSheet.getLastRow();
  if (lastRow <= 1) {
    return {
      ok: false,
      error: 'Daftar tamu pada tab "Tamu" di Spreadsheet masih kosong. Tambahkan minimal 1 tamu terlebih dahulu.',
    };
  }

  const normalized = normalizePin(rawPin);
  if (!normalized) {
    return { ok: false, error: 'Mohon masukkan PIN undangan Anda.' };
  }

  const rows = guestSheet.getRange(2, 1, lastRow - 1, GUEST_HEADERS.length).getDisplayValues();
  for (let i = 0; i < rows.length; i++) {
    const rowPin = normalizePin(rows[i][0]);
    if (!rowPin) continue;
    if (rowPin === normalized) {
      if (isInactiveStatus(rows[i][3])) {
        return { ok: false, error: 'PIN undangan ini sudah tidak aktif.' };
      }
      const parsedMax = parseInt(String(rows[i][2] || '').trim(), 10);
      const maxGuests = Number.isFinite(parsedMax) && parsedMax > 0
        ? Math.min(10, parsedMax)
        : 2;
      return {
        ok: true,
        guest: {
          pin: rowPin,
          name: String(rows[i][1] || '').trim().slice(0, 120),
          maxGuests: maxGuests,
        },
      };
    }
  }

  return {
    ok: false,
    error: 'PIN tidak terdaftar. Periksa kembali PIN pada undangan Anda.',
  };
}

function readWishes(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];

  const values = sheet.getRange(2, 1, lastRow - 1, 6).getValues();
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

function doGet(e) {
  const action = String((e && e.parameter && e.parameter.action) || 'list').toLowerCase();
  const pin = (e && e.parameter && e.parameter.pin) ? String(e.parameter.pin) : '';

  const check = verifyGuestPin(pin);
  if (!check.ok) {
    return jsonResponse({
      ok: false,
      error: check.error,
    });
  }

  const sheet = getOrCreateSheet();
  if (action === 'verify') {
    return jsonResponse({
      ok: true,
      guest: check.guest,
      wishes: readWishes(sheet),
    });
  }

  return jsonResponse({
    ok: true,
    wishes: readWishes(sheet),
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);

    const check = verifyGuestPin(data.pin);
    if (!check.ok) {
      return jsonResponse({ ok: false, error: check.error });
    }

    const sheet = getOrCreateSheet();
    const timestamp = data.timestamp || new Date().toISOString();
    const code = String(data.code || '').trim().slice(0, 32);
    const name = String(data.name || check.guest.name || '').trim().slice(0, 120);
    const attendance = String(data.attendance || 'Hadir').trim().slice(0, 32);
    const requestedGuests = Number(data.guests) || 0;
    const guests = attendance === 'Hadir'
      ? Math.min(check.guest.maxGuests, Math.max(1, requestedGuests || 1))
      : 0;
    const message = String(data.message || '').trim().slice(0, 400);
    const mode = String(data.mode || 'new').trim();

    if (!name) {
      return jsonResponse({ ok: false, error: 'Nama wajib diisi' });
    }

    const rowValues = [timestamp, code, name, attendance, guests, message, check.guest.pin];

    if (mode === 'edit' && code) {
      const lastRow = sheet.getLastRow();
      if (lastRow > 1) {
        const metaCols = sheet.getRange(2, 2, lastRow - 1, 6).getDisplayValues();
        for (let i = metaCols.length - 1; i >= 0; i--) {
          const rowCode = String(metaCols[i][0] || '').trim();
          const rowPin = normalizePin(metaCols[i][5]);
          if (rowCode === code && rowPin === check.guest.pin) {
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
