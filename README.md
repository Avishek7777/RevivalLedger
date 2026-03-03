# RevivalLedger

A desktop application for managing revival meeting ticket sales, donations, and fund tracking.

## Features

- **Ticket Sales Management**: Track ticket sales with customer details
- **Donation Tracking**: Record and manage donations
- **Fund Management**: Track sponsor fund balance and usage
- **Transaction Reversal**: Reverse transactions with proper audit trail
- **PDF Reports**: Generate detailed transaction reports
- **Automatic Backups**: Automatic backup of ledger data
- **Session Management**: Track active cashier sessions
- **Data Persistence**: All data stored locally with automatic backups

## Project Structure

```
revival-ledger/
 ├── main.js                 # Electron main process
 ├── preload.js              # Preload script for IPC
 ├── config.js               # Application configuration
 ├── package.json            # Project dependencies and scripts
├── assets/                 # Application assets (icons, images)
│   └── icon.ico           # Windows application icon
├── data/                   # Application data (runtime)
│   ├── ledger.json        # Main ledger file
│   └── backups/           # Automatic backups
├── logs/                   # Application logs (runtime)
├── reports/                # Generated PDF reports (runtime)
├── renderer/               # Renderer process files
│   ├── index.html         # Main HTML file
│   ├── app.js             # Renderer JavaScript
│   └── style.css          # Application styles
├── repositories/           # Data access layer
│   └── ledgerRepository.js
├── services/              # Business logic layer
│   ├── ledgerService.js
│   ├── transactionService.js
│   ├── sessionService.js
│   └── reportService.js
└── utils/                 # Utility functions
    ├── backup.js
    ├── logger.js
    └── validator.js
```

## Installation

### Prerequisites

- Node.js (v16 or higher)
- npm (comes with Node.js)

### Development Setup

1. Clone the repository:

```bash
git clone <repository-url>
cd revival-ledger
```

2. Install dependencies:

```bash
npm install
```

3. Run the application in development mode:

```bash
npm start
```

## Building for Production

### Windows

Build the Windows installer:

```bash
npm run build:win
```

This will create:

- NSIS installer: `dist/RevivalLedger Setup 1.0.0.exe`
- Portable version: `dist/RevivalLedger-Portable-1.0.0.exe`

### macOS

Build the macOS disk image:

```bash
npm run build:mac
```

This will create: `dist/RevivalLedger-1.0.0.dmg`

### Linux

Build for Linux:

```bash
npm run build:linux
```

This will create:

- AppImage: `dist/RevivalLedger-1.0.0.AppImage`
- Debian package: `dist/revival-ledger_1.0.0_amd64.deb`
- RPM package: `dist/revival-ledger-1.0.0.x86_64.rpm`

## Build Configuration

The application uses electron-builder for packaging. Key configuration options in [`package.json`](package.json:16):

- **App ID**: `com.revival.ticketmanager`
- **Product Name**: `RevivalLedger`
- **Output Directory**: `dist/`
- **Build Resources**: `assets/`

### Windows Build Options

- **Target**: NSIS installer and portable executable
- **Architectures**: x64 and ia32
- **Features**:
  - Custom installation directory
  - Desktop shortcut
  - Start menu shortcut
  - Elevation support

### Data Storage

In production builds, application data is stored in the OS-specific user data directory:

- **Windows**: `%APPDATA%/RevivalLedger/`
- **macOS**: `~/Library/Application Support/RevivalLedger/`
- **Linux**: `~/.config/RevivalLedger/`

The application automatically creates the following directories:

- `data/` - Contains ledger.json and backups
- `logs/` - Application log files
- `reports/` - Generated PDF reports

## Configuration

Application settings are defined in [`config.js`](config.js:1):

### Application Settings

- `TICKET_PRICE`: Price per ticket (default: 100)
- `CURRENCY_SYMBOL`: Currency symbol (default: "Tk")
- `REPORT_TITLE`: Title for PDF reports

### Backup Settings

- `BACKUP_ENABLED`: Enable/disable automatic backups (default: true)
- `MAX_BACKUPS`: Maximum number of backups to keep (default: 5)

### Logging Settings

- `LOG_LEVEL`: Logging level - 'error', 'warn', 'info', 'debug' (default: 'info')
- `LOG_TO_FILE`: Enable file logging (default: true)
- `LOG_TO_CONSOLE`: Enable console logging (default: true)

### Validation Settings

- `MAX_NAME_LENGTH`: Maximum name length (default: 100)
- `MAX_PHONE_LENGTH`: Maximum phone length (default: 20)
- `MIN_TICKETS`: Minimum tickets per transaction (default: 0)
- `MAX_TICKETS`: Maximum tickets per transaction (default: 1000)

## Transaction Types

The application supports the following transaction types:

- **SALE**: Regular ticket sale
- **DONATION_TICKET**: Donation with ticket
- **FUND_ADD**: Add to sponsor fund
- **FUND_USE**: Use sponsor fund for tickets
- **REVERSAL**: Reverse a previous transaction

## Development

### File Management

The application follows a clean architecture pattern:

1. **Main Process** ([`main.js`](main.js:1)): Handles Electron app lifecycle and IPC
2. **Renderer Process** ([`renderer/app.js`](renderer/app.js:1)): UI logic and user interactions
3. **Services** ([`services/`](services/)): Business logic
4. **Repositories** ([`repositories/`](repositories/)): Data access
5. **Utils** ([`utils/`](utils/)): Shared utilities

### Adding New Features

1. Add business logic in appropriate service
2. Add IPC handlers in [`main.js`](main.js:24)
3. Add preload API in [`preload.js`](preload.js:1)
4. Update renderer UI in [`renderer/app.js`](renderer/app.js:1)

### Testing

Run the application in development mode:

```bash
npm start
```

Check logs in the `logs/` directory for debugging.

## Troubleshooting

### Build Issues

If you encounter build issues:

1. Clear the cache:

```bash
npm cache clean --force
rm -rf node_modules
npm install
```

2. Check electron-builder logs in the console output

3. Ensure all required assets are present in the `assets/` directory

### Runtime Issues

1. Check logs in the user data directory:
   - Windows: `%APPDATA%/RevivalLedger/logs/`
   - macOS: `~/Library/Application Support/RevivalLedger/logs/`
   - Linux: `~/.config/RevivalLedger/logs/`

2. Verify data directory permissions

## License

ISC

## Support

For issues and questions, please refer to the project documentation or contact the development team.
