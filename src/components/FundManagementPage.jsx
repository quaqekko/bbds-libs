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
        backgroundColor: 'rgba(13, 110, 253, 0.75)',
        borderRadius: 4
      },
      {
        label: 'Thực thu',
        data: chartSummaries.map((s) => s.actualTotal),
        backgroundColor: 'rgba(25, 135, 84, 0.85)',
        borderRadius: 4
      },
      {
        label: 'Tổng chi',
        data: chartSummaries.map((s) => s.totalExpense),
        backgroundColor: 'rgba(220, 53, 69, 0.8)',
        borderRadius: 4
      },
      {
        label: 'Số dư',
        data: chartSummaries.map((s) => s.balance),
        backgroundColor: 'rgba(255, 193, 7, 0.85)',
        borderRadius: 4
      }
    ]
  };

  return (
    <div>
      {/* Layout trên cùng: Thông tin cơ bản của tháng đó + nút Thêm quỹ mới */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div>
          <h4 className="mb-0 fw-bold">Quản lý thu chi quỹ</h4>
          <span className="text-muted small">
            Đang xem thông tin cơ bản: <strong>{formatMonthLabel(selectedMonth)}</strong>
          </span>
        </div>
        {!isReadOnly && (
          <button type="button" className="btn btn-primary" onClick={onOpenAddFund}>
            <i className="bi bi-plus-circle me-1"></i>
            Thêm Quỹ tháng mới
          </button>
        )}
      </div>

      {/* Top Month Overview Card */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-3 text-center">
            <div className="col-6 col-md-3 col-lg-2">
              <div className="text-muted small">Tháng</div>
              <div className="fw-bold fs-6">{formatMonthLabel(selectedMonth)}</div>
            </div>
            <div className="col-6 col-md-3 col-lg-2">
              <div className="text-muted small">Số trận / Active</div>
              <div className="fw-bold fs-6">
                {summary.matchCount} trận • {summary.activePlayerCount} người
              </div>
            </div>
            <div className="col-6 col-md-3 col-lg-2">
              <div className="text-muted small">Dự thu</div>
              <div className="fw-bold fs-6 text-primary">{formatVND(summary.expectedTotal)}</div>
            </div>
            <div className="col-6 col-md-3 col-lg-2">
              <div className="text-muted small">Thực thu</div>
              <div className="fw-bold fs-6 text-success">{formatVND(summary.actualTotal)}</div>
            </div>
            <div className="col-6 col-md-6 col-lg-2">
              <div className="text-muted small">Tổng chi</div>
              <div className="fw-bold fs-6 text-danger">{formatVND(summary.totalExpense)}</div>
            </div>
            <div className="col-6 col-md-6 col-lg-2">
              <div className="text-muted small">Số dư tháng</div>
              <div className={`fw-bold fs-6 ${summary.balance >= 0 ? 'text-success' : 'text-danger'}`}>
                {formatVND(summary.balance)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Chart.js Thống kê thu chi theo tháng */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-header bg-white fw-semibold pt-3 border-bottom-0">
          <i className="bi bi-bar-chart-fill me-2 text-primary"></i>
          Biểu đồ Thu - Chi - Số dư qua các tháng
        </div>
        <div className="card-body" style={{ height: 280 }}>
          {chartSummaries.length > 0 ? (
            <Bar
              data={barData}
              options={{
                maintainAspectRatio: false,
                plugins: { legend: { position: 'top' } },
                scales: {
                  y: {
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
      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white py-3">
          <h5 className="mb-0 fw-bold">
            <i className="bi bi-table me-2 text-primary"></i>
            Bảng thống kê thu chi theo tháng
          </h5>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Tháng</th>
                <th className="text-center">Số trận</th>
                <th className="text-center">Active</th>
                <th className="text-end">Đóng / người</th>
                <th className="text-end">Dự thu</th>
                <th className="text-end">Thực thu</th>
                <th className="text-end">Tổng chi</th>
                <th className="text-end">Số dư</th>
                <th className="text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {monthSummaries.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center text-muted py-4">
                    Chưa có quỹ tháng nào. Nhấn &quot;Thêm Quỹ tháng mới&quot; để bắt đầu.
                  </td>
                </tr>
              ) : (
                monthSummaries.map((item) => {
                  const rawFund = funds.find((f) => f.month === item.month);
                  return (
                    <tr key={item.month} className={item.month === selectedMonth ? 'table-primary bg-opacity-10' : ''}>
                      <td className="fw-bold">{formatMonthLabel(item.month)}</td>
                      <td className="text-center">{item.matchCount}</td>
                      <td className="text-center">{item.activePlayerCount}</td>
                      <td className="text-end">{formatVND(item.contributionPerPlayer)}</td>
                      <td className="text-end text-primary fw-semibold">{formatVND(item.expectedTotal)}</td>
                      <td className="text-end text-success fw-semibold">{formatVND(item.actualTotal)}</td>
                      <td className="text-end text-danger fw-semibold">{formatVND(item.totalExpense)}</td>
                      <td className={`text-end fw-bold ${item.balance >= 0 ? 'text-success' : 'text-danger'}`}>
                        {formatVND(item.balance)}
                      </td>
                      <td className="text-center">
                        {isReadOnly ? (
                          <span className="text-muted small">Chỉ xem</span>
                        ) : (
                          <div className="btn-group btn-group-sm">
                            <button
                              type="button"
                              className="btn btn-outline-primary"
                              onClick={() => onEditFund(rawFund)}
                              title="Sửa thông tin quỹ tháng"
                            >
                              <i className="bi bi-pencil me-1"></i>
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-warning text-dark"
                              onClick={() => onOpenUpdateExpensesForMonth(rawFund)}
                              title="Thêm / cập nhật tiền chi theo tuần"
                            >
                              <i className="bi bi-cash-coin me-1"></i>
                              Thêm tiền chi
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger"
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
