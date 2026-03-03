// ./repositories/ledgerRepository.js

const fs = require("fs");
const path = require("path");
const lockfile = require("proper-lockfile");
const logger = require("../utils/logger");
const BackupManager = require("../utils/backup");

class LedgerRepository {
  constructor(filePath) {
    this.filePath = filePath;
    this.backupManager = new BackupManager(filePath);
    this.ensureDirectoryExists();
  }

  ensureDirectoryExists() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  async load() {
    let release;
    try {
      // Acquire lock
      release = await lockfile.lock(this.filePath, {
        retries: {
          retries: 5,
          minTimeout: 100,
          maxTimeout: 500,
        },
      });

      logger.debug("Lock acquired for ledger read", { filePath: this.filePath });

      // Read file
      if (!fs.existsSync(this.filePath)) {
        logger.info("Ledger file does not exist, creating new one");
        const initialData = this.getInitialData();
        await this.saveInternal(initialData, release);
        return initialData;
      }

      const data = fs.readFileSync(this.filePath, "utf-8");
      const ledger = JSON.parse(data);

      // Migrate if needed
      const migratedLedger = this.migrate(ledger);

      logger.debug("Ledger loaded successfully", {
        transactions: ledger.transactions?.length || 0,
      });

      return migratedLedger;
    } catch (error) {
      logger.error("Failed to load ledger", {
        filePath: this.filePath,
        error: error.message,
      });
      throw new Error(`Failed to load ledger: ${error.message}`);
    } finally {
      if (release) {
        await release();
        logger.debug("Lock released for ledger read");
      }
    }
  }

  async save(data) {
    let release;
    try {
      // Acquire lock
      release = await lockfile.lock(this.filePath, {
        retries: {
          retries: 5,
          minTimeout: 100,
          maxTimeout: 500,
        },
      });

      logger.debug("Lock acquired for ledger write", { filePath: this.filePath });

      await this.saveInternal(data, release);

      logger.info("Ledger saved successfully", {
        transactions: data.transactions?.length || 0,
      });
    } catch (error) {
      logger.error("Failed to save ledger", {
        filePath: this.filePath,
        error: error.message,
      });
      throw new Error(`Failed to save ledger: ${error.message}`);
    } finally {
      if (release) {
        await release();
        logger.debug("Lock released for ledger write");
      }
    }
  }

  async saveInternal(data, release) {
    try {
      // Create backup before saving
      await this.backupManager.createBackup();

      // Atomic write: write to temp file, then rename
      const tempPath = this.filePath + ".tmp";
      fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), "utf-8");
      fs.renameSync(tempPath, this.filePath);
    } catch (error) {
      logger.error("Failed to save ledger internally", { error: error.message });
      throw error;
    }
  }

  getInitialData() {
    return {
      version: 1,
      counter: 1,
      transactions: [],
      sessions: [],
      activeCashier: null,
    };
  }

  migrate(ledger) {
    // Add version field if missing
    if (ledger.version === undefined) {
      logger.info("Migrating ledger from version 0 to 1");
      ledger.version = 1;
      ledger.migratedAt = new Date().toISOString();
    }

    // Future migrations can be added here
    // if (ledger.version === 1) {
    //   // Migrate to version 2
    //   ledger.version = 2;
    // }

    return ledger;
  }

  async listBackups() {
    return this.backupManager.listBackups();
  }

  async restoreBackup(backupPath) {
    let release;
    try {
      // Acquire lock
      release = await lockfile.lock(this.filePath, {
        retries: {
          retries: 5,
          minTimeout: 100,
          maxTimeout: 500,
        },
      });

      logger.info("Restoring backup", { backupPath });

      await this.backupManager.restoreBackup(backupPath);

      logger.info("Backup restored successfully");

      return true;
    } catch (error) {
      logger.error("Failed to restore backup", {
        backupPath,
        error: error.message,
      });
      throw new Error(`Failed to restore backup: ${error.message}`);
    } finally {
      if (release) {
        await release();
      }
    }
  }
}

module.exports = LedgerRepository;
