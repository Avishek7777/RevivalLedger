// ./services/reportService.js

const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");
const config = require("../config");
const LedgerService = require("./ledgerService");
const logger = require("../utils/logger");

class ReportService {
  constructor(reportsDir) {
    this.reportsDir = reportsDir;
    this.ensureReportsDirectory();
  }

  ensureReportsDirectory() {
    if (!fs.existsSync(this.reportsDir)) {
      fs.mkdirSync(this.reportsDir, { recursive: true });
    }
  }

  async generateReport(ledger) {
    return new Promise((resolve, reject) => {
      try {
        const fileName = `Report-${Date.now()}.pdf`;
        const filePath = path.join(this.reportsDir, fileName);

        const doc = new PDFDocument({
          margins: {
            top: config.PDF.MARGIN,
            bottom: config.PDF.MARGIN,
            left: config.PDF.MARGIN,
            right: config.PDF.MARGIN,
          },
          size: "A4",
        });

        const stream = fs.createWriteStream(filePath);
        doc.pipe(stream);

        // Calculate available width for A4 page (595.28 points width)
        const pageWidth = 595.28;
        const availableWidth = pageWidth - (config.PDF.MARGIN * 2);

        // Generate PDF content
        this.generateHeader(doc, ledger, availableWidth);
        this.generateTransactionTable(doc, ledger.transactions, availableWidth);
        this.generateSummary(doc, ledger.transactions, availableWidth);
        this.generateFooter(doc, availableWidth);

        doc.end();

        stream.on("finish", () => {
          logger.info("PDF report generated successfully", { filePath });
          resolve(filePath);
        });

        stream.on("error", (error) => {
          logger.error("Failed to generate PDF report", { error: error.message });
          reject(error);
        });
      } catch (error) {
        logger.error("Failed to generate PDF report", { error: error.message });
        reject(error);
      }
    });
  }

  generateHeader(doc, ledger, availableWidth) {
    const colors = config.PDF.COLORS;
    const now = new Date();

    // Subtitle
    doc.fontSize(config.PDF.FONT_SIZE.SUBTITLE)
      .fillColor(colors.MUTED)
      .text("Revival Meeting", { align: "center" });

    // Title
    doc.fontSize(config.PDF.FONT_SIZE.TITLE)
      .fillColor(colors.GOLD)
      .text(config.REPORT_TITLE, { align: "center" });

    // Date and time
    doc.fontSize(config.PDF.FONT_SIZE.SUBTITLE)
      .fillColor(colors.MUTED)
      .text(
        `Generated on ${now.toLocaleDateString("en-US", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        })} at ${now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`,
        { align: "center" }
      );

    // Cashier and transaction count
    doc.text(
      `Active Cashier: ${ledger.activeCashier || "N/A"} | Total Transactions: ${ledger.transactions.length}`,
      { align: "center" }
    );

    // Horizontal line
    doc.moveDown(0.5);
    this.drawHorizontalLine(doc, colors.GOLD_DIM, 0.5, availableWidth);
    doc.moveDown(0.5);
    doc.x = config.PDF.MARGIN;
  }

  generateTransactionTable(doc, transactions, availableWidth) {
    const colors = config.PDF.COLORS;
    const rowHeight = 25; // Increased for better vertical symmetry

    // 1. Adjusted Proportions: Give more room to "Type" and "Cashier", less to "#"
    const colProportions = [25, 140, 100, 50, 90, 70, 85];
    const totalProportion = colProportions.reduce((a, b) => a + b, 0);
    const colWidths = colProportions.map(p => Math.floor((p / totalProportion) * availableWidth));

    const totalCalculated = colWidths.reduce((a, b) => a + b, 0);
    colWidths[colWidths.length - 1] += availableWidth - totalCalculated;

    const headers = ["#", "Name", "Phone", "Tickets", "Type", "Amount", "Cashier"];

    doc.fontSize(10).fillColor(colors.GOLD).font("Helvetica-Bold").text("Transaction Detail");
    doc.moveDown(0.5);

    let tableTop = doc.y;

    // Header Row
    doc.fillColor(colors.GOLD).rect(config.PDF.MARGIN, tableTop, availableWidth, rowHeight).fill();

    // 2. Symmetric Header Alignment: Using "left" for text consistency or "center" for all
    doc.fillColor("#000000").fontSize(config.PDF.FONT_SIZE.HEADER).font("Helvetica-Bold");

    headers.forEach((header, i) => {
      const x = config.PDF.MARGIN + colWidths.slice(0, i).reduce((a, b) => a + b, 0);
      doc.text(header, x + 5, tableTop + (rowHeight / 4), { // Vertically centered
        width: colWidths[i] - 10,
        align: i === 0 ? "center" : "left", // Center the ID, left align others
      });
    });

    // Data Rows
    transactions.forEach((txn, i) => {
      const y = tableTop + rowHeight + (i * rowHeight);
      
      if (y + rowHeight > doc.page.height - config.PDF.MARGIN) {
        doc.addPage();
        tableTop = config.PDF.MARGIN; // Reset for new page
      }

      doc.fillColor(i % 2 === 0 ? colors.WHITE : colors.SURFACE)
         .rect(config.PDF.MARGIN, y, availableWidth, rowHeight).fill();

      doc.fillColor(txn.reversed ? colors.MUTED : colors.TEXT)
         .fontSize(config.PDF.FONT_SIZE.BODY).font("Helvetica");

      const rowData = [
        (i + 1).toString(),
        txn.name || "—",
        txn.phone || "—",
        txn.tickets?.toString() || "0",
        this.getTypeLabel(txn.type, txn.reversed),
        this.formatAmount(txn, txn.reversed),
        txn.cashier || "—",
      ];

      rowData.forEach((data, j) => {
        const x = config.PDF.MARGIN + colWidths.slice(0, j).reduce((a, b) => a + b, 0);
        // 3. Align Amount (index 5) and Tickets (index 3) to center for symmetry
        const alignment = (j === 0 || j === 3 || j === 5) ? "center" : "left";
        
        doc.text(data, x + 5, y + (rowHeight / 4), {
          width: colWidths[j] - 10,
          align: alignment,
        });
      });
    });

    doc.y = tableTop + rowHeight + (transactions.length * rowHeight) + 15;
    this.drawHorizontalLine(doc, colors.GOLD_DIM, 0.5, availableWidth);
    doc.moveDown(1);
  }

