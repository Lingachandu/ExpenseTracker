/**
 * Utility functions for formatting, sanitization, and ID generation.
 * @namespace Utils
 */
window.Utils = {
  /**
   * Generates a unique, high-entropy ID using the Web Crypto API.
   * @returns {string} A 10-character base64-like string.
   */
  generateId: () => {
    return btoa(Uint32Array.from([window.crypto.getRandomValues(new Uint32Array(1))[0]]).buffer)
      .replace(/[+/=]/g, "")
      .slice(0, 10);
  },

  /**
   * Formats a numeric amount as a currency string.
   * @param {number} amount - The numeric value to format.
   * @param {string} [symbol='₹'] - The currency symbol to use (overrides the locale default).
   * @returns {string} The formatted currency string.
   */
  formatCurrency: (amount, symbol = '₹') => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      currencyDisplay: 'narrowSymbol',
    }).format(amount).replace('₹', symbol);
  },

  /**
   * Formats a Date object to a YYYY-MM-DD string for HTML date inputs.
   * @param {Date|string} date - The date to format.
   * @returns {string} The formatted date string (e.g., '2026-02-23').
   */
  formatDateInput: (date) => {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();

    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;

    return [year, month, day].join('-');
  },

  /**
   * Sanitizes a string for safe output into the DOM.
   * @param {string} str - The raw string to sanitize.
   * @returns {string} The sanitized HTML string.
   */
  sanitize: (str) => {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  },

  /**
   * Creates a deep-cloned copy of a JSON-serializable object.
   * @param {Object} obj - The object to clone.
   * @returns {Object} A fresh clone of the object.
   */
  clone: (obj) => JSON.parse(JSON.stringify(obj)),

  /**
   * Calculates the start and end of a month based on a YYYY-MM date string.
   * @param {string} dateStr - The date string in 'YYYY-MM' format.
   * @returns {{start: Date, end: Date}} The bounds of the month.
   */
  getMonthBounds: (dateStr) => {
    const [year, month] = dateStr.split('-').map(Number);
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59, 999);
    return { start, end };
  }
};
