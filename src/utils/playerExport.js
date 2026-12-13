/**
 * Frontend-only player export helper (CSV download & Excel/Sheets TSV clipboard copy).
 */

export const EXPORT_PLAYER_FIELDS = [
  { key: 'stt', label: 'STT', defaultEnabled: true },
  { key: 'name', label: 'Tên cầu thủ', defaultEnabled: true },
  { key: 'type', label: 'Loại cầu thủ', defaultEnabled: true },
  { key: 'joinMonth', label: 'Tháng vào đội', defaultEnabled: true },
  { key: 'isActivePrevMonth', label: 'Active tháng trước', defaultEnabled: false },
  { key: 'isActive', label: 'Active tháng đang chọn', defaultEnabled: true },
  { key: 'isPaid', label: 'Trạng thái đóng quỹ', defaultEnabled: true },
  { key: 'fundAmount', label: 'Số tiền đóng quỹ (VNĐ)', defaultEnabled: true },
  { key: 'attendance', label: 'Điểm danh (đã đá / tổng trận)', defaultEnabled: false },
  { key: 'attendedMatches', label: 'Số trận đã tham gia', defaultEnabled: false },
  { key: 'totalMatches', label: 'Tổng số trận trong tháng', defaultEnabled: false }
];

export function getExportFieldValue(player, index, fieldKey) {
  switch (fieldKey) {
    case 'stt':
      return index + 1;
    case 'name':
      return player.name || '';
    case 'type':
      return player.type || 'Thành Viên';
    case 'joinMonth':
      return player.joinMonth || '';
    case 'isActivePrevMonth':
      return player.isActivePrevMonth ? 'Có' : 'Không';
    case 'isActive':
      return player.isActive ? 'Có' : 'Không';
    case 'isPaid':
      return player.isPaid ? 'Đã đóng' : 'Chưa đóng';
    case 'fundAmount':
      return Number(player.fundAmount || 0);
    case 'attendance':
      return `${Number(player.attendedMatches || 0)}/${Number(player.totalMatches || 0)}`;
    case 'attendedMatches':
      return Number(player.attendedMatches || 0);
    case 'totalMatches':
      return Number(player.totalMatches || 0);
    default:
      return '';
  }
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeTsvCell(value) {
  return String(value ?? '').replace(/[\t\r\n]+/g, ' ');
}

export function buildExportDelimited(players, activeFields, selectedMonth, delimiter = ',') {
  const headers = activeFields.map((f) =>
    f.key === 'isActive' ? `Active (${selectedMonth})` : f.label
  );
  const escapeFn = delimiter === '\t' ? escapeTsvCell : escapeCsvCell;

  const headerLine = headers.map(escapeFn).join(delimiter);
  const dataLines = players.map((player, idx) =>
    activeFields.map((f) => escapeFn(getExportFieldValue(player, idx, f.key))).join(delimiter)
  );

  const content = [headerLine, ...dataLines].join('\r\n');
  return delimiter === ',' ? '\uFEFF' + content : content;
}
