// ./main.js

const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const config = require("./config");
const logger = require("./utils/logger");
const LedgerRepository = require("./repositories/ledgerRepository");
const TransactionService = require("./services/transactionService");
const SessionService = require("./services/sessionService");
const ReportService = require("./services/reportService");

// ─── Paths ────────────────────────────────────────────────────────────────────

// Use userData directory for production builds to ensure write access
const userDataPath = app.getPath('userData');
const ledgerPath = path.join(userDataPath, "data", config.LEDGER_FILE);
const reportsDir = path.join(userDataPath, config.REPORTS_DIR);
const logsDir = path.join(userDataPath, config.LOGS_DIR);
const backupsDir = path.join(userDataPath, "data", "backups");

// Ensure directories exist
const fs = require('fs');

function ensureDirectoryExists(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

// Initialize directories on app ready
function initializeDirectories() {
  ensureDirectoryExists(path.join(userDataPath, "data"));
  ensureDirectoryExists(backupsDir);
  ensureDirectoryExists(reportsDir);
  ensureDirectoryExists(logsDir);
}

// ─── Initialize Services ───────────────────────────────────────────────────────

const ledgerRepository = new LedgerRepository(ledgerPath);
const transactionService = new TransactionService(ledgerRepository);
const sessionService = new SessionService(ledgerRepository);
const reportService = new ReportService(reportsDir);

// ─── IPC Handlers ─────────────────────────────────────────────────────────────

ipcMain.handle("add-transaction", async (e, txn) => {
  try {
    return await transactionService.addTransaction(txn);
  } catch (error) {
    logger.error("IPC: add-transaction failed", { error: error.message });
    throw error;
  }
});

ipcMain.handle("get-ledger", async () => {
  try {
    return await transactionService.getLedger();
  } catch (error) {
    logger.error("IPC: get-ledger failed", { error: error.message });
    throw error;
  }
});

ipcMain.handle("get-summary", async () => {
  try {
    return await transactionService.getSummary();
  } catch (error) {
    logger.error("IPC: get-summary failed", { error: error.message });
    throw error;
  }
});

ipcMain.handle("start-session", async (e, cashierName) => {
  try {
    return await sessionService.startSession(cashierName);
  } catch (error) {
    logger.error("IPC: start-session failed", { error: error.message });
    throw error;
  }
});

ipcMain.handle("get-cashier", async () => {
  try {
    return await sessionService.getCashier();
  } catch (error) {
    logger.error("IPC: get-cashier failed", { error: error.message });
    throw error;
  }
});

ipcMain.handle("reverse-transaction", async (e, targetID) => {
  try {
    return await transactionService.reverseTransaction(targetID);
  } catch (error) {
    logger.error("IPC: reverse-transaction failed", { error: error.message });
    throw error;
  }
});

ipcMain.handle("export-report", async () => {
  try {
    const ledger = await transactionService.getLedger();
    const filePath = await reportService.generateReport(ledger);
    return filePath;
  } catch (error) {
    logger.error("IPC: export-report failed", { error: error.message });
    throw new Error("Failed to generate report: " + error.message);
  }
});

// ─── Window ───────────────────────────────────────────────────────────────────

function createWindow() {
  const win = new BrowserWindow({
    width: 1100,
    height: 750,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
    },
    icon: path.join(__dirname, "assets", "icon.png"),
  });

  win.loadFile("renderer/index.html");
}

app.whenReady().then(() => {
  initializeDirectories();
  logger.setLogDirectory(logsDir);
  logger.info("Application started");
  logger.info(`User data directory: ${userDataPath}`);
  createWindow();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  logger.info("Application shutting down");
});