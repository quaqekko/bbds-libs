import React, { useState } from 'react';

export default function LoginScreen({ onLogin, errorMessage, isVerifying = false, isUnconfigured = false }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    setLoading(true);
    try {
      await onLogin(username.trim(), password);
    } finally {
      setLoading(false);
    }
  };

  if (isUnconfigured) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center login-mesh-bg p-3">
        <div className="login-glass-card p-4 text-center" style={{ maxWidth: 460, width: '100%' }}>
          <div
            className="brand-logo-badge mx-auto mb-3"
            style={{ width: 54, height: 54, borderRadius: 16, fontSize: '1.5rem' }}
          >
            <i className="bi bi-shield-lock-fill"></i>
          </div>
          <h4 className="mb-2 fw-bold text-dark">Hệ thống chưa được cấu hình</h4>
          <p className="text-muted small mb-0">
            Quản trị viên cần cấu hình URL Google Apps Script trong{' '}
            <code>src/config/appConfig.js</code> hoặc biến môi trường{' '}
            <code>VITE_GOOGLE_SCRIPT_URL</code> trước khi publish.
          </p>
        </div>
      </div>
    );
  }

  if (isVerifying) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center login-mesh-bg p-3">
        <div className="login-glass-card p-4 text-center" style={{ maxWidth: 380, width: '100%' }}>
          <div className="spinner-border text-success mb-3" role="status"></div>
          <h6 className="fw-bold text-dark mb-1">Đang xác thực phiên đăng nhập...</h6>
          <p className="text-muted small mb-0">Vui lòng chờ trong giây lát</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center login-mesh-bg p-3">
      <div className="login-glass-card" style={{ maxWidth: 420, width: '100%' }}>
        <div className="text-center pt-4 pb-3 px-4 border-bottom bg-light bg-opacity-50">
          <div
            className="brand-logo-badge mx-auto mb-3"
            style={{ width: 54, height: 54, borderRadius: 16, fontSize: '1.5rem' }}
          >
            <i className="bi bi-trophy-fill"></i>
          </div>
          <h4 className="mb-1 fw-bold text-dark" style={{ letterSpacing: '-0.02em' }}>
            FC Club Manager
          </h4>
          <p className="text-muted small mb-0">
            Đăng nhập để truy cập hệ thống quản lý đội bóng
          </p>
        </div>

        <div className="p-4">
          {errorMessage && (
            <div className="alert alert-danger py-2 px-3 small rounded-3 border-0" role="alert">
              <i className="bi bi-exclamation-triangle-fill me-2"></i>
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label fw-semibold small text-secondary">Tên đăng nhập</label>
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0 text-muted">
                  <i className="bi bi-person"></i>
                </span>
                <input
                  type="text"
                  className="form-control border-start-0 ps-1"
                  placeholder="Nhập tên đăng nhập..."
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoFocus
                  required
                />
              </div>
            </div>

            <div className="mb-4">
              <label className="form-label fw-semibold small text-secondary">Mật khẩu</label>
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0 text-muted">
                  <i className="bi bi-lock"></i>
                </span>
                <input
                  type="password"
                  className="form-control border-start-0 ps-1"
                  placeholder="Nhập mật khẩu..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-emerald btn-modern w-100 py-2"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2"></span>
                  Đang xác thực...
                </>
              ) : (
                <>
                  <i className="bi bi-box-arrow-in-right me-2"></i>
                  Đăng nhập
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
