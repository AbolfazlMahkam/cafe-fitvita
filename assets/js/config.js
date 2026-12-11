/**
 * FITVITA frontend configuration.
 *
 * Set GOOGLE_APPS_SCRIPT_URL after deploying the Apps Script web app.
 * Leave it empty to keep using local demo data.
 *
 * Example:
 *   window.FITVITA_CONFIG.GOOGLE_APPS_SCRIPT_URL = "https://script.google.com/macros/s/XXXX/exec";
 */
window.FITVITA_CONFIG = Object.assign(
  {
    GOOGLE_APPS_SCRIPT_URL: "",
    REQUEST_TIMEOUT_MS: 12000
  },
  window.FITVITA_CONFIG || {}
);
