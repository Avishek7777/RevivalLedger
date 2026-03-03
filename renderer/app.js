// ./renderer/app.js

const TICKET_PRICE = 100;

// ─── State ────────────────────────────────────────────────────────────────────

let allTransactions   = [];
let currentSummary    = null;
let activeCashierName = null;

// ─── Summary ──────────────────────────────────────────────────────────────────

async function refreshSummary() {
    try {
        const s = await window.ledgerAPI.getSummary();
        currentSummary = s;

        tickets.innerText     = s.ticketsSold;
        cash.innerText        = s.cashTotal;
        donation.innerText    = s.donationTotal;
        fund.innerText        = s.fundBalance;
        fundTickets.innerText = s.fundTickets;

        // Highlight fund balance stat in red if too low for even 1 ticket
        const fundStat = fund.closest(".stat");
        if (fundStat) {
            fundStat.style.borderColor =
                s.fundBalance < TICKET_PRICE ? "var(--danger)" : "var(--border)";
        }
    } catch (err) {
        showError(err.message);
    }
}

// ─── Custom Confirm Dialog ────────────────────────────────────────────────────

// Returns a Promise<boolean> — resolves true if confirmed, false if cancelled.
// Keeps focus inside the page so Electron doesn't lose input focus.
function showConfirm(message) {
    return new Promise((resolve) => {
        confirmMsg.innerText = message;
        confirmOverlay.classList.add("visible");

        function finish(result) {
            confirmOverlay.classList.remove("visible");
            confirmYes.removeEventListener("click", onYes);
            confirmNo.removeEventListener("click", onNo);
            resolve(result);
        }

        function onYes() { finish(true);  }
        function onNo()  { finish(false); }

        confirmYes.addEventListener("click", onYes);
        confirmNo.addEventListener("click",  onNo);
    });
}



// Returns true if a non-reversed ticket transaction already exists for this name
function nameHasTicket(name) {
    const lower = name.toLowerCase();
    return allTransactions.some((txn) => {
        if (txn.reversed) return false;
        if (!["SALE", "DONATION_TICKET", "FUND_USE"].includes(txn.type)) return false;
        return txn.name && txn.name.toLowerCase() === lower;
    });
}

// Returns true if the cashier confirmed, or if the name is not a duplicate
async function confirmIfDuplicate(name) {
    if (!nameHasTicket(name)) return true;
    return showConfirm(`"${name}" already has a ticket in the ledger.\n\nProceed anyway?`);
}

// ─── Transactions ─────────────────────────────────────────────────────────────

async function sellTicket() {
    const name  = saleName.value.trim();
    const phone = salePhone.value.trim();
    const qty   = Number(saleQty.value);

    if (!name || qty <= 0) return showError("Please enter a valid name and quantity.");

    if (!await confirmIfDuplicate(name)) return;

    try {
        await window.ledgerAPI.addTransaction({
            type:     "SALE",
            name,
            phone,
            tickets:  qty,
            paid:     qty * TICKET_PRICE,
            donation: 0,
        });
        saleName.value  = "";
        salePhone.value = "";
        saleQty.value   = "";
        refreshSummary();
        loadTransactions();
    } catch (err) {
        showError(err.message);
    }
}

async function donationTicket() {
    const name  = donName.value.trim();
    const phone = donPhone.value.trim();
    const qty   = Number(donQty.value);
    const paid  = Number(donPaid.value);

    if (!name || qty <= 0 || paid <= 0) return showError("Please fill in all donation fields.");

    // Guard: paid must at least cover the full ticket cost
    const minRequired = qty * TICKET_PRICE;
    if (paid < minRequired) {
        return showError(
            `Amount paid (Tk ${paid}) is less than ticket cost ` +
            `(Tk ${minRequired} for ${qty} ticket${qty > 1 ? "s" : ""}). ` +
            `Use "Give Ticket from Fund" for free tickets.`
        );
    }

    if (!await confirmIfDuplicate(name)) return;

    const donation = paid - minRequired;

    try {
        await window.ledgerAPI.addTransaction({
            type:     "DONATION_TICKET",
            name,
            phone,
            tickets:  qty,
            paid,
            donation,
        });
        donName.value  = "";
        donPhone.value = "";
        donQty.value   = "";
        donPaid.value  = "";
        refreshSummary();
        loadTransactions();
    } catch (err) {
        showError(err.message);
    }
}

async function addFund() {
    const name   = fundName.value.trim();
    const phone  = fundPhone.value.trim();
    const amount = Number(fundAmount.value);

    if (!name || amount <= 0) return showError("Please enter a valid donor name and amount.");

    try {
        await window.ledgerAPI.addTransaction({
            type:     "FUND_ADD",
            name,
            phone,
            tickets:  0,
            paid:     amount,
            donation: 0,
        });
        fundName.value   = "";
        fundPhone.value  = "";
        fundAmount.value = "";
        refreshSummary();
        loadTransactions();
    } catch (err) {
        showError(err.message);
    }
}

