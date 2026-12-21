/**
 * =========================================================================
 * EDUHUB LMS v3.3 - GOOGLE CLOUD AUTO-SYNC (DIEN THOAI <-> MAY TINH)
 * =========================================================================
 * Huong dan cai dat / cap nhat:
 * 1. Mo Google Sheet cua ban (hoac tao 1 Google Sheet moi).
 * 2. Chon menu: Tien ich mo rong (Extensions) -> Apps Script.
 * 3. Xoa code cu, dan toan bo doan ma nay vao va bam Luu (Ctrl + S).
 * 4. Neu lan dau: Trien khai (Deploy) -> Tuy chon trien khai moi (New deployment)
 *    - Loai: Ung dung web (Web app)
 *    - Thuc thi duoi danh nghia: Toi (Me)
 *    - Nguoi co quyen truy cap: Bat ky ai (Anyone)
 *    Neu cap nhat tu ban cu: Trien khai -> Quan ly cac ban trien khai (Manage deployments)
 *    -> Bam bieu tuong but chi -> Phien ban: "Phien ban moi" -> Trien khai (Giu nguyen URL!).
 * 5. Copy URL Web App (.../exec) dan vao muc "Dong bo DT <-> May tinh" tren EduHub LMS!
 */

const DRIVE_FOLDER_NAME = 'EduHub_BaiNop_HocSinh';
const CLOUD_STATE_SHEET = 'EduHub_CloudState';
const CHUNK_SIZE = 40000;

function getOrCreateSheet(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#dbeafe');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getOrCreateMediaFolder() {
  const folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  if (folders.hasNext()) return folders.next();
  return DriveApp.createFolder(DRIVE_FOLDER_NAME);
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function readCloudState() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(CLOUD_STATE_SHEET);
  if (!sheet || sheet.getLastRow() < 2) {
    return { hasData: false, revision: 0, updatedAt: 0, updatedBy: '', state: null };
  }
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues();
  let meta = { revision: 0, updatedAt: 0, updatedBy: '', chunkCount: 0 };
  const chunks = [];
  for (let i = 0; i < values.length; i++) {
    const key = String(values[i][0] || '');
    const val = String(values[i][1] || '');
    if (key === 'meta') {
      try { meta = JSON.parse(val); } catch (e) {}
    } else if (key.indexOf('chunk_') === 0) {
      const idx = parseInt(key.replace('chunk_', ''), 10);
      if (!isNaN(idx)) chunks[idx] = val;
    }
  }
  const rawJson = chunks.join('');
  if (!rawJson) {
    return { hasData: false, revision: Number(meta.revision) || 0, updatedAt: Number(meta.updatedAt) || 0, updatedBy: meta.updatedBy || '', state: null };
  }
  let state = null;
  try { state = JSON.parse(rawJson); } catch (e) {}
  return {
    hasData: Boolean(state),
    revision: Number(meta.revision) || 0,
    updatedAt: Number(meta.updatedAt) || 0,
    updatedBy: meta.updatedBy || '',
    state: state
  };
}

function writeCloudState(stateObj, revision, updatedAt, updatedBy) {
  const sheet = getOrCreateSheet(CLOUD_STATE_SHEET, ['Key', 'Value']);
  const rawJson = JSON.stringify(stateObj || {});
  const rows = [];
  const chunkCount = Math.max(1, Math.ceil(rawJson.length / CHUNK_SIZE));
  const meta = {
    revision: revision,
    updatedAt: updatedAt,
    updatedBy: updatedBy || 'EduHub',
    chunkCount: chunkCount,
    savedAtIso: new Date().toISOString()
  };
  rows.push(['meta', JSON.stringify(meta)]);
  for (let i = 0; i < chunkCount; i++) {
    rows.push(['chunk_' + i, rawJson.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE)]);
  }
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, 2).clearContent();
  }
  sheet.getRange(2, 1, rows.length, 2).setValues(rows);
  return meta;
}

