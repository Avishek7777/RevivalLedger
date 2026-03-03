// ./config.js

module.exports = {
  // Application settings
  TICKET_PRICE: 100,
  CURRENCY_SYMBOL: "Tk",
  REPORT_TITLE: "RevivalLedger Report",

  // File paths
  LEDGER_FILE: "ledger.json",
  REPORTS_DIR: "reports",
  LOGS_DIR: "logs",

  // Backup settings
  BACKUP_ENABLED: true,
  MAX_BACKUPS: 5,

  // Logging settings
  LOG_LEVEL: "info", // 'error', 'warn', 'info', 'debug'
  LOG_TO_FILE: true,
  LOG_TO_CONSOLE: true,

  // Validation settings
  MAX_NAME_LENGTH: 100,
  MAX_PHONE_LENGTH: 20,
  MIN_TICKETS: 0,
  MAX_TICKETS: 1000,

  // Transaction types
  TRANSACTION_TYPES: ["SALE", "DONATION_TICKET", "FUND_ADD", "FUND_USE", "REVERSAL"],

  // PDF report settings
  PDF: {
    MARGIN: 50,
    FONT_SIZE: {
      TITLE: 22,
      SUBTITLE: 9,
      HEADER: 8,
      BODY: 8,
      FOOTER: 7,
    },
    COLORS: {
      GOLD: "#c9a84c",
      GOLD_DIM: "#7a6330",
      SURFACE: "#f7f7f7",
      TEXT: "#1a1a1a",
      MUTED: "#666666",
      GREEN: "#4caf7d",
      RED: "#c0392b",
      WHITE: "#ffffff",
    },
  },
};
