import React, { useEffect, useState } from 'react';
import { getGoogleScriptUrl } from '../../services/sheetApi';

export default function GoogleSheetModal({
  show,
  onClose,
  onSaveUrl,
  onPullFromSheet,
  onPushToSheet,
  onResetDemo,
  syncStatus,
  isAuthenticated = false,
  isAdmin = true,
  isSystemManagedUrl = false
}) {
  const [url, setUrl] = useState('');

  useEffect(() => {
    if (show) {
      setUrl(getGoogleScriptUrl());
    }
  }, [show]);

  if (!show) return null;

  return (
    <div className="modal d-block modern-modal-backdrop" tabIndex="-1">
      <div className="modal-dialog modal-lg modal-dialog-centered">
        <div className="modal-content modern-modal-content">
          <div className="modal-header modern-modal-header">
            <div className="d-flex align-items-center gap-2">
              <span className="kpi-icon-box kpi-icon-emerald" style={{ width: 36, height: 36, fontSize: '1rem' }}>
                <i className="bi bi-file-earmark-spreadsheet-fill"></i>
              </span>
              <h5 className="modal-title fw-bold mb-0">Kết nối Database Google Sheet</h5>
            </div>
            <button type="button" className="btn-close" onClick={onClose}></button>
          </div>

          <div className="modal-body p-4">
            <div className="alert alert-info small mb-3">
              <strong>Cách kết nối & bảo mật Google Sheet:</strong>
              <ol className="mb-0 ps-3 mt-1">
                <li>Tạo Google Sheet mới (để chế độ <strong>Riêng tư</strong>), vào <strong>Tiện ích mở rộng &rarr; Apps Script</strong>.</li>
                <li>Dán code từ file <code>google-apps-script/Code.gs</code> vào, đổi mật khẩu trong <code>setupDefaultUsers()</code> rồi nhấn <strong>Run</strong> hàm này 1 lần.</li>
                <li>Chọn <strong>Triển khai (Deploy) &rarr; Tùy chọn triển khai mới &rarr; Ứng dụng web</strong> (Thực thi: <em>Tôi</em>, Quyền truy cập: <em>Bất kỳ ai</em>).</li>
                <li>Dán URL Web App nhận được vào ô bên dưới để kích hoạt màn hình Đăng nhập bảo mật.</li>
              </ol>
            </div>

            <div className="mb-3">
              <label className="form-label fw-semibold">Google Apps Script Web App URL</label>
              {isSystemManagedUrl ? (
                <div className="alert alert-success py-2 small mb-0">
                  <i className="bi bi-shield-check me-2"></i>
                  URL Google Apps Script đã được cấu hình cố định trong hệ thống. Người dùng chỉ cần đăng nhập để sử dụng.
                </div>
              ) : (
                <>
                  <div className="input-group">
                    <input
                      type="url"
                      className="form-control"
                      placeholder="https://script.google.com/macros/s/xxxxx/exec"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-outline-primary"
                      onClick={() => onSaveUrl(url)}
                    >
                      Lưu URL
                    </button>
                  </div>
                  <div className="form-text">
                    Chế độ phát triển (Dev): nếu để trống URL, hệ thống lưu dữ liệu cục bộ trên trình duyệt.
                  </div>
                </>
              )}
            </div>

            {syncStatus && (
              <div className={`alert py-2 small ${syncStatus.type === 'error' ? 'alert-danger' : 'alert-success'}`}>
                {syncStatus.message}
              </div>
            )}

            <div className="d-flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-emerald btn-modern"
                disabled={!url.trim() || !isAuthenticated}
                onClick={() => onPullFromSheet(url.trim())}
              >
                <i className="bi bi-cloud-download me-1"></i>
                Tải từ Google Sheet
              </button>
              <button
                type="button"
                className="btn btn-indigo btn-modern"
                disabled={!url.trim() || !isAuthenticated || !isAdmin}
                onClick={() => onPushToSheet(url.trim())}
              >
                <i className="bi bi-cloud-upload me-1"></i>
                Đồng bộ lên Google Sheet
              </button>
              <button
                type="button"
                className="btn btn-outline-danger btn-modern ms-auto"
                disabled={!isAdmin}
                onClick={onResetDemo}
              >
                <i className="bi bi-arrow-counterclockwise me-1"></i>
                Khôi phục dữ liệu mẫu
              </button>
            </div>
          </div>

          <div className="modal-footer modern-modal-footer">
            <button type="button" className="btn btn-outline-secondary btn-modern" onClick={onClose}>
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
