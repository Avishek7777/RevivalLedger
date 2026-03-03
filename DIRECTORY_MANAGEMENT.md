# Directory Management Guide

This document explains how the RevivalLedger manages directories and files in both development and production environments.

## Directory Structure Overview

### Development Mode

In development mode, directories are created relative to the project root:

```
revival-ledger/
├── data/
│   ├── ledger.json              # Main ledger file
│   └── backups/                  # Automatic backups
│       ├── ledger.json.2026-03-03T05-45-01-952Z.backup
│       ├── ledger.json.2026-03-03T05-49-27-312Z.backup
│       └── ...
├── logs/
│   ├── combined-2026-03-03.log   # Combined log file
│   └── error-2026-03-03.log      # Error-only log file
└── reports/
    └── Report-1234567890.pdf     # Generated PDF reports
```

### Production Mode

In production builds, directories are created in the OS-specific user data directory:

#### Windows

```
%APPDATA%/RevivalLedger/
├── data/
│   ├── ledger.json
│   └── backups/
├── logs/
└── reports/
```

#### macOS

```
~/Library/Application Support/RevivalLedger/
├── data/
│   ├── ledger.json
│   └── backups/
├── logs/
└── reports/
```

#### Linux

```
~/.config/RevivalLedger/
├── data/
│   ├── ledger.json
│   └── backups/
├── logs/
└── reports/
```

## Directory Initialization

The application automatically creates all necessary directories on startup. This is handled in [`main.js`](main.js:14):

```javascript
function ensureDirectoryExists(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function initializeDirectories() {
  ensureDirectoryExists(path.join(userDataPath, "data"));
  ensureDirectoryExists(backupsDir);
  ensureDirectoryExists(reportsDir);
  ensureDirectoryExists(logsDir);
}
```

## File Management

### Ledger File

**Location**: `data/ledger.json`

**Purpose**: Stores all transaction data, active cashier, and session information.

**Structure**:

```json
{
  "transactions": [
    {
      "id": "txn_1234567890",
      "name": "John Doe",
      "phone": "1234567890",
      "tickets": 5,
      "type": "SALE",
      "paid": 500,
      "cashier": "Admin",
      "timestamp": "2026-03-03T06:00:00.000Z",
      "reversed": false
    }
  ],
  "activeCashier": "Admin",
  "sessionStart": "2026-03-03T06:00:00.000Z"
}
```

**Management**:

- Automatically created if it doesn't exist
- Automatically backed up before modifications
- Uses file locking to prevent concurrent access issues

### Backup Files

**Location**: `data/backups/`

**Naming Convention**: `ledger.json.{timestamp}.backup`

**Example**: `ledger.json.2026-03-03T05-45-01-952Z.backup`

**Management**:

- Created automatically before each ledger modification
- Maximum of 5 backups kept (configurable in [`config.js`](config.js:16))
- Oldest backups are automatically deleted when limit is exceeded
- Can be restored through the application interface

### Log Files

**Location**: `logs/`

**Files**:

- `combined-{date}.log` - All log levels (info, warn, error, debug)
- `error-{date}.log` - Error-level logs only

**Naming Convention**: `{type}-{YYYY-MM-DD}.log`

**Example**: `combined-2026-03-03.log`

**Management**:

- Automatically created on application startup
- New file created each day
- No automatic cleanup (manual cleanup recommended)

### Report Files

**Location**: `reports/`

**Naming Convention**: `Report-{timestamp}.pdf`

**Example**: `Report-1234567890123.pdf`

**Management**:

- Created when user exports a report
- No automatic cleanup (manual cleanup recommended)
- Can be opened directly from the application

## Configuration

Directory paths are configured in [`config.js`](config.js:9):

```javascript
module.exports = {
  // File paths
  LEDGER_FILE: "ledger.json",
  REPORTS_DIR: "reports",
  LOGS_DIR: "logs",

  // Backup settings
  BACKUP_ENABLED: true,
  MAX_BACKUPS: 5,
};
```

## Accessing Directories in Code

### Main Process

In [`main.js`](main.js:14), directories are accessed using the user data path:

```javascript
const userDataPath = app.getPath("userData");
const ledgerPath = path.join(userDataPath, "data", config.LEDGER_FILE);
const reportsDir = path.join(userDataPath, config.REPORTS_DIR);
const logsDir = path.join(userDataPath, config.LOGS_DIR);
const backupsDir = path.join(userDataPath, "data", "backups");
```

### Services

Services receive directory paths as constructor parameters:

```javascript
// In main.js
const reportService = new ReportService(reportsDir);
const ledgerRepository = new LedgerRepository(ledgerPath);
```

### Logger

The logger can be configured with a custom directory:

```javascript
// In main.js
logger.setLogDirectory(logsDir);
```

## File Operations

### Reading Files

