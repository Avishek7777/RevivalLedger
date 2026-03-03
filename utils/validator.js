// ./utils/validator.js

const config = require("../config");
const logger = require("./logger");

class Validator {
  static sanitize(input) {
    if (typeof input !== "string") return input;

    // Remove potentially dangerous HTML/JS characters
    return input
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#x27;")
      .replace(/\//g, "&#x2F;");
  }

  static validateTransaction(txn) {
    const errors = [];

    // Validate transaction type
    if (!txn.type || !config.TRANSACTION_TYPES.includes(txn.type)) {
      errors.push(`Invalid transaction type: ${txn.type}`);
    }

    // Validate name
    if (!txn.name || typeof txn.name !== "string" || txn.name.trim().length === 0) {
      errors.push("Name is required");
    } else if (txn.name.length > config.MAX_NAME_LENGTH) {
      errors.push(`Name exceeds maximum length of ${config.MAX_NAME_LENGTH}`);
    }

    // Validate phone (optional)
    if (txn.phone !== undefined && txn.phone !== null) {
      if (typeof txn.phone !== "string") {
        errors.push("Phone must be a string");
      } else if (txn.phone.length > config.MAX_PHONE_LENGTH) {
        errors.push(`Phone exceeds maximum length of ${config.MAX_PHONE_LENGTH}`);
      }
    }

    // Validate tickets
    if (txn.tickets === undefined || typeof txn.tickets !== "number") {
      errors.push("Tickets must be a number");
    } else if (txn.tickets < config.MIN_TICKETS || txn.tickets > config.MAX_TICKETS) {
      errors.push(`Tickets must be between ${config.MIN_TICKETS} and ${config.MAX_TICKETS}`);
    }

    // Validate paid amount
    if (txn.paid === undefined || typeof txn.paid !== "number") {
      errors.push("Paid amount must be a number");
    } else if (txn.paid < 0) {
      errors.push("Paid amount cannot be negative");
    }

    // Validate donation amount
    if (txn.donation === undefined || typeof txn.donation !== "number") {
      errors.push("Donation amount must be a number");
    } else if (txn.donation < 0) {
      errors.push("Donation amount cannot be negative");
    }

    // Type-specific validations
    if (txn.type === "SALE") {
      const expectedPaid = txn.tickets * config.TICKET_PRICE;
      if (txn.paid !== expectedPaid) {
        errors.push(`For SALE, paid amount must be ${expectedPaid} (tickets × ${config.TICKET_PRICE})`);
      }
      if (txn.donation !== 0) {
        errors.push("For SALE, donation must be 0");
      }
    }

    if (txn.type === "DONATION_TICKET") {
      const minRequired = txn.tickets * config.TICKET_PRICE;
      if (txn.paid < minRequired) {
        errors.push(
          `For DONATION_TICKET, paid amount must be at least ${minRequired} (tickets × ${config.TICKET_PRICE})`
        );
      }
    }

    if (txn.type === "FUND_ADD") {
      if (txn.tickets !== 0) {
        errors.push("For FUND_ADD, tickets must be 0");
      }
      if (txn.donation !== 0) {
        errors.push("For FUND_ADD, donation must be 0");
      }
    }

    if (txn.type === "FUND_USE") {
      if (txn.tickets !== 1) {
        errors.push("For FUND_USE, tickets must be 1");
      }
      if (txn.paid !== 0) {
        errors.push("For FUND_USE, paid amount must be 0");
      }
      if (txn.donation !== 0) {
        errors.push("For FUND_USE, donation must be 0");
      }
    }

    if (errors.length > 0) {
      logger.warn("Transaction validation failed", { errors, txn });
      throw new Error(`Validation failed: ${errors.join("; ")}`);
    }

    // Sanitize string fields
    return {
      ...txn,
      name: this.sanitize(txn.name.trim()),
      phone: txn.phone ? this.sanitize(txn.phone.trim()) : "",
    };
  }

  static validateCashierName(name) {
    const errors = [];

    if (!name || typeof name !== "string" || name.trim().length === 0) {
      errors.push("Cashier name is required");
    } else if (name.length > config.MAX_NAME_LENGTH) {
      errors.push(`Cashier name exceeds maximum length of ${config.MAX_NAME_LENGTH}`);
    }

    if (errors.length > 0) {
      logger.warn("Cashier name validation failed", { errors, name });
      throw new Error(`Validation failed: ${errors.join("; ")}`);
    }

    return this.sanitize(name.trim());
  }

  static validateTransactionId(id) {
    if (!id || typeof id !== "string" || id.trim().length === 0) {
      throw new Error("Transaction ID is required");
    }

    // Check if ID matches expected format: TXN-XXXXX
    if (!/^TXN-\d{5}$/.test(id)) {
      throw new Error(`Invalid transaction ID format: ${id}`);
    }

    return id.trim();
  }
}

module.exports = Validator;
