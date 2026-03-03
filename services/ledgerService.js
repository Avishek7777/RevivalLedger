// ./services/ledgerService.js

const config = require("../config");
const logger = require("../utils/logger");

class LedgerService {
  static calculateSummary(transactions) {
    let ticketsSold = 0;
    let cashTotal = 0;
    let donationTotal = 0;
    let fundBalance = 0;
    let fundTickets = 0;

    transactions.forEach((txn) => {
      if (txn.reversed) return;

      switch (txn.type) {
        case "SALE":
          ticketsSold += txn.tickets;
          cashTotal += txn.paid;
          break;

        case "DONATION_TICKET":
          ticketsSold += txn.tickets;
          cashTotal += txn.paid;
          donationTotal += txn.donation;
          break;

        case "FUND_ADD":
          fundBalance += txn.paid;
          cashTotal += txn.paid;
          break;

        case "FUND_USE":
          fundTickets += txn.tickets;
          fundBalance -= txn.tickets * config.TICKET_PRICE;
          break;
      }
    });

    return { ticketsSold, cashTotal, donationTotal, fundBalance, fundTickets };
  }

  static nextID(ledger) {
    return "TXN-" + String(ledger.counter).padStart(5, "0");
  }

  static checkDuplicateName(transactions, name) {
    const lower = name.toLowerCase();
    return transactions.some((txn) => {
      if (txn.reversed) return false;
      if (!["SALE", "DONATION_TICKET", "FUND_USE"].includes(txn.type)) return false;
      return txn.name && txn.name.toLowerCase() === lower;
    });
  }

  static validateFundBalance(summary, ticketsNeeded = 1) {
    const required = ticketsNeeded * config.TICKET_PRICE;
    if (summary.fundBalance < required) {
      throw new Error(
        `Insufficient fund balance. Need ${config.CURRENCY_SYMBOL} ${required}, but only ${config.CURRENCY_SYMBOL} ${summary.fundBalance} is available.`
      );
    }
  }

  static validateDonationPayment(txn) {
    const minRequired = txn.tickets * config.TICKET_PRICE;
    if (txn.paid < minRequired) {
      throw new Error(
        `Amount paid (${config.CURRENCY_SYMBOL} ${txn.paid}) is less than ticket cost (${config.CURRENCY_SYMBOL} ${minRequired} for ${txn.tickets} ticket${txn.tickets > 1 ? "s" : ""}). Use "Give Ticket from Fund" for free tickets.`
      );
    }
  }
}

module.exports = LedgerService;
