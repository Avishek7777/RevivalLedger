// ./utils/backup.js

const fs = require("fs");
const path = require("path");
const logger = require("./logger");
const config = require("../config");

class BackupManager {
  constructor(filePath) {
    this.filePath = filePath;
    this.backupDir = path.join(path.dirname(filePath), "backups");
    this.maxBackups = config.MAX_BACKUPS;
  }

  ensureBackupDirectory() {
    if (!fs.existsSync(this.backupDir)) {
      fs.mkdirSync(this.backupDir, { recursive: true });
    }
  }

  getBackupPath() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const filename = path.basename(this.filePath);
    return path.join(this.backupDir, `${filename}.${timestamp}.backup`);
  }

  async createBackup() {
    if (!config.BACKUP_ENABLED) {
      logger.debug("Backup is disabled in configuration");
      return null;
    }

    try {
      this.ensureBackupDirectory();

      if (!fs.existsSync(this.filePath)) {
        logger.warn("File does not exist, skipping backup", { filePath: this.filePath });
        return null;
      }

      const backupPath = this.getBackupPath();
      fs.copyFileSync(this.filePath, backupPath);

      logger.info("Backup created successfully", {
        original: this.filePath,
        backup: backupPath,
      });

      // Clean up old backups
      await this.cleanupOldBackups();

      return backupPath;
    } catch (error) {
      logger.error("Failed to create backup", {
        filePath: this.filePath,
        error: error.message,
      });
      throw error;
    }
  }

  async cleanupOldBackups() {
    try {
      const files = fs.readdirSync(this.backupDir);

      // Filter backup files for this specific file
      const backupFiles = files
        .filter((file) => file.startsWith(path.basename(this.filePath)))
        .map((file) => ({
          name: file,
          path: path.join(this.backupDir, file),
          time: fs.statSync(path.join(this.backupDir, file)).mtime.getTime(),
        }))
        .sort((a, b) => b.time - a.time); // Sort by time, newest first

      // Delete old backups if we exceed the limit
      if (backupFiles.length > this.maxBackups) {
        const filesToDelete = backupFiles.slice(this.maxBackups);
        for (const file of filesToDelete) {
          fs.unlinkSync(file.path);
          logger.debug("Deleted old backup", { file: file.name });
        }
      }
    } catch (error) {
      logger.error("Failed to cleanup old backups", { error: error.message });
    }
  }

  listBackups() {
    try {
      if (!fs.existsSync(this.backupDir)) {
        return [];
      }

      const files = fs.readdirSync(this.backupDir);

      return files
        .filter((file) => file.startsWith(path.basename(this.filePath)))
        .map((file) => ({
          name: file,
          path: path.join(this.backupDir, file),
          time: fs.statSync(path.join(this.backupDir, file)).mtime,
        }))
        .sort((a, b) => b.time - a.time);
    } catch (error) {
      logger.error("Failed to list backups", { error: error.message });
      return [];
    }
  }

  restoreBackup(backupPath) {
    try {
      if (!fs.existsSync(backupPath)) {
        throw new Error(`Backup file not found: ${backupPath}`);
      }

      // Create a backup of current file before restoring
      if (fs.existsSync(this.filePath)) {
        const currentBackup = this.getBackupPath();
        fs.copyFileSync(this.filePath, currentBackup);
      }

      fs.copyFileSync(backupPath, this.filePath);

      logger.info("Backup restored successfully", {
        backup: backupPath,
        target: this.filePath,
      });

      return true;
    } catch (error) {
      logger.error("Failed to restore backup", {
        backupPath,
        error: error.message,
      });
      throw error;
    }
  }
}

module.exports = BackupManager;
