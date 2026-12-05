export function formatVND(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0
  }).format(num);
}

export function formatMonthLabel(monthStr) {
  if (!monthStr || !monthStr.includes('-')) return monthStr || '';
  const [year, month] = monthStr.split('-');
  return `Tháng ${Number(month)}/${year}`;
}

export function getCurrentMonth() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getCurrentWeekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getPreviousMonth(monthStr) {
  if (!monthStr || !monthStr.includes('-')) return '';
  const [yStr, mStr] = monthStr.split('-');
  let y = Number(yStr);
  let m = Number(mStr) - 1;
  if (m === 0) {
    m = 12;
    y -= 1;
  }
  return `${y}-${String(m).padStart(2, '0')}`;
}

export function isPlayerActiveInMonth(player, month) {
  const entry = (player.activeHistory || []).find((item) => item.month === month);
  return entry ? Boolean(entry.active) : false;
}

export function getPlayerFundInMonth(player, month, defaultContribution = 0) {
  const entry = (player.fundHistory || []).find((item) => item.month === month);
  if (entry) {
    return {
      paid: Boolean(entry.paid),
      amount: entry.amount !== undefined && entry.amount !== null ? Number(entry.amount) : Number(defaultContribution || 0)
    };
  }
  return {
    paid: false,
    amount: Number(defaultContribution || 0)
  };
}

export function getPlayerAttendanceInMonth(player, month) {
  const entry = (player.attendanceHistory || []).find((item) => item.month === month);
  return entry || { month, attendedMatches: 0, totalMatches: 0 };
}

export function calculateExpectedTotal(pitchFee, waterFee, activePlayerCount, matchCount) {
  const pitch = Number(pitchFee) || 0;
  const water = Number(waterFee) || 0;
  const active = Number(activePlayerCount) || 0;
  const matches = Number(matchCount) || 0;
  return (pitch + water * active) * matches;
}

export function normalizeExpenses(expenses = [], matchCount = 0) {
  const count = Math.max(0, Number(matchCount) || 0);
  const result = [];
  for (let i = 0; i < count; i++) {
    const existing = expenses[i];
    result.push({
      matchIndex: i + 1,
      label: existing?.label || `Trận ${i + 1} (Tuần ${i + 1})`,
      amount: Number(existing?.amount || 0),
      note: existing?.note || ''
    });
  }
  return result;
}

export function computeMonthSummary(fund, players = []) {
  if (!fund) {
    return {
      hasFund: false,
      month: '',
      matchCount: 0,
      pitchFee: 0,
      waterFee: 0,
      activePlayerCount: 0,
      contributionPerPlayer: 0,
      expectedTotal: 0,
      actualTotal: 0,
      missingAmount: 0,
      paidCount: 0,
      unpaidCount: 0,
      totalExpense: 0,
      balance: 0,
      expenses: []
    };
  }

  const month = fund.month;
  const activePlayers = players.filter((p) => isPlayerActiveInMonth(p, month));
  const activePlayerCount = activePlayers.length > 0 ? activePlayers.length : Number(fund.activePlayerCount || 0);
  const contributionPerPlayer = Number(fund.contributionPerPlayer || 0);

  // Calculate paid/unpaid among active players, plus actual total collected from all paid players
  let paidCount = 0;
  let unpaidCount = 0;
  let actualTotal = 0;

  players.forEach((player) => {
    const isActive = isPlayerActiveInMonth(player, month);
    const fundInfo = getPlayerFundInMonth(player, month, contributionPerPlayer);
    if (fundInfo.paid) {
      actualTotal += Number(fundInfo.amount || contributionPerPlayer);
      if (isActive) paidCount += 1;
    } else if (isActive) {
      unpaidCount += 1;
    }
  });

  const expectedTotal = calculateExpectedTotal(
    fund.pitchFee,
    fund.waterFee,
    activePlayerCount,
    fund.matchCount
  );

  const expenses = normalizeExpenses(fund.expenses, fund.matchCount);
  const totalExpense = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const missingAmount = Math.max(0, expectedTotal - actualTotal);
  const balance = actualTotal - totalExpense;

  return {
    hasFund: true,
    month,
    matchCount: Number(fund.matchCount || 0),
    pitchFee: Number(fund.pitchFee || 0),
    waterFee: Number(fund.waterFee || 0),
    activePlayerCount,
    contributionPerPlayer,
    expectedTotal,
    actualTotal,
    missingAmount,
    paidCount,
    unpaidCount,
    totalExpense,
    balance,
    expenses
  };
}
