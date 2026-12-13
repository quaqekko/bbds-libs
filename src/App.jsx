import React, { useEffect, useMemo, useState } from 'react';
import HomeDashboard from './components/HomeDashboard';
import FundManagementPage from './components/FundManagementPage';
import LoginScreen from './components/LoginScreen';
import AddFundModal from './components/modals/AddFundModal';
import UpdateExpensesModal from './components/modals/UpdateExpensesModal';
import AddPlayerModal from './components/modals/AddPlayerModal';
import ExportPlayersModal from './components/modals/ExportPlayersModal';
import QuickEditPlayerModal from './components/modals/QuickEditPlayerModal';
import GoogleSheetModal from './components/modals/GoogleSheetModal';
import {
  clearLocalData,
  clearStoredAuth,
  fetchFromGoogleSheet,
  getGoogleScriptUrl,
  getStoredAuth,
  hasSystemScriptUrl,
  loadLocalData,
  loginWithGoogleSheet,
  logoutFromGoogleSheet,
  resetLocalDemoData,
  saveLocalData,
  saveStoredAuth,
  setGoogleScriptUrl,
  syncAllToGoogleSheet
} from './services/sheetApi';
import { computeMonthSummary, getCurrentMonth, getCurrentWeekKey, normalizeExpenses } from './utils/fundHelpers';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());

  const [scriptUrl, setScriptUrlState] = useState(() => getGoogleScriptUrl());
  const isSystemManagedUrl = hasSystemScriptUrl();
  const isLocalDemoAllowed = !scriptUrl && import.meta.env.DEV;

  const initialData = useMemo(
    () => (isLocalDemoAllowed ? loadLocalData() : { players: [], funds: [] }),
    // Only evaluate once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const [players, setPlayers] = useState(initialData.players);
  const [funds, setFunds] = useState(initialData.funds);

  const [auth, setAuth] = useState(() => getStoredAuth());
  const [isAuthVerified, setIsAuthVerified] = useState(false);
  const [isVerifyingAuth, setIsVerifyingAuth] = useState(() => Boolean(getGoogleScriptUrl() && getStoredAuth()?.token));
  const [authError, setAuthError] = useState('');
  const [syncStatus, setSyncStatus] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);

  // Modals state
  const [showAddFundModal, setShowAddFundModal] = useState(false);
  const [editingFund, setEditingFund] = useState(null);
  const [expenseModalFund, setExpenseModalFund] = useState(null);
  const [showAddPlayerModal, setShowAddPlayerModal] = useState(false);
  const [showExportPlayersModal, setShowExportPlayersModal] = useState(false);
  const [quickEditPlayer, setQuickEditPlayer] = useState(null);
  const [showSheetModal, setShowSheetModal] = useState(false);

  // Verify token & load from Google Sheet on mount/login when scriptUrl & auth token are present
  useEffect(() => {
    if (!scriptUrl || !auth?.token) {
      setIsAuthVerified(false);
      setIsVerifyingAuth(false);
      return;
    }
    let cancelled = false;
    setIsVerifyingAuth(true);
    setIsSyncing(true);
    fetchFromGoogleSheet(scriptUrl, auth.token)
      .then((data) => {
        if (cancelled) return;
        setPlayers(data.players);
        setFunds(data.funds);
        if (data.user) {
          const updatedAuth = { ...auth, user: data.user };
          setAuth(updatedAuth);
          saveStoredAuth(updatedAuth);
        }
        setIsAuthVerified(true);
        setSyncStatus({ type: 'success', message: 'Đã đồng bộ dữ liệu từ Google Sheet.' });
      })
      .catch((err) => {
        if (cancelled) return;
        clearStoredAuth();
        clearLocalData();
        setAuth(null);
        setIsAuthVerified(false);
        setPlayers([]);
        setFunds([]);
        if (err.code === 'UNAUTHORIZED') {
          setAuthError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        } else {
          setAuthError(`Không thể xác thực phiên đăng nhập (${err.message}). Vui lòng đăng nhập lại.`);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsSyncing(false);
          setIsVerifyingAuth(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [scriptUrl, auth?.token]);

  const isReadOnly = Boolean(scriptUrl && auth?.user?.role !== 'admin');

  const recomputeFundsWithPlayers = (nextPlayers, targetFunds) => {
    return targetFunds.map((f) => {
      const sum = computeMonthSummary(f, nextPlayers);
      return {
        ...f,
        activePlayerCount: sum.activePlayerCount,
        expectedTotal: sum.expectedTotal,
        actualTotal: sum.actualTotal,
        totalExpense: sum.totalExpense,
        balance: sum.balance
      };
    });
  };

  const persistData = (nextPlayers, nextFunds) => {
    if (isReadOnly) return;
    const syncedFunds = recomputeFundsWithPlayers(nextPlayers, nextFunds);
    setPlayers(nextPlayers);
    setFunds(syncedFunds);
    if (!scriptUrl) {
      saveLocalData(nextPlayers, syncedFunds);
    }

    if (scriptUrl && auth?.token) {
      setIsSyncing(true);
      syncAllToGoogleSheet(scriptUrl, auth.token, nextPlayers, syncedFunds)
        .then(() => {
          setSyncStatus({ type: 'success', message: 'Đã tự động đồng bộ lên Google Sheet.' });
        })
        .catch((err) => {
          if (err.code === 'UNAUTHORIZED') {
            clearStoredAuth();
            clearLocalData();
            setAuth(null);
            setIsAuthVerified(false);
            setPlayers([]);
            setFunds([]);
            setAuthError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
            return;
          }
          setSyncStatus({ type: 'error', message: `Lỗi đồng bộ Google Sheet: ${err.message}` });
        })
        .finally(() => setIsSyncing(false));
    }
  };

  const handleLogin = async (username, password) => {
    setAuthError('');
    try {
      const res = await loginWithGoogleSheet(scriptUrl, username, password);
      const nextAuth = { token: res.token, user: res.user };
      setAuth(nextAuth);
      saveStoredAuth(nextAuth);
    } catch (err) {
      setAuthError(err.message || 'Đăng nhập thất bại.');
    }
  };

  const handleLogout = async () => {
    await logoutFromGoogleSheet(scriptUrl, auth?.token);
    clearStoredAuth();
    clearLocalData();
    setAuth(null);
    setIsAuthVerified(false);
    setPlayers([]);
    setFunds([]);
    setAuthError('');
  };

  const currentFund = useMemo(
    () => funds.find((f) => f.month === selectedMonth) || null,
    [funds, selectedMonth]
  );

  const currentSummary = useMemo(
    () => computeMonthSummary(currentFund, players),
    [currentFund, players]
  );

  // Player actions
  const handleTogglePlayerActive = (playerId, active) => {
    const nextPlayers = players.map((p) => {
      if (p.id !== playerId) return p;
      const history = [...(p.activeHistory || [])];
      const idx = history.findIndex((h) => h.month === selectedMonth);
      if (idx >= 0) {
        history[idx] = { ...history[idx], active };
      } else {
        history.push({ month: selectedMonth, active });
      }
      return { ...p, activeHistory: history };
    });
    persistData(nextPlayers, funds);
  };

  const handleTogglePlayerPaid = (playerId, paid) => {
    const defaultAmount = currentSummary.contributionPerPlayer || 0;
    const nextPlayers = players.map((p) => {
      if (p.id !== playerId) return p;
      const history = [...(p.fundHistory || [])];
      const idx = history.findIndex((h) => h.month === selectedMonth);
      if (idx >= 0) {
        history[idx] = {
          ...history[idx],
          paid,
          amount: history[idx].amount || defaultAmount
        };
      } else {
        history.push({ month: selectedMonth, paid, amount: defaultAmount });
      }
      return { ...p, fundHistory: history };
    });
    persistData(nextPlayers, funds);
  };

  const handleTogglePlayerAttendance = (playerId, checked) => {
    const weekKey = getCurrentWeekKey();
    const totalMatches = currentSummary.matchCount || 4;
    const nextPlayers = players.map((p) => {
      if (p.id !== playerId) return p;
      const history = [...(p.attendanceHistory || [])];
      const idx = history.findIndex((h) => h.month === selectedMonth);
      const existing = idx >= 0
        ? history[idx]
        : { month: selectedMonth, attendedMatches: 0, totalMatches, checkedWeeks: [] };

      const checkedWeeks = Array.isArray(existing.checkedWeeks) ? [...existing.checkedWeeks] : [];
      const alreadyChecked = checkedWeeks.includes(weekKey);
      let attendedMatches = Number(existing.attendedMatches || 0);

      if (checked && !alreadyChecked) {
        checkedWeeks.push(weekKey);
        attendedMatches += 1;
      } else if (!checked && alreadyChecked) {
        const wIdx = checkedWeeks.indexOf(weekKey);
        if (wIdx >= 0) checkedWeeks.splice(wIdx, 1);
        attendedMatches = Math.max(0, attendedMatches - 1);
      }

      const updatedEntry = {
        ...existing,
        month: selectedMonth,
        attendedMatches,
        totalMatches: existing.totalMatches || totalMatches,
        checkedWeeks
      };

      if (idx >= 0) {
        history[idx] = updatedEntry;
      } else {
        history.push(updatedEntry);
      }
      return { ...p, attendanceHistory: history };
    });
    persistData(nextPlayers, funds);
  };

  const handleAddPlayer = ({ name, type, joinMonth, activeNow }) => {
    const newPlayer = {
      id: `p-${Date.now()}`,
      name,
      type,
      joinMonth,
      activeHistory: [{ month: selectedMonth, active: activeNow }],
      fundHistory: [
        {
          month: selectedMonth,
          paid: false,
          amount: currentSummary.contributionPerPlayer || 0
        }
      ],
      attendanceHistory: [
        {
          month: selectedMonth,
          attendedMatches: 0,
          totalMatches: currentSummary.matchCount || 4
        }
      ]
    };
    persistData([...players, newPlayer], funds);
  };

  const handleQuickEditPlayer = (playerId, { name, type, amount, attendedMatches, totalMatches }) => {
    const nextPlayers = players.map((p) => {
      if (p.id !== playerId) return p;

      const fundHistory = [...(p.fundHistory || [])];
      const fIdx = fundHistory.findIndex((h) => h.month === selectedMonth);
      if (fIdx >= 0) {
        fundHistory[fIdx] = { ...fundHistory[fIdx], amount };
      } else {
        fundHistory.push({ month: selectedMonth, paid: false, amount });
      }

      const attendanceHistory = [...(p.attendanceHistory || [])];
      const aIdx = attendanceHistory.findIndex((h) => h.month === selectedMonth);
      if (aIdx >= 0) {
        attendanceHistory[aIdx] = {
          ...attendanceHistory[aIdx],
          month: selectedMonth,
          attendedMatches,
          totalMatches
        };
      } else {
        attendanceHistory.push({ month: selectedMonth, attendedMatches, totalMatches, checkedWeeks: [] });
      }

      return { ...p, name, type, fundHistory, attendanceHistory };
    });
    persistData(nextPlayers, funds);
  };

  const handleDeletePlayer = (playerId) => {
    const nextPlayers = players.filter((p) => p.id !== playerId);
    persistData(nextPlayers, funds);
  };

  // Fund actions
  const handleSaveFund = (fundPayload) => {
    const normalizedExpenses = normalizeExpenses(fundPayload.expenses, fundPayload.matchCount);
    const totalExpense = normalizedExpenses.reduce((s, item) => s + Number(item.amount || 0), 0);
    const newFund = {
      ...fundPayload,
      expenses: normalizedExpenses,
      totalExpense,
      balance: Number(fundPayload.actualTotal || 0) - totalExpense
    };

    const exists = funds.some((f) => f.month === newFund.month);
    const nextFunds = exists
      ? funds.map((f) => (f.month === newFund.month ? newFund : f))
      : [...funds, newFund];

    // Also update unpaid players' default fund amount for that month if not yet set
    const nextPlayers = players.map((p) => {
      const history = [...(p.fundHistory || [])];
      const idx = history.findIndex((h) => h.month === newFund.month);
      if (idx < 0) {
        history.push({ month: newFund.month, paid: false, amount: newFund.contributionPerPlayer });
      } else if (!history[idx].paid) {
        history[idx] = { ...history[idx], amount: newFund.contributionPerPlayer };
      }
      return { ...p, fundHistory: history };
    });

    setSelectedMonth(newFund.month);
    persistData(nextPlayers, nextFunds);
  };

  const handleSaveExpenses = (month, expenses) => {
    const nextFunds = funds.map((f) => {
      if (f.month !== month) return f;
      const sum = computeMonthSummary({ ...f, expenses }, players);
      return {
        ...f,
        expenses,
        totalExpense: sum.totalExpense,
        actualTotal: sum.actualTotal,
        balance: sum.balance
      };
    });
    persistData(players, nextFunds);
  };

  const handleDeleteFund = (month) => {
    const nextFunds = funds.filter((f) => f.month !== month);
    persistData(players, nextFunds);
  };

  // Google Sheet Modal handlers
  const handleSaveSheetUrl = (url) => {
    const cleanUrl = url.trim();
    setGoogleScriptUrl(cleanUrl);
    setScriptUrlState(cleanUrl);
    if (!cleanUrl) {
      clearStoredAuth();
      setAuth(null);
    }
    setSyncStatus({
      type: 'success',
      message: cleanUrl
        ? 'Đã lưu URL Google Apps Script. Vui lòng đăng nhập để đồng bộ.'
        : 'Đã chuyển về chế độ lưu trữ cục bộ (Local Demo Mode).'
    });
  };

  const handlePullFromSheet = async (url) => {
    if (!auth?.token) return;
    setIsSyncing(true);
    try {
      const data = await fetchFromGoogleSheet(url, auth.token);
      setPlayers(data.players);
      setFunds(data.funds);
      setSyncStatus({
        type: 'success',
        message: `Đã tải ${data.players.length} cầu thủ và ${data.funds.length} quỹ tháng từ Google Sheet.`
      });
    } catch (err) {
      if (err.code === 'UNAUTHORIZED') {
        clearStoredAuth();
        clearLocalData();
        setAuth(null);
        setIsAuthVerified(false);
        setPlayers([]);
        setFunds([]);
        setShowSheetModal(false);
        setAuthError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        return;
      }
      setSyncStatus({ type: 'error', message: `Lỗi tải dữ liệu: ${err.message}` });
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePushToSheet = async (url) => {
    if (!auth?.token) return;
    setIsSyncing(true);
    try {
      await syncAllToGoogleSheet(url, auth.token, players, funds);
      setSyncStatus({ type: 'success', message: 'Đã đồng bộ toàn bộ dữ liệu lên Google Sheet thành công!' });
    } catch (err) {
      if (err.code === 'UNAUTHORIZED') {
        clearStoredAuth();
        clearLocalData();
        setAuth(null);
        setIsAuthVerified(false);
        setPlayers([]);
        setFunds([]);
        setShowSheetModal(false);
        setAuthError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        return;
      }
      setSyncStatus({ type: 'error', message: `Lỗi đồng bộ: ${err.message}` });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleResetDemo = () => {
    const demo = resetLocalDemoData();
    setPlayers(demo.players);
    setFunds(demo.funds);
    setSelectedMonth('2026-12');
    setSyncStatus({ type: 'success', message: 'Đã khôi phục dữ liệu mẫu mặc định.' });
  };

  // Block unconfigured production builds from falling back to unauthenticated demo mode
  if (!scriptUrl && !isLocalDemoAllowed) {
    return <LoginScreen isUnconfigured />;
  }

  // Require verified login when Google Sheet URL is configured
  if (scriptUrl && (!auth?.token || !isAuthVerified)) {
    return (
      <LoginScreen
        onLogin={handleLogin}
        errorMessage={authError}
        isVerifying={Boolean(auth?.token && isVerifyingAuth)}
      />
    );
  }

  return (
    <div className="min-vh-100 d-flex flex-column">
      {/* Top Navbar */}
      <nav className="navbar navbar-expand-lg navbar-dark modern-navbar sticky-top">
        <div className="container-fluid px-3 px-lg-4">
          <span className="navbar-brand fw-bold d-flex align-items-center gap-2 mb-0">
            <span className="brand-logo-badge">
              <i className="bi bi-trophy-fill"></i>
            </span>
            <span className="d-flex flex-column lh-sm">
              <span style={{ fontSize: '1.02rem', letterSpacing: '-0.01em' }}>BBDS FC Club Manager</span>
              <span className="text-white-50 fw-normal" style={{ fontSize: '0.68rem' }}>
                Quản lý đội bóng &amp; quỹ CLB
              </span>
            </span>
          </span>

          <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
            <ul className="nav nav-segmented me-1">
              <li className="nav-item">
                <button
                  type="button"
                  className={`nav-link border-0 ${activeTab === 'home' ? 'active' : ''}`}
                  onClick={() => setActiveTab('home')}
                >
                  <i className="bi bi-grid-1x2-fill me-1"></i>
                  Trang chủ
                </button>
              </li>
              <li className="nav-item">
                <button
                  type="button"
                  className={`nav-link border-0 ${activeTab === 'funds' ? 'active' : ''}`}
                  onClick={() => setActiveTab('funds')}
                >
                  <i className="bi bi-wallet2 me-1"></i>
                  Quản lý thu chi quỹ
                </button>
              </li>
            </ul>

            <div className="d-flex align-items-center month-picker-pill">
              <i className="bi bi-calendar3 text-white-50 me-2 small"></i>
              <span className="text-white-50 small me-2 fw-medium">Tháng:</span>
              <input
                type="month"
                className="form-control form-control-sm border-0 p-0 fw-semibold"
                style={{ width: 132 }}
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
              />
            </div>

            {(!scriptUrl || !isReadOnly) && (
              <button
                type="button"
                className={`btn btn-sm btn-modern ${scriptUrl ? 'btn-emerald' : 'btn-outline-light border-opacity-25'
                  }`}
                onClick={() => setShowSheetModal(true)}
              >
                <i className="bi bi-file-earmark-spreadsheet me-1"></i>
                {isSyncing ? 'Đang đồng bộ...' : scriptUrl ? 'Google Sheet: Đã kết nối' : 'Kết nối Google Sheet'}
              </button>
            )}

            {scriptUrl && auth?.user && (
              <div className="d-flex align-items-center gap-2 ps-1">
                <span
                  className={`pill-badge ${auth.user.role === 'admin'
                      ? 'bg-warning bg-opacity-25 text-warning border border-warning border-opacity-25'
                      : 'bg-info bg-opacity-25 text-info border border-info border-opacity-25'
                    }`}
                >
                  <i className="bi bi-person-badge"></i>
                  {auth.user.username} ({auth.user.role === 'admin' ? 'Admin' : 'Chỉ xem'})
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger rounded-3"
                  onClick={handleLogout}
                  title="Đăng xuất"
                >
                  <i className="bi bi-box-arrow-right"></i>
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="container-fluid px-3 px-lg-4 py-4 flex-grow-1" style={{ maxWidth: 1440 }}>
        {activeTab === 'home' ? (
          <HomeDashboard
            selectedMonth={selectedMonth}
            summary={currentSummary}
            funds={funds}
            players={players}
            onOpenAddFund={() => {
              setEditingFund(null);
              setShowAddFundModal(true);
            }}
            onOpenUpdateExpenses={() => setExpenseModalFund(currentFund)}
            onOpenAddPlayer={() => setShowAddPlayerModal(true)}
            onOpenExportPlayers={() => setShowExportPlayersModal(true)}
            onTogglePlayerActive={handleTogglePlayerActive}
            onTogglePlayerPaid={handleTogglePlayerPaid}
            onTogglePlayerAttendance={handleTogglePlayerAttendance}
            onOpenQuickEditPlayer={(player) => setQuickEditPlayer(player)}
            onDeletePlayer={handleDeletePlayer}
            isReadOnly={isReadOnly}
          />
        ) : (
          <FundManagementPage
            selectedMonth={selectedMonth}
            summary={currentSummary}
            funds={funds}
            players={players}
            onOpenAddFund={() => {
              setEditingFund(null);
              setShowAddFundModal(true);
            }}
            onEditFund={(fund) => {
              setEditingFund(fund);
              setShowAddFundModal(true);
            }}
            onOpenUpdateExpensesForMonth={(fund) => setExpenseModalFund(fund)}
            onDeleteFund={handleDeleteFund}
            isReadOnly={isReadOnly}
          />
        )}
      </main>

      {/* Modals */}
      <AddFundModal
        show={showAddFundModal}
        onClose={() => {
          setShowAddFundModal(false);
          setEditingFund(null);
        }}
        onSave={handleSaveFund}
        selectedMonth={selectedMonth}
        existingFund={editingFund}
        players={players}
      />

      <UpdateExpensesModal
        show={Boolean(expenseModalFund)}
        onClose={() => setExpenseModalFund(null)}
        onSaveExpenses={handleSaveExpenses}
        fund={expenseModalFund}
        players={players}
      />

      <AddPlayerModal
        show={showAddPlayerModal}
        onClose={() => setShowAddPlayerModal(false)}
        onAdd={handleAddPlayer}
        selectedMonth={selectedMonth}
      />

      <ExportPlayersModal
        show={showExportPlayersModal}
        onClose={() => setShowExportPlayersModal(false)}
        players={players}
        selectedMonth={selectedMonth}
        summary={currentSummary}
      />

      <QuickEditPlayerModal
        show={Boolean(quickEditPlayer)}
        onClose={() => setQuickEditPlayer(null)}
        onSave={handleQuickEditPlayer}
        player={quickEditPlayer}
        selectedMonth={selectedMonth}
        defaultContribution={currentSummary.contributionPerPlayer}
        totalMatches={currentSummary.matchCount}
      />

      <GoogleSheetModal
        show={showSheetModal}
        onClose={() => setShowSheetModal(false)}
        onSaveUrl={handleSaveSheetUrl}
        onPullFromSheet={handlePullFromSheet}
        onPushToSheet={handlePushToSheet}
        onResetDemo={handleResetDemo}
        syncStatus={syncStatus}
        isAuthenticated={Boolean(auth?.token)}
        isAdmin={!isReadOnly}
        isSystemManagedUrl={isSystemManagedUrl}
      />
    </div>
  );
}
