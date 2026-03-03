// ./preload.js

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("ledgerAPI", {

    addTransaction:     (data) => ipcRenderer.invoke("add-transaction", data),
    getLedger:          ()     => ipcRenderer.invoke("get-ledger"),
    getSummary:         ()     => ipcRenderer.invoke("get-summary"),
    startSession:       (name) => ipcRenderer.invoke("start-session", name),
    getCashier:         ()     => ipcRenderer.invoke("get-cashier"),
    reverseTransaction: (id)   => ipcRenderer.invoke("reverse-transaction", id),
    exportReport:       ()     => ipcRenderer.invoke("export-report"),

});