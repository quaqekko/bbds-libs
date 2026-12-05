/**
 * Google Apps Script - Secure Backend Database for Football Club Management
 *
 * HƯỚNG DẪN CÀI ĐẶT BẢO MẬT:
 * 1. Tạo một Google Sheet mới (để chế độ Riêng tư / Private).
 * 2. Vào Tiện ích mở rộng (Extensions) -> Apps Script, dán toàn bộ code này vào.
 * 3. ĐỔI MẬT KHẨU MẶC ĐỊNH:
 *    - Sửa mật khẩu trong hàm `setupDefaultUsers()` bên dưới rồi nhấn Run (Chạy) hàm `setupDefaultUsers` 1 lần.
 *    - Sau khi chạy xong, có thể xóa mật khẩu thô trong code (hash đã được lưu an toàn trong Script Properties).
 * 4. Nhấn Triển khai (Deploy) -> Tùy chọn triển khai mới (New deployment):
 *    - Loại: Ứng dụng web (Web app)
 *    - Thực thi dưới dạng (Execute as): Tôi (Me)
 *    - Người có quyền truy cập (Who has access): Bất kỳ ai (Anyone)
 * 5. Sao chép URL Web App và dán vào ứng dụng web (hoặc biến môi trường VITE_GOOGLE_SCRIPT_URL).
 */

const SHEET_PLAYERS = 'Players';
const SHEET_FUNDS = 'Funds';
const TOKEN_TTL_SECONDS = 21600; // 6 giờ (tối đa của CacheService)
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_TTL_SECONDS = 600; // Khóa 10 phút nếu sai quá 5 lần

const PLAYER_HEADERS = [
  'id',
  'name',
  'type',
  'joinMonth',
  'activeHistory',
  'fundHistory',
  'attendanceHistory'
];

const FUND_HEADERS = [
  'month',
  'pitchFee',
  'waterFee',
  'matchCount',
  'activePlayerCount',
  'expectedTotal',
  'contributionPerPlayer',
  'actualTotal',
  'expenses',
  'totalExpense',
  'balance'
];

// ======================== AUTH & SECURITY ========================

/**
 * Chạy hàm này 1 lần trong Apps Script Editor để khởi tạo / đổi mật khẩu Admin & Viewer.
 * Dữ liệu được hash SHA-256 + salt và lưu vào Script Properties (không lưu trên Google Sheet).
 */
function setupDefaultUsers() {
  const props = PropertiesService.getScriptProperties();
  let salt = props.getProperty('AUTH_SALT');
  if (!salt) {
    salt = Utilities.getUuid();
    props.setProperty('AUTH_SALT', salt);
  }

  // ĐỔI MẬT KHẨU TẠI ĐÂY TRƯỚC KHI CHẠY:
  const adminUser = 'admin';
  const adminPass = 'admin123';
  const viewerUser = 'member';
  const viewerPass = 'member123';

  props.setProperties({
    AUTH_INITIALIZED: 'true',
    ADMIN_USERNAME: adminUser,
    ADMIN_PASS_HASH: sha256(salt + ':' + adminPass),
    VIEWER_USERNAME: viewerUser,
    VIEWER_PASS_HASH: sha256(salt + ':' + viewerPass)
  });

  Logger.log('Đã khởi tạo tài khoản bảo mật thành công!');
}

function sha256(text) {
  const raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8);
  return raw.map(b => ('0' + ((b < 0 ? b + 256 : b).toString(16))).slice(-2)).join('');
}

function ensureAuthInitialized() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('AUTH_INITIALIZED') !== 'true') {
    setupDefaultUsers();
  }
}

function verifyCredentials(username, password) {
  ensureAuthInitialized();
  const props = PropertiesService.getScriptProperties();
  const salt = props.getProperty('AUTH_SALT') || '';
  const inputHash = sha256(salt + ':' + String(password || ''));

  const adminUser = props.getProperty('ADMIN_USERNAME');
  const adminHash = props.getProperty('ADMIN_PASS_HASH');
  if (username === adminUser && inputHash === adminHash) {
    return { username: adminUser, role: 'admin' };
  }

  const viewerUser = props.getProperty('VIEWER_USERNAME');
  const viewerHash = props.getProperty('VIEWER_PASS_HASH');
  if (viewerUser && username === viewerUser && inputHash === viewerHash) {
    return { username: viewerUser, role: 'viewer' };
  }

  return null;
}

