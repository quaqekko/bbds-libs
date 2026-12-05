import React, { useMemo, useState } from 'react';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip
} from 'chart.js';
import { Chart, Doughnut } from 'react-chartjs-2';
import {
  computeMonthSummary,
  formatMonthLabel,
  formatVND,
  getCurrentMonth,
  getCurrentWeekKey,
  getPlayerAttendanceInMonth,
  getPlayerFundInMonth,
  getPreviousMonth,
  isPlayerActiveInMonth
} from '../utils/fundHelpers';

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  BarController,
  LineElement,
  LineController,
  PointElement
);

export default function HomeDashboard({
  selectedMonth,
  summary,
  funds = [],
  players,
  onOpenAddFund,
  onOpenUpdateExpenses,
  onOpenAddPlayer,
  onTogglePlayerActive,
  onTogglePlayerPaid,
  onTogglePlayerAttendance,
  onOpenQuickEditPlayer,
  onDeletePlayer,
  isReadOnly = false
}) {
  // Column filters
  const [nameFilter, setNameFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [joinMonthFilter, setJoinMonthFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [paidFilter, setPaidFilter] = useState('ALL');

  // Sorting (default: active first, then name)
  const [sortConfig, setSortConfig] = useState({ key: 'active', direction: 'desc' });

  const handleSort = (key) => {
    setSortConfig((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key, direction: key === 'active' || key === 'paid' ? 'desc' : 'asc' };
    });
  };

  const previousMonth = useMemo(() => getPreviousMonth(selectedMonth), [selectedMonth]);
  const currentWeekKey = useMemo(() => getCurrentWeekKey(), []);
  const isCurrentRealMonth = selectedMonth === getCurrentMonth();

  const filteredAndSortedPlayers = useMemo(() => {
    const defaultContribution = summary.contributionPerPlayer || 0;

    const enriched = players.map((p) => {
      const isActive = isPlayerActiveInMonth(p, selectedMonth);
      const isActivePrevMonth = previousMonth ? isPlayerActiveInMonth(p, previousMonth) : false;
      const fundInfo = getPlayerFundInMonth(p, selectedMonth, defaultContribution);
      const attendance = getPlayerAttendanceInMonth(p, selectedMonth);
      const isAttendedThisWeek = (attendance.checkedWeeks || []).includes(currentWeekKey);
      return {
        ...p,
        isActive,
        isActivePrevMonth,
        isPaid: fundInfo.paid,
        fundAmount: fundInfo.amount,
        attendedMatches: attendance.attendedMatches || 0,
        totalMatches: attendance.totalMatches || summary.matchCount || 0,
        isAttendedThisWeek
      };
    });

    const filtered = enriched.filter((p) => {
      if (nameFilter && !p.name.toLowerCase().includes(nameFilter.toLowerCase())) return false;
      if (typeFilter !== 'ALL' && p.type !== typeFilter) return false;
      if (joinMonthFilter && !p.joinMonth.includes(joinMonthFilter)) return false;
      if (activeFilter === 'ACTIVE' && !p.isActive) return false;
      if (activeFilter === 'INACTIVE' && p.isActive) return false;
      if (paidFilter === 'PAID' && !p.isPaid) return false;
      if (paidFilter === 'UNPAID' && p.isPaid) return false;
      return true;
    });

    filtered.sort((a, b) => {
      const dir = sortConfig.direction === 'asc' ? 1 : -1;
      switch (sortConfig.key) {
        case 'active': {
          if (a.isActive !== b.isActive) return (a.isActive ? 1 : 0) > (b.isActive ? 1 : 0) ? dir : -dir;
          return a.name.localeCompare(b.name, 'vi');
        }
        case 'prevActive': {
          if (a.isActivePrevMonth !== b.isActivePrevMonth) {
            return (a.isActivePrevMonth ? 1 : 0) > (b.isActivePrevMonth ? 1 : 0) ? dir : -dir;
          }
          return a.name.localeCompare(b.name, 'vi');
        }
        case 'paid':
          if (a.isPaid !== b.isPaid) return (a.isPaid ? 1 : 0) > (b.isPaid ? 1 : 0) ? dir : -dir;
          return a.name.localeCompare(b.name, 'vi');
        case 'name':
          return a.name.localeCompare(b.name, 'vi') * dir;
        case 'type':
          return a.type.localeCompare(b.type, 'vi') * dir;
        case 'joinMonth':
          return a.joinMonth.localeCompare(b.joinMonth) * dir;
        case 'amount':
          return (a.fundAmount - b.fundAmount) * dir;
        default:
          return 0;
      }
    });

    return filtered;
  }, [
    players,
    selectedMonth,
    previousMonth,
    summary.contributionPerPlayer,
    summary.matchCount,
    nameFilter,
    typeFilter,
    joinMonthFilter,
    activeFilter,
    paidFilter,
    sortConfig
  ]);

  const doughnutData = {
    labels: ['Đã đóng quỹ', 'Chưa đóng quỹ'],
    datasets: [
      {
        data: [summary.paidCount, summary.unpaidCount],
        backgroundColor: ['#198754', '#dc3545'],
        borderWidth: 2
      }
    ]
  };

  const monthlyChartSummaries = useMemo(() => {
    const sorted = [...funds].sort((a, b) => a.month.localeCompare(b.month));
    return sorted.map((f) => computeMonthSummary(f, players));
  }, [funds, players]);

  const monthlyMixedChartData = {
    labels: monthlyChartSummaries.map((s) => formatMonthLabel(s.month)),
    datasets: [
      {
        type: 'line',
        label: 'Tổng số tiền đóng',
        data: monthlyChartSummaries.map((s) => s.actualTotal),
        borderColor: '#198754',
        backgroundColor: '#198754',
        tension: 0.3,
        borderWidth: 2,
        yAxisID: 'y'
      },
      {
        type: 'line',
        label: 'Số tiền chi',
        data: monthlyChartSummaries.map((s) => s.totalExpense),
        borderColor: '#dc3545',
        backgroundColor: '#dc3545',
        tension: 0.3,
        borderWidth: 2,
        yAxisID: 'y'
      },
      {
        type: 'bar',
        label: 'Thu / mỗi cầu thủ',
        data: monthlyChartSummaries.map((s) => s.contributionPerPlayer),
        backgroundColor: 'rgba(13, 110, 253, 0.55)',
        borderColor: '#0d6efd',
        borderWidth: 1,
        borderRadius: 4,
        yAxisID: 'y'
      },
      {
        type: 'line',
        label: 'Cầu thủ active',
        data: monthlyChartSummaries.map((s) => s.activePlayerCount),
        borderColor: '#fd7e14',
        backgroundColor: '#fd7e14',
        borderDash: [5, 5],
        tension: 0.3,
        borderWidth: 2,
        yAxisID: 'y1'
      }
    ]
  };

  return (
    <div>
      {/* Layout tổng hợp thông tin của tháng */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div>
          <h4 className="mb-0 fw-bold text-dark">
            Tổng quan {formatMonthLabel(selectedMonth)}
          </h4>
          {!summary.hasFund && (
            <span className="text-danger small">
              <i className="bi bi-exclamation-triangle me-1"></i>
              Chưa có thông tin quỹ cho tháng này. Nhấn &quot;Thêm Quỹ tháng mới&quot; để khởi tạo.
            </span>
          )}
        </div>

        {/* Layout phụ: Các nút thao tác */}
        {!isReadOnly && (
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" onClick={onOpenAddFund}>
              <i className="bi bi-plus-circle me-1"></i>
              Thêm Quỹ tháng mới
            </button>
            <button
              type="button"
              className="btn btn-warning fw-semibold"
              disabled={!summary.hasFund}
              onClick={onOpenUpdateExpenses}
            >
              <i className="bi bi-receipt me-1"></i>
              Cập nhật chi tiêu
            </button>
            <button type="button" className="btn btn-success" onClick={onOpenAddPlayer}>
              <i className="bi bi-person-plus me-1"></i>
              Thêm cầu thủ
            </button>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-5 g-3 mb-4">
        <div className="col">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <div className="text-muted small mb-1">Số trận / Tiền đóng</div>
              <div className="fs-4 fw-bold text-dark">{summary.matchCount} trận</div>
              <div className="small text-primary fw-semibold mt-1">
                {formatVND(summary.contributionPerPlayer)} / cầu thủ
              </div>
            </div>
          </div>
        </div>

        <div className="col">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <div className="text-muted small mb-1">Cần đóng (Dự thu)</div>
              <div className="fs-4 fw-bold text-primary">{formatVND(summary.expectedTotal)}</div>
              <div className="small text-muted mt-1">
                Sân {formatVND(summary.pitchFee)} + Nước {formatVND(summary.waterFee)}/người
              </div>
            </div>
          </div>
        </div>

        <div className="col">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <div className="text-muted small mb-1">Đã đóng / Còn thiếu</div>
              <div className="fs-4 fw-bold text-success">{formatVND(summary.actualTotal)}</div>
              <div className="small text-danger fw-semibold mt-1">
                Còn thiếu: {formatVND(summary.missingAmount)}
              </div>
            </div>
          </div>
        </div>

        <div className="col">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <div className="text-muted small mb-1">Chi tiêu / Số dư còn lại</div>
              <div className="fs-4 fw-bold text-danger">{formatVND(summary.totalExpense)}</div>
              <div
                className={`small fw-semibold mt-1 ${
                  summary.balance >= 0 ? 'text-success' : 'text-danger'
                }`}
              >
                Số dư: {formatVND(summary.balance)}
              </div>
            </div>
          </div>
        </div>

        <div className="col">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <div className="text-muted small mb-1">Cầu thủ Active & Đóng quỹ</div>
              <div className="fs-4 fw-bold text-dark">{summary.activePlayerCount} Active</div>
              <div className="small mt-1">
                <span className="badge bg-success me-1">{summary.paidCount} Đã đóng</span>
                <span className="badge bg-danger">{summary.unpaidCount} Chưa đóng</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="row g-3 mb-4">
        <div className="col-lg-4">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-white fw-semibold border-bottom-0 pt-3">
              <i className="bi bi-pie-chart me-2 text-primary"></i>
              Tình hình đóng quỹ ({formatMonthLabel(selectedMonth)})
            </div>
            <div className="card-body d-flex align-items-center justify-content-center" style={{ maxHeight: 240 }}>
              {summary.paidCount + summary.unpaidCount > 0 ? (
                <Doughnut
                  data={doughnutData}
                  options={{
                    maintainAspectRatio: false,
                    plugins: { legend: { position: 'bottom' } }
                  }}
                />
              ) : (
                <div className="text-muted small">Chưa có cầu thủ active trong tháng</div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-white fw-semibold border-bottom-0 pt-3">
              <i className="bi bi-graph-up-arrow me-2 text-primary"></i>
              Thống kê thu chi &amp; cầu thủ active theo tháng
            </div>
            <div className="card-body" style={{ height: 240 }}>
              {monthlyChartSummaries.length > 0 ? (
                <Chart
                  type="bar"
                  data={monthlyMixedChartData}
                  options={{
                    maintainAspectRatio: false,
                    interaction: { mode: 'index', intersect: false },
                    plugins: { legend: { position: 'bottom' } },
                    scales: {
                      y: {
                        type: 'linear',
                        position: 'left',
                        beginAtZero: true,
                        ticks: {
                          callback: (val) => `${(Number(val) / 1000).toLocaleString('vi-VN')}k`
                        }
                      },
                      y1: {
                        type: 'linear',
                        position: 'right',
                        beginAtZero: true,
                        grid: { drawOnChartArea: false },
                        ticks: { stepSize: 1 }
                      }
                    }
                  }}
                />
              ) : (
                <div className="text-muted small d-flex align-items-center justify-content-center h-100">
                  Chưa có dữ liệu quỹ theo tháng
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bảng Danh sách tất cả các cầu thủ */}
      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center">
          <h5 className="mb-0 fw-bold">
            <i className="bi bi-people-fill me-2 text-primary"></i>
            Danh sách cầu thủ ({filteredAndSortedPlayers.length}/{players.length})
          </h5>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            onClick={() => {
              setNameFilter('');
              setTypeFilter('ALL');
              setJoinMonthFilter('');
              setActiveFilter('ALL');
              setPaidFilter('ALL');
              setSortConfig({ key: 'active', direction: 'desc' });
            }}
          >
            <i className="bi bi-funnel me-1"></i>
            Xóa bộ lọc
          </button>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: 50 }}>#</th>
                <th role="button" onClick={() => handleSort('name')}>
                  Tên cầu thủ {sortConfig.key === 'name' && (sortConfig.direction === 'asc' ? '▲' : '▼')}
                </th>
                <th role="button" onClick={() => handleSort('joinMonth')}>
                  Tháng vào đội {sortConfig.key === 'joinMonth' && (sortConfig.direction === 'asc' ? '▲' : '▼')}
                </th>
                <th className="text-center" role="button" onClick={() => handleSort('prevActive')}>
                  Active tháng trước ({previousMonth}) {sortConfig.key === 'prevActive' && (sortConfig.direction === 'asc' ? '▲' : '▼')}
                </th>
                <th className="text-center" role="button" onClick={() => handleSort('active')}>
                  Active {sortConfig.key === 'active' && (sortConfig.direction === 'asc' ? '▲' : '▼')}
                </th>
                <th className="text-center" role="button" onClick={() => handleSort('paid')}>
                  Đóng quỹ {sortConfig.key === 'paid' && (sortConfig.direction === 'asc' ? '▲' : '▼')}
                </th>
                <th className="text-end" role="button" onClick={() => handleSort('amount')}>
                  Số tiền đóng {sortConfig.key === 'amount' && (sortConfig.direction === 'asc' ? '▲' : '▼')}
                </th>
                <th className="text-center">Điểm danh</th>
                <th className="text-center">Edit</th>
              </tr>
              {/* Filter Row */}
              <tr className="bg-white">
                <th></th>
                <th>
                  <div className="d-flex gap-1">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Lọc tên..."
                      value={nameFilter}
                      onChange={(e) => setNameFilter(e.target.value)}
                    />
                    <select
                      className="form-select form-select-sm"
                      style={{ maxWidth: 120 }}
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value)}
                    >
                      <option value="ALL">Tất cả</option>
                      <option value="Thành Viên">Thành Viên</option>
                      <option value="Ngoại Binh">Ngoại Binh</option>
                    </select>
                  </div>
                </th>
                <th>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="YYYY-MM"
                    value={joinMonthFilter}
                    onChange={(e) => setJoinMonthFilter(e.target.value)}
                  />
                </th>
                <th></th>
                <th>
                  <select
                    className="form-select form-select-sm"
                    value={activeFilter}
                    onChange={(e) => setActiveFilter(e.target.value)}
                  >
                    <option value="ALL">Tất cả</option>
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Deactive</option>
                  </select>
                </th>
                <th>
                  <select
                    className="form-select form-select-sm"
                    value={paidFilter}
                    onChange={(e) => setPaidFilter(e.target.value)}
                  >
                    <option value="ALL">Tất cả</option>
                    <option value="PAID">Đã đóng</option>
                    <option value="UNPAID">Chưa đóng</option>
                  </select>
                </th>
                <th></th>
                <th></th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filteredAndSortedPlayers.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center text-muted py-4">
                    Không tìm thấy cầu thủ phù hợp.
                  </td>
                </tr>
              ) : (
                filteredAndSortedPlayers.map((player, index) => (
                  <tr key={player.id} className={!player.isActive ? 'table-secondary opacity-75' : ''}>
                    <td className="text-muted">{index + 1}</td>
                    <td>
                      <div className="fw-semibold">{player.name}</div>
                      <div className="mt-1">
                        <span
                          className={`badge ${
                            player.type === 'Ngoại Binh'
                              ? 'bg-warning text-dark'
                              : 'bg-info-subtle text-info-emphasis'
                          }`}
                          style={{ fontSize: '0.7rem' }}
                        >
                          {player.type}
                        </span>
                      </div>
                    </td>
                    <td>{player.joinMonth}</td>
                    <td className="text-center">
                      <span
                        className={`badge ${
                          player.isActivePrevMonth
                            ? 'bg-success-subtle text-success-emphasis'
                            : 'bg-secondary-subtle text-secondary-emphasis'
                        }`}
                      >
                        {player.isActivePrevMonth ? 'Active' : 'Deactive'}
                      </span>
                    </td>
                    <td className="text-center">
                      <input
                        type="checkbox"
                        className="form-check-input fs-5"
                        checked={player.isActive}
                        disabled={isReadOnly}
                        onChange={(e) => onTogglePlayerActive(player.id, e.target.checked)}
                        title="Bật/tắt trạng thái Active trong tháng"
                      />
                    </td>
                    <td className="text-center">
                      <input
                        type="checkbox"
                        className="form-check-input fs-5"
                        checked={player.isPaid}
                        disabled={isReadOnly}
                        onChange={(e) => onTogglePlayerPaid(player.id, e.target.checked)}
                        title="Đánh dấu đã đóng/chưa đóng quỹ tháng"
                      />
                    </td>
                    <td className="text-end fw-semibold">
                      {formatVND(player.fundAmount)}
                    </td>
                    <td className="text-center">
                      <div className="d-inline-flex align-items-center gap-2">
                        <input
                          type="checkbox"
                          className="form-check-input fs-5 m-0"
                          checked={player.isAttendedThisWeek}
                          disabled={isReadOnly || !isCurrentRealMonth}
                          onChange={(e) => onTogglePlayerAttendance(player.id, e.target.checked)}
                          title={
                            isCurrentRealMonth
                              ? `Điểm danh tuần ${currentWeekKey} (tự làm mới khi sang tuần mới)`
                              : 'Chỉ điểm danh tuần hiện tại ở tháng hiện tại'
                          }
                        />
                        <span className="badge bg-light text-dark border">
                          {player.attendedMatches}/{player.totalMatches} trận
                        </span>
                      </div>
                    </td>
                    <td className="text-center">
                      {isReadOnly ? (
                        <span className="text-muted small">Chỉ xem</span>
                      ) : (
                        <div className="btn-group btn-group-sm">
                          <button
                            type="button"
                            className="btn btn-outline-primary"
                            onClick={() => onOpenQuickEditPlayer(player)}
                            title="Sửa nhanh tên, tiền đóng, type"
                          >
                            <i className="bi bi-pencil-square"></i>
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger"
                            onClick={() => {
                              if (window.confirm(`Bạn có chắc muốn xóa cầu thủ "${player.name}"?`)) {
                                onDeletePlayer(player.id);
                              }
                            }}
                            title="Xóa cầu thủ"
                          >
                            <i className="bi bi-trash"></i>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
