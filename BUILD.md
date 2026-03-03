# Build Instructions for RevivalLedger

This document provides detailed instructions for building the RevivalLedger application using electron-builder.

## Prerequisites

Before building, ensure you have:

1. **Node.js** (v16 or higher) installed
   - Download from: https://nodejs.org/
   - Verify installation: `node --version`

2. **npm** (comes with Node.js)
   - Verify installation: `npm --version`

3. **Git** (for cloning the repository)
   - Download from: https://git-scm.com/

4. **Build Tools** (platform-specific):
   - **Windows**: Visual Studio Build Tools or Visual Studio
   - **macOS**: Xcode Command Line Tools (`xcode-select --install`)
   - **Linux**: `build-essential`, `libnss3-dev`, `libatk1.0-dev`, etc.

## Initial Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd revival-ledger
```

### 2. Install Dependencies

```bash
npm install
```

This will install:

- Electron (runtime)
- electron-builder (packaging tool)
- pdfkit (PDF generation)
- proper-lockfile (file locking)

### 3. Verify Installation

```bash
npm start
```

The application should launch in development mode.

## Building for Production

### Windows Builds

#### NSIS Installer (Recommended)

```bash
npm run build:win
```

This creates:

- **Installer**: `dist/RevivalLedger Setup 1.0.0.exe`
  - Full installer with custom directory selection
  - Creates desktop and start menu shortcuts
  - Supports both x64 and ia32 architectures

- **Portable**: `dist/RevivalLedger-Portable-1.0.0.exe`
  - Single executable, no installation required
  - x64 architecture only

#### Build Options

You can customize the build by modifying the `build` section in [`package.json`](package.json:16):

```json
"win": {
  "target": [
    {
      "target": "nsis",
      "arch": ["x64", "ia32"]
    },
    {
      "target": "portable",
      "arch": ["x64"]
    }
  ]
}
```

### macOS Builds

```bash
npm run build:mac
```

This creates:

- **DMG**: `dist/RevivalLedger-1.0.0.dmg`
  - Disk image for easy distribution
  - Drag-and-drop installation

#### Code Signing (Optional)

To code sign your macOS application:

1. Get a developer certificate from Apple
2. Add to [`package.json`](package.json:32):

```json
"mac": {
  "target": "dmg",
  "hardenedRuntime": true,
  "gatekeeperAssess": false,
  "entitlements": "build/entitlements.mac.plist",
  "entitlementsInherit": "build/entitlements.mac.plist",
  "provisioningProfile": "build/embedded.provisionprofile"
}
```

### Linux Builds

```bash
npm run build:linux
```

This creates:

- **AppImage**: `dist/RevivalLedger-1.0.0.AppImage`
  - Universal Linux package
  - No installation required
  - Works on most Linux distributions

- **Debian**: `dist/revival-ledger_1.0.0_amd64.deb`
  - For Debian, Ubuntu, and derivatives
  - Install with: `sudo dpkg -i revival-ledger_1.0.0_amd64.deb`

- **RPM**: `dist/revival-ticket-manager-1.0.0.x86_64.rpm`
  - For Fedora, RHEL, CentOS, and derivatives
  - Install with: `sudo rpm -i revival-ticket-manager-1.0.0.x86_64.rpm`

## Advanced Build Options

### Custom Build Configuration

Create a `electron-builder.yml` file for advanced configuration:

```yaml
appId: com.revival.ticketmanager
productName: RevivalLedger
directories:
  output: dist
  buildResources: assets

files:
  - main.js
  - preload.js
  - config.js
  - utils/**/*
  - repositories/**/*
  - services/**/*
  - renderer/**/*
  - assets/**/*

win:
  target:
    - nsis
    - portable
  icon: assets/icon.ico

nsis:
  oneClick: false
  allowToChangeInstallationDirectory: true
  createDesktopShortcut: true
  createStartMenuShortcut: true
```

### Environment-Specific Builds

Build for specific environment:

```bash
# Production build
NODE_ENV=production npm run build:win

