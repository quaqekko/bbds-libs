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
  onOpenExportPlayers,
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
        backgroundColor: ['#10b981', '#f43f5e'],
        hoverBackgroundColor: ['#059669', '#e11d48'],
        borderWidth: 0,
        hoverOffset: 4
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
        borderColor: '#10b981',
        backgroundColor: '#10b981',
        tension: 0.35,
        borderWidth: 2.5,
        pointRadius: 3.5,
        yAxisID: 'y'
      },
      {
        type: 'line',
        label: 'Số tiền chi',
        data: monthlyChartSummaries.map((s) => s.totalExpense),
        borderColor: '#f43f5e',
        backgroundColor: '#f43f5e',
        tension: 0.35,
        borderWidth: 2.5,
        pointRadius: 3.5,
        yAxisID: 'y'
      },
      {
        type: 'bar',
        label: 'Thu / mỗi cầu thủ',
        data: monthlyChartSummaries.map((s) => s.contributionPerPlayer),
        backgroundColor: 'rgba(99, 102, 241, 0.25)',
        borderColor: '#6366f1',
        borderWidth: 1.5,
        borderRadius: 6,
        yAxisID: 'y'
      },
      {
        type: 'line',
        label: 'Cầu thủ active',
        data: monthlyChartSummaries.map((s) => s.activePlayerCount),
        borderColor: '#f59e0b',
        backgroundColor: '#f59e0b',
        borderDash: [5, 5],
        tension: 0.35,
        borderWidth: 2,
        pointRadius: 3,
        yAxisID: 'y1'
      }
    ]
  };

  const getInitials = (fullName = '') => {
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  return (
    <div>
      {/* Layout tổng hợp thông tin của tháng */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <div className="text-uppercase text-muted fw-bold" style={{ fontSize: '0.72rem', letterSpacing: '0.06em' }}>
            Bảng điều khiển CLB
          </div>
          <h3 className="mb-1 fw-bold text-dark" style={{ letterSpacing: '-0.02em' }}>
            Tổng quan {formatMonthLabel(selectedMonth)}
          </h3>
          {!summary.hasFund && (
            <div className="pill-badge pill-rose mt-1">
              <i className="bi bi-exclamation-triangle-fill"></i>
              Chưa có thông tin quỹ cho tháng này. Nhấn &quot;Thêm Quỹ tháng mới&quot; để khởi tạo.
            </div>
          )}
        </div>

        {/* Layout phụ: Các nút thao tác */}
        <div className="d-flex flex-wrap gap-2">
          {!isReadOnly && (
            <>
              <button type="button" className="btn btn-indigo btn-modern" onClick={onOpenAddFund}>
                <i className="bi bi-plus-circle me-1"></i>
                Thêm Quỹ tháng mới
              </button>
              <button
                type="button"
                className="btn btn-amber-soft btn-modern"
                disabled={!summary.hasFund}
                onClick={onOpenUpdateExpenses}
              >
                <i className="bi bi-receipt me-1"></i>
                Cập nhật chi tiêu
              </button>
              <button type="button" className="btn btn-emerald btn-modern" onClick={onOpenAddPlayer}>
                <i className="bi bi-person-plus me-1"></i>
                Thêm cầu thủ
              </button>
            </>
          )}
          <button type="button" className="btn btn-outline-primary btn-modern" onClick={onOpenExportPlayers}>
            <i className="bi bi-file-earmark-arrow-down me-1"></i>
            Export cầu thủ
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-5 g-3 mb-4">
        <div className="col">
          <div className="modern-card kpi-card h-100 p-3">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="text-muted small fw-semibold">Số trận / Tiền đóng</span>
              <span className="kpi-icon-box kpi-icon-slate">
                <i className="bi bi-dribbble"></i>
              </span>
            </div>
            <div className="fs-4 fw-bold text-dark tabular-nums">{summary.matchCount} trận</div>
            <div className="small text-primary fw-semibold mt-1 tabular-nums">
              {formatVND(summary.contributionPerPlayer)} / cầu thủ
            </div>
          </div>
        </div>

        <div className="col">
          <div className="modern-card kpi-card h-100 p-3">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="text-muted small fw-semibold">Cần đóng (Dự thu)</span>
              <span className="kpi-icon-box kpi-icon-indigo">
                <i className="bi bi-bullseye"></i>
              </span>
            </div>
            <div className="fs-4 fw-bold text-primary tabular-nums">{formatVND(summary.expectedTotal)}</div>
            <div className="small text-muted mt-1 tabular-nums">
              Sân {formatVND(summary.pitchFee)} + Nước {formatVND(summary.waterFee)}/người
            </div>
          </div>
        </div>

        <div className="col">
          <div className="modern-card kpi-card h-100 p-3">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="text-muted small fw-semibold">Đã đóng / Còn thiếu</span>
              <span className="kpi-icon-box kpi-icon-emerald">
                <i className="bi bi-cash-coin"></i>
              </span>
            </div>
            <div className="fs-4 fw-bold text-success tabular-nums">{formatVND(summary.actualTotal)}</div>
            <div className="small text-danger fw-semibold mt-1 tabular-nums">
              Còn thiếu: {formatVND(summary.missingAmount)}
            </div>
          </div>
        </div>

        <div className="col">
          <div className="modern-card kpi-card h-100 p-3">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="text-muted small fw-semibold">Chi tiêu / Số dư</span>
              <span className="kpi-icon-box kpi-icon-rose">
                <i className="bi bi-receipt-cutoff"></i>
              </span>
            </div>
            <div className="fs-4 fw-bold text-danger tabular-nums">{formatVND(summary.totalExpense)}</div>
            <div
              className={`small fw-semibold mt-1 tabular-nums ${summary.balance >= 0 ? 'text-success' : 'text-danger'
                }`}
            >
              Số dư: {formatVND(summary.balance)}
            </div>
          </div>
        </div>

        <div className="col">
          <div className="modern-card kpi-card h-100 p-3">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="text-muted small fw-semibold">Cầu thủ Active &amp; Quỹ</span>
              <span className="kpi-icon-box kpi-icon-amber">
                <i className="bi bi-people-fill"></i>
              </span>
            </div>
            <div className="fs-4 fw-bold text-dark tabular-nums">{summary.activePlayerCount} Active</div>
            <div className="d-flex flex-wrap gap-1 mt-2">
              <span className="pill-badge pill-emerald">{summary.paidCount} Đã đóng</span>
              <span className="pill-badge pill-rose">{summary.unpaidCount} Chưa đóng</span>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="row g-3 mb-4">
        <div className="col-lg-4">
          <div className="modern-card h-100 p-3 p-lg-4">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h6 className="mb-0 fw-bold text-dark">
                <i className="bi bi-pie-chart-fill me-2 text-success"></i>
                Tình hình đóng quỹ
              </h6>
              <span className="pill-badge pill-slate">{formatMonthLabel(selectedMonth)}</span>
            </div>
            <div className="d-flex align-items-center justify-content-center" style={{ height: 230 }}>
              {summary.paidCount + summary.unpaidCount > 0 ? (
                <Doughnut
                  data={doughnutData}
                  options={{
                    maintainAspectRatio: false,
                    cutout: '70%',
                    plugins: {
                      legend: {
                        position: 'bottom',
                        labels: { usePointStyle: true, padding: 16, font: { family: 'Plus Jakarta Sans', size: 12 } }
                      }
                    }
                  }}
                />
              ) : (
                <div className="text-muted small">Chưa có cầu thủ active trong tháng</div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="modern-card h-100 p-3 p-lg-4">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h6 className="mb-0 fw-bold text-dark">
                <i className="bi bi-graph-up-arrow me-2 text-primary"></i>
                Thống kê thu chi &amp; cầu thủ active theo tháng
              </h6>
            </div>
            <div style={{ height: 230 }}>
              {monthlyChartSummaries.length > 0 ? (
                <Chart
                  type="bar"
                  data={monthlyMixedChartData}
                  options={{
                    maintainAspectRatio: false,
                    interaction: { mode: 'index', intersect: false },
                    plugins: {
                      legend: {
                        position: 'bottom',
                        labels: { usePointStyle: true, padding: 16, font: { family: 'Plus Jakarta Sans', size: 12 } }
                      }
                    },
                    scales: {
                      x: {
                        grid: { display: false }
                      },
                      y: {
                        type: 'linear',
                        position: 'left',
                        beginAtZero: true,
                        grid: { color: 'rgba(148, 163, 184, 0.16)', tickBorderDash: [4, 4] },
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
      <div className="modern-card overflow-hidden">
        <div className="px-3 px-lg-4 py-3 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2 bg-white">
          <div className="d-flex align-items-center gap-2">
            <span className="kpi-icon-box kpi-icon-indigo" style={{ width: 34, height: 34, fontSize: '0.95rem' }}>
              <i className="bi bi-people-fill"></i>
            </span>
            <div>
              <h5 className="mb-0 fw-bold text-dark" style={{ fontSize: '1.05rem' }}>
                Danh sách cầu thủ
              </h5>
              <span className="text-muted small">
                Hiển thị {filteredAndSortedPlayers.length} / {players.length} cầu thủ
              </span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary btn-modern"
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
          <table className="table modern-table align-middle mb-0">
            <thead>
              <tr>
                <th className="ps-3 ps-lg-4" style={{ width: 52 }}>#</th>
                <th role="button" onClick={() => handleSort('name')}>
                  Tên cầu thủ {sortConfig.key === 'name' && (sortConfig.direction === 'asc' ? '▲' : '▼')}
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
                <th role="button" onClick={() => handleSort('joinMonth')}>
                  Tháng vào đội {sortConfig.key === 'joinMonth' && (sortConfig.direction === 'asc' ? '▲' : '▼')}
                </th>
                <th className="text-center pe-3 pe-lg-4">Thao tác</th>
              </tr>
              {/* Filter Row */}
              <tr className="filter-row">
                <th className="ps-3 ps-lg-4"></th>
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
                      style={{ maxWidth: 125 }}
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value)}
                    >
                      <option value="ALL">Tất cả</option>
                      <option value="Thành Viên">Thành Viên</option>
                      <option value="Ngoại Binh">Ngoại Binh</option>
                    </select>
                  </div>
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
                <th>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="YYYY-MM"
                    value={joinMonthFilter}
                    onChange={(e) => setJoinMonthFilter(e.target.value)}
                  />
                </th>
                <th className="pe-3 pe-lg-4"></th>
              </tr>
            </thead>
            <tbody>
              {filteredAndSortedPlayers.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center text-muted py-5">
                    <i className="bi bi-search fs-3 d-block mb-2 opacity-50"></i>
                    Không tìm thấy cầu thủ phù hợp.
                  </td>
                </tr>
              ) : (
                filteredAndSortedPlayers.map((player, index) => (
                  <tr key={player.id} className={!player.isActive ? 'row-inactive' : ''}>
                    <td className="ps-3 ps-lg-4 text-muted fw-medium tabular-nums">{index + 1}</td>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <span
                          className={`player-avatar ${player.type === 'Ngoại Binh' ? 'avatar-guest' : 'avatar-member'
                            }`}
                        >
                          {getInitials(player.name)}
                        </span>
                        <div>
                          <div className="fw-semibold text-dark">{player.name}</div>
                          <span
                            className={`pill-badge mt-1 ${player.type === 'Ngoại Binh' ? 'pill-amber' : 'pill-indigo'
                              }`}
                            style={{ fontSize: '0.68rem', padding: '0.12rem 0.5rem' }}
                          >
                            {player.type}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="text-center">
                      <span
                        className={`pill-badge ${player.isActivePrevMonth ? 'pill-emerald' : 'pill-slate'
                          }`}
                      >
                        {player.isActivePrevMonth ? 'Active' : 'Deactive'}
                      </span>
                    </td>
                    <td className="text-center">
                      <div className="form-check form-switch d-inline-flex justify-content-center m-0">
                        <input
                          type="checkbox"
                          className="form-check-input fs-5 m-0"
                          checked={player.isActive}
                          disabled={isReadOnly}
                          onChange={(e) => onTogglePlayerActive(player.id, e.target.checked)}
                          title="Bật/tắt trạng thái Active trong tháng"
                        />
                      </div>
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
                    <td className="text-end fw-bold text-dark tabular-nums">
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
                        <span className="pill-badge pill-slate tabular-nums">
                          {player.attendedMatches}/{player.totalMatches} trận
                        </span>
                      </div>
                    </td>
                    <td className="text-muted tabular-nums">{player.joinMonth}</td>
                    <td className="text-center pe-3 pe-lg-4">
                      {isReadOnly ? (
                        <span className="text-muted small">Chỉ xem</span>
                      ) : (
                        <div className="d-inline-flex gap-1">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary rounded-3"
                            onClick={() => onOpenQuickEditPlayer(player)}
                            title="Sửa nhanh tên, tiền đóng, type"
                          >
                            <i className="bi bi-pencil-square"></i>
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger rounded-3"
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
