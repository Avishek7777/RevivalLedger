// ./services/transactionService.js

const LedgerService = require("./ledgerService");
const logger = require("../utils/logger");

class TransactionService {
  constructor(repository) {
    this.repository = repository;
  }

  async addTransaction(txnData, cashierName) {
    try {
      // Load ledger
      const ledger = await this.repository.load();

      // Check if cashier session is active
      if (!ledger.activeCashier) {
        throw new Error("No active cashier. Please start a session first.");
      }

      // Validate transaction data
      const Validator = require("../utils/validator");
      const validatedTxn = Validator.validateTransaction(txnData);

      // Additional business logic validation
      if (validatedTxn.type === "DONATION_TICKET") {
        LedgerService.validateDonationPayment(validatedTxn);
      }

      if (validatedTxn.type === "FUND_USE") {
        const summary = LedgerService.calculateSummary(ledger.transactions);
        LedgerService.validateFundBalance(summary, validatedTxn.tickets);
      }

      // Create transaction
      const transaction = {
        id: LedgerService.nextID(ledger),
        ...validatedTxn,
        cashier: ledger.activeCashier,
        time: new Date().toISOString(),
        reversed: false,
      };

      // Add to ledger
      ledger.transactions.push(transaction);
      ledger.counter++;

      // Save ledger
      await this.repository.save(ledger);

      logger.info("Transaction added successfully", {
        id: transaction.id,
        type: transaction.type,
        cashier: transaction.cashier,
      });

      return transaction;
    } catch (error) {
      logger.error("Failed to add transaction", {
        error: error.message,
        txnData,
      });
      throw error;
    }
  }

  async reverseTransaction(targetID, cashierName) {
    try {
      // Load ledger
      const ledger = await this.repository.load();

      // Find target transaction
      const target = ledger.transactions.find((t) => t.id === targetID);
      if (!target) {
        throw new Error(`Transaction not found: ${targetID}`);
      }
      if (target.reversed) {
        throw new Error("Transaction already reversed.");
      }

      // Mark target as reversed
      target.reversed = true;

      // Create reversal transaction
      const reversal = {
        id: LedgerService.nextID(ledger),
        type: "REVERSAL",
        target: targetID,
        cashier: ledger.activeCashier,
        time: new Date().toISOString(),
        reversed: false,
      };

      // Add to ledger
      ledger.transactions.push(reversal);
      ledger.counter++;

      // Save ledger
      await this.repository.save(ledger);

      logger.info("Transaction reversed successfully", {
        id: targetID,
        reversalId: reversal.id,
        cashier: reversal.cashier,
      });

      return true;
    } catch (error) {
      logger.error("Failed to reverse transaction", {
        targetID,
        error: error.message,
      });
      throw error;
    }
  }

  async getLedger() {
    try {
      const ledger = await this.repository.load();
      return ledger;
    } catch (error) {
      logger.error("Failed to get ledger", { error: error.message });
      throw error;
    }
  }

  async getSummary() {
    try {
      const ledger = await this.repository.load();
      return LedgerService.calculateSummary(ledger.transactions);
    } catch (error) {
      logger.error("Failed to get summary", { error: error.message });
      throw error;
    }
  }
}

module.exports = TransactionService;