```javascript
const fs = require("fs");
const data = fs.readFileSync(filePath, "utf8");
const jsonData = JSON.parse(data);
```

### Writing Files

```javascript
const fs = require("fs");
fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
```

### Creating Directories

```javascript
const fs = require("fs");
const path = require("path");

if (!fs.existsSync(dirPath)) {
  fs.mkdirSync(dirPath, { recursive: true });
}
```

### Listing Files

```javascript
const fs = require("fs");
const files = fs.readdirSync(dirPath);
```

### Deleting Files

```javascript
const fs = require("fs");
fs.unlinkSync(filePath);
```

## Backup Management

The [`BackupManager`](utils/backup.js:8) class handles all backup operations:

### Creating a Backup

```javascript
const BackupManager = require("./utils/backup");
const backupManager = new BackupManager(ledgerPath);
await backupManager.createBackup();
```

### Listing Backups

```javascript
const backups = backupManager.listBackups();
console.log(backups);
// Output: [
//   { name: 'ledger.json.2026-03-03T05-45-01-952Z.backup', path: '...', time: Date },
//   ...
// ]
```

### Restoring a Backup

```javascript
backupManager.restoreBackup(backupPath);
```

## Best Practices

### 1. Always Use User Data Path in Production

```javascript
// Good
const userDataPath = app.getPath("userData");
const filePath = path.join(userDataPath, "data", "file.json");

// Bad (won't work in production)
const filePath = path.join(__dirname, "data", "file.json");
```

### 2. Handle File Access Errors

```javascript
try {
  const data = fs.readFileSync(filePath, "utf8");
} catch (error) {
  if (error.code === "ENOENT") {
    // File doesn't exist
  } else if (error.code === "EACCES") {
    // Permission denied
  } else {
    // Other error
  }
}
```

### 3. Use File Locking for Concurrent Access

The application uses `proper-lockfile` to prevent concurrent access issues:

```javascript
const lockfile = require("proper-lockfile");

try {
  await lockfile.lock(filePath);
  // Perform file operations
} finally {
  await lockfile.unlock(filePath);
}
```

### 4. Validate File Paths

```javascript
const path = require("path");

// Ensure path is within user data directory
const userDataPath = app.getPath("userData");
const resolvedPath = path.resolve(filePath);

if (!resolvedPath.startsWith(userDataPath)) {
  throw new Error("Invalid file path");
}
```

### 5. Clean Up Old Files

```javascript
const fs = require("fs");
const path = require("path");

function cleanupOldFiles(dir, maxAge) {
  const files = fs.readdirSync(dir);
  const now = Date.now();

  files.forEach((file) => {
    const filePath = path.join(dir, file);
    const stats = fs.statSync(filePath);
    const age = now - stats.mtime.getTime();

    if (age > maxAge) {
      fs.unlinkSync(filePath);
    }
  });
}
```

## Troubleshooting

### Issue: Directories Not Created

**Solution**: Ensure the application has write permissions to the user data directory.

### Issue: File Not Found Errors

**Solution**: Check that the correct path is being used (development vs production).

### Issue: Permission Denied Errors

**Solution**: Verify the application has write permissions to the user data directory.

### Issue: Backup Files Not Created

**Solution**: Check that `BACKUP_ENABLED` is set to `true` in [`config.js`](config.js:15).

### Issue: Log Files Not Created

**Solution**: Check that `LOG_TO_FILE` is set to `true` in [`config.js`](config.js:20).

## Migration

### Migrating from Development to Production

When moving from development to production:

1. Export data from development:
   - Copy `data/ledger.json`
   - Copy `data/backups/` (if needed)

2. Import to production:
   - Place files in the production user data directory
   - Restart the application

3. Verify data integrity:
   - Check that all transactions are present
   - Verify backups are accessible

### Migrating Between Versions

When upgrading to a new version:

1. Backup current data:
   - Copy entire user data directory

2. Install new version:
   - Run the installer or replace the application

3. Verify data:
   - Check that all data is intact
   - Test all features

## Security Considerations

### 1. File Permissions

Ensure the user data directory has appropriate permissions:

- Read/write access for the application user
- No access for other users

### 2. Data Encryption

Consider encrypting sensitive data:

- Use encryption libraries for sensitive information
- Store encryption keys securely

### 3. Path Validation

Always validate file paths to prevent directory traversal attacks:

```javascript
const path = require("path");

function validatePath(filePath, allowedDir) {
  const resolvedPath = path.resolve(filePath);
  const resolvedAllowedDir = path.resolve(allowedDir);
  return resolvedPath.startsWith(resolvedAllowedDir);
}
```

## Additional Resources

- [Node.js File System Documentation](https://nodejs.org/api/fs.html)
- [Node.js Path Documentation](https://nodejs.org/api/path.html)
- [Electron App Path Documentation](https://www.electronjs.org/docs/latest/api/app#appgetpathname)
