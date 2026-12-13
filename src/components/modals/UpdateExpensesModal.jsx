import React, { useEffect, useState } from 'react';
import { computeMonthSummary, formatMonthLabel, formatVND, normalizeExpenses } from '../../utils/fundHelpers';

export default function UpdateExpensesModal({
  show,
  onClose,
  onSaveExpenses,
  fund,
  players
}) {
  const [expenses, setExpenses] = useState([]);

  useEffect(() => {
    if (!show || !fund) return;
    setExpenses(normalizeExpenses(fund.expenses, fund.matchCount));
  }, [show, fund]);

  if (!show || !fund) return null;

  const summary = computeMonthSummary(fund, players);
  const totalExpense = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const projectedBalance = summary.actualTotal - totalExpense;

  const handleExpenseChange = (index, field, value) => {
    setExpenses((prev) =>
      prev.map((item, idx) =>
        idx === index
          ? { ...item, [field]: value }
          : item
      )
    );
  };

  const handleAmountFocus = (index) => {
    setExpenses((prev) =>
      prev.map((item, idx) =>
        idx === index && (item.amount === 0 || item.amount === '0')
          ? { ...item, amount: '' }
          : item
      )
    );
  };

  const handleAmountBlur = (index) => {
    setExpenses((prev) =>
      prev.map((item, idx) =>
        idx === index && (item.amount === '' || item.amount === null || item.amount === undefined)
          ? { ...item, amount: 0 }
          : idx === index
          ? { ...item, amount: Number(item.amount) || 0 }
          : item
      )
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const normalized = expenses.map((item) => ({
      ...item,
      amount: Number(item.amount) || 0
    }));
    onSaveExpenses(fund.month, normalized);
    onClose();
  };

  return (
    <div className="modal d-block modern-modal-backdrop" tabIndex="-1">
      <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content modern-modal-content">
          <div className="modal-header modern-modal-header">
            <div className="d-flex align-items-center gap-2">
              <span className="kpi-icon-box kpi-icon-amber" style={{ width: 36, height: 36, fontSize: '1rem' }}>
                <i className="bi bi-receipt-cutoff"></i>
              </span>
              <h5 className="modal-title fw-bold mb-0">
                Cập nhật chi tiêu — {formatMonthLabel(fund.month)}
              </h5>
            </div>
            <button type="button" className="btn-close" onClick={onClose}></button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="modal-body p-4">
              {/* Read-only Fund Info */}
              <div className="rounded-3 bg-light border p-3 mb-4">
                  <div className="row g-2 text-center small">
                    <div className="col-6 col-md-3">
                      <div className="text-muted">Số trận</div>
                      <div className="fw-bold fs-6">{summary.matchCount} trận</div>
                    </div>
                    <div className="col-6 col-md-3">
                      <div className="text-muted">Tiền sân / trận</div>
                      <div className="fw-bold">{formatVND(summary.pitchFee)}</div>
                    </div>
                    <div className="col-6 col-md-3">
                      <div className="text-muted">Dự thu</div>
                      <div className="fw-bold text-primary">{formatVND(summary.expectedTotal)}</div>
                    </div>
                    <div className="col-6 col-md-3">
                      <div className="text-muted">Thực thu</div>
                      <div className="fw-bold text-success">{formatVND(summary.actualTotal)}</div>
                    </div>
                  </div>
              </div>

              <h6 className="fw-bold mb-3">
                Khoản chi theo từng trận / tuần ({summary.matchCount} trận)
              </h6>

              <div className="row g-2">
                {expenses.map((item, idx) => (
                  <div key={item.matchIndex} className="col-12">
                    <div className="border rounded p-2 bg-white">
                      <div className="row g-2 align-items-center">
                        <div className="col-md-3">
                          <span className="badge bg-secondary-subtle text-dark fs-6 w-100 py-2">
                            {item.label}
                          </span>
                        </div>
                        <div className="col-md-4">
                          <div className="input-group input-group-sm">
                            <span className="input-group-text">Chi (₫)</span>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              className="form-control fw-semibold"
                              placeholder="0"
                              value={item.amount}
                              onFocus={() => handleAmountFocus(idx)}
                              onBlur={() => handleAmountBlur(idx)}
                              onChange={(e) => handleExpenseChange(idx, 'amount', e.target.value)}
                            />
                          </div>
                        </div>
                        <div className="col-md-5">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Ghi chú (tiền sân, nước, bóng...)"
                            value={item.note}
                            onChange={(e) => handleExpenseChange(idx, 'note', e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="d-flex justify-content-between align-items-center mt-3 p-3 rounded bg-light border">
                <div>
                  <span className="text-muted me-2">Tổng tiền chi:</span>
                  <span className="fw-bold text-danger fs-5">{formatVND(totalExpense)}</span>
                </div>
                <div>
                  <span className="text-muted me-2">Số tiền dư tháng:</span>
                  <span className={`fw-bold fs-5 ${projectedBalance >= 0 ? 'text-success' : 'text-danger'}`}>
                    {formatVND(projectedBalance)}
                  </span>
                </div>
              </div>
            </div>

            <div className="modal-footer modern-modal-footer">
              <button type="button" className="btn btn-outline-secondary btn-modern" onClick={onClose}>
                Hủy
              </button>
              <button type="submit" className="btn btn-amber-soft btn-modern fw-semibold">
                <i className="bi bi-save me-1"></i>
                Lưu chi tiêu
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