async function useFund() {
    const name  = fundRecName.value.trim();
    const phone = fundRecPhone.value.trim();

    if (!name) return showError("Please enter a recipient name.");

    // Guard: ensure fund has enough balance for 1 ticket
    const balance = currentSummary ? currentSummary.fundBalance : 0;
    if (balance < TICKET_PRICE) {
        return showError(
            `Insufficient fund balance. Need Tk ${TICKET_PRICE}, ` +
            `but only Tk ${balance} is available.`
        );
    }

    if (!await confirmIfDuplicate(name)) return;

    try {
        // Always 1 ticket at a time from fund
        await window.ledgerAPI.addTransaction({
            type:     "FUND_USE",
            name,
            phone,
            tickets:  1,
            paid:     0,
            donation: 0,
        });
        fundRecName.value  = "";
        fundRecPhone.value = "";
        refreshSummary();
        loadTransactions();
    } catch (err) {
        showError(err.message);
    }
}

// ─── Reversal ─────────────────────────────────────────────────────────────────

async function reverseTxn(id) {
    const confirmed = await showConfirm(`Reverse transaction ${id}?\n\nThis cannot be undone.`);
    if (!confirmed) return;

    try {
        await window.ledgerAPI.reverseTransaction(id);
        refreshSummary();
        loadTransactions();
    } catch (err) {
        showError(err.message);
    }
}

// ─── Session ──────────────────────────────────────────────────────────────────

async function startSession() {
    const name = cashierName.value.trim();
    if (!name) return showError("Please enter a cashier name.");

    try {
        await window.ledgerAPI.startSession(name);
        cashierName.value = "";
        await loadCashier();
    } catch (err) {
        showError(err.message);
    }
}

async function loadCashier() {
    try {
        const c = await window.ledgerAPI.getCashier();
        activeCashierName           = c || null;
        activeCashier.innerText     = c || "None";
        updateSessionGuard();
    } catch (err) {
        activeCashier.innerText = "Error";
    }
}

// Disable/enable transaction forms depending on whether a session is active
function updateSessionGuard() {
    const hasSession = !!activeCashierName;
    const banner     = document.getElementById("noSessionBanner");

    if (banner) {
        if (hasSession) {
            banner.classList.add("hidden");
        } else {
            banner.classList.remove("hidden");
        }
    }

    // Dim and block pointer events on all guarded cards
    document.querySelectorAll(".card.guarded").forEach((card) => {
        if (hasSession) {
            card.classList.remove("locked");
        } else {
            card.classList.add("locked");
        }
    });
}

// ─── Transaction List ─────────────────────────────────────────────────────────

async function loadTransactions() {
    try {
        const ledger    = await window.ledgerAPI.getLedger();
        allTransactions = ledger.transactions;
        renderTransactions(allTransactions);
    } catch (err) {
        showError(err.message);
    }
}

function renderTransactions(transactions) {
    txnList.innerHTML = "";

    const list = transactions.slice().reverse();

    if (list.length === 0) {
        txnList.innerHTML =
            '<li style="color:var(--muted);justify-content:center;padding:16px 0;">No results found.</li>';
        return;
    }

    list.forEach((txn) => {
        const li = document.createElement("li");
        if (txn.reversed) li.classList.add("reversed");

        const tag = txn.reversed ? " [REVERSED]" : "";

        const idSpan          = document.createElement("span");
        idSpan.className      = "txn-id";
        idSpan.innerText      = txn.id;

        const typeSpan        = document.createElement("span");
        typeSpan.className    = "txn-type";
        typeSpan.innerText    = txn.type + tag;

        const nameSpan        = document.createElement("span");
        nameSpan.className    = "txn-name";
        nameSpan.innerText    = (txn.name || "-") + (txn.phone ? ` (${txn.phone})` : "");

        const amtSpan         = document.createElement("span");
        amtSpan.className     = "txn-amt";
        amtSpan.innerText     = "Tk " + txn.paid;

        const cashierSpan     = document.createElement("span");
        cashierSpan.className = "txn-cashier";
        cashierSpan.innerText = txn.cashier || "";

        li.appendChild(idSpan);
        li.appendChild(typeSpan);
        li.appendChild(nameSpan);
        li.appendChild(amtSpan);
        li.appendChild(cashierSpan);

        if (!txn.reversed && txn.type !== "REVERSAL") {
            const btn     = document.createElement("button");
            btn.className = "danger";
            btn.innerText = "Reverse";
            btn.onclick   = () => reverseTxn(txn.id);
            li.appendChild(btn);
        }

        txnList.appendChild(li);
    });
}

function searchTransactions() {
    const query = txnSearch.value.trim().toLowerCase();

    if (!query) {
        renderTransactions(allTransactions);
        return;
    }

    const results = allTransactions.filter((txn) => {
        const nameMatch  = txn.name  && txn.name.toLowerCase().includes(query);
        const phoneMatch = txn.phone && txn.phone.includes(query);
        return nameMatch || phoneMatch;
    });

    renderTransactions(results);
}

// ─── PDF Export ───────────────────────────────────────────────────────────────

async function exportPDF() {
    try {
        const filePath = await window.ledgerAPI.exportReport();
        reportStatus.innerText = "Report saved at: " + filePath;
    } catch (err) {
        showError(err.message);
    }
}

// ─── Error Helper ─────────────────────────────────────────────────────────────

function showError(msg) {
    errorBox.innerText = "⚠ " + msg;
    setTimeout(() => { errorBox.innerText = ""; }, 5000);
}

// ─── Init ─────────────────────────────────────────────────────────────────────

refreshSummary();
loadCashier();
loadTransactions();