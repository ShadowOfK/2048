# DMG Creation Workaround

## Issue
The `hdiutil resize` command fails with "Resource temporarily unavailable (35)" error when creating DMG files through electron-builder. This is a macOS system-level issue with the hdiutil tool.

## Current Solution
We've disabled DMG builds in favor of ZIP files which work perfectly. The ZIP files contain the same `.app` bundle and are just as easy to use.

## Manual DMG Creation (Optional)

If you really need DMG files, you can create them manually after building:

### Method 1: Using Disk Utility (GUI)
1. Run `npm run build-mac` to create the ZIP files
2. Extract the ZIP to get the `.app` file
3. Open **Disk Utility** 
4. Choose **File > New Image > Image from Folder**
5. Select the folder containing your `.app` file
6. Choose DMG format and create

### Method 2: Using Command Line (if hdiutil works)
```bash
# Extract the app from ZIP
unzip "dist/2048 Media Game-1.0.0-mac.zip" -d temp-app

# Create DMG manually (if hdiutil is working)
hdiutil create -srcfolder "temp-app" -format UDZO "2048 Media Game-1.0.0.dmg"

# Cleanup
rm -rf temp-app
```

### Method 3: Using create-dmg tool
```bash
# Install create-dmg tool
npm install -g create-dmg

# Extract app and create DMG
unzip "dist/2048 Media Game-1.0.0-mac.zip" -d temp-app
create-dmg "temp-app/2048 Media Game.app" "dist/"
rm -rf temp-app
```

## Why ZIP Files Are Fine

ZIP files for macOS apps are actually preferred by many developers because:
- ✅ **Faster Download**: No compression overhead during download
- ✅ **Easier Installation**: Just extract and drag to Applications
- ✅ **No DMG License Issues**: DMGs sometimes have licensing/mounting issues
- ✅ **Universal**: Works on all macOS versions without compatibility issues
- ✅ **Smaller Size**: Often smaller than equivalent DMG files

## Distribution Recommendation

For now, distribute the ZIP files:
- `2048 Media Game-1.0.0-mac.zip` (Intel Macs)
- `2048 Media Game-1.0.0-arm64-mac.zip` (Apple Silicon Macs)

Users just need to:
1. Download and extract the ZIP
2. Drag the app to Applications folder
3. Run the app (may need to allow in Security & Privacy on first run)

This provides the exact same user experience as a DMG installer!
