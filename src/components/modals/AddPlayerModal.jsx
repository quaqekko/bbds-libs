import React, { useEffect, useState } from 'react';

export default function AddPlayerModal({ show, onClose, onAdd, selectedMonth }) {
  const [name, setName] = useState('');
  const [type, setType] = useState('Thành Viên');
  const [joinMonth, setJoinMonth] = useState(selectedMonth);
  const [activeNow, setActiveNow] = useState(true);

  useEffect(() => {
    if (show) {
      setName('');
      setType('Thành Viên');
      setJoinMonth(selectedMonth);
      setActiveNow(true);
    }
  }, [show, selectedMonth]);

  if (!show) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd({
      name: name.trim(),
      type,
      joinMonth,
      activeNow
    });
    onClose();
  };

  return (
    <div className="modal d-block modern-modal-backdrop" tabIndex="-1">
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content modern-modal-content">
          <div className="modal-header modern-modal-header">
            <div className="d-flex align-items-center gap-2">
              <span className="kpi-icon-box kpi-icon-emerald" style={{ width: 36, height: 36, fontSize: '1rem' }}>
                <i className="bi bi-person-plus-fill"></i>
              </span>
              <h5 className="modal-title fw-bold mb-0">Thêm cầu thủ mới</h5>
            </div>
            <button type="button" className="btn-close" onClick={onClose}></button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="modal-body p-4">
              <div className="mb-3">
                <label className="form-label fw-semibold">Tên cầu thủ</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Nhập họ tên cầu thủ..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">Loại cầu thủ (Type)</label>
                <select
                  className="form-select"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                >
                  <option value="Thành Viên">Thành Viên (Nội binh)</option>
                  <option value="Ngoại Binh">Ngoại Binh</option>
                </select>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">Tháng vào đội</label>
                <input
                  type="month"
                  className="form-control"
                  value={joinMonth}
                  onChange={(e) => setJoinMonth(e.target.value)}
                  required
                />
              </div>

              <div className="form-check form-switch">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="activeNowCheck"
                  checked={activeNow}
                  onChange={(e) => setActiveNow(e.target.checked)}
                />
                <label className="form-check-label" htmlFor="activeNowCheck">
                  Kích hoạt (Active) trong tháng {selectedMonth}
                </label>
              </div>
            </div>

            <div className="modal-footer modern-modal-footer">
              <button type="button" className="btn btn-outline-secondary btn-modern" onClick={onClose}>
                Hủy
              </button>
              <button type="submit" className="btn btn-emerald btn-modern">
                <i className="bi bi-plus-circle me-1"></i>
                Thêm cầu thủ
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