function uploadBase64ToDrive(base64, mimeType, fileName) {
  const folder = getOrCreateMediaFolder();
  const bytes = Utilities.base64Decode(base64);
  const safeFileName = (fileName || ('EduHub_' + Date.now() + '.webm')).replace(/[^\w.\-]/g, '_');
  const blob = Utilities.newBlob(bytes, mimeType || 'audio/webm', safeFileName);
  const file = folder.createFile(blob);
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (shareErr) {
    // Workspace domain may restrict public link; owner still has full access
  }
  return file.getUrl();
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) ? e.parameter.action : 'ping';
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (action === 'pull_state') {
      const res = readCloudState();
      return jsonResponse({
        ok: true,
        sheetName: ss ? ss.getName() : 'Google Sheet',
        hasData: res.hasData,
        revision: res.revision,
        updatedAt: res.updatedAt,
        updatedBy: res.updatedBy,
        state: res.state
      });
    }
    return jsonResponse({
      ok: true,
      app: 'EduHub LMS Cloud Sync v3.3',
      supportsCloudSync: true,
      sheetName: ss ? ss.getName() : 'Google Sheet',
      time: new Date().toISOString()
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);
    const action = data.action || 'submit_homework';
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === 'ping') {
      return jsonResponse({
        ok: true,
        supportsCloudSync: true,
        sheetName: ss ? ss.getName() : 'Google Sheet',
        time: new Date().toISOString()
      });
    }

    if (action === 'pull_state') {
      const res = readCloudState();
      return jsonResponse({
        ok: true,
        sheetName: ss ? ss.getName() : 'Google Sheet',
        hasData: res.hasData,
        revision: res.revision,
        updatedAt: res.updatedAt,
        updatedBy: res.updatedBy,
        state: res.state
      });
    }

    if (action === 'push_state') {
      const lock = LockService.getScriptLock();
      lock.waitLock(12000);
      try {
        const current = readCloudState();
        const baseRev = Number(data.baseRevision) || 0;
        if (!data.force && current.hasData && current.revision > baseRev) {
          return jsonResponse({
            ok: true,
            conflict: true,
            revision: current.revision,
            updatedAt: current.updatedAt,
            updatedBy: current.updatedBy,
            state: current.state
          });
        }
        const nextRev = (current.revision || 0) + 1;
        const nowTs = Number(data.updatedAt) || Date.now();
        writeCloudState(data.state || {}, nextRev, nowTs, data.deviceLabel || 'EduHub');
        return jsonResponse({
          ok: true,
          conflict: false,
          revision: nextRev,
          updatedAt: nowTs
        });
      } finally {
        lock.releaseLock();
      }
    }

    if (action === 'upload_voice') {
      if (!data.mediaBase64) return jsonResponse({ ok: false, error: 'Missing mediaBase64' });
      const driveUrl = uploadBase64ToDrive(data.mediaBase64, data.mediaMime || 'audio/webm', data.fileName);
      return jsonResponse({ ok: true, driveUrl: driveUrl });
    }

    if (action === 'create_assignment') {
      const sheet = getOrCreateSheet('BaiTapGiao', [
        'Thoi gian giao', 'ID Bai tap', 'Khoa hoc', 'Tieu de', 'Yeu cau',
        'Dinh dang nop', 'Han nop', 'Doi tuong'
      ]);
      sheet.appendRow([
        data.createdAt || new Date().toLocaleString('vi-VN'),
        data.id || '',
        data.courseTitle || '',
        data.title || '',
        data.instructions || '',
        data.allowedTypes || '',
        data.dueDate || '',
        data.targetLabel || 'Tat ca hoc sinh'
      ]);
      return jsonResponse({ ok: true, savedTo: 'BaiTapGiao' });
    }

    if (action === 'save_calendar') {
      const sheet = getOrCreateSheet('LichDay', [
        'Ngay day', 'Gio', 'Khoa hoc', 'Buoi / Chu de', 'Hoc sinh', 'Trang thai', 'Ghi chu'
      ]);
      sheet.appendRow([
        data.date || '',
        data.time || '',
        data.courseTitle || '',
        data.title || '',
        data.studentName || '',
        data.status || 'Da day',
        data.note || ''
      ]);
      return jsonResponse({ ok: true, savedTo: 'LichDay' });
    }

    if (action === 'log_mistakes') {
      const sheet = getOrCreateSheet('TongHopLoiSai', [
        'Thoi gian', 'Hoc sinh', 'Khoa hoc', 'Buoi hoc', 'Cau hoi / Ngu canh', 'Hoc sinh chon', 'Dap an dung', 'Trang thai'
      ]);
      const items = Array.isArray(data.mistakes) ? data.mistakes : [];
      items.forEach(function (m) {
        sheet.appendRow([
          m.createdAt || new Date().toLocaleString('vi-VN'),
          m.studentName || '',
          m.courseTitle || '',
          m.lessonTitle || '',
          m.question || '',
          m.userAns || '',
          m.correctAns || '',
          m.mastered ? 'Da khac phuc' : 'Can on lai'
        ]);
      });
      return jsonResponse({ ok: true, count: items.length, savedTo: 'TongHopLoiSai' });
    }

    if (action === 'grade_submission') {
      const sheet = getOrCreateSheet('BaiNop', [
        'Thoi gian nop', 'ID Bai nop', 'Hoc sinh', 'Username', 'Khoa hoc',
        'Bai tap', 'Ghi chu hoc sinh', 'Loai file', 'Link Audio/Video (Drive)',
        'Trang thai', 'Diem', 'Nhan xet Gia su'
      ]);
      const rows = sheet.getDataRange().getValues();
      let updated = false;
      for (let i = 1; i < rows.length; i++) {
        if (String(rows[i][1]) === String(data.submissionId)) {
          sheet.getRange(i + 1, 10).setValue('Da cham');
          sheet.getRange(i + 1, 11).setValue(data.score || '');
          sheet.getRange(i + 1, 12).setValue(data.feedback || '');
          updated = true;
          break;
        }
      }
      if (!updated) {
        sheet.appendRow([
          data.submittedAt || new Date().toLocaleString('vi-VN'),
          data.submissionId || '',
          data.studentName || '',
          data.username || '',
          data.courseTitle || '',
          data.assignmentTitle || '',
          data.note || '',
          data.mediaType || 'text',
          data.driveUrl || '',
          'Da cham',
          data.score || '',
          data.feedback || ''
        ]);
      }
      return jsonResponse({ ok: true, updated: updated });
    }

    // Default: submit_homework (saves Audio/Video to Google Drive + appends row to Google Sheet)
    let driveUrl = data.driveUrl || '';
    if (data.mediaBase64 && data.mediaMime) {
      driveUrl = uploadBase64ToDrive(data.mediaBase64, data.mediaMime, data.fileName);
    }

    const sheet = getOrCreateSheet('BaiNop', [
      'Thoi gian nop', 'ID Bai nop', 'Hoc sinh', 'Username', 'Khoa hoc',
      'Bai tap', 'Ghi chu hoc sinh', 'Loai file', 'Link Audio/Video (Drive)',
      'Trang thai', 'Diem', 'Nhan xet Gia su'
    ]);

    sheet.appendRow([
      data.submittedAt || new Date().toLocaleString('vi-VN'),
      data.submissionId || '',
      data.studentName || '',
      data.username || '',
      data.courseTitle || '',
      data.assignmentTitle || '',
      data.note || '',
      data.mediaType || 'text',
      driveUrl,
      'Da nop',
      data.score || '',
      data.feedback || ''
    ]);

    return jsonResponse({ ok: true, driveUrl: driveUrl, savedTo: 'BaiNop' });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}
