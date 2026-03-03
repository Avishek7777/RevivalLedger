// ./utils/logger.js

const fs = require("fs");
const path = require("path");
const config = require("../config");

class Logger {
  constructor(customLogDir = null) {
    this.logLevel = config.LOG_LEVEL;
    this.logDir = customLogDir || path.join(__dirname, "..", config.LOGS_DIR);
    this.ensureLogDirectory();
  }

  ensureLogDirectory() {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  setLogDirectory(logDir) {
    this.logDir = logDir;
    this.ensureLogDirectory();
  }

  getLogFilePath(type) {
    const date = new Date().toISOString().split("T")[0];
    return path.join(this.logDir, `${type}-${date}.log`);
  }

  formatMessage(level, message, meta = {}) {
    const timestamp = new Date().toISOString();
    const metaStr = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : "";
    return `[${timestamp}] [${level}] ${message}${metaStr}`;
  }

  shouldLog(level) {
    const levels = { error: 0, warn: 1, info: 2, debug: 3 };
    return levels[level] <= levels[this.logLevel];
  }

  writeToFile(type, message) {
    if (!config.LOG_TO_FILE) return;

    const filePath = this.getLogFilePath(type);
    fs.appendFileSync(filePath, message + "\n", "utf-8");
  }

  writeToConsole(level, message) {
    if (!config.LOG_TO_CONSOLE) return;

    const colors = {
      error: "\x1b[31m", // red
      warn: "\x1b[33m", // yellow
      info: "\x1b[36m", // cyan
      debug: "\x1b[90m", // gray
    };
    const reset = "\x1b[0m";

    console.log(`${colors[level]}${message}${reset}`);
  }

  error(message, meta = {}) {
    if (!this.shouldLog("error")) return;

    const formatted = this.formatMessage("ERROR", message, meta);
    this.writeToFile("error", formatted);
    this.writeToConsole("error", formatted);
  }

  warn(message, meta = {}) {
    if (!this.shouldLog("warn")) return;

    const formatted = this.formatMessage("WARN", message, meta);
    this.writeToFile("combined", formatted);
    this.writeToConsole("warn", formatted);
  }

  info(message, meta = {}) {
    if (!this.shouldLog("info")) return;

    const formatted = this.formatMessage("INFO", message, meta);
    this.writeToFile("combined", formatted);
    this.writeToConsole("info", formatted);
  }

  debug(message, meta = {}) {
    if (!this.shouldLog("debug")) return;

    const formatted = this.formatMessage("DEBUG", message, meta);
    this.writeToFile("combined", formatted);
    this.writeToConsole("debug", formatted);
  }
}

module.exports = new Logger();
