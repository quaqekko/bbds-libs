import React, { useEffect, useMemo, useState } from 'react';
import {
  getPlayerAttendanceInMonth,
  getPlayerFundInMonth,
  getPreviousMonth,
  isPlayerActiveInMonth
} from '../../utils/fundHelpers';
import {
  buildExportDelimited,
  EXPORT_PLAYER_FIELDS,
  getExportFieldValue
} from '../../utils/playerExport';

export default function ExportPlayersModal({
  show,
  onClose,
  players = [],
  selectedMonth,
  summary
}) {
  const [scope, setScope] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'PAID' | 'UNPAID'
  const [selectedKeys, setSelectedKeys] = useState(() =>
    EXPORT_PLAYER_FIELDS.filter((f) => f.defaultEnabled).map((f) => f.key)
  );
  const [copySuccess, setCopySuccess] = useState(false);

  useEffect(() => {
    if (show) {
      setCopySuccess(false);
    }
  }, [show]);

  const previousMonth = useMemo(() => getPreviousMonth(selectedMonth), [selectedMonth]);

  const enrichedPlayers = useMemo(() => {
    const defaultContribution = summary?.contributionPerPlayer || 0;
    const defaultMatchCount = summary?.matchCount || 0;

    return players
      .map((p) => {
        const isActive = isPlayerActiveInMonth(p, selectedMonth);
        const isActivePrevMonth = previousMonth ? isPlayerActiveInMonth(p, previousMonth) : false;
        const fundInfo = getPlayerFundInMonth(p, selectedMonth, defaultContribution);
        const attendance = getPlayerAttendanceInMonth(p, selectedMonth);
        return {
          ...p,
          isActive,
          isActivePrevMonth,
          isPaid: fundInfo.paid,
          fundAmount: fundInfo.amount,
          attendedMatches: attendance.attendedMatches || 0,
          totalMatches: attendance.totalMatches || defaultMatchCount
        };
      })
      .sort((a, b) => {
        if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
        return (a.name || '').localeCompare(b.name || '', 'vi');
      });
  }, [players, selectedMonth, previousMonth, summary]);

  const scopedPlayers = useMemo(() => {
    switch (scope) {
      case 'ACTIVE':
        return enrichedPlayers.filter((p) => p.isActive);
      case 'PAID':
        return enrichedPlayers.filter((p) => p.isPaid);
      case 'UNPAID':
        return enrichedPlayers.filter((p) => p.isActive && !p.isPaid);
      default:
        return enrichedPlayers;
    }
  }, [enrichedPlayers, scope]);

  const activeFields = useMemo(
    () => EXPORT_PLAYER_FIELDS.filter((f) => selectedKeys.includes(f.key)),
    [selectedKeys]
  );

  if (!show) return null;

  const toggleField = (key) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const selectAllFields = () => {
    setSelectedKeys(EXPORT_PLAYER_FIELDS.map((f) => f.key));
  };

  const resetDefaultFields = () => {
    setSelectedKeys(EXPORT_PLAYER_FIELDS.filter((f) => f.defaultEnabled).map((f) => f.key));
  };

  const clearAllFields = () => {
    setSelectedKeys([]);
  };

  const handleDownloadCsv = () => {
    if (activeFields.length === 0 || scopedPlayers.length === 0) return;
    const csv = buildExportDelimited(scopedPlayers, activeFields, selectedMonth, ',');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `danh-sach-cau-thu-${selectedMonth}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyClipboard = async () => {
    if (activeFields.length === 0 || scopedPlayers.length === 0) return;
    const tsv = buildExportDelimited(scopedPlayers, activeFields, selectedMonth, '\t');
    try {
      await navigator.clipboard.writeText(tsv);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2500);
    } catch {
      // Fallback for older browsers
      const ta = document.createElement('textarea');
      ta.value = tsv;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2500);
    }
  };

  return (
    <div className="modal d-block modern-modal-backdrop" tabIndex="-1">
      <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content modern-modal-content">
          <div className="modal-header modern-modal-header">
            <div className="d-flex align-items-center gap-2">
              <span className="kpi-icon-box kpi-icon-emerald" style={{ width: 36, height: 36, fontSize: '1rem' }}>
                <i className="bi bi-file-earmark-arrow-down-fill"></i>
              </span>
              <div>
                <h5 className="modal-title fw-bold mb-0">Export danh sách cầu thủ</h5>
                <small className="text-muted">Chọn các trường dữ liệu muốn xuất ra CSV hoặc copy sang Excel / Google Sheets</small>
              </div>
            </div>
            <button type="button" className="btn-close" onClick={onClose}></button>
          </div>

          <div className="modal-body p-4">
            {/* Scope & quick actions */}
            <div className="row g-3 mb-4 align-items-end">
              <div className="col-12 col-md-5">
                <label className="form-label fw-semibold small text-secondary">
                  1. Phạm vi cầu thủ cần xuất ({selectedMonth})
                </label>
                <select
                  className="form-select"
                  value={scope}
                  onChange={(e) => setScope(e.target.value)}
                >
                  <option value="ALL">Tất cả cầu thủ ({enrichedPlayers.length})</option>
                  <option value="ACTIVE">
                    Chỉ cầu thủ đang Active ({enrichedPlayers.filter((p) => p.isActive).length})
                  </option>
                  <option value="PAID">
                    Chỉ cầu thủ đã đóng quỹ ({enrichedPlayers.filter((p) => p.isPaid).length})
                  </option>
                  <option value="UNPAID">
                    Cầu thủ Active chưa đóng quỹ ({enrichedPlayers.filter((p) => p.isActive && !p.isPaid).length})
                  </option>
                </select>
              </div>

              <div className="col-12 col-md-7 d-flex flex-wrap justify-content-md-end gap-2">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary btn-modern"
                  onClick={selectAllFields}
                >
                  Chọn tất cả
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary btn-modern"
                  onClick={resetDefaultFields}
                >
                  Mặc định
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary btn-modern"
                  onClick={clearAllFields}
                >
                  Bỏ chọn hết
                </button>
              </div>
            </div>

            {/* Field checkboxes */}
            <div className="mb-4">
              <div className="fw-semibold small text-secondary mb-2">
                2. Lựa chọn trường dữ liệu muốn export ({activeFields.length}/{EXPORT_PLAYER_FIELDS.length} trường)
              </div>
              <div className="row g-2">
                {EXPORT_PLAYER_FIELDS.map((field) => {
                  const checked = selectedKeys.includes(field.key);
                  return (
                    <div className="col-12 col-sm-6 col-lg-4" key={field.key}>
                      <label
                        className={`border rounded-3 p-2 d-flex align-items-center gap-2 w-100 ${checked ? 'bg-light border-primary border-opacity-50' : ''}`}
                        style={{ cursor: 'pointer' }}
                      >
                        <input
                          className="form-check-input mt-0"
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleField(field.key)}
                        />
                        <span className="small fw-medium">
                          {field.key === 'isActive' ? `Active (${selectedMonth})` : field.label}
                        </span>
                      </label>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Preview */}
            <div>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="fw-semibold small text-secondary">
                  3. Xem trước dữ liệu ({scopedPlayers.length} cầu thủ)
                </span>
                {copySuccess && (
                  <span className="badge bg-success">
                    <i className="bi bi-check2 me-1"></i>
                    Đã copy! Có thể dán thẳng vào Excel / Google Sheets
                  </span>
                )}
              </div>

              {activeFields.length === 0 ? (
                <div className="alert alert-warning small mb-0">
                  Vui lòng chọn ít nhất 1 trường dữ liệu để export.
                </div>
              ) : scopedPlayers.length === 0 ? (
                <div className="alert alert-info small mb-0">
                  Không có cầu thủ nào thuộc phạm vi đã chọn.
                </div>
              ) : (
                <div className="table-responsive border rounded-3" style={{ maxHeight: 260 }}>
                  <table className="table table-sm table-hover align-middle mb-0 small">
                    <thead className="table-light sticky-top">
                      <tr>
                        {activeFields.map((f) => (
                          <th key={f.key} className="text-nowrap">
                            {f.key === 'isActive' ? `Active (${selectedMonth})` : f.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {scopedPlayers.slice(0, 30).map((player, idx) => (
                        <tr key={player.id || idx}>
                          {activeFields.map((f) => (
                            <td key={f.key} className="text-nowrap">
                              {f.key === 'fundAmount'
                                ? Number(getExportFieldValue(player, idx, f.key)).toLocaleString('vi-VN')
                                : getExportFieldValue(player, idx, f.key)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {scopedPlayers.length > 30 && activeFields.length > 0 && (
                <div className="form-text">Đang xem trước 30/{scopedPlayers.length} cầu thủ. File xuất ra sẽ bao gồm toàn bộ {scopedPlayers.length} cầu thủ.</div>
              )}
            </div>
          </div>

          <div className="modal-footer modern-modal-footer">
            <button type="button" className="btn btn-outline-secondary btn-modern" onClick={onClose}>
              Đóng
            </button>
            <button
              type="button"
              className="btn btn-outline-primary btn-modern"
              disabled={activeFields.length === 0 || scopedPlayers.length === 0}
              onClick={handleCopyClipboard}
            >
              <i className="bi bi-clipboard me-1"></i>
              Copy bảng (Excel / Sheets)
            </button>
            <button
              type="button"
              className="btn btn-emerald btn-modern"
              disabled={activeFields.length === 0 || scopedPlayers.length === 0}
              onClick={handleDownloadCsv}
            >
              <i className="bi bi-download me-1"></i>
              Tải file CSV
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
