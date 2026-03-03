// ./services/sessionService.js

const logger = require("../utils/logger");

class SessionService {
  constructor(repository) {
    this.repository = repository;
  }

  async startSession(cashierName) {
    try {
      // Validate cashier name
      const Validator = require("../utils/validator");
      const validatedName = Validator.validateCashierName(cashierName);

      // Load ledger
      const ledger = await this.repository.load();

      // Set active cashier
      ledger.activeCashier = validatedName;

      // Add session record
      ledger.sessions.push({
        cashier: validatedName,
        start: new Date().toISOString(),
      });

      // Save ledger
      await this.repository.save(ledger);

      logger.info("Session started successfully", { cashier: validatedName });

      return validatedName;
    } catch (error) {
      logger.error("Failed to start session", {
        cashierName,
        error: error.message,
      });
      throw error;
    }
  }

  async getCashier() {
    try {
      const ledger = await this.repository.load();
      return ledger.activeCashier;
    } catch (error) {
      logger.error("Failed to get cashier", { error: error.message });
      throw error;
    }
  }

  async getSessions() {
    try {
      const ledger = await this.repository.load();
      return ledger.sessions;
    } catch (error) {
      logger.error("Failed to get sessions", { error: error.message });
      throw error;
    }
  }
}

module.exports = SessionService;
