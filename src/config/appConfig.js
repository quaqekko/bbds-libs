/**
 * Cấu hình URL Google Apps Script Web App cho hệ thống.
 *
 * Khi publish ra bên ngoài:
 * 1. Dán trực tiếp URL Web App (https://script.google.com/macros/s/.../exec) vào
 *    DEFAULT_GOOGLE_SCRIPT_URL bên dưới, HOẶC
 * 2. Cấu hình biến môi trường VITE_GOOGLE_SCRIPT_URL trên GitHub Repository Variables.
 */
export const DEFAULT_GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzIq9Q_onqeqV6ytH57D6ww1XQHZsz-o8X8yxeeYfrHWJiiRzQdv1-ULFQOXbq6DneO/exec';

export function getSystemGoogleScriptUrl() {
  const envUrl = (import.meta.env.VITE_GOOGLE_SCRIPT_URL || '').trim();
  const defaultUrl = (DEFAULT_GOOGLE_SCRIPT_URL || '').trim();
  return envUrl || defaultUrl;
}