# Development build
NODE_ENV=development npm run build:win
```

### Multi-Platform Builds

Build for all platforms at once:

```bash
npm run build:win && npm run build:mac && npm run build:linux
```

## Troubleshooting Build Issues

### Common Issues

#### 1. "electron-builder not found"

**Solution:**

```bash
npm install --save-dev electron-builder
```

#### 2. "Cannot find module 'pdfkit'"

**Solution:**

```bash
npm install pdfkit
```

#### 3. Windows build fails with "ENOENT: no such file or directory"

**Solution:**

- Ensure `assets/icon.ico` exists
- Check file paths in [`package.json`](package.json:19)

#### 4. macOS build fails with "code signing failed"

**Solution:**

- Remove code signing requirements from [`package.json`](package.json:32)
- Or obtain a valid developer certificate

#### 5. Linux build fails with missing dependencies

**Solution:**

```bash
# Ubuntu/Debian
sudo apt-get install libnss3-dev libatk1.0-dev libatk-bridge2.0-dev libcups2-dev libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 libxrandr2 libgbm1 libasound2

# Fedora/RHEL
sudo dnf install nss atk atk-bridge2.0 cups-libs libdrm libxkbcommon libXcomposite libXdamage libXrandr mesa-libgbm alsa-lib
```

### Clean Build

If you encounter persistent issues:

```bash
# Clean all build artifacts
rm -rf dist/
rm -rf build/

# Clean node modules
rm -rf node_modules/
npm cache clean --force

# Reinstall dependencies
npm install

# Rebuild
npm run build:win
```

### Verbose Build Output

For debugging build issues:

```bash
# Windows
npm run build:win -- --verbose

# macOS
npm run build:mac -- --verbose

# Linux
npm run build:linux -- --verbose
```

## Testing the Built Application

### Windows

1. Run the installer:

   ```
   dist/RevivalLedger Setup 1.0.0.exe
   ```

2. Or run the portable version:

   ```
   dist/RevivalLedger-Portable-1.0.0.exe
   ```

3. Verify data is stored in:
   ```
   %APPDATA%/RevivalLedger/
   ```

### macOS

1. Open the DMG:

   ```
   open dist/RevivalLedger-1.0.0.dmg
   ```

2. Drag the app to Applications folder

3. Launch from Applications

4. Verify data is stored in:
   ```
   ~/Library/Application Support/RevivalLedger/
   ```

### Linux

1. Make AppImage executable:

   ```bash
   chmod +x dist/RevivalLedger-1.0.0.AppImage
   ```

2. Run the AppImage:

   ```bash
   ./dist/RevivalLedger-1.0.0.AppImage
   ```

3. Or install the DEB package:

   ```bash
   sudo dpkg -i dist/revival-ledger_1.0.0_amd64.deb
   ```

4. Verify data is stored in:
   ```
   ~/.config/RevivalLedger/
   ```

## Distribution

### GitHub Releases

1. Update version in [`package.json`](package.json:3):

   ```json
   "version": "1.0.1"
   ```

2. Build for all platforms:

   ```bash
   npm run build:win && npm run build:mac && npm run build:linux
   ```

3. Create a GitHub release
4. Upload the built files from `dist/`

### Auto-Update (Optional)

To enable auto-updates, configure in [`package.json`](package.json:46):

```json
"publish": {
  "provider": "github",
  "owner": "your-username",
  "repo": "revival-ledger"
}
```

Then install electron-updater:

```bash
npm install electron-updater
```

## Performance Optimization

### Reduce Bundle Size

1. Exclude unnecessary files in [`package.json`](package.json:19):

   ```json
   "files": [
     "main.js",
     "preload.js",
     "config.js",
     "utils/**/*",
     "repositories/**/*",
     "services/**/*",
     "renderer/**/*",
     "assets/**/*"
   ]
   ```

2. Use `!` to exclude patterns:
   ```json
   "files": [
     "**/*",
     "!**/*.test.js",
     "!**/*.spec.js",
     "!test/**/*"
   ]
   ```

### Compression

Enable compression in [`package.json`](package.json:16):

```json
"compression": "maximum",
"asar": true
```

## Additional Resources

- [electron-builder Documentation](https://www.electron.build/)
- [Electron Documentation](https://www.electronjs.org/docs)
- [Node.js Documentation](https://nodejs.org/docs/)

## Support

For build-related issues:

1. Check the troubleshooting section above
2. Review electron-builder documentation
3. Check GitHub issues for similar problems
4. Contact the development team