function handleLogin(username, password) {
  const cleanUser = String(username || '').trim();
  if (!cleanUser || !password) {
    return { ok: false, error: 'Vui lòng nhập tên đăng nhập và mật khẩu.' };
  }

  const cache = CacheService.getScriptCache();
  const failKey = 'login_fail_' + cleanUser;
  const failCount = Number(cache.get(failKey) || 0);

  if (failCount >= MAX_LOGIN_ATTEMPTS) {
    return {
      ok: false,
      error: 'Tài khoản tạm khóa do nhập sai quá 5 lần. Vui lòng thử lại sau 10 phút.'
    };
  }

  const user = verifyCredentials(cleanUser, password);
  if (!user) {
    cache.put(failKey, String(failCount + 1), LOCK_TTL_SECONDS);
    return { ok: false, error: 'Sai tên đăng nhập hoặc mật khẩu.' };
  }

  // Xóa đếm lỗi và tạo session token
  cache.remove(failKey);
  const token = Utilities.getUuid() + '-' + Utilities.getUuid();
  cache.put('token_' + token, JSON.stringify(user), TOKEN_TTL_SECONDS);

  return {
    ok: true,
    token: token,
    user: user
  };
}

function authenticateToken(token) {
  if (!token) return null;
  const cache = CacheService.getScriptCache();
  const raw = cache.get('token_' + String(token));
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

// ======================== SHEET HELPERS ========================

function getOrCreateSheet(name, headers) {
  if (!name || !Array.isArray(headers) || headers.length === 0) {
    throw new Error('Hàm getOrCreateSheet cần truyền name và headers (không chạy trực tiếp hàm này).');
  }
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  } else if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  return sheet;
}

function safeJsonParse(str, fallback) {
  if (!str) return fallback;
  if (typeof str !== 'string') return str;
  try {
    return JSON.parse(str);
  } catch (e) {
    return fallback;
  }
}

function normalizeMonthValue(val) {
  if (!val) return '';
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM');
  }
  const str = String(val).trim();
  if (/^\d{4}-\d{2}/.test(str)) {
    return str.slice(0, 7);
  }
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return Utilities.formatDate(parsed, Session.getScriptTimeZone(), 'yyyy-MM');
  }
  return str;
}

function readPlayers() {
  const sheet = getOrCreateSheet(SHEET_PLAYERS, PLAYER_HEADERS);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  const rows = sheet.getRange(2, 1, lastRow - 1, PLAYER_HEADERS.length).getValues();
  return rows
    .filter(row => row[0] !== '')
    .map(row => ({
      id: String(row[0]),
      name: String(row[1]),
      type: String(row[2] || 'Thành Viên'),
      joinMonth: normalizeMonthValue(row[3]),
      activeHistory: safeJsonParse(row[4], []),
      fundHistory: safeJsonParse(row[5], []),
      attendanceHistory: safeJsonParse(row[6], [])
    }));
}

function readFunds() {
  const sheet = getOrCreateSheet(SHEET_FUNDS, FUND_HEADERS);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  const rows = sheet.getRange(2, 1, lastRow - 1, FUND_HEADERS.length).getValues();
  return rows
    .filter(row => row[0] !== '')
    .map(row => ({
      month: normalizeMonthValue(row[0]),
      pitchFee: Number(row[1] || 0),
      waterFee: Number(row[2] || 0),
      matchCount: Number(row[3] || 0),
      activePlayerCount: Number(row[4] || 0),
      expectedTotal: Number(row[5] || 0),
      contributionPerPlayer: Number(row[6] || 0),
      actualTotal: Number(row[7] || 0),
      expenses: safeJsonParse(row[8], []),
      totalExpense: Number(row[9] || 0),
      balance: Number(row[10] || 0)
    }));
}

