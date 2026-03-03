# Architecture Changes - RevivalLedger

## Overview

This document describes the architectural improvements made to the RevivalLedger application. The changes focus on improving data integrity, maintainability, and deployment simplicity.

## Summary of Changes

### 1. Configuration Management

- **Created**: [`config.js`](config.js)
- Centralized all configuration values (ticket price, currency, paths, etc.)
- Eliminates hardcoded values scattered across files
- Makes it easy to modify settings in one place

### 2. Logging System

- **Created**: [`utils/logger.js`](utils/logger.js)
- Structured logging with different levels (error, warn, info, debug)
- Logs to both file and console
- Separate error logs and combined logs
- Timestamps and metadata for better debugging
- Configurable log level

### 3. Backup Management

- **Created**: [`utils/backup.js`](utils/backup.js)
- Automatic backups before saving ledger
- Configurable maximum number of backups (default: 5)
- Automatic cleanup of old backups
- Backup listing and restoration capabilities
- Prevents data loss from corruption

### 4. Input Validation & Sanitization

- **Created**: [`utils/validator.js`](utils/validator.js)
- Comprehensive transaction validation
- Type checking for all fields
- Business rule validation (e.g., payment amounts)
- HTML/JS character sanitization to prevent XSS
- Cashier name validation
- Transaction ID format validation

### 5. File Locking & Concurrency Control

- **Created**: [`repositories/ledgerRepository.js`](repositories/ledgerRepository.js)
- Uses `proper-lockfile` for concurrent access protection
- Prevents data corruption from simultaneous operations
- Atomic writes (write to temp file, then rename)
- Automatic directory creation
- Data migration support for schema changes

### 6. Service Layer Architecture

- **Created**: [`services/ledgerService.js`](services/ledgerService.js)
  - Business logic for summary calculations
  - Transaction ID generation
  - Duplicate name checking
  - Fund balance validation
  - Donation payment validation

- **Created**: [`services/transactionService.js`](services/transactionService.js)
  - Transaction addition with validation
  - Transaction reversal
  - Ledger retrieval
  - Summary calculation

- **Created**: [`services/sessionService.js`](services/sessionService.js)
  - Session management
  - Cashier tracking
  - Session history

### 7. PDF Generation (Node.js)

- **Created**: [`services/reportService.js`](services/reportService.js)
- Uses Node.js/pdfkit for PDF generation
- Matches all visual features:
  - Custom color scheme (gold theme)
  - Alternating row backgrounds
  - Grid lines and borders
  - Transaction type labels
  - Color-coded amounts (green for income, red for deductions)
  - Reversed transaction styling (grayed out)
  - Headers, footers, and page numbers
  - Professional typography

### 8. Updated Main Process

- **Modified**: [`main.js`](main.js)
- Refactored to use service layer
- All IPC handlers now use services
- Added error logging for all IPC operations
- Added application lifecycle logging

### 9. Updated Build Configuration

- **Modified**: [`package.json`](package.json)
- Added new dependencies: `pdfkit`, `proper-lockfile`
- Updated build files to include new directories

## New Project Structure

```
revival-ledger/
├── config.js                      # Configuration constants
├── main.js                        # Entry point (refactored)
├── preload.js                     # IPC bridge (unchanged)
├── package.json                    # Updated dependencies
├── utils/                         # Utility modules
│   ├── logger.js                  # Logging system
│   ├── backup.js                  # Backup management
│   └── validator.js               # Input validation & sanitization
├── repositories/                  # Data access layer
│   └── ledgerRepository.js        # Ledger file operations with locking
├── services/                      # Business logic layer
│   ├── ledgerService.js           # Core business logic
│   ├── transactionService.js       # Transaction operations
│   ├── sessionService.js          # Session management
│   └── reportService.js          # PDF generation (Node.js)
├── renderer/                      # UI (unchanged)
│   ├── index.html
│   ├── app.js
│   └── style.css
├── data/                         # Data directory
│   ├── ledger.json               # Main ledger file
│   └── backups/                 # Automatic backups
├── reports/                      # Generated PDF reports
└── logs/                         # Application logs
    ├── error-YYYY-MM-DD.log      # Error logs
    └── combined-YYYY-MM-DD.log   # All logs
```

## Key Improvements

### Data Integrity

1. **File Locking**: Prevents concurrent access issues
2. **Automatic Backups**: Creates backups before every save
3. **Atomic Writes**: Uses temp file + rename pattern
4. **Input Validation**: Validates all data before saving
5. **Data Migration**: Supports schema versioning

### Maintainability

1. **Service Layer**: Separates business logic from IPC handlers
2. **Configuration**: Centralized settings management
3. **Logging**: Comprehensive logging for debugging
4. **Modular Design**: Clear separation of concerns

### Security

1. **Input Sanitization**: Prevents XSS attacks
2. **Validation**: Type checking and business rule enforcement
3. **Error Handling**: Proper error logging and handling

### Deployment

1. **Simplified Installation**: Only Node.js required
2. **Self-Contained**: All functionality in Node.js

## Migration Notes

### For Existing Users

1. **Data Compatibility**: Existing `ledger.json` files are fully compatible
2. **Automatic Migration**: The system will automatically add version field
3. **Backups**: First save will create a backup of existing data

### For Developers

1. **New Dependencies**: Run `npm install` to add new packages
2. **Configuration**: Modify [`config.js`](config.js) for settings
3. **Logging**: Check `logs/` directory for application logs
4. **Backups**: Check `data/backups/` for automatic backups

## Testing

### Manual Testing Checklist

- [ ] Start application successfully
- [ ] Start cashier session
- [ ] Sell tickets
- [ ] Add donation tickets
- [ ] Add sponsor fund
- [ ] Give tickets from fund
- [ ] Reverse transaction
- [ ] Generate PDF report
- [ ] Check transaction history
- [ ] Verify summary calculations
- [ ] Check logs are being created
- [ ] Verify backups are being created
- [ ] Test concurrent operations (if possible)

### Automated Testing (Future)

Consider adding test framework (Jest) for:

- Unit tests for service layer
- Integration tests for repository
- Validation tests
- PDF generation tests

## Performance Considerations

1. **File Locking**: Minimal overhead with retries
2. **Backups**: Only created on save, not on read
3. **Logging**: Asynchronous file operations
4. **PDF Generation**: Efficient and feature-rich

## Security Considerations

1. **Input Sanitization**: All user inputs are sanitized
2. **Validation**: Comprehensive validation on main process
3. **Error Messages**: Sanitized before sending to renderer
4. **File Permissions**: Standard OS file permissions apply

## Future Enhancements

### Short-term

- [ ] Add unit tests
- [ ] Add integration tests
- [ ] Implement audit logging for all operations
- [ ] Add authentication for cashier sessions

### Long-term

- [ ] Consider SQLite for large datasets
- [ ] Add data export (CSV, Excel)
- [ ] Add multi-user support
- [ ] Add cloud backup integration
- [ ] Add data analytics dashboard

## Rollback Plan

If issues arise, you can:

1. **Restore from Backup**: Use automatic backups in `data/backups/`
2. **Revert Code**: Use git to revert to previous version

## Support

For issues or questions:

1. Check `logs/` directory for error logs
2. Check `data/backups/` for backup files
3. Review this document for architecture details
4. Consult the original architectural analysis in `plans/architectural-analysis.md`

## Conclusion

These architectural improvements significantly enhance the application's reliability, maintainability, and deployment simplicity while preserving all existing functionality. The new service layer architecture provides a solid foundation for future enhancements.
