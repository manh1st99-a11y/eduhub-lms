/**
 * =========================================================================
 * EDUHUB LMS - GOOGLE APPS SCRIPT (LUU BAI TAP & AUDIO/VIDEO VAO GOOGLE SHEET)
 * =========================================================================
 * Huong dan cai dat (chi lam 1 lan):
 * 1. Tao 1 Google Sheet moi (VD: "EduHub LMS - Quan Ly Bai Tap").
 * 2. Tren thanh menu Google Sheet, chon: Tien ich mo rong (Extensions) -> Apps Script.
 * 3. Xoa toan bo code mau, dan toan bo doan ma nay vao va bam Luu (Ctrl + S).
 * 4. Bam nut "Trien khai" (Deploy) -> "Tuy chon trien khai moi" (New deployment).
 *    - Loai: Ung dung web (Web app)
 *    - Thuc thi duoi danh nghia: Toi (Me)
 *    - Nguoi co quyen truy cap: Bat ky ai (Anyone)
 * 5. Bam Trien khai -> Cap quyen truy cap Google Sheet & Drive -> Copy URL Web App
 *    (dang https://script.google.com/macros/s/.../exec) dan vao EduHub LMS!
 */

const DRIVE_FOLDER_NAME = 'EduHub_BaiNop_HocSinh';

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

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) ? e.parameter.action : 'ping';
  if (action === 'ping') {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    return jsonResponse({
      ok: true,
      app: 'EduHub LMS Google Sheet Sync',
      sheetName: ss ? ss.getName() : 'Google Sheet',
      time: new Date().toISOString()
    });
  }
  return jsonResponse({ ok: true, message: 'EduHub LMS Web App is running' });
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);
    const action = data.action || 'submit_homework';

    if (action === 'ping') {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      return jsonResponse({ ok: true, sheetName: ss ? ss.getName() : 'Google Sheet' });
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
      const folder = getOrCreateMediaFolder();
      const bytes = Utilities.base64Decode(data.mediaBase64);
      const safeFileName = (data.fileName || ('EduHub_' + Date.now() + '.webm')).replace(/[^\w.\-]/g, '_');
      const blob = Utilities.newBlob(bytes, data.mediaMime, safeFileName);
      const file = folder.createFile(blob);
      try {
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } catch (shareErr) {
        // Workspace domain may restrict public link; owner still has full access
      }
      driveUrl = file.getUrl();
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
