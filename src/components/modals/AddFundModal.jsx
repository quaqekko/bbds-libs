import React, { useEffect, useState } from 'react';
import {
  calculateExpectedTotal,
  computeMonthSummary,
  formatMonthLabel,
  formatVND,
  isPlayerActiveInMonth
} from '../../utils/fundHelpers';

export default function AddFundModal({
  show,
  onClose,
  onSave,
  selectedMonth,
  existingFund,
  players
}) {
  const [month, setMonth] = useState(selectedMonth);
  const [pitchFee, setPitchFee] = useState(550000);
  const [waterFee, setWaterFee] = useState(15000);
  const [matchCount, setMatchCount] = useState(4);
  const [activePlayerCount, setActivePlayerCount] = useState(0);
  const [contributionPerPlayer, setContributionPerPlayer] = useState(350000);
  const [contributionTouched, setContributionTouched] = useState(false);

  useEffect(() => {
    if (!show) return;
    const targetMonth = existingFund?.month || selectedMonth;
    setMonth(targetMonth);

    const activeInMonth = players.filter((p) => isPlayerActiveInMonth(p, targetMonth)).length;

    if (existingFund) {
      setPitchFee(existingFund.pitchFee);
      setWaterFee(existingFund.waterFee);
      setMatchCount(existingFund.matchCount);
      setActivePlayerCount(existingFund.activePlayerCount || activeInMonth);
      setContributionPerPlayer(existingFund.contributionPerPlayer);
      setContributionTouched(true);
    } else {
      const defaultPitch = 550000;
      const defaultWater = 15000;
      const defaultMatches = 4;
      setPitchFee(defaultPitch);
      setWaterFee(defaultWater);
      setMatchCount(defaultMatches);
      setActivePlayerCount(activeInMonth);
      const expected = calculateExpectedTotal(defaultPitch, defaultWater, activeInMonth, defaultMatches);
      setContributionPerPlayer(activeInMonth > 0 ? Math.ceil(expected / activeInMonth / 10000) * 10000 : 300000);
      setContributionTouched(false);
    }
  }, [show, existingFund, selectedMonth, players]);

  // Update active count when month changes in "Add New" mode
  const handleMonthChange = (newMonth) => {
    setMonth(newMonth);
    const activeInMonth = players.filter((p) => isPlayerActiveInMonth(p, newMonth)).length;
    setActivePlayerCount(activeInMonth);
  };

  const expectedTotal = calculateExpectedTotal(pitchFee, waterFee, activePlayerCount, matchCount);

  useEffect(() => {
    if (!contributionTouched && activePlayerCount > 0) {
      setContributionPerPlayer(Math.ceil(expectedTotal / activePlayerCount / 10000) * 10000);
    }
  }, [expectedTotal, activePlayerCount, contributionTouched]);

  // When adding a new fund, projected actual total = contributionPerPlayer * activePlayerCount
  // When editing an existing fund that already has paid records, show actual collected or projected if 0 paid
  const previewSummary = computeMonthSummary(
    {
      month,
      pitchFee,
      waterFee,
      matchCount,
      activePlayerCount,
      contributionPerPlayer,
      expenses: existingFund?.expenses || []
    },
    players
  );

  const projectedActualTotal =
    (Number(contributionPerPlayer) || 0) * (Number(activePlayerCount) || 0);
  const displayedActualTotal =
    existingFund && previewSummary.paidCount > 0
      ? previewSummary.actualTotal
      : projectedActualTotal;

  if (!show) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      month,
      pitchFee: Number(pitchFee) || 0,
      waterFee: Number(waterFee) || 0,
      matchCount: Number(matchCount) || 0,
      activePlayerCount: Number(activePlayerCount) || 0,
      expectedTotal,
      contributionPerPlayer: Number(contributionPerPlayer) || 0,
      actualTotal: displayedActualTotal,
      expenses: existingFund?.expenses || []
    });
    onClose();
  };

  return (
    <div className="modal d-block modern-modal-backdrop" tabIndex="-1">
      <div className="modal-dialog modal-lg modal-dialog-centered">
        <div className="modal-content modern-modal-content">
          <div className="modal-header modern-modal-header">
            <div className="d-flex align-items-center gap-2">
              <span className="kpi-icon-box kpi-icon-indigo" style={{ width: 36, height: 36, fontSize: '1rem' }}>
                <i className="bi bi-wallet2"></i>
              </span>
              <h5 className="modal-title fw-bold mb-0">
                {existingFund ? `Cập nhật Quỹ ${formatMonthLabel(month)}` : 'Thêm Quỹ tháng mới'}
              </h5>
            </div>
            <button type="button" className="btn-close" onClick={onClose}></button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="modal-body p-4">
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label fw-semibold">Tháng</label>
                  <input
                    type="month"
                    className="form-control"
                    value={month}
                    disabled={Boolean(existingFund)}
                    onChange={(e) => handleMonthChange(e.target.value)}
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-semibold">Số cầu thủ active trong tháng</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={activePlayerCount}
                    onChange={(e) => setActivePlayerCount(Number(e.target.value))}
                    required
                  />
                  <div className="form-text">
                    Tự động đếm từ danh sách cầu thủ active ({players.filter((p) => isPlayerActiveInMonth(p, month)).length} người).
                  </div>
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-semibold">Số tiền sân / trận (VNĐ)</label>
                  <input
                    type="number"
                    min="0"
                    step="10000"
                    className="form-control"
                    value={pitchFee}
                    onChange={(e) => setPitchFee(Number(e.target.value))}
                    required
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-semibold">Tiền nước / người / trận (VNĐ)</label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    className="form-control"
                    value={waterFee}
                    onChange={(e) => setWaterFee(Number(e.target.value))}
                    required
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-semibold">Số trận trong tháng</label>
                  <input
                    type="number"
                    min="1"
                    max="15"
                    className="form-control"
                    value={matchCount}
                    onChange={(e) => setMatchCount(Number(e.target.value))}
                    required
                  />
                </div>

                <div className="col-12">
                  <hr className="my-1" />
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-semibold text-primary">
                    Tổng số tiền dự thu (Tự động)
                  </label>
                  <input
                    type="text"
                    className="form-control bg-light fw-bold text-primary"
                    value={formatVND(expectedTotal)}
                    readOnly
                    disabled
                  />
                  <div className="form-text">
                    = (Tiền sân + Nước × Active) × Số trận
                  </div>
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-semibold text-success">
                    Số tiền đóng / cầu thủ (Có thể sửa)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="10000"
                    className="form-control border-success"
                    value={contributionPerPlayer}
                    onChange={(e) => {
                      setContributionTouched(true);
                      setContributionPerPlayer(Number(e.target.value));
                    }}
                    required
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-semibold text-dark">
                    Tổng thu thực tế (Tự động)
                  </label>
                  <input
                    type="text"
                    className="form-control bg-light fw-bold text-success"
                    value={formatVND(displayedActualTotal)}
                    readOnly
                    disabled
                  />
                  <div className="form-text">
                    {existingFund && previewSummary.paidCount > 0
                      ? `${previewSummary.paidCount} cầu thủ đã đóng trong tháng`
                      : `= Tiền đóng × ${activePlayerCount} cầu thủ active`}
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer modern-modal-footer">
              <button type="button" className="btn btn-outline-secondary btn-modern" onClick={onClose}>
                Hủy
              </button>
              <button type="submit" className="btn btn-indigo btn-modern">
                <i className="bi bi-check-lg me-1"></i>
                Lưu Quỹ tháng
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