  generateSummary(doc, transactions, availableWidth) {
    const colors = config.PDF.COLORS;
    const summary = LedgerService.calculateSummary(transactions);
    
    // 4. Compact Summary: Don't span full width for better visual weight
    const summaryWidth = availableWidth * 0.7; 
    const labelWidth = summaryWidth * 0.6;
    const valueWidth = summaryWidth * 0.4;
    const startX = config.PDF.MARGIN + (availableWidth - summaryWidth); // Right-aligned summary block

    doc.fontSize(10).fillColor(colors.GOLD).font("Helvetica-Bold").text("Summary", startX);
    doc.moveDown(0.5);

    const summaryData = [
      ["Tickets Sold", summary.ticketsSold.toString()],
      ["Total Cash Collected", `${config.CURRENCY_SYMBOL} ${summary.cashTotal.toLocaleString()}`],
      ["Donation Amount", `${config.CURRENCY_SYMBOL} ${summary.donationTotal.toLocaleString()}`],
      ["Sponsor Fund Balance", `${config.CURRENCY_SYMBOL} ${summary.fundBalance.toLocaleString()}`],
      ["Tickets from Fund", summary.fundTickets.toString()],
    ];

    summaryData.forEach(([label, value], i) => {
      const y = doc.y;
      doc.fillColor(i % 2 === 0 ? colors.WHITE : colors.SURFACE)
         .rect(startX, y, summaryWidth, 20).fill();

      doc.fillColor(colors.MUTED).font("Helvetica-Bold")
         .text(label, startX + 10, y + 6, { width: labelWidth });

      doc.fillColor(colors.GOLD)
         .text(value, startX + labelWidth, y + 6, { width: valueWidth - 15, align: "right" });
      
      doc.moveDown(0.8);
    });
  }

  generateFooter(doc, availableWidth) {
    const colors = config.PDF.COLORS;

    // Horizontal line
    this.drawHorizontalLine(doc, colors.SURFACE, 0.3, availableWidth);
    doc.moveDown(0.5);

    // Footer text
    doc.fontSize(7)
      .fillColor(colors.MUTED)
      .text(
        "System-generated ledger report. Do not alter.",
        config.PDF.MARGIN,
        doc.y,
        {
          width: availableWidth,
          align: "center"
        }
      );
  }

  drawHorizontalLine(doc, color, thickness, availableWidth) {
    doc.strokeColor(color)
      .lineWidth(thickness)
      .moveTo(config.PDF.MARGIN, doc.y)
      .lineTo(config.PDF.MARGIN + availableWidth, doc.y)
      .stroke();
  }

  getTypeLabel(type, isReversed) {
    const labels = {
      SALE: "Sale",
      DONATION_TICKET: "Donation",
      FUND_ADD: "Fund Add",
      FUND_USE: "From Fund",
      REVERSAL: "Reversal",
    };
    const label = labels[type] || type;
    return isReversed ? `${label} [R]` : label;
  }

  formatAmount(txn, isReversed) {
    if (isReversed) return "—";

    if (txn.type === "FUND_USE") {
      return `-${txn.tickets * config.TICKET_PRICE}`;
    } else if (["SALE", "DONATION_TICKET", "FUND_ADD"].includes(txn.type)) {
      return `+${txn.paid}`;
    }
    return "—";
  }
}

module.exports = ReportService;
