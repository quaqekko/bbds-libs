import React, { useEffect, useState } from 'react';
import { getPlayerAttendanceInMonth, getPlayerFundInMonth } from '../../utils/fundHelpers';

export default function QuickEditPlayerModal({
  show,
  onClose,
  onSave,
  player,
  selectedMonth,
  defaultContribution,
  totalMatches
}) {
  const [name, setName] = useState('');
  const [type, setType] = useState('Thành Viên');
  const [amount, setAmount] = useState(0);
  const [attendedMatches, setAttendedMatches] = useState(0);

  useEffect(() => {
    if (!show || !player) return;
    setName(player.name);
    setType(player.type || 'Thành Viên');
    const fundInfo = getPlayerFundInMonth(player, selectedMonth, defaultContribution);
    setAmount(fundInfo.amount);
    const att = getPlayerAttendanceInMonth(player, selectedMonth);
    setAttendedMatches(att.attendedMatches || 0);
  }, [show, player, selectedMonth, defaultContribution]);

  if (!show || !player) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(player.id, {
      name: name.trim(),
      type,
      amount: Number(amount) || 0,
      attendedMatches: Number(attendedMatches) || 0,
      totalMatches: Number(totalMatches) || 0
    });
    onClose();
  };

  return (
    <div className="modal d-block modern-modal-backdrop" tabIndex="-1">
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content modern-modal-content">
          <div className="modal-header modern-modal-header">
            <div className="d-flex align-items-center gap-2">
              <span className="kpi-icon-box kpi-icon-slate" style={{ width: 36, height: 36, fontSize: '1rem' }}>
                <i className="bi bi-pencil-square"></i>
              </span>
              <h5 className="modal-title fw-bold mb-0">Sửa nhanh thông tin cầu thủ</h5>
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
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">Type</label>
                <select
                  className="form-select"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                >
                  <option value="Thành Viên">Thành Viên</option>
                  <option value="Ngoại Binh">Ngoại Binh</option>
                </select>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">
                  Số tiền đóng quỹ tháng {selectedMonth} (VNĐ)
                </label>
                <input
                  type="number"
                  min="0"
                  step="10000"
                  className="form-control"
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  required
                />
              </div>

              <div className="mb-2">
                <label className="form-label fw-semibold">
                  Điểm danh tháng {selectedMonth} (Số trận tham gia / {totalMatches || 4})
                </label>
                <input
                  type="number"
                  min="0"
                  max={totalMatches || 15}
                  className="form-control"
                  value={attendedMatches}
                  onChange={(e) => setAttendedMatches(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="modal-footer modern-modal-footer">
              <button type="button" className="btn btn-outline-secondary btn-modern" onClick={onClose}>
                Hủy
              </button>
              <button type="submit" className="btn btn-indigo btn-modern">
                <i className="bi bi-check2 me-1"></i>
                Lưu thay đổi
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