function writeAllPlayers(players) {
  const sheet = getOrCreateSheet(SHEET_PLAYERS, PLAYER_HEADERS);
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, PLAYER_HEADERS.length).clearContent();
  }
  if (!players || players.length === 0) return;
  const rows = players.map(p => [
    p.id,
    p.name,
    p.type,
    p.joinMonth,
    JSON.stringify(p.activeHistory || []),
    JSON.stringify(p.fundHistory || []),
    JSON.stringify(p.attendanceHistory || [])
  ]);
  sheet.getRange(2, 4, rows.length, 1).setNumberFormat('@');
  sheet.getRange(2, 1, rows.length, PLAYER_HEADERS.length).setValues(rows);
}

function writeAllFunds(funds) {
  const sheet = getOrCreateSheet(SHEET_FUNDS, FUND_HEADERS);
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, FUND_HEADERS.length).clearContent();
  }
  if (!funds || funds.length === 0) return;
  const rows = funds.map(f => [
    f.month,
    Number(f.pitchFee || 0),
    Number(f.waterFee || 0),
    Number(f.matchCount || 0),
    Number(f.activePlayerCount || 0),
    Number(f.expectedTotal || 0),
    Number(f.contributionPerPlayer || 0),
    Number(f.actualTotal || 0),
    JSON.stringify(f.expenses || []),
    Number(f.totalExpense || 0),
    Number(f.balance || 0)
  ]);
  sheet.getRange(2, 1, rows.length, 1).setNumberFormat('@');
  sheet.getRange(2, 1, rows.length, FUND_HEADERS.length).setValues(rows);
}

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// ======================== HTTP HANDLERS ========================

function doGet() {
  // Không trả dữ liệu qua GET để tránh lộ token/dữ liệu trên URL
  return jsonResponse({
    ok: true,
    message: 'FC Club Secure API is running. Please authenticate via POST.'
  });
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const action = body.action;

    if (action === 'login') {
      return jsonResponse(handleLogin(body.username, body.password));
    }

    if (action === 'logout') {
      if (body.token) {
        CacheService.getScriptCache().remove('token_' + String(body.token));
      }
      return jsonResponse({ ok: true });
    }

    // Tất cả action bên dưới bắt buộc phải có token hợp lệ
    const user = authenticateToken(body.token);
    if (!user) {
      return jsonResponse({
        ok: false,
        code: 'UNAUTHORIZED',
        error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.'
      });
    }

    if (action === 'verifyToken') {
      return jsonResponse({ ok: true, user: user });
    }

    if (action === 'getAll') {
      return jsonResponse({
        ok: true,
        user: user,
        players: readPlayers(),
        funds: readFunds()
      });
    }

    // Các action ghi dữ liệu chỉ dành cho Admin
    if (user.role !== 'admin') {
      return jsonResponse({
        ok: false,
        code: 'FORBIDDEN',
        error: 'Bạn chỉ có quyền xem, không có quyền chỉnh sửa dữ liệu.'
      });
    }

    if (action === 'syncAll') {
      if (Array.isArray(body.players)) {
        writeAllPlayers(body.players);
      }
      if (Array.isArray(body.funds)) {
        writeAllFunds(body.funds);
      }
      return jsonResponse({
        ok: true,
        players: readPlayers(),
        funds: readFunds()
      });
    }

    if (action === 'upsertPlayer') {
      const players = readPlayers();
      const idx = players.findIndex(p => p.id === body.player.id);
      if (idx >= 0) {
        players[idx] = body.player;
      } else {
        players.push(body.player);
      }
      writeAllPlayers(players);
      return jsonResponse({ ok: true, players: players });
    }

    if (action === 'deletePlayer') {
      const players = readPlayers().filter(p => p.id !== body.id);
      writeAllPlayers(players);
      return jsonResponse({ ok: true, players: players });
    }

    if (action === 'upsertFund') {
      const funds = readFunds();
      const idx = funds.findIndex(f => f.month === body.fund.month);
      if (idx >= 0) {
        funds[idx] = body.fund;
      } else {
        funds.push(body.fund);
      }
      writeAllFunds(funds);
      return jsonResponse({ ok: true, funds: funds });
    }

    return jsonResponse({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}
