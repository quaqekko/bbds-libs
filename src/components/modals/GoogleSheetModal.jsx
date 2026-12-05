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
  isAdmin = true
}) {
  const [url, setUrl] = useState('');

  useEffect(() => {
    if (show) {
      setUrl(getGoogleScriptUrl());
    }
  }, [show]);

  if (!show) return null;

  return (
    <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-lg modal-dialog-centered">
        <div className="modal-content border-0 shadow">
          <div className="modal-header bg-success text-white">
            <h5 className="modal-title">
              <i className="bi bi-file-earmark-spreadsheet-fill me-2"></i>
              Kết nối Database Google Sheet
            </h5>
            <button type="button" className="btn-close btn-close-white" onClick={onClose}></button>
          </div>

          <div className="modal-body">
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
                Nếu để trống URL, hệ thống tự động lưu dữ liệu trên trình duyệt (Local Demo Mode).
              </div>
            </div>

            {syncStatus && (
              <div className={`alert py-2 small ${syncStatus.type === 'error' ? 'alert-danger' : 'alert-success'}`}>
                {syncStatus.message}
              </div>
            )}

            <div className="d-flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-success"
                disabled={!url.trim() || !isAuthenticated}
                onClick={() => onPullFromSheet(url.trim())}
              >
                <i className="bi bi-cloud-download me-1"></i>
                Tải từ Google Sheet
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!url.trim() || !isAuthenticated || !isAdmin}
                onClick={() => onPushToSheet(url.trim())}
              >
                <i className="bi bi-cloud-upload me-1"></i>
                Đồng bộ lên Google Sheet
              </button>
              <button
                type="button"
                className="btn btn-outline-danger ms-auto"
                disabled={!isAdmin}
                onClick={onResetDemo}
              >
                <i className="bi bi-arrow-counterclockwise me-1"></i>
                Khôi phục dữ liệu mẫu
              </button>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
