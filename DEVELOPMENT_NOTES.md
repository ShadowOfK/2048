# Development Notes - 2048 Media Game

## Recent Updates & New Features

### Advanced Save System
- **JSON Save Files**: Game state is now saved as readable JSON files in the user's data directory
- **Timestamped Saves**: Each save is automatically timestamped for easy identification
- **Import/Export**: Users can load saves from any JSON file using the "Import Save" button
- **Web Migration**: Automatic import of existing localStorage saves from the web version
- **Save Management**: 
  - List all saves with metadata (score, date, file size)
  - Open saves folder in system file manager
  - View save file details

### Enhanced File Management
- **JSON Import**: Users can import save files from anywhere on their system
- **Better File Deletion**: Improved file path resolution for more reliable deletion
- **File Path Enhancement**: Files are enriched with multiple path properties for better tracking
- **Error Handling**: Comprehensive error handling with user-friendly messages

### New UI Controls
- **Import Save Button**: Load any JSON save file from the system
- **List Saves Button**: View all available save files with metadata
- **Saves Folder Button**: Open the saves directory in Finder/Explorer
- **Enhanced Notifications**: Better feedback for all file operations

### Technical Improvements
- **Fixed File Object Handling**: Resolved issue with File object spreading that broke uploads
- **IPC Security**: All file operations go through secure Electron IPC channels
- **Cross-Platform**: Full support for macOS, Windows, and Linux
- **Build System**: Comprehensive electron-builder configuration for distribution

## File Structure

```
2048-media-game/
├── main.js              # Electron main process with IPC handlers
├── preload.js           # Secure IPC bridge to renderer
├── index.html           # Updated UI with new save management buttons
├── script.js            # Game logic with enhanced save/load functionality
├── style.css            # Game styling
├── package.json         # Build configuration for all platforms
├── build.sh             # Build script for easy distribution
├── README.md            # Complete documentation
├── DEVELOPMENT_NOTES.md # This file
├── assets/              # Icons and resources (optional)
└── dist/               # Built applications
```

## Build System

### Available Commands
- `npm start` - Run in development mode
- `npm run build` - Build for current platform
- `npm run build-mac` - Build for macOS (DMG + ZIP)
- `npm run build-win` - Build for Windows (NSIS + Portable)
- `npm run build-linux` - Build for Linux (AppImage + DEB + RPM)
- `npm run build-all` - Build for all platforms
- `./build.sh` - Automated build script

### Build Outputs
- **macOS**: `.dmg` installer and `.zip` portable (both Intel and ARM64)
- **Windows**: `.exe` installer and portable executable
- **Linux**: `.AppImage`, `.deb`, and `.rpm` packages

## Save File Format

Save files are stored as JSON with comprehensive metadata:

```json
{
  "gameState": {
    "grid": [[2,0,4,0,0,0],...],
    "score": 1234,
    "bestScore": 5678,
    "gameOver": false,
    "won": false
  },
  "highestTileAchieved": 128,
  "has128Achieved": true,
  "lastMediaChangeScore": 1000,
  "isVideoMedia": false,
  "shownMediaFiles": ["file1.jpg", "file2.png"],
  "currentLevel": 2,
  "mediaRotationSetting": "10k",
  "timestamp": 1699123456789,
  "savedAt": "2024-11-05T10:30:56.789Z",
  "version": "2.0",
  "platform": "electron",
  "importedAt": "2024-11-05T11:00:00.000Z", // if imported
  "importedFrom": "web-localStorage" // if migrated
}
```

## Key Functions Added

### Main Process (main.js)
- `load-save-from-file` - Open file dialog and import JSON save
- Enhanced error handling for all file operations
- Better file path resolution for deletion

### Renderer Process (script.js)
- `importSaveFromFile()` - Handle JSON save import UI
- `showSavesList()` - Display all available saves with metadata
- `openSavesFolder()` - Open saves directory in system file manager
- Enhanced file object handling without breaking File properties

### Preload (preload.js)
- `loadSaveFromFile` - Expose JSON import functionality to renderer

## Testing

The application has been tested with:
- ✅ File uploading (fixed File object issue)
- ✅ Media display and backgrounds
- ✅ File deletion from game
- ✅ Save/Load functionality
- ✅ JSON import/export
- ✅ Build system for macOS (Intel + ARM64)
- ✅ Error handling and user feedback

## Future Enhancements

Potential areas for improvement:
- Custom icons for the application
- Auto-updater integration
- Cloud save synchronization
- Additional export formats
- Media file preview thumbnails
- Batch file operations
- Custom game themes
- Achievement system with save integration

## Notes for Distribution

1. The built applications are ready for distribution
2. Code signing is not configured (will show security warnings)
3. Users may need to allow the app in Security & Privacy settings
4. All save data is stored locally in the user's data directory
5. The app can import saves from the web version seamlessly

## Enhanced File Deletion System

### Improved File Search Logic
The file deletion system now supports:
- **External Drives**: Automatically detects and searches mounted drives
  - macOS: Scans `/Volumes/` for external drives
  - Windows: Checks all drive letters (C:\ through Z:\)
  - Linux: Searches common mount points (`/media`, `/mnt`, `/run/media`)
- **Custom Directories**: Includes `~/cmd/` and other non-standard locations
- **Cross-Platform Path Resolution**: Handles platform-specific path formats
- **Smart Search Algorithm**: Multiple fallback methods ensure files are found

### Search Strategy
1. **Absolute Path Check**: If file path is absolute and exists, use directly
2. **Relative Path Resolution**: Try to construct full path from webkitRelativePath
3. **Multi-Location Search**: Check all possible base directories including:
   - System directories (Documents, Downloads, Pictures, etc.)
   - Custom directories (`~/cmd/`, user-specified paths)
   - External drives and mount points
   - All available drive letters (Windows)
4. **Filename Search**: As last resort, search for filename in common locations

### Error Handling
- Comprehensive error messages explaining search locations
- Permission-aware directory scanning
- Graceful handling of inaccessible drives/directories

## Build Verification

Last successful build: August 12, 2025

### macOS Builds
- Intel DMG: ✅ 79 MB (`2048 Media Game-1.0.0.dmg`)
- ARM64 DMG: ✅ 76 MB (`2048 Media Game-1.0.0-arm64.dmg`)
- Intel ZIP: ✅ 84 MB (`2048 Media Game-1.0.0-mac.zip`)
- ARM64 ZIP: ✅ 80 MB (`2048 Media Game-1.0.0-arm64-mac.zip`)

### Windows Builds
- NSIS Installer: ✅ 127 MB (`2048 Media Game Setup 1.0.0.exe`)
- Portable EXE: ✅ 127 MB (`2048 Media Game 1.0.0.exe`)

### Linux Builds
- AppImage: ✅ 70 MB (`2048 Media Game-1.0.0.AppImage`)
- DEB Package: ✅ 63 MB (`2048-media-game_1.0.0_amd64.deb`)

### Features Verified
- ✅ Enhanced file deletion with external drive support
- ✅ JSON save import/export functionality
- ✅ Cross-platform file path resolution
- ✅ Save management UI (list, import, folder access)
- ✅ Web save migration capability
- ✅ Media file handling without File object corruption
- ✅ All builds successfully created and tested
