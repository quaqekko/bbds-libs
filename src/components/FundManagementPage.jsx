import React from 'react';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { computeMonthSummary, formatMonthLabel, formatVND } from '../utils/fundHelpers';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export default function FundManagementPage({
  selectedMonth,
  summary,
  funds,
  players,
  onOpenAddFund,
  onEditFund,
  onOpenUpdateExpensesForMonth,
  onDeleteFund,
  isReadOnly = false
}) {
  const sortedFunds = [...funds].sort((a, b) => b.month.localeCompare(a.month));
  const chronologicalFunds = [...funds].sort((a, b) => a.month.localeCompare(b.month));

  const monthSummaries = sortedFunds.map((f) => computeMonthSummary(f, players));
  const chartSummaries = chronologicalFunds.map((f) => computeMonthSummary(f, players));

  const barData = {
    labels: chartSummaries.map((s) => formatMonthLabel(s.month)),
    datasets: [
      {
        label: 'Dự thu',
        data: chartSummaries.map((s) => s.expectedTotal),
        backgroundColor: 'rgba(99, 102, 241, 0.8)',
        borderRadius: 6
      },
      {
        label: 'Thực thu',
        data: chartSummaries.map((s) => s.actualTotal),
        backgroundColor: 'rgba(16, 185, 129, 0.85)',
        borderRadius: 6
      },
      {
        label: 'Tổng chi',
        data: chartSummaries.map((s) => s.totalExpense),
        backgroundColor: 'rgba(244, 63, 94, 0.85)',
        borderRadius: 6
      },
      {
        label: 'Số dư',
        data: chartSummaries.map((s) => s.balance),
        backgroundColor: 'rgba(245, 158, 11, 0.85)',
        borderRadius: 6
      }
    ]
  };

  return (
    <div>
      {/* Layout trên cùng: Thông tin cơ bản của tháng đó + nút Thêm quỹ mới */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <div className="text-uppercase text-muted fw-bold" style={{ fontSize: '0.72rem', letterSpacing: '0.06em' }}>
            Tài chính câu lạc bộ
          </div>
          <h3 className="mb-1 fw-bold text-dark" style={{ letterSpacing: '-0.02em' }}>
            Quản lý thu chi quỹ
          </h3>
          <span className="text-muted small">
            Đang xem thông tin cơ bản: <strong className="text-dark">{formatMonthLabel(selectedMonth)}</strong>
          </span>
        </div>
        {!isReadOnly && (
          <button type="button" className="btn btn-indigo btn-modern" onClick={onOpenAddFund}>
            <i className="bi bi-plus-circle me-1"></i>
            Thêm Quỹ tháng mới
          </button>
        )}
      </div>

      {/* Top Month Overview Card */}
      <div className="modern-card p-3 p-lg-4 mb-4">
        <div className="row g-3 text-center">
          <div className="col-6 col-md-3 col-lg-2">
            <div className="text-muted small mb-1">Tháng</div>
            <div className="fw-bold fs-6 text-dark">{formatMonthLabel(selectedMonth)}</div>
          </div>
          <div className="col-6 col-md-3 col-lg-2">
            <div className="text-muted small mb-1">Số trận / Active</div>
            <div className="fw-bold fs-6 text-dark tabular-nums">
              {summary.matchCount} trận • {summary.activePlayerCount} người
            </div>
          </div>
          <div className="col-6 col-md-3 col-lg-2">
            <div className="text-muted small mb-1">Dự thu</div>
            <div className="fw-bold fs-6 text-primary tabular-nums">{formatVND(summary.expectedTotal)}</div>
          </div>
          <div className="col-6 col-md-3 col-lg-2">
            <div className="text-muted small mb-1">Thực thu</div>
            <div className="fw-bold fs-6 text-success tabular-nums">{formatVND(summary.actualTotal)}</div>
          </div>
          <div className="col-6 col-md-6 col-lg-2">
            <div className="text-muted small mb-1">Tổng chi</div>
            <div className="fw-bold fs-6 text-danger tabular-nums">{formatVND(summary.totalExpense)}</div>
          </div>
          <div className="col-6 col-md-6 col-lg-2">
            <div className="text-muted small mb-1">Số dư tháng</div>
            <div className={`fw-bold fs-6 tabular-nums ${summary.balance >= 0 ? 'text-success' : 'text-danger'}`}>
              {formatVND(summary.balance)}
            </div>
          </div>
        </div>
      </div>

      {/* Chart.js Thống kê thu chi theo tháng */}
      <div className="modern-card p-3 p-lg-4 mb-4">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <h6 className="mb-0 fw-bold text-dark">
            <i className="bi bi-bar-chart-fill me-2 text-primary"></i>
            Biểu đồ Thu - Chi - Số dư qua các tháng
          </h6>
        </div>
        <div style={{ height: 270 }}>
          {chartSummaries.length > 0 ? (
            <Bar
              data={barData}
              options={{
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: 'top',
                    labels: { usePointStyle: true, padding: 16, font: { family: 'Plus Jakarta Sans', size: 12 } }
                  }
                },
                scales: {
                  x: { grid: { display: false } },
                  y: {
                    grid: { color: 'rgba(148, 163, 184, 0.16)' },
                    ticks: {
                      callback: (val) => `${(Number(val) / 1000000).toFixed(1)}M`
                    }
                  }
                }
              }}
            />
          ) : (
            <div className="text-center text-muted py-5">Chưa có dữ liệu quỹ theo tháng</div>
          )}
        </div>
      </div>

      {/* Bảng thống kê các thu chi theo tháng */}
      <div className="modern-card overflow-hidden">
        <div className="px-3 px-lg-4 py-3 border-bottom bg-white d-flex align-items-center gap-2">
          <span className="kpi-icon-box kpi-icon-emerald" style={{ width: 34, height: 34, fontSize: '0.95rem' }}>
            <i className="bi bi-table"></i>
          </span>
          <h5 className="mb-0 fw-bold text-dark" style={{ fontSize: '1.05rem' }}>
            Bảng thống kê thu chi theo tháng
          </h5>
        </div>

        <div className="table-responsive">
          <table className="table modern-table align-middle mb-0">
            <thead>
              <tr>
                <th className="ps-3 ps-lg-4">Tháng</th>
                <th className="text-center">Số trận</th>
                <th className="text-center">Active</th>
                <th className="text-end">Đóng / người</th>
                <th className="text-end">Dự thu</th>
                <th className="text-end">Thực thu</th>
                <th className="text-end">Tổng chi</th>
                <th className="text-end">Số dư</th>
                <th className="text-center pe-3 pe-lg-4">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {monthSummaries.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center text-muted py-5">
                    Chưa có quỹ tháng nào. Nhấn &quot;Thêm Quỹ tháng mới&quot; để bắt đầu.
                  </td>
                </tr>
              ) : (
                monthSummaries.map((item) => {
                  const rawFund = funds.find((f) => f.month === item.month);
                  return (
                    <tr key={item.month} className={item.month === selectedMonth ? 'row-selected-month' : ''}>
                      <td className="ps-3 ps-lg-4 fw-bold text-dark">
                        {formatMonthLabel(item.month)}
                        {item.month === selectedMonth && (
                          <span className="pill-badge pill-emerald ms-2" style={{ fontSize: '0.68rem' }}>
                            Đang chọn
                          </span>
                        )}
                      </td>
                      <td className="text-center tabular-nums">{item.matchCount}</td>
                      <td className="text-center tabular-nums">{item.activePlayerCount}</td>
                      <td className="text-end tabular-nums">{formatVND(item.contributionPerPlayer)}</td>
                      <td className="text-end text-primary fw-semibold tabular-nums">{formatVND(item.expectedTotal)}</td>
                      <td className="text-end text-success fw-semibold tabular-nums">{formatVND(item.actualTotal)}</td>
                      <td className="text-end text-danger fw-semibold tabular-nums">{formatVND(item.totalExpense)}</td>
                      <td className={`text-end fw-bold tabular-nums ${item.balance >= 0 ? 'text-success' : 'text-danger'}`}>
                        {formatVND(item.balance)}
                      </td>
                      <td className="text-center pe-3 pe-lg-4">
                        {isReadOnly ? (
                          <span className="text-muted small">Chỉ xem</span>
                        ) : (
                          <div className="d-inline-flex gap-1">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary rounded-3"
                              onClick={() => onEditFund(rawFund)}
                              title="Sửa thông tin quỹ tháng"
                            >
                              <i className="bi bi-pencil me-1"></i>
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-amber-soft rounded-3 fw-semibold"
                              onClick={() => onOpenUpdateExpensesForMonth(rawFund)}
                              title="Thêm / cập nhật tiền chi theo tuần"
                            >
                              <i className="bi bi-cash-coin me-1"></i>
                              Thêm tiền chi
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger rounded-3"
                              onClick={() => {
                                if (window.confirm(`Bạn có chắc muốn xóa quỹ ${formatMonthLabel(item.month)}?`)) {
                                  onDeleteFund(item.month);
                                }
                              }}
                              title="Xóa quỹ tháng"
                            >
                              <i className="bi bi-trash"></i>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
