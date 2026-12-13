import { INITIAL_FUNDS, INITIAL_PLAYERS } from './mockData';
import { getSystemGoogleScriptUrl } from '../config/appConfig';

const STORAGE_KEYS = {
  PLAYERS: 'fc_club_players_v1',
  FUNDS: 'fc_club_funds_v1',
  SCRIPT_URL: 'fc_club_google_script_url_v1',
  AUTH: 'fc_club_auth_v1'
};

export function hasSystemScriptUrl() {
  return Boolean(getSystemGoogleScriptUrl());
}

export function getGoogleScriptUrl() {
  const systemUrl = getSystemGoogleScriptUrl();
  if (systemUrl) return systemUrl;
  if (import.meta.env.DEV) {
    return (localStorage.getItem(STORAGE_KEYS.SCRIPT_URL) || '').trim();
  }
  return '';
}

export function setGoogleScriptUrl(url) {
  if (hasSystemScriptUrl()) return;
  if (!url) {
    localStorage.removeItem(STORAGE_KEYS.SCRIPT_URL);
  } else {
    localStorage.setItem(STORAGE_KEYS.SCRIPT_URL, url.trim());
  }
}

export function getStoredAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.AUTH);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveStoredAuth(auth) {
  if (!auth) {
    localStorage.removeItem(STORAGE_KEYS.AUTH);
  } else {
    localStorage.setItem(STORAGE_KEYS.AUTH, JSON.stringify(auth));
  }
}

export function clearStoredAuth() {
  localStorage.removeItem(STORAGE_KEYS.AUTH);
}

export function clearLocalData() {
  localStorage.removeItem(STORAGE_KEYS.PLAYERS);
  localStorage.removeItem(STORAGE_KEYS.FUNDS);
}

export function loadLocalData() {
  try {
    const rawPlayers = localStorage.getItem(STORAGE_KEYS.PLAYERS);
    const rawFunds = localStorage.getItem(STORAGE_KEYS.FUNDS);
    const players = rawPlayers ? JSON.parse(rawPlayers) : INITIAL_PLAYERS;
    const funds = rawFunds ? JSON.parse(rawFunds) : INITIAL_FUNDS;

    if (!rawPlayers) localStorage.setItem(STORAGE_KEYS.PLAYERS, JSON.stringify(players));
    if (!rawFunds) localStorage.setItem(STORAGE_KEYS.FUNDS, JSON.stringify(funds));

    return { players, funds };
  } catch {
    return { players: INITIAL_PLAYERS, funds: INITIAL_FUNDS };
  }
}

export function saveLocalData(players, funds) {
  localStorage.setItem(STORAGE_KEYS.PLAYERS, JSON.stringify(players));
  localStorage.setItem(STORAGE_KEYS.FUNDS, JSON.stringify(funds));
}

export function resetLocalDemoData() {
  localStorage.setItem(STORAGE_KEYS.PLAYERS, JSON.stringify(INITIAL_PLAYERS));
  localStorage.setItem(STORAGE_KEYS.FUNDS, JSON.stringify(INITIAL_FUNDS));
  return { players: INITIAL_PLAYERS, funds: INITIAL_FUNDS };
}

async function postToScript(scriptUrl, payload) {
  const res = await fetch(scriptUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8'
    },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = await res.json();
  if (!data.ok) {
    const err = new Error(data.error || 'Yêu cầu thất bại');
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function loginWithGoogleSheet(scriptUrl, username, password) {
  return postToScript(scriptUrl, {
    action: 'login',
    username,
    password
  });
}

export async function logoutFromGoogleSheet(scriptUrl, token) {
  if (!scriptUrl || !token) return;
  try {
    await postToScript(scriptUrl, { action: 'logout', token });
  } catch {
    // Ignore network errors on logout
  }
}

function normalizeMonthStr(val) {
  if (!val) return '';
  const str = String(val).trim();
  if (/^\d{4}-\d{2}/.test(str)) return str.slice(0, 7);
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }
  return str;
}

export async function fetchFromGoogleSheet(scriptUrl, token) {
  const data = await postToScript(scriptUrl, {
    action: 'getAll',
    token
  });
  const players = Array.isArray(data.players)
    ? data.players.map((p) => ({ ...p, joinMonth: normalizeMonthStr(p.joinMonth) }))
    : [];
  const funds = Array.isArray(data.funds)
    ? data.funds.map((f) => ({ ...f, month: normalizeMonthStr(f.month) }))
    : [];
  return {
    user: data.user,
    players,
    funds
  };
}

export async function syncAllToGoogleSheet(scriptUrl, token, players, funds) {
  return postToScript(scriptUrl, {
    action: 'syncAll',
    token,
    players,
    funds
  });
}
